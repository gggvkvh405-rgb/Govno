<div align="center">

<img width="160" src="assets/branding/byazen-icon.png" alt="ByAzen icon">

# ByAzen

**A free, open source, cross-platform media player.**
Fast, minimal, keyboard driven — and 100% in black and white.

</div>

---

ByAzen is a rebranded and independently maintained build of the
[mpv](https://github.com/mpv-player/mpv) media player. It inherits mpv's
playback engine, its scriptable client API and its obsession with doing one
thing well: playing media.

The project keeps mpv's rock-solid foundation while giving it its own
identity — name, icons, desktop integration, config locations and packaging.

## Features

- 🎬 Plays nearly every video and audio format (via FFmpeg, libass, libplacebo).
- 🖼️ High quality GPU video output: OpenGL, Vulkan, D3D11, Metal, Wayland, X11.
- 🎨 Colour management, HDR tone mapping, frame timing and interpolation.
- ⚡ Hardware video decoding on Linux, Windows and macOS.
- 🧩 Lua and JavaScript scripting, plus a stable C client API (`libmpv`).
- 🪶 Tiny footprint, no telemetry, no ads, no accounts.
- ⌨️ Fully controllable from the keyboard and the command line.
- 🖤 Monochrome by design — a black & white icon set and UI.

## Download

Builds are published on the repository's
[releases page](https://github.com/gggvkvh405-rgb/Govno/releases). Package
recipes (AUR, winget, Homebrew, Flatpak, Chocolatey…) are kept in
`packaging/`-style directories inherited from mpv where applicable.

### Android

The phone app is built by the `android-apk` workflow and attached to the
`android-*` releases. Download `byazen-universal-debug.apk`, allow installing
from unknown sources and open it. The app is a rebranded
[mpv-android](https://github.com/mpv-android/mpv-android) (`app.byazen`) whose
`libmpv` is built from this very tree — see [`android/README.md`](android/README.md).

## Building from source

Dependencies are the same as for mpv; see
[`DOCS/compile-windows.md`](DOCS/compile-windows.md) for Windows and the
upstream mpv build instructions for other platforms.

```sh
meson setup build
meson compile -C build
sudo meson install -C build   # optional
```

Run it:

```sh
./build/byazen path/to/media.mkv
```

## Where things live

| What | Path |
| --- | --- |
| User config | `~/.config/byazen/` (`byazen.conf`, `input.conf`, `scripts/`) |
| System config | `/etc/byazen/` |
| Cache | `~/.cache/byazen/` |
| Watch-later state | `~/.local/state/byazen/` |
| Windows config | `%APPDATA%\byazen\` |
| macOS cache | `~/Library/Caches/app.byazen/` |

Existing `mpv.conf` files are still read as a fallback, so migration is
painless.

## Command line

```sh
byazen --help
byazen --list-options
byazen --version
```

Most mpv documentation applies directly: the options, properties and
commands are the same. The reference manual shipped here is
[`DOCS/man/byazen.rst`](DOCS/man/byazen.rst).

## Icons and branding

The ByAzen mark is a monochrome play glyph built from the letter **A**:

| Asset | Description |
| --- | --- |
| `etc/byazen.svg` | scalable app icon (black on white) |
| `etc/byazen-inverse.svg` | scalable app icon, inverted (white on black) |
| `etc/byazen-symbolic.svg` | monochrome symbolic icon for menus |
| `etc/byazen-icon-8bit-*.png` | 16/32/64/128 px raster icons embedded in the binary |
| `etc/byazen-icon.ico` | Windows icon |
| `assets/branding/` | brand assets for docs, stores and README |

See [`BRANDING.md`](BRANDING.md) for the palette, clear-space rules and the
list of user-visible strings.

## License

ByAzen is free software, derived from mpv, MPlayer and mplayer2.

- Player: **GPLv2 or later** — see [`LICENSE.GPL`](LICENSE.GPL)
- Client library / parts of the code: **LGPLv2.1 or later** — see [`LICENSE.LGPL`](LICENSE.LGPL)

Upstream copyright notices are preserved in every source file and in
[`Copyright`](Copyright). ByAzen keeps the same license as mpv and does not
relicense anything.
