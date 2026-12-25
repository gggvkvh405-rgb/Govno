fn main() {
    let tmp = tempfile::Builder::new().suffix(".ico").tempfile().unwrap();
    std::fs::copy("icon.ico", tmp.path()).unwrap();
    let win = tauri_build::WindowsAttributes::new().window_icon_path(tmp.path());
    tauri_build::try_build(tauri_build::Attributes::new().windows_attributes(win)).unwrap();
}
