'use strict';

window.byazenModules.createUiSearch = function createUiSearch(mw) {
  function searchLanding() {
    const history=mw.queries.length ? `<section class="searching"><div class="desk-head"><h2>Недавние запросы</h2><button class="small-button" data-clear-search>Очистить</button></div>
      <div class="query-chips">${mw.queries.map((q,i)=>`<span><button data-query-index="${i}">${mw.icon('history')}${mw.esc(q)}</button><button data-remove-query="${i}" aria-label="Убрать запрос">${mw.icon('close')}</button></span>`).join('')}</div></section>`:'';
    const moods=mw.vibes;
    const artists=new Map();
    for(const track of mw.state.history.concat(mw.state.likes)) {
      const name=mw.hooks.trackPolicy(track)?.artist?.split(',')[0].trim();
      if(!name || artists.has(name)) continue;
      artists.set(name,track);
      if(artists.size===6) break;
    }
    const artistStrip=[...artists].map(([name,t])=>`<button type="button" class="discovery-artist" ${t.artistId?'data-action="open-artist" data-id="'+mw.attr(t.artistId)+'"':'data-action="mood" data-query="'+mw.attr(name)+'"'}>
        <span style="${mw.coverStyle(t.cover)}">${t.cover?'':mw.icon('note')}</span><strong>${mw.esc(name)}</strong></button>`).join('');
    return `<section class="discover"><div class="section-head"><div><h1 class="page-title">Что послушаем?</h1>
      <p class="page-subtitle">Найдите трек, альбом, артиста или плейлист. Можно вставить ссылку Яндекс Музыки.</p></div></div>
      ${history}
      <section><h2>По настроению</h2><div class="mood-grid audio-genres">${moods.map(([label,sub,q],n)=>`<button type="button" class="mood-card" data-vibe="${n}">
          <svg viewBox="0 0 106 88" aria-hidden="true">${Array.from({length:11},(_,i)=>
            `<ellipse cx="${48+i}" cy="${27+i*3.4}" rx="${30+n*1.6-i*.65}" ry="${13+n*1.5}" transform="rotate(${(n-1.6)*26+i*5} 53 44)"/>`).join('')}</svg>
          <strong>${label}</strong><small>${sub}</small></button>`).join('')}</div></section>
      ${artistStrip?`<section><h2>Из вашей музыки</h2><div class="artist-strip">${artistStrip}</div></section>`:''}
      <div id="recent-shelf" class="recommendations"></div></section>`;
  }

  function rememberQuery(text) {
    const value=text.trim();
    if (!value || value.length>160 || /^https?:/i.test(value)) return;
    mw.queries=[value,...mw.queries.filter(item=>item.toLowerCase()!==value.toLowerCase())].slice(0,10);
    mw.save('queries',mw.queries);
  }

  function searchPage() {
    const query=mw.state.searchQuery.trim();
    if (!query) {mw.view.innerHTML=searchLanding();mw.refreshRecent();return;}
    const header=`<div class="section-head"><h1 class="page-title">${mw.esc(query)}</h1></div>`;
    if (mw.state.loadingSearch) {
      mw.view.innerHTML = header+'<div role="status" class="result-loading">Ищем музыку…</div>';
      return;
    }
    const items = Object.assign({artists:[],albums:[],playlists:[]},mw.state.searchExtra,{tracks:mw.state.searchResults});
    const names={all:'Все',tracks:'Треки',artists:'Артисты',albums:'Альбомы',playlists:'Плейлисты'};
    const keys=Object.keys(names).filter(k=>k==='all'||items[k]?.length);
    if (!keys.includes(mw.resultTab)) mw.resultTab='all';
    if (keys.length===1) {
      mw.view.innerHTML=header+mw.app.emptyState({icon:mw.icon('search'),title:'Ничего не найдено',text:'Проверьте название трека или имя исполнителя.'});
      return;
    }
    const tabs=`<div class="tab-bar">${keys.map(k=>`<button data-result="${k}" class="tab-button ${k===mw.resultTab?'is-active':''}">${names[k]}${k==='all'?'':' · '+items[k].length}</button>`).join('')}</div>`;
    const sections=keys.slice(1).filter(k=>mw.resultTab==='all'||mw.resultTab===k).map(k=>{
      const limit=mw.resultTab==='all'?6:items[k].length;
      const section=k==='tracks' ? `<div class="track-list">${items[k].slice(0,limit).map((t,i)=>mw.trackRow(t,i,'search')).join('')}</div>` :
        mw.hooks.artistCards(items[k],{albums:'open-album',artists:'open-artist',playlists:'open-playlist'}[k],limit);
      return `<section class="result-section"><div class="desk-head"><h2>${names[k]}</h2>${limit<items[k].length?`<button class="small-button" data-result="${k}">Все · ${items[k].length}</button>`:''}</div>${section}</section>`;
    }).join('');
    mw.view.innerHTML=header+tabs+sections;
  }

  return { rememberQuery, searchPage };
};
