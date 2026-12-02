"""Identify the foreground program without inspecting document or window titles."""
import ctypes
import os
from ctypes import wintypes
from pathlib import Path


def foreground_app():
    if os.name != "nt":
        return ""
    user = ctypes.WinDLL("user32")
    kernel = ctypes.WinDLL("kernel32")
    user.GetForegroundWindow.restype = wintypes.HWND
    pid = wintypes.DWORD()
    window = wintypes.HWND(user.GetForegroundWindow())
    user.GetWindowThreadProcessId(window, ctypes.byref(pid))
    kernel.OpenProcess.restype = wintypes.HANDLE
    handle = wintypes.HANDLE(kernel.OpenProcess(0x1000, False, pid))
    if not handle:
        return ""
    try:
        size = wintypes.DWORD(32768)
        path = ctypes.create_unicode_buffer(size.value)
        if kernel.QueryFullProcessImageNameW(handle, 0, path, ctypes.byref(size)):
            app = Path(path.value).name.casefold()
            if app in {"chrome.exe", "msedge.exe", "firefox.exe", "brave.exe"}:
                title = ctypes.create_unicode_buffer(512)
                user.GetWindowTextW(window, title, len(title))
                for site in ("gmail", "outlook", "qq邮箱", "网易邮箱", "google docs", "腾讯文档", "飞书文档", "google 文档"):
                    if site in title.value.casefold():
                        return app + "/" + site
                # Unidentified tabs can belong to unrelated web applications.
                return ""
            return app
        return ""
    finally:
        kernel.CloseHandle(handle)
