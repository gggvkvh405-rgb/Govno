'use strict';

window.byazenModules.createApiActions = function createApiActions(mw) {
  async function downloadTrack(track) {
    if (!track || !track.id) return;
    if (!mw.state.authed && !mw.state.guest) { mw.toast('Сначала войдите в аккаунт или включите гостевой режим', true); return; }
    if(mw.state.guest)return mw.toast(track.localPath?'Файл уже на устройстве':'Для треков Audius доступно потоковое воспроизведение');
    mw.toast('Скачиваю «'+track.title+'»…');
    const result = await mw.api.download({
      trackId: track.id,
      title: track.title,
      artists: track.artists,
      album: track.album,
      year: track.year,
      trackNumber: track.trackNumber,
      cover: track.cover,
      quality: mw.state.settings.quality || 'hq',
    });
    if (result.ok) {
      mw.toast('Сохранено: ' + result.path);
      await mw.refreshDownloads();
    } else {
      mw.toast(result.error || 'Не удалось скачать трек', true);
    }
  }

  function scheduleLikesRefresh() {
    if (!mw.state.authed) return;
    mw.state.likesRefreshTimer = mw.debounce(mw.state.likesRefreshTimer, () => { mw.state.likesRefreshTimer = null; mw.loadLikes(); }, 350);
  }

  function applyLocalLike(track, name, remove) {
    if (name !== 'likes') return;
    const id = String(track.id);
    const index = mw.state.likes.findIndex((item) => String(item.id) === id);
    if (remove && index >= 0) mw.state.likes.splice(index, 1);
    else if (!remove && index < 0) mw.state.likes.unshift(track);
  }

  function refreshLikeButtons(track) {
    if (!track) return;
    const id = String(track.id);
    const active = mw.isFavorite(track);
    mw.$$('#view .track-row[data-track-id], #view .track-card[data-track-id]').forEach((row) => {
      if (String(row.dataset.trackId) !== id) return;
      const button = row.querySelector('[data-action="like"]');
      if (!button) return;
      button.classList.toggle('is-active', active);
      button.innerHTML = active ? mw.icon('heartFill') : mw.icon('heart');
    });
    const fsLike = mw.$('#fs-like');
    if (fsLike) fsLike.classList.toggle('is-on', active);
  }

  function toggleFavorite(track, bucket) {
    if(String(track?.id).startsWith('sc_')){
      mw.updatePlayer(mw.state.current);
      refreshLikeButtons(track);
      return;
    }
    if (!track) return;
    const id = String(track.id);
    const name = bucket === 'dislikes' ? 'dislikes' : 'likes';
    const key = id + ':' + name;
    const remove = mw.state.favorites.has(key) || (name === 'likes' && mw.state.favorites.has(id));
    mw.state.favorites.delete(key);
    if (name === 'likes') mw.state.favorites.delete(id);
    if (!remove) mw.state.favorites.add(key);
    mw.saveFavorites();
    if(mw.state.guest){
      const other=name==='likes'?'dislikes':'likes';
      if(!remove)mw.state.favorites.delete(id+':'+other);
      for(const bucket of ['likes','dislikes']){
        if(bucket===other && remove)continue;
        const rows=bucket==='likes'?mw.state.likes:mw.state.library.dislikes;
        const index=rows.findIndex(t=>String(t.id)===id);
        if(index>=0)rows.splice(index,1);
        if(bucket===name&&!remove)rows.unshift(track);
      }
      mw.state.library.tracks=mw.state.likes;
      try{localStorage.setItem('ByAzen:guestVotes',JSON.stringify({likes:mw.state.likes,dislikes:mw.state.library.dislikes}))}
      catch{mw.toast('Не удалось сохранить оценки на устройстве',true)}
      if(mw.state.waveQueue&&!mw.state.waveSeed){mw.resetPrimedAudio();mw.state.hooks.reorderGuestWave()}
      else if(!mw.state.waveSeed&&!mw.state.loadingHome)mw.loadHome();
    }else applyLocalLike(track, name, remove);
    mw.updatePlayer(mw.state.current);
    const listView = ['likes', 'dislikes', 'library'].includes(mw.state.view);
    if (listView) mw.renderCurrentView();
    else refreshLikeButtons(track);
    scheduleLikesRefresh();
    if (mw.state.authed && mw.api.setLike) {
      mw.api.setLike({ trackId: id, bucket: name, remove }).then((result) => {
        if (!result || !result.ok) {
          if (remove) mw.state.favorites.add(id + ':' + name);
          else if(name!=='dislikes') mw.state.favorites.delete(id + ':' + name);
          mw.saveFavorites();
          scheduleLikesRefresh();
          mw.updatePlayer(mw.state.current);
          if (listView) mw.renderCurrentView();
          else refreshLikeButtons(track);
          mw.toast((result && result.error) || 'Не удалось сохранить оценку', true);
        }
      }).catch(() => {});
    }
  }

  function toggleDislike(track) {
    if (!track) return;
    const id=String(track.id).split(':')[0];
    const remove=mw.isDisliked(track);
    if(remove&&!id.startsWith("sc_")){mw.state.remoteBans?.delete(id);mw.state.favorites.add(id+':dislikes')}
    toggleFavorite({...track,id}, 'dislikes');
    if(remove)return;
    const matches=t=>t && String(t.id).split(':')[0]===id;
    const playing=matches(mw.state.current);
    mw.state.myWave=mw.state.myWave.filter(t=>!matches(t));
    mw.resetPrimedAudio();
    function prune(){
      if(!mw.isDisliked(track))return;
      const index=mw.state.queueIndex;
      mw.state.queueIndex=mw.state.queue.slice(0,index+1).filter(t=>!matches(t)).length-1;
      mw.state.queue=mw.state.queue.filter(t=>!matches(t));
    }
    if(playing){
      mw.audio.pause();
      mw.playNext(1,'dislike').finally(prune);
    }else prune();
  }

  return { downloadTrack, toggleFavorite, toggleDislike };
};
