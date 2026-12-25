'use strict';

window.byazenModules.createThemeConfigurator = function createThemeConfigurator(mw) {
  function updateThemeConfigurator() {
    const button = mw.$('[data-extra-action="open-theme-config"]', mw.view);
    const automatic = mw.coverModeValue(mw.state.settings.coverTheme) !== 'off';
    if (button) {
      button.disabled = automatic;
      const hint = mw.$('#theme-config-hint', mw.view);
      if (hint) hint.textContent = automatic ? 'Выключите тему по обложке, чтобы изменить цвета.' : 'Цвет и прозрачность каждого элемента в отдельном окне.';
    }
    if (automatic && mw.$('.theme-config', mw.overlay)) closeThemeConfigurator();
  }

  function openThemeConfigurator(trigger) {
    if (mw.coverModeValue(mw.state.settings.coverTheme) !== 'off') return;
    mw.closeSelectMenu();
    mw.themeConfigReturnFocus = trigger;
    const rows = mw.THEME_COLOR_GROUPS.map(([group, entries], index) =>
      '<details class="theme-config-group"' + (index === 0 ? ' open' : '') + '><summary>' + group + '</summary>' +
      entries.map(([key, label]) => {
        const parsed = mw.rgbaToHexAlpha(key==='accent' ? getComputedStyle(document.documentElement).getPropertyValue('--accent') : mw.state.settings.themeColors?.[key] ?? '#ffffff');
        const alpha = key !== 'accent';
        return '<div class="theme-config-row"><label for="palette-' + key + '">' + label + '</label>' +
          '<div class="theme-config-controls"><input id="palette-' + key + '" type="color" class="color-picker" data-color-key="' + key + '"' +
          ' value="' + parsed.hex + '">' +
          (alpha ? '<input type="range" class="color-alpha" min="0" max="100" value="' + parsed.alpha +
            '" data-color-alpha="' + key + '" aria-label="Непрозрачность: ' + label + '">' : '') +
          '<span class="color-hex" data-color-hex="' + key + '">' + parsed.hex.toUpperCase() + (alpha ? ' · ' + parsed.alpha + '%' : '') + '</span></div></div>';
      }).join('') + '</details>').join('');
    mw.overlay.innerHTML = '<div class="modal-backdrop" data-extra-action="close-theme-config">' +
      '<section class="modal theme-config" role="dialog" aria-modal="true" aria-labelledby="theme-config-title">' +
      '<header class="modal-head"><div><h2 id="theme-config-title">Конфигуратор темы</h2><p class="sound-head-sub">Цвета применяются и сохраняются сразу.</p></div>' +
      '<button type="button" class="mini-button" data-extra-action="close-theme-config" aria-label="Закрыть">' + mw.icon('close') + '</button></header>' +
      '<div class="theme-config-layout"><div class="theme-config-preview" aria-label="Предпросмотр темы">' +
      '<div class="theme-preview-sidebar"><span>Главное</span><span>Коллекция</span></div>' +
      '<div class="theme-preview-content"><strong>Любимое</strong><small>Название трека</small></div>' +
      '<div class="theme-preview-player"><span>' + mw.icon('play') + '</span>Сейчас играет</div>' +
      '</div><div class="theme-config-options">' + rows + '</div></div></section></div>';
    const modal = mw.$('.theme-config', mw.overlay);
    modal.querySelector('button').focus();
    mw.app.paintRanges(modal);
    modal.addEventListener('toggle', () => mw.app.paintRanges(modal), true);
  }

  function closeThemeConfigurator() {
    mw.fadeOutOverlay();
    mw.themeConfigReturnFocus?.focus();
    mw.themeConfigReturnFocus = null;
  }

  return { updateThemeConfigurator, openThemeConfigurator, closeThemeConfigurator };
};
