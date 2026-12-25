'use strict';

window.byazenModules.createAudioInterface = function createAudioInterface(mw) {
  function playUiSound(isToggle) {
    if (!mw.state.settings.uiSounds) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!mw.uiAudioCtx) mw.uiAudioCtx = new Ctx();
      if (mw.uiAudioCtx.state === 'suspended') mw.uiAudioCtx.resume().catch(() => {});
      const now = mw.uiAudioCtx.currentTime;
      const osc = mw.uiAudioCtx.createOscillator();
      const gain = mw.uiAudioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isToggle ? 255 : 210, now);
      osc.frequency.exponentialRampToValueAtTime(isToggle ? 132 : 100, now + 0.055);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.048, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      osc.connect(gain);
      gain.connect(mw.uiAudioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.065);
    } catch (_) {}
  }

  return { playUiSound };
};
