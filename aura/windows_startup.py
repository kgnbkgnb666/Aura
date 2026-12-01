from __future__ import annotations

import logging
import sys
from pathlib import Path


def restore_missing_startup_entry(enabled: bool) -> None:
    """Restore a previously enabled registration lost during an installer upgrade."""
    if not enabled or sys.platform != "win32" or not getattr(sys, "frozen", False):
        return

    import winreg

    name = "Aura"
    run = r"Software\Microsoft\Windows\CurrentVersion\Run"
    approval = r"Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run"
    exe = Path(sys.executable).with_name("aura.exe")
    if not exe.is_file():
        return
    try:
        try:
            with winreg.OpenKey(winreg.HKEY_CURRENT_USER, approval) as key:
                value, kind = winreg.QueryValueEx(key, name)
        except FileNotFoundError:
            pass
        else:
            # As in the autostart plugin, a nonzero timestamp marks an OS override.
            if kind != winreg.REG_BINARY or len(value) < 8 or any(value[-8:]):
                return
        with winreg.OpenKey(
            winreg.HKEY_CURRENT_USER, run, access=winreg.KEY_QUERY_VALUE | winreg.KEY_SET_VALUE
        ) as key:
            try:
                winreg.QueryValueEx(key, name)
                return
            except FileNotFoundError:
                winreg.SetValueEx(key, name, 0, winreg.REG_SZ, f'"{exe}" --minimized')
    except FileNotFoundError:
        return
    except OSError:
        logging.getLogger("aura").warning("Could not restore the Aura startup entry")
