'use strict';

window.byazenModules.createUiSidebar = function createUiSidebar(mw) {
  function showSidebarLabels(expanded){
    mw.shell.classList.toggle('rail-open',expanded);
    mw.railToggle.setAttribute('aria-expanded',String(expanded));
    mw.railToggle.title=expanded?'Свернуть боковую панель':'Развернуть боковую панель';
    mw.railToggle.setAttribute('aria-label',mw.railToggle.title);
  }

  function route() {
    const name = mw.state.view;
    const data = {};
    if (['album','playlist','artist'].includes(name)) for (const key of mw.routeKeys) data[key] = mw.state[key];
    if (name === 'mix') data.openMix = mw.state.openMix;
    return {name, data, identity: data.catalogItem || data.openMix, scroll: 0};
  }

  function displayRoute() {
    if (mw.account) mw.account.opening = null;
    markShortcut();
    mw.shell.dataset.page = mw.state.view;
    document.body.classList.toggle('is-home-view', mw.state.view === 'home');
    mw.view.classList.remove('is-scroll-locked');
    mw.goBack.disabled = mw.cursor < 1;
    mw.goForward.disabled = mw.cursor >= mw.routes.length - 1;

    if (mw.state.view === 'search' && document.activeElement !== mw.search) mw.search.focus();
  }

  function desktopRoute() {
    const last = mw.routes[mw.cursor], next = route();
    if (!last || next.name !== last.name || next.identity !== last.identity) {
      if (last) last.scroll = mw.view.scrollTop;
      mw.routes.splice(mw.cursor + 1, Infinity, next);
      if (mw.routes.length > 40) mw.routes.shift();
      mw.cursor = mw.routes.length - 1;
      mw.view.scrollTop = 0;
    }
    displayRoute();
  }

  function travel(delta) {
    const next = mw.routes[mw.cursor + delta];
    if (!next) return;
    mw.routes[mw.cursor].scroll = mw.view.scrollTop;
    mw.cursor += delta;
    Object.assign(mw.state, next.data, {view: next.name});
    mw.app.setActiveNav(next.name);
    mw.renderCurrentView();
    mw.view.scrollTop = next.scroll;
  }

  function openMusicLink(text) {
    let url;
    try { url = new URL(text.trim()); } catch { return false; }
    if (!/^music\.yandex\.(ru|com|kz|by|uz)$/.test(url.hostname)) return false;
    const path = url.pathname.replace(/\/$/, '');
    const album = path.match(/^\/album\/(\d+)(?:\/track\/(\d+))?$/);
    const artist = path.match(/^\/artist\/(\d+)$/);
    const playlist = path.match(/^\/users\/(\d+)\/playlists\/(\d+)$/);
    if (artist) mw.hooks.openArtist(artist[1]);
    else if (playlist) mw.hooks.openPlaylist(playlist[1] + ':' + playlist[2]);
    else if (album) mw.hooks.openAlbum(album[1]).then(() => {
      if (mw.state.view !== 'album' || !album[2]) return;
      const row = mw.view.querySelector(`.track-row[data-track-id="${album[2]}"]`);
      row?.scrollIntoView({block:'center'});
      row?.querySelector('.row-play')?.focus({preventScroll:true});
    });
    else mw.toast('Вставьте ссылку на альбом, артиста или плейлист с числовым ID');
    return true;
  }

  function desktopAccount() {
    mw.shell.classList.toggle('signed-in', mw.state.authed);
    mw.$('#profile-card').title = mw.state.user?.name || 'Профиль';
    const ctx = mw.hooks.checkAccount();
    if (ctx === mw.account) return;
    mw.account = ctx;
    mw.hooks.winter?.reset();
    mw.resetDesktop();
    mw.routes = []; mw.cursor = -1;
    mw.mixes = [];
    mw.checkCycle();
    mw.state.openMix = null;
    refreshShortcuts();
    if (!mw.state.authed) return;
    Promise.allSettled([mw.api.getPlaylists(), mw.api.getSaved('playlists')]).then(([own,saved]) => {
      if (ctx !== mw.account || mw.state.libraryLoaded || ctx.loading) return;
      if (own.value?.ok) ctx.own = own.value.value;
      if (saved.value?.ok && !ctx.ready.has('playlists')) ctx.playlists = saved.value.value;
      mw.hooks.mergePlaylists(ctx);
    });
  }

  function markShortcut() {
    const pending = mw.account?.opening?.kind;
    const selected = pending || (mw.state.view==='playlist' && mw.state.catalogItem ? mw.hooks.playlistKey(mw.state.catalogItem) : '');
    for (const btn of mw.$$('#shortcuts button')) {
      const match = btn.dataset.shortcut === selected;
      if (match) btn.setAttribute('aria-current','page');
      else btn.removeAttribute('aria-current');
      if (match && pending) btn.setAttribute('aria-busy','true');
      else btn.removeAttribute('aria-busy');
    }
  }

  function refreshShortcuts() {
    const hidden = new Set(mw.state.settings.hiddenPlaylists || []);
    const rank = item => { const i = mw.pins.indexOf(mw.hooks.playlistKey(item)); return i<0 ? Infinity : i; };
    const markup = mw.state.playlists.slice().sort((a,b)=>rank(a)-rank(b)).filter(p => mw.hooks.playlistKey(p) && !hidden.has(mw.hooks.playlistRef(p))).slice(0, 30).map(p =>
      `<button title="${mw.attr(p.title)}" aria-label="${mw.attr(p.title)}" class="${Number.isFinite(rank(p))?'pinned':''}" data-shortcut="${mw.attr(mw.hooks.playlistKey(p))}"><span class="shortcut-cover" style="${mw.coverStyle(p.cover)}">${p.cover ? '' : mw.icon('note')}</span><i class="tile-outline" aria-hidden="true"></i><span class="rail-playlist">${mw.esc(p.title || 'Плейлист')}</span></button>`).join('');
    if (mw.lastShortcuts!==markup) {
      mw.lastShortcuts=markup;
      mw.$('#shortcuts').innerHTML = markup;
    }
    markShortcut();
  }

  return { showSidebarLabels, desktopRoute, travel, openMusicLink, desktopAccount, markShortcut, refreshShortcuts };
};

// Keep the favourite button and its listeners when playlist markup is refreshed.
window.byazenModules.mountRailLibrary = function(nav, favourite, shortcuts) {
  const frame=document.createElement('div');
  frame.className='rail-library';
  const list=document.createElement('div');
  list.className='rail-scroll';
  list.append(favourite,shortcuts);
  frame.append(list);
  nav.append(frame);
};
