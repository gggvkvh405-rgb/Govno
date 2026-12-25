'use strict';

window.byazenModules.createUiAccount = function createUiAccount(mw) {
  function accountInitials(name) {
    return String(name || '').trim().split(/\s+/).slice(0, 2)
      .map((part) => part.charAt(0)).join('').toUpperCase() || 'В';
  }

  function openAccountModal() {
    mw.closeSelectMenu();
    const host = mw.$('#overlay-host');
    if (!host) return;
    const user = mw.state.user;
    const authed = Boolean(mw.state.authed && user);
    const guest = Boolean(mw.state.guest);
    const name = authed
      ? mw.escapeHtml(user.name) + (user.plus ? '<span class="plus-badge">PLUS</span>' : '')
      : (guest ? 'Гостевой режим' : 'Вы не вошли');
    const status = authed
      ? (user.login ? '@' + mw.escapeHtml(user.login) + ' · ' : '') + 'Яндекс Музыка'
      : (guest ? 'Audius · лайки и история на этом устройстве' : 'Войдите по коду или включите гостевой режим');
    const actions = authed
      ? '<button type="button" class="small-button danger" data-extra-action="account-logout">Выйти из аккаунта</button>'
      : '<button type="button" class="small-button" data-extra-action="account-login">Войти через Яндекс</button>' +
        '<button type="button" class="small-button" data-extra-action="account-guest">' +
        (guest ? 'Выйти из гостя' : 'Слушать как гость') + '</button>';
    const prefs=mw.state.hooks.localProfile();
    const s=mw.state.settings;
    const jump=(action,title,subtitle)=>`<button type="button" class="profile-jump" data-extra-action="account-${action}">
      <span><strong>${title}</strong><small>${subtitle}</small></span>${mw.icon('forward')}</button>`;
    const count=n=>n ? mw.statsNumber.format(n)+' '+(n%100>=11 && n%100<=14?'плейлистов':n%10===1?'плейлист':n%10>=2 && n%10<=4?'плейлиста':'плейлистов') : '';
    const linkCount=(length,fallback)=>length ? mw.state.hooks.countTracks(length) : fallback;
    const toggle=(key,name)=>`<label class="profile-field"><span>${name}</span><input aria-label="${name}" class="switch" type="checkbox" data-setting="${key}" ${s[key]?'checked':''}></label>`;
    const field=(key,name,placeholder)=>`<label class="profile-field"><span>${name}</span><input type="text" class="text-input" data-setting="${key}" value="${mw.escapeAttr(s[key]||'')}" placeholder="${mw.escapeAttr(placeholder)}"></label>`;
    host.innerHTML=`<div class="modal-backdrop world-backdrop">
      <section class="modal account-modal profile-dialog world" role="dialog" aria-modal="true" aria-label="Профиль">
      ${mw.worldBar('Профиль','close-account-modal')}
      <div class="world-scroll"><div class="profile-layout">
        <aside>
          <div class="profile-identity surface">
            <div class="account-card-modal"><div class="account-avatar"></div>
            <div><div class="account-name">${name}</div><div class="account-login">${status}</div></div></div>
            <div class="profile-photo-line"><span data-avatar-source></span>
            ${authed ? mw.smallButton('refresh-profile','Обновить') : ''}
            ${authed && prefs.avatar?mw.smallButton('select-avatar',prefs.photoSource==='local'?'Фото Яндекса':'Своё фото'):''}</div>
          </div>
          ${mw.profileStatsLink()}
          <div class="surface access-panel"><h3>Яндекс Музыка</h3>
            <div class="account-modal-actions">${actions}</div>
            <details><summary>Вход по токену</summary>` +

      '<div class="account-modal-token"><input id="token-input" class="text-input" type="password" placeholder="Или вставьте OAuth-токен" autocomplete="off">' +
      '<button type="button" class="small-button" data-extra-action="account-token">Применить</button></div>' +
      '<p class="account-modal-hint">Токен хранится локально. Подтвердите вход в Яндекс в браузере.</p>' +
        `</details></div>
        </aside>
        <div class="profile-body">
          <section><h2>Моя музыка</h2><div class="profile-links">
          ${authed?jump('library','Коллекция',count(mw.state.playlists.length)||'Альбомы, артисты и плейлисты'):''}
          ${authed||guest?jump('likes','Любимое',linkCount(mw.state.likes.length,'Любимые треки')):''}
          ${jump('history','История',linkCount(mw.state.history.length,'Недавно слушали'))}
          ${jump('downloads','Скачано',linkCount(mw.state.downloads.length,'Музыка на устройстве'))}
          ${authed?jump('dislikes','Не нравится',linkCount(mw.state.library?.dislikes?.length,'Скрытые треки')):''}
          </div></section>
          <section class="surface profile-fields"><h2>Активность в Discord</h2>
            ${toggle('discordEnabled','Показывать текущий трек')}
            ${field('discordClientId','Discord Client ID','По умолчанию')}
          </section>
          <button type="button" class="profile-wizard" data-extra-action="open-onboarding">Пройти настройку заново ${mw.icon('forward')}</button>
        </div></div></div></section></div>`;
    mw.focusWorld();

    mw.state.hooks.paintProfile();
  }

  return { openAccountModal };
};
