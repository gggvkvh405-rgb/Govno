'use strict';

window.byazenModules.createAudioTransport = function createAudioTransport(mw) {
  function nextTrackIndex(direction, reason) {
    const length = mw.state.queue.length;
    if (!length) return -1;
    const repeat = mw.state.settings.repeat || 'off';
    if (reason === 'ended' && repeat === 'one') return mw.state.queueIndex;
    if (reason === 'ended' && repeat === 'off' && mw.state.queueIndex >= length - 1) return -1;
    const step = direction >= 0 ? 1 : -1;
    let idx = (mw.state.queueIndex + step + length) % length;
    // Защита от дубликата подряд: если в очереди случайно два одинаковых трека подряд,
    // перескакиваем дальше, чтобы одна и та же песня не играла дважды.
    if (reason === 'ended' && repeat !== 'one' && length > 1 && mw.state.current) {
      let guard = 0;
      while (guard < length - 1 && mw.state.queue[idx] && String(mw.state.queue[idx].id) === String(mw.state.current.id)) {
        const nextIdx = (idx + step + length) % length;
        if (repeat === 'off' && nextIdx <= idx) return -1;
        idx = nextIdx;
        guard += 1;
      }
    }
    {
      for (let i=0;i<length && (mw.isDisliked(mw.state.queue[idx]) || (mw.state.settings.hideAiMusic && mw.state.hooks.isAi(mw.state.queue[idx])));i++) {
        const next = (idx + step + length) % length;
        if (next===mw.state.queueIndex || (reason==='ended' && repeat==='off' && next<=idx)) return -1;
        idx=next;
      }
    }
    return idx;
  }

  async function playNext(direction, reason) {
    // At the end of a radio queue, wait for the pending page instead of
    // wrapping to the first song when the user skips several tracks quickly.
    if (mw.state.waveQueue && direction>0 && mw.state.queue.length && mw.state.queueIndex===mw.state.queue.length-1 &&
        mw.state.settings.repeat!=='all' && !(reason==='ended' && mw.state.settings.repeat==='one')) {
      const index=mw.state.queueIndex, revision=mw.state.waveRevision, current=mw.state.current;
      if (!mw.extendingWave) mw.state.waveAutoLoadNextAt=0;
      await mw.autoAppendWaveMoreIfNeeded();
      if (!mw.state.waveQueue || revision!==mw.state.waveRevision || current!==mw.state.current || index!==mw.state.queueIndex) return;
      if (index===mw.state.queue.length-1) {
        if (reason==='ended') { mw.setPlayingUi(false); mw.notifyTrack(false); }
        mw.toast('В этой волне пока нет новых треков.');
        return;
      }
    }
    if (reason === 'ended' && (mw.state.pendingPlay || mw.state.crossfading)) return;
    const index = nextTrackIndex(direction, reason);
    if (index < 0) {
      if (reason === 'ended') {
        mw.setPlayingUi(false);
        mw.notifyTrack(false);
      }
      return;
    }
    if (reason === 'ended' && mw.state.settings.repeat === 'one') {
      mw.audio.currentTime = 0;
      mw.audio.play().catch(() => {});
      return;
    }
    mw.state.queueIndex = index;
    mw.syncCurrentRow(false);
    const track = mw.state.queue[index];
    if (mw.state.hooks.beforeNext) mw.state.hooks.beforeNext(track, reason);
    mw.playTrack(track, mw.state.queue, { keepOrder: true, force: true, silent: reason === 'crossfade' });
  }

  function togglePlayPause() {
    if (mw.state.hooks.resumeAudioContext) mw.state.hooks.resumeAudioContext();
    if (!mw.state.current) {
      if (mw.state.myWave && mw.state.myWave.length) mw.playTrack(mw.state.myWave[0], mw.state.myWave);
      return;
    }
    if (mw.audio.ended) mw.audio.currentTime = 0;
    if (mw.audio.paused) {
      mw.audio.play().catch((error) => mw.toast((error && error.message) || 'Не удалось воспроизвести трек', true));
      mw.notifyTrack(true);
    } else {
      mw.audio.pause();
      mw.notifyTrack(false);
    }
    mw.updateMobilePlayer();
  }

  function toggleShuffleMode() {
    const enabled = !mw.state.settings.shuffle;
    if (enabled && mw.state.queue.length > 1) {
      const current = mw.state.current;
      const rest = mw.state.queue.filter((track) => String(track.id) !== String(current && current.id));
      for (let i = rest.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = rest[i]; rest[i] = rest[j]; rest[j] = temp;
      }
      mw.state.queue = current ? [current].concat(rest) : rest;
      mw.state.queueIndex = 0;
    } else if (!enabled) {
      const current = mw.state.current;
      const original = mw.state.queueSource.length ? mw.state.queueSource.slice() : mw.state.queue.slice();
      const index = original.findIndex((track) => String(track.id) === String(current && current.id));
      mw.state.queue = original;
      mw.state.queueIndex = index >= 0 ? index : 0;
    }
    mw.state.settings.shuffle = enabled;
    mw.updatePlaybackButtons();
    mw.updateMobilePlayer();
    mw.scheduleSettingsSave();
    mw.preloadNextTrack().catch(() => {});
  }

  function cycleRepeatMode() {
    const modes = ['off', 'all', 'one'];
    const index = modes.indexOf(mw.state.settings.repeat || 'off');
    mw.state.settings.repeat = modes[(index + 1) % modes.length];
    mw.updatePlaybackButtons();
    mw.updateMobilePlayer();
    mw.scheduleSettingsSave();
  }

  return { nextTrackIndex, playNext, togglePlayPause, toggleShuffleMode, cycleRepeatMode };
};
