'use strict';

window.byazenModules.createAudioFades = function createAudioFades(mw) {
  function fadeDecks(outIndex, inIndex, seconds) {
    if (mw.state.hooks.fadeDecks) {
      mw.deck.levels[outIndex] = 0;
      mw.deck.levels[inIndex] = 1;
      mw.state.hooks.fadeDecks(outIndex, inIndex, seconds);
      return;
    }
    cancelAnimationFrame(mw.fallbackFadeFrame);
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min(1, (now - start) / (seconds * 1000));
      mw.deck.levels[outIndex] = Math.cos(progress * 0.5 * Math.PI);
      mw.deck.levels[inIndex] = Math.sin(progress * 0.5 * Math.PI);
      mw.applyFallbackDeckVolumes();
      if (progress < 1) mw.fallbackFadeFrame = requestAnimationFrame(step);
    };
    mw.fallbackFadeFrame = requestAnimationFrame(step);
  }

  function resetStandbyDeck() {
    const el = mw.standbyDeckEl();
    try { el.pause(); } catch (_) {}
    el.removeAttribute('src');
    try { el.load(); } catch (_) {}
    mw.state.audioNextReadyId = null;
  }

  function finishCrossfade() {
    if (mw.state.crossfadeTimer) {
      clearTimeout(mw.state.crossfadeTimer);
      mw.state.crossfadeTimer = null;
    }
    cancelAnimationFrame(mw.fallbackFadeFrame);
    const wasFading = mw.state.crossfading;
    mw.state.crossfading = false;
    mw.state.crossfadeOut = null;
    resetStandbyDeck();
    mw.setDeckLevel(mw.deck.active, 1);
    mw.setDeckLevel(1 - mw.deck.active, 0);
    if (wasFading) mw.preloadNextTrack();
  }

  function cancelCrossfade() {
    if (!mw.state.crossfading && !mw.state.crossfadeTimer) {
      mw.setDeckLevel(mw.deck.active, 1);
      return;
    }
    mw.state.crossfadeRequest = 0;
    finishCrossfade();
  }

  return { fadeDecks, resetStandbyDeck, finishCrossfade, cancelCrossfade };
};
