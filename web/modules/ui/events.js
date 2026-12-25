'use strict';

window.byazenModules.createUiEvents = function createUiEvents(mw) {
  function bindEvents() {
    window.addEventListener('beforeunload', mw.stopStats);
    window.addEventListener('beforeunload', mw.flushSettings);
    window.addEventListener('pagehide', mw.flushSettings);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { mw.flushStats(); mw.flushSettings(); } });
    mw.bindMobilePlayerControls();
    const progressIds = ['progress', 'mobile-progress', 'fs-progress'];
    const progressInput = (el) => Boolean(el && el.type === 'range' && progressIds.includes(el.id));
    document.addEventListener('pointerdown', (event) => {
      const el = event.target && event.target.closest ? event.target.closest('input[type="range"]') : null;
      if (progressInput(el)) mw.beginProgressSeek(el);
    });
    document.addEventListener('pointerup', mw.endProgressSeek);
    document.addEventListener('pointercancel', mw.endProgressSeek);
    document.addEventListener('change', (event) => {
      if (progressInput(event.target)) mw.endProgressSeek();
    });
    document.addEventListener('input', (event) => {
      const el = event.target;
      if (!progressInput(el)) return;
      if (!mw.state.seekingProgress || mw.state.seekingInput !== el) mw.beginProgressSeek(el);
      mw.endProgressSeek();
    }, true);
    mw.$$('.nav-item').forEach((item) => item.addEventListener('click', () => mw.switchView(item.dataset.view)));
    const topSettings = mw.$('#top-settings');
    if (topSettings) topSettings.addEventListener('click', () => mw.switchView('settings'));
    mw.$('#profile-card').addEventListener('click', () => {
      if (mw.state.hooks.openAccountModal) mw.state.hooks.openAccountModal();
      else mw.switchView('settings');
    });
    mw.$('#login-button').addEventListener('click', mw.login);
    const guestButton = mw.$('#guest-button');
    if (guestButton) guestButton.addEventListener('click', mw.enterGuest);
    const overlayHost = mw.$('#overlay-host');
    if (overlayHost) overlayHost.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-device-action]');
      if (button) {
        event.stopPropagation();
        const action = button.dataset.deviceAction;
        const info = mw.state.deviceLoginInfo || {};
        if (action === 'cancel') {
          if (mw.state.deviceLoginDismissed) return;
          mw.closeDeviceModal(true);
          if (mw.api.cancelDeviceLogin) mw.api.cancelDeviceLogin().catch(() => {});
          mw.toast('Код отменён');
          return;
        }
        if (action === 'copy-code') {
          const code = info.userCode || (mw.$('#device-code-value') || {}).textContent || '';
          if (!code || code === '…') return;
          try {
            if (mw.api.copyText) await mw.api.copyText(code);
            else await navigator.clipboard.writeText(code);
            mw.setDeviceStatus('Код скопирован — введите его на открывшейся странице Яндекса');
          } catch (_) { mw.toast(code); }
          return;
        }
        if (action === 'open-site') {
          const url = info.verificationUrl || mw.DEVICE_VERIFY_URL;
          mw.setDeviceStatus('Открываем браузер… После подтверждения вход завершится автоматически');
          if (mw.api.openExternal) await mw.api.openExternal(url);
          return;
        }
        return;
      }
      if (event.target.classList && event.target.classList.contains('modal-backdrop') &&
          event.target.dataset.extraAction === 'close-overlay' &&
          mw.state.deviceLoginActive && !mw.state.deviceLoginDismissed) {
        mw.closeDeviceModal(true);
        if (mw.api.cancelDeviceLogin) mw.api.cancelDeviceLogin().catch(() => {});
        mw.toast('Код отменён');
      }
    });
    document.addEventListener('click', event => {
      const button=event.target.closest('.window-controls .win-btn[data-win]');
      if(!button || button.disabled || !button.closest('.titlebar'))return;
      switch(button.dataset.win){
        case 'min':mw.api.minimize();break;
        case 'max':mw.api.toggleMaximize();break;
        case 'close':mw.api.close();break;
      }
    });

    mw.$('#play-button').addEventListener('click', mw.togglePlayPause);
    mw.$('#next-button').addEventListener('click', () => mw.playNext(1));
    mw.$('#prev-button').addEventListener('click', () => mw.playNext(-1));
    var likeBtn = document.querySelector('[data-player-action="like"]');
    if (likeBtn) likeBtn.addEventListener('click', () => { if (mw.state.current) mw.toggleFavorite(mw.state.current); });
    var dislikeBtn = mw.$('#dislike-button');
    if (dislikeBtn) dislikeBtn.addEventListener('click', () => { if (mw.state.current) mw.toggleDislike(mw.state.current); });
    if (mw.$('#shuffle-button')) mw.$('#shuffle-button').addEventListener('click', mw.toggleShuffleMode);
    if (mw.$('#repeat-button')) mw.$('#repeat-button').addEventListener('click', mw.cycleRepeatMode);
    var playerEqBtn = mw.$('#player-eq');
    if (playerEqBtn) playerEqBtn.addEventListener('click', () => { if (mw.state.hooks.openSoundModal) mw.state.hooks.openSoundModal(); });
    if (mw.$('#player-cover')) mw.$('#player-cover').addEventListener('click', () => {
      if (mw.state.hooks.openFullscreen) mw.state.hooks.openFullscreen();
    });

    mw.$('#volume').addEventListener('input', (event) => {
      const volume = Number(event.target.value);
      mw.state.settings.volume = volume;
      mw.setOutputVolume(volume / 100);
      if (!mw.state.crossfading) mw.setNextOutputVolume(mw.currentVolume());
      mw.updateRangeFill(event.target);
      mw.updateVolumeLabel(volume);
      mw.scheduleSettingsSave();
    });
    mw.state.settings.volume = Number(mw.$('#volume').value ?? 82);
    mw.updateRangeFill(mw.$('#volume'));
    mw.updateVolumeLabel(mw.state.settings.volume);

    const fsVolume = mw.$('#fs-volume');
    if (fsVolume) fsVolume.addEventListener('input', (event) => {
      const volume = Number(event.target.value);
      mw.state.settings.volume = volume;
      mw.setOutputVolume(volume / 100);
      if (!mw.state.crossfading) mw.setNextOutputVolume(mw.currentVolume());
      mw.updateRangeFill(event.target);
      mw.updateVolumeLabel(volume);
      mw.scheduleSettingsSave();
    });

    mw.$('#progress').addEventListener('input', (event) => {
      mw.updateRangeFill(event.target);
      if (!Number.isFinite(mw.audio.duration) || mw.audio.duration <= 0) return;
      const seconds = (Number(event.target.value) / 1000) * mw.audio.duration;
      mw.audio.currentTime = seconds;
      const label = mw.$('#time-current');
      if (label) label.textContent = mw.formatTime(seconds * 1000);
    });
    mw.updateRangeFill(mw.$('#progress'));

    mw.audio.addEventListener('playing', mw.beginStats);
    mw.audio.addEventListener('waiting', mw.stopStats);
    mw.audio.addEventListener('pause', mw.stopStats);
    mw.audio.addEventListener('seeking', () => { mw.statsSample = null; });
    mw.audio.addEventListener('seeked', mw.beginStats);
    mw.audio.addEventListener('ratechange', mw.recordStats);
    mw.audio.addEventListener('ended', () => { mw.stopStats(); mw.countedDay = ''; mw.uncountedSeconds = 0; });
    mw.audio.addEventListener('play', () => { mw.state.pendingPlay = false; mw.setPlayingUi(true); mw.syncCurrentRow(true); mw.updateMobilePlayer(); });
    mw.audio.addEventListener('pause', () => {
      if (mw.state.crossfading && !mw.audio.ended) mw.finishCrossfade();
      mw.setPlayingUi(false);
      mw.syncCurrentRow(false);
      mw.updateMobilePlayer();
    });
    function checkCrossfadeTrigger() {
      if (!mw.audio.duration || mw.audio.paused || mw.state.crossfading || mw.state.pendingPlay) return;
      const rate = mw.audio.playbackRate || 1;
      const realRemaining = Math.max(0, mw.audio.duration - mw.audio.currentTime) / rate;
      const trim = Math.min(Number(mw.state.settings.trimSilence) || 0, (mw.audio.duration / rate) * 0.25);
      const fade = Math.min(12, Math.max(0, Number(mw.state.settings.crossfade) || 0), (mw.audio.duration / rate) * 0.45);
      if (fade >= 0.4) {
        if (realRemaining <= fade + trim + 5 && !mw.state.audioNextReadyId) mw.preloadNextTrack().catch(() => {});
        if (realRemaining <= fade + trim + 0.18) mw.startCrossfade();
      } else if (trim > 0 && realRemaining <= trim && mw.state.settings.repeat !== 'one') {
        mw.playNext(1, 'ended');
      }
    }
    let fadeTimer;
    mw.audio.addEventListener('playing', () => {fadeTimer ??= setInterval(checkCrossfadeTrigger,200);});
    const stopFadeTimer=()=>{clearInterval(fadeTimer);fadeTimer=null;};
    mw.audio.addEventListener('pause',stopFadeTimer);
    mw.audio.addEventListener('ended',stopFadeTimer);
    mw.audio.addEventListener('emptied',stopFadeTimer);
    const setTime=(node,value)=>{if(node && node.textContent!==value) node.textContent=value;};

    mw.audio.addEventListener('timeupdate', () => {
      const viewTime = mw.audio.currentTime;
      const viewDuration = mw.audio.duration;
      const current = mw.$('#time-current');
      const total = mw.$('#time-total');
      const progress = mw.$('#progress');
      const progressSeeking = mw.isSeeking(progress);
      const elapsed=mw.formatTime(viewTime*1000);
      const duration=Number.isFinite(viewDuration)?mw.formatTime(viewDuration*1000):null;
      const position=duration && viewDuration>0?String(Math.round(viewTime/viewDuration*1000)):null;
      function paintProgress(label,end,input,seeking){
        if(duration)setTime(end,duration);
        if(seeking)return;
        setTime(label,elapsed);
        if(input && position!==null && input.value!==position){
          input.value=position;
          mw.updateRangeFill(input);
        }
      }
      paintProgress(current,total,progress,progressSeeking);
      const mobile=mw.$('#mobile-progress');
      if(mobile)paintProgress(mw.$('#mobile-time-current'),mw.$('#mobile-time-total'),mobile,mw.isSeeking(mobile));
      checkCrossfadeTrigger();
      if (mw.state.hooks.timeupdate) mw.state.hooks.timeupdate(viewTime * 1000);
      if (Date.now() >= mw.state.waveAutoLoadNextAt) {
        mw.autoAppendWaveMoreIfNeeded();
      }
      mw.recordStats();
      mw.checkSleepTimer();
    });
    mw.audio.addEventListener('seeked', () => {
      if (mw.state.hooks.timeupdate) mw.state.hooks.timeupdate(mw.audio.currentTime * 1000);
    });
    mw.audio.addEventListener('play', () => mw.notifyTrack(true));
    mw.audio.addEventListener('pause', () => mw.notifyTrack(false));
    mw.audio.addEventListener('loadedmetadata', () => {
      const total = mw.$('#time-total');
      if (total) total.textContent = mw.formatTime(mw.audio.duration * 1000);
      mw.applyAudioSettings();
    });
    mw.audio.addEventListener('ended', () => {
      if (mw.state.crossfading || mw.state.pendingPlay) return;
      mw.playNext(1, 'ended');
    });
    mw.audio.addEventListener('error', () => {
      if (mw.state.pendingPlay && mw.audio.src === mw.replacementUrl(mw.state.current)) return;
      mw.state.pendingPlay = false;
      if (mw.audio.src) mw.toast('Не удалось воспроизвести файл', true);
    });

    mw.searchInput.addEventListener('input', () => {
      clearTimeout(mw.state.searchTimer);
      const value = mw.searchInput.value;
      mw.state.searchTimer = setTimeout(() => {
        if (!mw.state.hooks.openMusicLink(value)) mw.performSearch(value);
      }, 380);
    });
    mw.searchInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        clearTimeout(mw.state.searchTimer);
        if (!mw.state.hooks.openMusicLink(mw.searchInput.value)) mw.performSearch(mw.searchInput.value);
      }
      if (event.key === 'Escape') {
        clearTimeout(mw.state.searchTimer);
        mw.searchInput.value = '';
        mw.performSearch('');
        mw.searchInput.blur();
      }
    });

    mw.view.addEventListener('input', event => {
      if (event.target.id !== 'liked-filter' || event.isComposing) return;
      mw.state.likesFilter = event.target.value;
      mw.state.likesVisible = 100;
      mw.updateLikedResults();
    });
    mw.view.addEventListener('click', (event) => {
      const target = event.target.closest('[data-action]');
      if (!target) return;
      event.preventDefault();
      mw.onAction(target.dataset.action, target);
    });
    mw.view.addEventListener('scroll', () => {
      if (mw.state.view === 'settings') mw.queueSettingsSpy(false);
    }, { passive: true });
    window.addEventListener('resize', () => {
      if (mw.state.view === 'settings') mw.queueSettingsSpy(true);
    });

    function parseCensorWords(raw) {
      if (Array.isArray(raw)) return raw.map((item) => String(item).trim()).filter(Boolean);
      return String(raw || '').split(',').map((item) => item.trim()).filter(Boolean);
    }

    function parseCensorReplacements(raw) {
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw;
      const map = {};
      String(raw || '').split(',').forEach((pair) => {
        const idx = pair.indexOf('=');
        if (idx <= 0) return;
        const left = pair.slice(0, idx).trim();
        const right = pair.slice(idx + 1).trim();
        if (left) map[left] = right;
      });
      return map;
    }

    function settingValue(key, value, input) {
      if (key === 'glassOpacity') return 1 - Number(value) / 100;
      if (input && input.type === 'checkbox') return Boolean(input.checked);
      if (key === 'speed') return Number(value) / 100;
      if (key === 'censorWords') return parseCensorWords(value);
      if (key === 'censorReplacements') return parseCensorReplacements(value);
      if (input && input.type === 'range') return Number(value);
      return value;
    }

    function settingLabel(key, value) {
      if (key === 'speed') return Math.round(Number(value)) + '%';
      if (key === 'volume') return value + '%';
      if (['glassOpacity', 'uiScale', 'wallpaperDim', 'textFontSize', 'textLineHeight',
        'wallpaperPositionX', 'wallpaperPositionY', 'wallpaperScale', 'wallpaperScaleX',
        'wallpaperScaleY', 'wallpaperOpacity', 'wallpaperSaturate', 'winterSnowSpeed'].includes(key)) return value + '%';
      if (['glassBlur', 'sidebarBlur', 'wallpaperBlur', 'textShadow', 'textGlow'].includes(key)) return value + 'px';
      if (key === 'textLetterSpacing') return value + 'px';
      if (key === 'textWeight') return mw.weightNames[value];
      if (key === 'textGradientAngle') return value + '°';
      if (key === 'sleepMinutes') return value + ' мин';
      if (['crossfade', 'trimSilence'].includes(key)) return value + ' с';
      return String(value);
    }

    /* Один форматтер под все панели: звук, настройки, модальные окна. */
    mw.state.hooks.settingLabel = settingLabel;

    /* Если один и тот же параметр показан в нескольких местах — обновляем все. */
    function syncSettingControls(key, value, uiValue) {
      const labelValue = uiValue == null ? value : uiValue;
      const escaped = String(key).replace(/["\\]/g, '\\$&');
      document.querySelectorAll('[data-setting="' + escaped + '"]').forEach((control) => {
        if (control.type === 'checkbox') {
          control.checked = Boolean(value);
          return;
        }
        if (control.type === 'range') {
          control.value = String(labelValue);
          mw.updateRangeFill(control);
        } else {
          if (control === document.activeElement && (control.tagName === 'INPUT' || control.tagName === 'TEXTAREA')) return;
          if (key === 'censorWords') {
            control.value = Array.isArray(value) ? value.join(', ') : String(value || '');
          } else if (key === 'censorReplacements') {
            const obj = value && typeof value === 'object' ? value : {};
            control.value = Object.keys(obj).map((k) => k + '=' + obj[k]).join(', ');
          } else {
            control.value = String(value == null ? '' : value);
          }
        }
        if (control.tagName === 'SELECT' && mw.state.hooks.syncThemedSelect) mw.state.hooks.syncThemedSelect(control);
      });
      document.querySelectorAll('[data-value-for="' + escaped + '"]').forEach((output) => {
        output.textContent = settingLabel(key, labelValue);
      });
    }

    /* Double click restores a default without interfering with precise steps. */

    let dragged=null;
    document.addEventListener('pointerdown',e=>{
      dragged=e.target.matches('input[type=range]') ? e.target : null;
    },true);
    for(const name of ['pointerup','pointercancel','blur'])window.addEventListener(name,()=>{dragged=null});
    function snap(input){
      const neutral=mw.neutralValue(input);
      if(!Number.isFinite(neutral) || input!==dragged)return;
      const rect=input.getBoundingClientRect(),width=Math.max(rect.width,rect.height);
      const distance=Math.abs(Number(input.value)-neutral)*Math.max(1,width-12)/(input.max-input.min);
      if(distance<=7){
        input.value=String(neutral);
        markMagnet(input);
      }
    }
    function resetRange(event) {
      const input=event.target.closest('input[type=range]');
      if (!input || !Number.isFinite(mw.neutralValue(input))) return;
      input.value=String(mw.neutralValue(input));
      input.dispatchEvent(new Event('input',{bubbles:true}));
      input.dispatchEvent(new Event('change',{bubbles:true}));
    }
    mw.view.addEventListener('dblclick', resetRange);
    mw.$('#overlay-host').addEventListener('dblclick', resetRange);

    function markMagnet(input) {
      input.classList.add('is-magnet');
      clearTimeout(input._magnetTimer);
      input._magnetTimer = setTimeout(() => input.classList.remove('is-magnet'), 180);
    }

    let appearanceFrame = 0;
    function applyAppearanceSoon() {
      if (appearanceFrame) return;
      appearanceFrame = requestAnimationFrame(() => {
        appearanceFrame = 0;
        mw.applyAppearance();
      });
    }

    function settingsInputHandler(event, container) {
      const target = event.target;
      if(target.type==='range')snap(target);
      const colorKey = target.dataset.colorKey || target.dataset.colorAlpha;
      if (colorKey) {
        if (mw.coverThemeMode(mw.state.settings.coverTheme) !== 'off' || !Object.hasOwn(mw.DEFAULT_THEME_COLORS, colorKey)) return;
        const row = target.closest('.theme-config-row');
        if (!row) return;
        const picker = row.querySelector('[data-color-key]');
        const alphaInput = row.querySelector('[data-color-alpha]');
        if (target===picker && alphaInput?.value==='0') alphaInput.value='100';
        const alpha = Number(alphaInput?.value ?? 100);
        mw.state.settings.themeColors = Object.assign({}, mw.state.settings.themeColors, {
          [colorKey]: mw.hexToRgba(picker.value, alpha / 100),
        });
        const keys = Array.isArray(mw.state.settings.manualThemeKeys) ? mw.state.settings.manualThemeKeys : [];
        mw.state.settings.manualThemeKeys = [...new Set([...keys, colorKey])];
        row.querySelector('[data-color-hex]').textContent = picker.value.toUpperCase() + (alphaInput ? ' · ' + alpha + '%' : '');
        mw.updateRangeFill(alphaInput);
        mw.applyAppearance();
        mw.scheduleSettingsSave();
        return;
      }
      if (target.dataset.eqBand != null) {
        const index = Number(target.dataset.eqBand);
        const bands = Array.isArray(mw.state.settings.equalizerBands) ? mw.state.settings.equalizerBands.slice() : mw.EQ_PRESETS.flat.slice();
        let bandValue = Number(target.value) || 0;
        if (bandValue === 0) {
          bandValue = 0;
          if (String(target.value) !== '0') markMagnet(target);
          target.value = '0';
        }
        bands[index] = bandValue;
        mw.state.settings.equalizerBands = bands;
        mw.state.settings.equalizerPreset = 'custom';
        const label = container.querySelector('[data-eq-value="' + index + '"]');
        if (label) label.textContent = (bands[index] > 0 ? '+' : '') + bands[index] + ' dB';
        mw.updateRangeFill(target);
        if (mw.state.hooks.syncEqPresetUI) mw.state.hooks.syncEqPresetUI();
        mw.applyEqualizerSettings();
        mw.scheduleSettingsSave();
        return;
      }
      const key = target.dataset.setting;
      if (!key) return;
      if (target.type === 'range') {
        const value = Number(target.value);
        if(mw.sizeKeys.has(key)){
          syncSettingControls(key,value,value);
          return;
        }
        mw.state.settings[key] = settingValue(key, value, target);
        const output = container.querySelector('[data-value-for="' + key + '"]');
        if (output) output.textContent = settingLabel(key, value);
        mw.updateRangeFill(target);
      } else if (target.type === 'color' || target.type === 'checkbox') {
        mw.state.settings[key] = settingValue(key, target.value, target);
      } else {
        mw.state.settings[key] = settingValue(key, target.value, target);
      }
      if (key === 'accent') {
        mw.state.settings.themeColors = Object.assign({}, mw.state.settings.themeColors || {}, { accent: target.value });
      }
      if (key === 'textColor') {
        mw.state.settings.themeColors = Object.assign({}, mw.state.settings.themeColors || {}, { text: target.value });
      }
      if (key === 'volume' || key === 'speed') mw.applyAudioSettings();
      if (key === 'sleepMinutes') {
        const mins = Math.max(0, Number(mw.state.settings.sleepMinutes) || 0);
        mw.state.sleepUntil = mins > 0 ? Date.now() + mins * 60000 : 0;
        mw.checkSleepTimer();
      }
      if (key === 'equalizerEnabled') {
        mw.applyEqualizerSettings();
        if (mw.state.hooks.syncEqPresetUI) mw.state.hooks.syncEqPresetUI();
      }
      if (target.type === 'range') applyAppearanceSoon();
      else mw.applyAppearance();
      syncSettingControls(key, mw.state.settings[key], target.value);
      mw.scheduleSettingsSave();
    }

    function settingsChangeHandler(event) {
      const target = event.target;
      const key = target.dataset.setting;
      if (!key) return;
      if(mw.sizeKeys.has(key))mw.pinSetting(target);
      mw.state.settings[key] = settingValue(key, target.value, target);
      syncSettingControls(key, mw.state.settings[key], target.value);
      if (key==='censorBypass' || key==='censorReplacements') mw.resetPrimedAudio();
      if(['censorBypass','censorWords','censorReplacements'].includes(key))mw.state.hooks.syncCsr?.();
      if (key === 'themePreset') {
        if (mw.coverThemeMode(mw.state.settings.coverTheme)!=='off') {
          mw.state.settings.coverTheme='off';
          mw.state.hooks.coverPaletteToggle();
        }
        mw.applyThemePreset(target.value);
      }
      if (key === 'volume' || key === 'speed') mw.applyAudioSettings();
      if (key === 'sleepMinutes') {
        const mins = Math.max(0, Number(mw.state.settings.sleepMinutes) || 0);
        mw.state.sleepUntil = mins > 0 ? Date.now() + mins * 60000 : 0;
        mw.checkSleepTimer();
      }
      if (key === 'equalizerPreset') {
        mw.state.settings.equalizerBands = (mw.EQ_PRESETS[target.value] || mw.EQ_PRESETS.flat).slice();
        mw.syncEqualizerSliders();
        mw.applyEqualizerSettings();
      }
      if (key === 'coverTheme' && mw.state.hooks.coverPaletteToggle) {
        mw.state.hooks.coverPaletteToggle();
        if(mw.state.view==='settings'){
          const top=mw.view.scrollTop;
          mw.renderSettings();
          mw.view.scrollTop=top;
        }
        if (mw.state.hooks.updateThemeConfigurator) mw.state.hooks.updateThemeConfigurator();
        mw.flushSettings();
      }
      if (key !== 'themePreset' && key !== 'equalizerPreset') {
        mw.applyAppearance();
      }
      mw.scheduleSettingsSave();
    }

    mw.view.addEventListener('input', (event) => settingsInputHandler(event, mw.view));
    mw.view.addEventListener('change', settingsChangeHandler);
    const overlayInputHost = mw.$('#overlay-host');
    if (overlayInputHost) {
      overlayInputHost.addEventListener('input', (event) => settingsInputHandler(event, overlayInputHost));
      overlayInputHost.addEventListener('change', settingsChangeHandler);
    }

    mw.api.onAuthChanged((payload) => {
      mw.state.authed = Boolean(payload && payload.authed);
      mw.state.user = payload && payload.user;
      mw.state.guest = Boolean(payload && payload.guest) && !mw.state.authed;
      mw.updateAuthUI();
      if (!mw.state.authed && !mw.state.guest) {
        mw.state.myWave = [];
        mw.state.likes = [];
        mw.state.searchResults = [];
        if (mw.state.booted) mw.renderCurrentView();
      } else if (mw.state.authed) {
        mw.loadLikes();
      }
    });
    if (mw.api.onDeviceCode) mw.api.onDeviceCode((payload) => {
      if (!mw.state.deviceLoginActive || !payload || !payload.userCode) return;
      mw.showDeviceCode(payload);
      if(!mw.state.deviceLoginDismissed){
        Promise.resolve(mw.api.openExternal(mw.DEVICE_VERIFY_URL)).then(r=>{
          if(!r?.ok)mw.setDeviceStatus('Нажмите «Открыть сайт», чтобы продолжить вход.');
        }).catch(()=>mw.setDeviceStatus('Откройте страницу Яндекса вручную.'));
      }
    });
  }

  return { bindEvents };
};
