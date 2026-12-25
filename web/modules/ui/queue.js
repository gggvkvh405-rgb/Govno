'use strict';

window.byazenModules.createUiQueue = function createUiQueue(mw) {
  function renderQueuePage() {
    const queue = Array.isArray(mw.state.queue) ? mw.state.queue : [];
    const current = mw.state.current;
    if (!queue.length) {
      return mw.head('Очередь', 'Очередь', 'Сюда попадают треки, которые заиграют следующими') +
        mw.emptyState({ icon: mw.icon('queue'), title: 'Очередь пуста', text: 'Включите трек — и очередь появится здесь.' });
    }
    const currentIndex = queue.findIndex((track) => current && String(track.id) === String(current.id));
    const currentRow = currentIndex >= 0
      ? '<div class="queue-current"><div class="queue-current-label">Сейчас играет</div>' + mw.trackRow(queue[currentIndex], currentIndex, 'queue') + '</div>' + (currentIndex + 1 < queue.length ? '<div class="queue-next-label">Дальше</div>' : '')
      : '';
    const nextRows = currentIndex >= 0
      ? queue.slice(currentIndex + 1).map((track, index) => mw.trackRow(track, currentIndex + 1 + index, 'queue')).join('')
      : queue.map((track, index) => mw.trackRow(track, index, 'queue')).join('');
    const similarTrack = current || queue[0] || null;
    const similarButton = mw.state.similarTracksLoading
      ? '<button type="button" class="small-button" disabled>Загружаю похожие…</button>'
      : (similarTrack ? '<button type="button" class="small-button" data-extra-action="queue-similar" data-track-id="' + mw.escapeAttr(similarTrack.id) + '">Похожие</button>' : '');
    const actions = similarTrack ? similarButton : '';
    return mw.head('Очередь', 'Очередь', mw.state.hooks.countTracks(queue.length) + (current ? ' · играет: ' + mw.escapeHtml(current.artist || '') + ' — ' + mw.escapeHtml(current.title) : ''), actions) +
      mw.panel('Список воспроизведения',
        '<div class="queue-page">' + currentRow + '<div class="track-list">' + nextRows + '</div></div>' +
        (mw.state.similarTracks && mw.state.similarTracks.length ? '<div class="queue-next-label">Похожие треки</div><div class="track-list">' + mw.state.similarTracks.map((track, index) => mw.trackRow(track, index, 'similar')).join('') + '</div>' : ''), true);
  }

  function renderHistoryPage() {
    const history = Array.isArray(mw.state.history) ? mw.state.history : [];
    if (!history.length) {
      return mw.head('История', 'История прослушивания', 'Треки, которые вы слушали совсем недавно') +
        mw.emptyState({ icon: mw.icon('history'), title: 'Пока пусто', text: 'Включите трек — и он появится в истории.' });
    }
    return mw.head('История', 'История прослушивания', mw.state.hooks.countTracks(history.length) + ' · последние прослушивания') +
      mw.panel('Недавние треки', '<div class="track-list">' + history.map((track, index) => mw.trackRow(track, index, 'history')).join('') + '</div>', true);
  }

  return { renderQueuePage, renderHistoryPage };
};
