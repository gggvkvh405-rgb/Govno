'use strict';

window.byazenModules.createApiSeedWave = function createApiSeedWave(mw) {
  async function seedPage(seed, append) {
    const known = append ? [...mw.state.myWave,...mw.state.queue] : [];
    const key = t => [t.artist,t.title].join('|').toLowerCase().trim();
    const seen = new Set([seed.id,...known.map(t=>String(t.id))]);
    const recordings = new Set(known.map(key));
    if (seed.recording) recordings.add(seed.recording);
    const tracks = [];
    function collect(list) {
      for (const t of list || []) {
        const id=String(t?.id || '');
        if (!id || seen.has(id) || recordings.has(key(t)) || t.available===false ||
            mw.isDisliked(t) || (mw.state.settings.hideAiMusic && mw.state.hooks.isAi(t))) continue;
        seen.add(id); recordings.add(key(t)); tracks.push(t);
      }
    }
    for (let page=0;page<2 && !tracks.length;page++) {
      const result = await mw.api.getWaveSeed({...seed,queue:[...seen].slice(-300)}).catch(()=>null);
      if (!result?.ok) {
        if (!seed.session) break;
        seed.session=null; continue;
      }
      seed.session=result.session;
      collect(result.tracks);
    }
    if (seed.type==='track' && tracks.length<5) {
      const similar=await mw.api.getSimilarTracks(seed.id).catch(()=>null);
      if (similar?.ok) collect(similar.value);
    }
    return tracks;
  }

  function nextWavePage(revision) {
    return mw.state.waveSeed ? seedPage(mw.state.waveSeed,true) : mw.state.hooks.requestWaveBatch(true,revision);
  }

  async function startSeedWave(type, id, source) {
    if (!id) return;
    const token=++mw.seedRequest, revision=mw.state.waveRevision;
    const track=type==='track' ? source || [mw.state.current,...mw.state.likes,...mw.state.queue,...mw.state.history].find(t=>String(t?.id)===String(id)) : null;
    const seed={type,id:String(id),title:track?.title,artist:track?.artist,
      recording:track ? [track.artist,track.title].join('|').toLowerCase().trim() : ''};
    mw.toast(type==='artist' ? 'Собираю волну по исполнителю…' : 'Собираю волну по треку…');
    const tracks=await seedPage(seed,false);
    if (token!==mw.seedRequest || revision!==mw.state.waveRevision) return;
    if (!tracks.length) {mw.toast('Не удалось собрать волну',true);return;}
    mw.state.waveSeed=seed;
    mw.state.waveAutoLoadFailures=mw.state.waveAutoLoadNextAt=0;
    mw.state.waveRevision++;
    mw.state.loadingHome = false;
    mw.state.myWave = tracks.slice();
    mw.state.waveVisible = Math.min(mw.state.myWave.length, Math.max(5, mw.state.waveVisible || 5));
    mw.setQueue(tracks[0], mw.state.myWave);
    if (mw.state.view !== 'home') mw.switchView('home'); else mw.renderHome();
    await mw.playTrack(tracks[0], mw.state.myWave, {silent:true,force:true,keepOrder:true});
    mw.toast(type === 'artist' ? 'Волна по исполнителю включена' : 'Волна по треку включена');
  }

  return { nextWavePage, startSeedWave };
};
