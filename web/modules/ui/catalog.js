'use strict';

window.byazenModules.createUiCatalog = function createUiCatalog(mw) {
  function renderLibrary() {
    if(mw.state.guest&&!['tracks','dislikes'].includes(mw.state.libraryTab))mw.state.libraryTab='tracks';
    if (!mw.state.authed&&!mw.state.guest) return mw.gate('Коллекция', 'note', 'Треки, альбомы и плейлисты вашего аккаунта.');
    if(!mw.state.libraryLoaded && !mw.account.loading && mw.state.likes.length) mw.state.library.tracks=mw.state.likes;
    const sections = [
      ['tracks', 'Треки', mw.state.library.tracks.length],
      ['albums', 'Альбомы', mw.state.library.albums.length],
      ['artists', 'Артисты', mw.state.library.artists.length],
      ['playlists', 'Плейлисты', mw.state.playlists.length],
      ['dislikes', 'Дизлайки', mw.state.library.dislikes.length],
    ];
    if(mw.state.guest)sections.splice(1,3);
    const tabBar = '<div class="tab-bar collection-tabs" aria-label="Разделы коллекции">' + sections.map(([key, label, count]) => {
      const active = mw.state.libraryTab === key;
      return '<button type="button" class="tab-button' + (active ? ' is-active' : '') + '" aria-pressed="' + active +
        '" data-extra-action="library-tab" data-tab="' + key + '">' + label +
        ((mw.state.libraryLoaded || count) ? ' <span class="collection-tab-count">' + count.toLocaleString('ru-RU') + '</span>' : '') +
        '</button>';
    }).join('') + '</div>';
    let body = '';
    if (mw.state.libraryTab === 'tracks' || mw.state.libraryTab === 'dislikes') {
      const tracks = mw.state.hooks.filterLibrary(mw.state.libraryTab === 'tracks' ? mw.state.library.tracks : mw.state.library.dislikes);
      mw.setCatalog(tracks, 'catalog');
      body = mw.rows(tracks, 'catalog', true) +
        '<div class="action-row">' +
        mw.smallButton('export-likes', 'Экспорт лайков') +
        mw.smallButton('export-dislikes', 'Экспорт дизлайков') +
        mw.smallButton('import-likes', 'Импорт из txt/csv') + '</div>';
    } else if (mw.state.libraryTab === 'albums') {
      body = mw.state.library.albums.length
        ? artistCards(mw.state.hooks.filterLibrary(mw.state.library.albums), 'open-album', mw.state.library.albums.length)
        : mw.emptyState({ icon: mw.icon('note'), title: 'Нет альбомов', text: 'Ставьте лайки альбомам — они появятся здесь.' });
    } else if (mw.state.libraryTab === 'artists') {
      body = mw.state.library.artists.length
        ? artistCards(mw.state.hooks.filterLibrary(mw.state.library.artists), 'open-artist', mw.state.library.artists.length)
        : mw.emptyState({ icon: mw.icon('note'), title: 'Нет исполнителей', text: 'Лайкайте артистов, чтобы увидеть их здесь.' });
    } else {
      const hidden = new Set(mw.state.settings.hiddenPlaylists || []);
      const visible = mw.state.hooks.filterLibrary(mw.state.playlists.filter((item) => !hidden.has(mw.playlistRef(item))));
      body = (visible.length
        ? '<div class="library-list">' + visible.map((item) =>
          '<div class="library-item">' +
          '<button type="button" class="library-cover" style="' + mw.coverStyle(item.cover) + '" aria-label="Открыть плейлист" data-extra-action="open-playlist" data-kind="' + mw.escapeAttr(mw.playlistKey(item)) + '"></button>' +
          '<div class="library-copy"><button type="button" class="library-title-button" data-extra-action="open-playlist" data-kind="' +
          mw.escapeAttr(mw.playlistKey(item)) + '">' + mw.escapeHtml(item.title) + '</button><small>' + mw.state.hooks.countTracks(item.trackCount) + ' · ' +
          (!mw.isOwn(item) ? 'сохранённый' : item.visibility === 'public' ? 'публичный' : 'приватный') + '</small></div>' +
          '<div class="library-actions">' +
          mw.smallButton('playlist-play', mw.icon('play'), ' data-kind="' + mw.escapeAttr(mw.playlistRef(item)) + '" aria-label="Слушать плейлист"') +
          mw.state.hooks.pinButton(item) + mw.smallButton('playlist-hide', 'Скрыть', ' data-kind="' + mw.escapeAttr(mw.playlistRef(item)) + '"') +
          (mw.isOwn(item) ? mw.smallButton('playlist-rename', 'Название', ' data-kind="' + mw.escapeAttr(item.kind) + '"') +
          mw.smallButton('playlist-visibility', 'Видимость', ' data-kind="' + mw.escapeAttr(item.kind) + '" data-visibility="' + mw.escapeAttr(item.visibility || 'private') + '"') +
          mw.smallButton('playlist-delete', 'Удалить', ' data-kind="' + mw.escapeAttr(item.kind) + '"') : collectionHeart('playlist', mw.playlistKey(item))) +
          mw.smallButton('playlist-export', 'Экспорт', ' data-kind="' + mw.escapeAttr(mw.playlistKey(item)) + '"') +
          '</div></div>').join('') + '</div>'
        : mw.emptyState({ icon: mw.icon('note'), title: 'Плейлистов пока нет', text: 'Создайте первый плейлист прямо здесь.' })) +
        '<div class="action-row">' + mw.smallButton('playlist-create', 'Создать плейлист') +
        mw.smallButton('import-playlist-file', 'Импорт плейлиста') + mw.smallButton('playlist-import', 'Импорт лайков') +
        (hidden.size ? mw.smallButton('playlist-show-hidden', 'Показать скрытые (' + hidden.size + ')') : '') + '</div>';
    }
    const menu = mw.state.libraryMenuOpen
      ? '<div class="library-menu">' +
        '<div class="library-menu-group"><h3>Всё сохранённое</h3><div class="library-menu-chips">' +
        sections.map(([key, label, count]) =>
          '<button type="button" class="library-menu-chip' + (mw.state.libraryTab === key ? ' is-active' : '') +
          '" data-extra-action="library-menu-section" data-tab="' + key + '">' + label + ' <span>' + count + '</span></button>').join('') +
        '</div></div>' +
        '<div class="library-menu-group"><h3>Все плейлисты (' + mw.state.playlists.length + ')</h3><div class="library-menu-list">' +
        (mw.state.playlists.length
          ? mw.state.playlists.map((item) =>
            '<button type="button" class="library-menu-item" data-extra-action="library-menu-playlist" data-kind="' + mw.escapeAttr(mw.playlistKey(item)) + '">' +
            '<span class="library-menu-cover" style="' + mw.coverStyle(item.cover) + '"></span><span>' + mw.escapeHtml(item.title) + '</span>' +
            '<small>' + mw.state.hooks.countTracks(item.trackCount) + '</small></button>').join('')
          : '<p class="panel-text">Плейлистов пока нет.</p>') +
        '</div></div></div>'
      : '';
    const syncStatus = mw.state.guest?'Сохранено на этом устройстве':!mw.state.libraryLoaded ? 'Синхронизация…'
      : mw.state.librarySyncIssue ? 'Обновлено частично' : 'Яндекс Музыка'+' · синхронизировано';
    return '<section class="collection-page" data-layout-mode="' + mw.state.hooks.libraryLayout() + '"><header class="music-page-heading">' +
      '<div class="music-page-copy"><div class="music-label"><h1 class="page-title music-page-title">Коллекция</h1>' +
      '<p class="collection-caption" role="status">' + syncStatus + '</p></div></div>' +
      '</header>' +
      tabBar + ((mw.state.libraryLoaded || mw.account.ready.has(mw.state.libraryTab) || sections.some(([key,,count])=>key===mw.state.libraryTab && count)) ? mw.state.hooks.libraryTools() + body : '<p class="collection-caption">Загружаю сохранённое…</p>') + '</section>';
  }

  async function openAlbum(id) {
    const result = await mw.api.getAlbum(id);
    if (!result || !result.ok) { mw.toast((result && result.error) || 'Не удалось открыть альбом', true); return; }
    mw.state.catalogItem = result.value.album;
    mw.setCatalog(result.value.tracks, 'album');
    mw.state.view = 'album';
    mw.app.setActiveNav('');
    mw.renderCurrentView();
  }

  async function openArtist(id) {
    const result = await mw.api.getArtist(id);
    if (!result || !result.ok) { mw.toast((result && result.error) || 'Не удалось открыть исполнителя', true); return; }
    const value = result.value || {};
    mw.state.artistPage = Object.assign({}, value, { id });
    mw.state.catalogItem = value.artist;
    const tracks = [].concat(value.tracks || [], value.topTracks || [], value.chartTracks || [])
      .filter((track, index, list) => track && list.findIndex((item) => String(item.id) === String(track.id)) === index);
    mw.setCatalog(tracks, 'artist');
    mw.state.view = 'artist';
    mw.app.setActiveNav('');
    mw.renderCurrentView();
  }

  function playlistData(kind) {
    const ctx = mw.checkAccount();
    const key = String(kind).includes(':') ? String(kind) : ctx.uid + ':' + kind;
    const cache = ctx.playlistCache;
    const entry = cache.get(key);
    if (entry && entry.until > Date.now()) return entry.request;
    if (cache.size >= 12) cache.delete(cache.keys().next().value);
    const next = {until:Infinity};
    next.request = mw.api.getPlaylist(key).catch(()=>null).then(result=>{
      next.until = result?.ok && result.value.tracks?.length ? Date.now()+60000 : 0;
      return result;
    });
    cache.set(key,next);
    return next.request;
  }

  async function openPlaylist(kind) {
    const ctx = mw.checkAccount();
    const pending = {kind:String(kind)};
    ctx.opening = pending;
    mw.state.hooks.markShortcut?.();
    const result = await playlistData(kind);
    if (ctx !== mw.checkAccount() || ctx.opening !== pending) return;
    ctx.opening = null;
    if (!result?.ok) {
      mw.state.hooks.markShortcut?.();
      mw.toast(result?.error || 'Не удалось открыть плейлист', true);
      return;
    }
    mw.state.catalogItem = result.value.playlist;
    mw.setCatalog(result.value.tracks, 'playlist');
    mw.state.catalogVisible = 300;
    mw.state.view = 'playlist';
    mw.app.setActiveNav('');
    mw.renderCurrentView();
  }

  function renderCatalogPage(kind) {
    const item = mw.state.catalogItem || {};
    const title = item.title || item.name || 'Каталог';
    let actions = mw.smallButton('back-home', 'Назад');
    if (kind === 'album') actions += collectionHeart('album', item.id);
    if (kind === 'playlist') {
      if (mw.isOwn(item)) actions += mw.smallButton('playlist-recommend', 'Рекомендации') + mw.smallButton('playlist-add-current', 'Добавить текущий');
      else actions += collectionHeart('playlist', mw.playlistKey(item));
      actions += mw.smallButton('playlist-export', 'Экспорт', ' data-kind="' + mw.escapeAttr(mw.playlistKey(item)) + '"');
    }
    const tracks = mw.state.catalogTracks;
    const cover = item.cover || item.image || tracks.find(t=>t.cover)?.cover;
    const duration = mw.trackTotalDuration(tracks);

    const artists=new Map();
    for(const t of tracks){
      for(const name of String(t.artist||'').split(',').map(a=>a.trim()).filter(Boolean))
        artists.set(name,(artists.get(name)||0)+1);
    }
    const names=[...artists].sort((a,b)=>b[1]-a[1]).slice(0,4).map(([name])=>name);
    const byline=kind==='album' && item.artist ? item.artist : names.join(', ');
    const liked=tracks.filter(t=>mw.app.isFavorite(t)).length;
    const meta=[item.year,mw.state.hooks.countTracks(tracks.length),duration,liked?'В любимом: '+liked:''].filter(Boolean).join(' · ');
    const shuffle=tracks.length>1 ? '<button type="button" class="small-button" data-extra-action="catalog-shuffle">'+mw.icon('shuffle')+'<span>Вперемешку</span></button>':'';

    const play = tracks.length ? '<button type="button" class="small-button primary-button" data-extra-action="catalog-play">' +
      mw.icon('play') + '<span>Слушать</span></button>' : '';
    return '<section class="catalog-page"><header class="music-page-heading">' +
      (cover ? '<div class="catalog-cover" style="' + mw.coverStyle(cover) + '"></div>' : '') +
      '<div class="music-page-copy"><div class="music-label"><div class="eyebrow">' + (kind === 'album' ? 'Альбом' : 'Плейлист') + '</div>' +
      '<h1 class="page-title music-page-title">' + mw.escapeHtml(title) + '</h1>' +

      (byline?'<div class="catalog-byline">'+mw.escapeHtml(byline)+'</div>':'') +
      '<p class="collection-caption">' + mw.escapeHtml(meta) + '</p>' +
      (item.description ? '<p class="catalog-description">' + mw.escapeHtml(item.description) + '</p>' : '') +
      '</div><div class="music-page-tools">' + play + shuffle + actions + '</div></div></header>' +
      mw.rows(tracks, mw.state.catalogListName || 'catalog', true) + '</section>';
  }

  function artistSection(title, body, wide) {
    if (!body) return '';
    return '<section class="section artist-section' + (wide ? ' is-wide' : '') + '">' +
      '<h2 class="panel-title">' + mw.escapeHtml(title) + '</h2>' + body + '</section>';
  }

  function collectionKey(kind, id) { return String(kind || 'artist') + ':' + String(id || ''); }

  function collectionHeart(kind, id) {
    if (!id) return '';
    const liked = mw.isCollectionLiked(kind, id);
    const label = liked ? 'Убрать из коллекции' : 'Сохранить в коллекцию';
    return '<button type="button" class="icon-button collection-like' + (liked ? ' is-active' : '') +
      '" data-extra-action="collection-like" data-kind="' + mw.escapeAttr(kind) + '" data-id="' + mw.escapeAttr(id) +
      '" aria-pressed="' + liked + '" aria-label="' + label + '" title="' + label + '">' + mw.icon(liked ? 'heartFill' : 'heart') + '</button>';
  }

  function artistCards(items, action, limit = 12) {
    const kind = action === 'open-album' ? 'album' : action === 'open-playlist' ? 'playlist' : 'artist';
    return '<div class="artist-cards-grid">' + items.slice(0, limit).map((item) => {
      const id = kind === 'playlist' ? mw.playlistKey(item) : item.id || item.artistId || '';
      const extra = action === 'open-playlist'
        ? ' data-kind="' + mw.escapeAttr(id) + '"'
        : ' data-id="' + mw.escapeAttr(id) + '"';
      const title = item.title || item.name || '';
      const sub = action === 'open-album'
        ? [item.artist, item.year, item.trackCount ? mw.state.hooks.countTracks(item.trackCount) : ''].filter(Boolean).join(' · ') || 'Альбом'
        : action === 'open-playlist' ? 'Плейлист' : 'Исполнитель';
      return '<div class="artist-tile">' +
        '<button type="button" class="artist-tile-body" data-extra-action="' + mw.escapeAttr(action) + '"' + extra + '>' +
        '<div class="artist-tile-cover" style="' + mw.coverStyle(item.cover || item.image) + '"></div>' +
        '<span class="artist-tile-label"><span class="artist-tile-title" title="' + mw.escapeAttr(title) + '">' + mw.escapeHtml(title) + '</span>' +
        '<span class="artist-tile-sub" title="' + mw.escapeAttr(sub) + '">' + mw.escapeHtml(sub) + '</span></span></button>' +
        (id ? '<div class="artist-tile-like">' + collectionHeart(kind, id) + '</div>' : '') +
        '</div>';
    }).join('') + '</div>';
  }

  function renderArtistPage() {
    const page = mw.state.artistPage || {};
    const item = page.artist || mw.state.catalogItem || {};
    const name = item.name || 'Исполнитель';
    const cover = item.cover || item.image || '';
    const tracks = Array.isArray(page.tracks) ? page.tracks : [];
    const top = Array.isArray(page.topTracks) && page.topTracks.length ? page.topTracks : tracks.slice(0, 10);
    const albums = Array.isArray(page.albums) ? page.albums : [];
    const playlists = Array.isArray(page.playlists) ? page.playlists : [];
    const chart = Array.isArray(page.chartTracks) ? page.chartTracks : [];
    const collabs = Array.isArray(page.collabs) ? page.collabs : [];
    const similar = Array.isArray(page.similar) ? page.similar : [];
    const stats = page.stats && typeof page.stats === 'object' ? page.stats : {};
    const genres = (Array.isArray(item.genres) ? item.genres : Array.isArray(page.genres) ? page.genres : []).slice(0, 4);
    const description = String(item.description || page.description || (page.profile && page.profile.description) || '').trim();

    const profileStats = [
      [Number(stats.lastMonthListeners || stats.listeners), 'Слушатели за месяц'],
      [Number(stats.likesCount || stats.likes), 'Лайки'],
      [Number(stats.tracksCount || tracks.length), 'Треки'],
      [Number(stats.albumsCount || albums.length), 'Альбомы'],
    ].filter(([value]) => value > 0);
    const statsHtml = profileStats.length ? '<dl class="artist-profile-stats">' + profileStats.map(([value, label]) =>
      '<div><dt>' + label + '</dt><dd>' + value.toLocaleString('ru-RU') + '</dd></div>').join('') + '</dl>' : '';

    const genreHtml = genres.length ? '<div class="artist-genres">' + genres.map((genre) =>
      '<span class="artist-genre-pill">' + mw.escapeHtml(typeof genre === 'string' ? genre : (genre.name || '')) + '</span>').join('') + '</div>' : '';

    const avatarHtml = cover
      ? '<div class="artist-cover" style="' + mw.coverStyle(cover) + '"></div>'
      : '<div class="artist-cover artist-cover-fallback">' + mw.escapeHtml(String(name).slice(0, 1).toUpperCase()) + '</div>';

    const topBtn = top.length
      ? '<button type="button" class="small-button artist-btn-primary" data-extra-action="artist-play-top">' + mw.icon('play') + '<span>Слушать</span></button>'
      : '';
    const waveBtn = item.id
      ? '<button type="button" class="small-button" data-extra-action="artist-wave" data-id="' + mw.escapeAttr(item.id) + '">' + mw.icon('together') + '<span>Моя волна</span></button>'
      : '';

    const hero = '<div class="artist-topbar">' +
      '<button type="button" class="small-button" data-extra-action="back-home">' + mw.icon('chevronLeft') + '<span>Назад</span></button></div>' +
      '<section class="artist-hero">' + avatarHtml +
      '<div class="artist-hero-copy">' +
      '<div class="eyebrow">Исполнитель</div>' +
      '<h1 class="page-title artist-name">' + mw.escapeHtml(name) + '</h1>' +
      statsHtml +
      genreHtml +
      '<div class="artist-actions">' + topBtn + waveBtn + (item.id ? collectionHeart('artist', item.id) : '') + '</div>' +
      '</div></section>';

    const chartHtml = chart.length ? '<div class="chart-list">' + chart.slice(0, 15).map((track, index) =>
      '<div class="chart-row">' +
      '<span class="chart-rank">' + (index + 1) + '</span>' +
      '<button type="button" class="chart-cover" style="' + mw.coverStyle(track.cover) + '" data-action="play" data-track-id="' + mw.escapeAttr(track.id) + '" data-list="artist" aria-label="Играть"></button>' +
      '<div class="chart-copy"><strong>' + mw.escapeHtml(track.title || '') + mw.csrBadge(track) + '</strong><small>' + mw.escapeHtml(track.artist || name) + '</small></div>' +
      '<span class="chart-duration">' + mw.formatTime(track.duration) + '</span></div>').join('') + '</div>' : '';

    const aboutHtml = description ? '<div class="artist-about-card">' + mw.escapeHtml(description) + '</div>' : '';
    const showAllTracks = tracks.length > top.length;

    return '<div class="artist-page">' + hero +
      artistSection('Популярные треки', top.length ? mw.rows(top, 'artist', true) : '<p class="artist-empty">Треки не найдены.</p>', true) +
      artistSection('Альбомы и релизы', albums.length ? artistCards(albums, 'open-album') : '') +
      artistSection('Похожие исполнители', similar.length ? artistCards(similar, 'open-artist') : '') +
      artistSection('Плейлисты', playlists.length ? artistCards(playlists, 'open-playlist') : '') +
      artistSection('Чарт месяца', chartHtml) +
      artistSection('Коллаборации', collabs.length ? artistCards(collabs, 'open-artist') : '') +
      artistSection('Об исполнителе', aboutHtml) +
      (showAllTracks ? artistSection('Все треки', mw.rows(tracks, 'artist', true), true) : '') +
      '</div>';
  }

  return { renderLibrary, openAlbum, openArtist, playlistData, openPlaylist, renderCatalogPage, collectionKey, artistCards, renderArtistPage };
};
