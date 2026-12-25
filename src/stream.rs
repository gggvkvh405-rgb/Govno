use super::*;
use tauri::http::{Request, Response};
#[derive(Default)]
pub struct Streams(Mutex<std::collections::VecDeque<(u64, String)>>);
impl Streams {
    pub fn put(&self, url: &str) -> String {
        let mut list = self.0.lock().unwrap();
        let id = list.back().map_or(1, |x| x.0 + 1);
        list.push_back((id, url.to_owned()));
        if list.len() > 512 {
            list.pop_front();
        }
        format!("http://sound.localhost/{id}.mp3")
    }
    pub fn get(&self, path: &str) -> Option<String> {
        let key = path
            .strip_prefix('/')?
            .strip_suffix(".mp3")?
            .parse::<u64>()
            .ok()?;
        self.0
            .lock()
            .ok()?
            .iter()
            .find(|x| x.0 == key)
            .map(|x| x.1.clone())
    }
}
pub fn serve(
    ctx: tauri::UriSchemeContext<'_, tauri::Wry>,
    req: Request<Vec<u8>>,
    reply: tauri::UriSchemeResponder,
) {
    let data = ctx.app_handle().state::<Data>();
    let url = data.streams.get(req.uri().path());
    let client = data.client.clone();
    tauri::async_runtime::spawn(async move {
        let response = fetch(client, url, req)
            .await
            .unwrap_or_else(|| Response::builder().status(502).body(vec![]).unwrap());
        reply.respond(response);
    });
}
async fn fetch(
    client: reqwest::Client,
    url: Option<String>,
    req: Request<Vec<u8>>,
) -> Option<Response<Vec<u8>>> {
    let mut out = Response::builder()
        .header("Access-Control-Allow-Origin", "http://tauri.localhost")
        .header("Access-Control-Allow-Headers", "Range")
        .header("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    if req.method() == "OPTIONS" {
        return out.body(vec![]).ok();
    }
    let url = url?;
    let mut r = client.get(url);
    if let Some(range) = req.headers().get("range") {
        let raw = range.to_str().ok()?.strip_prefix("bytes=")?;
        let (start, end) = raw.split_once('-')?;
        if let Ok(first) = start.parse::<u64>() {
            // Deliver the first decoded frames without buffering two megabytes on a cold CDN.
            let limit = range_limit(first);
            r = r.header(
                "Range",
                format!(
                    "bytes={first}-{}",
                    end.parse::<u64>().unwrap_or(limit).min(limit)
                ),
            );
        } else {
            r = r.header("Range", range)
        }
    }
    let mut res = r.send().await.ok()?;
    out = out
        .status(res.status())
        .header("Content-Type", "audio/mpeg");
    for k in ["content-range", "accept-ranges", "content-length"] {
        if let Some(h) = res.headers().get(k) {
            out = out.header(k, h)
        }
    }
    let mut buf = Vec::new();
    if req.method() != "HEAD" {
        while let Some(b) = res.chunk().await.ok()? {
            if buf.len() + b.len() > 64 * 1024 * 1024 {
                return None;
            }
            buf.extend_from_slice(&b)
        }
    }
    out.body(buf).ok()
}
// WebView receives the response only once the entire range is buffered.
fn range_limit(first: u64) -> u64 {
    let size = if first < 128 * 1024 { 128 * 1024 } else { 512 * 1024 };
    first.saturating_add(size - 1)
}

#[test]
fn startup_range_is_small_and_contiguous() {
    assert_eq!(range_limit(0), 131071);
    assert_eq!(range_limit(131072), 655359);
    assert_eq!(range_limit(u64::MAX), u64::MAX);
}

#[test]
fn only_known_streams() {
    let s = Streams::default();
    s.put("test");
    assert_eq!(s.get("/1.mp3").unwrap(), "test");
    assert!(s.get("/https://example.org").is_none());
}
