use super::*;
use std::collections::HashMap;
const LIST: &str =
    "https://raw.githubusercontent.com/Hazzz895/FckCensorData/refs/heads/main/list.json";
fn clean(v: &Value) -> Value {
    let mut map = json!({});
    if let Some(obj) = v.get("tracks").unwrap_or(v).as_object() {
        for (k, v) in obj {
            let mut parts = k.split(':');
            let base = parts.next().unwrap_or_default();
            if !k
                .split(':')
                .all(|s| !s.is_empty() && s.bytes().all(|b| b.is_ascii_digit()))
                || parts.count() > 1
            {
                continue;
            }
            if let Some(url) = v.as_str().and_then(|s| reqwest::Url::parse(s).ok()) {
                if matches!(url.scheme(), "http" | "https") && url.host().is_some() {
                    map[base] = v.clone()
                }
            }
        }
    }
    map
}
pub type Cache = tokio::sync::Mutex<(String, HashMap<String, Value>)>;
fn ordered(ids: &[String], map: &HashMap<String, Value>) -> Vec<Value> {
    ids.iter().filter_map(|k| map.get(k).cloned()).collect()
}
impl Data {
    pub async fn markers(&self) -> Res<Value> {
        let path = self.dir.join("csr.json");
        let old = read(&path);
        if !old.is_null()
            && path
                .metadata()
                .and_then(|m| m.modified())
                .ok()
                .and_then(|t| t.elapsed().ok())
                .is_some_and(|age| age.as_secs() < 86400)
        {
            return Ok(old);
        }
        let fresh = async {
            let r = self
                .client
                .get(LIST)
                .send()
                .await
                .ok()?
                .error_for_status()
                .ok()?;
            let v = clean(&r.json::<Value>().await.ok()?);
            if v.as_object()?.is_empty() {
                return None;
            }
            let _ = persist(&path, &v);
            Some(v)
        }
        .await;
        fresh
            .or_else(|| (!old.is_null()).then_some(old))
            .ok_or_else(|| "Не удалось загрузить список csr".into())
    }
    pub async fn library_ids(&self, uid: &str, bucket: &str) -> Res<Vec<String>> {
        let v = self
            .get(&format!("/users/{uid}/{bucket}/tracks?limit=10000"))
            .await?;
        let tracks = v
            .pointer("/library/tracks")
            .and_then(Value::as_array)
            .ok_or("Список треков недоступен")?;
        let ids: Vec<String> = tracks
            .iter()
            .filter_map(|t| music::id(t.get("id").unwrap_or(&t["trackId"])).ok())
            .collect();
        Ok(ids)
    }
    pub async fn library(&self, uid: &str, bucket: &str) -> Res<Vec<Value>> {
        let cache = if bucket == "likes" {
            &self.favorites
        } else {
            &self.dislikes
        };
        let mut state = cache.lock().await;
        let ids = self.library_ids(uid, bucket).await?;
        if state.0 != uid {
            *state = (uid.to_owned(), HashMap::new())
        }
        let map = &mut state.1;
        let keep: std::collections::HashSet<_> = ids.iter().collect();
        map.retain(|id, _| keep.contains(id));
        let missing: Vec<_> = ids
            .iter()
            .filter(|id| !map.contains_key(*id))
            .cloned()
            .collect();
        for batch in missing.chunks(500) {
            let mut chunks = batch.chunks(100);
            let fetch = |chunk: Option<&[String]>| {
                let path = chunk.map(|c| format!("/tracks?trackIds={}", c.join(",")));
                async move {
                    match path {
                        Some(p) => self.get(&p).await.map(|v| music::items(&v)),
                        None => Ok(Vec::new()),
                    }
                }
            };
            let (a, b, c, d, e) = tokio::join!(
                fetch(chunks.next()),
                fetch(chunks.next()),
                fetch(chunks.next()),
                fetch(chunks.next()),
                fetch(chunks.next())
            );
            for page in [a, b, c, d, e] {
                for track in page? {
                    map.insert(field(&track["id"]), track);
                }
            }
        }
        Ok(ordered(&ids, map))
    }
}
#[test]
fn marker_ids() {
    let x = clean(
        &json!({"tracks":{"42:77":"https://example.org/a","3":"file:///x","bad":"https://example.org/b"}}),
    );
    assert_eq!(x.as_object().unwrap().len(), 1);
    assert!(x["42"].is_string())
}
#[test]
fn batch_order() {
    let map = (0..1370).rev().map(|n| (n.to_string(), json!(n))).collect();
    let ids = (0..1370).map(|n| n.to_string()).collect::<Vec<_>>();
    let list = ordered(&ids, &map);
    assert_eq!(list.len(), 1370);
    assert_eq!(list[100], 100);
    assert_eq!(list[1369], 1369)
}
