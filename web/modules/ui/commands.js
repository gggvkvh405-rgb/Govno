'use strict';

window.byazenModules.createUiCommands = function createUiCommands(mw) {
  function handleAction(action, element) {
    if (action === 'open-theme-config') {
      mw.openThemeConfigurator(element);
      return true;
    }
    if (action === 'close-theme-config') {
      mw.closeThemeConfigurator();
      return true;
    }
    if (action === 'set-ui-theme') {
      const styleId = String((element && element.dataset ? element.dataset.uiTheme : '') || 'liquid-glass');
      const normalized = styleId === 'liquid-glass' ? 'liquid-glass' : 'md3e';
      mw.state.settings.uiTheme = normalized;
      mw.applyAppearance();
      mw.scheduleSettingsSave();
      for (const card of mw.view.querySelectorAll('[data-extra-action="set-ui-theme"]')) {
        const selected = card.dataset.uiTheme===normalized;
        card.classList.toggle('is-on',selected);
        card.setAttribute('aria-pressed',String(selected));
      }
      return true;
    }
    if (action === 'open-onboarding') {
      mw.openOnboarding(true);
      return true;
    }
    if(action==='wizard-step'){
      const index=Number(element.dataset.stepIndex);
      if(Number.isInteger(index)&&mw.steps[index]){mw.onboardingStepIndex=index;mw.onboardingRender()}
      return true;
    }
    if (action === 'onboarding-next') {
      if (mw.onboardingStepIndex >= mw.steps.length-1) { mw.finishOnboarding(); return true; }
      mw.onboardingStepIndex += 1;
      mw.onboardingRender();
      return true;
    }
    if (action === 'onboarding-prev') {
      mw.onboardingStepIndex = Math.max(0, mw.onboardingStepIndex - 1);
      mw.onboardingRender();
      return true;
    }
    if (action === 'onboarding-theme') {
      const id = String((element && element.dataset ? element.dataset.onboardingTheme : '') || 'liquid-glass');
      const normalized = id === 'liquid-glass' ? 'liquid-glass' : 'md3e';
      mw.state.settings.uiTheme = normalized;
      mw.applyAppearance();
      mw.scheduleSettingsSave();
      mw.onboardingRender();
      return true;
    }
    if (action === 'onboarding-tone') {
      const tone = String((element && element.dataset ? element.dataset.tone : '') || 'dark');
      const style = mw.state.settings.uiTheme || 'classic';
      let presetId = tone === 'light' ? 'mono-light' : 'mono';
      if (style === 'liquid-glass') presetId = tone === 'light' ? 'liquid-glass-light' : 'liquid-glass';
      else if (style === 'md3e') presetId = tone === 'light' ? 'md3e' : 'md3e-dark';
      if (mw.app.applyThemePreset) mw.app.applyThemePreset(presetId);
      mw.onboardingRender();
      return true;
    }
    if (action === 'onboarding-cover') {
      const mode = String((element && element.dataset ? element.dataset.coverMode : '') || 'off');
      mw.state.settings.coverTheme = ['light', 'dark'].includes(mode) ? mode : 'off';
      mw.applyAppearance();
      if (mw.state.hooks.coverPaletteToggle) mw.state.hooks.coverPaletteToggle();
      if (mw.app.flushSettings) mw.app.flushSettings();
      else mw.scheduleSettingsSave();
      mw.onboardingRender();
      return true;
    }
    if(action === 'setup-choice'){
      const {key,value}=element.dataset;
      const option=mw.wizardOptions[key]?.find(([id])=>String(id)===value);
      if(option){mw.state.settings[key]=option[0];mw.applyAppearance();mw.scheduleSettingsSave();mw.onboardingRender();}
      return true;
    }
    if(action==='refresh-profile'){element.disabled=true; Promise.resolve(mw.state.hooks.refreshProfile()).finally(()=>element.disabled=false);return true;}
    if(action==='select-avatar'){mw.state.hooks.selectAvatar();return true;}
    if(action==='account-dislikes'){mw.fadeOutOverlay();mw.state.libraryTab='dislikes';mw.switchView('library');return true;}
    if (action === 'onboarding-login') {
      mw.finishOnboarding();
      if (mw.app.login) mw.app.login();
      return true;
    }
    if (action === 'onboarding-guest') {
      mw.finishOnboarding();
      if (mw.app.enterGuest) mw.app.enterGuest();
      return true;
    }
    if (action === 'onboarding-skip' || action === 'onboarding-finish' || action === 'onboarding-close') {
      mw.finishOnboarding();
      return true;
    }
    if (action === 'collection-like') {
      const kind = element && element.dataset ? element.dataset.kind : '';
      const id = element && element.dataset ? element.dataset.id : '';
      mw.toggleCollectionLike(kind, id, element);
      return true;
    }
    if(action==='catalog-shuffle'){
      const tracks=mw.state.catalogTracks.filter(t=>t.available!==false && !mw.isDisliked(t));
      for(let i=tracks.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [tracks[i],tracks[j]]=[tracks[j],tracks[i]];
      }
      if(tracks.length)mw.playTrack(tracks[0],tracks,{force:true,keepOrder:true});
      else mw.toast('Нет доступных треков');
      return true;
    }
    if (action === 'catalog-play') {
      const tracks = mw.state.catalogTracks;
      if (tracks.length) mw.playTrack(tracks[0], tracks, { force: true, keepOrder: true });
      return true;
    }
    if (action === 'artist-play-top') {
      const page = mw.state.artistPage || {};
      const list = (Array.isArray(page.topTracks) && page.topTracks.length) ? page.topTracks : (Array.isArray(page.tracks) ? page.tracks : []);
      if (list.length) mw.playTrack(list[0], list, { force: true });
      return true;
    }
    if (action === 'artist-wave') {
      const id = element && element.dataset ? element.dataset.id : '';
      if (id && mw.app.startSeedWave) mw.app.startSeedWave('artist', id);
      return true;
    }
    if (action === 'open-sound') {
      mw.openSoundModal();
      return true;
    }
    if (action === 'update-open-modal') {
      if (mw.state.updateInfo) mw.openUpdateModal(mw.state.updateInfo);
      return true;
    }
    if (action === 'update-install') {
      const info = mw.state.updateInfo;
      if (!info || !mw.api.installUpdate) return true;
      mw.ensureUpdateProgressListener();
      const wrap = mw.$('#update-progress-wrap');
      const text = mw.$('#update-progress-text');
      if (wrap) { wrap.hidden = false; wrap.classList.remove('is-error'); }
      const bar = mw.$('#update-progress-fill');
      if (bar) { bar.style.width = '0%'; bar.parentElement.setAttribute('aria-valuenow','0'); }
      const showFailure = message => {
        if(wrap)wrap.classList.add('is-error');
        if(text)text.textContent=message;
        if(element){element.disabled=false;element.textContent='Повторить обновление';}
      };
      if (text) text.textContent = 'Подготовка к загрузке…';
      if (element) { element.disabled = true; element.textContent = 'Обновляю…'; }
      mw.api.installUpdate({
        installerUrl: info.installerUrl,
        zipUrl: info.zipUrl,
        version: info.version,
      }).then((res) => {
        if (res && res.ok === false) {
          showFailure(res.error || 'Не удалось установить обновление.');
        }
      }).catch((err) => {
        showFailure(err?.message || 'Не удалось установить обновление.');
      });
      return true;
    }
    if (action === 'update-download') {
      const url = mw.state.updateInfo && mw.state.updateInfo.installerUrl;
      if (url && mw.api.openExternal) mw.api.openExternal(url);
      return true;
    }
    if (action === 'update-release') {
      const url = mw.state.updateInfo && mw.state.updateInfo.url;
      if (url && mw.api.openExternal) mw.api.openExternal(url);
      return true;
    }
    if (action === 'update-skip') {
      if (mw.state.updateInfo && mw.state.updateInfo.version) {
        mw.state.settings.skipVersion = mw.state.updateInfo.version;
        mw.scheduleSettingsSave();
        mw.toast('Версия ' + mw.state.updateInfo.version + ' пропущена');
      }
      mw.fadeOutOverlay();
      return true;
    }
    if (action === 'account-login') {
      if (mw.overlay) mw.overlay.innerHTML = '';
      if (mw.app.login) mw.app.login();
      return true;
    }
    if (action === 'account-guest') {
      mw.fadeOutOverlay();
      if (mw.app.enterGuest) mw.app.enterGuest();
      return true;
    }
    if (['account-library', 'account-likes', 'account-downloads','account-history','account-stats'].includes(action)) {
      mw.fadeOutOverlay();
      if(action==='account-library') mw.state.libraryTab='tracks';
      mw.switchView(action.slice('account-'.length));
      return true;
    }
    if (action === 'account-logout') {
      mw.fadeOutOverlay();
      if (mw.app.logout) mw.app.logout();
      return true;
    }
    if (action === 'account-token') {
      const input = mw.overlay ? mw.overlay.querySelector('#token-input') : null;
      const token = input ? input.value.trim() : '';
      if (!token) {
        mw.toast('Вставьте токен', true);
        return true;
      }
      mw.api.setToken(token).then((result) => {
        if (result && result.authed) {
          mw.state.authed = true;
          mw.state.user = result.user;
          mw.state.guest = false;
          if (mw.app.updateAuthUI) mw.app.updateAuthUI();
          mw.toast('Токен принят');
          mw.fadeOutOverlay();
          if (mw.app.loadHome) mw.app.loadHome();
          mw.app.loadLikes();
          if (mw.state.view === 'settings') mw.renderCurrentView();
        } else {
          mw.toast((result && result.error) || 'Токен не подошёл', true);
        }
      }).catch(() => mw.toast('Не удалось проверить токен', true));
      return true;
    }
    if (action === 'theme-apply') {
      if (mw.app.applyThemePreset(mw.state.settings.themePreset)) mw.toast('Тема применена');
      else mw.toast('Тема не найдена', true);
      return true;
    }
    if (action === 'theme-save') {
      mw.state.hooks.askName('Название пресета темы', 'Моя тема', mw.app.saveThemePreset);
      return true;
    }
    if (action === 'theme-delete') {
      if (mw.app.deleteThemePreset) mw.app.deleteThemePreset(mw.state.settings.themePreset);
      return true;
    }
    if (action === 'check-updates') {
      mw.checkUpdates();
      return true;
    }
    if (action === 'settings-jump') {
      const category = element.dataset.category || 'all';
      mw.state.settings.settingsCategory = category;
      mw.scheduleSettingsSave();
      mw.$$('.settings-index [data-extra-action="settings-jump"]', mw.view).forEach((button) => {
        button.classList.toggle('is-active', button.dataset.category === category);
      });
      document.getElementById('settings-'+category)?.scrollIntoView({
        behavior:document.body.classList.contains('no-animations')?'instant':'smooth',block:'start'
      });
      return true;
    }
    if (action === 'settings-category') {
      mw.state.settings.settingsCategory = element.dataset.category || 'all';
      mw.scheduleSettingsSave();
      mw.renderCurrentView();
      return true;
    }
    if (action === 'text-reset') {
      Object.assign(mw.state.settings, {
        textColor: '', textFontFamily: '', textFontSize: 100, textWeight: 600,
        textLetterSpacing: 0, textLineHeight: 100, textGradient: false,
        textGradientFrom: '#ffffff', textGradientTo: '#bdbdbd', textGradientAngle: 120,
        textShadow: 0, textGlow: 0,
      });
      mw.applyAppearance();
      mw.scheduleSettingsSave();
      mw.renderCurrentView();
      mw.toast('Текст сброшен');
      return true;
    }
    if (action === 'refresh-wave-extra') { mw.app.loadHome(); return true; }
    if (action === 'library-tab') { mw.state.hooks.clearFilter(); mw.state.libraryTab = element.dataset.tab; mw.renderCurrentView(); return true; }
    if (action === 'library-menu') { mw.state.libraryMenuOpen = !mw.state.libraryMenuOpen; mw.renderCurrentView(); return true; }
    if (action === 'library-menu-section') {
      mw.state.hooks.clearFilter();
      mw.state.libraryTab = element.dataset.tab;
      mw.state.libraryMenuOpen = false;
      mw.renderCurrentView();
      return true;
    }
    if (action === 'library-menu-playlist') { mw.openPlaylist(element.dataset.kind); return true; }
    if (action === 'refresh-library') { mw.switchView('library'); return true; }
    if (action === 'open-album') { mw.openAlbum(element.dataset.id); return true; }
    if (action === 'queue-similar') {
      const track = mw.state.current;
      if (!track) { mw.toast('Сначала включите трек', true); return true; }
      mw.state.similarTracksLoading = true;
      mw.state.similarTracks = mw.state.similarTracks || [];
      mw.renderCurrentView();
      mw.api.getSimilarTracks(track.id).then((result) => {
        mw.state.similarTracksLoading = false;
        mw.state.similarTracks = result && result.ok && Array.isArray(result.value) ? result.value : [];
        if (!mw.state.similarTracks.length) mw.toast('Похожих треков не нашлось', true);
        if (mw.state.view === 'queue') mw.renderCurrentView();
      }).catch(() => {
        mw.state.similarTracksLoading = false;
        mw.toast('Не удалось загрузить похожие', true);
        if (mw.state.view === 'queue') mw.renderCurrentView();
      });
      return true;
    }
    if (action === 'open-artist') { mw.openArtist(element.dataset.id); return true; }
    if (action === 'open-playlist') { mw.openPlaylist(element.dataset.kind); return true; }
    if (action === 'open-remote-playlist') {
      mw.openPlaylist(element.dataset.uid + ':' + element.dataset.kind);
      return true;
    }
    if (action === 'back-home') { const back = mw.$('#go-back'); if (back && !back.disabled) back.click(); else mw.switchView('home'); return true; }
    if (action === 'playlist-play') {
      mw.playlistData(element.dataset.kind).then((data) => {
        if (data && data.ok && data.value.tracks.length) mw.playTrack(data.value.tracks[0], data.value.tracks);
      });
      return true;
    }
    if (action === 'import-playlist-file') { mw.state.hooks.importPlaylist(); return true; }
    if (action === 'playlist-create' || action === 'playlist-rename') {
      const create = action === 'playlist-create';
      mw.state.hooks.askName(create ? 'Создать плейлист' : 'Новое название', create ? 'Новый плейлист' : '', async title => {
        const response = create ? await mw.api.createPlaylist({title,visibility:'private'}) : await mw.api.updatePlaylist({kind:element.dataset.kind,title});
        if (!response?.ok) return mw.toast(response?.error || 'Не удалось сохранить плейлист',true);
        mw.state.libraryLoaded = false;
        await mw.ensureLibrary();
        if (mw.state.view === 'library') mw.renderCurrentView();
        mw.toast('Плейлист сохранён');
      });
      return true;
    }
    if (action === 'playlist-delete') {
      if (!confirm('Удалить плейлист?')) return true;
      mw.api.updatePlaylist({ kind: element.dataset.kind, delete: true }).then((result) => {
        if (result && result.ok) { mw.state.libraryLoaded = false; mw.ensureLibrary().then(mw.renderCurrentView); }
        else mw.toast((result && result.error) || 'Ошибка', true);
      });
      return true;
    }
    if (action === 'playlist-visibility') {
      const visibility = element.dataset.visibility === 'public' ? 'private' : 'public';
      mw.api.updatePlaylist({ kind: element.dataset.kind, visibility }).then((result) => {
        mw.toast(result && result.ok ? (visibility === 'public' ? 'Плейлист теперь публичный' : 'Плейлист теперь приватный') : ((result && result.error) || 'Ошибка'), !(result && result.ok));
        if (result && result.ok) { mw.state.libraryLoaded = false; mw.ensureLibrary().then(mw.renderCurrentView); }
      });
      return true;
    }
    if (action === 'playlist-hide') {
      const hidden = new Set(mw.state.settings.hiddenPlaylists || []);
      hidden.add(element.dataset.kind);
      mw.state.settings.hiddenPlaylists = Array.from(hidden);
      mw.state.hooks.refreshShortcuts();
      mw.scheduleSettingsSave();
      mw.renderCurrentView();
      return true;
    }
    if (action === 'playlist-show-hidden') { mw.state.settings.hiddenPlaylists = []; mw.state.hooks.refreshShortcuts(); mw.scheduleSettingsSave(); mw.renderCurrentView(); return true; }
    if (action === 'playlist-export') {
      mw.api.exportLibrary({ kind: 'playlist', kindId: element.dataset.kind || mw.state.catalogItem && mw.state.catalogItem.kind, format: 'txt' }).then((result) => {
        if (result && result.ok) mw.toast('Экспортировано: ' + result.path);
        else if (result && !result.cancelled) mw.toast((result && result.error) || 'Ошибка экспорта', true);
      });
      return true;
    }
    if (action === 'playlist-import' || action === 'import-likes') {
      mw.api.importLibrary({ bucket: 'likes' }).then((result) => {
        if (result && result.ok) { mw.toast('Импортировано: ' + result.added); mw.state.libraryLoaded = false; mw.ensureLibrary().then(mw.renderCurrentView); }
        else if (result && !result.cancelled) mw.toast((result && result.error) || 'Ошибка импорта', true);
      });
      return true;
    }
    if (action === 'export-likes' || action === 'export-dislikes') {
      mw.api.exportLibrary({ kind: 'likes', bucket: action === 'export-likes' ? 'likes' : 'dislikes', format: 'csv' }).then((result) => {
        if (result && result.ok) mw.toast('Экспортировано: ' + result.path);
        else if (result && !result.cancelled) mw.toast((result && result.error) || 'Ошибка экспорта', true);
      });
      return true;
    }
    if (action === 'playlist-add-current') {
      if (!mw.state.current || !mw.state.catalogItem || !mw.state.catalogItem.kind) return true;
      mw.api.playlistTracks({ kind: mw.state.catalogItem.kind, trackIds: [mw.state.current.id], action: 'add' }).then((result) => {
        if (result?.ok) mw.checkAccount().playlistCache.clear();
        mw.toast(result && result.ok ? 'Трек добавлен' : ((result && result.error) || 'Ошибка'), !(result && result.ok));
      });
      return true;
    }
    if (action === 'playlist-recommend') {
      if (!mw.state.catalogItem || !mw.state.catalogItem.kind) return true;
      mw.api.playlistRecommendations(mw.state.catalogItem.kind).then((result) => {
        if (result && result.ok && result.value.length) {
          mw.setCatalog(result.value, 'recommend');
          mw.renderCurrentView();
          mw.toast('Рекомендации загружены');
        } else mw.toast('Рекомендаций пока нет', true);
      });
      return true;
    }
    if (action.startsWith('offset-')) {
      mw.state.lyricOffset = action === 'offset-reset' ? 0 : Math.round(((mw.state.lyricOffset || 0) + (action === 'offset-plus' ? .1 : -.1))*10)/10;
      mw.$('#offset-value').textContent = mw.state.lyricOffset.toFixed(1)+' с';
      mw.syncLyrics(mw.audio.currentTime*1000);
      return true;
    }
    if (action === 'load-lrc') {
      const track = mw.state.current;
      if (!track) { mw.toast('Сначала выберите трек'); return true; }
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.lrc,.txt';
      input.onchange = async () => {
        const file = input.files[0];
        if (!file || file.size > 1048576) return mw.toast('Выберите файл до 1 МБ');
        const lines = mw.state.hooks.readLrc(await file.text());
        if (track !== mw.state.current) return;
        if (!lines.length) return mw.toast('В файле нет строк с таймкодами');
        ++mw.lyricsRequest;
        Object.assign(mw.state,{lyrics:{source:'LRC',lines},lyricsPending:null,lyricsTrack:track.id,lyricsLoading:false,lyricsError:''});
        if (mw.state.fullscreenOpen) mw.renderLyricsOverlay();
      };
      input.click();
      return true;
    }
    if (action === 'lyrics-reload') { mw.loadLyrics(true); return true; }
    if (action === 'lyrics-source') {
      mw.state.settings.lyricsSource = element.dataset.source;
      mw.state.lyrics = null;
      mw.state.lyricsTrack = null;
      mw.scheduleSettingsSave();
      mw.loadLyrics(true);
      return true;
    }
    if (action === 'genius-search-current') { mw.geniusSearchCurrent(); return true; }
    if (action === 'genius-open-song') { mw.geniusOpenSong(element.dataset.id); return true; }
    if (action === 'genius-open-artist') {
      mw.api.geniusArtist(element.dataset.id).then((result) => {
        if (result && result.ok) {
          const artist = result.value;
          mw.state.catalogItem = { name: artist.name, description: artist.description, image: artist.image };
          mw.setCatalog([], 'artist');
          mw.state.view = 'artist';
          mw.app.setActiveNav('');
          mw.renderCurrentView();
          mw.toast('Страница артиста Genius загружена');
        } else mw.toast((result && result.error) || 'Ошибка', true);
      });
      return true;
    }
    if (action === 'genius-check') {
      mw.api.geniusCheck(mw.state.settings.geniusToken).then((result) => {
        mw.toast(result && result.ok ? 'Токен Genius принят: ' + result.value.name : ((result && result.error) || 'Ошибка'), !(result && result.ok));
      });
      return true;
    }
    if (action === 'genius-clear-cache' || action === 'censor-clear-cache') {
      mw.toast('Кэш будет обновлён при следующем запросе');
      return true;
    }
    if (action === 'open-url') { mw.api.openExternal(element.dataset.url); return true; }
    if (action === 'close-overlay') { mw.overlay.innerHTML = ''; return true; }
    if (action === 'stats-home') { mw.switchView('home'); return true; }
    if (action === 'open-stats') { mw.switchView('stats'); return true; }
    if (action === 'stats-period') {
      mw.statsView.period = Number(element.dataset.period);
      mw.statsView.page = 0;
      for (const button of mw.view.querySelectorAll('.listen-tabs [data-period]')) {
        button.setAttribute('aria-pressed',String(Number(button.dataset.period)===mw.statsView.period));
      }
      mw.refreshStats(false);
      return true;
    }
    if (action === 'stats-page') {
      mw.statsView.page += Number(element.dataset.step);
      mw.refreshStats();
      return true;
    }
    if (action === 'stats-rank') {
      mw.statsView.rank = element.dataset.rank;
      mw.refreshStats(false);
      return true;
    }
    if (action === 'stats-reset') {
      mw.state.hooks.confirmStatsReset(() => {
        try {
          mw.app.resetStats();
          mw.toast('Статистика сброшена');
        } catch { mw.toast('Не удалось сбросить статистику',true); }
      });
      return true;
    }

    if(action==='player-layout-edit'){
      window.byazenModules.playerLayout.edit(mw);
      return true;
    }
    if (action === 'apply-censor') {
      for (const key of ['censorWords','censorReplacements']) {
        const input = mw.view.querySelector('[data-setting="'+key+'"]');
        input?.dispatchEvent(new Event('change', {bubbles:true}));
      }
      mw.scheduleSettingsSave();
      mw.renderCurrentView();
      mw.toast('Замены применены');
      return true;
    }
    return false;
  }

  return { handleAction };
};
