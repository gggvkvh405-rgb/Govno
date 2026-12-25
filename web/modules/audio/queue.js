'use strict';

window.byazenModules.createAudioQueue = function createAudioQueue(mw) {
  function setQueue(track, list, keepOrder) {
    if (list === mw.state.openMix?.tracks) keepOrder = true;
    if (list !== mw.state.queue) mw.state.waveQueue = list === mw.state.myWave;
    const source = Array.isArray(list) ? list.filter((item) => item && item.id) : [];
    mw.state.queueSource = source.slice();
    let ordered = source.slice();
    if (mw.state.settings.hideAiMusic) ordered = ordered.filter(t=>String(t.id)===String(track.id) || !mw.state.hooks.isAi(t));
    if (!keepOrder && mw.state.settings.shuffle && ordered.length > 2) {
      for (let i = ordered.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = ordered[i];
        ordered[i] = ordered[j];
        ordered[j] = temp;
      }
    }
    const index = ordered.findIndex((item) => String(item.id) === String(track.id));
    mw.state.queue = ordered;
    mw.state.queueIndex = index >= 0 ? index : 0;
    if (!ordered.length) {
      mw.state.queue = [track];
      mw.state.queueSource = [track];
      mw.state.queueIndex = 0;
    }
    // Сохраняем уже полученные потоки для треков, которые остались в новой очереди:
    // это убирает повторный запрос и щелчок при кроссфейде.
    const allowed = new Set(mw.state.queue.map((item) => String(item.id)));
    for (const key of Array.from(mw.state.preloadedMap.keys())) {
      if (!allowed.has(key)) mw.state.preloadedMap.delete(key);
    }
    if (mw.state.preloaded && !allowed.has(String(mw.state.preloaded.id))) mw.state.preloaded = null;
  }

  function savePlayback() {
    try {
      localStorage.setItem('byazen:playback', JSON.stringify({
        current: mw.state.current,
        waveQueue: mw.state.waveQueue,
        waveSeed: mw.state.waveQueue ? mw.state.waveSeed : null,
        waveFormat: 3,
        queue: mw.state.queue.slice(0, 1000),
        queueIndex: mw.state.queueIndex,
        position: Math.round(mw.audio.currentTime * 1000),
        savedAt: Date.now(),
      }));
    } catch (_) {}
  }

  async function restorePlayback() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem('byazen:playback') || 'null'); } catch (_) {}
    if (/^s[pc]_/.test(saved?.current?.id))return;
    if (!saved || !saved.current || !Array.isArray(saved.queue) || !saved.queue.length) return;
    mw.state.waveQueue = !!saved.waveQueue;
    mw.state.waveSeed = saved.waveSeed || null;
    mw.state.queue = saved.queue.filter((track) => track && track.id);
    if (mw.state.waveSeed) mw.state.myWave=mw.state.queue.slice();
    mw.state.queueSource = mw.state.queue.slice();
    mw.state.queueIndex = Math.min(Math.max(0, Number(saved.queueIndex) || 0), mw.state.queue.length - 1);
    mw.state.current = mw.state.queue[mw.state.queueIndex] || saved.current;
    // Keep playback position, but replace the old randomly mixed wave tail once.
    if(mw.state.waveQueue && !mw.state.waveSeed && saved.waveFormat!==3){
      const next=mw.state.myWave.filter(t=>String(t.id)!==String(mw.state.current.id));
      mw.state.queue=[mw.state.current,...next];
      mw.state.queueSource=mw.state.queue.slice();
      mw.state.queueIndex=0;
    }
    mw.updatePlayer(mw.state.current);
    mw.syncCurrentRow(false);
    if (mw.coverThemeMode(mw.state.settings.coverTheme) !== 'off' && mw.state.hooks.coverPalette) mw.state.hooks.coverPalette(mw.state.current);
    const position = Math.max(0, Number(saved.position) || 0);
    try {
      const restoring=mw.playRequest;
        const source=await mw.resolveAudioSource(mw.state.current);
      if(restoring!==mw.playRequest)return;
      mw.audio.src = source;
      await new Promise((resolve) => {
        if (mw.audio.readyState >= 1) return resolve();
        mw.audio.addEventListener('loadedmetadata', resolve, { once: true });
        setTimeout(resolve, 4000);
      });
      if (position > 0 && mw.audio.duration && position / 1000 < mw.audio.duration - 2) mw.audio.currentTime = position / 1000;
      mw.applyAudioSettings();
      if (mw.state.settings.autostart && restoring===mw.playRequest) {
        await mw.audio.play();
        mw.notifyTrack(true);
      }
    } catch (_) {}
  }

  return { setQueue, savePlayback, restorePlayback };
};
