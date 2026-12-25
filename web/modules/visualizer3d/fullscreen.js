'use strict';

window.byazenModules.createVisualizer3dFullscreen = function createVisualizer3dFullscreen(mw) {
  function ensureFsWave() {
    const host = mw.$('#fs-wave');
    if (!host || host.childElementCount) return;
    host.replaceChildren(...Array.from({ length: 96 }, () => document.createElement('i')));
  }

  function updateFullscreenProgress() {
    const bar = mw.$('#fs-progress');
    const current = mw.$('#fs-time-current');
    const total = mw.$('#fs-time-total');
    const duration = Number(mw.audio.duration) || 0;
    const seeking = Boolean(bar && mw.state.seekingProgress && mw.state.seekingInput === bar);
    const elapsed=mw.formatTime(mw.audio.currentTime*1000),end=mw.formatTime(duration*1000);
    if(current && !seeking && current.textContent!==elapsed)current.textContent=elapsed;
    if(total && total.textContent!==end)total.textContent=end;
    if (bar && duration && !seeking) {
      bar.value = String(Math.round((mw.audio.currentTime / duration) * 1000));
      mw.updateRangeFill(bar);
    }
  }

  function renderFullscreen() {
    mw.state.hooks.syncVinyl?.();
    const host = mw.$('#fullscreen-player');
    if (!host || !mw.state.fullscreenOpen) return;
    const track = mw.state.current;
    const cover = mw.$('#fs-cover');
    if (cover) {
      const url = track && cover.dataset.missingId===String(track.id) ? 'assets/logo.png' : track?.cover;
      cover.style.backgroundImage = url ? 'url(' + JSON.stringify(url) + ')' : '';
    }
    const backdrop = mw.$('#fs-backdrop');
    if (backdrop) backdrop.style.backgroundImage = track && track.cover ? 'url("' + track.cover + '")' : 'none';
    mw.syncRingCover();
    ensureFsWave();
    const title = mw.$('#fs-title');
    const artist = mw.$('#fs-artist');
    if (title) title.textContent = track ? track.title : 'Ничего не играет';
    mw.paintCsr(title,track);
    if (artist) artist.textContent = track ? (track.artist || 'Неизвестный исполнитель') : 'Включите трек';
    const play = mw.$('#fs-play');
    if (play) play.innerHTML = mw.icon(mw.audio.paused ? 'play' : 'pause');
    const like = mw.$('#fs-like');
    if (like) {
      const liked = track && (mw.state.favorites.has(String(track.id) + ':likes') || mw.state.favorites.has(String(track.id)));
      const label = like.querySelector('span');
      if (label) label.textContent = liked ? 'В любимом' : 'В любимое';
      like.classList.toggle('is-on', Boolean(liked));
    }
    const dislike = mw.$('#fs-dislike');
    if (dislike) {
      const disliked = Boolean(track && mw.isDisliked(track));
      dislike.classList.toggle('is-on', disliked);
      dislike.setAttribute('title', disliked ? 'Убрать дизлайк' : 'Не нравится');
    }
    const textButton = mw.$('#fs-text');
    if (textButton) textButton.textContent = mw.state.fullscreenLyrics ? 'Скрыть текст' : 'Текст песни';
    const shuffle = mw.$('#fs-shuffle');
    if (shuffle) shuffle.classList.toggle('is-on', Boolean(mw.state.settings.shuffle));
    const repeat = mw.$('#fs-repeat');
    if (repeat) {
      repeat.classList.toggle('is-on', mw.state.settings.repeat !== 'off');
      repeat.innerHTML = mw.icon(mw.state.settings.repeat === 'one' ? 'repeatOne' : 'repeat');
    }
    updateFullscreenProgress();
  }

  function renderLyricsOverlay() {
    const host = mw.$('#fs-lyrics-lines');
    const tools = mw.$('#fs-lyrics-tools');
    if (tools && !mw.state.fullscreenLyrics) tools.open = false;
    if (mw.state.fullscreenLyrics) mw.renderLyricsTools();
    if (!host) return;
    const lines = mw.lyricsLines();
    const source = mw.$('#fs-lyrics-source');
    if (source) {
      source.textContent = mw.state.lyricsLoading
        ? 'Ищу текст…'
        : (mw.state.lyrics && mw.state.lyrics.source ? mw.state.lyrics.source : (mw.state.settings.lyricsSource || 'auto'));
    }
    // Preserve the actual nodes and scroll position across playback updates.
    const content = lines.length ? lines : mw.state.lyricsError || '';
    if (mw.renderedLyrics?.host === host && mw.renderedLyrics.content === content) {
      mw.syncLyrics(mw.audio.currentTime * 1000);
      return;
    }
    mw.renderedLyrics = {host, content};
    delete host.dataset.activeLine;
    host.innerHTML = lines.length
      ? lines.map((line, index) =>
        '<button type="button" class="fs-lyric-line" data-index="' + index + '" style="--i:' + Math.min(index, 18) + '"' +
        (line.time != null ? ' data-time="' + line.time + '"' : '') + '>' + mw.lyricMarkup(line) + '</button>').join('')
      : '<p class="fs-lyrics-empty">' + mw.escapeHtml(mw.state.lyricsError || 'Текст появится для текущей песни') + '</p>';
    delete host.dataset.scrolledActiveIndex;
    mw.armLyricsAutoScroll(host);
    mw.syncLyrics(mw.audio.currentTime * 1000);
  }

  function openFullscreen(force, showLyrics) {
    const host = mw.$('#fullscreen-player');
    if (!host) return;
    const should = force === undefined ? !mw.state.fullscreenOpen : Boolean(force);
    mw.state.fullscreenOpen = should;
    if (!should) mw.$('#fs-lyrics-tools').open = false;
    if (should) mw.state.fullscreenLyrics = showLyrics === undefined ? false : Boolean(showLyrics);
    else mw.state.fullscreenLyrics = false;
    host.classList.toggle('is-open', should);
    host.classList.toggle('show-lyrics', should && mw.state.fullscreenLyrics);
    host.setAttribute('aria-hidden', should ? 'false' : 'true');
    document.body.classList.toggle('fullscreen-player-open', should);
    if (!should) mw.state.hooks.syncVinyl?.();

    if (should) {
      renderFullscreen();
      mw.startWaveBars();
      renderLyricsOverlay();
      if (mw.state.fullscreenLyrics && !mw.state.lyrics && mw.state.current && !mw.state.current.localPath) mw.loadLyrics();
    } else {
      mw.startWaveBars();
    }
  }

  function closeFullscreen() { openFullscreen(false); }

  function animateFullscreenSwitch() {
    const host = mw.$('#fullscreen-player');
    if (!host || !mw.state.fullscreenOpen) return;
    host.classList.remove('is-changing');
    void host.offsetWidth;
    host.classList.add('is-changing');
    if (mw.state.fsSwitchTimer) clearTimeout(mw.state.fsSwitchTimer);
    mw.state.fsSwitchTimer = setTimeout(() => {
      host.classList.remove('is-changing');
      mw.state.fsSwitchTimer = null;
    }, 620);
  }

  function toggleFullscreenLyrics() {
    if (!mw.state.fullscreenOpen) { openFullscreen(true, true); return; }
    mw.state.fullscreenLyrics = !mw.state.fullscreenLyrics;
    const host = mw.$('#fullscreen-player');
    if (host) host.classList.toggle('show-lyrics', mw.state.fullscreenLyrics);
    renderFullscreen();
    renderLyricsOverlay();
    animateFullscreenSwitch();
    if (mw.state.fullscreenLyrics && !mw.state.lyrics && mw.state.current && !mw.state.current.localPath) mw.loadLyrics();
  }

  function bindFullscreenEvents() {
    const host = mw.$('#fullscreen-player');
    const fsPlay = mw.$('#fs-play');
    if (fsPlay) fsPlay.addEventListener('click', () => {
      if (mw.app.togglePlayPause) mw.app.togglePlayPause();
      renderFullscreen();
    });
    const fsPrev = mw.$('#fs-prev');
    if (fsPrev) fsPrev.addEventListener('click', () => mw.playNext(-1));
    const fsNext = mw.$('#fs-next');
    if (fsNext) fsNext.addEventListener('click', () => mw.playNext(1));
    const fsProgress = mw.$('#fs-progress');
    if (fsProgress) fsProgress.addEventListener('input', (event) => {
      if (!mw.audio.duration) return;
      const seconds = (Number(event.target.value) / 1000) * mw.audio.duration;
      mw.audio.currentTime = seconds;
      mw.updateRangeFill(fsProgress);
      const label = mw.$('#fs-time-current');
      if (label) label.textContent = mw.formatTime(seconds * 1000);
    });
    const fsLike = mw.$('#fs-like');
    if (fsLike) fsLike.addEventListener('click', () => { if (mw.state.current) mw.toggleFavorite(mw.state.current); renderFullscreen(); });
    const fsDislike = mw.$('#fs-dislike');
    if (fsDislike) fsDislike.addEventListener('click', () => { if (mw.state.current) mw.toggleDislike(mw.state.current); renderFullscreen(); });
    const fsText = mw.$('#fs-text');
    if (fsText) fsText.addEventListener('click', toggleFullscreenLyrics);
    const tools = mw.$('#fs-lyrics-tools');
    tools.addEventListener('click', event => {
      const button = event.target.closest('[data-extra-action]');
      if (!button) return;
      const action = button.dataset.extraAction;
      if (action === 'genius-open-artist') closeFullscreen();
      mw.handleAction(action, button);
      if (['genius-open-song','load-lrc','lyrics-reload'].includes(action)) tools.open = false;
    });
    document.addEventListener('pointerdown', event => {
      if (tools.open && !tools.contains(event.target)) tools.open = false;
    });
    const fsShuffle = mw.$('#fs-shuffle');
    if (fsShuffle) fsShuffle.addEventListener('click', () => {
      if (mw.app.toggleShuffleMode) mw.app.toggleShuffleMode();
      renderFullscreen();
    });
    const fsRepeat = mw.$('#fs-repeat');
    if (fsRepeat) fsRepeat.addEventListener('click', () => {
      if (mw.app.cycleRepeatMode) mw.app.cycleRepeatMode();
      renderFullscreen();
    });
    const closeFs = mw.$('#fs-close');
    if(closeFs){
      const toolbar=document.createElement('div');
      toolbar.className='fs-toolbar';
      closeFs.before(toolbar);
      toolbar.append(closeFs);
      closeFs.addEventListener('click',closeFullscreen);
    }
    if (host) host.addEventListener('click', (event) => {
      if (event.target === host) closeFullscreen();
    });
    const lyricsHost = mw.$('#fs-lyrics-lines');
    if (lyricsHost) lyricsHost.addEventListener('click', (event) => {
      const button = event.target.closest('.fs-lyric-line[data-time]');
      if (button) mw.audio.currentTime = Math.max(0,Number(button.dataset.time) - (mw.state.lyricOffset || 0));
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && mw.state.fullscreenOpen) {
        if (tools.open) tools.open = false;
        else closeFullscreen();
      }
    });
  }

  return { updateFullscreenProgress, renderFullscreen, renderLyricsOverlay, openFullscreen, closeFullscreen, animateFullscreenSwitch, toggleFullscreenLyrics, bindFullscreenEvents };
};
