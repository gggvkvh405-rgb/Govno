'use strict';

window.byazenModules.createAudioVolume = function createAudioVolume(mw) {
  function currentVolume() {
    return Math.min(1, Math.max(0, Number(mw.state.settings.volume == null ? mw.$('#volume').value : mw.state.settings.volume) / 100));
  }

  function updateVolumeLabel(value) {
    const level = Math.round(Math.min(100, Math.max(0, Number(value) || 0)));
    // Значок динамика отражает уровень: выключено / тихо / средне / громко.
    const signature = level <= 0 ? 'mute' : 'wave' + (level < 35 ? 1 : level < 70 ? 2 : 3);
    mw.$$('.volume-wrap svg, .fs-volume svg, #mobile-volume-icon').forEach((svg) => {
      if (!svg || svg.getAttribute('data-icon') === signature) return;
      svg.outerHTML = mw.volumeIcon(level);
    });
    mw.state.hooks.volumeState(level);
    const percent = level + '%';
    ['#volume-value', '#mobile-volume-value', '#fs-volume-value'].forEach((selector) => {
      const label = mw.$(selector);
      if (label) label.textContent = percent;
    });
    ['#volume', '#mobile-volume', '#fs-volume'].forEach((selector) => {
      const slider = mw.$(selector);
      if (slider && slider.value !== String(level)) {
        slider.value = String(level);
        mw.updateRangeFill(slider);
      }
    });
  }

  function applyFallbackDeckVolumes() {
    if (mw.state.hooks.setDeckLevel) return;
    const master = currentVolume();
    mw.audioEls.forEach((el, index) => {
      el.volume = Math.min(1, Math.max(0, master * mw.deck.levels[index]));
    });
  }

  function setDeckLevel(index, value) {
    mw.deck.levels[index] = Math.min(1, Math.max(0, Number(value) || 0));
    if (mw.state.hooks.setDeckLevel) mw.state.hooks.setDeckLevel(index, mw.deck.levels[index]);
    else applyFallbackDeckVolumes();
  }

  function setOutputVolume(value) {
    const volume = Math.min(1, Math.max(0, Number(value) || 0));
    if (mw.state.hooks.setGraphVolume) {
      mw.audioEls.forEach((el) => { el.volume = 1; });
      mw.state.hooks.setGraphVolume(volume);
    } else {
      applyFallbackDeckVolumes();
    }
  }

  function setNextOutputVolume() {}

  return { currentVolume, updateVolumeLabel, applyFallbackDeckVolumes, setDeckLevel, setOutputVolume, setNextOutputVolume };
};
