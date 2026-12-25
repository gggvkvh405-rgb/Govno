use super::*;

impl Data {
    async fn handle(&self, w: WebviewWindow, c: &str, p: Value) -> Res<Value> {
        let yes = json!({"ok":true});
        match c {
            "configure-hotkeys" | "hotkey-status" => w.state::<keys::Keys>().request((c=="configure-hotkeys").then_some(p)).await,
            "download"=>self.download_track(&p).await,
            "export-library"|"import-library"=>self.transfer(c,&p).await,
            "show-item"|"open-path"|"open-log"=>self.local(c,p).await,
            "discord-update"=>{let s=self.settings.lock().unwrap().clone();w.state::<desktop::Presence>().update(s,&p).await},
            "ai-track"|"ai-artist"|"genius-artist"|"genius-check"|"genius-search"|"genius-song"|"censor-ids"|"censor-titles"=>self.metadata(c,&p).await,
            "check-updates"|"install-update"=>self.update(&w,c=="install-update",&p).await,
            "censor-map" => Ok(json!({"ok":true,"value":self.markers().await?})),
            "get-bootstrap" | "auth-status" => Ok(self.status()),
            "get-settings" => Ok(self.settings.lock().unwrap().clone()),
            "set-settings" => Ok(json!({"ok":true,"settings":self.patch(&p)?})),
            "memory-saver" => {
                let low=p==true;
                let (tx,rx)=tokio::sync::oneshot::channel();
                w.with_webview(move |native|{
                    use windows_core::Interface;
                    use webview2_com::Microsoft::Web::WebView2::Win32::{ICoreWebView2_19,COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW as LOW,COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL as NORMAL};
                    let result=unsafe{native.controller().CoreWebView2().and_then(|v|v.cast::<ICoreWebView2_19>()).and_then(|v|v.SetMemoryUsageTargetLevel(if low{LOW}else{NORMAL}))};
                    let _=tx.send(result.is_ok());
                }).map_err(|e|e.to_string())?;
                Ok(json!({"ok":rx.await.unwrap_or(false)}))
            },
            "profile-photo" => self.profile_photo().await,
            "set-token" | "login" | "device-login" => {
                let seq = self.serial.fetch_add(1, Ordering::SeqCst) + 1;
                if c == "set-token" {
                    self.login(&w, field(&p), seq).await
                } else {
                    self.device(&w, seq).await
                }
            }
            "device-cancel" => {
                self.serial.fetch_add(1, Ordering::SeqCst);
                Ok(json!({"cancelled":true,"ok":true}))
            }
            "set-guest" | "logout" => {
                self.serial.fetch_add(1, Ordering::SeqCst);
                if c == "logout" {
                    let mut wave = self.wave.lock().await;
                    local::store(&self.dir, &Value::Null)?;
                    *self.auth.lock().unwrap() = Value::Null;
                    *wave = Default::default();
                }
                self.patch(&json!({"guest":c=="set-guest"&&p==true}))?;
                let v = self.status();
                let _ = w.emit("byazen:auth-changed", &v);
                Ok(v)
            }
            "window-close" => {
                w.close().map_err(|e| e.to_string())?;
                Ok(yes)
            }
            "window-minimize" => {
                w.minimize().map_err(|e| e.to_string())?;
                Ok(yes)
            }
            "window-toggle-maximize" => {
                let m = w.is_maximized().unwrap_or(false);
                if m { w.unmaximize() } else { w.maximize() }.map_err(|e| e.to_string())?;
                let v = json!({"maximized":!m});
                let _ = w.emit("byazen:window-state", &v);
                Ok(v)
            }
            "fetch-image-data-url" => {
                let url = reqwest::Url::parse(&field(&p)).map_err(|_| "Нет адреса")?;
                let host = url.host_str().unwrap_or("");
                if url.scheme() != "https"
                    || ![
                        "yandex.ru",
                        "yandex.net",
                        "yandex.com",
                        "yastatic.net",
                        "mzstatic.com",
                        "scdn.co",
                        "ytimg.com",
                        "sndcdn.com",
                    ]
                    .iter()
                    .any(|d| host == *d || host.ends_with(&format!(".{d}")))
                {
                    return Err("Недоступный адрес обложки".into());
                }
                let mut resp = self
                    .client
                    .get(url)
                    .send()
                    .await
                    .map_err(|_| "Обложка недоступна")?;
                let mime = resp
                    .headers()
                    .get("content-type")
                    .and_then(|s| s.to_str().ok())
                    .unwrap_or("")
                    .split(';')
                    .next()
                    .unwrap_or("")
                    .to_string();
                if !mime.starts_with("image/") {
                    return Err("Нет изображения".into());
                }
                let mut b = Vec::new();
                while let Some(chunk) = resp.chunk().await.map_err(|_| "Ошибка загрузки")?
                {
                    if b.len() + chunk.len() > 6 * 1024 * 1024 {
                        return Err("Большая обложка".into());
                    }
                    b.extend_from_slice(&chunk)
                }
                Ok(json!({"ok":true,"dataUrl":format!("data:{mime};base64,{}",STANDARD.encode(b))}))
            }
            "get-lyrics" => self.song_text(&p).await,
            "list-outputs" => tauri::async_runtime::spawn_blocking(output::list).await.map_err(|e|e.to_string())?,
            "select-output" => tauri::async_runtime::spawn_blocking(move||output::select(p)).await.map_err(|e|e.to_string())?,
            "open-mixer" => {
                std::process::Command::new("explorer.exe")
                    .arg("ms-settings:apps-volume")
                    .spawn()
                    .map_err(|e| e.to_string())?;
                Ok(yes)
            }
            "open-external" => {
                let url = reqwest::Url::parse(&field(&p)).map_err(|_| "Неверная ссылка")?;
                if url.scheme() != "https" {
                    return Err("Только HTTPS".into());
                }
                std::process::Command::new("explorer.exe")
                    .arg(url.as_str())
                    .spawn()
                    .map_err(|e| e.to_string())?;
                Ok(yes)
            }
            "get-downloads" | "get-local-audio" | "find-local-track" | "pick-music-folder"
            | "pick-folder" | "open-folder" | "get-wallpaper" | "pick-wallpaper"
            | "clear-wallpaper" | "get-font" | "pick-font" | "clear-font" => self.local(c, p).await,

            "qa" if std::env::var_os("BYAZEN_QA").is_some() => {
                persist(&self.dir.join("qa.json"), &p)?;
                Ok(yes)
            }
            _ => self.music(c, &p).await,
        }
    }
}
#[tauri::command]
pub(super) async fn dispatch(
    window: WebviewWindow,
    state: tauri::State<'_, Data>,
    channel: String,
    payload: Value,
) -> Res<Value> {
    if window.label() != "main"
        || window.url().map_err(|e| e.to_string())?.host_str() != Some("tauri.localhost")
    {
        return Err("invalid window".into());
    }
    let c = channel.strip_prefix("byazen:").unwrap_or(&channel);
    Ok(state
        .handle(window, c, payload)
        .await
        .unwrap_or_else(|e| json!({"ok":false,"error":e,"tracks":[]})))
}
