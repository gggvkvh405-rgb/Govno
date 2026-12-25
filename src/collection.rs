use super::*;
fn diff(raw: &Value, p: &Value) -> Res<Vec<Value>> {
    let mut changes = Vec::new();
    let mut known = raw["tracks"]
        .as_array()
        .ok_or("Нет данных плейлиста")?
        .iter()
        .map(|t| field(&t["id"]))
        .collect::<Vec<_>>();
    for value in p["trackIds"].as_array().ok_or("Не выбраны треки")? {
        let id = music::id(value)?;
        if p["action"] == "remove" {
            if let Some(i) = known.iter().position(|v| v == &id) {
                known.remove(i);
                changes.push(json!({"op":"delete","from":i,"to":i+1}));
            }
        } else if !known.contains(&id) {
            changes.push(json!({"op":"insert","at":0,"tracks":[{"id":id,"albumId":""}]}));
            known.push(id);
        }
    }
    Ok(changes)
}
impl Data {
    pub async fn collection(&self, c: &str, uid: &str, p: &Value) -> Res<Value> {
        let user = music::id(&json!(uid))?;
        let root = format!("/users/{user}");
        let visibility = if p["visibility"] == "public" {
            "public"
        } else {
            "private"
        };
        if c == "set-collection-like" {
            let kind = field(&p["kind"]);
            let name = match kind.as_str() {
                "artists" => "artist-ids",
                "albums" => "album-ids",
                "playlists" => "playlist-ids",
                _ => return Err("Нет категории".into()),
            };
            let key = field(&p["id"]);
            if kind == "playlists" {
                let (a, b) = key.split_once(':').ok_or("Неверный плейлист")?;
                music::id(&json!(a))?;
                music::id(&json!(b))?;
            } else {
                music::id(&p["id"])?;
            }
            let act = if p["remove"] == true {
                "remove"
            } else {
                "add-multiple"
            };
            let v = music::call(
                self.req(&format!("{root}/likes/{kind}/{act}"), true)
                    .form(&[(name, key)]),
            )
            .await?;
            if v != "ok" && v != true && v.get("revision").is_none() {
                return Err("Изменения не подтверждены".into());
            }
            return Ok(json!(true));
        }
        if c == "create-playlist" {
            let name = field(&p["title"]);
            let title = if name.trim().is_empty() {
                "Новый плейлист"
            } else {
                name.trim()
            };
            return Ok(music::item(
                &music::call(
                    self.req(&format!("{root}/playlists/create"), true)
                        .form(&[("title", title), ("visibility", visibility)]),
                )
                .await?,
            ));
        }
        let kind = music::id(&json!(field(&p["kind"]).trim_start_matches("local:")))?;
        let base = format!("{root}/playlists/{kind}");
        match c {
            "playlist-recommendations" => {
                return Ok(json!(music::items(
                    &self.get(&format!("{base}/recommendations")).await?["tracks"]
                )));
            }
            "update-playlist" => {
                for (key, value) in [
                    ("name", p["title"].as_str()),
                    ("visibility", p.get("visibility").map(|_| visibility)),
                ] {
                    if let Some(v) = value {
                        music::call(
                            self.req(&format!("{base}/{key}"), true)
                                .form(&[("value", v)]),
                        )
                        .await?;
                    }
                }
                if p["delete"] == true {
                    music::call(self.req(&format!("{base}/delete"), true).body("")).await?;
                }
            }
            "playlist-tracks" => {
                let raw = self.get(&base).await?;
                let changes = diff(&raw, p)?;
                if !changes.is_empty() {
                    let revision = raw["revision"].as_u64().ok_or("Обновите плейлист")?;
                    music::call(self.req(&format!("{base}/change-relative"), true).form(&[
                        ("diff", json!(changes).to_string()),
                        ("revision", revision.to_string()),
                    ]))
                    .await?;
                }
            }
            _ => return Err("Неизвестная операция".into()),
        }
        Ok(json!(true))
    }
}
#[test]
fn changes() {
    let list = json!({"tracks":[{"id":11},{"id":22},{"id":33}]});
    let x = diff(&list, &json!({"action":"remove","trackIds":[11,33]})).unwrap();
    assert_eq!(x[1]["from"], 1);
    assert_eq!(
        diff(&list, &json!({"trackIds":[11,12,12]})).unwrap().len(),
        1
    );
}
