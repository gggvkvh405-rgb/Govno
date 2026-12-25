'use strict';

window.byazenModules.createAudioSources = function createAudioSources(mw) {
  function notifyTrack(playing) {
    if (playing && !mw.audio.paused) mw.state.hooks.recordPlay(mw.state.current);
    mw.state.hooks.refreshDrawer();
    if (mw.state.hooks.trackChange) mw.state.hooks.trackChange(mw.state.current, playing);
    if (mw.api.discordUpdate) {
      mw.api.discordUpdate({
        track: mw.state.current,
        playing,
        position: mw.audio.currentTime * 1000,
      }).catch(() => {});
    }
  }

  function resetPrimedAudio() {
    mw.state.audioNextReadyId = null;
    mw.state.preloadedMap.clear();
  }

  async function loadCensorMap() {
    if (!mw.api.censorMap) return;
    try {
      const result = await mw.api.censorMap();
      if (!result?.ok || !mw.state.authed) return;
      mw.state.censorMap = result.value || {};
      mw.state.censorIds = new Set(Object.keys(mw.state.censorMap));
      resetPrimedAudio();
      mw.state.hooks.syncCsr?.();reportMatches();
    } finally { mw.state.censorReady = true; }
  }

  function reportMatches(){
    const node=mw.$('#csr-count');
    if(!node)return;
    const matches=mw.state.authed && !mw.state.guest ? mw.state.likes.reduce((n,t)=>n+(replacementUrl(t)?1:0),0):0;
    node.textContent=matches?' · Найдено замен: '+matches:'';
  }

  function replacementUrl(track) {
    if(!track || !mw.state.authed || mw.state.guest || mw.state.settings.censorBypass===false)return '';
    const key = String(track.id).split(':')[0];
    const custom = (mw.state.settings.censorReplacements || {})[key] || (mw.state.settings.censorReplacements || {})[String(track.id)];
    if (typeof custom === 'string' && /^https?:\/\//i.test(custom)) return custom;
    const url = mw.state.censorMap[key] || mw.state.censorMap[String(track.id)];
    return typeof url==='string' && /^https?:\/\//i.test(url) ? url : '';
  }

  async function resolveAudioSource(track, originalOnly=false) {
    if(!originalOnly && mw.state.authed && !mw.state.censorReady && mw.censorLoading && mw.state.settings.censorBypass!==false && !replacementUrl(track)){
      await Promise.race([mw.censorLoading,new Promise(resolve=>setTimeout(resolve,900))]);
    }
    const replacement=!originalOnly && replacementUrl(track);
    if(replacement)return replacement;
    if (track.localPath && (mw.state.guest || mw.state.settings.preferLocalFiles !== false)) {
      const result = await mw.api.getLocalAudio(track.localPath);
      if (!result.ok) throw new Error(result.error || 'Не удалось открыть файл');
      return result.audio.dataUrl;
    }
    const key = String(track.id);
    if (mw.state.preloadPending.has(key)) {
      await mw.state.preloadPending.get(key).catch(() => null);
    }
    const cached = mw.state.preloadedMap.get(key);
    if (cached) {
      mw.state.preloadedMap.delete(String(track.id));
      return cached;
    }
    if (mw.state.preloaded && String(mw.state.preloaded.id) === String(track.id)) {
      const url = mw.state.preloaded.url;
      mw.state.preloaded = null;
      return url;
    }
    const result = await mw.api.getStream({ trackId: track.id, quality: mw.state.settings.quality || 'hq' });
    if (!result.ok) throw new Error(result.error || 'Не удалось включить трек');
    if (result.preview) {
      // Если без подписки Яндекс отдал превью — незаметно ищем полный локальный файл на ПК.
      if (mw.state.settings.preferLocalFiles !== false && mw.api.findLocalTrack) {
        try {
          const found = await mw.api.findLocalTrack({ title: track.title, artist: track.artist });
          if (found && found.ok && found.localPath) {
            const local = await mw.api.getLocalAudio(found.localPath);
            if (local && local.ok && local.audio && local.audio.dataUrl) {
              track.localPath = found.localPath;
              return local.audio.dataUrl;
            }
          }
        } catch (_) {}
      }
      const key = String(track.id);
      if (!mw.state.previewNotified.has(key)) {
        mw.state.previewNotified.add(key);
        mw.toast('Гостевой режим: доступно только превью. Войдите в аккаунт для полного трека.');
      }
    }
    return result.stream.url;
  }

  function primeAudioNext(id, url) {
    // Во время кроссфейда в запасной деке плавно затухает уходящий трек —
    // трогать её нельзя, иначе конец песни резко обрежется.
    if (mw.state.crossfading) return;
    const queue=mw.state.queue;
    if (String(queue[(mw.state.queueIndex+1)%queue.length]?.id)!==String(id)) return;
    if (!url || (mw.state.audioNextReadyId === String(id) && mw.audioNext.src === url)) return;
    mw.audioNext.pause();
    mw.audioNext.removeAttribute('src');
    mw.audioNext.src = url;
    mw.audioNext.preload = 'auto';
    mw.audioNext.load();
    mw.audioNext.currentTime = 0;
    mw.setNextOutputVolume(mw.currentVolume());
    mw.state.audioNextReadyId = String(id);
  }

  async function preloadNextTrack() {
    if (!mw.state.queue.length || !mw.state.current) return;
    const isWave = mw.state.waveQueue;
    if (!isWave && mw.state.settings.preloadNext === false) return;
    const count = isWave && !mw.state.settings.memorySaver ? 5 : 1;
    const start = mw.state.queueIndex + 1;
    const next = mw.state.queue[start % mw.state.queue.length];
    const jobs = [];
    for (let offset = 0; offset < count && jobs.length < count; offset += 1) {
      const track = mw.state.queue[(start + offset) % mw.state.queue.length];
      if (!track || track.localPath || /^s[pc]_/.test(track.id) || String(track.id) === String(mw.state.current.id)) continue;
      const key = String(track.id);
      const shouldPrime = Boolean(next && String(next.id) === key);
      const preferred=replacementUrl(track);
      if(preferred){
        if(shouldPrime)primeAudioNext(key,preferred);
        continue;
      }
      if (mw.state.preloadedMap.has(key)) {
        if (shouldPrime) primeAudioNext(key, mw.state.preloadedMap.get(key));
        continue;
      }
      if (mw.state.preloadPending.has(key)) {
        jobs.push(mw.state.preloadPending.get(key).then((url) => {
          if (url && shouldPrime) primeAudioNext(key, url);
        }).catch(() => {}));
        continue;
      }
      const job = (async () => {
        try {
          const result = await mw.api.getStream({ trackId: track.id, quality: mw.state.settings.quality || 'hq' });
          if (result.ok) {
            mw.state.preloadedMap.set(key, result.stream.url);
            if (shouldPrime) primeAudioNext(key, result.stream.url);
            return result.stream.url;
          }
        } catch (_) {}
        return null;
      })();
      mw.state.preloadPending.set(key, job);
      jobs.push(job.finally(() => {
        if (mw.state.preloadPending.get(key) === job) mw.state.preloadPending.delete(key);
      }));
    }
    await Promise.all(jobs);
    const allowed = new Set(mw.state.queue.map((item) => String(item.id)));
    for (const key of Array.from(mw.state.preloadedMap.keys())) {
      if (!allowed.has(key)) mw.state.preloadedMap.delete(key);
    }
    while (mw.state.preloadedMap.size > (mw.state.settings.memorySaver ? 2 : 12)) {
      const oldest = mw.state.preloadedMap.keys().next().value;
      mw.state.preloadedMap.delete(oldest);
    }
  }

  return { notifyTrack, resetPrimedAudio, loadCensorMap, reportMatches, replacementUrl, resolveAudioSource, preloadNextTrack };
};
