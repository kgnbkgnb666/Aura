# -*- mode: python ; coding: utf-8 -*-
"""PyInstaller spec for Aura's cloud-only sidecar."""

from pathlib import Path
from PyInstaller.utils.hooks import collect_data_files

root = Path(SPECPATH).parent
block_cipher = None

a = Analysis(
    [str(root / 'aura/sidecar_entry.py')],
    pathex=[str(root)],
    binaries=[],
    datas=[(str(root / "aura/assets/asr-test.wav"), "aura/assets")]
          + collect_data_files("pypinyin", includes=["**/*.json"])
          + collect_data_files("cmudict", includes=["data/cmudict.dict", "data/LICENSE"]),
    hiddenimports=[],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    win_no_prefer_redirects=False,
    win_private_assemblies=False,
    cipher=block_cipher,
    noarchive=False,
)

pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.zipfiles,
    a.datas,
    [],
    name='aura-sidecar-x86_64-pc-windows-msvc',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,  # No console window
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)
