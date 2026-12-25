'use strict';

window.byazenModules.createAudioSettings = function createAudioSettings(mw) {
  function applyAudioSettings() {
    mw.updateVolumeLabel(mw.currentVolume()*100);
    mw.state.hooks.speedState();
    const speed = Number(mw.state.settings.speed);
    const rate = Number.isFinite(speed) && speed > 0 ? Math.min(3, Math.max(0.25, speed)) : 1;
    mw.audioEls.forEach((el) => { el.playbackRate = rate; });
    mw.setOutputVolume(mw.currentVolume());
  }

  function applyEqualizerSettings() {
    const bands = Array.isArray(mw.state.settings.equalizerBands) ? mw.state.settings.equalizerBands : mw.EQ_PRESETS.flat;
    if (mw.state.hooks.setEqualizer) mw.state.hooks.setEqualizer(Boolean(mw.state.settings.equalizerEnabled), bands);
  }

  function equalizerScope() {
    const host = mw.$('#overlay-host');
    if (host && host.querySelector('.sound-modal')) return host;
    return mw.view;
  }

  function syncEqualizerSliders() {
    const scope = equalizerScope();
    const bands = Array.isArray(mw.state.settings.equalizerBands) ? mw.state.settings.equalizerBands : mw.EQ_PRESETS.flat;
    bands.forEach((value, index) => {
      const slider = scope.querySelector('[data-eq-band="' + index + '"]');
      if (slider) {
        slider.value = String(value);
        mw.updateRangeFill(slider);
      }
      const label = scope.querySelector('[data-eq-value="' + index + '"]');
      if (label) label.textContent = (value > 0 ? '+' : '') + value + ' dB';
    });
    if (mw.state.hooks.syncEqPresetUI) mw.state.hooks.syncEqPresetUI();
  }

  return { applyAudioSettings, applyEqualizerSettings, syncEqualizerSliders };
};
