use super::*;
use std::io::Write;
fn csv(s: &str) -> String {
    let safe = if s.trim_start().starts_with(['=', '+', '-', '@']) {
        "'"
    } else {
        ""
    };
    format!(
        "\"{safe}{}\"",
        s.replace(['\r', '\n'], " ").replace('"', "\"\"")
    )
}
fn ids(text: &str) -> Vec<String> {
    let mut seen = std::collections::HashSet::new();
    text.trim_start_matches('\u{feff}')
        .lines()
        .filter_map(|s| {
            let key = s
                .split([';', ',', '|'])
                .next()?
                .trim()
                .trim_matches('"')
                .split(':')
                .next()?;
            if key.parse::<u64>().is_err()
                || !key.bytes().all(|c| c.is_ascii_digit())
                || !seen.insert(key)
            {
                return None;
            }
            Some(key.into())
        })
        .collect()
}
impl Data {
    pub async fn transfer(&self, c: &str, p: &Value) -> Res<Value> {
        let bucket = if p["bucket"] == "dislikes" {
            "dislikes"
        } else {
            "likes"
        };
        let uid = field(&self.auth.lock().unwrap()["user"]["uid"]);
        let cancel = json!({"ok":false,"cancelled":true});
        if c == "import-library" {
            if uid.is_empty() {
                return Err("Для импорта войдите в Яндекс Музыку".into());
            }
            let Some(f) = rfd::AsyncFileDialog::new()
                .add_filter("Коллекция", &["txt", "csv"])
                .pick_file()
                .await
            else {
                return Ok(cancel);
            };
            if f.path().metadata().map_err(|e| e.to_string())?.len() > 16777216 {
                return Err("Файл больше 16 МБ".into());
            }
            let keys = ids(&String::from_utf8(f.read().await).map_err(|_| "Нужен файл UTF-8")?);
            if keys.is_empty() {
                return Err("В файле нет идентификаторов треков".into());
            }
            let known = self
                .library_ids(&uid, bucket)
                .await?
                .into_iter()
                .collect::<std::collections::HashSet<_>>();
            let new = keys
                .iter()
                .filter(|k| !known.contains(*k))
                .cloned()
                .collect::<Vec<_>>();
            let mut added = 0;
            for chunk in new.chunks(50) {
                if field(&self.auth.lock().unwrap()["user"]["uid"]) != uid {
                    return Err("Сменился аккаунт".into());
                }
                music::call(
                    self.req(&format!("/users/{uid}/{bucket}/tracks/add-multiple"), true)
                        .form(&[("track-ids", chunk.join(","))]),
                )
                .await
                .map_err(|e| format!("Добавлено {added}. {e}"))?;
                added += chunk.len();
            }
            return Ok(json!({"ok":true,"added":added,"found":keys.len()}));
        }
        let tracks = if p["kind"] == "playlist" {
            self.music("get-playlist", &json!({"kind":p["kindId"]}))
                .await?["value"]["tracks"]
                .as_array()
                .cloned()
                .ok_or("Плейлист недоступен")?
        } else {
            if uid.is_empty() {
                return Err("Для экспорта войдите в Яндекс Музыку".into());
            }
            self.library(&uid, bucket).await?
        };
        let ext = if p["format"] == "csv" { "csv" } else { "txt" };
        let Some(f) = rfd::AsyncFileDialog::new()
            .add_filter("Коллекция", &[ext])
            .set_file_name(format!("ByAzen-{bucket}.{ext}"))
            .save_file()
            .await
        else {
            return Ok(cancel);
        };
        let mut text = if ext == "csv" {
            "\u{feff}id;title;artist;album\r\n".to_owned()
        } else {
            String::new()
        };
        for t in &tracks {
            let row = ["id", "title", "artist", "album"].map(|k| field(&t[k]));
            if ext == "csv" {
                text.push_str(&row.map(|s| csv(&s)).join(";"))
            } else {
                text.push_str(&row[..3].join(" | ").replace(['\r', '\n'], " "))
            }
            text.push_str("\r\n");
        }
        f.write(text.as_bytes()).await.map_err(|e| e.to_string())?;
        Ok(json!({"ok":true,"count":tracks.len(),"path":f.path()}))
    }
    pub async fn download_track(&self, p: &Value) -> Res<Value> {
        let stream = self.music("get-stream", p).await?;
        if stream["preview"] == true {
            return Err("Доступен только фрагмент трека".into());
        }
        let url = field(&stream["stream"]["url"]);
        let source = self
            .streams
            .get(
                url.strip_prefix("http://sound.localhost")
                    .ok_or("Нет ссылки")?,
            )
            .ok_or("Ссылка устарела")?;
        let mut response = self
            .client
            .get(source)
            .timeout(Duration::from_secs(120))
            .send()
            .await
            .and_then(|r| r.error_for_status())
            .map_err(|_| "Не удалось скачать трек")?;
        let mime = response
            .headers()
            .get("content-type")
            .and_then(|v| v.to_str().ok())
            .unwrap_or_default();
        if !mime.starts_with("audio/") && !mime.starts_with("application/octet-stream") {
            return Err("Ответ не содержит аудио".into());
        }
        let folder = self.folder();
        fs::create_dir_all(&folder).map_err(|e| e.to_string())?;
        let artist = p["artists"]
            .as_array()
            .map(|a| a.iter().map(field).collect::<Vec<_>>().join(", "))
            .unwrap_or_else(|| field(&p["artists"]));
        let name = format!("{artist} - {}", field(&p["title"]))
            .chars()
            .take(125)
            .map(|c| {
                if c.is_control() || "<>:\"/\\|?*".contains(c) {
                    '_'
                } else {
                    c
                }
            })
            .collect::<String>();
        let path = folder.join(format!("{name}.mp3"));
        let tmp = path.with_extension(format!("{}.part", std::process::id()));
        let mut file = fs::File::create_new(&tmp).map_err(|e| e.to_string())?;
        let result = async {
            let mut size = 0;
            while let Some(bytes) = response.chunk().await.map_err(|_| "Загрузка прервана")?
            {
                size += bytes.len();
                if size > 268435456 {
                    return Err("Трек больше 256 МБ".to_string());
                }
                file.write_all(&bytes).map_err(|e| e.to_string())?;
            }
            drop(file);
            if size == 0 {
                return Err("Пустой трек".into());
            }
            fs::hard_link(&tmp, &path).map_err(|e| {
                if path.exists() {
                    "Файл уже существует".to_string()
                } else {
                    e.to_string()
                }
            })?;
            Ok(json!({"ok":true,"path":path}))
        }
        .await;
        let _ = fs::remove_file(tmp);
        result
    }
}
#[test]
fn import_rows() {
    assert_eq!(
        ids("\u{feff}id;title\n\"123\";\"test\"\n123 | duplicate\n456:7 | song"),
        ["123", "456"]
    );
    assert_eq!(csv("=1"), "\"'=1\"");
}
