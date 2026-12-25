'use strict';

window.byazenModules.createUiDialogs = function createUiDialogs(mw) {
  function dialog(title, body) {
    const node = document.createElement('dialog');
    node.className = 'desk-dialog';
    node.innerHTML = '<header><h2>'+mw.esc(title)+'</h2><button class="route" aria-label="Закрыть">'+mw.icon('close')+'</button></header>'+body;
    node.querySelector('header button').onclick = () => node.close();
    node.onclose = () => node.remove();
    document.body.append(node);
    node.showModal();
    return node;
  }

  function profile() {
    try { return JSON.parse(localStorage.getItem(mw.profileKey())) || {}; } catch { return {}; }
  }

  function paintAvatar() {
    const prefs=profile(), user=mw.state.authed && mw.state.user;
    const name=prefs.name || user?.name || (mw.state.guest ? 'Гость':'Вход');
    const initials=name.trim().split(/\s+/).slice(0,2).map(part=>part.charAt(0)).join('').toUpperCase();
    const local=prefs.avatar && prefs.photoSource==='local';
    let cached='';
    if(user?.uid) try { cached=localStorage.getItem(mw.avatarCacheKey()) || ''; } catch {}
    const src=local ? prefs.avatar : (cached.startsWith('data:image/') ? cached : user?.avatar || cached);
    const button=mw.$('#profile-card');
    mw.$('#side-user-name').textContent=name;
    button.title=name;
    button.setAttribute('aria-label','Профиль · '+name);
    for(const node of [mw.$('#side-avatar'),mw.$('.profile-dialog .account-avatar')]){
      if(!node)continue;
      if(src && node.firstElementChild?.getAttribute('src')===src)continue;
      node.style.backgroundImage='none';
      node.textContent=initials;
      if(!src)continue;
      const img=new Image();
      img.alt='';
      img.referrerPolicy='no-referrer';
      img.onerror=()=>{
        if(!node.contains(img))return;
        node.textContent=initials;
        const label=node.closest('.profile-identity')?.querySelector('[data-avatar-source]');
        if(label)label.textContent='Фото недоступно';
      };
      img.src=src;
      node.replaceChildren(img);
    }
    const source=mw.$('[data-avatar-source]');
    if(source)source.textContent=local?'Своё фото':src?'Фото Яндекса':'Инициалы';
  }

  function syncPhoto(force=false) {
    const user=mw.state.user;
    if(!mw.state.authed || !user?.uid) {mw.lastPhotoKey=null;return;}
    const key=mw.profileKey();
    if (!force && mw.lastPhotoKey===key) return;
    if (mw.syncInFlight?.user===user) return force ? mw.syncInFlight.job.then(()=>mw.state.user===user && syncPhoto(true)) : mw.syncInFlight.job;
    mw.lastPhotoKey=key;
    const job=(async()=>{
      try{
        if(force){
          const status=await mw.api.authStatus();
          if(mw.state.user!==user || !status?.authed || String(status.user?.uid)!==String(user.uid)) throw Error();
          Object.assign(user,status.user);
        }
        const remote=await mw.api.profilePhoto().catch(()=>null);
        const data=remote?.avatar ? remote : (user.avatar ? {uid:user.uid,avatar:user.avatar} : null);
        if(mw.state.user!==user || key!==mw.profileKey())return;
        if(!data || String(data.uid)!==String(user.uid))throw Error();
        if(data.avatar){
          let image;
          const urls=new Set([data.avatar,data.avatar.replace('/islands-200','/orig'),data.avatar.replace('avatars.yandex.net','avatars.mds.yandex.net').replace('/islands-200','/islands-middle')]);
          for(const url of urls){
            if(mw.state.user!==user)return;
            image=await mw.api.fetchImageDataUrl(url).catch(()=>null);
            if(image?.ok && image.dataUrl?.startsWith('data:image/'))break;
          }
          if(mw.state.user!==user || key!==mw.profileKey())return;
          if(image?.ok && image.dataUrl?.startsWith('data:image/'))data.avatar=image.dataUrl;
          else throw Error();
        }
        user.avatar=data.avatar;
        try {
          if(data.avatar) localStorage.setItem(mw.avatarCacheKey(),data.avatar);
          else localStorage.removeItem(mw.avatarCacheKey());
        }catch{}
        if(force)mw.toast(data.avatar?'Профиль обновлён':'В профиле нет фото');
      }catch{
        if(!force)setTimeout(()=>{if(mw.state.user===user&&mw.lastPhotoKey===key)mw.lastPhotoKey=null},30000);
        if(force && mw.state.user===user) mw.toast('Фото профиля недоступно. Проверьте подключение и доступ к фото.',true);
      }finally{
        if(mw.state.user===user){
          paintAvatar();
          if(force && mw.$('.profile-dialog'))mw.hooks.openAccountModal();
        }
      }
    })();
    mw.syncInFlight={user,job};
    job.finally(()=>{if(mw.syncInFlight?.job===job)mw.syncInFlight=null;});
    return job;
  }

  function editProfile() {
    const currentKey = mw.profileKey();
    const draft = profile();
    const node = dialog('Оформление профиля',
      '<p>Изменения видны только на этом устройстве.</p><form>'+
      '<label>Имя<input class="text-input" name="nickname" maxlength="48" placeholder="'+mw.attr(mw.state.user?.name || 'Гость')+'" value="'+mw.attr(draft.name || '')+'"></label>'+
      '<label>О себе<input class="text-input" name="bio" maxlength="160" value="'+mw.attr(draft.bio || '')+'"></label>'+
      '<label>Аватар<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" name="avatar"></label>'+
      '<label>Обложка<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" name="banner"></label>'+
      '<div class="action-row"><button class="wave-play">Сохранить</button><button type="button" class="wave-config">Сбросить</button></div><output></output></form>');
    const form = node.querySelector('form');
    function save(value) {
      if (currentKey !== mw.profileKey()) return node.close();
      localStorage.setItem(currentKey, JSON.stringify(value));
      node.close();
      mw.$('#overlay-host').replaceChildren();
      mw.app.updateAuthUI();
      mw.hooks.openAccountModal();
    }
    form.querySelector('[type=button]').onclick = () => save({});
    form.onsubmit = async e => {
      e.preventDefault();
      const fields = form.elements;
      draft.name = fields.nickname.value.trim();
      draft.bio = fields.bio.value.trim();
      try {
        for (const key of ['avatar','banner']) {
          const file = fields[key].files[0];
          if (!file) continue;
          if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type) || file.size > 1350000) throw Error('Выберите PNG, JPEG, GIF или WebP до 1,3 МБ');
          if(key==='avatar') draft.photoSource='local';
          draft[key] = await new Promise((resolve,reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
        }
        if (node.open) save(draft);
      } catch (error) { form.querySelector('output').textContent = error.message || 'Не удалось сохранить профиль'; }
    };
  }

  return { dialog, profile, paintAvatar, syncPhoto, editProfile };
};
