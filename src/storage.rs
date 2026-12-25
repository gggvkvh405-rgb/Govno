use super::*;

pub(super) fn read(path: &Path) -> Value {
    fs::read(path)
        .ok()
        .and_then(|b| serde_json::from_slice(&b).ok())
        .unwrap_or_default()
}
pub(super) fn persist(path: &Path, v: &Value) -> Res<()> {
    let tmp = path.with_extension("tmp");
    fs::write(&tmp, serde_json::to_vec(v).unwrap())
        .and_then(|_| fs::rename(tmp, path))
        .map_err(|e| e.to_string())
}
pub(super) fn merge(v: &mut Value, p: &Value) {
    if let Some(obj) = p.as_object() {
        for (k, x) in obj {
            if v.get(k).is_some() {
                v[k] = x.clone()
            }
        }
    }
}
impl Data {
    pub(super) fn patch(&self, p: &Value) -> Res<Value> {
        let mut guard = self.settings.lock().unwrap();
        let mut next = guard.clone();
        merge(&mut next, p);
        persist(&self.dir.join("settings.json"), &next)?;
        *guard = next.clone();
        Ok(next)
    }
    pub(super) fn status(&self) -> Value {
        let auth = self.auth.lock().unwrap().clone();
        let mut v = self.settings.lock().unwrap().clone();
        v["downloadFolder"] = json!(self.downloads);
        let signed = auth["token"].is_string();
        json!({"ok":true,"authed":signed,"user":auth["user"],"guest":!signed&&v["guest"]==true,"settings":v,"defaultDownloads":self.downloads,"downloads":self.files(),"version":env!("CARGO_PKG_VERSION")})
    }
}
