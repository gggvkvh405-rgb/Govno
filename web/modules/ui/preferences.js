'use strict';

window.byazenModules.createUiPreferences = function createUiPreferences(mw) {
  function renderSettings() {
    const s = mw.state.settings;
    const user = mw.state.user;
    const wallpaperStyle = mw.state.wallpaperDataUrl
      ? 'background-image:url(&quot;' + mw.escapeAttr(mw.state.wallpaperDataUrl) + '&quot;)'
      : 'background-color:rgba(var(--accent-rgb),.18)';
    const panel = (category, title, body, wide) =>
      '<section class="panel' + (wide ? ' panel-wide' : '') + '" data-category="' + category + '">' +
      '<h2 class="panel-title">' + title + '</h2>' + body + '</section>';
    const textSlider = (name, key, min, max, value, suffix, hint = '') =>
      '<div class="setting-row"><div class="setting-copy"><div class="setting-name">' + name + '</div>' +
      (hint ? '<div class="setting-hint">' + mw.escapeHtml(hint) + '</div>' : '') + '</div>' +
      '<div class="setting-control"><input class="slider" type="range" step="' + (key==='textLetterSpacing' ? .01 : key==='textWeight' ? 100 : 1) + '" min="' + min + '" max="' + max + '" value="' + mw.escapeAttr(value) + '" data-setting="' + key + '">' +
      '<span class="setting-value" data-value-for="' + key + '">' + mw.escapeHtml(key==='textWeight'?mw.weightNames[value]:value) + suffix + '</span></div></div>';
    const selectRow = (name, key, options, hint) =>
      '<div class="setting-row"><div class="setting-copy"><div class="setting-name">' + name + '</div>' +
      (hint ? '<div class="setting-hint">' + hint + '</div>' : '') + '</div>' +
      '<select class="select" data-setting="' + key + '">' + options + '</select></div>';
    const toggleRow = (name, key, hint) =>
      '<div class="setting-row"><div class="setting-copy"><div class="setting-name">' + name + '</div>' +
      (hint ? '<div class="setting-hint">' + hint + '</div>' : '') + '</div>' +
      '<input type="checkbox" class="switch" data-setting="' + key + '"' + (s[key] !== false ? ' checked' : '') + '></div>';

    mw.view.innerHTML = '<div class="section-head"><div><div class="eyebrow">Настройки</div><h1 class="page-title">Настройки</h1><p class="page-subtitle">Выберите раздел справа или прокрутите список.</p></div></div>' +
      '<div class="settings-layout"><div class="settings-content"><div class="settings-grid">' +

      panel('appearance', 'Обои и стекло', '<p class="panel-text">Своя картинка, GIF или живые видео-обои (.mp4 / .webm) за панелями и плотность стекла.</p>' +
        '<div class="wallpaper-preview" id="wallpaper-preview" style="' + (mw.state.wallpaperIsVideo ? 'background-color:rgba(var(--accent-rgb),.18)' : wallpaperStyle) + '"><span>' + (s.wallpaperPath ? (mw.state.wallpaperIsVideo ? 'Видео: ' : '') + mw.escapeHtml(s.wallpaperPath.split(/[\\/]/).pop()) : 'Стандартный фон') + '</span></div>' +
        '<div class="action-row"><button type="button" class="small-button" data-action="pick-wallpaper">Выбрать</button><button type="button" class="small-button danger" ' + (mw.state.wallpaperDataUrl ? '' : 'hidden ') + 'data-action="clear-wallpaper">Убрать</button></div>' +
        '<div class="wallpaper-options"' + (mw.state.wallpaperDataUrl ? '' : ' inert') + '><div>' +
        textSlider('Прозрачность интерфейса', 'glassOpacity', 0, 100, Math.round((1 - Math.min(1, Math.max(0, s.glassOpacity == null || !Number.isFinite(Number(s.glassOpacity)) ? 0.9 : Number(s.glassOpacity)))) * 100), '%') +
        textSlider('Размытие обоев', 'wallpaperBlur', 0, 48, Number(s.wallpaperBlur) || 0, 'px', 'Для изображения и видео на фоне') +
        textSlider('Размытие интерфейса', 'sidebarBlur', 0, 48, Number(s.sidebarBlur ?? 24), 'px', 'Плеер, боковое меню и панели') +
        textSlider('Насыщенность обоев', 'wallpaperSaturate', mw.WALLPAPER_SATURATION.min, mw.WALLPAPER_SATURATION.max,
          mw.wallpaperSaturation(s.wallpaperSaturate), '%', '100% — исходные цвета обоев') + '</div></div>') +

      panel('text', 'Текст приложения', '<p class="panel-text">Шрифт, размер и насыщенность текста.</p>' +
        '<div class="setting-row"><div class="setting-copy"><div class="setting-name">Шрифт</div></div>' +
        '<input class="text-input text-font-input" data-setting="textFontFamily" value="' + mw.escapeAttr(s.textFontFamily || '') + '" placeholder="По умолчанию"></div>' +
        '<div class="setting-row"><div class="setting-copy"><div class="setting-name">Свой файл шрифта</div>' +
        '<div class="setting-hint">' + (s.fontFileName ? mw.escapeHtml(s.fontFileName) : 'TTF, OTF, WOFF, WOFF2 — применяется ко всему интерфейсу') + '</div></div>' +
        '<div class="action-row" style="margin-top:0"><button type="button" class="small-button" data-action="pick-font">Выбрать файл</button>' +
        '<button type="button" class="small-button danger" data-action="clear-font">Сбросить</button></div></div>' +
        textSlider('Размер', 'textFontSize', 80, 135, Math.min(135, Math.max(80, Number(s.textFontSize) || 100)), '%') +
        textSlider('Насыщенность шрифта', 'textWeight', 300, 900, Number(s.textWeight) || 600, '') +
        '<div class="action-row"><button type="button" class="small-button" data-extra-action="text-reset">Сбросить текст</button></div>') +

      panel('library', 'Загрузки и локальная музыка', '<p class="panel-text">Куда сохранять треки и откуда автоматически подставлять полные локальные версии (MP3, FLAC, M4A, WAV, OGG), если у аккаунта нет подписки.</p>' +
        '<div class="setting-row" style="align-items:flex-start"><div class="setting-copy"><div class="setting-name">Папка загрузок</div><div class="setting-hint" style="word-break:break-all">' + mw.escapeHtml(s.downloadFolder || mw.state.downloadsFolder || 'ByAzen в Загрузках') + '</div></div><div class="action-row" style="margin-top:0"><button type="button" class="small-button" data-action="pick-folder">Изменить</button><button type="button" class="small-button" data-action="open-folder">Открыть</button></div></div>' +
        '<div class="setting-row" style="align-items:flex-start"><div class="setting-copy"><div class="setting-name">Локальные папки с музыкой</div><div class="setting-hint">' +
        (Array.isArray(s.localMusicFolders) && s.localMusicFolders.length
          ? s.localMusicFolders.map((dir, i) => '<div style="display:flex;align-items:center;gap:8px;margin-top:4px"><span style="word-break:break-all">' + mw.escapeHtml(dir) + '</span><button type="button" class="mini-button" data-action="remove-music-folder" data-index="' + i + '" aria-label="Убрать">' + mw.icon('close') + '</button></div>').join('')
          : 'Папки не добавлены — сканируется папка загрузок') +
        '</div></div><div class="action-row" style="margin-top:0"><button type="button" class="small-button" data-action="add-music-folder">Добавить папку</button></div></div>') +

      panel('system', 'Контакты и сотрудничество', '<p class="panel-text">Предложения, сотрудничество, идеи и любой фидбек — пишите на почту или в GitHub.</p>' +
        '<div class="setting-row"><div class="setting-copy"><div class="setting-name">Почта для сотрудничества</div>' +
        '<div class="setting-hint">Предложения, сотрудничество и всё такое</div></div>' +
        '<button type="button" class="small-button" data-extra-action="open-url" data-url="mailto:weeexzzz123@gmail.com">weeexzzz123@gmail.com</button></div>' +
        '<div class="setting-row"><div class="setting-copy"><div class="setting-name">GitHub</div>' +
        '<div class="setting-hint">Релизы, исходники и страница проекта</div></div>' +
        '<button type="button" class="small-button" data-extra-action="open-url" data-url="https://github.com/gggvkvh405-rgb/Govno">Открыть GitHub</button></div>' +
        '<div class="setting-row"><div class="setting-copy"><div class="setting-name">Релизы</div>' +
        '<div class="setting-hint">Свежие версии и история изменений</div></div>' +
        '<button type="button" class="small-button" data-extra-action="open-url" data-url="https://github.com/gggvkvh405-rgb/Govno/releases">Смотреть релизы</button></div>', true) +

      panel('system', 'Горячие клавиши', '<div class="setting-row"><div class="setting-copy"><div class="setting-name">Сочетания для плеера и навигации</div>' +
        '<div class="setting-hint" id="hotkey-summary">' + mw.state.hooks.hotkeySummary() + '</div></div>' +
        '<button type="button" class="small-button" data-keys-open>Настроить клавиши</button></div>',true) +

      panel('system', 'О приложении', '<p class="panel-text">ByAzen — отдельный десктопный музыкальный плеер для Windows.</p>' +
        '<div class="setting-row"><div class="setting-copy"><div class="setting-name">Версия</div><div class="setting-hint">Текущая сборка</div></div><span class="setting-value">' + mw.escapeHtml(mw.state.version || '1.8.0') + '</span></div>' +
        '<div class="setting-row"><div class="setting-copy"><div class="setting-name">Лицензия</div><div class="setting-hint">Открытый исходный код</div></div><span class="setting-value">MIT</span></div>' +
        '<div class="setting-row"><div class="setting-copy"><div class="setting-name">Обновления</div><div class="setting-hint">Проверить GitHub Release</div></div><div class="action-row" style="margin-top:0"><button type="button" class="small-button" data-extra-action="check-updates">Проверить</button></div></div>' +
        '<div class="setting-row"><div class="setting-copy"><div class="setting-name">Мастер настройки</div><div class="setting-hint">Заново выбрать оформление, плеер и звук</div></div><div class="action-row" style="margin-top:0"><button type="button" class="small-button" data-extra-action="open-onboarding">Открыть</button></div></div>' +
        '<div id="update-status" class="update-status"></div>', true) +
      (mw.state.hooks.settingsExtra ? mw.state.hooks.settingsExtra() : '') + '</div></div>' +
      '<aside class="settings-index">' + mw.SETTINGS_CATEGORIES.map(([key, label]) =>
        '<button type="button" class="settings-index-button' + (mw.state.settings.settingsCategory === key ? ' is-active' : '') +
        '" data-extra-action="settings-jump" data-category="' + key + '">' + label + '</button>').join('') +
      '<button type="button" class="settings-index-button keys-jump" data-keys-open>Горячие клавиши</button></aside></div>';
    mw.state.hooks.winter?.mountTree(mw.view.querySelector('.settings-index'));
    applySettingsCategory();
    mw.paintRanges(mw.view);
    mw.state.settingsSpyCategory = '';
    queueSettingsSpy(true);
  }

  function measureSettingsSpy() {
    const headings = mw.$$('.settings-group-title[data-settings-group]', mw.view);
    const scale = mw.view.getBoundingClientRect().height / mw.view.offsetHeight || 1;
    const viewTop = mw.view.getBoundingClientRect().top;
    mw.state.settingsSpyOffsets = headings.map((heading) => ({
      key: heading.dataset.settingsGroup,
      top: (heading.getBoundingClientRect().top - viewTop)/scale + mw.view.scrollTop,
    }));
  }

  function updateSettingsIndexFromScroll() {
    if (mw.state.view !== 'settings') return;
    const buttons = mw.$$('.settings-index-button[data-category]', mw.view);
    const offsets = mw.state.settingsSpyOffsets;
    if (!buttons.length || !offsets || !offsets.length) return;
    const line = mw.view.scrollTop + 96;
    let active = offsets[0].key;
    offsets.forEach((item) => {
      if (item.top <= line) active = item.key;
    });
    if (mw.state.settingsSpyCategory === active) return;
    mw.state.settingsSpyCategory = active;
    buttons.forEach((button) => button.classList.toggle('is-active', button.dataset.category === active));
  }

  function queueSettingsSpy(remeasure) {
    if (remeasure) mw.state.settingsSpyOffsets = null;
    mw.state.settingsSpyFrame = mw.throttleFrame(mw.state.settingsSpyFrame, () => {
      mw.state.settingsSpyFrame = 0;
      if (!mw.state.settingsSpyOffsets) measureSettingsSpy();
      updateSettingsIndexFromScroll();
    });
  }

  function applySettingsCategory() {
    const grid = mw.$('.settings-grid', mw.view);
    if (!grid) return;
    const labels = mw.SETTINGS_CATEGORIES.concat([['other', 'Прочее']]);
    const panels = mw.$$('.panel[data-category]', grid);
    panels.forEach((panel) => {
      panel.hidden = false;
      if (panel.parentNode === grid) grid.removeChild(panel);
    });
    const appendGroup = (key, label, group) => {
      if (!group.length) return;
      const heading = document.createElement('div');
      heading.className = 'settings-group-title';
      heading.id = 'settings-' + key;
      heading.dataset.settingsGroup = key;
      heading.textContent = label;
      grid.appendChild(heading);
      group.forEach((panel) => grid.appendChild(panel));
    };
    labels.forEach(([key, label]) => appendGroup(key, label, panels.filter((panel) => panel.dataset.category === key)));
    const known = new Set(labels.map(([key]) => key));
    const rest = panels.filter((panel) => !known.has(panel.dataset.category));
    appendGroup('other', 'Прочее', rest);
  }

  function settingSlider(name, key, min, max, value, suffix) {
    const hint = key === 'glassOpacity'
      ? '0% — плотнее, 100% — прозрачнее'
      : suffix === '%' ? 'Насыщенность подложки' : 'Сила размытия фона';
    return '<div class="setting-row"><div class="setting-copy"><div class="setting-name">' + mw.escapeHtml(name) + '</div><div class="setting-hint">' + mw.escapeHtml(hint) + '</div></div>' +
      '<div class="setting-control"><input class="slider" type="range" min="' + min + '" max="' + max + '" value="' + mw.escapeAttr(value) + '" data-setting="' + key + '"><span class="setting-value" data-value-for="' + key + '">' + mw.escapeHtml(value) + suffix + '</span></div></div>';
  }

  return { renderSettings, queueSettingsSpy, settingSlider };
};
