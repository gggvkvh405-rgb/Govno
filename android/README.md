# ByAzen for Android

Android front-end for the **ByAzen** media player (a rebrand of mpv).

This directory contains a fork of [mpv-android](https://github.com/mpv-android/mpv-android)
adapted to ByAzen: the app name, icon set, palette and configuration file names
follow the ByAzen branding, and `libmpv` is built from the ByAzen source tree in
the parent directory instead of upstream mpv.

## Features

- Hardware and software video decoding (FFmpeg + libmpv)
- Gesture-based seeking, volume/brightness control
- libass subtitle rendering, secondary subtitles
- gpu-next / libplacebo rendering with scalers, debanding and interpolation
- Network streams, background playback, Picture-in-Picture, Android TV support

## Building

The app is built by the `android-apk` GitHub Actions workflow
(`.github/workflows/android-apk.yml`), which produces installable APKs and
attaches them to a release.

To build locally on Linux/macOS:

```sh
cd android
./buildscripts/download.sh     # SDK, NDK and dependency sources
BYAZEN_SRC="$(realpath ..)" ./buildscripts/include/ci.sh install
./buildscripts/include/ci.sh build
```

The APKs end up in `app/build/outputs/apk/{default,allstorage}/{debug,release}/`.

`BYAZEN_SRC` points at the player source tree that should be used for `libmpv`;
when it is not set, the scripts fall back to downloading upstream mpv.

## Identity

| | |
| --- | --- |
| App name | ByAzen |
| Application id | `app.byazen` (`app.byazen.allstorage` for the all-files flavour) |
| Internal Java package | `is.xyz.mpv` (kept for JNI/ABI compatibility) |
| Config file | `byazen.conf` (in the app's private `filesDir`) |
| Palette | black `#000000` on white / white on black |

## License

Same as mpv-android and mpv: GPLv2+ / LGPLv2.1+. See `LICENSE` here and
`LICENSE.GPL` / `LICENSE.LGPL` in the repository root.
