'use strict';

window.byazenModules.createUiHome = function createUiHome(mw) {
  function renderHome() {
    mw.state.hooks.desktopHome();
  }

  function homeQueueWindow() {
    const queue = Array.isArray(mw.state.queue) ? mw.state.queue : [];
    if (!queue.length) return { rows: [], next: 0 };
    const currentId = mw.state.current && String(mw.state.current.id);
    let index = queue.findIndex((track) => String(track.id) === currentId);
    if (index < 0) index = 0;
    const from = Math.max(0, index - 1);
    const to = Math.min(queue.length, index + 9);
    const next = Math.max(0, Math.min(8, queue.length - index - 1));
    return { rows: queue.slice(from, to), next };
  }

  function homeListLabel() {
    return 'Очередь';
  }

  function homeListRows() {
    const { rows } = homeQueueWindow();
    return rows.length
      ? rows.map((track, index) => mw.trackRow(track, index, 'queue')).join('')
      : '<p class="home-queue-empty">' + (mw.state.queue.length ? 'Это последний трек в очереди.' : 'Очередь пуста — включите трек или волну.') + '</p>';
  }

  function updateHomeList() {
    const area = mw.$('#home-list-area');
    if (!area) return;
    area.hidden = !mw.state.homeQueueMode;
    const list = mw.$('#home-track-list');
    if (!list) return;
    const label = mw.$('#home-list-label');
    if (label) label.textContent = homeListLabel();
    list.innerHTML = homeListRows();
    const queueButton = mw.$('#mobile-queue');
    if (queueButton) queueButton.classList.toggle('is-active', Boolean(mw.state.homeQueueMode));
    mw.view.classList.toggle('is-scroll-locked', !mw.state.homeQueueMode);
    // Без forcePlaying: иконка play/pause у текущей строки должна
    // соответствовать реальному состоянию воспроизведения.
    mw.syncCurrentRow();
  }

  function renderPlayerBlock(firstTrack) {
    const current = mw.state.current || firstTrack || null;
    if (!current) return '';
    const isPlaying = !mw.audio.paused;
    const favourite = mw.isFavorite(current);
    const disliked = mw.isDisliked(current);
    const shuffleOn = !!mw.state.settings.shuffle;
    const repeatMode = mw.state.settings.repeat || 'off';
    const coverStyleText = mw.coverStyle(current.cover);
    const volume = Math.round(Math.min(100, Math.max(0, Number(mw.state.settings.volume == null ? 82 : mw.state.settings.volume))));
    // При перерисовке главной ползунок должен показывать реальную позицию,
    // а не начинать с нуля (особенно если трек на паузе).
    const position = Number.isFinite(mw.audio.currentTime) ? mw.audio.currentTime : 0;
    const liveDuration = Number.isFinite(mw.audio.duration) && mw.audio.duration > 0 ? mw.audio.duration : (Number(current.duration) || 0) / 1000;
    const progressValue = liveDuration > 0 ? Math.round(Math.min(1, Math.max(0, position / liveDuration)) * 1000) : 0;
    return '<div class="mobile-player-shell" id="home-player">' +
      '<div class="mobile-player fs-stage home-stage">' +
      '<div class="fs-cover" id="mobile-cover" data-cover-track="' + mw.escapeAttr(current.id) + '" style="' + coverStyleText + '"></div>' +
      '<div class="fs-trackinfo">' +
      '<div class="fs-eyebrow">' + mw.escapeHtml(mw.trackSourceLabel() ? 'Играет ' + mw.trackSourceLabel() : 'Сейчас играет') + '</div>' +
      '<div class="fs-title" id="mobile-title">' + mw.escapeHtml(current.title) + mw.state.hooks.csrBadge(current) + '</div>' +
      '<div class="fs-artist" id="mobile-artist">' + (current.artistId ? '<button type="button" class="artist-link" data-action="open-artist" data-id="' + mw.escapeAttr(current.artistId) + '">' + mw.escapeHtml(current.artist) + '</button>' : mw.escapeHtml(current.artist)) + '</div>' +
      '</div>' +
      '<div class="fs-progress-row">' +
      '<span id="mobile-time-current">' + mw.formatTime(position * 1000) + '</span>' +
      '<div class="seek-surface"><i aria-hidden="true"></i><input id="mobile-progress" type="range" min="0" max="1000" value="' + progressValue + '" aria-label="Позиция трека"></div>' +
      '<span id="mobile-time-total">' + mw.formatTime(liveDuration * 1000) + '</span>' +
      '</div>' +
      '<div class="fs-volume">' +
      mw.volumeIcon(volume) +
      '<input id="mobile-volume" type="range" min="0" max="100" value="' + volume + '" aria-label="Громкость">' +
      '<span class="volume-value" id="mobile-volume-value">' + volume + '%</span>' +
      '</div>' +
      '<div class="fs-controls">' +
      '<button type="button"' + (shuffleOn ? ' class="is-active"' : '') + ' id="mobile-shuffle" aria-label="Перемешать" title="Перемешать">' + mw.icon('shuffle') + '</button>' +
      '<button type="button" class="home-icon-action' + (disliked ? ' is-active' : '') + '" id="mobile-dislike" aria-label="Не нравится" title="Не нравится">' + mw.icon('dislike') + '</button>' +
      '<button type="button" id="mobile-prev" aria-label="Предыдущий">' + mw.icon('prev') + '</button>' +
      '<button type="button" class="fs-play" id="mobile-play" aria-label="Играть">' + (isPlaying ? mw.icon('pause') : mw.icon('play')) + '</button>' +
      '<button type="button" id="mobile-next" aria-label="Следующий">' + mw.icon('next') + '</button>' +
      '<button type="button" class="home-icon-action' + (favourite ? ' is-active' : '') + '" id="mobile-like" aria-label="В любимое" title="В любимое">' + (favourite ? mw.icon('heartFill') : mw.icon('heart')) + '</button>' +
      '<button type="button"' + (repeatMode !== 'off' ? ' class="is-active"' : '') + ' id="mobile-repeat" aria-label="Повтор" title="Повтор">' + mw.icon(repeatMode === 'one' ? 'repeatOne' : 'repeat') + '</button>' +
      '</div>' +
      '<div class="fs-actions">' +
      '<button type="button" class="fs-text-button' + (mw.state.homeQueueMode ? ' is-active' : '') + '" id="mobile-queue" aria-label="Очередь" title="Очередь">' + mw.icon('queue') + '<span>Очередь</span></button>' +
      '</div>' +
      '</div>' +
      '</div>';
  }

  function greetingForNow() {
    const hour = new Date().getHours();
    if (hour < 6) return 'Тихое время';
    if (hour < 12) return 'Доброе утро';
    if (hour < 18) return 'Хороший день';
    return 'Вечерняя волна';
  }

  function moodCard(emoji, title, subtitle, color, query) {
    return '<button type="button" class="mood-card" data-action="mood" data-query="' + mw.escapeAttr(query) + '" style="--mood-color:' + mw.escapeAttr(color) + '">' +
      '<span class="mood-emoji">' + emoji + '</span>' +
      '<span class="mood-title">' + mw.escapeHtml(title) + '</span>' +
      '<span class="mood-sub">' + mw.escapeHtml(subtitle) + '</span></button>';
  }

  return { renderHome, updateHomeList };
};
