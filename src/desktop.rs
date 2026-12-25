use super::*;
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
};
use tokio::{
    io::{AsyncReadExt, AsyncWriteExt},
    net::windows::named_pipe::{ClientOptions, NamedPipeClient},
};

fn restore(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}
pub fn tray(app: &tauri::App) -> tauri::Result<()> {
    let show = MenuItem::with_id(app, "restore", "Открыть ByAzen", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Выйти", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show, &quit])?;
    let mut tray = TrayIconBuilder::with_id("music")
        .tooltip("ByAzen")
        .menu(&menu)
        .show_menu_on_left_click(false);
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone())
    }
    tray.on_menu_event(|app, event| match event.id.as_ref() {
        "restore" => restore(app),
        "quit" => app.exit(0),
        _ => {}
    })
    .on_tray_icon_event(|icon, event| {
        if matches!(
            event,
            TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            }
        ) {
            restore(icon.app_handle())
        }
    })
    .build(app)?;
    Ok(())
}
#[derive(Default)]
pub struct Presence(tokio::sync::Mutex<Option<(String, NamedPipeClient)>>);
async fn send(pipe: &mut NamedPipeClient, op: u32, v: Value) -> Res<()> {
    let bytes = v.to_string().into_bytes();
    let mut packet = Vec::from(op.to_le_bytes());
    packet.extend_from_slice(&(bytes.len() as u32).to_le_bytes());
    packet.extend_from_slice(&bytes);
    pipe.write_all(&packet)
        .await
        .map_err(|_| "Discord отключён".to_string())?;
    loop {
        let kind = pipe.read_u32_le().await.map_err(|e| e.to_string())?;
        let size = pipe.read_u32_le().await.map_err(|e| e.to_string())?;
        if size > 1048576 || kind == 2 {
            return Err("Discord отклонил запрос".into());
        }
        let mut buf = vec![0; size as usize];
        pipe.read_exact(&mut buf).await.map_err(|e| e.to_string())?;
        if kind == 3 {
            let mut pong = Vec::from(4u32.to_le_bytes());
            pong.extend_from_slice(&size.to_le_bytes());
            pong.extend(buf);
            pipe.write_all(&pong).await.map_err(|e| e.to_string())?;
            continue;
        }
        let reply: Value = serde_json::from_slice(&buf).map_err(|e| e.to_string())?;
        if reply["evt"] == "ERROR" {
            return Err("Discord не принял статус".into());
        }
        if reply["evt"] == "READY" || reply["nonce"] == v["nonce"] {
            return Ok(());
        }
    }
}
impl Presence {
    pub async fn update(&self, s: Value, p: &Value) -> Res<Value> {
        let mut guard = self.0.lock().await;
        if s["discordEnabled"] != true || !p["track"].is_object() {
            *guard = None;
            return Ok(json!({"ok":true}));
        }
        let id = field(&s["discordClientId"]);
        let id = if id.is_empty() {
            "1532382113821753354"
        } else {
            &id
        };
        if id.parse::<u64>().is_err() {
            return Err("Проверьте Discord Client ID".into());
        }
        let now = std::time::UNIX_EPOCH.elapsed().unwrap_or_default();
        let mut activity = json!({"type":2,"details":field(&p["track"]["title"]).chars().take(100).collect::<String>(),"state":field(&p["track"]["artist"]).chars().take(100).collect::<String>()});
        if p["playing"] == true {
            activity["timestamps"] = json!({"start":now.as_secs().saturating_sub((p["position"].as_f64().unwrap_or(0.)/1000.) as u64)})
        } else {
            activity["state"] = json!("На паузе")
        }
        let mut pipe = guard.take().filter(|(k, _)| k == id).map(|(_, pipe)| pipe);
        tokio::time::timeout(Duration::from_secs(3),async{
 if pipe.is_none(){
 let mut client=(0..10).find_map(|i|ClientOptions::new().open(format!(r"\\.\pipe\discord-ipc-{i}")).ok()).ok_or("Discord не запущен")?;
 send(&mut client,0,json!({"v":1,"client_id":id})).await?;
 pipe=Some(client);
 }
 send(pipe.as_mut().unwrap(),1,json!({"cmd":"SET_ACTIVITY","args":{"pid":std::process::id(),"activity":activity},"nonce":now.as_nanos().to_string()})).await
 }).await.map_err(|_|"Discord не отвечает")??;
        *guard = pipe.map(|v| (id.into(), v));
        Ok(json!({"ok":true}))
    }
}
