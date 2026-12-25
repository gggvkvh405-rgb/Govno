'use strict';

window.byazenModules.createApiRadio = function createApiRadio(mw) {
  function rememberWave(list) {
    const keys = list.slice(0,20).map(mw.recentKey);
    const ids = new Set(keys.map(k=>k[0]));
    mw.offered = keys.concat(mw.offered.filter(k=>!ids.has(k[0]))).slice(0,140);
    mw.save('waveOffers',mw.offered);
  }

  function waveBatch(source, append=false, prefs=mw.radio) {
    const target = append ? 16 : 24;
    const liked = new Set(), heard = new Set(), taken = new Set();
    const seenAt = new Map();
    const add = (set,t) => { if (t?.id) {set.add(mw.identity(t));set.add(mw.recording(t));} };
    for (const t of mw.state.likes) add(liked,t);
    for (const key of mw.state.favorites) if(key.endsWith(':dislikes'))taken.add(key.split(':')[0]);
    for (const t of mw.state.history.slice(0,40)) add(heard,t);
    for (const [id,name] of mw.played.slice(0,40)) {heard.add(id);heard.add(name);}
    for (let i=0;i<mw.offered.length;i++) {
      for (const key of mw.offered[i]) if (!seenAt.has(key)) seenAt.set(key,i);
    }
    add(taken,mw.state.current);
    if (append) for (const t of mw.state.myWave.concat(mw.state.queue)) add(taken,t);
    const newSongs=[], favorites=[];
    function collect(t) {
      if (!t?.id || !mw.matchesGenre(t,prefs) || t.available===false || mw.app.isDisliked(t) ||
          (mw.state.settings.hideAiMusic && mw.hooks.isAi(t))) return;
      const id=mw.identity(t), name=mw.recording(t);
      if (taken.has(id) || taken.has(name)) return;
      const known=liked.has(id) || liked.has(name) || mw.state.favorites.has(id) || mw.state.favorites.has(id+':likes');
      const recent=heard.has(id)||heard.has(name);
      if ((known && prefs.variety==='fresh') || (recent && !known && !mw.state.guest)) return;
      taken.add(id);taken.add(name);
      const age=Math.min(seenAt.get(id) ?? Infinity,seenAt.get(name) ?? Infinity);
      const score=(recent?1000:0)+(Number.isFinite(age)?141-age:0);
      (known ? favorites : newSongs).push({t,score,artist:mw.artistOf(t)});
    }
    source.forEach(collect);
    // Only borrow likes related to the current station page. A genre alone is too broad.
    if(prefs.variety!=='fresh' && mw.state.likes.length){
      const anchors=source.filter(t=>t?.id && mw.matchesGenre(t,prefs) && t.available!==false && !mw.app.isDisliked(t)).slice(0,24);
      const tags=t=>{
        const artist=mw.artistOf(t), genre=mw.genreKey(t.genre), mood=mw.genreKey(t.mood), album=mw.genreKey(t.album);
        return [artist && album && artist+'|album|'+album, artist && genre && artist+'|genre|'+genre,
          genre && mood && genre+'|mood|'+mood];
      };
      const related=new Map();
      anchors.forEach((t,i)=>tags(t).forEach((tag,k)=>{
        if(tag && !related.has(tag))related.set(tag,{rank:i+k*24,mood:mw.genreKey(t.mood),genre:mw.genreKey(t.genre)});
      }));
      for(const t of mw.state.likes){
        if(!t?.id || taken.has(mw.identity(t)) || heard.has(mw.identity(t)) || heard.has(mw.recording(t)))continue;
        const match=tags(t).map(tag=>related.get(tag)).find(a=>a &&
          (!a.mood || !t.mood || a.mood===mw.genreKey(t.mood)) && (!a.genre || !t.genre || a.genre===mw.genreKey(t.genre)));
        if(!match)continue;
        const before=favorites.length;
        collect(t);
        if(favorites.length>before){
          const item=favorites.at(-1);
          item.score+=10+match.rank;
          item.supplement=true;
        }
      }
    }
    // Stable sort preserves station ranking among previously unseen tracks.
    for (const group of [newSongs,favorites]) group.sort((a,b)=>a.score-b.score);
    // Do not turn a single artist match into a run of their entire catalogue.
    const extraArtists=new Set();
    let keep=0;
    for(const item of favorites){
      if(item.supplement && extraArtists.has(item.artist))continue;
      extraArtists.add(item.artist);
      favorites[keep++]=item;
    }
    favorites.length=keep;
    const result=[];
    const lastArtists=(append ? mw.state.queue.slice(-4) : mw.state.history.slice(0,4).reverse()).map(mw.artistOf);
    const ratio={familiar:.75,balanced:.2,fresh:0}[prefs.variety] ?? .2;
    let count=0;
    while ((newSongs.length || favorites.length) && result.length<target) {
      const familiar=prefs.variety==='familiar';
      const wantFavorite=count < (familiar ? Math.round((result.length+1)*ratio) : Math.floor((result.length+1)*ratio));
      if(!newSongs.length && !wantFavorite && !mw.state.guest)break;
      let group = favorites.length && (wantFavorite || !newSongs.length) ? favorites : newSongs;
      const other = group===favorites ? newSongs : favorites;
      let index=group.findIndex(item=>!lastArtists.includes(item.artist));
      if (index<0) index=group.findIndex(item=>item.artist!==lastArtists.at(-1));
      if (index<0 && (group===favorites || familiar)) {
        const alternative=other.findIndex(item=>item.artist!==lastArtists.at(-1));
        if (alternative>=0) { group=other; index=alternative; }
      }
      const [{t,artist}]=group.splice(Math.max(0,index),1);
      if (group===favorites) count++;
      result.push(t);
      lastArtists.push(artist);
      if (lastArtists.length>4) lastArtists.shift();
    }
    return result;
  }

  function prepareWave(input,append=false,prefs=mw.radio) {
    const pool=(append ? input.concat(mw.rawWave) : input).filter(t=>t && mw.matchesGenre(t,prefs));
    mw.rawWave=[...new Map(pool.filter(t=>t?.id).map(t=>[mw.identity(t),t])).values()].slice(0,450);
    const batch=waveBatch(mw.rawWave,append,prefs);
    if (!append) mw.initialWave=batch;
    if (batch.length && (append || mw.state.likes.length)) rememberWave(batch);
    return batch;
  }

  function guestRank(tracks,likes,dislikes){
    const weights=new Map();
    const features=t=>[mw.artistOf(t),mw.genreKey(t.genre),mw.genreKey(t.mood)].map((s,i)=>s && i+'|'+s);
    for(const [votes,sign] of [[likes,1],[dislikes,-1]]){
      votes.slice(0,120).forEach((t,index)=>features(t).forEach((key,i)=>{
        if(key)weights.set(key,(weights.get(key)||0)+sign*[6,3,2][i]/(1+index/16));
      }));
    }
    const score=t=>features(t).reduce((n,k)=>n+(weights.get(k)||0),0);
    return tracks.map(t=>({t,score:score(t)})).sort((a,b)=>b.score-a.score).map(x=>x.t);
  }

  async function guestBatch(append,revision,prefs){
    const page=append?++mw.guestPage:(mw.guestPage=0);
    const likes=mw.state.likes.filter(t=>!mw.app.isDisliked(t)&&mw.matchesGenre(t,prefs));
    const seeds=likes.filter(t=>String(t.id).startsWith('au_'));
    const seed=seeds.length ? seeds[page%Math.min(10,seeds.length)] : null;
    const requests=[mw.api[append?'getWaveMore':'getMyWave']({genre:prefs.genre,offset:page*60%300})];
    if(seed){
      requests.push(mw.api.getSimilarTracks(seed.id));
      if(!prefs.genre&&seed.genre)requests.push(mw.api.getMyWave({genre:seed.genre,offset:page*40%200}));
    }
    const results=await Promise.allSettled(requests);
    if(revision!==mw.state.waveRevision||!mw.state.guest)return [];
    const remote=results.flatMap(r=>r.value?.ok?(r.value.tracks||r.value.value||[]):[]);
    if(remote.length)mw.save('publicPool',remote.slice(0,150));
    const files=mw.state.downloads.map(f=>{
      if(mw.hooks.deviceTrack)return mw.hooks.deviceTrack(f);
      const parts=f.name.replace(/\.[^.]+$/,'').split(' - ');
      const artist=parts.length>1?parts.shift():'На устройстве';
      return {id:'file_'+encodeURIComponent(f.name),artist,artists:[artist],title:parts.join(' - '),genre:'local',localPath:f.path,available:true};
    });
    mw.state.publicUnavailable=!remote.length && !files.length && !likes.length;
    const pool=guestRank([...remote,...files,...likes,...mw.read('publicPool',[])],likes,mw.state.library.dislikes);
    return prepareWave(pool,append,prefs);
  }

  async function requestWaveBatch(append,revision,prefs=mw.radio) {
    if(mw.state.guest)return guestBatch(append,revision,prefs);
    const options={genre:prefs.genre};
    const incoming=[];
    const stale=()=>revision!==mw.state.waveRevision;
    const query=async request=>{
      let timer;
      try {
        const response=await Promise.race([request(),new Promise(resolve=>{
          timer=setTimeout(()=>resolve(null),7200);
        })]);
        if (response?.ok && Array.isArray(response.tracks)) incoming.push(...response.tracks);
      } catch { /* Local candidates remain available. */ }
      finally { clearTimeout(timer); }
    };
    await query(()=>append ? mw.api.getWaveMore(options) : mw.api.getMyWave(options));
    if (stale()) return [];
    // Never use an unrelated library song to restart the station.
    const minimum=append ? 10 : 14;
    if(incoming.length && waveBatch(incoming,append,prefs).length<minimum){
      await query(()=>mw.api.getWaveMore(options));
      if(stale())return [];
    }
    if(prefs.genre && waveBatch(incoming,append,prefs).length<minimum){
      const seeds=mw.state.likes.concat(mw.state.history,mw.rawWave).filter(t=>t?.id && mw.matchesGenre(t,prefs) && !t.localPath && !mw.app.isDisliked(t));
      const anchors=seeds.slice(0,3);
      await Promise.all(anchors.map(t=>query(async()=>{
        const d=await mw.api.getSimilarTracks(mw.identity(t));
        return {ok:d?.ok,tracks:d?.value};
      })));
      if(stale())return [];

    }
    const sameGenre=mw.genreKey(prefs.genre)===mw.genreKey(mw.radio.genre);
    if(!incoming.length && !sameGenre)return [];
    if(prefs.genre && !append && incoming.length && !waveBatch(incoming,append,prefs).length)return [];
    return prepareWave(incoming.length ? incoming : mw.rawWave,append,prefs);
  }

  return { rememberWave, waveBatch, prepareWave, guestRank, requestWaveBatch };
};
