'use strict';

window.byazenModules.createThemePresets = function createThemePresets(mw) {
  function allThemePresets() {
    return Object.assign({}, mw.BUILTIN_THEME_PRESETS, mw.state.settings.themePresets || {});
  }

  function applyThemePreset(id) {
    const preset = allThemePresets()[id];
    if (!preset) return false;
    const colors = Object.assign({}, mw.DEFAULT_THEME_COLORS, preset.colors || {});
    mw.state.settings.themeMode = 'custom';
    if(mw.coverThemeMode(mw.state.settings.coverTheme)!=='off'){
      mw.state.settings.coverTheme='off';
      mw.state.hooks.coverPaletteToggle?.();
    }
    mw.state.settings.themePreset = id;
    mw.state.settings.themeColors = colors;
    mw.state.settings.manualThemeKeys = Array.isArray(preset.manualKeys) ? preset.manualKeys.slice() : [];
    mw.state.settings.accent = colors.accent;
    // Changing the palette does not change the selected shape and material style.
    mw.applyAppearance();
    if (mw.coverThemeMode(mw.state.settings.coverTheme) !== 'off' && mw.state.hooks.coverPaletteToggle) {
      mw.state.hooks.coverPaletteToggle();
    }
    mw.scheduleSettingsSave();
    if (mw.state.view === 'settings') {
      const top = mw.view.scrollTop;
      mw.renderSettings();
      mw.view.scrollTop = top;
    }
    return true;
  }

  function saveThemePreset(name) {
    const label = String(name || '').trim();
    if (!label) return false;
    const id = 'user-' + Date.now().toString(36);
    mw.state.settings.themePresets = Object.assign({}, mw.state.settings.themePresets || {}, {
      [id]: { label, colors: Object.assign({}, mw.state.settings.themeColors || {}), manualKeys: [...(mw.state.settings.manualThemeKeys || [])] },
    });
    applyThemePreset(id);
    mw.toast('Тема сохранена: ' + label);
    return true;
  }

  function deleteThemePreset(id) {
    if (!mw.state.settings.themePresets || !mw.state.settings.themePresets[id]) return false;
    delete mw.state.settings.themePresets[id];
    if (mw.state.settings.themePreset === id) {
      mw.state.settings.themePreset = 'mono';
      applyThemePreset('mono');
    } else if (mw.state.view === 'settings') {
      mw.renderSettings();
    }
    mw.scheduleSettingsSave();
    mw.toast('Тема удалена');
    return true;
  }

  function applyUserFont(payload) {
    let style = document.getElementById('byazen-user-font');
    if (!style) {
      style = document.createElement('style');
      style.id = 'byazen-user-font';
      document.head.appendChild(style);
    }
    if (payload && payload.dataUrl && payload.family && payload.format) {
      style.textContent = '@font-face{font-family:"' + payload.family + '";src:url("' + payload.dataUrl +
        '") format("' + payload.format + '");font-display:swap;font-weight:100 900;font-style:normal}';
    } else {
      style.textContent = '';
    }
    mw.applyAppearance();
  }

  return { allThemePresets, applyThemePreset, saveThemePreset, deleteThemePreset, applyUserFont };
};
