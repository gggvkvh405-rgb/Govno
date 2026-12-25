'use strict';

window.byazenModules.createUiSaveSettings = function createUiSaveSettings(mw) {
  function scheduleSettingsSave() {
    mw.state.saveTimer = mw.debounce(mw.state.saveTimer, () => {
      mw.api.setSettings(mw.state.settings).catch(() => {});
    }, 180);
  }

  function flushSettings() {
    clearTimeout(mw.state.saveTimer);
    mw.state.saveTimer = 0;
    try {
      if (mw.api.setSettingsSync) mw.api.setSettingsSync(mw.state.settings);
      else mw.api.setSettings(mw.state.settings).catch(() => {});
    } catch (_) {}
  }

  return { scheduleSettingsSave, flushSettings };
};
