'use strict';

window.byazenModules.createUiSound = function createUiSound(mw) {
  function openSoundModal() {
    const host = mw.$('#overlay-host');
    if (!host) return;
    mw.closeSelectMenu();
    const s = mw.state.settings;
    const clampNumber = mw.app.clampNumber || ((value, fallback, min, max) => Math.min(max, Math.max(min, Number(value) || fallback)));
    const EQ_FREQUENCIES = [60, 170, 310, 600, 1000, 3000, 6000, 12000, 14000, 16000];
    const EQ_PRESET_LABELS = {
      flat: 'Плоский', bass: 'Бас', treble: 'Высокие', vocal: 'Вокал',
      pop: 'Поп', rock: 'Рок', electronic: 'Электро', acoustic: 'Акустика',
    };
    const eqBands = Array.isArray(s.equalizerBands) ? s.equalizerBands : mw.EQ_PRESETS.flat.slice();

    const rangeFill = (value, min, max) => {
      const percent = max === min ? 0 : ((Number(value) - min) / (max - min)) * 100;
      return Math.max(0, Math.min(100, percent)) + '%';
    };

    const soundRow = (name, hint, control) =>
      '<div class="setting-row"><div class="setting-copy"><div class="setting-name">' + name + '</div>' +
      (hint ? '<div class="setting-hint">' + hint + '</div>' : '') + '</div>' + control + '</div>';

    const sliderRow = (name, hint, key, min, max, value, label) =>
      soundRow(name, hint,
        '<div class="setting-control"><input class="slider" type="range" min="' + min + '" max="' + max +
        '" value="' + value + '" style="--fill:' + rangeFill(value, min, max) + '" data-setting="' + key +
        '"><span class="setting-value" data-value-for="' + key + '">' + label + '</span></div>');

    const speedValue = clampNumber(Math.round((Number(s.speed) || 1) * 100), 100, 50, 300);
    const crossfadeValue = clampNumber(s.crossfade, 6, 0, 12);
    const trimValue = clampNumber(s.trimSilence, 0, 0, 15);
    const sleepValue = clampNumber(s.sleepMinutes, 0, 0, 180);

    const presetButtons = Object.keys(EQ_PRESET_LABELS).map((key) =>
      '<button type="button" class="eq-preset' + (s.equalizerPreset === key ? ' is-on' : '') +
      '" data-eq-preset="' + key + '">' + EQ_PRESET_LABELS[key] + '</button>').join('');

    const eqBandHtml = EQ_FREQUENCIES.map((frequency, index) => {
      const value = clampNumber(eqBands[index], 0, -12, 12);
      const label = frequency >= 1000 ? (frequency / 1000) + 'k' : String(frequency);
      return '<div class="eq-band">' +
        '<span class="eq-gain" data-eq-value="' + index + '">' + (value > 0 ? '+' : '') + value + '</span>' +
        '<div class="eq-band-track"><input class="slider eq-slider" type="range" min="-12" max="12" step="1" value="' +
        value + '" style="--fill:' + rangeFill(value, -12, 12) + '" data-eq-band="' + index +
        '" aria-label="' + label + ' Гц"></div>' +
        '<span class="eq-freq">' + label + '</span>' +
        '</div>';
    }).join('');

    host.innerHTML = '<div class="modal-backdrop" data-extra-action="close-sound-modal">' +
      '<div class="modal sound-modal" role="dialog" aria-modal="true" aria-label="Звук и эквалайзер">' +
      '<div class="modal-head sound-head"><div><h2>Звук и эквалайзер</h2>' +
      '<p class="sound-head-sub">Качество, скорость и обработка звука</p></div>' +
      '<button type="button" class="mini-button" data-extra-action="close-sound-modal" aria-label="Закрыть">' +
      mw.icon('close') + '</button></div>' +
      '<div class="sound-modal-body">' +
      '<section class="sound-section"><div class="sound-section-title">Воспроизведение</div>' +
      soundRow('Устройство вывода', 'Для музыки в ByAzen',
        '<select class="select" aria-label="Устройство вывода" id="sound-output"><option value="">Системное по умолчанию</option></select>') +
      soundRow('Качество', 'Для загрузки и воспроизведения',
        '<select class="select" data-setting="quality">' +
        '<option value="lossless"' + ((s.quality || 'hq') === 'lossless' ? ' selected' : '') + '>Максимальное</option>' +
        '<option value="hq"' + ((s.quality || 'hq') === 'hq' ? ' selected' : '') + '>Высокое</option>' +
        '<option value="nq"' + (s.quality === 'nq' ? ' selected' : '') + '>Обычное</option></select>') +
      sliderRow('Скорость', 'От 0.5x до 3x', 'speed', 50, 300, speedValue, mw.settingLabel('speed', speedValue)) +
      sliderRow('Кроссфейд', 'Плавный переход между треками', 'crossfade', 0, 12, crossfadeValue, mw.settingLabel('crossfade', crossfadeValue)) +
      sliderRow('Обрезка тишины', '', 'trimSilence', 0, 15, trimValue, mw.settingLabel('trimSilence', trimValue)) +
      sliderRow('Таймер сна', '', 'sleepMinutes', 0, 180, sleepValue, mw.settingLabel('sleepMinutes', sleepValue)) +
      '</section>' +
      '<section class="sound-section"><div class="sound-section-title">Эквалайзер</div>' +
      '<div class="eq-toolbar">' +
      '<button type="button" class="eq-power' + (s.equalizerEnabled ? ' is-on' : '') + '" data-eq-power>' +
      (s.equalizerEnabled ? 'Включён' : 'Выключен') + '</button>' +
      '<div class="eq-presets">' + presetButtons + '</div>' +
      '<button type="button" class="eq-reset" data-eq-reset>Сброс</button>' +
      '</div>' +
      '<div class="eq-bands' + (s.equalizerEnabled ? '' : ' is-off') + '">' + eqBandHtml + '</div>' +
      '<p class="eq-hint">Полосы от 60 Гц до 16 кГц. Значения применяются сразу и сохраняются автоматически.</p>' +
      '</section>' +
      '</div></div></div>';
    mw.enhanceSelects(host);
    const sections=Array.from(host.querySelectorAll('.sound-section'));
    const tabs=document.createElement('div');
    tabs.className='sound-tabs';
    const show=index=>sections.forEach((section,i)=>{
      section.hidden=i!==index;
      tabs.children[i].setAttribute('aria-pressed',String(i===index));
    });
    sections.forEach((section,i)=>{
      const b=document.createElement('button');
      b.type='button'; b.className='small-button';
      b.textContent=section.querySelector('.sound-section-title').textContent;
      b.onclick=()=>show(i);
      tabs.append(b);
    });
    host.querySelector('.sound-modal-body').before(tabs);
    show(0);
    host.querySelector('#sound-output').addEventListener('change',e=>mw.chooseOutput(e.target));
    mw.refreshOutputs();
    host.querySelectorAll('input[type="range"]').forEach(mw.updateRangeFill);
  }

  function fadeOutOverlay() {
    const host = mw.$('#overlay-host');
    if (!host) return;
    const backdrop = host.querySelector('.modal-backdrop');
    if (backdrop && !backdrop.classList.contains('is-closing')) {
      backdrop.classList.add('is-closing');
      setTimeout(() => {
        if (host.contains(backdrop)) host.innerHTML = '';
      }, 180);
      return;
    }
    if (!backdrop) host.innerHTML = '';
  }

  function closeSoundModal() {
    mw.closeSelectMenu();
    fadeOutOverlay();
  }

  function updateSoundModalState() {
    const host = mw.$('#overlay-host');
    const modal = host && host.querySelector('.sound-modal');
    if (!modal) return;
    const settings = mw.state.settings;
    const power = modal.querySelector('[data-eq-power]');
    if (power) {
      power.classList.toggle('is-on', Boolean(settings.equalizerEnabled));
      power.textContent = settings.equalizerEnabled ? 'Включён' : 'Выключен';
    }
    modal.querySelectorAll('[data-eq-preset]').forEach((button) => {
      button.classList.toggle('is-on', button.dataset.eqPreset === settings.equalizerPreset);
    });
    const bands = modal.querySelector('.eq-bands');
    if (bands) bands.classList.toggle('is-off', !settings.equalizerEnabled);
  }

  return { openSoundModal, fadeOutOverlay, closeSoundModal, updateSoundModalState };
};
