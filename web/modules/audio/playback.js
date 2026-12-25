'use strict';

window.byazenModules.createAudioPlayback = function createAudioPlayback(mw) {
  async function playTrack(track, list, options) {
    if (!track) return;
    if (/^s[pc]_/.test(track.id)) return mw.toast('Источник трека недоступен');
    const opts = options || {};
    const swap=mw.audio.paused && mw.replacementUrl(track);
    if (mw.state.current && String(mw.state.current.id) === String(track.id) && mw.audio.src && !mw.audio.error && !opts.force && (!swap || swap===mw.audio.src)) {
      // Даже если трек уже играет, нажатие на строку должно пересобрать
      // очередь из выбранного списка — иначе панель показывает старую очередь.
      if (Array.isArray(list) && list.length && list !== mw.state.queue) {
        mw.setQueue(track, list, opts.keepOrder);
      }
      if (mw.audio.ended) mw.audio.currentTime = 0;
      if (mw.audio.paused) {
        await mw.audio.play().catch((error) => mw.toast(error.message, true));
        mw.notifyTrack(true);
      } else if (!opts.keepPlaying) {
        mw.audio.pause();
        mw.notifyTrack(false);
      }
      return;
    }

    mw.newStatsPlay();
    const request = ++mw.playRequest;
    mw.state.pendingPlay = true;
    try {
      mw.cancelCrossfade();
      mw.setQueue(track, list, list === mw.state.queue || opts.keepOrder);
      mw.state.current = track;
      mw.updatePlayer(track);
      mw.syncCurrentRow(false);
      mw.setPlayingUi(false);
      mw.applyAudioSettings();
      if (!opts.silent) mw.toast('Загружаю «' + track.title + '»…');
      const source = await mw.resolveAudioSource(track);
      if (request !== mw.playRequest) return;
      mw.audio.src = source;
      try {
        await mw.audio.play();
      } catch (error) {
        if (request!==mw.playRequest || error.name==='AbortError' || source!==mw.replacementUrl(track)) throw error;
        const original = await mw.resolveAudioSource(track,true);
        if (request!==mw.playRequest) return;
        mw.audio.src = original;
        await mw.audio.play();
        mw.toast('Замена недоступна, включена исходная версия');
      }
      if (request!==mw.playRequest) return;
      mw.syncCurrentRow(true);
      mw.notifyTrack(true);
      mw.savePlayback();
      mw.preloadNextTrack();
    } catch (error) {
      const aborted = error && (error.name === 'AbortError' || /interrupted by/i.test(error.message || ''));
      if (request === mw.playRequest && !aborted) mw.toast(error.message || 'Не удалось включить трек', true);
    } finally {
      if (request === mw.playRequest) mw.state.pendingPlay = false;
    }
  }

  return { playTrack };
};
