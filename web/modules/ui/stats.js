'use strict';

window.byazenModules.createUiStats = function createUiStats(mw) {
  function listeningTime(seconds) {
    const n = Math.max(0,Math.floor(seconds));
    const hours = Math.floor(n/3600), minutes = Math.floor(n/60)%60;
    if (hours) return mw.statsNumber.format(hours)+' ч '+String(minutes).padStart(2,'0')+' мин';
    if (minutes) return minutes+' мин';
    return n+' с';
  }

  function playsLabel(n) {
    const suffix = n%100>=11 && n%100<=14 ? 'ий' : n%10===1 ? 'ие' : n%10>=2 && n%10<=4 ? 'ия' : 'ий';
    return mw.statsNumber.format(n)+' прослушиван'+suffix;
  }

  function profileStatsHint() {
    const day = mw.app.readStats()[mw.app.statsDate()];
    return day?.seconds ? 'Сегодня · '+listeningTime(day.seconds)+' · '+playsLabel(day.tracks) : 'Время, треки и исполнители';
  }

  function profileStatsLink() {
    return `<button type="button" class="profile-stats-link" data-extra-action="account-stats">
      ${mw.statsGlyph}<span><strong>Статистика</strong><small>${profileStatsHint()}</small></span>${mw.icon('forward')}</button>`;
  }

  function statsRange() {
    const data = mw.app.readStats();
    const now = new Date();
    const dateAt = offset => new Date(now.getFullYear(),now.getMonth(),now.getDate()-offset,12);
    const today = mw.app.statsDate(now);
    const keys = Object.keys(data).filter(k=>/^\d{4}-\d\d-\d\d$/.test(k) && k<=today && data[k]?.seconds>0).sort().reverse();
    const start = mw.statsView.period ? mw.app.statsDate(dateAt(mw.statsView.period-1)) : '';
    const active = keys.filter(k=>k>=start);
    const days = mw.statsView.period ? Array.from({length:mw.statsView.period},(_,i)=>mw.app.statsDate(dateAt(i))) : active;
    const songs = new Map(), artists = new Map();
    function add(map,key,name,artist,count) {
      if (!name || !(Number(count)>0)) return;
      const item = map.get(key) || {name,artist,count:0,id:String(key).replace(/^track:/,'')};
      item.count+=Number(count);
      map.set(key,item);
    }
    let seconds=0, plays=0;
    for (const key of active) {
      const day = data[key];
      seconds += Number(day.seconds);
      plays += Number(day.tracks) || 0;
      // Preserve older profiles, whose daily totals only stored names.
      for (const [name,n] of Object.entries(day.topTracks || {})) add(songs,name,name,'',n);
      for (const [name,n] of Object.entries(day.topArtists || {})) add(artists,name,name,'',n);
      for (const [id,song] of Object.entries(day.songs || {})) {
        add(songs,id,song.title,song.artist,song.count);
        const artist = song.artist.split(',')[0].trim();
        add(artists,artist,artist,'',song.count);
      }
    }
    const rank = [...(mw.statsView.rank==='tracks'?songs:artists).values()].sort((a,b)=>b.count-a.count || a.name.localeCompare(b.name,'ru'));
    return {data,today,yesterday:mw.app.statsDate(dateAt(1)),days,active,seconds,plays,rank,hasData:!!keys.length};
  }

  function statsBody() {
    const {data,today,yesterday,days,active,seconds,plays,rank,hasData} = statsRange();
    const metric = (name,value) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
    const totals = `<dl class="listen-summary">
      ${metric('Время прослушивания',listeningTime(seconds))}
      ${metric('Прослушивания',mw.statsNumber.format(plays))}
      ${metric('Активные дни',active.length)}
      ${metric('В среднем за активный день',listeningTime(active.length ? seconds/active.length : 0))}
    </dl>`;
    if (!active.length) return totals + `<div class="listen-empty">${mw.statsGlyph}
      <strong>${hasData?'За этот период прослушиваний нет':'Здесь появится твоя статистика'}</strong>
      ${hasData?'<button type="button" data-extra-action="stats-period" data-period="0">Показать всё время</button>':'<button type="button" data-extra-action="stats-home">К музыке</button>'}</div>`;
    const max = active.reduce((n,k)=>Math.max(n,data[k].seconds),1);
    const lastPage = Math.ceil(days.length/7)-1;
    const page = mw.statsView.page = Math.min(lastPage,Math.max(0,mw.statsView.page));
    const slice = days.slice(page*7,page*7+7);
    const week = slice.map(key=>{
      const day=data[key], date=new Date(key+'T12:00:00');
      const label=key===today?'Сегодня':key===yesterday?'Вчера':mw.shortDate.format(date);
      const n = Number(day?.tracks)||0;
      return `<li class="listen-day${day?.seconds?'':' silent'}" title="${mw.fullDate.format(date)} · ${playsLabel(n)}">
        <time datetime="${key}">${label}</time>
        <span class="listen-meter"><i style="width:${(day?.seconds||0)/max*100}%"></i></span>
        <strong>${day?.seconds?listeningTime(day.seconds):'—'}</strong>
        <span>${mw.statsNumber.format(n)}</span></li>`;
    }).join('');
    const top = rank.slice(0,10).map(({id,name,artist,count},i)=>`<li title="${mw.escapeAttr([name,artist,playsLabel(count)].filter(Boolean).join(' · '))}">
      <span class="listen-rank">${i+1}</span><div>${mw.statsView.rank==='tracks'?mw.csrTitle({id,title:name,artist}):'<strong>'+mw.escapeHtml(name)+'</strong>'}${artist?' <small>'+mw.escapeHtml(artist)+'</small>':''}</div>
      <span>${mw.statsNumber.format(count)}</span></li>`).join('');
    const tab = (key,name)=>`<button type="button" data-extra-action="stats-rank" data-rank="${key}" aria-pressed="${mw.statsView.rank===key}">${name}</button>`;
    return totals+`<div class="listen-grid">
      <section><header><h2>По дням</h2>${lastPage?`<div class="listen-pages">
        <button data-extra-action="stats-page" aria-label="Раньше" data-step="1" ${page===lastPage?'disabled':''}>${mw.icon('back')}</button>
        <span>${page+1} / ${lastPage+1}</span>
        <button data-extra-action="stats-page" aria-label="Позже" data-step="-1" ${page===0?'disabled':''}>${mw.icon('forward')}</button></div>`:''}</header>
        <div class="listen-day listen-labels"><span>Дата</span><span></span><span>Время</span><span>Запуски</span></div>
        <ol>${week}</ol></section>
      <section><header><h2>Топ-10</h2><div class="listen-tabs">${tab('tracks','Треки')}${tab('artists','Артисты')}</div></header>
        <ol class="listen-top" aria-label="По числу прослушиваний" tabindex="0">${top || '<li>Пока нет данных</li>'}</ol></section>
    </div><footer><span>Статистика на этом устройстве</span><button type="button" data-extra-action="stats-reset">Сбросить статистику</button></footer>`;
  }

  function renderStats() {
    const periods = [[7,'7 дней'],[30,'30 дней'],[0,'Всё время']];
    return `<div class="listen-page"><header><h1>Статистика</h1>
      <div class="listen-tabs" aria-label="Период">${periods.map(([n,label])=>
        `<button type="button" data-extra-action="stats-period" data-period="${n}" aria-pressed="${mw.statsView.period===n}">${label}</button>`).join('')}
      </div></header><div class="listen-body">${statsBody()}</div></div>`;
  }

  function refreshStats(keepScroll=true) {
    const link = mw.$('.profile-stats-link',mw.overlay);
    if (link) link.querySelector('small').textContent = profileStatsHint();
    const body = mw.$('.listen-body',mw.view);
    if (!body) return;
    const scroll = mw.$('.listen-top',body)?.scrollTop || 0;
    const focus = [...body.querySelectorAll('button,.listen-top')].indexOf(document.activeElement);
    const html = statsBody();
    if (body._content===html) return;
    body.innerHTML = html;
    body._content = html;
    const top = mw.$('.listen-top',body);
    if (keepScroll && top) top.scrollTop=scroll;
    if (focus>=0) body.querySelectorAll('button,.listen-top')[focus]?.focus({preventScroll:true});
  }

  return { profileStatsLink, renderStats, refreshStats };
};
