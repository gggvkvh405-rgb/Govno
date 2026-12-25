'use strict';

window.byazenModules.createUiDrawer = function createUiDrawer(mw) {
  function closeDrawer() {
    mw.drawer.inert = true;
    mw.$('#desk-queue').setAttribute('aria-expanded','false');
    mw.shell.classList.remove('drawer-open');
  }

  function showQueue() {
    if (!mw.drawer.inert) return closeDrawer();
    mw.pageSize = 60;
    mw.drawer.inert = false;
    mw.$('#desk-queue').setAttribute('aria-expanded','true');
    mw.shell.classList.add('drawer-open');
    refreshDrawer();

  }

  function refreshDrawer() {
    if (mw.drawer.inert) return;
    const previous=mw.drawer.querySelector('.drawer-content');
    const top=previous?.dataset.current===String(mw.state.current?.id)?previous.scrollTop:0;
    const start=Math.max(0,mw.state.queueIndex);
    const tracks=mw.state.queue.slice(start,start+mw.pageSize);
    const remaining = Math.max(0,mw.state.queue.length-start-1);
    const seconds=mw.state.queue.slice(start+1).reduce((sum,t)=>sum+(Number(t.duration)||0),0)/1000;
    const minutes=Math.round(seconds/60);
    const duration=minutes>=60?Math.floor(minutes/60)+' ч '+minutes%60+' мин':minutes+' мин';
    mw.drawer.innerHTML=`<header><h2>Очередь</h2>${minutes?`<small>Осталось · ${duration}</small>`:''}</header>
      ${tracks.length?tracks.map((t,i)=>{
        const safe=mw.hooks.trackPolicy(t);
        return (i===0?'<h3>Сейчас играет</h3>':i===1?`<h3>Дальше · ${remaining}</h3><div class="drawer-content">`:'')+
        `<div class="drawer-row" data-position="${start+i}" draggable="${i>0}">
          <button data-jump class="drawer-play"><span style="${mw.coverStyle(t.cover)}">${mw.icon(i===0&&!mw.app.audio.paused?'pause':'play')}</span>
          <span>${mw.hooks.csrTitle(t)}<small>${mw.esc(safe.artist)}</small></span></button>
          ${i===0?`<time>${mw.formatTime(t.duration)}</time>`:`<button class="route" data-up title="Включить следующим" ${i===1?'disabled':''}>${mw.icon('prev')}</button><button class="route" data-remove title="Убрать из очереди">${mw.icon('close')}</button>`}
        </div>`;
      }).join(''):'<p>Включите трек или микс, чтобы увидеть очередь.</p>'}
      ${remaining>=mw.pageSize?'<button class="small-button" data-extend>Ещё треки</button>':''}${remaining?'</div>':''}`;
    const list=mw.drawer.querySelector('.drawer-content');
    if(list){list.dataset.current=String(mw.state.current?.id);list.scrollTop=top}
  }

  function moveQueued(from,to) {
    if (from<=mw.state.queueIndex || to<=mw.state.queueIndex || from===to || from>=mw.state.queue.length || to>=mw.state.queue.length) return;
    const [item]=mw.state.queue.splice(from,1);
    mw.state.queue.splice(to,0,item);
    if (!mw.state.settings.shuffle) mw.state.queueSource=mw.state.queue.slice();
    mw.app.savePlayback();
    refreshDrawer();
  }

  return { closeDrawer, showQueue, refreshDrawer, moveQueued };
};
