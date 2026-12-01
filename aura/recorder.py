from __future__ import annotations

import tempfile
import sys
from collections import Counter
from uuid import uuid4
import threading
import time
import wave
from pathlib import Path
from typing import Callable

import numpy as np

from .models import DeviceInfo, RecordingResult


VolumeCallback = Callable[[float], None]


class AudioRecorder:
    format_name = "paInt16"
    channels = 1
    rate = 16000
    chunk = 1024

    def __init__(
        self,
        input_device_index: int | None = None,
        volume_callback: VolumeCallback | None = None,
        *,
        meter_only: bool = False,
    ) -> None:
        self.input_device_index = input_device_index
        self.volume_callback = volume_callback
        self.meter_only = meter_only
        self.audio_callback: Callable[[bytes], None] | None = None
        self.id = uuid4().hex
        self.preview_cursor = 0
        self._frames: list[bytes] = []
        self._recording = False
        self._audio = None
        self._stream = None
        self._thread: threading.Thread | None = None
        self._capture_channels = self.channels
        self._capture_chunk = self.chunk
        self._resampler = None

    @staticmethod
    def _pyaudio():
        try:
            import pyaudio
        except ImportError as exc:
            raise RuntimeError("PyAudio is not installed. Run: pip install pyaudio") from exc
        return pyaudio

    @classmethod
    def list_input_devices(cls) -> list[DeviceInfo]:
        pyaudio = cls._pyaudio()
        audio = pyaudio.PyAudio()
        try:
            return cls._input_devices(audio, pyaudio)
        finally:
            audio.terminate()

    @classmethod
    def _input_devices(cls, audio, pyaudio) -> list[DeviceInfo]:
        all_devices = [
            info for index in range(audio.get_device_count())
            if (info := audio.get_device_info_by_index(index))["maxInputChannels"] > 0
        ]
        try:
            default_index = audio.get_default_input_device_info()["index"]
        except OSError:
            default_index = None
        visible = all_devices
        if sys.platform == "win32":
            for api_type in (pyaudio.paWASAPI, pyaudio.paMME):
                try:
                    host = audio.get_host_api_info_by_type(api_type)
                except OSError:
                    continue
                endpoints = [info for info in all_devices if info["hostApi"] == host["index"]]
                if endpoints:
                    visible = endpoints
                    default_index = host["defaultInputDevice"]
                    break
        names = Counter(info["name"] for info in visible)
        visible_indexes = {info["index"] for info in visible}
        return [
            DeviceInfo(
                index=info["index"],
                name=info["name"],
                max_input_channels=info["maxInputChannels"],
                default_sample_rate=int(info["defaultSampleRate"]),
                is_default_input=info["index"] == default_index,
                legacy_indexes=[
                    other["index"] for other in all_devices
                    if other["index"] not in visible_indexes and other["name"] == info["name"]
                ] if names[info["name"]] == 1 else [],
            )
            for info in visible
        ]

    def _open_stream(self, pyaudio):
        devices = self._input_devices(self._audio, pyaudio)
        selected = next((
            device for device in devices if self.input_device_index is not None
            and (device.index == self.input_device_index or self.input_device_index in device.legacy_indexes)
        ), None)
        selected = selected or next((device for device in devices if device.is_default_input), None)
        index = selected.index if selected else self.input_device_index
        rate = self.rate
        channels = self.channels
        self._resampler = None
        if selected:
            try:
                self._audio.is_format_supported(
                    rate, input_device=index, input_channels=channels, input_format=pyaudio.paInt16
                )
            except ValueError:
                rate = selected.default_sample_rate
                try:
                    self._audio.is_format_supported(
                        rate, input_device=index, input_channels=channels, input_format=pyaudio.paInt16
                    )
                except ValueError:
                    channels = selected.max_input_channels
        if rate != self.rate:
            import soxr

            self._resampler = soxr.ResampleStream(rate, self.rate, 1, dtype="int16", quality="LQ")
        self._capture_channels = channels
        self._capture_chunk = max(1, round(self.chunk * rate / self.rate))
        return self._audio.open(
            format=pyaudio.paInt16, channels=channels, rate=rate, input=True,
            input_device_index=index, frames_per_buffer=self._capture_chunk,
        )

    def start(self) -> None:
        if self._recording:
            return
        pyaudio = self._pyaudio()
        self._frames = []
        self._audio = pyaudio.PyAudio()
        try:
            self._stream = self._open_stream(pyaudio)
        except Exception:
            self._audio.terminate()
            self._audio = None
            raise
        self._recording = True
        self._thread = threading.Thread(target=self._read_loop, daemon=True)
        self._thread.start()

    def _read_loop(self) -> None:
        while self._recording:
            data = self._stream.read(self._capture_chunk, exception_on_overflow=False)
            samples = np.frombuffer(data, dtype=np.int16)
            if self._capture_channels != 1:
                samples = samples.reshape(-1, self._capture_channels).mean(axis=1).astype(np.int16)
            if self._resampler is not None:
                samples = self._resampler.resample_chunk(samples)
            self._consume(samples)

    def _consume(self, samples: np.ndarray) -> None:
        if not samples.size:
            return
        if not self.meter_only or self.audio_callback:
            data = samples.tobytes()
            if not self.meter_only:
                self._frames.append(data)
            if self.audio_callback:
                self.audio_callback(data)
        if self.volume_callback:
            self.volume_callback(float(np.abs(samples.astype(np.int32)).mean()))

    @staticmethod
    def _boost_quiet(audio: bytes, samples, peak: int) -> bytes:
        if 0 < peak < 8192:
            return (samples * min(12.0, 8192 / peak)).astype(np.int16).tobytes()
        return audio

    def preview_chunk(self) -> bytes:
        # The audio thread only appends. Advance over a fixed, non-overlapping range.
        start = self.preview_cursor
        end = min(len(self._frames), start + 8 * self.rate // self.chunk)
        if (end - start) * self.chunk < self.rate * 1.4:
            return b""
        audio = b"".join(self._frames[start:end])
        self.preview_cursor = end
        samples = np.frombuffer(audio, dtype=np.int16).astype(np.int32)
        return self._boost_quiet(audio, samples, int(np.abs(samples).max()))

    def stop(self, min_duration_seconds: float = 0.4, min_average_volume: float = 40, *, boost_quiet: bool = False) -> RecordingResult:
        if not self._recording:
            raise RuntimeError("Recorder is not recording.")
        self._recording = False
        if self._thread:
            self._thread.join(timeout=1.5)

        sample_width = None
        try:
            pyaudio = self._pyaudio()
            sample_width = self._audio.get_sample_size(pyaudio.paInt16)
        finally:
            if self._stream:
                self._stream.stop_stream()
                self._stream.close()
            if self._audio:
                self._audio.terminate()
            self._stream = None
            self._audio = None

        if self._resampler is not None:
            self._consume(self._resampler.resample_chunk(np.empty(0, dtype=np.int16), last=True))
        if not self._frames:
            raise RuntimeError("No audio was recorded.")

        raw_audio = b"".join(self._frames)
        samples = np.frombuffer(raw_audio, dtype=np.int16).astype(np.int32)
        average_volume = float(np.abs(samples).mean())
        max_volume = int(np.abs(samples).max())
        duration = len(samples) / self.rate
        if duration < min_duration_seconds:
            raise RuntimeError(f"Recording is too short: {duration:.2f}s")
        if average_volume < min_average_volume:
            raise RuntimeError(f"Recording volume is too low: {average_volume:.0f}")

        if boost_quiet:
            raw_audio = self._boost_quiet(raw_audio, samples, max_volume)

        wav_path = Path(tempfile.gettempdir()) / f"aura-{time.time_ns()}.wav"
        with wave.open(str(wav_path), "wb") as wf:
            wf.setnchannels(self.channels)
            wf.setsampwidth(sample_width or 2)
            wf.setframerate(self.rate)
            wf.writeframes(raw_audio)

        self._frames = []
        return RecordingResult(
            wav_path=wav_path,
            duration_seconds=duration,
            average_volume=average_volume,
            max_volume=max_volume,
        )

    def cancel(self) -> None:
        """Stop capturing and release the device without producing a recording."""
        if not self._recording:
            return
        self._recording = False
        if self._thread:
            self._thread.join(timeout=1.5)
        try:
            if self._stream:
                self._stream.stop_stream()
                self._stream.close()
        finally:
            if self._audio:
                self._audio.terminate()
            self._stream = None
            self._audio = None
            self._frames = []
