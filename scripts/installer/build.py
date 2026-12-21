#!/usr/bin/env python3
"""Сборка ByAzen-Setup.exe (Windows-инсталлятор ByAzen).

Пайплайн:
  1. staging payload: stage/{install.ps1 (UTF-8 BOM), ByAzen.ico, app/**}
  2. zip payload -> app.zip
  3. staging build: main.c (подставлен URL Electron), setup.rc,
     bootstrap.ps1 (UTF-8 BOM), app.zip, ByAzen.ico
  4. zig rc: ресурсы (иконка, VERSIONINFO, RCDATA app.zip + bootstrap.ps1)
  5. zig cc: лаунчер x86_64-windows-gnu + .res -> ByAzen-Setup.exe
     (данные только в .rsrc — ничего не приклеено к хвосту PE)
  6. валидация PE / подсистема / .rsrc / BOM / URL

Антивирусные эвристики, которые закрыты этой схемой:
  - нет -EncodedCommand (base64-обфускация PowerShell);
  - нет overlay-данных в конце PE (self-extracting/packer);
  - скрипт PowerShell ничего не качает — скачивание делает
    лаунчер штатным WinAPI URLDownloadToFile.
"""
from __future__ import annotations

import json
import shutil
import struct
import subprocess
import sys
import zipfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
INSTALLER = REPO / "scripts" / "installer"
WORK = Path("/tmp/byazen-installer")
STAGE = WORK / "stage"   # корень payload-зипа
B = WORK / "b"           # каталог сборки (rc/cc)
DIST = REPO / "dist"

PAYLOAD_DIRS = ("src", "assets", "vendor", "node_modules")
PAYLOAD_FILES = ("package.json", "search-text.js")


def sh(cmd, cwd=None):
    print("+", " ".join(str(c) for c in cmd), flush=True)
    p = subprocess.run([str(c) for c in cmd], cwd=str(cwd) if cwd else None)
    if p.returncode != 0:
        sys.exit(f"command failed with code {p.returncode}")


def zig(*args, cwd=None):
    """zig CLI; фолбэк — пакет ziglang из pip (как в исходном build.py)."""
    try:
        p = subprocess.run(["zig", *map(str, args)], cwd=str(cwd) if cwd else None)
    except FileNotFoundError:
        sh([sys.executable, "-m", "ziglang", *map(str, args)], cwd=cwd)
        return
    if p.returncode == 0:
        return
    sys.exit(f"zig failed with code {p.returncode}")


def electron_zip_url() -> str:
    lock = json.loads((REPO / "package-lock.json").read_text(encoding="utf-8"))
    ver = lock["packages"]["node_modules/electron"]["version"]
    return (
        "https://github.com/electron/electron/releases/download/"
        f"v{ver}/electron-v{ver}-win32-x64.zip"
    )


def stage_payload():
    if WORK.exists():
        shutil.rmtree(WORK)
    app = STAGE / "app"
    app.mkdir(parents=True)
    B.mkdir(parents=True)
    for name in PAYLOAD_FILES:
        src = REPO / name
        if not src.is_file():
            sys.exit(f"missing payload file: {src}")
        shutil.copy2(src, app / name)
    for name in PAYLOAD_DIRS:
        src = REPO / name
        if not src.is_dir():
            sys.exit(f"missing payload dir: {src} - run: npm install --omit=dev")
        shutil.copytree(src, app / name, symlinks=True)
    # install.ps1: в staging — UTF-8 c BOM, иначе PowerShell 5.1 прочитает
    # кириллицу как ANSI. URL больше не подставляется: качает лаунчер.
    text = (INSTALLER / "install.ps1").read_text(encoding="utf-8")
    if "__ELECTRON_URL__" in text:
        sys.exit("install.ps1 still contains __ELECTRON_URL__ (should not download)")
    (STAGE / "install.ps1").write_text(text.lstrip("\ufeff"), encoding="utf-8-sig")
    shutil.copy2(INSTALLER / "ByAzen.ico", STAGE / "ByAzen.ico")


def make_zip(zip_path: Path):
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for f in sorted(STAGE.rglob("*")):
            if f.is_file():
                z.write(f, f.relative_to(STAGE).as_posix())
    print(f"payload zip: {zip_path.stat().st_size:,} bytes")
    with zipfile.ZipFile(zip_path) as z:
        names = z.namelist()
    assert "install.ps1" in names, "install.ps1 not at zip root"
    assert "app/package.json" in names, "app/package.json missing"
    assert "ByAzen.ico" in names, "ByAzen.ico missing"


def stage_build():
    url = electron_zip_url()
    src = (INSTALLER / "main.c").read_text(encoding="utf-8")
    if "__ELECTRON_URL__" not in src:
        sys.exit("main.c: __ELECTRON_URL__ placeholder not found")
    (B / "main.c").write_text(src.replace("__ELECTRON_URL__", url), encoding="utf-8")
    shutil.copy2(INSTALLER / "setup.rc", B / "setup.rc")
    shutil.copy2(INSTALLER / "ByAzen.ico", B / "ByAzen.ico")
    if not (B / "app.zip").exists():
        sys.exit("app.zip not staged for rc")
    # bootstrap.ps1 — в PE-ресурс, c BOM (читается через powershell -File)
    text = (INSTALLER / "bootstrap.ps1").read_text(encoding="utf-8")
    (B / "bootstrap.ps1").write_text(text.lstrip("\ufeff"), encoding="utf-8-sig")


def validate(exe: Path, app_zip: Path, url: str):
    data = exe.read_bytes()
    assert data[:2] == b"MZ", "not MZ"
    e = struct.unpack_from("<I", data, 0x3C)[0]
    assert data[e:e + 4] == b"PE\0\0", "not PE"
    machine = struct.unpack_from("<H", data, e + 4)[0]
    nsec = struct.unpack_from("<H", data, e + 6)[0]
    opt_size = struct.unpack_from("<H", data, e + 20)[0]
    opt = e + 24
    magic = struct.unpack_from("<H", data, opt)[0]
    subsystem = struct.unpack_from("<H", data, opt + 68)[0]
    assert machine == 0x8664, hex(machine)
    assert magic == 0x20B, hex(magic)
    assert subsystem == 2, f"subsystem={subsystem} (want 2 GUI)"
    rsrc_size = 0
    sec = opt + opt_size
    for i in range(nsec):
        s = sec + 40 * i
        name = data[s:s + 8].rstrip(b"\0")
        rsize = struct.unpack_from("<I", data, s + 16)[0]
        if name == b".rsrc":
            rsrc_size = rsize
    zsize = app_zip.stat().st_size
    assert rsrc_size >= zsize, f".rsrc {rsrc_size} < app.zip {zsize}"
    assert b"__ELECTRON_URL__" not in data, "URL placeholder left in exe"
    assert url.encode("utf-16-le") in data, "electron url string missing"
    assert b"__BOOT_B64__" not in data, "old b64 placeholder present"
    assert b"BYAZPAYL" not in data, "old overlay trailer present"
    assert (B / "bootstrap.ps1").read_bytes()[:3] == b"\xef\xbb\xbf", "bootstrap BOM"
    assert (STAGE / "install.ps1").read_bytes()[:3] == b"\xef\xbb\xbf", "install.ps1 BOM"
    print(f"PASS: PE32+ x64 GUI, .rsrc={rsrc_size:,} >= zip {zsize:,}, "
          "no overlay, no EncodedCommand payload, BOM ok, URL ok")


def main():
    print("== stage payload ==")
    stage_payload()
    print("== zip payload ==")
    make_zip(B / "app.zip")
    print("== stage build ==")
    stage_build()
    print("== rc ==")
    zig("rc", "setup.rc", "setup.res", cwd=B)
    print("== cc ==")
    zig("cc", "-target", "x86_64-windows-gnu", "-O2", "-municode",
        "-Wl,--subsystem,windows",
        "main.c", "setup.res", "-o", "ByAzen-Setup.exe",
        "-luser32", "-lgdi32", "-lcomctl32", "-lole32", "-lurlmon",
        "-lkernel32", cwd=B)
    exe = B / "ByAzen-Setup.exe"
    print(f"built: {exe} ({exe.stat().st_size:,} bytes)")
    print("== validate ==")
    validate(exe, B / "app.zip", electron_zip_url())
    print("== copy ==")
    DIST.mkdir(exist_ok=True)
    for dest in (DIST / "ByAzen-Setup.exe", REPO / "ByAzen-Setup.exe",
                 REPO / "share" / "ByAzen-Setup.exe"):
        dest.parent.mkdir(exist_ok=True)
        shutil.copy2(exe, dest)
        print(f"  -> {dest} ({dest.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
