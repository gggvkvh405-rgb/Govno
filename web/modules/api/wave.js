'use strict';

window.byazenModules.createApiWave = function createApiWave(mw) {
  async function loadHome() {
    if (!mw.state.authed && !mw.state.guest) return;
    if (mw.state.loadingHome) return;
    const revision = ++mw.state.waveRevision;
    mw.state.loadingHome = true;
    mw.state.waveVisible = 100;
    mw.state.waveAutoLoadNextAt = 0;
    mw.state.waveAutoLoadFailures = 0;
    // Не перерисовываем страницу целиком перед загрузкой: обновляем только
    // подпись, чтобы не было заметного мигания.
    if (mw.state.view === 'home') {
      const subtitle = mw.view.querySelector('.wave-page .page-subtitle');
      if (subtitle) subtitle.textContent = 'Подбираю треки…';
    }
    try {
      const tracks=await mw.state.hooks.requestWaveBatch(false,revision);
      if (revision !== mw.state.waveRevision) return;
      mw.state.waveSeed=null;
      mw.state.myWave=tracks;
    } catch (_) {}
    if (revision !== mw.state.waveRevision) return;
    mw.state.loadingHome = false;
    mw.state.desktopLoaded = true;
    if (mw.state.view !== 'home') return;
    if (mw.$('#home-player') && mw.state.current) mw.updateHomeList();
    else mw.renderHome();
  }

  async function loadMoreWave() {
    if ((!mw.state.authed && !mw.state.guest) || mw.state.loadingHome || mw.state.waveAutoLoadInFlight || mw.state.waveMoreLoading) return;
    const revision = mw.state.waveRevision;
    mw.state.waveMoreLoading = true;
    try {
      const tracks=await mw.nextWavePage(revision);
      if (revision !== mw.state.waveRevision) return;
      if (tracks.length) {
        const known = new Set(mw.state.myWave.map((track) => String(track.id)));
        const knownQueue = new Set(mw.state.queue.map((track) => String(track.id)));
        const currentId = String(mw.state.current && mw.state.current.id || '');
        const isWaveQueue = mw.state.waveQueue;
        let added = 0;
        for (const track of tracks) {
          const id = String(track && track.id);
          if (!id || known.has(id)) continue;
          known.add(id);
          mw.state.myWave.push(track);
          if (isWaveQueue && !knownQueue.has(id)) {
            knownQueue.add(id);
            mw.state.queue.push(track);
            mw.state.queueSource.push(track);
          }
          added += 1;
        }
        if (added) {
          mw.toast('Волна продолжена: +' + added + ' треков');
          if (isWaveQueue) mw.preloadNextTrack().catch(() => {});
        } else {
          mw.toast('Новые треки не найдены — попробуйте ещё раз');
        }
      } else mw.toast('Новые треки не найдены — попробуйте ещё раз');
    } catch (error) {
      mw.toast(error.message || 'Не удалось продолжить волну', true);
    } finally {
      mw.state.waveMoreLoading = false;
      if (mw.state.view === 'home' && mw.$('#home-track-list')) mw.updateHomeList();
      else mw.renderCurrentView();
    }
  }

  function autoAppendWaveMoreIfNeeded() {
    if (mw.extendingWave) return mw.extendingWave;
    mw.extendingWave=extendWave().finally(()=>{mw.extendingWave=null;});
    return mw.extendingWave;
  }

  async function extendWave() {
    if (mw.state.loadingHome) return;
    if ((!mw.state.authed && !mw.state.guest) || mw.state.waveAutoLoadInFlight || mw.state.waveMoreLoading) return;
    if (Date.now() < mw.state.waveAutoLoadNextAt) return;
    const currentId = String(mw.state.current && mw.state.current.id || '');
    if (!mw.state.waveQueue) return;
    const revision = mw.state.waveRevision;
    const length = mw.state.queue.length;
    // Догружаем заранее, а не только на предпоследнем треке.
    if (length >= 2 && mw.state.queueIndex < length - 8) return;
    mw.state.waveAutoLoadInFlight = true;
    const fail = () => {
      mw.state.waveAutoLoadFailures += 1;
      mw.state.waveAutoLoadNextAt = Date.now() + Math.min(60000, 3000 * Math.pow(2, Math.min(mw.state.waveAutoLoadFailures, 4)));
    };
    try {
      const tracks=await mw.nextWavePage(revision);
      if (!mw.state.waveQueue || revision !== mw.state.waveRevision) return;
      if (!tracks.length) { fail(); return; }
      const knownWave = new Set(mw.state.myWave.map((track) => String(track.id)));
      const knownQueue = new Set(mw.state.queue.map((track) => String(track.id)));
      const added = [];
      for (const track of tracks) {
        const id = String(track && track.id);
        if (!id || knownWave.has(id)) continue;
        knownWave.add(id);
        added.push(track);
        if (!knownQueue.has(id)) {
          knownQueue.add(id);
          mw.state.queue.push(track);
          mw.state.queueSource.push(track);
        }
      }
      if (!added.length) { fail(); return; }
      mw.state.myWave.push(...added);
      mw.state.hooks.refreshDrawer();
      mw.state.waveAutoLoadFailures = 0;
      mw.state.waveAutoLoadNextAt = Date.now() + 2000;
      if (mw.state.view === 'queue') mw.renderCurrentView();
      mw.preloadNextTrack().catch(() => {});
    } catch (_) { fail(); }
    finally { mw.state.waveAutoLoadInFlight = false; }
  }

  return { loadHome, loadMoreWave, autoAppendWaveMoreIfNeeded };
};
