use super::*;
use regex::Regex;
fn ok(value: Value) -> Value {
    json!({"ok":true,"value":value})
}
fn arr(v: &Value) -> &[Value] {
    v.as_array().map(Vec::as_slice).unwrap_or_default()
}
async fn request(req: reqwest::RequestBuilder) -> Res<Value> {
    let resp = req.send().await.map_err(|_| "Сервис недоступен")?;
    if !resp.status().is_success() {
        return Err(format!("Сервис вернул HTTP {}", resp.status()));
    }
    resp.json()
        .await
        .map_err(|_| "Некорректный ответ сервиса".into())
}
fn hit(t: &Value) -> Value {
    json!({"title":t["title"],"id":field(&t["id"]),"artist":t["primary_artist"]["name"],"artistId":field(&t["primary_artist"]["id"]),"url":t["url"],"thumbnail":t["song_art_image_thumbnail_url"]})
}
fn lyric_lines(html: &str) -> Vec<Value> {
    let tags = Regex::new("<[^>]+>").unwrap();
    let breaks = Regex::new("(?i)<br\\s*/?>").unwrap();
    let blocks = Regex::new(r#"(?is)data-lyrics-container="true"[^>]*>(.*?)</div>"#).unwrap();
    let parts = blocks
        .captures_iter(html)
        .map(|cap| {
            tags.replace_all(&breaks.replace_all(&cap[1], "\n"), "")
                .trim()
                .to_string()
        })
        .collect::<Vec<_>>()
        .join("\n");
    if parts.is_empty() {
        return vec![];
    }
    lyrics(
        &json!({"plainLyrics":parts.replace("&amp;","&").replace("&#39;","'").replace("&quot;","\"").replace("&nbsp;"," ")}),
    )
}
impl Data {
    pub async fn metadata(&self, c: &str, p: &Value) -> Res<Value> {
        if c.starts_with("censor-") {
            let map = self.markers().await?;
            if c == "censor-ids" {
                return Ok(ok(json!(
                    map.as_object()
                        .map(|m| m.keys().collect::<Vec<_>>())
                        .unwrap_or_default()
                )));
            }
            let ids = arr(&p["ids"])
                .iter()
                .filter_map(|v| field(v).split(':').next().map(str::to_owned))
                .filter(|k| map[k].is_string())
                .take(60)
                .collect::<Vec<_>>();
            if ids.is_empty() {
                return Ok(ok(json!([])));
            }
            let rows = music::items(
                &music::call(
                    self.req("/tracks", true)
                        .form(&[("track-ids", ids.join(","))]),
                )
                .await?,
            );
            return Ok(ok(json!(rows)));
        }
        if c.starts_with("ai-") {
            let kind = if c == "ai-track" { "track" } else { "artist" };
            let raw = field(&p["id"]);
            let id = music::id(&json!(if kind == "track" {
                raw.split(':').next()
            } else {
                raw.split(':').next_back()
            }))?;
            let v = request(
                self.client
                    .get(format!("https://slopless.art/api/{kind}/{id}"))
                    .timeout(Duration::from_secs(8)),
            )
            .await?;
            let score = v["score"]
                .as_f64()
                .or_else(|| field(&v["score"]).parse().ok())
                .unwrap_or(-1.);
            let flag = ["ai", "isAi", "slopless"]
                .iter()
                .find_map(|k| v[*k].as_bool());
            let n = v["totalTracks"].as_u64().unwrap_or(0);
            let a = v["aiTracks"].as_u64().unwrap_or(0);
            return Ok(ok(
                json!({"ai":flag==Some(true)||score>0.5,"known":flag.is_some()||score>=0.,"score":score,"aiTracks":a,"totalTracks":n,"ratio":a as f64/n.max(1) as f64}),
            ));
        }
        let token = if c == "genius-check" {
            field(&p["token"])
        } else {
            field(&self.settings.lock().unwrap()["geniusToken"])
        };
        if token.trim().is_empty() {
            return Err("Укажите токен Genius в настройках".into());
        }
        let get = |path: &str| {
            self.client
                .get(format!("https://api.genius.com/{path}"))
                .bearer_auth(token.trim())
        };
        let req = match c {
            "genius-check" => get("account"),
            "genius-search" => get("search").query(&[("q", field(&p["query"]))]),
            "genius-song" => get(&format!("songs/{}?text_format=plain", music::id(&p["id"])?)),
            "genius-artist" => get(&format!(
                "artists/{}?text_format=plain",
                music::id(&p["id"])?
            )),
            _ => return Err("Неизвестный запрос".into()),
        };
        let v = request(req).await?;
        let r = &v["response"];
        match c {
            "genius-check" => Ok(ok(
                json!({"name":r["user"]["name"].as_str().unwrap_or("Genius")}),
            )),
            "genius-search" => Ok(ok(json!(
                arr(&r["hits"])
                    .iter()
                    .map(|h| hit(&h["result"]))
                    .collect::<Vec<_>>()
            ))),
            "genius-artist" => {
                let a = &r["artist"];
                let songs = request(get(&format!(
                    "artists/{}/songs?sort=popularity&per_page=20",
                    music::id(&p["id"])?
                )))
                .await
                .unwrap_or_default();
                Ok(ok(
                    json!({"name":a["name"],"id":a["id"],"description":a["description"]["plain"],"image":a["image_url"],"songs":arr(&songs["response"]["songs"]).iter().map(hit).collect::<Vec<_>>()}),
                ))
            }
            _ => {
                let t = &r["song"];
                if !t.is_object() {
                    return Err("Песня не найдена".into());
                }
                let mut song = hit(t);
                song["description"] = t["description"]["plain"].clone();
                song["credits"] = json!(
                    arr(&t["credits"])
                        .iter()
                        .filter(|x| x["item"].is_array())
                        .map(|x| json!({"label":x["label"],"people":x["item"]}))
                        .collect::<Vec<_>>()
                );
                let refs = request(get("referents").query(&[
                    ("song_id", field(&p["id"])),
                    ("text_format", "plain".into()),
                ]))
                .await
                .unwrap_or_default();
                song["referents"]=json!(arr(&refs["response"]["referents"]).iter().take(12).map(|x|json!({"fragment":x["fragment"],"body":x["annotations"][0]["body"]["plain"]})).collect::<Vec<_>>());
                if let Ok(url) = reqwest::Url::parse(&field(&t["url"]))
                    && url.scheme() == "https"
                    && url.host_str() == Some("genius.com")
                    && let Ok(resp) = self.client.get(url).send().await
                    && let Ok(html) = resp.text().await
                {
                    song["lines"] = json!(lyric_lines(&html));
                }
                Ok(ok(song))
            }
        }
    }
}
#[test]
fn containers() {
    let lines = lyric_lines(r#"<div data-lyrics-container="true"><a>one</a><br/>two</div>"#);
    assert_eq!(lines[1]["text"], "two");
    assert!(lyric_lines("none").is_empty())
}
