use super::*;
use std::ptr::{null, null_mut};
use windows_sys::Win32::{
    Foundation::LocalFree,
    Security::Cryptography::{CRYPT_INTEGER_BLOB, CryptProtectData, CryptUnprotectData},
};
fn protect(bytes: &mut [u8], seal: bool) -> Res<Vec<u8>> {
    let input = CRYPT_INTEGER_BLOB {
        pbData: bytes.as_mut_ptr(),
        cbData: bytes.len() as u32,
    };
    let mut out = CRYPT_INTEGER_BLOB {
        pbData: null_mut(),
        cbData: 0,
    };
    // DPAPI allocates the result with LocalAlloc and binds it to the current Windows user.
    unsafe {
        let ok = if seal {
            CryptProtectData(&input, null(), null(), null(), null(), 1, &mut out)
        } else {
            CryptUnprotectData(&input, null_mut(), null(), null(), null(), 1, &mut out)
        };
        if ok == 0 || out.pbData.is_null() {
            return Err("Ошибка защиты данных профиля".into());
        }
        let result = std::slice::from_raw_parts(out.pbData, out.cbData as usize).to_vec();
        LocalFree(out.pbData.cast());
        Ok(result)
    }
}
pub fn store(dir: &Path, v: &Value) -> Res<()> {
    let path = dir.join("session.dat");
    if v.is_null() {
        if path.exists() {
            fs::remove_file(path).map_err(|e| e.to_string())?
        }
        return Ok(());
    }
    let bytes = protect(&mut serde_json::to_vec(v).unwrap(), true)?;
    fs::write(path, bytes).map_err(|e| e.to_string())
}
pub fn load(dir: &Path) -> Value {
    fs::read(dir.join("session.dat"))
        .ok()
        .and_then(|mut b| protect(&mut b, false).ok())
        .and_then(|b| serde_json::from_slice(&b).ok())
        .unwrap_or_default()
}
fn ext(p: &Path) -> String {
    p.extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_ascii_lowercase()
}
fn mime(p: &Path) -> Option<&'static str> {
    Some(match ext(p).as_str() {
        "mp3" => "audio/mpeg",
        "flac" => "audio/flac",
        "ogg" => "audio/ogg",
        "wav" => "audio/wav",
        "m4a" => "audio/mp4",
        "aac" => "audio/aac",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "gif" => "image/gif",
        "mp4" => "video/mp4",
        "webm" => "video/webm",
        "ttf" => "font/ttf",
        "otf" => "font/otf",
        "woff" => "font/woff",
        "woff2" => "font/woff2",
        _ => return None,
    })
}
fn url(path: &Path) -> Res<String> {
    let m = mime(path).ok_or("Формат не поддерживается")?;
    if path.metadata().map_err(|e| e.to_string())?.len() > 100 * 1024 * 1024 {
        return Err("Файл больше 100 МБ".into());
    }
    let bytes = fs::read(path).map_err(|e| e.to_string())?;
    Ok(format!("data:{m};base64,{}", STANDARD.encode(bytes)))
}
impl Data {
    fn paths(&self) -> Value {
        read(&self.dir.join("paths.json"))
    }
    pub fn folder(&self) -> PathBuf {
        self.paths()["folder"]
            .as_str()
            .map(PathBuf::from)
            .unwrap_or_else(|| self.downloads.clone())
    }
    pub fn files(&self) -> Vec<Value> {
        let mut files = Vec::new();
        for f in fs::read_dir(self.folder()).into_iter().flatten().flatten() {
            if !mime(&f.path()).is_some_and(|m| m.starts_with("audio/")) {
                continue;
            }
            if let Ok(meta) = f.metadata() {
                files.push(json!({"name":f.file_name().to_string_lossy(),"path":f.path(),"size":meta.len(),"mtimeMs":meta.modified().ok().and_then(|t|t.duration_since(std::time::UNIX_EPOCH).ok()).map(|d|d.as_millis() as u64)}))
            }
        }
        files.sort_by_key(|v| std::cmp::Reverse(v["mtimeMs"].as_u64()));
        files.truncate(200);
        files
    }
    pub async fn local(&self, c: &str, p: Value) -> Res<Value> {
        let pathfile = self.dir.join("paths.json");
        let mut paths = self.paths();
        let folder = self.folder();
        let mut roots = vec![folder.clone()];
        if let Some(list) = paths["music"].as_array() {
            roots.extend(list.iter().filter_map(|v| v.as_str().map(PathBuf::from)))
        }
        match c {
            "get-downloads" => Ok(json!({"items":self.files(),"folder":folder})),
            "show-item"|"open-path"|"open-log"=>{
                let path=PathBuf::from(field(p.get("path").unwrap_or(&p))).canonicalize().map_err(|_|"Файл не найден")?;
                if c=="open-log"{roots.push(self.dir.clone());}
                if !roots.iter().any(|root|root.canonicalize().is_ok_and(|r|path.starts_with(r))){return Err("Путь вне библиотеки".into())}
                let mut cmd=std::process::Command::new("explorer.exe");
                if path.is_file(){cmd.arg("/select,");}
                cmd.arg(path).spawn().map_err(|e|e.to_string())?;
                Ok(json!({"ok":true}))
            }
            "open-folder" => {
                fs::create_dir_all(&folder).map_err(|e| e.to_string())?;
                std::process::Command::new("explorer.exe")
                    .arg(folder)
                    .spawn()
                    .map_err(|e| e.to_string())?;
                Ok(json!({"ok":true}))
            }
            "pick-folder" | "pick-music-folder" => {
                let Some(file) = rfd::AsyncFileDialog::new().pick_folder().await else {
                    return Ok(json!({"cancelled":true,"path":null}));
                };
                let dir = file.path();
                if c == "pick-folder" {
                    paths["folder"] = json!(dir)
                } else {
                    roots.remove(0);
                    if !roots.contains(&dir.to_owned()) {
                        roots.push(dir.into())
                    }
                    paths["music"] = json!(roots);
                    self.patch(&json!({"localMusicFolders":roots}))?;
                }
                persist(&pathfile, &paths)?;
                Ok(json!({"ok":true,"folder":dir,"path":dir,"folders":roots}))
            }
            "get-local-audio" => {
                let path = fs::canonicalize(field(&p)).map_err(|_| "Файл не найден")?;
                if !roots
                    .iter()
                    .any(|r| r.canonicalize().is_ok_and(|d| path.starts_with(d)))
                    || !mime(&path).is_some_and(|m| m.starts_with("audio/"))
                {
                    return Err("Файл за пределами медиатеки".into());
                }
                let data = tokio::task::spawn_blocking(move || url(&path))
                    .await
                    .map_err(|e| e.to_string())??;
                Ok(json!({"ok":true,"audio":{"dataUrl":data}}))
            }
            "find-local-track" => {
                let title = field(&p["title"]).to_lowercase();
                if !title.is_empty() {
                    for r in roots {
                        for f in fs::read_dir(r).into_iter().flatten().flatten() {
                            if f.file_name()
                                .to_string_lossy()
                                .to_lowercase()
                                .contains(&title)
                                && mime(&f.path()).is_some_and(|m| m.starts_with("audio/"))
                            {
                                return Ok(json!({"ok":true,"localPath":f.path(),"path":f.path()}));
                            }
                        }
                    }
                }
                Ok(json!({"ok":false}))
            }
            _ => {
                let wall = c.ends_with("wallpaper");
                let key = if wall {
                    "wallpaperPath"
                } else {
                    "fontFilePath"
                };
                if c.starts_with("clear") {
                    paths[key] = Value::Null;
                    persist(&pathfile, &paths)?;
                    self.patch(&json!({(key):null}))?;
                    return Ok(json!({"ok":true}));
                }
                if c.starts_with("pick") {
                    let dialog = rfd::AsyncFileDialog::new();
                    let dialog = if wall {
                        dialog.add_filter(
                            "Обои",
                            &["png", "jpg", "jpeg", "webp", "gif", "mp4", "webm"],
                        )
                    } else {
                        dialog.add_filter("Шрифт", &["ttf", "otf", "woff", "woff2"])
                    };
                    let Some(file) = dialog.pick_file().await else {
                        return Ok(Value::Null);
                    };
                    let m = mime(file.path()).ok_or("Неизвестный формат")?;
                    if !(if wall {
                        m.starts_with("image/") || m.starts_with("video/")
                    } else {
                        m.starts_with("font/")
                    }) {
                        return Err("Неверный формат".into());
                    }
                    paths[key] = json!(file.path());
                    persist(&pathfile, &paths)?;
                    self.patch(&json!({(key):file.path()}))?;
                }
                let Some(v) = paths[key].as_str() else {
                    return Ok(Value::Null);
                };
                let path = Path::new(v);
                if !path.exists() {
                    return Ok(Value::Null);
                }
                let data = url(path)?;
                let video = data.starts_with("data:video/");
                if wall {
                    return Ok(if video {
                        json!({"path":path,"kind":"video","url":data})
                    } else {
                        json!({"path":path,"kind":"image","dataUrl":data})
                    });
                }
                Ok(
                    json!({"path":path,"dataUrl":data,"fileName":path.file_name().unwrap().to_string_lossy(),"family":"MeoFont","format":match ext(path).as_str(){"otf"=>"opentype","ttf"=>"truetype",_=>return Ok(json!({"path":path,"dataUrl":data,"family":"MeoFont","format":ext(path)}))}}),
                )
            }
        }
    }
}
#[test]
fn dpapi() {
    let mut b = protect(&mut b"test".to_vec(), true).unwrap();
    assert_ne!(b, b"test");
    assert_eq!(protect(&mut b, false).unwrap(), b"test");
}
