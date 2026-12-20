# ByAzen branding

ByAzen is a rebrand of the mpv media player. This document records the brand
identity and everything that was renamed.

## Name

- Product name: **ByAzen**
- Executable: `byazen`
- Never written as "Byazen", "BYAZEN" or "By Azen" in user-facing text.

## Palette

The brand is strictly monochrome.

| Role | Light theme | Dark theme |
| --- | --- | --- |
| Mark | `#000000` | `#FFFFFF` |
| Background | `#FFFFFF` | `#000000` |
| Secondary text | `#5A5A5A` | `#A5A5A5` |

No accent colours are used in the icon, the desktop entry or the README.

## The mark

A play triangle whose counter-form reads as the letter **A**, drawn inside a
rounded square. Rules:

- Flat, single-colour glyph, no gradients, no shadows, no outlines.
- Keep the clear space around the glyph equal to at least 1/8 of the icon
  size on every side.
- Minimum useful size: 16×16 px (a dedicated simplified geometry lives in
  `etc/byazen-icon-8bit-*`).
- Always render on a solid background — black mark on white, or white mark on
  black. Never on a coloured or photographic background.

## Asset map

| File | Purpose |
| --- | --- |
| `etc/byazen.svg` | primary scalable app icon, black on white |
| `etc/byazen-inverse.svg` | inverted scalable app icon, white on black |
| `etc/byazen-symbolic.svg` | single-colour symbolic icon for menus/panel |
| `etc/byazen-icon-8bit-16x16.png` … `128x128.png` | raster icons compiled into the binary |
| `etc/byazen-icon.ico` | Windows executable icon |
| `TOOLS/osxbundle/byazen.app/Contents/Resources/icon.icns` | macOS bundle icon |
| `assets/branding/byazen-icon.png` | 1024 px master used by docs/README |
| `assets/branding/byazen-icon-inverse.png` | 1024 px inverted master |
| `assets/branding/byazen-glyph.png` | glyph only, transparent background |
| `assets/branding/byazen-icon-source.png` | original concept render the vector was traced from |

## What was renamed

User-visible:

- `--version` prints `ByAzen <version>`.
- Usage/banner text, window title suffix (`No file - ByAzen`), OSD fallback
  title, X11 WM class, Wayland app id, Windows window class / registration
  name, PulseAudio/JACK client names.
- Config, cache and state directories: `byazen` instead of `mpv`.
  `mpv.conf` is still read as a legacy fallback.
- Config file name `byazen.conf`; completions `byazen`, `_byazen`, `byazen.fish`.
- Desktop entry `byazen.desktop`, AppStream id `app.byazen.ByAzen`,
  metainfo/icon files, Windows `.rc`/manifest, register/unregister scripts.
- Man page title and synopsis (`DOCS/man/byazen.rst`, output `byazen.1`).
- Build: meson project name `byazen`, executable target `byazen`, macOS bundle
  `byazen.app`, installed docs under `share/doc/byazen`.

Intentionally **not** renamed (they are an ABI or a file format, and changing
them would break compatibility for scripts, clients and existing media):

- The `libmpv` library, its soname, `include/mpv/*.h` headers, the
  `mpv_*` C API symbols and the `mpv` pkg-config dependency.
- Source file names such as `demux_mpv.c` / `stream_mpv.c`, the `mpv://`
  stream protocol and the `MPV_*` macros in public headers.
- Third-party/upstream license headers, which keep the original attribution.

## Android app

`android/` is a fork of mpv-android that is built against this tree:

- App label `ByAzen` in every locale, application id `app.byazen`
  (`app.byazen.allstorage` for the full-storage flavour), version
  `0.42.0-byazen`.
- Strictly monochrome icon set generated from
  `assets/branding/byazen-icon-source.png`: legacy launcher icons
  (48–192 px), adaptive-icon foreground (108–432 px), monochrome layer,
  vector `ic_mpv_symbolic.xml` / `mpv_logo.xml`, TV banner and store graphics.
- Palette: black `#000000` and white `#FFFFFF` only.
- The app's config file is `byazen.conf` in the app's private storage.

The Java/Kotlin package stays `is.xyz.mpv` and the JNI entry points are
unchanged — same rule as for `libmpv` above: internal names that are part of an
interface are not renamed.

## Legal

ByAzen is distributed under GPLv2+ / LGPLv2.1+, exactly like mpv. All upstream
copyright notices are retained.
