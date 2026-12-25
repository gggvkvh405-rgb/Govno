use super::*;
use hmac::{Hmac, Mac};
use sha2::Sha256;
use std::collections::VecDeque;
pub fn field(v: &Value) -> String {
    v.as_str()
        .map(str::to_owned)
        .or_else(|| v.as_u64().map(|n| n.to_string()))
        .unwrap_or_default()
}
fn arr(v: &Value) -> &[Value] {
    v.as_array().map(Vec::as_slice).unwrap_or_default()
}
pub fn id(v: &Value) -> Res<String> {
    let s = field(v);
    if s.is_empty() || !s.bytes().all(|b| b.is_ascii_digit()) {
        return Err("Нет идентификатора".into());
    }
    Ok(s)
}
fn image(v: &Value) -> String {
    for p in [
        "/coverUri",
        "/ogImage",
        "/cover/uri",
        "/cover/itemsUri/0",
        "/albums/0/coverUri",
    ] {
        if let Some(s) = v
            .pointer(p)
            .and_then(Value::as_str)
            .filter(|s| !s.is_empty())
        {
            return format!(
                "https://{}",
                s.trim_start_matches("https://")
                    .trim_start_matches("http://")
                    .trim_start_matches('/')
                    .replace("%%", "600x600")
            );
        }
    }
    String::new()
}
pub fn item(v: &Value) -> Value {
    let a = &v["albums"][0];
    let names: Vec<_> = arr(&v["artists"])
        .iter()
        .filter_map(|x| x["name"].as_str())
        .collect();
    let ids: Vec<_> = arr(&v["artists"]).iter().map(|x| field(&x["id"])).collect();
    let artist = names.join(", ");
    json!({"id":field(&v["id"]),"title":v["title"].as_str().unwrap_or("Без названия"),"artists":names,"artist":artist,"artistsIds":ids,"artistId":ids.first(),
 "album":field(&a["title"]),"genre":a["genre"].as_str().or(v["genre"].as_str()).unwrap_or(""),"mood":field(&v["mood"]),
 "albumId":field(&a["id"]),"year":a.get("year").unwrap_or(&v["year"]),"trackNumber":a["trackPosition"]["index"],"cover":image(v),"duration":v["durationMs"].as_u64().unwrap_or(0),
 "explicit":v["contentWarning"].is_string(),"available":v["available"]!=false,"ai":v["isAi"]==true||v["ai"]==true,"name":field(&v["name"]),"genres":v["genres"],"description":v["description"].as_str().unwrap_or_else(||v["description"]["text"].as_str().unwrap_or("")),"kind":field(&v["kind"]),"visibility":v["visibility"],"ownerUid":field(&v["owner"]["uid"]),"trackCount":v["trackCount"],"likesCount":v["likesCount"],"counts":v["counts"],"monthlyListeners":v["stats"]["lastMonthListeners"]})
}
pub fn items(v: &Value) -> Vec<Value> {
    arr(v)
        .iter()
        .map(|x| item(x.get("track").unwrap_or(x)))
        .filter(|t| t["id"] != "" || t["kind"] != "")
        .collect()
}
fn ok(v: impl serde::Serialize) -> Value {
    json!({"ok":true,"value":v})
}
pub async fn call(req: reqwest::RequestBuilder) -> Res<Value> {
    let resp = req
        .send()
        .await
        .map_err(|_| "Нет соединения с Яндекс Музыкой")?;
    if !resp.status().is_success() {
        return Err(format!("Яндекс Музыка • HTTP {}", resp.status()));
    }
    let mut v: Value = resp
        .json()
        .await
        .map_err(|_| "Не удалось прочитать ответ")?;
    Ok(if v.get("result").is_some() {
        v["result"].take()
    } else {
        v
    })
}
impl Data {
    pub fn req(&self, path: &str, post: bool) -> reqwest::RequestBuilder {
        let url = format!("https://api.music.yandex.net{path}");
        let mut r = if post {
            self.client.post(url)
        } else {
            self.client.get(url)
        }
        .header("X-Yandex-Music-Client", field(&self.keys["MUSIC_CLIENT"]))
        .header("X-Yandex-Music-Frontend", "new");
        if let Some(t) = self.auth.lock().unwrap()["token"].as_str() {
            r = r.header("Authorization", format!("OAuth {t}"))
        }
        r
    }
    pub async fn get(&self, path: &str) -> Res<Value> {
        call(self.req(path, false)).await
    }
    async fn search(&self, q: &str, kind: &str) -> Res<Vec<Value>> {
        let v = call(self.req("/search", false).query(&[
            ("text", q),
            ("type", kind),
            ("page", "0"),
            ("page-size", "40"),
        ]))
        .await?;
        Ok(items(&v[format!("{kind}s")]["results"]))
    }
    async fn stream(&self, p: &Value, guest: bool) -> Res<Value> {
        let track = id(&p["trackId"])?;
        let quality = if guest {
            "preview"
        } else {
            p["quality"].as_str().unwrap_or("hq")
        };
        let ts = std::time::UNIX_EPOCH
            .elapsed()
            .unwrap_or_default()
            .as_secs()
            .to_string();
        let mut mac =
            Hmac::<Sha256>::new_from_slice(field(&self.keys["HMAC_SECRET"]).as_bytes()).unwrap();
        mac.update(format!("{ts}{track}{quality}mp3raw").as_bytes());
        let sign =
            base64::engine::general_purpose::STANDARD_NO_PAD.encode(mac.finalize().into_bytes());
        let v = call(self.req("/get-file-info", false).query(&[
            ("ts", ts.as_str()),
            ("trackId", &track),
            ("quality", quality),
            ("codecs", "mp3"),
            ("transports", "raw"),
            ("sign", &sign),
        ]))
        .await?;
        let info = &v["downloadInfo"];
        let url = info["url"]
            .as_str()
            .or(info["urls"][0].as_str())
            .or(info["downloadURL"].as_str())
            .ok_or("Нет ссылки на аудио")?;
        Ok(
            json!({"ok":true,"stream":{"url":self.streams.put(url),"codec":"mp3","bitrate":info["bitrate"]},"preview":guest||info["quality"]=="preview"||url.contains("preview.mp3")}),
        )
    }
    pub async fn music(&self, c: &str, p: &Value) -> Res<Value> {
        let uid = field(&self.auth.lock().unwrap()["user"]["uid"]);
        let guest = uid.is_empty();
        if (guest || field(&p["trackId"]).starts_with("au_")) && matches!(c,"get-stream"|"get-my-wave"|"get-wave-more"|"search"|"search-full"|"get-artist"|"get-similar-tracks"|"get-wave-seed"){
            return self.public_music(c,p).await;
        }
        match c {
            "search" | "search-full" => {
                let q = p.as_str().or(p["text"].as_str()).unwrap_or("");
                if c == "search" {
                    return Ok(json!({"ok":true,"tracks":self.search(q,"track").await?}));
                }
                let (t, a, r, l) = tokio::join!(
                    self.search(q, "track"),
                    self.search(q, "album"),
                    self.search(q, "artist"),
                    self.search(q, "playlist")
                );
                Ok(ok(
                    json!({"tracks":t?,"albums":a.unwrap_or_default(),"artists":r.unwrap_or_default(),"playlists":l.unwrap_or_default()}),
                ))
            }
            "set-collection-like"
            | "create-playlist"
            | "update-playlist"
            | "playlist-tracks"
            | "playlist-recommendations"
                if !guest =>
            {
                Ok(ok(self.collection(c, &uid, p).await?))
            }
            "get-stream" => self.stream(p, guest).await,
            "get-my-wave" | "get-wave-more" | "get-wave-seed" | "reset-wave-session" => {
                self.wave.lock().await.next(self, c, p, guest).await
            }
            "get-similar-tracks" => Ok(ok(items(
                &self
                    .get(&format!("/tracks/{}/similar", id(&p["trackId"])?))
                    .await?["similarTracks"],
            ))),
            "cover-options" => {
                let v = self.get(&format!("/tracks?trackIds={}", id(p)?)).await?;
                Ok(json!([image(&v[0]), image(&v[0]["albums"][0])]))
            }
            "get-artist" => {
                let k = id(&p["artistId"])?;
                let v = self.get(&format!("/artists/{k}/brief-info")).await?;
                let t = self
                    .get(&format!("/artists/{k}/tracks?page=0&page-size=100"))
                    .await?;
                Ok(ok(
                    json!({"artist":item(&v["artist"]),"albums":items(&v["albums"]),"tracks":items(&t["tracks"]),"similar":items(&v["similarArtists"])}),
                ))
            }
            "get-album" => {
                let v = self
                    .get(&format!("/albums/{}/with-tracks", id(&p["albumId"])?))
                    .await?;
                let tracks: Vec<_> = arr(&v["volumes"]).iter().flat_map(items).collect();
                Ok(ok(json!({"album":item(&v),"tracks":tracks})))
            }
            "get-playlist" => {
                let k = field(&p["kind"]);
                let (u, k) = k.split_once(':').unwrap_or((&uid, &k));
                let v = self
                    .get(&format!(
                        "/users/{}/playlists/{}",
                        id(&json!(u))?,
                        id(&json!(k))?
                    ))
                    .await?;
                Ok(ok(
                    json!({"playlist":item(&v),"tracks":items(&v["tracks"])}),
                ))
            }
            "get-playlists" if !guest => Ok(ok(items(
                &self.get(&format!("/users/{uid}/playlists/list")).await?,
            ))),
            "get-likes" if !guest => {
                let (tracks, blocked) = tokio::join!(self.library(&uid, "likes"), self.library_ids(&uid, "dislikes"));
                Ok(json!({"ok":true,"tracks":tracks?,"blocked":blocked.ok()}))
            }
            "get-library" if !guest => {
                let (a, b) =
                    tokio::join!(self.library(&uid, "likes"), self.library(&uid, "dislikes"));
                Ok(ok(json!({"tracks":a?,"dislikes":b?})))
            }
            "get-saved" if !guest => {
                let kind = p["kind"].as_str().unwrap_or("");
                let key = match kind {
                    "artists" => "artist",
                    "playlists" => "playlist",
                    "albums" => "album",
                    _ => return Err("Нет раздела".into()),
                };
                let v = self.get(&format!("/users/{uid}/likes/{kind}")).await?;
                Ok(ok(arr(v.get(kind).unwrap_or(&v))
                    .iter()
                    .map(|x| item(x.get(key).unwrap_or(x)))
                    .collect::<Vec<_>>()))
            }
            "wave-feedback"
                if !guest && !matches!(p["type"].as_str(), None | Some("like" | "dislike")) =>
            {
                let station = p["station"].as_str().unwrap_or("user:onyourwave");
                if !station
                    .bytes()
                    .all(|b| b.is_ascii_alphanumeric() || b":-_".contains(&b))
                {
                    return Err("Неверная станция".into());
                }
                let batch = if p["batchId"].is_string() {
                    field(&p["batchId"])
                } else {
                    self.wave.lock().await.batch.clone()
                };
                let mut req = self.req(&format!("/rotor/station/{station}/feedback"), true);
                if !batch.is_empty() {
                    req = req.query(&[("batch-id", batch)])
                }
                let mut body = json!({"type":p["type"],"from":"byazen","timestamp":time::OffsetDateTime::now_utc().format(&time::format_description::well_known::Rfc3339).map_err(|e|e.to_string())?});
                for k in ["trackId", "totalPlayedSeconds"] {
                    if !p[k].is_null() {
                        body[k] = p[k].clone()
                    }
                }
                req.json(&body)
                    .send()
                    .await
                    .and_then(|r| r.error_for_status())
                    .map_err(|_| "Не удалось отправить реакцию")?;
                Ok(ok(true))
            }
            "set-like" | "wave-feedback" if !guest => {
                let b = if p["bucket"] == "dislikes" || p["type"] == "dislike" {
                    "dislikes"
                } else {
                    "likes"
                };
                let a = if p["remove"] == true {
                    "remove"
                } else {
                    "add-multiple"
                };
                call(
                    self.req(&format!("/users/{uid}/{b}/tracks/{a}"), true)
                        .form(&[("track-ids", id(&p["trackId"])?)]),
                )
                .await?;
                Ok(ok(true))
            }
            _ if guest => Err("Для этой функции войдите в Яндекс Музыку".into()),
            _ => Err(format!("Неизвестная команда: {c}")),
        }
    }
}
#[derive(Default)]
pub struct Wave {
    key: String,
    session: String,
    batch: String,
    queue: VecDeque<Value>,
    seen: VecDeque<String>,
}
impl Wave {
    async fn next(&mut self, d: &Data, c: &str, p: &Value, guest: bool) -> Res<Value> {
        if c == "reset-wave-session" {
            *self = Self::default();
            return Ok(json!({"ok":true}));
        }
        if c == "get-wave-seed" {
            let seed = if p["type"] == "artist" {
                "artist"
            } else {
                "track"
            };
            let sess = field(&p["session"]);
            let v = if sess.is_empty() {
                call(d.req("/rotor/session/new",true).json(&json!({"seeds":[format!("{seed}:{}",id(&p["id"])?)],"includeTracksInResponse":true}))).await?
            } else {
                call(
                    d.req(&format!("/rotor/session/{sess}/tracks"), true)
                        .json(&json!({"queue":p["queue"]})),
                )
                .await?
            };
            return Ok(
                json!({"ok":true,"session":v["radioSessionId"].as_str().unwrap_or(&sess),"tracks":items(&v["sequence"])}),
            );
        }
        let g = field(&p["genre"]);
        let key = if !g.is_empty()
            && g.bytes()
                .all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_')
        {
            format!("genre:{g}")
        } else if guest {
            "genre:pop".into()
        } else {
            "user:onyourwave".into()
        };
        if self.key != key {
            *self = Self {
                key,
                ..Default::default()
            }
        }
        let limit = if c == "get-wave-more" { 16 } else { 24 };
        for _ in 0..5 {
            if self.queue.len() >= limit {
                break;
            }
            let req = if self.key.starts_with("genre:") {
                let r = d.req(&format!("/rotor/station/{}/tracks", self.key), false);
                if self.session.is_empty() {
                    r
                } else {
                    r.query(&[
                        ("batch-id", &self.batch),
                        ("radio-session-id", &self.session),
                    ])
                }
            } else if self.session.is_empty() {
                d.req("/rotor/session/new", true)
                    .json(&json!({"seeds":[self.key],"includeTracksInResponse":true}))
            } else {
                d.req(&format!("/rotor/session/{}/tracks",self.session),true).json(&json!({"queue":self.seen.iter().skip(self.seen.len().saturating_sub(300)).collect::<Vec<_>>()}))
            };
            let v = match call(req).await {
                Ok(v) => v,
                Err(e) => {
                    self.session.clear();
                    if self.queue.is_empty() {
                        return Err(e);
                    }
                    break;
                }
            };
            self.session = v["radioSessionId"]
                .as_str()
                .unwrap_or(&self.session)
                .to_owned();
            self.batch = field(&v["batchId"]);
            let count = self.queue.len();
            for t in items(&v["sequence"]) {
                let k = field(&t["id"]);
                if !self.seen.contains(&k) {
                    self.seen.push_back(k);
                    self.queue.push_back(t)
                }
            }
            while self.seen.len() > 1200 {
                self.seen.pop_front();
            }
            if self.session.is_empty() || count == self.queue.len() || v["terminated"] == true {
                self.session.clear();
                break;
            }
        }
        Ok(
            json!({"ok":true,"tracks":self.queue.drain(..limit.min(self.queue.len())).collect::<Vec<_>>() }),
        )
    }
}
#[test]
fn tracks() {
    let t = items(
        &json!([{"track":{"id":42,"artists":[{"name":"А"}],"albums":[{"coverUri":"img/%%"}]}},{}]),
    );
    assert_eq!(t.len(), 1);
    assert_eq!(t[0]["artist"], "А");
    assert_eq!(t[0]["cover"], "https://img/600x600");
}
