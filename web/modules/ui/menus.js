'use strict';

window.byazenModules.createUiMenus = function createUiMenus(mw) {
  function menu(anchor, options) {
    mw.popup.replaceChildren();
    for (const [label, run] of options) {
      const b = document.createElement('button');
      b.textContent = label;
      b.onclick = () => { mw.popup.hidePopover(); run(); };
      mw.popup.append(b);
    }
    mw.popup.showPopover();
    const rect = anchor.getBoundingClientRect();
    mw.popup.style.left = Math.max(8,Math.min(rect.left,innerWidth-mw.popup.offsetWidth-8))+'px';
    mw.popup.style.top = (rect.bottom + mw.popup.offsetHeight + 14 < innerHeight ? rect.bottom + 6 : Math.max(8,rect.top-mw.popup.offsetHeight-6))+'px';
    mw.popup.firstChild.focus();
  }

  function playWave() {
    if (mw.state.waveQueue && mw.state.current && mw.app.audio.src) {
      if (mw.app.audio.ended) mw.app.playNext(1,'manual');
      else mw.app.togglePlayPause();
      return;
    }
    mw.hooks.startPersonalWave();
  }

  function trackMenu(anchor,t) {
    const options = [
      ['Включить следующим', () => {
        if (!mw.state.current) return mw.playTrack(t,[t]);
        if (String(mw.state.current.id) === String(t.id)) return mw.toast('Трек уже играет');
        const list = mw.state.queue.filter(item => String(item.id) !== String(t.id));
        list.splice(list.findIndex(item => String(item.id) === String(mw.state.current.id))+1, 0, t);
        const wave = mw.state.waveQueue;
        mw.app.setQueue(mw.state.current,list,true);
        mw.state.waveQueue = wave;
        mw.app.savePlayback();
        mw.refreshDrawer();
        mw.toast('Трек добавлен в очередь');
      }],
      ['Волна по треку', () => mw.app.startSeedWave('track',t.id,t)],
      [mw.app.isFavorite(t) ? 'Убрать из любимого' : 'В любимое', () => mw.app.toggleFavorite(t)],
      ['Скачать', () => mw.app.downloadTrack(t)]
    ];
    if (t.artistId) options.push(['Исполнитель',()=>mw.hooks.openArtist(t.artistId)]);
    if (t.albumId) options.push(['Открыть альбом',()=>mw.hooks.openAlbum(t.albumId)]);
    if (t.albumId) options.push(['Скопировать ссылку', () => mw.api.copyText('https://music.yandex.ru/album/'+t.albumId+'/track/'+t.id)]);
    menu(anchor,options);
  }

  function waveActions(btn) {
      const options = [['Обновить рекомендации', async () => {
        if (mw.state.loadingHome) return;
        await mw.api.resetWaveSession();
        mw.state.waveQueue = false;
        await mw.app.loadHome();
      }]];
      if (mw.state.current && !mw.state.current.localPath) options.push(['Волна по текущему треку',()=>mw.app.startSeedWave('track',mw.state.current.id)]);
      if (mw.state.likes.length) options.push(['Волна по любимому треку', () => mw.app.startSeedWave('track',mw.state.likes[Math.floor(Math.random()*mw.state.likes.length)].id)]);
      options.push(['Перемешать рекомендации', () => {
        if (!mw.state.myWave.length) return;
        mw.state.myWave = mw.state.myWave.slice();
        for (let i=mw.state.myWave.length-1;i>0;i--) {
          const j = Math.floor(Math.random()*(i+1));
          [mw.state.myWave[i],mw.state.myWave[j]] = [mw.state.myWave[j],mw.state.myWave[i]];
        }
        mw.desktopHome();
        mw.playTrack(mw.state.myWave[0],mw.state.myWave,{force:true,keepOrder:true});
      }]);
      menu(btn, options);
  }

  return { menu, playWave, trackMenu, waveActions };
};
