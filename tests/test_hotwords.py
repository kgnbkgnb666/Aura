import json
import threading
from queue import Queue

import sqlite3

from aura.hotwords import HotwordIndex, HotwordSession, eligible_words
from aura.providers.stt.qwen import QwenStream


def flushed(index):
    index._worker.submit(lambda: None).result(timeout=2)


def test_hotword_frequency_is_local_deduplicated_and_persisted(tmp_path):
    db = tmp_path / "hotwords.sqlite"
    words = ["Aura", "WebView2", "webview2", "数据库"]
    assert eligible_words(words) == ("Aura", "WebView2", "数据库")
    index = HotwordIndex(db)
    index.refresh(words)
    index.record_usage("WebView2，WebView2；Aura。Oradb数据库", words)
    flushed(index)
    assert index.initial(words) == ("WebView2", "Aura", "数据库")
    index.close()
    restored = HotwordIndex(db)
    try:
        assert restored.initial(words)[0] == "WebView2"
    finally:
        restored.close()


def test_continue_task_shares_audio_queue_and_stops_with_finish():
    stream = QwenStream.__new__(QwenStream)
    stream.task = "test-task"
    stream._context = "历史输入：" + "a" * 450
    stream._control_lock = threading.Lock()
    stream._finishing = False
    stream._revision = 1
    stream._active_sentence = 1
    stream._sent_words = frozenset()
    stream._cancelled = threading.Event()
    stream._done = threading.Event()
    stream._audio = Queue()
    stream.error = None
    stream.text = "final"
    stream.feed(b"pcm")
    stream.update_hotwords(("Tauri", "WebView2"), revision=1)
    stream.feed(b"more")
    stream._done.set()
    assert stream.finish() == "final"
    stream.update_hotwords(("PostgreSQL",), revision=1)

    class Socket:
        events = []

        def send(self, data):
            self.events.append(json.loads(data))

        def send_binary(self, data):
            self.events.append(data)

    socket = Socket()
    stream._send(socket)
    first, update, second, finish = socket.events
    assert (first, second) == (b"pcm", b"more")
    assert update["header"] == {
        "action": "continue-task",
        "streaming": "duplex",
        "task_id": "test-task",
    }
    assert finish["header"]["action"] == "finish-task"
    history, vocabulary = update["payload"]["input"]["context"]
    assert len(history["content"][0]["text"]) == 400
    assert vocabulary["content"] == [{"type": "input_text", "text": "专业词表：Tauri、WebView2"}]


def test_final_offsets_mixed_scripts_and_conservative_boundaries(tmp_path):
    words = ["日志", "DeepSeek", "MCP", "WebView2", "绫箔引擎"]
    idx = HotwordIndex(tmp_path / "index.sqlite")
    idx.refresh(words)
    flushed(idx)
    sample = "🙂把日 制发给我。deepseek 和 Deep Seek，艾姆西皮，web view two，启动灵博引擎。"
    rows = idx.corrections(sample)
    assert [(r["source"], r["term"]) for r in rows] == [
        ("日 制", "日志"),
        ("deepseek", "DeepSeek"),
        ("Deep Seek", "DeepSeek"),
        ("艾姆西皮", "MCP"),
        ("web view two", "WebView2"),
        ("灵博引擎", "绫箔引擎"),
    ]
    assert all(sample[r["start"] : r["end"]] == r["source"] for r in rows)
    assert idx.corrections("天气很好。DeepSeek 和日志。日。制。") == []
    assert any(0.85 <= r["score"] < 1 for r in idx.corrections("启动林博引擎"))
    idx.close()


def test_live_revisions_retract_hits_and_final_rescans_full_text(tmp_path):
    idx = HotwordIndex(tmp_path / "index.sqlite")
    idx.refresh(["日志"])
    flushed(idx)
    session = HotwordSession(idx, ())
    sent = []
    for snap in ["把日制", "把日制发来", "把地址发来"]:
        session.on_text(snap, lambda words: sent.append(words) or True)
        flushed(idx)
    assert sent == [("日志",), ("日志",), ()]
    long = "把日制发来。" + "天气很好。" * 100 + "再检查日制。"
    rows = idx.corrections(long)
    assert [r["start"] for r in rows] == [1, long.rindex("日制")]
    idx.close()


def test_learns_only_aligned_aliases_and_migrates_old_vectors(tmp_path):
    path = tmp_path / "old.sqlite"
    with sqlite3.connect(path) as db:
        db.execute("CREATE TABLE vectors (term TEXT, vector BLOB)")
        db.execute("CREATE TABLE usage (term TEXT PRIMARY KEY, score REAL, stamp REAL)")
        db.execute("INSERT INTO usage VALUES ('日志', 12, strftime('%s','now'))")
    idx = HotwordIndex(path)
    idx.refresh(["日志", "部署"])
    flushed(idx)
    assert idx.initial(["部署", "日志"])[0] == "日志"
    rows = idx.corrections("看日制")
    idx.learn("看日制", "请你明天部署。", rows)
    flushed(idx)
    with sqlite3.connect(path) as db:
        assert not db.execute("SELECT * FROM aliases").fetchall()
    idx.learn("看日制", "看日志。", rows)
    flushed(idx)
    with sqlite3.connect(path) as db:
        assert db.execute("SELECT term,source FROM aliases").fetchall() == [("日志", "日制")]
        assert not db.execute("SELECT name FROM sqlite_master WHERE name='vectors'").fetchone()
    idx.close()
    restored = HotwordIndex(path)
    restored.refresh(["部署"])
    flushed(restored)
    assert not restored.corrections("看日制")
    with sqlite3.connect(path) as db:
        assert not db.execute("SELECT * FROM aliases").fetchall()
    restored.close()


def test_sentence_end_invalidates_computing_and_queued_updates():
    stream = QwenStream.__new__(QwenStream)
    stream.task = "scope"
    stream.segments, stream.final_ids = {}, set()
    stream._control_lock = threading.Lock()
    stream._active_sentence, stream._revision = None, 0
    stream._sent_words = frozenset()
    stream._finishing = False
    stream._cancelled = threading.Event()
    stream._audio, stream._context = Queue(), ""
    work = []
    stream._on_text = lambda *args: work.append(args)

    def packet(index, text, end=False):
        return stream._parse(
            json.dumps(
                {
                    "header": {"event": "result-generated"},
                    "payload": {
                        "output": {
                            "sentence": {"sentence_id": index, "text": text, "sentence_end": end}
                        }
                    },
                }
            )
        )

    packet(1, "把日制")
    _, update_old, valid_old = work[-1]
    packet(1, "看环境")
    assert not valid_old() and not update_old(("日志",))
    _, update, valid = work[-1]
    assert valid() and update(("环境",))
    packet(1, "看环境。", True)
    packet(1, "迟到字幕")
    assert len(work) == 2 and not valid() and not update(("环境",))
    packet(2, "另一个词")
    assert work[-1][0] == "另一个词"
    assert work[-1][1](("新词",))
    stream._audio.put(None)
    sent = []

    class Socket:
        def send(self, data):
            sent.append(json.loads(data))

    stream._send(Socket())
    assert [r["header"]["action"] for r in sent] == ["continue-task", "finish-task"]
    assert "新词" in str(sent[0]) and "环境" not in str(sent[0])
    packet(2, "另一个词。", True)
    assert stream._parse('{"header":{"event":"task-finished"}}') == ("看环境。另一个词。", True)


def test_added_term_precomputes_alias_from_ordinary_history(tmp_path):
    idx = HotwordIndex(tmp_path / "index.sqlite")

    def history(*args):
        return [
            {"raw_transcript": "看日制", "compiled_text": "看日志。", "llm_provider": "dictation"},
            {"raw_transcript": "看日治", "compiled_text": "看日志。", "llm_provider": "voice-edit"},
        ]

    idx.refresh(["日志"], history)
    flushed(idx)
    with sqlite3.connect(idx.path) as db:
        assert db.execute("SELECT term,source FROM aliases").fetchall() == [("日志", "日制")]
    idx.close()
