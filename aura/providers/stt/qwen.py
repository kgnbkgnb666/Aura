"""Bailian message ASR uses JSON task events and unwrapped binary PCM frames."""
import json
import uuid
import threading
import wave
from pathlib import Path
from queue import Queue

import websocket

from ...models import Settings


class QwenStream:

    def __init__(self, settings, context):
        self.task = uuid.uuid4().hex
        self.segments = {}
        self.final_ids = set()
        params = {"format": "pcm", "sample_rate": 16000, "intermediate_result_enabled": True,
                  "disfluency_removal_enabled": False,
                  "vad_model": "near_meeting_16k"}
        if settings.vocabulary:
            params["vocabulary"] = {word: 4 for word in settings.vocabulary
                                    if (len(word.split()) <= 7 if word.isascii() else len(word) <= 15)}
        payload = {"task_group": "audio", "task": "asr", "function": "recognition",
                   "model": "qwen-audio-3.1-asr-flash-message", "parameters": params,
                   "input": {"context": [{"role": "user", "content": [{"type": "input_text", "text": context[:400]}]}]} if context else {}}
        key = settings.qwen_api_key
        if not key:
            raise ValueError("请填写百炼 API Key")
        def connect():
            ws = websocket.create_connection("wss://dashscope.aliyuncs.com/api-ws/v1/inference",
                                             header={"Authorization": "Bearer " + key}, timeout=6)
            try:
                ws.send(self.command("run-task", payload))
                header = json.loads(ws.recv())["header"]
                if header.get("event") != "task-started":
                    raise RuntimeError(header.get("error_code", "ASR task did not start"))
                ws.settimeout(None)
                return ws
            except Exception:
                ws.shutdown()
                raise
        self.text = ""
        self.error: Exception | None = None
        self._audio: Queue[bytes | None] = Queue()
        self._cancelled = threading.Event()
        self._done = threading.Event()
        self._socket = None
        threading.Thread(target=self._receive, args=(connect,), daemon=True).start()

    def feed(self, data: bytes) -> None:
        if not self._done.is_set() and not self._cancelled.is_set():
            self._audio.put(data)

    def finish(self) -> str:
        self._audio.put(None)
        if not self._done.wait(8):
            self.cancel()
            raise TimeoutError("流式 ASR 等待最终结果超时")
        if self.error is not None:
            raise self.error
        return self.text.strip()

    def cancel(self) -> None:
        self._cancelled.set()
        self._audio.put(None)
        if self._socket is not None:
            self._socket.abort()

    def _receive(self, connect) -> None:
        socket = None
        try:
            socket = self._socket = connect()
            if self._cancelled.is_set():
                return
            threading.Thread(target=self._send, args=(socket,), daemon=True).start()
            while not self._cancelled.is_set():
                current, last = self._parse(socket.recv())
                self.text = current
                if last:
                    return
        except Exception as exc:
            if self.error is None:
                self.error = exc
        finally:
            self._cancelled.set()
            self._audio.put(None)
            self._done.set()
            if socket is not None:
                socket.shutdown()


    def command(self, action, payload):
        return json.dumps({"header": {"action": action, "streaming": "duplex", "task_id": self.task}, "payload": payload})

    def _send(self, socket):
        try:
            while not self._cancelled.is_set():
                chunk = self._audio.get()
                if self._cancelled.is_set():
                    return
                if chunk is None:
                    socket.send(self.command("finish-task", {"input": {}}))
                    return
                socket.send_binary(chunk)
        except Exception as exc:
            self.error = exc
            socket.abort()

    def _parse(self, packet):
        event = json.loads(packet)
        header = event["header"]
        if header["event"] == "task-failed":
            raise RuntimeError(header.get("error_code", "ASR failed"))
        if header["event"] == "result-generated":
            sentence = event["payload"]["output"]["sentence"]
            if not sentence.get("heartbeat"):
                index = sentence.get("sentence_id", sentence.get("begin_time", 0))
                if index not in self.final_ids:
                    self.segments[index] = sentence.get("text") or ""
                if sentence.get("sentence_end") is True:
                    self.final_ids.add(index)
        done = header["event"] == "task-finished"
        ids = sorted(self.final_ids if done else self.segments)
        return "".join(self.segments[i] for i in ids), done


class QwenTranscriber:
    name = "qwen-message"
    status = "ready"
    progress = 100
    is_ready = True
    last_error = ""

    def __init__(self, settings: Settings):
        self.settings = settings

    def load_model(self, status_callback=None):
        if status_callback:
            status_callback("千问流式语音识别已就绪")

    def transcribe(self, audio_path: Path, status_callback=None) -> str:
        if status_callback:
            status_callback("千问正在转写")
        with wave.open(str(audio_path), "rb") as source:
            if source.getparams()[:3] != (1, 2, 16000):
                raise RuntimeError("千问流式 ASR 需要 16kHz 单声道 PCM")
            stream = self.open_stream()
            try:
                while frames := source.readframes(3200):
                    stream.feed(frames)
                return stream.finish()
            finally:
                stream.cancel()


    def open_stream(self, context=""):
        return QwenStream(self.settings, context)
