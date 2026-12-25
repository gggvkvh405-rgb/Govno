'use strict';

window.byazenModules.createApiHistory = function createApiHistory(mw) {
  function read(name, fallback) {
    return window.byazenUtils.readStored(mw.keyFor(name), fallback);
  }

  function save(name, value) {
    window.byazenUtils.writeStored(mw.keyFor(name), value, () => mw.toast('Нет места для сохранения настроек', true));
  }

  function resetDesktop() {
    mw.radio = read('radio',{variety:'balanced',genre:''});
    mw.played = read('wavePlayed',[]).filter(Array.isArray);
    mw.offered = read('waveOffers',[]).filter(Array.isArray);
    mw.pins = read('pins',[]);
    mw.queries = read('queries',[]);
    mw.collectionView = read('collectionView','grid');
    mw.likeSort = read('likesSort','default');
    mw.state.history = mw.state.authed || mw.state.guest ? read('recent',[]) : [];
    mw.initialWave = null;
    mw.librarySort = 'default';
    mw.state.searchResults = [];
    mw.state.searchExtra = null;
    mw.state.searchQuery = mw.search.value = mw.libraryFilter = '';
    mw.state.loadingSearch = false;
    mw.state.waveRevision = (mw.state.waveRevision || 0)+1;
    mw.discovery = null;
    mw.rawWave = [];
    mw.state.waveSeed=null;
    mw.state.myWave = [];
    mw.state.loadingHome = false;
    mw.state.desktopLoaded = false;
    mw.state.waveQueue = false;
    mw.state.likes = [];
    mw.state.loadingLikes = false;
    mw.state.libraryTab = 'tracks';
    mw.state.libraryMenuOpen = false;
    mw.state.likesFilter = '';
    mw.state.catalogItem = mw.state.artistPage = null;
    mw.state.catalogTracks = [];
    mw.closeDrawer();
  }

  function recordPlay(track) {
    if (!track?.id || mw.same(mw.state.history[0],track)) return;
    if (!track.localPath) {
      const [id,name]=mw.recentKey(track);
      mw.played=[[id,name],...mw.played.filter(pair=>pair[0]!==id && pair[1]!==name)].slice(0,300);
      save('wavePlayed',mw.played);
    }
    mw.state.history = [track,...mw.state.history.filter(item=>!mw.same(item,track) && mw.trackName(item)!==mw.trackName(track))].slice(0,80);
    if (mw.state.authed || mw.state.guest) save('recent',mw.state.history.filter(t=>!t.localPath || mw.hooks.deviceTrack).map(t=>({
      localPath:mw.hooks.deviceTrack ? t.localPath : undefined,
      id:t.id, artist:t.artist, title:t.title, artistId:t.artistId, artistsIds:t.artistsIds,
      artists:t.artists, album:t.album, albumId:t.albumId, duration:t.duration, genre:t.genre,
      cover:/^https:/.test(t.cover) ? t.cover : '', explicit:t.explicit, ai:t.ai
    })));
    refreshRecent();
  }

  function refreshRecent() {
    const host = mw.$('#recent-shelf');
    if (!host) return;
    host.hidden = !mw.state.history.length;
    host.innerHTML = `<div class="desk-head"><h2>Недавно <em>слушали</em></h2>
      <button class="route" data-desk="history" title="Вся история">${mw.icon('forward')}</button></div>
      <div class="recent-strip">${mw.state.history.slice(0,12).map(t=>{
        const safe = mw.hooks.trackPolicy(t);
        return `<button data-action="play" data-list="history" data-track-id="${mw.attr(t.id)}">
          <span style="${mw.coverStyle(t.cover)}">${mw.icon('play')}</span>
          ${mw.hooks.csrTitle(t)}<small>${mw.esc(safe.artist)}</small></button>`;
      }).join('')}</div>`;
  }

  return { read, save, resetDesktop, recordPlay, refreshRecent };
};
