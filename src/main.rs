#![windows_subsystem = "windows"]
use base64::{Engine, engine::general_purpose::STANDARD};
use music::field;
use serde_json::{Value, json};
use std::{
    fs,
    path::{Path, PathBuf},
    sync::{
        Mutex,
        atomic::{AtomicU64, Ordering},
    },
    time::Duration,
};
use tauri::{Emitter, Manager, WebviewWindow};
type Res<T> = Result<T, String>;
mod catalog;
mod collection;
mod local;
mod update;
mod metadata;
mod desktop;
mod library_io;
mod keys;
mod output;
mod music;
mod guest;
mod stream;
mod text;
mod auth;
mod storage;
mod ipc;
mod lyrics;
use storage::{read, persist, merge};
use lyrics::lyrics;
struct Data {
    favorites: catalog::Cache,
    dislikes: catalog::Cache,
    streams: stream::Streams,
    dir: PathBuf,
    settings: Mutex<Value>,
    auth: Mutex<Value>,
    client: reqwest::Client,
    keys: Value,
    wave: tokio::sync::Mutex<music::Wave>,
    serial: AtomicU64,
    downloads: PathBuf,
}
// Keys compiled in from tools/local.json can be overridden at runtime by a
// local.json placed in the app-data dir or next to the executable (exe dir wins).
// Only non-empty string values override, so the empty template never clobbers real keys.
fn merge_keys(base: &mut Value, extra: &Value) {
    let Some(extra) = extra.as_object() else { return };
    for (k, v) in extra {
        if v.as_str().is_some_and(|s| !s.is_empty()) {
            base[k.clone()] = v.clone();
        }
    }
}
fn load_key_overrides(keys: &mut Value, paths: &[PathBuf]) {
    for path in paths {
        if let Ok(text) = fs::read_to_string(path) {
            if let Ok(extra) = serde_json::from_str::<Value>(&text) {
                merge_keys(keys, &extra);
            }
        }
    }
}
fn main() {
    tauri::Builder::default()
        .register_asynchronous_uri_scheme_protocol("sound", stream::serve)
        .on_page_load(|view, p| {
            #[cfg(windows)]
            if p.event() == tauri::webview::PageLoadEvent::Started {
                let _ = view.with_webview(|native| {
                    use windows_core::Interface;
                    use webview2_com::Microsoft::Web::WebView2::Win32::ICoreWebView2Settings3;
                    // WebView2 owns the controller on this UI thread. Keep app and editing shortcuts.
                    let result = unsafe {
                        native.controller().CoreWebView2()
                            .and_then(|web| web.Settings())
                            .and_then(|settings| settings.cast::<ICoreWebView2Settings3>())
                            .and_then(|settings| settings.SetAreBrowserAcceleratorKeysEnabled(false))
                    };
                    if let Err(err) = result {
                        eprintln!("WebView2 accelerator settings: {err}");
                    }
                });
            }
            if std::env::var_os("BYAZEN_QA").is_some()
                && p.event() == tauri::webview::PageLoadEvent::Finished
            {
                let _ = view.eval(include_str!("../tools/qa.js"));
            }
        })
        .setup(|app| {
            let dir = if std::env::var_os("BYAZEN_QA").is_some() {
                std::env::temp_dir().join("byazen-test")
            } else {
                app.path().app_data_dir()?
            };
            fs::create_dir_all(&dir)?;
            let mut settings: Value = serde_json::from_str(include_str!("defaults.json"))?;
            merge(&mut settings, &read(&dir.join("settings.json")));
            let downloads = read(&dir.join("paths.json"))["folder"]
                .as_str()
                .map(PathBuf::from)
                .unwrap_or(app.path().download_dir()?.join("ByAzen"));
            let mut keys: Value = serde_json::from_str(include_str!("../tools/local.json"))?;
            let exe_dir = std::env::current_exe()
                .ok()
                .and_then(|p| p.parent().map(Path::to_path_buf));
            let mut override_paths = vec![dir.join("local.json")];
            if let Some(exe_dir) = exe_dir {
                override_paths.push(exe_dir.join("local.json"));
            }
            load_key_overrides(&mut keys, &override_paths);
            let data = Data {
                favorites: Default::default(),
                dislikes: Default::default(),
                streams: Default::default(),
                auth: Mutex::new(local::load(&dir)),
                dir,
                settings: Mutex::new(settings),
                keys,
                downloads,
                serial: AtomicU64::new(0),
                client: reqwest::Client::builder()
                    .user_agent("ByAzen/3.0")
                    .timeout(Duration::from_secs(16))
                    .build()?,
                wave: Default::default(),
            };
            let initial=data.settings.lock().unwrap().clone();
            app.manage(data);
            app.manage(desktop::Presence::default());
            if std::env::var_os("BYAZEN_QA").is_none(){desktop::tray(app)?;}
            app.manage(keys::Keys::start(app.handle().clone(),initial));
            Ok(())
        })
        .on_window_event(|w,event|{
            if w.label()=="main" {
                if let tauri::WindowEvent::CloseRequested{api,..}=event {
                    if w.app_handle().tray_by_id("music").is_some() && w.state::<Data>().settings.lock().unwrap()["minimizeToTray"]==true && w.hide().is_ok(){api.prevent_close();}
                }
                if let tauri::WindowEvent::Resized(_)=event{let _=w.emit("byazen:window-state",json!({"maximized":w.is_maximized().unwrap_or(false)}));}
            }
        })
        .invoke_handler(tauri::generate_handler![ipc::dispatch,output::output_pcm])
        .run(tauri::generate_context!())
        .expect("ByAzen");
}
#[test]
fn key_overrides() {
    let mut keys = json!({"CLIENT_ID":"","HMAC_SECRET":"compiled"});
    load_key_overrides(&mut keys, &[]); // no files: unchanged
    assert_eq!(keys["HMAC_SECRET"], "compiled");
    merge_keys(&mut keys, &json!({"CLIENT_ID":"real-id","HMAC_SECRET":""}));
    assert_eq!(keys["CLIENT_ID"], "real-id"); // non-empty overrides
    assert_eq!(keys["HMAC_SECRET"], "compiled"); // empty does not clobber
    merge_keys(&mut keys, &json!("not-an-object"));
    assert_eq!(keys["CLIENT_ID"], "real-id");
}
#[test]
fn settings() {
    let mut d = json!({"winterMode":"auto"});
    merge(&mut d, &json!({"winterMode":"on","token":"ignored"}));
    assert_eq!(d, json!({"winterMode":"on"}))
}
