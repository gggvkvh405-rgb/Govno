'use strict';

window.byazenModules.createUiDashboard = function createUiDashboard(mw) {
  function showMix() {
    const mix = mw.state.openMix;
    if (!mix) return;
    mw.view.innerHTML = `<div class="mix-detail">${mix.winter ? mw.hooks.winter.artwork(mix.winter) : mw.artwork(mix)}<div>
      <div class="eyebrow">${mix.winter?'Зимний микс':mix.vibe?'По настроению':'Микс дня '+mix.number}</div><h1 class="page-title">${mw.esc(mix.mood)}</h1>
      <p>${mw.esc(mix.artists)} · ${mw.app.trackTotalDuration(mix.tracks)}</p>
      <button class="wave-play" data-desk="mix-play">${mw.icon('play')}Слушать</button></div></div>
      <div class="track-list">${mix.tracks.map((t,i)=>mw.trackRow(t,i,'mix')).join('')}</div>`;
  }

  function desktopPlayback(playing) {
    const play = mw.$('#wave-play');
    const info = mw.$('#seed-info span');
    if (info) {
      const seed=mw.state.waveSeed;
      const label=seed ? [seed.type==='artist'?'Волна по исполнителю':'Волна по треку',seed.title,seed.artist].filter(Boolean).join(' · ') : '';
      info.parentElement.hidden=!label;
      if (info.textContent!==label) {info.textContent=label;info.title=label}
    }
    const active = playing && mw.state.waveQueue && mw.state.current;
    if (play && !play.disabled) play.innerHTML = active
      ? mw.icon('pause') + '<span>Пауза</span>' : mw.icon('play') + '<span>Слушать</span>';
  }


  // Both layers use closed cycles with different periods. The x positions stay
  // fixed while the centreline and ribbon width evolve independently.
  function bannerRibbon(back) {
    const count=back?5:9, segments=12, steps=32;
    const name=back?'ribbon-depth':'ribbon-front';
    function geometry(phase) {
      const paths=[];
      for(let i=0;i<count;i++){
        const lane=i/(count-1)-.5;
        function y(x){
          const a=2*Math.PI*x;
          const p=phase+.32*lane;
          const center=back
            ? 159+41*Math.cos(a+.7-p)+26*Math.sin(2*a+.2+2*p)
            : 170+38*Math.sin(a-.8-p)+29*Math.sin(2*a+1.6+p)+12*Math.cos(3*a-2*p);
          const spread=back
            ? 61+38*Math.cos(2*a-1-p)
            : 79*Math.sin(a+.3+2*p)+49*Math.cos(2*a-.9-p);
          return center+lane*spread;
        }
        const dx=1100/segments;
        const slope=x=>(y(x+.0001)-y(x-.0001))/(.0002*segments*3);
        let path='M0 '+y(0).toFixed(2);
        for(let j=0;j<segments;j++){
          const a=j/segments,b=(j+1)/segments;
          path+='C'+[(j+1/3)*dx,y(a)+slope(a),(j+2/3)*dx,y(b)-slope(b),(j+1)*dx,y(b)].map(v=>v.toFixed(2)).join(' ');
        }
        paths.push(path);
      }
      return paths.join(' ');
    }
    const first=geometry(0);
    const frames=Array.from({length:steps+1},(_,i)=>{
      const d=i===steps?first:geometry(2*Math.PI*i/steps);
      return (100*i/steps)+'%{d:path("'+d+'")}';
    });
    const style=document.createElement('style');
    style.textContent='@keyframes '+name+'{'+frames.join('')+'}';
    document.head.append(style);
    return '<svg viewBox="0 0 1100 330" preserveAspectRatio="none"><path d="'+first+'"/></svg>';
  }

  function desktopHome() {
    const ready = mw.state.authed || mw.state.guest;
    const loading = mw.state.loadingHome || (ready && !mw.state.myWave.length && !mw.state.desktopLoaded);
    mw.view.innerHTML = `<div class="dashboard">
      <div class="hero-wave" aria-hidden="true">${mw.bannerArtwork}</div>
      <div class="wave-hero"><h1>Моя<span>волна</span></h1><div id="seed-info" hidden><span></span><button type="button" id="seed-clear" aria-label="Вернуться к обычной волне" title="Вернуться к обычной волне">${mw.icon('close')}</button></div>
        <div class="wave-actions">${ready ? `<button id="wave-play" class="wave-play" data-desk="play" ${loading?'disabled':''}>${loading?'Загрузка…':''}</button>
          <button class="wave-config" data-desk="tune" aria-label="Настроить волну" title="Настроить волну">${mw.icon('tune')}</button>` :
          `<button class="wave-play" data-action="login">Войти через Яндекс</button><button class="wave-config" data-action="guest">Слушать как гость</button>`}</div>
      </div>
      ${ready ? `<section id="mix-section" hidden><div class="desk-head"><h2>Ваши <em>миксы</em></h2>
        </div>
        <div id="mix-rail"></div></section>
        <section id="recent-shelf" class="recommendations"></section>` : `<section class="welcome"><h2>Ваша музыка в <em>ByAzen</em></h2><p>Без входа можно слушать открытые треки Audius и музыку из папки загрузок.</p><p>Лайки меняют подборку и сохраняются на этом устройстве.</p></section>`}
    </div>`;
    mw.hooks.winter?.mount();
    if (ready) {
      mw.refreshMixes();
      mw.refreshRecent();
      desktopPlayback(!mw.app.audio.paused);
      mw.$('#seed-clear').onclick=async event=>{
        const button=event.currentTarget;
        if (!mw.state.waveSeed || mw.state.loadingHome) return;
        const revision=++mw.state.waveRevision, current=mw.state.current;
        mw.state.loadingHome=true;
        button.disabled=true;
        const tracks=await mw.requestWaveBatch(false,revision).catch(()=>[]);
        if (revision!==mw.state.waveRevision) return;
        mw.state.loadingHome=false;
        button.disabled=false;
        if (current!==mw.state.current) return;
        if (!tracks.length) return mw.toast('Обычная волна пока недоступна. Попробуйте ещё раз.');
        mw.state.waveSeed=null;
        mw.state.myWave=tracks;
        mw.state.waveAutoLoadFailures=mw.state.waveAutoLoadNextAt=0;
        if (mw.state.view==='home') desktopHome();
        mw.playTrack(tracks[0],tracks,{force:true,keepOrder:true});
      };
    }
  }

  return { showMix, desktopPlayback, bannerRibbon, desktopHome };
};
