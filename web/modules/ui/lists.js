'use strict';

window.byazenModules.createUiLists = function createUiLists(mw) {
  function renderSearch() {
    mw.state.hooks.searchPage();
  }

  function trackTotalDuration(tracks) {
    const minutes = Math.round(tracks.reduce((sum, track) => sum + (Number(track.duration) || 0), 0) / 60000);
    if (!minutes) return '';
    const hours = Math.floor(minutes / 60);
    return hours ? hours + ' ч ' + (minutes % 60) + ' мин' : minutes + ' мин';
  }

  function filteredLikes() {
    const terms = mw.state.likesFilter.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    const ordered = mw.state.hooks.sortLikes(mw.state.likes);
    if (!terms.length) return ordered;
    return ordered.filter(track => {
      const text = [track.title, track.artist, track.album].join(' ').toLocaleLowerCase();
      return terms.every(term => text.includes(term));
    });
  }

  function trackTableHeading() {
    return '<div class="track-columns" aria-hidden="true"><span></span><span>Трек</span>' +
      '<span class="row-album">Альбом</span><span class="row-time" title="Длительность">Время</span><span></span></div>';
  }

  function likedResults(tracks) {
    if (!tracks.length) return '<p class="collection-caption">По этому запросу ничего не найдено.</p>';
    const visible = tracks.slice(0, mw.state.likesVisible);
    const remaining = tracks.length - visible.length;
    return '<div class="track-list detailed-tracks has-wave-actions">' + trackTableHeading() +
      visible.map((track, index) => mw.trackRow(track, index, 'likes')).join('') + '</div>' +
      (remaining > 0 ? '<div class="list-more"><button type="button" class="small-button" data-action="show-more-likes">Показать ещё ' +
        Math.min(100, remaining) + ' из ' + remaining + '</button></div>' : '');
  }

  function updateLikedResults() {
    const results = mw.$('#liked-results');
    if (!results) return;
    const tracks = filteredLikes();
    results.innerHTML = likedResults(tracks);
    const counter = mw.$('#liked-match-count');
    counter.textContent = mw.state.likesFilter.trim() ? 'Найдено ' + tracks.length + ' из ' + mw.state.likes.length : '';
    mw.$('#play-liked').disabled = !tracks.length;
    if (mw.state.hooks.afterRender) mw.state.hooks.afterRender('likes', results);
    mw.syncCurrentRow();
  }

  function renderLikes() {
    if (!mw.state.authed && !mw.state.guest) {
      mw.view.innerHTML = '<div class="section-head"><div><h1 class="page-title">Любимое</h1></div></div>' +
        mw.emptyState({ icon: mw.icon('heart'), title: 'Введите код', text: 'После входа здесь появятся треки, которые вам нравятся в Яндексе.', action: 'login', actionLabel: 'Код' });
      return;
    }
    if (mw.state.loadingLikes) {
      mw.view.innerHTML = '<div class="section-head"><div><h1 class="page-title">Любимое</h1><p class="page-subtitle" role="status">Загружаю треки…</p></div></div>';
      return;
    }
    if (!mw.state.likes.length) {
      mw.view.innerHTML = '<div class="section-head"><div><h1 class="page-title">Любимое</h1></div></div>' +
        mw.emptyState({ icon: mw.icon('heart'), title: 'Пока пусто', text: 'Ставьте сердечки на треках, чтобы добавить их в этот список.', action: 'home', actionLabel: 'На главную' });
      return;
    }
    const tracks = filteredLikes();
    const duration = trackTotalDuration(mw.state.likes);
    const count = mw.state.likes.length.toLocaleString('ru-RU');
    mw.view.innerHTML = '<section class="likes-page">' +
      '<header class="music-page-heading"><span class="music-heading-icon" aria-hidden="true">' + mw.icon('heartFill') + '</span><div class="music-label">' +
      '<h1 class="page-title music-page-title">Любимое</h1><p class="collection-caption">' + mw.state.hooks.countTracks(count) +
      (duration ? ' · ' + duration : '') + (mw.state.guest ? ' · на устройстве' : '') + '<span id="csr-count"></span></p></div></header>' +
      '<div class="music-page-tools"><button id="play-liked" type="button" class="small-button primary-button" data-action="play-liked"' +
      (tracks.length ? '' : ' disabled') + '>' + mw.icon('play') + '<span>Слушать</span></button>' +
      '<label class="liked-filter">' + mw.icon('search') + '<input id="liked-filter" type="search" autocomplete="off" aria-label="Поиск в любимом" ' +
      'placeholder="Трек, артист или альбом" value="' + mw.escapeAttr(mw.state.likesFilter) + '"></label>' +
      mw.state.hooks.sortButton(true) + '<span id="liked-match-count" class="collection-caption" aria-live="polite">' +
      (mw.state.likesFilter.trim() ? 'Найдено ' + tracks.length + ' из ' + mw.state.likes.length : '') + '</span></div>' +
      '<div id="liked-results">' + likedResults(tracks) + '</div></section>';
    mw.reportMatches();
  }

  function renderDownloads() {
    mw.view.innerHTML = '<div class="section-head"><div><div class="eyebrow">Офлайн</div><h1 class="page-title">Скачано</h1><p class="page-subtitle">' + mw.escapeHtml(mw.state.downloadsFolder || 'Папка загрузок') + '</p></div>' +
      '<div class="action-row" style="margin-top:0"><button type="button" class="small-button" data-action="open-folder">' + mw.icon('folder') + ' Открыть папку</button></div></div>' +
      (mw.state.downloads.length ? '<div class="track-list">' + mw.state.downloads.map((file) => downloadRow(file)).join('') + '</div>' :
        mw.emptyState({ icon: mw.icon('download'), title: 'Здесь пока пусто', text: 'Скачанные треки будут доступны без интернета. Нажмите на кнопку загрузки у любого трека.', action: 'home', actionLabel: 'Найти музыку' }));
  }

  function downloadRow(file) {
    return '<div class="track-row" data-local-path="' + mw.escapeAttr(file.path) + '">' +
      '<button type="button" class="row-play" data-action="play-local" data-local-path="' + mw.escapeAttr(file.path) + '" aria-label="Играть">' + mw.icon('play') + '</button>' +
      '<div style="display:flex;align-items:center;gap:10px;min-width:0">' +
      '<div class="row-cover" style="background:rgba(var(--accent-rgb),.28)"></div>' +
      '<div class="row-copy"><div class="row-title">' + mw.escapeHtml(file.name.replace(/\.[^.]+$/, '')) + '</div><div class="row-artist">Локальный файл · ' + mw.escapeHtml(mw.formatBytes(file.size)) + '</div></div></div>' +
      '<div class="row-album">' + new Date(file.mtimeMs || file.mtime || 0).toLocaleDateString('ru-RU') + '</div>' +
      '<div class="row-time"></div>' +
      '<div class="row-actions"><button type="button" class="icon-button" data-action="show-item" data-local-path="' + mw.escapeAttr(file.path) + '" aria-label="Показать в папке">' + mw.icon('folder') + '</button></div></div>';
  }

  return { renderSearch, trackTotalDuration, filteredLikes, trackTableHeading, updateLikedResults, renderLikes, renderDownloads };
};
