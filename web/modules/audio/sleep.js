'use strict';

window.byazenModules.createAudioSleep = function createAudioSleep(mw) {
  function checkSleepTimer() {
    if (!mw.state.sleepUntil || Date.now() < mw.state.sleepUntil) return;
    mw.state.sleepUntil = 0;
    mw.state.settings.sleepMinutes=0;
    const timer=mw.$('[data-setting="sleepMinutes"]');
    if (timer) {timer.value=0;mw.updateRangeFill(timer);}
    const label=mw.$('[data-value-for="sleepMinutes"]');
    if (label) label.textContent='0 мин';
    mw.scheduleSettingsSave();
    mw.audio.pause();
    mw.notifyTrack(false);
    mw.toast('Таймер сна остановил воспроизведение');
    if (mw.state.hooks.sleep) mw.state.hooks.sleep();
  }

  return { checkSleepTimer };
};
