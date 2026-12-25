'use strict';

window.byazenModules.createUiActions = function createUiActions(mw) {
  function onAction(action, element) {
    if (mw.state.hooks.action && mw.state.hooks.action(action, element)) return;
    if (action === 'login') { mw.login(); return; }
    if (action === 'guest') { mw.enterGuest(); return; }
    if (action === 'logout') { mw.logout(); return; }
    if (action === 'settings') { mw.switchView('settings'); return; }
    if (action === 'home') { mw.switchView('home'); return; }
    if (action === 'likes') { mw.switchView('likes'); return; }
    if (action === 'show-more-wave') { mw.state.waveVisible += 100; if (mw.state.view === 'home' && mw.$('#home-track-list')) mw.updateHomeList(); else mw.renderHome(); return; }
    if (action === 'show-more-likes') { mw.state.likesVisible += 100; mw.updateLikedResults(); return; }
    if (action === 'play-liked') {
      const tracks = mw.filteredLikes();
      if (tracks.length) mw.playTrack(tracks[0], tracks, { force: true, keepOrder: true });
      return;
    }
    if (action === 'wave-track') {
      const id = element && element.dataset.trackId;
      const track = id ? mw.findTrack(id, element.dataset.list || 'likes') : null;
      mw.startSeedWave('track', (track && track.id) || id,track);
      return;
    }
    if (action === 'play-my-wave') {
      if (mw.state.waveQueue && mw.state.current) mw.playNext(1,'manual');
      else mw.state.hooks.startPersonalWave();
      return;
    }
    if (action === 'refresh-wave') { mw.loadHome(); return; }
    if (action === 'more-wave') { mw.loadMoreWave(); return; }
    if (action === 'queue-remove') {
      const id = element && element.dataset.trackId;
      if (!id) return;
      const pos=Number(element.dataset.queueIndex);
      const index = Number.isInteger(pos) && String(mw.state.queue[pos]?.id)===String(id)
        ? pos : mw.state.queue.findIndex((track) => String(track.id) === String(id));
      if (index < 0) return;
      const [removed]=mw.state.queue.splice(index,1);
      const source=mw.state.queueSource;
      if(source!==mw.state.queue){
        let at=source[index]===removed?index:source.indexOf(removed);
        if(at<0)at=source.findIndex(t=>String(t.id)===String(id));
        if(at>=0)source.splice(at,1);
      }
      if (mw.state.current && index===mw.state.queueIndex) {
        if (mw.state.queue.length) {
          mw.state.queueIndex = Math.min(index, mw.state.queue.length - 1);
          mw.playTrack(mw.state.queue[mw.state.queueIndex], mw.state.queue, { keepOrder: true, silent: true });
        } else {
          mw.state.current = null;
          mw.audio.pause();
          mw.audio.removeAttribute('src');
          mw.updatePlayer(null);
        }
      } else if (index < mw.state.queueIndex) {
        mw.state.queueIndex -= 1;
      }
      if (mw.state.view === 'queue') mw.renderCurrentView();
      mw.updateMobilePlayer();
      mw.state.hooks.refreshDrawer();
      mw.savePlayback();
      mw.toast('Убрано из очереди');
      return;
    }
    if (action === 'wave-shuffle') {
      const enabled = !mw.state.settings.shuffle;
      mw.state.settings.shuffle = enabled;
      mw.updatePlaybackButtons();
      mw.scheduleSettingsSave();
      if (enabled && mw.state.queue.length > 1) {
        const current = mw.state.current;
        const rest = mw.state.queue.filter((track) => String(track.id) !== String(current && current.id));
        for (let i = rest.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          const temp = rest[i]; rest[i] = rest[j]; rest[j] = temp;
        }
        mw.state.queue = current ? [current].concat(rest) : rest;
        mw.state.queueIndex = current ? 0 : 0;
        mw.syncCurrentRow(false);
      } else if (!enabled) {
        const current = mw.state.current;
        const original = mw.state.queueSource.length ? mw.state.queueSource : mw.state.queue;
        const index = original.findIndex((track) => String(track.id) === String(current && current.id));
        mw.state.queue = original;
        mw.state.queueIndex = index >= 0 ? index : 0;
        mw.syncCurrentRow(false);
      }
      if (mw.state.view === 'home') mw.renderHome();
      mw.toast(enabled ? 'Перемешивание включено' : 'Перемешивание выключено');
      return;
    }
    if (action === 'focus-search') { mw.switchView('search'); mw.searchInput.focus(); return; }
    if (action === 'play') {
      const track = mw.findTrack(element.dataset.trackId, element.dataset.list);
      if (track) mw.playTrack(track, mw.listForName(element.dataset.list));
      return;
    }
    if (action === 'like') {
      const track = mw.findTrack(element.dataset.trackId, element.dataset.list);
      if (track) mw.toggleFavorite(track);
      return;
    }
    if (action === 'download') {
      const track = mw.findTrack(element.dataset.trackId, element.dataset.list);
      if (track) mw.downloadTrack(track);
      return;
    }
    if (action === 'mood') {
      mw.searchInput.value = element.dataset.query || '';
      mw.performSearch(mw.searchInput.value);
      return;
    }
    if (action === 'pick-wallpaper') { mw.pickWallpaper(); return; }
    if (action === 'clear-wallpaper') { mw.clearWallpaper(); return; }
    if (action === 'pick-font') { mw.pickFont(); return; }
    if (action === 'clear-font') { mw.clearFont(); return; }
    if (action === 'add-music-folder') {
      if (!mw.api.pickMusicFolder) return;
      mw.api.pickMusicFolder().then((res) => {
        if (res && res.ok && Array.isArray(res.folders)) {
          mw.state.settings.localMusicFolders = res.folders;
          if (mw.state.view === 'settings') mw.renderSettings();
        }
      });
      return;
    }
    if (action === 'remove-music-folder') {
      const idx = Number(element && element.dataset ? element.dataset.index : -1);
      const list = Array.isArray(mw.state.settings.localMusicFolders) ? mw.state.settings.localMusicFolders.slice() : [];
      if (idx >= 0 && idx < list.length) {
        list.splice(idx, 1);
        mw.state.settings.localMusicFolders = list;
        mw.scheduleSettingsSave();
        if (mw.state.view === 'settings') mw.renderSettings();
      }
      return;
    }
    if (action === 'pick-folder') { mw.pickFolder(); return; }
    if (action === 'open-folder') { mw.api.openFolder().then((result) => { if (result && !result.ok) mw.toast(result.error || 'Не удалось открыть папку', true); }); return; }
    if (action === 'show-item') { mw.api.showItem(element.dataset.localPath); return; }
    if (action === 'play-local') {
      const file = mw.state.downloads.find((item) => item.path === element.dataset.localPath);
      if (file) {
        mw.playTrack({
          id: 'local:' + file.path,
          title: file.name.replace(/\.[^.]+$/, ''),
          artist: 'Скачанный трек',
          cover: '',
          duration: 0,
          localPath: file.path,
        }, []);
      }
      return;
    }
    if (action === 'set-token') {
      const input = mw.$('#token-input');
      if (!input) return;
      mw.api.setToken(input.value).then((result) => {
        if (result && result.authed) {
          mw.state.authed = true;
          mw.state.user = result.user;
          mw.state.guest = false;
          mw.updateAuthUI();
          mw.toast('Токен принят');
          mw.loadHome();
          if (mw.state.view === 'settings') mw.renderSettings();
        } else {
          mw.toast((result && result.error) || 'Токен не подошёл', true);
        }
      });
    }
  }

  return { onAction };
};
