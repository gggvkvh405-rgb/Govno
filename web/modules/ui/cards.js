'use strict';

window.byazenModules.createUiCards = function createUiCards(mw) {
  function emptyState(opts) {
    return '<div class="empty-state">' +
      '<div class="empty-icon">' + (opts.icon || mw.icon('search')) + '</div>' +
      '<h2 class="empty-title">' + mw.escapeHtml(opts.title) + '</h2>' +
      '<p class="empty-text">' + mw.escapeHtml(opts.text) + '</p>' +
      (opts.action ? '<button type="button" class="primary-button" data-action="' + mw.escapeAttr(opts.action) + '">' + mw.escapeHtml(opts.actionLabel || 'Продолжить') + '</button>' : '') +
      '</div>';
  }

  function artistLink(track) {
    const names = Array.isArray(track && track.artists) ? track.artists : [];
    const ids = Array.isArray(track && track.artistsIds) ? track.artistsIds : [];
    if (names.length > 1) {
      return names.map((name, index) => {
        const artistId = ids[index] || (index === 0 ? track.artistId : '');
        if (!artistId) return '<span class="artist-link is-plain">' + mw.escapeHtml(name) + '</span>';
        return '<button type="button" class="artist-link" data-action="open-artist" data-id="' + mw.escapeAttr(artistId) + '">' + mw.escapeHtml(name) + '</button>';
      }).join('<span class="artist-sep">, </span>');
    }
    const id = track && (track.artistId || (ids && ids[0]));
    const name = track && track.artist;
    if (!id) return '<span class="row-artist">' + mw.escapeHtml(name) + '</span>';
    return '<button type="button" class="artist-link" data-action="open-artist" data-id="' + mw.escapeAttr(id) + '">' + mw.escapeHtml(name) + '</button>';
  }

  function trackCard(track, listName) {
    const favorite = mw.isFavorite(track);
    return '<article class="track-card" data-track-id="' + mw.escapeAttr(track.id) + '">' +
      '<div class="track-cover" style="' + mw.coverStyle(track.cover) + '">' +
      '<button type="button" class="track-card-play" data-action="play" data-track-id="' + mw.escapeAttr(track.id) + '" data-list="' + mw.escapeAttr(listName || 'wave') + '" aria-label="Играть">' + mw.icon('play') + '</button>' +
      '</div>' +
      '<div class="track-card-title">' + mw.escapeHtml(track.title) + mw.state.hooks.csrBadge(track) + '</div>' +
      '<div class="track-card-artist">' + artistLink(track).replace('row-artist', 'track-card-artist-inner') + '</div>' +
      '<div class="row-actions" style="margin-top:4px">' +
      '<button type="button" class="icon-button' + (favorite ? ' is-active' : '') + '" data-action="like" data-track-id="' + mw.escapeAttr(track.id) + '" data-list="' + mw.escapeAttr(listName || 'wave') + '" aria-label="В любимое">' + (favorite ? mw.icon('heartFill') : mw.icon('heart')) + '</button>' +
      '<button type="button" class="icon-button" data-action="download" data-track-id="' + mw.escapeAttr(track.id) + '" data-list="' + mw.escapeAttr(listName || 'wave') + '" aria-label="Скачать">' + mw.icon('download') + '</button>' +
      '</div></article>';
  }

  function trackRow(track, index, listName) {
    const favorite = mw.isFavorite(track);
    const current = Boolean(mw.state.current && String(mw.state.current.id) === String(track.id));
    const playing = current && !mw.audio.paused;
    const waveRow = listName === 'wave' || listName === 'home';
    return '<div class="track-row' +
      (current ? ' is-current' : '') + (playing ? ' is-playing' : '') +
      (waveRow ? ' is-wave-row' : '') +
      '" data-track-id="' + mw.escapeAttr(track.id) + '">' +
      '<button type="button" class="row-play" data-action="play" data-track-id="' + mw.escapeAttr(track.id) + '" data-list="' + mw.escapeAttr(listName) + '" aria-label="Играть">' + (playing ? mw.icon('pause') : mw.icon('play')) + '</button>' +
      '<div style="display:flex;align-items:center;gap:10px;min-width:0">' +
      '<div class="row-cover" style="' + mw.coverStyle(track.cover) + '"></div>' +
      '<div class="row-copy"><div class="row-title' + (current ? ' is-current' : '') + '">' + mw.escapeHtml(track.title) + mw.state.hooks.csrBadge(track) + '</div><div class="row-artist">' + artistLink(track) + '</div></div>' +
      '</div>' +
      '<div class="row-album">' + mw.escapeHtml(track.album || '—') + '</div>' +
      '<div class="row-time">' + mw.formatTime(track.duration) + '</div>' +
      '<div class="row-actions">' +
      (listName === 'likes' ? '<button type="button" class="icon-button" data-action="wave-track" data-track-id="' + mw.escapeAttr(track.id) + '" data-list="likes" aria-label="Моя волна по треку" title="Моя волна">' + mw.icon('together') + '</button>' : '') +
      (waveRow ? '' :
        '<button type="button" class="icon-button' + (favorite ? ' is-active' : '') + '" data-action="like" data-track-id="' + mw.escapeAttr(track.id) + '" data-list="' + mw.escapeAttr(listName || 'wave') + '" aria-label="В любимое">' + (favorite ? mw.icon('heartFill') : mw.icon('heart')) + '</button>' +
        '<button type="button" class="icon-button" data-action="download" data-track-id="' + mw.escapeAttr(track.id) + '" data-list="' + mw.escapeAttr(listName || 'wave') + '" aria-label="Скачать">' + mw.icon('download') + '</button>') +
      (listName === 'queue' ?
        '<button type="button" class="icon-button" data-action="queue-remove" data-track-id="' + mw.escapeAttr(track.id) + '" aria-label="Убрать из очереди" title="Убрать из очереди">' + mw.icon('close') + '</button>' : '') +
      '</div>' +
      '</div>';
  }

  function listForName(name) {
    if (name === 'mix') return mw.state.openMix?.tracks || [];
    if (name === 'similar') return mw.state.similarTracks || [];
    if (name === 'search') return mw.state.searchResults;
    if (name === 'likes') return mw.state.view === 'likes' ? mw.filteredLikes() : mw.state.likes;
    if (name === 'wave' || name === 'home') return mw.state.myWave;
    if (name === 'catalog' || name === 'playlist' || name === 'album' || name === 'artist' || name === 'recommend') return mw.state.catalogTracks || [];
    if (name === 'dislikes') return mw.state.dislikes || [];
    if (name === 'queue') return mw.state.queue;
    if (name === 'history') return mw.state.history || [];
    return mw.state.myWave;
  }

  function trackSourceLabel() {
    const current = mw.state.current;
    if (!current) return '';
    const id = String(current.id);
    if (mw.state.myWave.some((track) => String(track.id) === id)) return 'из вашей волны';
    if (mw.state.likes.some((track) => String(track.id) === id)) return 'из любимого';
    if (mw.state.searchResults.some((track) => String(track.id) === id)) return 'из поиска';
    if (mw.state.downloads.some((file) => id.indexOf(String(file.id || '')) >= 0)) return 'скачанный трек';
    return 'из вашей волны';
  }

  function findTrack(id, listName) {
    const list = listName ? listForName(listName) : [].concat(
      mw.state.myWave, mw.state.likes, mw.state.searchResults, mw.state.queue,
      mw.state.catalogTracks || [], mw.state.dislikes || []
    );
    return list.find((track) => String(track.id) === String(id)) || null;
  }

  return { emptyState, trackCard, trackRow, listForName, trackSourceLabel, findTrack };
};
