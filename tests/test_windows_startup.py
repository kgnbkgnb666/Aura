from contextlib import nullcontext
import sys
from types import SimpleNamespace
from unittest.mock import Mock

import pytest

from aura.windows_startup import restore_missing_startup_entry


@pytest.mark.parametrize("approval,registered,restored", [
    (bytes([2]) + bytes(11), False, True),
    (bytes([3]) + bytes(10) + bytes([1]), False, False),
    (bytes([2]) + bytes(11), True, False),
])
def test_packaged_startup_repairs_only_missing_enabled_entry(
    tmp_path, monkeypatch, approval, registered, restored,
):
    exe = tmp_path / "aura.exe"
    exe.touch()
    monkeypatch.setattr("aura.windows_startup.sys.platform", "win32")
    monkeypatch.setattr("aura.windows_startup.sys.frozen", True, raising=False)
    monkeypatch.setattr("aura.windows_startup.sys.executable", str(tmp_path / "aura-sidecar.exe"))
    set_value = Mock()

    def query(key, name):
        assert name == "Aura"
        if "StartupApproved" in key:
            return approval, 3
        if not registered:
            raise FileNotFoundError
        return "existing command", 1

    monkeypatch.setitem(sys.modules, "winreg", SimpleNamespace(
        OpenKey=lambda _, path, **kwargs: nullcontext(path),
        QueryValueEx=query, SetValueEx=set_value, HKEY_CURRENT_USER=0,
        REG_BINARY=3, REG_SZ=1, KEY_QUERY_VALUE=1, KEY_SET_VALUE=2,
    ))
    restore_missing_startup_entry(True)
    if restored:
        assert set_value.call_args.args[1:] == ("Aura", 0, 1, f'"{exe}" --minimized')
    else:
        set_value.assert_not_called()
