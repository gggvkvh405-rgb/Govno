'use strict';

window.byazenModules.createUiSettings = function createUiSettings(mw) {
  function settingsExtra() {
    const s = mw.state.settings;
    const toggle = (name, key, hint) => '<div class="setting-row"><div class="setting-copy"><div class="setting-name">' + name +
      '</div><div class="setting-hint">' + hint + '</div></div><input type="checkbox" class="switch" data-setting="' + key + '"' +
      (s[key] ? ' checked' : '') + '></div>';
    const select = (name, key, options, hint) => '<div class="setting-row"><div class="setting-copy"><div class="setting-name">' + name +
      '</div>' + (hint ? '<div class="setting-hint">' + hint + '</div>' : '') + '</div><select class="select" data-setting="' + key + '">' + options + '</select></div>';
    const slider = (name, key, min, max, value, label) => '<div class="setting-row"><div class="setting-copy"><div class="setting-name">' + name +
      '</div></div><div class="setting-control"><input class="slider" type="range" min="' + min + '" max="' + max +
      '" value="' + value + '" data-setting="' + key + '"><span class="setting-value" data-value-for="' + key + '">' + label + '</span></div></div>';
    const options = (values, labels, current) => values.map((value) =>
      '<option value="' + mw.escapeAttr(value) + '"' + (current === value ? ' selected' : '') + '>' +
      mw.escapeHtml(labels[value] || value) + '</option>').join('');

    const presetList = mw.app.allThemePresets ? mw.app.allThemePresets() : {};
    const presetOrder = ['mono', 'mono-light', 'liquid-glass', 'liquid-glass-light', 'lilac-dusk', 'md3e-dark', 'md3e', 'dark', 'violet', 'mint', 'cream'];
    const presetKeys = Object.keys(presetList).sort((a, b) => {
      const left = presetOrder.indexOf(a);
      const right = presetOrder.indexOf(b);
      if (left !== -1 || right !== -1) return (left === -1 ? presetOrder.length : left) - (right === -1 ? presetOrder.length : right);
      return String(presetList[a].label || a).localeCompare(String(presetList[b].label || b), 'ru');
    });
    const autoColors=mw.coverModeValue(s.coverTheme)!=='off';
    const presetOptions = (autoColors?'<option disabled selected value="">Выключено</option>':'') + presetKeys.map((id) =>
      '<option value="' + mw.escapeAttr(id) + '"' + (!autoColors && s.themePreset === id ? ' selected' : '') + '>' +
      mw.escapeHtml(presetList[id].label || id) + '</option>').join('');

    const uiStyleCurrent = s.uiTheme === 'liquid-glass' ? 'liquid-glass' : 'md3e';
    const uiStyleCards = [
      ['liquid-glass', 'Apple Liquid Glass', 'Полупрозрачное стекло, блики и SF-типографика Apple'],
      ['md3e', 'MD3E (Material 3)', 'Тональные карточки и выразительные формы Material 3'],
    ].map(([id, title, sub]) =>
      '<button type="button" class="ui-style-card' + (uiStyleCurrent === id ? ' is-on' : '') +
      '" data-extra-action="set-ui-theme" data-ui-theme="' + id + '">' +
      '<span class="ui-style-preview ui-style-preview-' + id + '"><i></i><i></i></span>' +
      '<span class="ui-style-name">' + title + '</span>' +
      '<span class="ui-style-sub">' + sub + '</span></button>').join('');

    return mw.panel('Темы и стиль интерфейса',
      '<p class="panel-text">Стиль меняет форму кнопок и панелей. Цвета настраиваются отдельно.</p>' +
      '<div class="ui-style-grid">' + uiStyleCards + '</div>' +
      select('Цветовой пресет', 'themePreset', presetOptions, 'Выбор пресета отключает тему по обложке и заменяет ручную палитру.') +
      select('Тема по обложке', 'coverTheme',
        '<option value="off"' + (mw.coverModeValue(s.coverTheme) === 'off' ? ' selected' : '') + '>Выключено</option>' +
        '<option value="light"' + (mw.coverModeValue(s.coverTheme) === 'light' ? ' selected' : '') + '>Светлая</option>' +
        '<option value="dark"' + (mw.coverModeValue(s.coverTheme) === 'dark' ? ' selected' : '') + '>Тёмная</option>',
        'Светлая берёт светлые яркие цвета обложки, тёмная — тёмные яркие') +
      toggle('Анимация запуска', 'startupAnimation', 'Котик прыгает к логотипу и открывает окно волной') +
      '<div class="setting-row"><div class="setting-copy"><div class="setting-name">Ручная палитра</div>' +
      '<div id="theme-config-hint" class="setting-hint">' + (mw.coverModeValue(s.coverTheme) === 'off'
        ? 'Цвет и прозрачность каждого элемента в отдельном окне.' : 'Выключите тему по обложке, чтобы изменить цвета.') +
      '</div></div>' + mw.smallButton('open-theme-config', 'Открыть конфигуратор', mw.coverModeValue(s.coverTheme) !== 'off' ? ' disabled' : '') +
      '</div>', true, 'appearance') +

      mw.panel('Сезонное оформление',
      '<div class="winter-sample" aria-hidden="true"></div>' +
      select('Зимнее оформление', 'winterMode', options(['auto', 'on', 'off'],
        { auto: 'Авто · декабрь — февраль', on: 'Круглый год', off: 'Выключено' }, s.winterMode || 'auto'),
        'Автоматически с 1 декабря до конца февраля') +
      '<details class="season-group"><summary>Главная и зимние миксы</summary>' +
      toggle('Зимний баннер', 'winterBanner', '') +
      toggle('Шары в ритме музыки', 'winterOrnaments', '') +
      toggle('Свечение шаров', 'winterAurora', '') +
      toggle('Цвета баннера по обложке', 'winterPalette', '') +
      toggle('Обратный отсчёт', 'winterCountdown', '') +
      toggle('Зимние миксы и подарок', 'winterMixes', '') +
      '</details><details class="season-group"><summary>Заставка, ёлка и фейерверк</summary>' +
      toggle('Зимняя заставка и шапка кота', 'winterIntro', '') +
      toggle('Ёлка в настройках', 'winterTree', '') +
      toggle('Фейерверк в новогоднюю полночь', 'winterFireworks', '') +
      '</details><details class="season-group"><summary>Снег и сосульки</summary>' +
      toggle('Снегопад', 'winterSnow', 'Включает снег и его физику во всём приложении') +
      toggle('Сугробы на плеере', 'winterBank', '') +
      toggle('Сосульки на плеере', 'winterIce', '') +
      toggle('Снег на обложке', 'winterCover', '') +
      toggle('Сугробы в полноэкранном режиме', 'winterFloor', '') +
      slider('Скорость снегопада', 'winterSnowSpeed', 25, 175, s.winterSnowSpeed ?? 100, (s.winterSnowSpeed ?? 100) + '%') + '</details>', true, 'appearance') +

      mw.panel('Интерфейс',
      slider('Масштаб интерфейса', 'uiScale', 80, 150, s.uiScale || 100, (s.uiScale || 100) + '%') +
      toggle('Плавные анимации', 'animations', 'Отключите для максимальной отзывчивости') +
      toggle('Звук запуска', 'startupSound', 'Мягкий звук в момент приземления котика') +
      toggle('Звуки интерфейса', 'uiSounds', 'Мягкий тактильный отклик при кликах и переключениях') +
      select('Форма обложки', 'coverShape', mw.app.coverShapeGroups.map(group =>
        '<optgroup label="' + mw.escapeAttr(group.label) + '">' +
        group.shapes.map(([id, label]) => '<option value="' + id + '"' + ((s.coverShape || 'rounded') === id ? ' selected' : '') +
          '>' + label + '</option>').join('') + '</optgroup>').join(''),
        'Применяется к плееру и спискам') +
      select('Вращение обложек', 'coverMotion', options(['playing', 'hover', 'off'],
        { playing: 'При воспроизведении', hover: 'При наведении', off: 'Выключено' }, s.coverMotion || 'playing'),
        'В главном, нижнем и полноэкранном плеере') +
      select('Плотность списков', 'listDensity', options(['comfortable', 'compact'],
        { comfortable: 'Свободно', compact: 'Компактно' }, s.listDensity === 'compact' ? 'compact' : 'comfortable')) +
      toggle('Показывать обложки', 'showCovers', 'Скрыть для минималистичного вида'), true, 'appearance') +

      mw.panel('Элементы плеера',
        '<p class="panel-text">Отмеченные элементы видны в плеере. Окно «Звук и эквалайзер» открывается кнопкой на плеере или кнопкой ниже.</p>' +
        toggle('Визуализатор', 'showWave', 'Движение в такт музыке на фоне плеера') +
        select('Полноэкранный визуализатор', 'fullscreenVisualizer', options(['background','ring','off'], {background:'На фоне',ring:'По форме обложки',off:'Выключен'},s.fullscreenVisualizer), 'Бас снизу, средние частоты по бокам, высокие сверху. Для 3D-плееров используется фон.') +
        select('Вид фонового визуализатора', 'visualizerMode', options(['bars','wave'],
          {bars:'Спектр частот',wave:'Звуковая волна'},s.visualizerMode || 'bars')) +
        '<div class="action-row">' + mw.smallButton('open-sound', 'Звук и эквалайзер') + mw.smallButton('player-layout-edit', 'Настроить раскладку') + '</div>', true, 'player') +

      (mw.panel('Цензура и AI-музыка',
        (mw.state.authed ? toggle('Обход цензуры', 'censorBypass', 'Использовать версии без цензуры и отмечать такие треки меткой csr') : '') +
        toggle('Проверять метки AI', 'checkAiBadges', 'Проверять видимые и играющие треки по ID через Slopless') +
        toggle('Скрывать AI-музыку', 'hideAiMusic', 'Скрывать треки с меткой slopless') +
        toggle('Автодизлайк AI', 'aiAutoDislike', 'Ставить дизлайк и переключать') +
        (mw.state.authed ? '<div class="setting-row"><div class="setting-copy"><div class="setting-name">Слова для замены</div><div class="setting-hint">Через запятую</div></div>' +
        '<input class="text-input" data-setting="censorWords" value="' + mw.escapeAttr(Array.isArray(s.censorWords) ? s.censorWords.join(', ') : String(s.censorWords || '')) + '"></div>' +
        '<div class="setting-row"><div class="setting-copy"><div class="setting-name">Замены</div><div class="setting-hint">Слово = замена или id = https://… для своей аудиозамены</div></div>' +
        '<input class="text-input" data-setting="censorReplacements" value="' + mw.escapeAttr(Object.keys(s.censorReplacements || {}).map((key) => key + '=' + s.censorReplacements[key]).join(', ')) + '"></div>' +
        '<div class="action-row">' + mw.smallButton('apply-censor', 'Применить замены') + '</div>' : ''), false, 'library')) +

      mw.panel('Тексты и Genius',
        select('Источник текста', 'lyricsSource', options(['auto', 'yandex', 'lrclib', 'genius'],
          { auto: 'Авто', yandex: 'Яндекс', lrclib: 'LRCLIB', genius: 'Genius' }, s.lyricsSource || 'auto')) +
        '<div class="setting-row"><div class="setting-copy"><div class="setting-name">Genius token</div><div class="setting-hint">Client access token</div></div>' +
        '<input class="text-input" type="password" data-setting="geniusToken" value="' + mw.escapeAttr(s.geniusToken || '') + '"></div>' +
        '<div class="action-row">' + mw.smallButton('genius-check', 'Проверить токен') + '</div>', false, 'text') +

      mw.panel('Производительность и запуск',
        toggle('Проверять обновления', 'autoCheckUpdates', 'Раз в сутки, при запуске') +
        select('Лимит FPS', 'effectsFps', options(['24','30','45','60','75','90','120','144','165','180','200','240','0'],{'0':'По частоте экрана'},String(s.effectsFps??60)), 'Для снегопада и визуализатора. Не выше частоты экрана') +
        toggle('Сворачивать в трей', 'minimizeToTray', 'Кнопка закрытия скрывает окно'), false, 'system');
  }

  return { settingsExtra };
};
