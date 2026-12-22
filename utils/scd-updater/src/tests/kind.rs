use std::path::Path;

use base64::Engine as _;
use base64::engine::general_purpose::STANDARD;

use crate::flatpak::{FlatpakScope, scope_from_info};
use crate::kind::{
    InstallKind, LinuxProbe, classify_linux, classify_macos, classify_windows, install_path,
};
use crate::mirror::{mirrored, origin_of};

#[test]
fn windows_installer_layouts() {
    let roots = vec!["C:\\Program Files".to_string()];
    let nsis =
        Path::new("C:\\Users\\me\\AppData\\Local\\byazen\\byazen.exe");
    let msi = Path::new("C:\\Program Files\\byazen\\byazen.exe");
    let portable = Path::new("D:\\apps\\byazen-portable.exe");
    assert_eq!(classify_windows(nsis, true, &roots), InstallKind::Nsis);
    assert_eq!(classify_windows(msi, false, &roots), InstallKind::Msi);
    assert_eq!(
        classify_windows(portable, false, &roots),
        InstallKind::Portable
    );
    assert_eq!(classify_windows(msi, false, &[]), InstallKind::Portable);
}

#[test]
fn macos_bundle_detection() {
    let bundled =
        Path::new("/Applications/byazen.app/Contents/MacOS/byazen");
    let loose = Path::new("/Users/me/src/target/release/byazen");
    assert_eq!(classify_macos(bundled), InstallKind::MacApp);
    assert_eq!(classify_macos(loose), InstallKind::Source);
    assert_eq!(
        install_path(InstallKind::MacApp, bundled),
        Path::new("/Applications/byazen.app")
    );
}

#[test]
fn linux_channels() {
    let system = Path::new("/usr/bin/byazen");
    let home = Path::new(
        "/home/pi/Govno/desktop/src-tauri/target/release/byazen",
    );
    let flatpak = LinuxProbe {
        flatpak: true,
        ..LinuxProbe::default()
    };
    assert_eq!(
        classify_linux(Path::new("/app/bin/byazen"), &flatpak),
        InstallKind::Flatpak
    );
    let appimage = LinuxProbe {
        appimage: true,
        ..LinuxProbe::default()
    };
    assert_eq!(
        classify_linux(
            Path::new("/tmp/.mount_x/usr/bin/byazen"),
            &appimage
        ),
        InstallKind::AppImage
    );
    let deb = LinuxProbe {
        dpkg_entry: true,
        rpm: true,
        ..LinuxProbe::default()
    };
    assert_eq!(classify_linux(system, &deb), InstallKind::Deb);
    let aur = LinuxProbe {
        pacman: true,
        ..LinuxProbe::default()
    };
    assert_eq!(classify_linux(system, &aur), InstallKind::Aur);
    let rpm = LinuxProbe {
        rpm: true,
        ..LinuxProbe::default()
    };
    assert_eq!(classify_linux(system, &rpm), InstallKind::Rpm);
    assert_eq!(classify_linux(home, &deb), InstallKind::Source);
    assert_eq!(
        classify_linux(system, &LinuxProbe::default()),
        InstallKind::Source
    );
}

#[test]
fn only_bundles_the_updater_can_replace_self_update() {
    assert!(InstallKind::Nsis.self_updatable());
    assert!(InstallKind::Msi.self_updatable());
    assert!(InstallKind::MacApp.self_updatable());
    assert!(InstallKind::AppImage.self_updatable());
    assert!(!InstallKind::Portable.self_updatable());
    assert!(!InstallKind::Deb.self_updatable());
    assert!(!InstallKind::Rpm.self_updatable());
    assert!(!InstallKind::Aur.self_updatable());
    assert!(!InstallKind::Flatpak.self_updatable());
    assert!(!InstallKind::Source.self_updatable());
}

#[test]
fn reads_the_flatpak_scope_from_the_app_path() {
    let user = "[Application]\nname=io.github.x\n\n[Instance]\napp-path=/home/me/.local/share/flatpak/app/io.github.x/x86_64/stable/abc/files\n";
    let system = "[Instance]\ninstance-id=1\napp-path=/var/lib/flatpak/app/io.github.x/x86_64/stable/abc/files\n";
    assert_eq!(scope_from_info(user), Some(FlatpakScope::User));
    assert_eq!(scope_from_info(system), Some(FlatpakScope::System));
}

#[test]
fn missing_flatpak_instance_path_has_no_scope() {
    assert_eq!(scope_from_info("[Application]\napp-path=/x\n"), None);
    assert_eq!(scope_from_info(""), None);
}

#[test]
fn decodes_the_mirrored_github_url() {
    let origin = "https://github.com/gggvkvh405-rgb/Govno/releases/latest/download/app_1.0.0_x64-setup.exe";
    let mirror = format!(
        "https://mirror.test/x-target/{}",
        STANDARD.encode(origin)
    );
    assert_eq!(origin_of(&mirror).as_deref(), Some(origin));
    assert_eq!(mirrored("https://mirror.test/", origin), mirror);
}

#[test]
fn plain_urls_have_no_origin() {
    assert!(origin_of("https://github.com/a/b/releases/latest/download/latest.json").is_none());
    assert!(origin_of("https://mirror.test/x-target/not*base64").is_none());
    assert!(origin_of("not a url").is_none());
}
