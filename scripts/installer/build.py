#!/usr/bin/env python3
"""Build ByAzen-Setup.exe (Windows self-installer).

The installer exe is a small native launcher (zig, PE32+) that runs a PowerShell
bootstrap; the bootstrap extracts the application payload embedded in the exe
tail and runs install.ps1, which downloads the Electron runtime on the user's
machine and assembles the app.

Usage:  python3 scripts/installer/build.py
Output: dist/ByAzen-Setup.exe
"""
import base64
import io
import os
import shutil
import struct
import subprocess
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HERE = os.path.join(ROOT, "scripts", "installer")
DIST = os.path.join(ROOT, "dist")
STAGE = os.path.join("/tmp", "byazen-installer-stage")
OUT = os.path.join(DIST, "ByAzen-Setup.exe")

PAYLOAD_FILES = ["package.json", "search-text.js"]
PAYLOAD_DIRS = ["src", "assets", "vendor", "node_modules"]
MAGIC = b"BYAZPAYL"


def sh(cmd, cwd=None, check=True):
    print("+", " ".join(cmd))
    return subprocess.run(cmd, cwd=cwd, check=check)


def zig(*args, cwd=None):
    return sh([sys.executable, "-m", "ziglang", *args], cwd=cwd)


def build_stage():
    if os.path.exists(STAGE):
        shutil.rmtree(STAGE)
    app = os.path.join(STAGE, "app")
    os.makedirs(app)
    for f in PAYLOAD_FILES:
        shutil.copy2(os.path.join(ROOT, f), os.path.join(app, f))
    for d in PAYLOAD_DIRS:
        src = os.path.join(ROOT, d)
        if not os.path.isdir(src):
            sys.exit(f"missing {d} - run: npm install --omit=dev")
        shutil.copytree(src, os.path.join(app, d), symlinks=True)
    ps1 = open(os.path.join(HERE, "install.ps1"), "rb").read().decode("utf-8")
    ps1 = ps1.replace("__ELECTRON_URL__", electron_zip_url())
    # PowerShell 5.1 reads .ps1 as ANSI unless there is a BOM; the script has
    # Cyrillic UI strings, so emit UTF-8 with BOM.
    with open(os.path.join(STAGE, "install.ps1"), "wb") as f:
        f.write(b"\xef\xbb\xbf" + ps1.encode("utf-8"))
    shutil.copy2(os.path.join(HERE, "ByAzen.ico"), os.path.join(STAGE, "ByAzen.ico"))
    print("stage ready:", STAGE)


def make_payload_zip() -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for root, dirs, files in os.walk(STAGE):
            dirs.sort()
            for fn in sorted(files):
                p = os.path.join(root, fn)
                arc = os.path.relpath(p, STAGE).replace(os.sep, "/")
                z.write(p, arc)
    data = buf.getvalue()
    print(f"payload zip: {len(data) / 1048576:.1f} MB")
    return data


def electron_zip_url() -> str:
    lock = __import__("json").load(open(os.path.join(ROOT, "package-lock.json")))
    ver = None
    for k, v in lock.get("packages", {}).items():
        if k.endswith("node_modules/electron") and v.get("version"):
            ver = v["version"]
    if not ver:
        sys.exit("electron version not found in package-lock.json")
    return (
        "https://github.com/electron/electron/releases/download/"
        f"v{ver}/electron-v{ver}-win32-x64.zip"
    )


def compile_launcher() -> bytes:
    boot = open(os.path.join(HERE, "bootstrap.ps1"), "rb").read().decode("utf-8")
    b64 = base64.b64encode(boot.encode("utf-16-le")).decode("ascii")
    c_src = open(os.path.join(HERE, "main.c"), "rb").read().decode("utf-8")
    c_src = c_src.replace("__BOOT_B64__", b64)
    tmp_c = os.path.join("/tmp", "byazen_main.c")
    with open(tmp_c, "w", encoding="utf-8") as f:
        f.write(c_src)

    res = os.path.join("/tmp", "setup.res")
    zig("rc", "setup.rc", res, cwd=HERE)
    exe = os.path.join("/tmp", "ByAzen-Setup.base.exe")
    zig(
        "cc",
        "-target", "x86_64-windows-gnu",
        "-O2",
        "-Wl,--subsystem,windows",
        "-o", exe,
        tmp_c, res,
    )
    data = open(exe, "rb").read()
    print(f"launcher: {len(data)} bytes")
    return data


def validate_pe(data: bytes):
    assert data[:2] == b"MZ", "no MZ"
    e = struct.unpack_from("<I", data, 0x3C)[0]
    assert data[e:e + 4] == b"PE\0\0", "no PE sig"
    machine = struct.unpack_from("<H", data, e + 4)[0]
    magic = struct.unpack_from("<H", data, e + 24)[0]
    subsys = struct.unpack_from("<H", data, e + 24 + 68)[0]
    assert machine == 0x8664, hex(machine)
    assert magic == 0x20B, hex(magic)
    assert subsys == 2, f"subsystem={subsys} (want 2=GUI)"
    print(f"PE ok: x64 PE32+ GUI")


def main():
    os.makedirs(DIST, exist_ok=True)
    build_stage()
    payload = make_payload_zip()
    launcher = compile_launcher()
    validate_pe(launcher)

    trailer = struct.pack("<Q", len(payload)) + MAGIC
    with open(OUT, "wb") as f:
        f.write(launcher)
        f.write(payload)
        f.write(trailer)

    # post-validate
    data = open(OUT, "rb").read()
    validate_pe(data)
    assert data[-8:] == MAGIC, "bad trailer magic"
    n = struct.unpack("<Q", data[-16:-8])[0]
    assert n == len(payload)
    zip_start = len(data) - 16 - n
    with zipfile.ZipFile(io.BytesIO(data[zip_start:zip_start + n])) as z:
        names = z.namelist()
        assert "install.ps1" in names
        assert "app/package.json" in names
        assert "ByAzen.ico" in names
        print(f"payload entries: {len(names)}")
    print(f"\nOK -> {OUT} ({len(data) / 1048576:.1f} MB)")


if __name__ == "__main__":
    main()
