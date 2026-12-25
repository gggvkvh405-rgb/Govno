use super::*;
use std::collections::BTreeMap;
use std::sync::mpsc;
use windows_sys::Win32::{
    System::Threading::GetCurrentThreadId,
    UI::{Input::KeyboardAndMouse::*, WindowsAndMessaging::*},
};
type Bindings = BTreeMap<String, String>;
type Reply = tokio::sync::oneshot::Sender<Value>;
pub struct Keys {
    tid: u32,
    tx: mpsc::Sender<(Option<Value>, Reply)>,
}

fn parse(combo: &str) -> Option<(u32, u32)> {
    let mut parts = combo.split('+');
    let key = parts.next_back()?;
    let mut mods = MOD_NOREPEAT;
    for m in parts {
        mods |= match m {
            "Ctrl" => MOD_CONTROL,
            "Alt" => MOD_ALT,
            "Shift" => MOD_SHIFT,
            _ => return None,
        };
    }
    let code = match key {
        "Left" => 37,
        "Right" => 39,
        "Up" => 38,
        "Down" => 40,
        "Space" => 32,
        "Home" => 36,
        "End" => 35,
        "PageUp" => 33,
        "PageDown" => 34,
        "Insert" => 45,
        "Delete" => 46,
        "Enter" => 13,
        "Backspace" => 8,
        "-" => 189,
        "=" => 187,
        "," => 188,
        "." => 190,
        "/" => 191,
        ";" => 186,
        "[" => 219,
        "]" => 221,
        "\\" => 220,
        "'" => 222,
        "`" => 192,
        s if s.len() == 1 && s.as_bytes()[0].is_ascii_alphanumeric() => {
            s.as_bytes()[0].to_ascii_uppercase() as u32
        }
        s => {
            111 + s
                .strip_prefix('F')?
                .parse::<u32>()
                .ok()
                .filter(|n| (1..=24).contains(n))?
        }
    };
    if mods & (MOD_CONTROL | MOD_ALT) == 0 && !(112..=135).contains(&code) {
        return None;
    }
    Some((mods, code))
}
fn bindings(p: &Value) -> Result<Bindings, String> {
    let mut map = Bindings::new();
    {
        let global = &p["hotkeys"]["global"];
        for action in [
            "play",
            "prev",
            "next",
            "backward",
            "forward",
            "shuffle",
            "repeat",
            "volumeDown",
            "volumeUp",
            "mute",
            "like",
            "dislike",
            "wave",
        ] {
            let combo = global[action].as_str().unwrap_or(match action {
                "play" => "Ctrl+Alt+P",
                "prev" => "Ctrl+Alt+Left",
                "next" => "Ctrl+Alt+Right",
                _ => "",
            });
            if combo.is_empty() {
                continue;
            }
            if parse(combo).is_none() || map.insert(combo.into(), action.into()).is_some() {
                return Err("Проверьте сочетания клавиш".into());
            }
        }
    }
    Ok(map)
}
#[derive(Default)]
struct Registry {
    active: BTreeMap<String, (i32, String)>,
    serial: i32,
    failed: Vec<Value>,
}
impl Registry {
    fn configure(&mut self, app: &tauri::AppHandle, p: &Value, save: bool) -> Value {
        let Ok(wanted) = bindings(p) else {
            return json!({"ok":false,"error":"Некорректное сочетание клавиш"});
        };
        let mut pending = BTreeMap::new();
        let mut failed = vec![];
        for (combo, action) in wanted {
            let id = if let Some((id, _)) = self.active.get(&combo) {
                *id
            } else {
                self.serial = self.serial % 0xbfff + 1;
                let (mods, vk) = parse(&combo).unwrap();
                if unsafe { RegisterHotKey(std::ptr::null_mut(), self.serial, mods, vk) } == 0 {
                    failed.push(json!({"action":action,"combo":combo}));
                    continue;
                }
                self.serial
            };
            pending.insert(combo, (id, action));
        }
        let release = |old: &BTreeMap<String, (i32, String)>,
                       keep: &BTreeMap<String, (i32, String)>| {
            for (key, (id, _)) in old {
                if !keep.contains_key(key) {
                    unsafe {
                        UnregisterHotKey(std::ptr::null_mut(), *id);
                    }
                }
            }
        };
        if save {
            // Existing OS conflicts must not block edits to unrelated shortcuts.
            if failed.iter().any(|entry| !self.failed.contains(entry)) {
                release(&pending, &self.active);
                return json!({"ok":false,"failed":failed});
            }
            let patch = json!({"globalHotkeys":true,"hotkeys":p["hotkeys"]});
            if let Err(e) = app.state::<Data>().patch(&patch) {
                release(&pending, &self.active);
                return json!({"ok":false,"error":e});
            }
        }
        release(&self.active, &pending);
        self.active = pending;
        self.failed = failed;
        json!({"ok":true,"failed":self.failed})
    }
}
impl Keys {
    pub fn start(app: tauri::AppHandle, initial: Value) -> Self {
        let (tx, rx) = mpsc::channel::<(Option<Value>, Reply)>();
        let (ready, id) = mpsc::sync_channel(1);
        std::thread::spawn(move || {
            let mut reg = Registry::default();
            let mut msg = MSG::default();
            unsafe {
                PeekMessageW(&mut msg, std::ptr::null_mut(), 0, 0, PM_NOREMOVE);
            }
            reg.configure(&app, &initial, false);
            let _ = ready.send(unsafe { GetCurrentThreadId() });
            while unsafe { GetMessageW(&mut msg, std::ptr::null_mut(), 0, 0) } > 0 {
                if msg.message == WM_APP {
                    while let Ok((patch, reply)) = rx.try_recv() {
                        let result = match patch {
                            Some(p) => reg.configure(&app, &p, true),
                            None => json!(reg.failed),
                        };
                        let _ = reply.send(result);
                    }
                } else if msg.message == WM_HOTKEY {
                    if let Some((combo, (_, action))) =
                        reg.active.iter().find(|(_, v)| v.0 == msg.wParam as i32)
                    {
                        let _ = app.emit("byazen:hotkey", json!({"action":action,"combo":combo}));
                    }
                }
            }
        });
        Self {
            tid: id.recv().unwrap(),
            tx,
        }
    }
    pub async fn request(&self, patch: Option<Value>) -> Res<Value> {
        let (tx, rx) = tokio::sync::oneshot::channel();
        let err = "Служба горячих клавиш недоступна";
        self.tx.send((patch, tx)).map_err(|_| err)?;
        if unsafe { PostThreadMessageW(self.tid, WM_APP, 0, 0) } == 0 {
            return Err(err.into());
        }
        rx.await.map_err(|_| err.into())
    }
}
impl Drop for Keys {
    fn drop(&mut self) {
        unsafe {
            PostThreadMessageW(self.tid, WM_QUIT, 0, 0);
        }
    }
}
#[test]
fn combos() {
    assert_eq!(
        parse("Ctrl+Alt+P"),
        Some((MOD_CONTROL | MOD_ALT | MOD_NOREPEAT, 80))
    );
    assert_eq!(parse("F24"), Some((MOD_NOREPEAT, 135)));
    assert!(parse("Shift+A").is_none());
    assert_eq!(bindings(&json!({"globalHotkeys":false})).unwrap().len(), 3);
    assert!(
        bindings(&json!({"globalHotkeys":true,"hotkeys":{"global":{"next":"Ctrl+Alt+P"}}}))
            .is_err()
    );
}
