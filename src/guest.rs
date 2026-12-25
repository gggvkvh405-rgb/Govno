use super::*;

const API: &str = "https://api.audius.co/v1";
fn key(s: &str) -> Option<&str> {
    s.strip_prefix("au_").filter(|x| {
        !x.is_empty()
            && x.len() < 64
            && x.bytes()
                .all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_')
    })
}

fn track(v: &Value) -> Option<Value> {
    if v["is_streamable"] != true
        || v["is_stream_gated"] == true
        || v["is_unlisted"] == true
        || v["is_delete"] == true
        || v["stream_conditions"].is_object()
    {
        return None;
    }
    let id = format!("au_{}", v["id"].as_str()?);
    key(&id)?;
    let artist = v["user"]["name"].as_str()?;
    let aid = format!("au_{}", field(&v["user"]["id"]));
    let cover = v["artwork"]["480x480"]
        .as_str()
        .filter(|url| url.starts_with("https://"))
        .unwrap_or("");
    Some(
        json!({"id":id,"artist":artist,"artists":[artist],"artistId":aid,"artistsIds":[aid],"title":v["title"].as_str()?,"duration":v["duration"].as_u64()?.saturating_mul(1000),"genre":field(&v["genre"]),"mood":field(&v["mood"]),"album":"Audius","cover":cover,"available":true,"source":"audius"}),
    )
}
impl Data {
    pub async fn public_music(&self, c: &str, p: &Value) -> Res<Value> {
        if c == "get-stream" {
            let k = key(&field(&p["trackId"]))
                .ok_or("Трек недоступен без входа")?
                .to_owned();
            let url = format!("{API}/tracks/{k}/stream?app_name=ByAzen");
            return Ok(
                json!({"ok":true,"preview":false,"stream":{"url":self.streams.put(&url),"codec":"mp3"}}),
            );
        }
        let query = p.as_str().or(p["text"].as_str()).unwrap_or("").trim();
        let seed = if c == "get-artist" {
            field(&p["artistId"])
        } else if c == "get-similar-tracks" {
            field(&p["trackId"])
        } else {
            field(&p["id"])
        };
        let offset = p["offset"].as_u64().unwrap_or(0).min(1000).to_string();
        let mut args = vec![
            ("app_name", "ByAzen"),
            ("limit", "80"),
            ("offset", &offset),
        ];
        let path = match c {
            "search" | "search-full" => {
                args.push(("query", query));
                "tracks/search".to_string()
            }
            "get-artist" | "get-wave-seed" if c == "get-artist" || p["type"] == "artist" => {
                format!("users/{}/tracks", key(&seed).ok_or("Нет исполнителя")?)
            }
            "get-similar-tracks" | "get-wave-seed" => {
                format!("tracks/{}/related", key(&seed).ok_or("Нет трека")?)
            }
            _ => {
                if let Some(g) = p["genre"].as_str().filter(|g| !g.is_empty()) {
                    args.push(("genre", g))
                }
                args.push(("time", "month"));
                "tracks/trending".to_string()
            }
        };
        let response = self
            .client
            .get(format!("{API}/{path}"))
            .query(&args)
            .timeout(std::time::Duration::from_secs(5))
            .send()
            .await
            .map_err(|e| e.to_string())?
            .error_for_status()
            .map_err(|e| e.to_string())?
            .json::<Value>()
            .await
            .map_err(|e| e.to_string())?;
        let tracks: Vec<_> = response["data"]
            .as_array()
            .ok_or("Нет ответа Audius")?
            .iter()
            .filter_map(track)
            .collect();
        let first = tracks.first().unwrap_or(&Value::Null);
        let value = match c {
            "search-full" => json!({"tracks":tracks,"artists":[],"albums":[],"playlists":[]}),
            "get-artist" => {
                json!({"artist":{"id":seed,"name":first["artist"],"cover":first["cover"]},"tracks":tracks,"albums":[],"similar":[]})
            }
            "get-similar-tracks" => json!(tracks),
            _ => return Ok(json!({"ok":true,"tracks":tracks})),
        };
        Ok(json!({"ok":true,"value":value}))
    }
}
#[test]
fn public_only() {
    let mut t = json!({"id":"AB123","user":{"id":"x","name":"Band"},"duration":123,"title":"Test","is_streamable":true});
    assert_eq!(track(&t).unwrap()["duration"], 123000);
    t["is_stream_gated"] = json!(true);
    assert!(track(&t).is_none());
    assert!(key("au_../private").is_none());
}
