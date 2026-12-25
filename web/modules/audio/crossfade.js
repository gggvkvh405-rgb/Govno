'use strict';

window.byazenModules.createAudioCrossfade = function createAudioCrossfade(mw) {
  function startCrossfade() {
    if (mw.state.crossfading || mw.state.pendingPlay || !mw.audio.duration || mw.audio.paused) return;
    if (mw.state.settings.repeat === 'one') return;
    const rate = mw.audio.playbackRate || 1;
    const remaining = Math.max(0, mw.audio.duration - mw.audio.currentTime);
    const realRemaining = remaining / rate;
    const configured = Math.min(12, Math.max(0, Number(mw.state.settings.crossfade) || 0));
    const maxAllowed = (mw.audio.duration / rate) * 0.45;
    const duration = Math.min(configured, maxAllowed, realRemaining);
    if (duration <= 0.4) return;
    const index = mw.nextTrackIndex(1, 'ended');
    if (index < 0) return;
    const incoming = mw.state.queue[index];
    if (!incoming || /^s[pc]_/.test(incoming.id)) return;
    // Кроссфейд «сам в себя» звучит как наложение двух копий — просто ждём ended.
    if (mw.state.current && String(incoming.id) === String(mw.state.current.id)) return;

    const request = mw.playRequest;
    const outIndex = mw.deck.active;
    const inIndex = 1 - mw.deck.active;
    const standbyEl = mw.audioEls[inIndex];
    const outgoingEl = mw.audioEls[outIndex];
    mw.state.crossfading = true;
    mw.state.crossfadeOut = outIndex;

    const abortBeforeSwitch = () => {
      if (!mw.state.crossfading) return;
      mw.state.crossfading = false;
      mw.state.crossfadeOut = null;
      mw.resetStandbyDeck();
      mw.setDeckLevel(outIndex, 1);
      mw.setDeckLevel(inIndex, 0);
    };

    const beginFade = () => {
      if (!mw.state.crossfading || request !== mw.playRequest) { abortBeforeSwitch(); return; }
      const outRate = outgoingEl.playbackRate || 1;
      const remNow = Number.isFinite(outgoingEl.duration) ? Math.max(0.35, (outgoingEl.duration - outgoingEl.currentTime) / outRate) : duration;
      const fadeSec = (outgoingEl.ended || outgoingEl.paused) ? 0.35 : Math.min(duration, Math.max(0.45, remNow));

      // Переключаем активную деку сразу: входящий трек играет в своей деке без
      // перекладывания src и без перемотки — никакого стыка и повтора.
      mw.newStatsPlay();
      mw.deck.active = inIndex;
      mw.state.queueIndex = index;
      mw.state.current = incoming;
      mw.beginStats();
      mw.updatePlayer(incoming);
      mw.syncCurrentRow(true);
      mw.updateMobilePlayer();
      mw.notifyTrack(true);
      mw.savePlayback();

      mw.fadeDecks(outIndex, inIndex, fadeSec);
      mw.state.crossfadeTimer = setTimeout(() => {
        if (request !== mw.playRequest) return;
        mw.finishCrossfade();
      }, Math.round(fadeSec * 1000) + 120);
    };

    const startStandby = (source) => {
      if (!mw.state.crossfading || request !== mw.playRequest) { abortBeforeSwitch(); return; }
      if (standbyEl.src !== source) {
        standbyEl.src = source;
        standbyEl.preload = 'auto';
        standbyEl.load();
      }
      standbyEl.currentTime = 0;
      standbyEl.playbackRate = outgoingEl.playbackRate || 1;
      mw.setDeckLevel(inIndex, 0);
      mw.state.audioNextReadyId = String(incoming.id);
      standbyEl.play().then(beginFade).catch(abortBeforeSwitch);
    };

    const replacement = mw.replacementUrl(incoming);
    if (mw.state.audioNextReadyId === String(incoming.id) && standbyEl.src && !standbyEl.error &&
        (!replacement || replacement === standbyEl.src)) {
      startStandby(standbyEl.src);
      return;
    }

    mw.resolveAudioSource(incoming).then(startStandby).catch(abortBeforeSwitch);
  }

  return { startCrossfade };
};
