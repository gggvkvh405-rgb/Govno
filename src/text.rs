use super::*;
use hmac::{Hmac, Mac};
use sha2::Sha256;
fn norm(s: &str) -> String {
    s.to_lowercase()
        .chars()
        .filter(|c| c.is_alphanumeric())
        .collect()
}
fn result(v: &Value, source: &str) -> Option<Value> {
    let lines = lyrics(v);
    if !lines.iter().any(|l| !field(&l["text"]).trim().is_empty()) {
        return None;
    }
    Some(json!({"ok":true,"value":{"lines":lines,"source":source}}))
}
fn best(list: &Value, name: &str, artist: &str, len: f64) -> Option<Value> {
    list.as_array()?
        .iter()
        .filter_map(|v| {
            let title = norm(v["trackName"].as_str()?);
            let who = norm(v["artistName"].as_str()?.split(',').next()?);
            if title != norm(name) || who != norm(artist) {
                return None;
            }
            let diff = if len > 0.0 {
                (v["duration"].as_f64().unwrap_or(len) - len).abs()
            } else {
                0.0
            };
            if diff > 8.0 {
                return None;
            }
            let score = (diff * 10.0) as u32
                + if field(&v["syncedLyrics"]).is_empty() {
                    25
                } else {
                    0
                };
            Some((score, result(v, "lrclib")?))
        })
        .min_by_key(|x| x.0)
        .map(|x| x.1)
}
impl Data {
    async fn lrclib(&self, t: &Value) -> Option<Value> {
        let artist = field(&t["artist"]);
        let artist = artist.split(',').next()?.trim();
        let title = field(&t["title"]);
        let name = title.trim();
        if name.is_empty() || artist.is_empty() {
            return None;
        }
        let len = t["duration"].as_f64().unwrap_or(0.0) / 1000.0;
        let core = name.split_once(" (feat.").map_or(name, |s| s.0);
        for action in ["get", "search"] {
            let mut req = self
                .client
                .get(format!("https://lrclib.net/api/{action}"))
                .timeout(Duration::from_secs(5))
                .query(&[
                    ("artist_name", artist),
                    ("track_name", if action == "get" { name } else { core }),
                ]);
            if action == "get" && len > 0.0 {
                req = req.query(&[("duration", len.round() as u64)])
            }
            let Ok(resp) = req.send().await.and_then(|r| r.error_for_status()) else {
                continue;
            };
            let Ok(v) = resp.json::<Value>().await else {
                continue;
            };
            let hit = if action == "get" {
                result(&v, "lrclib")
            } else {
                best(&v, core, artist, len)
            };
            if hit.is_some() {
                return hit;
            }
        }
        None
    }
    async fn ym_text(&self, t: &Value) -> Option<Value> {
        let id = music::id(&t["id"]).ok()?;
        let ts = std::time::UNIX_EPOCH.elapsed().ok()?.as_secs().to_string();
        let mut mac =
            Hmac::<Sha256>::new_from_slice(self.keys["LYRICS_SECRET"].as_str()?.as_bytes()).ok()?;
        mac.update(format!("{id}{ts}").as_bytes());
        let sign = STANDARD.encode(mac.finalize().into_bytes());
        let req = self.req(&format!("/tracks/{id}/lyrics"), false).query(&[
            ("format", "LRC"),
            ("timeStamp", &ts),
            ("sign", sign.trim_end_matches('=')),
        ]);
        for request in [req, self.req(&format!("/tracks/{id}/supplement"), false)] {
            let Ok(v) = music::call(request.timeout(Duration::from_secs(5))).await else {
                continue;
            };
            let body = v
                .pointer("/supplement/lyrics")
                .or(v.get("lyrics"))
                .unwrap_or(&v);
            let mut raw = body
                .as_str()
                .or(body["text"].as_str())
                .or(body["lyrics"].as_str())
                .unwrap_or("")
                .to_string();
            if let Some(url) = v["downloadUrl"]
                .as_str()
                .filter(|s| s.starts_with("https://"))
            {
                if let Ok(resp) = self
                    .client
                    .get(url)
                    .timeout(Duration::from_secs(4))
                    .send()
                    .await
                    .and_then(|r| r.error_for_status())
                {
                    if resp.content_length().unwrap_or(0) < 1000000 {
                        raw = resp.text().await.unwrap_or_default()
                    }
                }
            }
            if !raw.trim().is_empty() && !raw.trim_start().starts_with('<') {
                if let Some(hit) = result(&json!({"syncedLyrics":raw,"plainLyrics":raw}), "yandex")
                {
                    return Some(hit);
                }
            }
        }
        None
    }
    pub async fn song_text(&self, p: &Value) -> Res<Value> {
        let t = &p["track"];
        let ym = p["source"] == "yandex";
        for first in [true, false] {
            let hit = if ym == first {
                self.ym_text(t).await
            } else {
                self.lrclib(t).await
            };
            if let Some(v) = hit {
                return Ok(v);
            }
        }
        Err("Текст не найден в Яндекс Музыке и LRCLIB".into())
    }
}
#[test]
fn match_text() {
    let data = json!([{"artistName":"Б","trackName":"A","duration":100,"plainLyrics":" "},{"artistName":"Б","trackName":"A","duration":101,"syncedLyrics":"[00:02.30] Hello"},{"artistName":"Б","trackName":"A","duration":90,"plainLyrics":"Wrong"}]);
    assert!(best(&data, "a", "б", 100.0).is_some());
    assert!(best(&data, "a", "c", 100.0).is_none());
    assert!(best(&data, "a", "б", 200.0).is_none());
}
