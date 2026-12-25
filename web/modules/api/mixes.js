'use strict';

window.byazenModules.createApiMixes = function createApiMixes(mw) {
  function hash(text) {
    let h = 2166136261;
    for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return h >>> 0;
  }

  // Split broad genres into distinct listening contexts before applying the general rules.
  const styles = [
    ['Ночной дрифт', /phonk|drift|фонк/],
    ['Тяжёлый бас', /trap|drill|трэп|дрилл/],
    ['За пределами попа', /alternative|альтернатив/],
    ['Инди-вечер', /indie|инди/],
    ['Электронный пульс', /techno|trance|drum.?and.?bass|dubstep/],
    ['Неоновый поп', /hyperpop|synthpop|k-?pop/],
    ['Тёплый грув', /soul|r.?n.?b|r&b|funk/],
    ['Без спешки', /ambient|lo.?fi|downtempo|акустик/]
  ];
  function moodOf(track) {
    for (const cue of [track.mood, track.title, track.genre]) {
      if (!cue) continue;
      const key = mw.genreKey(cue);
      const match = styles.find(([,pattern]) => pattern.test(key)) || mw.moods.find(([,pattern]) => pattern.test(key));
      if (match) return match[0];
    }
    return mw.genreKey(track.genre) || '';
  }

  async function enrichMixes(ctx, anchors) {
    while (anchors.length && mw.discovery === ctx) {
      const [mood, track] = anchors.shift();
      try {
        const response = await mw.api.getSimilarTracks(mw.identity(track));
        if (mw.discovery !== ctx) return;
        if (response?.ok && Array.isArray(response.value)) {
          for (const t of response.value.slice(0,40)) {
            if (t?.id) ctx.related.set(mw.identity(t), {track:t,mood});
          }
        }
      } catch { /* The locally available recommendations still work. */ }
    }
    if (mw.discovery === ctx && --ctx.pending === 0) refreshMixes();
  }

  function cycle(){
    const now=Date.now();
    let start=Number(mw.read('mixStart',0));
    if(!Number.isFinite(start)||start<=0||start>now){start=now;mw.save('mixStart',now)}
    const slot=Math.floor((now-start)/mw.mixPeriod);
    return {seed:mw.keyFor('mixes')+':'+(start+slot*mw.mixPeriod),next:start+(slot+1)*mw.mixPeriod};
  }

  function checkCycle(){
    clearTimeout(mw.mixTimer);
    const {seed,next}=cycle();
    if(seed!==mw.mixCycle){
      mw.mixCycle=seed;
      mw.discovery=null;
      refreshMixes();
    }
    mw.mixTimer=setTimeout(checkCycle,Math.max(250,next-Date.now()+50));
  }

  async function openVibe(button){
    const index=Number(button.dataset.vibe),[mood,,pattern]=mw.vibes[index];
    const request=++mw.vibeRequest,owner=mw.account;
    const valid=t=>t?.id && !t.localPath && t.available!==false && !mw.app.isDisliked(t) && !(mw.state.settings.hideAiMusic&&mw.hooks.isAi(t));
    const fits=t=>!pattern||pattern.test(mw.genreKey([t.genre,t.mood,t.title,t.album].join(' ')));
    const library=mw.state.history.concat(mw.state.likes).filter(valid);
    const familiar=new Set(library.flatMap(t=>[mw.artistOf(t),...(t.artistsIds||[]).map(String)]));
    const heard=new Set([...mw.played.flat(),...library.flatMap(mw.recentKey)]);
    const pool=library.concat(mw.state.myWave,mw.rawWave).filter(valid);
    const seed=cycle().seed+mood;
    const rank=t=>hash(seed+mw.identity(t));
    const selected=new Map();
    for(const t of pool.filter(fits).sort((a,b)=>rank(a)-rank(b))){
      if(!selected.has(mw.artistOf(t)))selected.set(mw.artistOf(t),t);
      if(selected.size===3)break;
    }
    button.setAttribute('aria-busy','true');
    const caption=button.querySelector('small');
    caption.textContent='Подбираю треки…';
    try{
      const similar=await Promise.all([...selected.values()].map(async t=>{
        try{
          const d=await Promise.race([mw.api.getSimilarTracks(mw.identity(t)),new Promise(r=>setTimeout(r,4500))]);
          return d?.ok&&Array.isArray(d.value)?d.value:[];
        }catch{return []}
      }));
      if(owner!==mw.account||request!==mw.vibeRequest||!button.isConnected)return;
      const seen=new Set(), candidates=[];
      for(const t of mw.state.myWave.concat(similar.flat(),mw.rawWave,library)){
        if(!valid(t)||!fits(t)||mw.same(t,mw.state.current))continue;
        const keys=mw.recentKey(t);
        if(keys.some(k=>seen.has(k)))continue;
        const known=keys.some(k=>heard.has(k));
        if(!pattern && (known||familiar.has(mw.artistOf(t))||(t.artistsIds||[]).some(a=>familiar.has(String(a)))))continue;
        keys.forEach(k=>seen.add(k));
        candidates.push({t,score:(known?2:0)+rank(t)/4294967296});
      }
      candidates.sort((a,b)=>a.score-b.score);
      const tracks=[];
      while(tracks.length<30 && candidates.length){
        const i=candidates.findIndex(({t})=>!tracks.slice(-3).some(prev=>mw.artistOf(t)===mw.artistOf(prev)));
        tracks.push(candidates.splice(Math.max(i,0),1)[0].t);
      }
      if(!tracks.length)return mw.toast('Пока нет подходящих треков. Попробуйте позже.');
      const artists=[...new Set(tracks.map(t=>t.artist).filter(Boolean))].slice(0,4).join(', ');
      mw.state.openMix={number:index+1,mood,tracks,artists,image:tracks.find(t=>t.cover)?.cover,vibe:true};
      mw.switchView('mix');
    }finally{button.removeAttribute('aria-busy');caption.textContent=mw.vibes[index][1]}
  }

  function buildMixes() {
    const {seed} = cycle();
    const saved = mw.read('mixRotation',null);
    const current = saved?.seed === seed;
    const previous = current ? saved.previous : saved?.selection;
    const oldTracks = new Set(previous?.ids || []);
    const oldMoods = new Set(previous?.moods || []);
    const pinned = current ? saved.selection : null;
    const positions = new Map((pinned?.ids || []).map((id,i)=>[id,i]));
    const known = new Set(mw.played.flat()), blocked = new Set(), seen = new Set();
    const groups = new Map(), artistMood = new Map();
    const add = (set,t) => {if (t?.id) for (const k of mw.recentKey(t)) set.add(k);};
    const has = (set,t) => set.has(mw.identity(t)) || set.has(mw.recording(t));
    for (const t of mw.state.history) add(known,t);
    add(known,mw.state.current);
    for (const t of mw.state.dislikes || []) add(blocked,t);
    for (const key of mw.state.favorites) {
      if (String(key).endsWith(':dislikes')) blocked.add(String(key).split(':')[0]);
      else known.add(String(key).split(':')[0]);
    }
    const valid = t => t?.id && t.available!==false && !mw.app.isDisliked(t) && !has(blocked,t)
      && !has(seen,t) && !(mw.state.settings.hideAiMusic && mw.hooks.isAi(t));
    const ranks = new Map();
    function rank(t) {
      if (!ranks.has(t.id)) {
        const id=mw.identity(t);
        const score=hash(id + ':' + seed) / 4294967296;
        ranks.set(t.id,positions.has(id) ? -1000 + positions.get(id) : score + (oldTracks.has(id) ? 1 : 0));
      }
      return ranks.get(t.id);
    }
    const byRank = (a,b) => rank(a) - rank(b);
    for (const t of mw.state.likes) {
      add(known,t);
      if (!valid(t)) continue;
      add(seen,t);
      const mood = moodOf(t) || (t.artist || '').split(',')[0].trim();
      if (!mood) continue;
      artistMood.set(mw.artistOf(t),mood);
      if (!groups.has(mood)) groups.set(mood,{mood,liked:[],fresh:[]});
      groups.get(mood).liked.push(t);
    }
    // Prefer a new mood without letting one-off likes crowd out the user's core styles.
    const candidates = [...groups.values()];
    for(const g of candidates){
      const index=pinned?.moods.indexOf(g.mood) ?? -1;
      const affinity=Math.min(1,Math.log2(g.liked.length+1)/6);
      g.score=index>=0 ? 20-index : affinity + hash(g.mood+seed)/4294967296
        - (oldMoods.has(g.mood) ? 1.35 : 0);
    }
    candidates.sort((a,b)=>b.score-a.score);
    for (const group of candidates) group.liked.sort(byRank);
    if ((mw.state.authed || mw.state.guest) && candidates.length && mw.discovery?.seed !== seed) {
      mw.discovery = {seed,related:new Map(),pending:2};
      const anchors = candidates.slice(0,7).map(g=>[g.mood,g.liked[0]]);
      enrichMixes(mw.discovery,anchors);
      enrichMixes(mw.discovery,anchors);
    }
    const related = mw.discovery?.related || new Map();
    for (const t of [...related.values()].map(v=>v.track).concat(mw.rawWave,mw.state.myWave)) {
      if (!valid(t) || has(known,t)) continue;
      const mood = moodOf(t) || related.get(mw.identity(t))?.mood || artistMood.get(mw.artistOf(t));
      const group = groups.get(mood);
      if (!group) continue;
      add(seen,t);
      group.fresh.push(t);
    }
    const result = candidates.filter(g=>g.fresh.length).slice(0,5).map(({mood,liked,fresh},i)=>{
      fresh.sort(byRank);
      const pairs = Math.min(15,liked.length,fresh.length);
      const tracks = [], start = hash(seed + mood) % 2;
      for (let n=0;n<pairs;n++) {
        for (const source of start ? [fresh,liked] : [liked,fresh]) {
          const last = tracks.at(-1);
          const j = last ? source.findIndex((t,k)=>k>=n && mw.artistOf(t)!==mw.artistOf(last)) : n;
          if (j>n) [source[n],source[j]]=[source[j],source[n]];
          tracks.push(source[n]);
        }
      }
      const artists = [...new Set(tracks.map(t=>mw.hooks.trackPolicy(t)?.artist).filter(Boolean))].slice(0,5).join(', ');
      return {number:i+1,mood,tracks,artists,image:tracks.find(t=>t.cover)?.cover};
    });
    if(result.length && mw.discovery?.seed===seed && !mw.discovery.pending){
      const selection={moods:result.map(m=>m.mood),ids:result.flatMap(m=>m.tracks.map(t=>mw.identity(t)))};
      if(JSON.stringify(selection)!==JSON.stringify(pinned))mw.save('mixRotation',{seed,previous,selection});
    }
    return result;
  }

  function artwork(m) {
    return `<span class="mix-cover" style="--mix:${mw.colors[m.number-1]}">
      <i style="${mw.coverStyle(m.image)}"></i>
      <b>MIX <span>${m.number}</span></b></span>`;
  }

  function refreshMixes() {
    const rail = mw.$('#mix-rail');
    if (!rail) return;
    mw.mixes = buildMixes();
    rail.innerHTML = mw.mixes.map((m,i) => `<button class="mix-tile" data-mix="${i}" title="${mw.attr(m.artists)}">
      ${artwork(m)}<strong>${mw.esc(m.mood)}</strong><small>${mw.esc(m.artists)}</small></button>`).join('');
    mw.$('#mix-section').hidden = !mw.mixes.length;
  }

  return { hash, checkCycle, openVibe, artwork, refreshMixes };
};
