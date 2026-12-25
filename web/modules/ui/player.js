'use strict';

window.byazenModules.createUiPlayer = function createUiPlayer(mw) {
  function updatePlaybackButtons() {
    const shuffle = mw.$('#shuffle-button');
    if (shuffle) shuffle.classList.toggle('is-active', !!mw.state.settings.shuffle);
    const repeat = mw.$('#repeat-button');
    const badge = mw.$('#repeat-badge');
    if (repeat) {
      repeat.classList.toggle('is-active', (mw.state.settings.repeat || 'off') !== 'off');
      repeat.classList.toggle('is-one', mw.state.settings.repeat === 'one');
      if (badge) badge.textContent = mw.state.settings.repeat === 'one' ? '1' : mw.state.settings.repeat === 'all' ? '∞' : '';
    }
  }

  function setPlayingUi(playing) {
    document.body.classList.toggle('is-playing', playing);
    document.body.classList.toggle('is-paused', !playing);
    const button = mw.$('#play-button');
    if (button) button.setAttribute('aria-label', playing ? 'Пауза' : 'Играть');
    updatePlaybackButtons();
    mw.state.hooks.desktopPlayback(playing);
  }

  function checkArtwork(track) {
    if (!track) { mw.artworkJob=null; return; }
    const original=track.cover || '';
    if (mw.artworkJob?.track===track && mw.artworkJob.url===original && Date.now()<mw.artworkJob.until) return;
    const job=mw.artworkJob={track,url:original,until:Infinity};
    const valid=()=>mw.artworkJob===job && String(mw.state.current?.id)===String(track.id);
    const tried=new Set();
    function probe(url) {
      if (!url || tried.has(url)) return false;
      tried.add(url);
      return new Promise(resolve=>{
        const image=new Image();
        const timer=setTimeout(()=>finish(false),4000);
        function finish(ok) {
          clearTimeout(timer);
          image.onload=image.onerror=null;
          resolve(ok);
        }
        image.onload=()=>finish(image.naturalWidth>1);
        image.onerror=()=>finish(false);
        image.src=url;
      });
    }
    (async()=>{
      if (await probe(original)) {
        const fs=mw.$('#fs-cover');
        if (valid() && fs?.dataset.missingId===String(track.id)) {
          delete fs.dataset.missingId;
          fs.style.backgroundImage='url('+JSON.stringify(original)+')';
        }
        return;
      }
      if (!valid()) return;
      const id=String(track.id).split(':')[0];
      const options=!track.localPath && /^\d+$/.test(id) ? await mw.api.coverOptions(id).catch(()=>[]) : [];
      const urls=[original,...(Array.isArray(options)?options:[])].filter(Boolean);
      const alternatives=[...urls,...urls.map(u=>u.replace(/\/\d+x\d+(?=$|[?#])/,'/400x400')),
        ...urls.map(u=>u.replace(/\/\d+x\d+(?=$|[?#])/,'/200x200'))];
      for (const url of alternatives) {
        if (!valid()) return;
        if (!await probe(url)) continue;
        if (!valid()) return;
        job.url=track.cover=url;
        if (mw.$('#fs-cover')) delete mw.$('#fs-cover').dataset.missingId;
        if (mw.state.current) mw.state.current.cover=url;
        for (const node of document.querySelectorAll('#player-cover,#mobile-cover,#fs-cover,#fs-backdrop')) {
          node.style.backgroundImage='url('+JSON.stringify(url)+')';
          if (node.id==='player-cover') node.replaceChildren();
        }
        mw.state.hooks.coverPalette?.(track);
        return;
      }
      if (!valid()) return;
      job.until=Date.now()+30000;
      const cover=mw.$('#player-cover');
      if (cover) cover.innerHTML=mw.icon('note');
      const fs=mw.$('#fs-cover');
      if (fs) fs.dataset.missingId=String(track.id);
      if (fs) fs.style.backgroundImage='url("assets/logo.png")';
    })().catch(()=>{job.until=Date.now()+30000});
  }

  function updatePlayer(track) {
    checkArtwork(track);
    mw.state.hooks.syncLights?.(track);
    mw.state.hooks.desktopPlayback(!mw.audio.paused);
    const cover = mw.$('#player-cover');
    const title = mw.$('#player-title');
    const artist = mw.$('#player-artist');
    const like = mw.$('.action-like');
    const dislike = mw.$('.action-dislike');
    if (!track) {
      if (cover) { cover.style.backgroundImage = ''; cover.innerHTML = mw.icon('note'); }
      if (title) title.textContent = 'Ничего не играет';
      if (artist) artist.textContent = 'Включи первый трек';
      if (like) like.classList.remove('is-active');
      if (dislike) dislike.classList.remove('is-active');
      const mTitle = mw.$('#mobile-title');
      const mArtist = mw.$('#mobile-artist');
      const mCover = mw.$('#mobile-cover');
      if (mTitle) mTitle.textContent = 'Ничего не играет';
      if (mArtist) mArtist.textContent = 'Включи первый трек';
      if (mCover) mCover.style.backgroundImage = '';
      return;
    }
    if (cover) {
      cover.style.backgroundImage = track.cover ? 'url("' + track.cover + '")' : '';
      cover.innerHTML = track.cover ? '' : mw.icon('note');
    }
    if (title) title.textContent = track.title;
    mw.state.hooks.playerAi?.(track);
    mw.state.hooks.paintCsr?.(title,track);
    if (artist) artist.textContent = track.artist || 'Неизвестный исполнитель';
    if (like) {
      like.classList.toggle('is-active', mw.isFavorite(track));
      like.innerHTML = mw.isFavorite(track) ? mw.icon('heartFill') : mw.icon('heart');
    }
    if (dislike) dislike.classList.toggle('is-active', mw.isDisliked(track));
    const sideTitle = mw.$('#side-now-title');
    const sideArtist = mw.$('#side-now-artist');
    if (sideTitle) sideTitle.textContent = track.title;
    mw.state.hooks.paintCsr?.(sideTitle,track);
    if (sideArtist) sideArtist.textContent = track.artist || 'Неизвестный исполнитель';
  }

  function syncCurrentRow(forcePlaying) {
    const id = mw.state.current && String(mw.state.current.id);
    mw.$$('#view .track-row[data-track-id]').forEach((row) => {
      const isCurrent = Boolean(id) && String(row.dataset.trackId) === id;
      const isPlaying = isCurrent && (forcePlaying === undefined ? !mw.audio.paused : Boolean(forcePlaying));
      row.classList.toggle('is-current', isCurrent);
      row.classList.toggle('is-playing', isPlaying);
      row.setAttribute('aria-current', isCurrent ? 'true' : 'false');
      const title = row.querySelector('.row-title');
      if (title) title.classList.toggle('is-current', isCurrent);
      const play = row.querySelector('.row-play');
      if (play) play.innerHTML = isPlaying ? mw.icon('pause') : mw.icon('play');
    });
  }

  return { updatePlaybackButtons, setPlayingUi, updatePlayer, syncCurrentRow };
};
