"""Shared broad phone alphabet for Mandarin pinyin and CMU English pronunciations."""

from __future__ import annotations

import os
import sys
import mmap
import unicodedata
import re
from functools import lru_cache
from pathlib import Path
from importlib.util import find_spec

from rapidfuzz.distance import Levenshtein

# Single characters represent broad phones. Ignore tone/stress and share close
# vowels across languages, while retaining consonant and syllable distinctions.
EN = dict(
    zip(
        "AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW CH DH HH JH NG SH TH ZH Y".split(),
        "a æ ə o aU aI e R eI i i oU oI u u C d h J N S t Z y".split(),
    )
)
ZH = {
    "zh": "Z",
    "ch": "C",
    "sh": "S",
    "ng": "N",
    "x": "S",
    "q": "C",
    "j": "J",
    "ai": "aI",
    "ei": "eI",
    "ao": "aU",
    "ou": "oU",
    "iu": "ioU",
    "ui": "ueI",
    "un": "uən",
    "eng": "əN",
    "en": "ən",
    "ie": "ie",
    "e": "ə",
    "ü": "v",
}
PIN = re.compile("|".join(sorted(ZH, key=len, reverse=True)))
TOKEN = re.compile(r"[一-鿿]+|[A-Za-z]+(?:'[A-Za-z]+)?|[0-9]|[^\s]", re.UNICODE)
CAMEL = re.compile(r"[A-Z]+(?=[A-Z][a-z])|[A-Z]?[a-z]+|[A-Z]+|'")
LETTERS = dict(
    zip(
        "abcdefghijklmnopqrstuvwxyz",
        "eI bi si di i ef Ji eIC aI JeI keI el em en oU pi kyu ar es ti yu vi dəbəlyu eks waI zi".split(),
    )
)
DIGITS = "零一二三四五六七八九"


@lru_cache(maxsize=1)
def cmu_file():
    package = (
        Path(sys._MEIPASS) / "cmudict"
        if getattr(sys, "frozen", False)
        else Path(find_spec("cmudict").origin).parent
    )
    with (package / "data" / "cmudict.dict").open("rb") as f:
        return mmap.mmap(f.fileno(), 0, access=mmap.ACCESS_READ)


@lru_cache(maxsize=4096)
def english(word):
    key = word.lower().encode("ascii")
    data = cmu_file()
    lo, hi = 0, len(data)
    while lo < hi:
        mid = (lo + hi) // 2
        start = data.rfind(b"\n", lo, mid) + 1 if mid > lo else lo
        start = max(start, lo)
        end = data.find(b"\n", mid)
        if end < 0:
            end = len(data)
        name, _, phones = data[start:end].partition(b" ")
        if name == key:
            tokens = re.sub(rb"\d", b"", phones.split(b"#")[0]).decode().split()
            return "".join(EN.get(p, p.lower()) for p in tokens)
        if name < key:
            lo = end + 1
        else:
            hi = start
    return ""


@lru_cache(maxsize=2048)
def latin(word):
    if len(word) == 1 or (word.isupper() and len(word) <= 5 and not english(word)):
        return "".join(LETTERS[c.lower()] for c in word)
    parts = CAMEL.findall(word)
    if len(parts) > 1 and "'" not in word:
        return "".join(latin(p) for p in parts)
    found = english(word)
    if found:
        return found
    lower = word.lower()
    # ASR frequently joins two English words into one out-of-dictionary token.
    for split in sorted(range(3, len(word) - 2), key=lambda i: abs(2 * i - len(word))):
        left, right = english(lower[:split]), english(lower[split:])
        if left and right:
            return left + right
    return re.sub(
        r"tion|ph|sh|ch|ng|ee|oo|ck|qu|th",
        lambda m: {
            "tion": "Sən",
            "ph": "f",
            "sh": "S",
            "ch": "C",
            "ng": "N",
            "ee": "i",
            "oo": "u",
            "ck": "k",
            "qu": "kw",
            "th": "t",
        }[m[0]],
        lower,
    )


@lru_cache(maxsize=2048)
def mandarin(run):
    os.environ.setdefault("PYPINYIN_NO_DICT_COPY", "1")
    from pypinyin import lazy_pinyin, Style

    return tuple(PIN.sub(lambda m: ZH[m[0]], syl) for syl in lazy_pinyin(run, style=Style.NORMAL))


def units(text):
    """Yield (start, end, phones). Empty phones mark hard punctuation boundaries."""
    # Fold full-width ASCII one character at a time, preserving original offsets.
    folded = "".join(unicodedata.normalize("NFKC", c) if "！" <= c <= "～" else c for c in text)
    for token in TOKEN.finditer(folded):
        word = token[0]
        start = token.start()
        if "一" <= word[0] <= "鿿" or word.isascii() and word.isdigit():
            for i, phone in enumerate(mandarin(DIGITS[int(word)] if word.isdigit() else word)):
                yield start + i, start + i + 1, phone
        elif word.isascii() and word[0].isalpha():
            yield start, token.end(), latin(word)
        elif word not in "-_·'":
            yield start, token.end(), ""


def pronunciation(text):
    return "".join(p for _, _, p in units(text))


def term_phones(word):
    forms = {pronunciation(word)}
    if word.isascii():
        numbered = re.sub(
            r"[0-9]",
            lambda m: " "
            + ("zero one two three four five six seven eight nine".split()[int(m[0])])
            + " ",
            word,
        )
        forms.add(pronunciation(numbered))
        if word.isalpha() and word.isupper() and len(word) <= 5:
            # Common Mandarin readings when ASR writes letter names in Hanzi.
            names = "诶 比 西 迪 伊 艾弗 吉 艾尺 艾 杰 开 艾勒 艾姆 恩 欧 皮 丘 阿尔 艾斯 提 优 维 达不溜 艾克斯 歪 泽".split()
            forms.add(pronunciation("".join(names[ord(c) - 65] for c in word)))
    return sorted(forms)


class PhoneMatcher:
    def __init__(self, entries=()):
        self.buckets = {}
        self.max_length = 0
        self.spellings = set()
        for word, variants in entries:
            self.spellings.add(word)
            for phones in set(variants):
                n = len(phones)
                if not 3 <= n <= 128:
                    continue
                # A one-phone revision can change either end of a term.
                for pos, anchor in ((0, phones[:2]), (-1, phones[-2:])):
                    self.buckets.setdefault((pos, anchor), []).append((word, phones))
                self.max_length = max(self.max_length, n)

    def scan(self, text, offset=0):
        if not self.buckets:
            return []
        tokens = list(units(text))
        hits = {}
        protected = []
        for i, (start, _, first) in enumerate(tokens):
            if not first:
                continue
            phones = ""
            for j in range(i, len(tokens)):
                _, end, part = tokens[j]
                if not part:
                    break
                phones += part
                n = len(phones)
                if n > self.max_length * 1.2:
                    break
                if n < 3:
                    continue
                source = text[start:end]
                if source in self.spellings:
                    protected.append((offset + start, offset + end))
                    continue
                for pos, anchor in ((0, phones[:2]), (-1, phones[-2:])):
                    for word, target in self.buckets.get((pos, anchor), ()):
                        if source == word:
                            continue
                        size = max(n, len(target))
                        edits = min(3, size // 7)
                        if abs(n - len(target)) > edits:
                            continue
                        distance = Levenshtein.distance(target, phones, score_cutoff=edits)
                        if distance <= edits:
                            key = (offset + start, offset + end, word)
                            hits[key] = max(hits.get(key, 0), round(1 - distance / size, 3))
        return [
            (a, b, word, score)
            for (a, b, word), score in hits.items()
            if not any(start <= a and b <= end for start, end in protected)
        ]
