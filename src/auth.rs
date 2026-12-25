use super::*;

fn account_photo(v: &Value) -> Option<String> {
    if v["is_avatar_empty"] == true || v["isAvatarEmpty"] == true {
        return None;
    }
    for key in ["/avatar/cover/uri","/avatar/uriTemplate","/avatarUri","/avatarUrl","/avatar_url","/avatarURL","/avatar/uri","/avatar/url","/avatar"] {
        let Some(raw) = v.pointer(key).and_then(Value::as_str) else { continue };
        let raw = raw.trim_start_matches("https://").trim_start_matches("http://").trim_start_matches('/');
        let Ok(url) = reqwest::Url::parse(&format!("https://{}",raw.replace("%%","islands-200"))) else { continue };
        if matches!(url.host_str(),Some("avatars.yandex.net"|"avatars.yandex.ru"|"avatars.mds.yandex.net"|"avatars.mds.yandex.ru"))
            && url.username().is_empty() && url.password().is_none() && url.port().is_none() {
            return Some(url.to_string());
        }
    }
    for key in ["/default_avatar_id","/defaultAvatarId","/avatarId","/avatarHash","/avatar/id","/avatar/avatarId","/avatar/hash"] {
        let Some(id) = v.pointer(key).map(field) else { continue };
        if id.split('/').all(|s| !s.is_empty() && s.bytes().all(|b| b.is_ascii_alphanumeric() || matches!(b,b'-'|b'_'))) {
            return Some(format!("https://avatars.yandex.net/get-yapic/{id}/islands-200"));
        }
    }
    None
}

#[test]
fn yandex_photo_formats() {
    assert_eq!(account_photo(&json!({"default_avatar_id":"123/a-b"})).unwrap(),"https://avatars.yandex.net/get-yapic/123/a-b/islands-200");
    assert!(account_photo(&json!({"avatar":{"uri":"//avatars.yandex.net/get-yapic/12/%%"}})).unwrap().ends_with("/islands-200"));
    assert!(account_photo(&json!({"avatarUrl":"https://example.org/1","avatarId":"../1"})).is_none());
    assert!(account_photo(&json!({"is_avatar_empty":true,"default_avatar_id":"1"})).is_none());
}
impl Data {
    pub(super) async fn profile_photo(&self) -> Res<Value> {
        let (uid,token,user) = {
            let auth = self.auth.lock().unwrap();
            (field(&auth["user"]["uid"]),field(&auth["token"]),auth["user"].clone())
        };
        if token.is_empty() || uid.is_empty() || !uid.bytes().all(|b| b.is_ascii_digit()) {
            return Err("Нет авторизации".into());
        }
        let timeout = Duration::from_secs(5);
        let id = music::call(self.client.get("https://login.yandex.ru/info?format=json")
            .header("Authorization",format!("OAuth {token}")).timeout(timeout)).await;
        let mut photo = id.ok().filter(|v| field(&v["id"]) == uid).and_then(|v| account_photo(&v));
        if photo.is_none() {
            for path in [format!("/users/{uid}"), "/account/status".to_owned()] {
                if let Ok(v) = music::call(self.req(&path,false).timeout(timeout)).await {
                    let profile = v.get("user").or_else(||v.get("account")).unwrap_or(&v);
                    if field(profile.get("uid").unwrap_or(&profile["id"])) == uid {
                        photo = account_photo(profile);
                        if photo.is_some() { break }
                    }
                }
            }
        }
        if field(&self.auth.lock().unwrap()["user"]["uid"]) != uid {return Err("Аккаунт изменился".into())}
        let avatar = photo.or_else(||account_photo(&user)).ok_or("Фото недоступно")?;
        Ok(json!({"uid":uid,"avatar":avatar}))
    }
    pub(super) async fn login(&self, w: &WebviewWindow, token: String, serial: u64) -> Res<Value> {
        if token.trim().is_empty() {
            return Err("Пустой токен".into());
        }
        let a = music::call(
            self.client
                .get("https://api.music.yandex.net/account/status")
                .header("Authorization", format!("OAuth {}", token.trim()))
                .header("X-Yandex-Music-Client", field(&self.keys["MUSIC_CLIENT"])),
        )
        .await?;
        let user = a.get("account").unwrap_or(&a);
        if !user["uid"].is_number() && !user["uid"].is_string() {
            return Err("Проверьте токен".into());
        }
        let name = user["displayName"]
            .as_str()
            .or(user["firstName"].as_str())
            .or(user["login"].as_str())
            .unwrap_or("Слушатель");
        let avatar = account_photo(user).unwrap_or_default();
        let auth = json!({"token":token.trim(),"user":{"uid":user["uid"],"login":user["login"],"name":name,"avatar":avatar,"plus":a["plus"]["hasPlus"]==true||user["hasMusicSubscription"]==true}});
        let mut wave = self.wave.lock().await;
        if self.serial.load(Ordering::SeqCst) != serial {
            return Ok(json!({"cancelled":true}));
        }
        self.patch(&json!({"guest":false}))?;
        local::store(&self.dir, &auth)?;
        *self.auth.lock().unwrap() = auth;
        *wave = Default::default();
        let v = self.status();
        let _ = w.emit("byazen:auth-changed", &v);
        Ok(v)
    }
    pub(super) async fn device(&self, w: &WebviewWindow, seq: u64) -> Res<Value> {
        let client = field(&self.keys["CLIENT_ID"]);
        let secret = field(&self.keys["CLIENT_SECRET"]);
        let device = format!(
            "{:x}",
            std::time::UNIX_EPOCH
                .elapsed()
                .unwrap_or_default()
                .as_nanos()
        );
        let v = music::call(
            self.client
                .post("https://oauth.yandex.ru/device/code")
                .form(&[
                    ("client_id", client.as_str()),
                    ("device_id", &device),
                    ("device_name", "ByAzen Windows"),
                    ("scope", "music:content music:read music:write"),
                ]),
        )
        .await?;
        let code = v["device_code"].as_str().ok_or("Яндекс не прислал код")?;
        let ttl = v["expires_in"].as_u64().unwrap_or(300).min(1800);
        let _=w.emit("byazen:device-code",json!({"userCode":v["user_code"],"verificationUrl":"https://oauth.yandex.ru/device","expiresIn":ttl}));
        let start = std::time::Instant::now();
        let mut interval = v["interval"].as_u64().unwrap_or(5).clamp(5, 60);
        while start.elapsed().as_secs() < ttl {
            tokio::time::sleep(Duration::from_secs(interval)).await;
            if self.serial.load(Ordering::SeqCst) != seq {
                return Ok(json!({"cancelled":true}));
            }
            let v: Value = self
                .client
                .post("https://oauth.yandex.ru/token")
                .form(&[
                    ("grant_type", "device_code"),
                    ("code", code),
                    ("client_id", &client),
                    ("client_secret", &secret),
                ])
                .send()
                .await
                .map_err(|_| "Ошибка подключения")?
                .json()
                .await
                .map_err(|_| "Нет ответа от Яндекса")?;
            if let Some(t) = v["access_token"].as_str() {
                return self.login(w, t.into(), seq).await;
            }
            match v["error"].as_str() {
                Some("authorization_pending") => {}
                Some("slow_down") => interval += 5,
                _ => return Err("Вход не подтверждён".into()),
            }
        }
        Err("Время действия кода истекло".into())
    }
}
