'use strict';

window.byazenModules.createUiCompactPlayer = function createUiCompactPlayer(mw) {
  function updateMobilePlayer() {
    if (!mw.$('.mobile-player')) return;
    const track = mw.state.current;
    const cover = mw.$('#mobile-cover');
    const title = mw.$('#mobile-title');
    const artist = mw.$('#mobile-artist');
    const like = mw.$('#mobile-like');
    if (!track) return;
    if (cover) {
      const trackId = String(track.id);
      const changed = cover.dataset.coverTrack !== trackId;
      cover.dataset.coverTrack = trackId;
      cover.style.backgroundImage = track.cover ? 'url("' + track.cover + '")' : '';
      if (changed && !document.body.classList.contains('no-animations') &&
          !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        cover.getAnimations().forEach(animation => animation.cancel());
        cover.animate([{ opacity: .55, scale: .96 }, { opacity: 1, scale: 1 }],
          { duration: 320, easing: 'cubic-bezier(.22,.8,.28,1)' });
      }
    }
    const shell = mw.$('#home-player');
    if (shell) shell.style.setProperty('--mobile-cover-bg', track.cover ? 'url("' + track.cover + '")' : 'none');
    if (title) title.textContent = track.title;
    mw.state.hooks.paintCsr?.(title,track);
    if (artist) artist.textContent = track.artist || 'Неизвестный исполнитель';
    if (like) {
      like.classList.toggle('is-active', mw.isFavorite(track));
      like.innerHTML = mw.isFavorite(track) ? mw.icon('heartFill') : mw.icon('heart');
    }
    const dislike = mw.$('#mobile-dislike');
    if (dislike) dislike.classList.toggle('is-active', mw.isDisliked(track));
    const shuffle = mw.$('#mobile-shuffle');
    if (shuffle) shuffle.classList.toggle('is-active', Boolean(mw.state.settings.shuffle));
    const repeat = mw.$('#mobile-repeat');
    if (repeat) {
      const mode = mw.state.settings.repeat || 'off';
      repeat.classList.toggle('is-active', mode !== 'off');
      repeat.innerHTML = mw.icon(mode === 'one' ? 'repeatOne' : 'repeat');
    }
    const total = mw.$('#mobile-time-total');
    if (total) total.textContent = mw.formatTime(track.duration || 0);
    const mobileBar = mw.$('#mobile-progress');
    const liveDuration = Number.isFinite(mw.audio.duration) && mw.audio.duration > 0 ? mw.audio.duration : 0;
    if (mobileBar && liveDuration > 0 && !mw.isSeeking(mobileBar)) {
      mobileBar.value = String(Math.round((mw.audio.currentTime / liveDuration) * 1000));
      mw.updateRangeFill(mobileBar);
    }
    const mobileNow = mw.$('#mobile-time-current');
    if (mobileNow && !mw.isSeeking(mobileBar)) mobileNow.textContent = mw.formatTime(mw.audio.currentTime * 1000);
    const volume = Math.round(Math.min(100, Math.max(0, Number(mw.state.settings.volume == null ? 82 : mw.state.settings.volume))));
    const mobileVolume = mw.$('#mobile-volume');
    if (mobileVolume) {
      mobileVolume.value = String(volume);
      mw.updateRangeFill(mobileVolume);
    }
    mw.updateVolumeLabel(volume);
    const play = mw.$('#mobile-play');
    if (play) play.innerHTML = mw.audio.paused ? mw.icon('play') : mw.icon('pause');
    if (mw.state.homeQueueMode && mw.$('#home-track-list')) mw.updateHomeList();
  }

  function toggleHomeQueue(open) {
    const before = mw.state.homeQueueMode;
    mw.state.homeQueueMode = open == null ? !mw.state.homeQueueMode : Boolean(open);
    mw.updateHomeList();
    if (mw.state.homeQueueMode && !before) {
      const area = mw.$('#home-list-area');
      if (area) area.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (!mw.state.homeQueueMode) {
      mw.view.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function bindMobilePlayerControls() {
    document.addEventListener('click', (event) => {
      if (mw.state.hooks.resumeAudioContext) mw.state.hooks.resumeAudioContext();
      const el = event.target && event.target.closest ? event.target.closest('[id^="mobile-"]') : null;
      if (!el) return;
      const id = el.id;
      if (id === 'mobile-play') {
        mw.togglePlayPause();
      } else if (id === 'mobile-next') {
        mw.playNext(1); updateMobilePlayer();
      } else if (id === 'mobile-prev') {
        mw.playNext(-1); updateMobilePlayer();
      } else if (id === 'mobile-like') {
        if (mw.state.current) { mw.toggleFavorite(mw.state.current); updateMobilePlayer(); }
      } else if (id === 'mobile-dislike') {
        if (mw.state.current) { mw.toggleDislike(mw.state.current); updateMobilePlayer(); }
      } else if (id === 'mobile-repeat') {
        mw.cycleRepeatMode();
      } else if (id === 'mobile-shuffle') {
        mw.toggleShuffleMode();
      } else if (id === 'mobile-queue') {
        toggleHomeQueue();
      }
    });
    document.addEventListener('input', (event) => {
      const el = event.target;
      if (el && el.id === 'mobile-progress') {
        const value = Number(el.value) || 0;
        if (Number.isFinite(mw.audio.duration) && mw.audio.duration > 0) {
          const seconds = (mw.audio.duration * value) / 1000;
          mw.audio.currentTime = seconds;
          const label = mw.$('#mobile-time-current');
          if (label) label.textContent = mw.formatTime(seconds * 1000);
        }
        mw.updateRangeFill(el);
      } else if (el && el.id === 'mobile-volume') {
        mw.state.settings.volume = Number(el.value) || 0;
        mw.setOutputVolume(mw.currentVolume());
        mw.scheduleSettingsSave();
        mw.updateRangeFill(el);
        mw.updateVolumeLabel(mw.state.settings.volume);
      }
    });
    document.addEventListener('keydown', (event) => {
      if (mw.state.view !== 'home' || !mw.$('.mobile-player')) return;
      const tag = event.target && event.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (event.target && event.target.isContentEditable)) return;
      if (event.key === 'Escape' && mw.state.homeQueueMode) { toggleHomeQueue(false); return; }
    });
    const coverWrap = mw.$('#mobile-cover');
    if (coverWrap) {
      let startX = 0;
      let startY = 0;
      let dragging = false;
      coverWrap.addEventListener('pointerdown', (event) => {
        startX = event.clientX;
        startY = event.clientY;
        dragging = true;
      });
      coverWrap.addEventListener('pointerup', (event) => {
        if (!dragging) return;
        dragging = false;
        const dx = event.clientX - startX;
        const dy = event.clientY - startY;
        if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0) { mw.playNext(1); mw.toast('Следующий трек'); }
          else { mw.playNext(-1); mw.toast('Предыдущий трек'); }
          updateMobilePlayer();
        }
      });
      coverWrap.addEventListener('pointercancel', () => { dragging = false; });
    }
  }

  return { updateMobilePlayer, bindMobilePlayerControls };
};
