use super::*;
use sha2::{Digest, Sha256};
use std::io::Write;
const REPO: &str = "https://github.com/gggvkvh405-rgb/Govno/releases/";
fn version(s: &str) -> Option<[u32; 4]> {
    let mut v = [0; 4];
    let mut len = 0;
    for (i, part) in s.trim_start_matches('v').split('.').enumerate() {
        *v.get_mut(i)? = part.parse().ok()?;
        len += 1
    }
    if len == 3 {
        v[3] = u32::MAX
    }
    (len >= 3).then_some(v)
}
impl Data {
    pub async fn update(&self, w: &WebviewWindow, install: bool, p: &Value) -> Res<Value> {
        let release = self
            .client
            .get("https://api.github.com/repos/gggvkvh405-rgb/Govno/releases/latest")
            .send()
            .await
            .and_then(|r| r.error_for_status())
            .map_err(|e| format!("GitHub: {e}"))?
            .json::<Value>()
            .await
            .map_err(|_| "Нет данных о релизе")?;
        let tag = field(&release["tag_name"]);
        let latest = version(&tag).ok_or("Неизвестный формат версии")?;
        let current = env!("CARGO_PKG_VERSION").replace("-beta.", ".").replace("-beta", ".0");
        let available = latest > version(&current).ok_or("Неизвестная версия")?
            && release["prerelease"] != true
            && release["draft"] != true;
        let prefix = format!("{REPO}download/{tag}/");
        let asset = release["assets"].as_array().and_then(|list| {
            list.iter().find(|f| {
                let name = field(&f["name"]).to_ascii_lowercase();
                name.contains("setup")
                    && name.ends_with(".exe")
                    && field(&f["browser_download_url"])
                        .to_lowercase()
                        .starts_with(&prefix.to_lowercase())
                    && field(&f["digest"]).starts_with("sha256:")
            })
        });
        if !install {
            return Ok(
                json!({"ok":true,"available":available,"current":current,"version":tag.trim_start_matches('v'),"notes":release["body"],"url":format!("{REPO}tag/{tag}"),"installerUrl":asset.map(|f|&f["browser_download_url"])}),
            );
        }
        let f = asset.ok_or("В релизе нет установщика с контрольной суммой")?;
        if !available || p["installerUrl"] != f["browser_download_url"] {
            return Err("Проверьте обновления ещё раз".into());
        }
        let size = f["size"]
            .as_u64()
            .filter(|n| (1..=268435456).contains(n))
            .ok_or("Неверный размер обновления")?;
        let mut response = self
            .client
            .get(field(&f["browser_download_url"]))
            .timeout(Duration::from_secs(180))
            .send()
            .await
            .and_then(|r| r.error_for_status())
            .map_err(|_| "Не удалось скачать обновление")?;
        let dir = self.dir.join("updates");
        fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
        let path = dir.join(format!("ByAzen-{tag}-{}.exe", std::process::id()));
        let mut file = fs::File::create_new(&path).map_err(|e| e.to_string())?;
        let result = async {
            let mut digest = Sha256::new();
            let mut bytes = 0;
            let mut previous = 0;
            while let Some(data) = response.chunk().await.map_err(|_| "Загрузка прервана")?
            {
                bytes += data.len() as u64;
                if bytes > size {
                    return Err("Размер обновления не совпадает".to_string());
                }
                digest.update(&data);
                file.write_all(&data).map_err(|e| e.to_string())?;
                let percent = bytes * 100 / size;
                if percent != previous {
                    let _ = w.emit("byazen:update-progress", json!({"percent":percent}));
                    previous = percent
                }
            }
            drop(file);
            if bytes != size || field(&f["digest"]) != format!("sha256:{:x}", digest.finalize()) {
                return Err("Контрольная сумма не совпадает".into());
            }
            std::process::Command::new(&path)
                .spawn()
                .map_err(|e| e.to_string())?;
            Ok(json!({"ok":true}))
        }
        .await;
        if result.is_err() {
            let _ = fs::remove_file(path);
        }
        result
    }
}
#[test]
fn releases() {
    assert!(version("v2.0.1") > version("2.0.1.57"));
    assert!(version("v2.0.0") < version("2.0.1.1"));
    assert!(version("v3.0.0") > version("3.0.0.0"));
    assert!(version("../setup").is_none())
}
