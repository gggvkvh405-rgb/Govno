# scd-package

Native release packaging, signing, and update manifest CLI for ByAzen.

## Subcommands

- `mac-app`: assembles `byazen.app` (`app.byazen.desktop`, `sc://` URL scheme, `icon.icns`, entitlements), signs via `codesign`, optionally notarizes and staples when Apple credentials are set, and packs `byazen_<arch>.app.tar.gz`.
- `dmg-bg`: renders the styled macOS DMG background PNGs at 1x (`680x440`) and 2x (`1360x880`) with `scd-paint`.
- `mac-dmg`: combines 1x/2x backgrounds via `tiffutil`, creates and styles the HFS+ DMG window via `hdiutil` and Finder AppleScript, converts to compressed UDZO `byazen_<arch>.dmg`, signs, and optionally notarizes.
- `linux-deb`: builds `byazen_<arch>.deb` in pure Rust with `/usr/bin/byazen`, hicolor icons, `.desktop` (`x-scheme-handler/sc`), and AppStream metainfo.
- `linux-rpm`: builds `byazen.<arch>.rpm` in pure Rust with the same layout and runtime dependencies (`alsa-lib`, `gtk3`, `webkit2gtk4.1`).
- `linux-appimage`: stages `AppDir` with WebKitGTK helpers and metainfo, then invokes `linuxdeploy` with the pinned GTK plugin to produce `byazen_<arch>.AppImage`.
- `windows-setup`: stages `byazen.exe` and `uninstall.exe`, builds `scd-installer-windows` (`byazen-setup`), and writes `byazen_x64-setup.exe`.
- `windows-msi`: renders the WiX 3 `main.wxs` (preserving the app `UpgradeCode` and `Path` GUID, `sc://` protocol keys, `autostart.wxs`, and `AUTOLAUNCHAPP`/`LAUNCHAPPARGS`) and compiles `byazen_x64_en-US.msi`.
- `webview2`: downloads Microsoft's Evergreen `MicrosoftEdgeWebview2Setup.exe` bootstrapper and verifies its Authenticode signature on Windows.
- `metainfo`: renders `installer/linux/app.byazen.desktop.metainfo.xml` for a release tag, optionally rewriting `<id>` and `<launchable>` for Flatpak (`io.github.gggvkvh405-rgb.ByAzen`).
- `sign` / `verify`: signs updater artifacts with `minisign` (`timestamp:...\tfile:...\tversion:...` trusted comment, base64 `.sig`) and verifies signatures with `minisign-verify`.
- `manifest`: builds tag-pinned, `images.scnative.dev`-mirrored `latest.json` and verifies every signature when `TAURI_UPDATER_PUBKEY` is supplied.
