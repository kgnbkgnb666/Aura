"""Small, local index for the personal ASR dictionary."""

from __future__ import annotations

from difflib import SequenceMatcher
import json
import logging
import re
import sqlite3
import threading
import time
import unicodedata
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path

from .phonetics import PhoneMatcher, pronunciation, term_phones, units

INITIAL_LIMIT = 12
DYNAMIC_LIMIT = 8
HALF_LIFE = 7 * 86400
LOG = logging.getLogger(__name__)


def normalize(text: str) -> str:
    return unicodedata.normalize("NFKC", text).casefold()


def eligible_words(words: list[str]) -> tuple[str, ...]:
    unique: dict[str, str] = {}
    for word in words:
        word = " ".join(word.split())
        if word and (len(word.split()) <= 7 if word.isascii() else len(word) <= 15):
            unique.setdefault(normalize(word), word)
    return tuple(unique.values())


class HotwordIndex:
    def __init__(self, path: Path):
        self.path = path
        self.matcher = PhoneMatcher()
        self._stats = {}
        self._lock = threading.Lock()
        self._disk_lock = threading.Lock()
        self._revision = 0
        self._closed = False
        self._worker = ThreadPoolExecutor(max_workers=1, thread_name_prefix="aura-hotwords")
        if path.exists():
            try:
                with closing(self._db()) as db, db:
                    db.execute("DROP TABLE IF EXISTS vectors")
                    self._stats = {
                        key: (score, stamp)
                        for key, score, stamp in db.execute("SELECT term, score, stamp FROM usage")
                    }
            except sqlite3.Error:
                LOG.warning("Could not migrate local hotwords", exc_info=True)

    def _db(self):
        db = sqlite3.connect(self.path)
        db.execute(
            "CREATE TABLE IF NOT EXISTS usage (term TEXT PRIMARY KEY, score REAL, stamp REAL)"
        )
        db.execute("CREATE TABLE IF NOT EXISTS pronunciations (term TEXT PRIMARY KEY, phones TEXT)")
        db.execute(
            "CREATE TABLE IF NOT EXISTS aliases (term TEXT, source TEXT, phones TEXT, PRIMARY KEY(term, source))"
        )
        return db

    @staticmethod
    def _decay(score: float, stamp: float, now: float) -> float:
        return score * 0.5 ** (max(0, now - stamp) / HALF_LIFE)

    def initial(self, words: list[str]) -> tuple[str, ...]:
        now = time.time()
        stats = self._stats
        return tuple(
            sorted(
                eligible_words(words),
                key=lambda w: -self._decay(*stats.get(normalize(w), (0.0, now)), now),
            )[:INITIAL_LIMIT]
        )

    def refresh(self, words, history=None):
        entries = eligible_words(words)
        with self._lock:
            if not self._closed:
                self._revision += 1
                self._worker.submit(self._build, self._revision, entries, history)

    def _build(self, revision, entries, history=None):
        if revision != self._revision:
            return
        with self._disk_lock:
            if revision != self._revision or self._closed:
                return
            with closing(self._db()) as db, db:
                cached = dict(db.execute("SELECT term, phones FROM pronunciations"))
                for word in cached.keys() - set(entries):
                    db.execute("DELETE FROM pronunciations WHERE term=?", (word,))
                    db.execute("DELETE FROM aliases WHERE term=?", (word,))
                keys = {normalize(w) for w in entries}
                for key in self._stats.keys() - keys:
                    db.execute("DELETE FROM usage WHERE term=?", (key,))
                self._stats = {k: v for k, v in self._stats.items() if k in keys}
                variants = {}
                for word in entries:
                    phones = cached.get(word)
                    if phones is None:
                        phones = json.dumps(term_phones(word))
                        db.execute("INSERT INTO pronunciations VALUES (?,?)", (word, phones))
                    variants[word] = json.loads(phones)
                new_words = variants.keys() - cached.keys()
                if new_words and history:
                    matcher = PhoneMatcher((w, variants[w]) for w in new_words)
                    for row in reversed(history("", 0)):
                        raw, output = row["raw_transcript"], row["compiled_text"]
                        if (
                            row["llm_provider"] == "dictation"
                            and raw
                            and output
                            and raw != output
                            and max(len(raw), len(output)) <= 1200
                            and any(w in output for w in new_words)
                        ):
                            hints = self._rank(raw, matcher.scan(raw))
                            self._store_aliases(db, self._aligned_aliases(raw, output, hints))
                for word, phones in db.execute("SELECT term, phones FROM aliases"):
                    if word in variants:
                        variants[word].append(phones)
                matcher = PhoneMatcher(variants.items())
        if revision == self._revision:
            self.matcher = matcher

    def corrections(self, transcript):
        try:
            return self._rank(transcript, self.matcher.scan(transcript))
        except (OSError, ImportError):
            LOG.warning("Phonetic dictionary unavailable", exc_info=True)
            return []

    @staticmethod
    def _rank(text, hits, limit=12):
        result = []
        for a, b, word, score in sorted(hits, key=lambda h: (-h[3], -(h[1] - h[0]), h[0], h[2])):
            if any(
                r["start"] < b and a < r["end"] and (r["start"], r["end"]) != (a, b) for r in result
            ):
                continue
            result.append(dict(start=a, end=b, source=text[a:b], term=word, score=score))
            if len(result) == limit:
                break
        return sorted(result, key=lambda r: r["start"])

    def learn(self, transcript, output, candidates):
        # Require an isolated, aligned replacement in ordinary dictation. Ignore
        # insertions, free-form rewrites and ambiguous substring coincidences.
        if not candidates or transcript == output:
            return
        with self._lock:
            if not self._closed:
                self._worker.submit(self._learn, self._revision, transcript, output, candidates)

    @staticmethod
    def _aligned_aliases(transcript, output, candidates):
        blocks = SequenceMatcher(None, transcript, output, autojunk=False).get_matching_blocks()
        accepted = set()
        for row in candidates:
            a, b = row["start"], row["end"]
            left = max((y + min(size, a - x) for x, y, size in blocks if x < a), default=0)
            right = next((y + max(0, b - x) for x, y, size in blocks if x + size > b), len(output))
            if output[left:right].strip("。，,.！？!? ") == row["term"]:
                accepted.add((row["term"], row["source"]))
        return accepted

    @staticmethod
    def _store_aliases(db, accepted):
        for word, source in accepted:
            db.execute(
                "INSERT OR IGNORE INTO aliases VALUES (?,?,?)",
                (word, source, pronunciation(source)),
            )
            db.execute(
                "DELETE FROM aliases WHERE term=? AND rowid NOT IN "
                "(SELECT rowid FROM aliases WHERE term=? ORDER BY rowid DESC LIMIT 6)",
                (word, word),
            )

    def _learn(self, revision, transcript, output, candidates):
        accepted = self._aligned_aliases(transcript, output, candidates)
        if not accepted:
            return
        with self._disk_lock:
            if revision != self._revision or self._closed:
                return
            with closing(self._db()) as db, db:
                entries = [r[0] for r in db.execute("SELECT term FROM pronunciations")]
                self._store_aliases(db, ((w, s) for w, s in accepted if w in entries))
        self._build(revision, entries)

    def record_usage(self, transcript: str, words: list[str]):
        if not words or not transcript:
            return
        with self._lock:
            if not self._closed:
                self._worker.submit(
                    self._record_usage, normalize(transcript), eligible_words(words), self._revision
                )

    def _record_usage(self, transcript, words, revision):
        counts = {}
        for word in words:
            key = normalize(word)
            pattern = re.escape(key)
            if key[0].isascii() and key[0].isalnum():
                pattern = r"(?<![a-z0-9])" + pattern
            if key[-1].isascii() and key[-1].isalnum():
                pattern += r"(?![a-z0-9])"
            if matches := re.findall(pattern, transcript):
                counts[key] = len(matches)
        if not counts:
            return
        with self._disk_lock:
            if revision != self._revision or self._closed:
                return
            now = time.time()
            stats = dict(self._stats)
            for key, n in counts.items():
                stats[key] = (self._decay(*stats.get(key, (0, now)), now) + n, now)
            with closing(self._db()) as db, db:
                db.executemany(
                    "INSERT OR REPLACE INTO usage VALUES (?, ?, ?)",
                    ((key, *stats[key]) for key in counts),
                )
            self._stats = stats

    def close(self):
        with self._disk_lock, self._lock:
            self._closed = True
            self._revision += 1
            self.matcher = PhoneMatcher()
            self._stats = {}
        self._worker.shutdown(wait=False, cancel_futures=True)


class HotwordSession:
    """Coalesce intermediate snapshots; rescan only windows touching revised units."""

    def __init__(self, index, initial, trace=None):
        self.index = index
        self.initial = set(initial)
        self.trace = trace
        self.lock = threading.Lock()
        self.pending = None
        self.running = False
        self.previous = ""
        self.hits = []
        self.matcher = None

    def on_text(self, transcript, update, current=None):
        with self.lock:
            self.pending = transcript[-192:], update, current
            if not self.running:
                self.running = True
                with self.index._lock:
                    if not self.index._closed:
                        self.index._worker.submit(self._drain)

    def _drain(self):
        while True:
            with self.lock:
                if self.pending is None:
                    self.running = False
                    return
                (text, update, current), self.pending = self.pending, None
            if current and not current():
                continue
            try:
                started = time.monotonic()
                matcher = self.index.matcher
                common = 0
                if matcher is self.matcher:
                    for old, new in zip(self.previous, text):
                        if old != new:
                            break
                        common += 1
                # Back up across a whole lexical token and at least one maximum
                # pronunciation window. Spaces consume no phones.
                boundary = 0
                count = 0
                for start, end, phones in reversed(list(units(text))):
                    if end <= common:
                        count += len(phones)
                        if count > matcher.max_length + 12:
                            boundary = start
                            break
                self.hits = [h for h in self.hits if h[0] < boundary and h[1] <= common]
                self.hits += matcher.scan(text[boundary:], boundary)
                self.previous, self.matcher = text, matcher
                ranked = sorted(self.hits, key=lambda h: (-h[3], -h[1], h[2]))
                words = tuple(dict.fromkeys(h[2] for h in ranked if h[2] not in self.initial))[
                    :DYNAMIC_LIMIT
                ]
                with self.lock:
                    if self.pending is not None:
                        continue
                    queued = update(words)
                if self.trace:
                    elapsed = (time.monotonic() - started) * 1000
                    self.trace(
                        f"中间转录 · {elapsed:.1f} ms · {'已排队发送' if queued else '未更新'}",
                        words,
                    )
            except Exception:
                LOG.warning("Phonetic ASR recall failed", exc_info=True)
