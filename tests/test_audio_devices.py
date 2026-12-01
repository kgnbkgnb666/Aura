from types import SimpleNamespace

from aura.recorder import AudioRecorder


def test_windows_lists_wasapi_endpoints_and_preserves_old_selection(monkeypatch):
    monkeypatch.setattr("aura.recorder.sys.platform", "win32")
    devices = [
        (0, 0, "Microsoft Sound Mapper - Input"),
        (1, 0, "麦克风"),
        (2, 1, "麦克风"),
        (3, 2, "麦克风"),
        (4, 3, "乱码驱动名称"),
    ]
    inputs = [
        dict(index=index, hostApi=host, name=name, maxInputChannels=1, defaultSampleRate=48000)
        for index, host, name in devices
    ]
    audio = SimpleNamespace(
        get_device_count=lambda: len(inputs),
        get_device_info_by_index=inputs.__getitem__,
        get_default_input_device_info=lambda: inputs[1],
        get_host_api_info_by_type=lambda _: {"index": 2, "defaultInputDevice": 3},
    )
    pyaudio = SimpleNamespace(paWASAPI=13, paMME=2)
    [microphone] = AudioRecorder._input_devices(audio, pyaudio)
    assert (microphone.index, microphone.name, microphone.is_default_input) == (3, "麦克风", True)
    assert microphone.legacy_indexes == [1, 2]
