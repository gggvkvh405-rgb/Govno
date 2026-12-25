'use strict';

window.byazenModules.createApiMarkers = function createApiMarkers(mw) {
  function retryLater(id,ms) {
    if (mw.retryAi.size>=1000) mw.retryAi.delete(mw.retryAi.keys().next().value);
    mw.retryAi.set(id,Date.now()+ms);
  }

  async function checkAi(track) {
    if (!track?.id || track.localPath) return false;
    const id = mw.trackId(track);
    if (mw.isAi(track) || !mw.aiEnabled() || !/^\d+$/.test(id) || mw.state.aiCache.has(id) || mw.retryAi.get(id)>Date.now()) return mw.isAi(track);
    if (!mw.pendingAi.has(id)) {
      const job = mw.api.aiTrack(id).then(result=>{
        const info = result?.ok && result.value;
        if (!info || info.known===false) {
          retryLater(id,300000);
          return false;
        }
        const positive = info.ai === true;
        mw.state.aiCache.set(id,positive);
        if (mw.state.aiCache.size>4000) mw.state.aiCache.delete(mw.state.aiCache.keys().next().value);
        return positive;
      }).catch(()=>{retryLater(id,30000);return false;}).finally(()=>mw.pendingAi.delete(id));
      mw.pendingAi.set(id,job);
    }
    return mw.pendingAi.get(id);
  }

  function paintAi(row,track) {
    const positive = mw.isAi(track);
    row.classList.toggle('is-hidden-track',Boolean(mw.state.settings.hideAiMusic && positive));
    if (positive) markAi(row,{ai:true});
    else row.querySelector('.ai-mark')?.remove();
  }

  function pumpAi() {
    while (mw.activeChecks<3 && mw.visibleRows.size && mw.aiEnabled()) {
      const row = mw.visibleRows.values().next().value;
      mw.visibleRows.delete(row);
      mw.aiObserver.unobserve(row);
      const track = mw.rowTracks.get(row);
      if (!track || !row.isConnected) continue;
      mw.activeChecks++;
      checkAi(track).then(()=>{
        if (row.isConnected && mw.rowTracks.get(row)===track) paintAi(row,track);
      }).finally(()=>{mw.activeChecks--;pumpAi();});
    }
  }

  function playerAi(track) {
    const title = mw.$('#player-title');
    if (!title || !track || !mw.isAi(track) || title.querySelector('.ai-mark')) return;
    markAi(title,{ai:true});
  }

  async function checkPlaying(track) {
    if (mw.checkingPlayback===track) return;
    mw.checkingPlayback=track;
    try {
      if (!await checkAi(track) || mw.state.current!==track || !mw.aiEnabled()) return;
      playerAi(track);
      for (const row of mw.view.querySelectorAll('.track-row[data-track-id], .track-card[data-track-id]')) {
        if (row.dataset.trackId.split(':')[0]===mw.trackId(track)) paintAi(row,track);
      }
      if (!mw.audio.paused && mw.state.settings.aiAutoDislike && !mw.isDisliked(track)) mw.toggleDislike(track);
    } finally { if (mw.checkingPlayback===track) mw.checkingPlayback=null; }
  }

  function trackPolicy(track) {
    if (!track) return null;
    if(!mw.state.authed || mw.state.guest)return {title:track.title,artist:track.artist,marked:false,ai:mw.isAi(track)};
    let title = String(track.title || '');
    let artist = String(track.artist || '');
    const replacements = mw.state.settings.censorReplacements || {};
    const words = (Array.isArray(mw.state.settings.censorWords) ? mw.state.settings.censorWords : String(mw.state.settings.censorWords || '').split(',')).map((w) => String(w).trim()).filter(Boolean);
    const id = mw.trackId(track);
    let marked = mw.state.censorIds.has(id) || /^https?:\/\//i.test(replacements[id] || replacements[track.id] || '');
    words.forEach((word) => {
      const clean = String(word).trim();
      if (!clean) return;
      const pattern = new RegExp(clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      if (pattern.test(title) || pattern.test(artist)) marked = true;
    });
    Object.keys(replacements).forEach((key) => {
      if (!key || /^https?:\/\//i.test(String(replacements[key]))) return;
      const pattern = new RegExp(key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      title = title.replace(pattern, String(replacements[key]));
      artist = artist.replace(pattern, String(replacements[key]));
    });
    if (mw.state.censorTitles.has(String(track.id))) {
      const info = mw.state.censorTitles.get(String(track.id));
      title = info.title || title;
      if (info.artists && info.artists.length) artist = info.artists.join(', ');
    }
    return { title, artist, marked, ai: mw.isAi(track) };
  }

  function csrVisible(track){
    return !!(track && mw.state.authed && !mw.state.guest &&
      mw.state.settings.censorBypass!==false && trackPolicy(track)?.marked);
  }

  function csrBadge(track){
    return csrVisible(track)?'<span class="censor-mark" title="В Яндекс Музыке эта версия отмечена как цензурированная"><span>csr</span></span>':'';
  }

  function csrTitle(track){
    return `<strong data-csr-id="${mw.escapeAttr(String(track.id))}">${mw.escapeHtml(trackPolicy(track).title)}${csrBadge(track)}</strong>`;
  }

  function paintCsr(node,track){
    if(!node)return;
    const mark=node.querySelector('.censor-mark');
    if(!csrVisible(track))mark?.remove();
    else if(!mark)node.insertAdjacentHTML('beforeend',csrBadge(track));
  }

  function syncCsr(){
    for(const node of mw.$$('#player-title,#mobile-title,#fs-title,#side-now-title'))paintCsr(node,mw.state.current);
    for(const node of mw.$$('[data-csr-id]'))paintCsr(node,{id:node.dataset.csrId,title:node.firstChild?.textContent});
    for(const node of mw.$$('.track-row[data-track-id],.track-card[data-track-id]')){
      const title=node.querySelector('.row-title,.track-card-title');
      paintCsr(title,mw.rowTracks.get(node)||{id:node.dataset.trackId,title:title?.firstChild?.textContent});
    }
  }

  function trackMarkerHost(element) {
    const copy = element.querySelector('.row-copy');
    if (!copy) return element.querySelector('.row-actions') || element;
    let flags = copy.querySelector('.row-flags');
    if (!flags) {
      flags = document.createElement('span');
      flags.className = 'row-flags';
      copy.appendChild(flags);
    }
    return flags;
  }

  function markAi(element, policy) {
    if (!policy || !policy.ai || element.querySelector('.ai-mark')) return;
    const mark = document.createElement('span');
    mark.className = 'ai-mark';
    mark.textContent = 'AI';
    mark.title = 'Возможно, AI-музыка (slopless)';
    trackMarkerHost(element).appendChild(mark);
  }

  return { paintAi, pumpAi, playerAi, checkPlaying, trackPolicy, csrBadge, csrTitle, paintCsr, syncCsr };
};
