'use strict';

window.byazenModules.createUiOnboarding = function createUiOnboarding(mw) {
  function worldBar(label,close) {
    return `<header class="world-bar"><img src="assets/logo.png" alt=""><b>ByAzen</b><span>${label}</span>
      <button type="button" data-extra-action="${close}" title="Закрыть (Esc)" aria-label="Закрыть">${mw.icon('close')}</button></header>`;
  }

  function focusWorld(previous) {
    const world=mw.overlay.querySelector('.world');
    const buttons=[...world.querySelectorAll('button')];
    const matching=previous && buttons.find(b=>JSON.stringify({...b.dataset})===previous);
    (matching || world.querySelector('[data-extra-action="onboarding-next"],[data-extra-action="onboarding-login"],[data-extra-action="onboarding-finish"]') || world.querySelector('.edit-local-profile,.profile-stats-link') || world.querySelector('.world-bar>button')).focus({preventScroll:true});
  }

  function releaseDemo(){
    mw.demoScene?.destroy();
    mw.demoScene=null;
    mw.demoAudio?.close().catch(()=>{});
    mw.demoAudio=null;
  }

  function previewSetup(){
    const node=mw.overlay.querySelector('.setup-preview');
    releaseDemo();
    if(!node)return;
    const s=mw.state.settings,n=mw.onboardingStepIndex;
    const cover='<div class="sample-art cover-shape-demo"><img src="assets/logo.png" alt=""></div>';
    const track=(title,artist,time)=>`<div class="sample-row">${s.showCovers?cover:''}<span><b>${title}</b><small>${artist}</small></span><small>${time}</small></div>`;
    if(n===1){
      node.dataset.tone=mw.coverModeValue(s.coverTheme);
      node.classList.toggle('tight',s.listDensity==='compact');
      node.innerHTML=track('Полночь','Моя волна','3:42')+track('Тёплый свет','Любимое','2:57');
    }
    if(n===2){
      const mode=s.fullscreenStyle||'cover';
      const label=mw.wizardOptions.fullscreenStyle.find(([id])=>id===mode)?.[1]||'Обложка';
      const waves=s.showWave?`<div class="sample-wave">${Array.from({length:27},(_,i)=>`<i style="height:${Math.round(15+80*Math.abs(Math.sin(i*(s.visualizerMode==='wave'?.2:1.75))))}%;animation-delay:-${i*61}ms"></i>`).join('')}</div>`:'';
      node.innerHTML=`<div class="sample-player" data-spin="${mw.escapeAttr(s.coverMotion)}">${cover}<div><b>${label}</b><small>${mw.wizardOptions.coverShape.find(([id])=>id===s.coverShape)?.[1]||'Обложка'}</small>${waves}</div></div>`;
      if(mode!=='cover'){
        const stage=document.createElement('div');stage.className='demo-stage';node.prepend(stage);
        const fallback=()=>{if(stage.isConnected)stage.textContent='Для 3D нужен WebGL';};
        import('../visualizer3d/scene.mjs').then(mod=>{
          if(!stage.isConnected)return;
          mw.demoScene=mod.createPlayer(stage,{state:{settings:s,current:{id:'example',duration:180000}},audio:mw.app.audio,audioEls:[],api:mw.app.api},fallback,mode);
          mw.demoScene.sync(true);
        }).catch(fallback);
      }
    }
    if(n===3){
      const seconds=Number(s.crossfade)||0;
      const text={lossless:'Без потерь · больше трафика',hq:'Высокое · баланс качества и трафика',nq:'Обычное · экономия трафика'};
      node.innerHTML=`<b>${text[s.quality]||'Качество звука'}</b><div class="sample-fade" style="--overlap:${Math.min(36,seconds*3)}%"><span>Трек 1</span><span>Трек 2</span></div>
        <small>${seconds?'Второй трек начнётся за '+seconds+' с до конца первого.':'Следующий трек начнётся после первого.'}</small>
        <button type="button" class="small-button" data-tone-demo>Послушать переход</button>`;
      const play=node.querySelector('[data-tone-demo]');
      play.onclick=()=>{
        if(mw.demoAudio){previewSetup();return;}
        const ctx=mw.demoAudio=new AudioContext(),start=ctx.currentTime+.05;
        const overlap=seconds/4,span=1.3+overlap;
        play.textContent='Остановить пример'+(seconds?' · ускорено в 4 раза':'');
        for(const second of [false,true]){
          const osc=ctx.createOscillator(),gain=ctx.createGain(),t=start+(second?1.3:0);
          osc.frequency.value=second?329.63:261.63;
          gain.gain.setValueAtTime(0,t);
          gain.gain.linearRampToValueAtTime(.055,t+(second&&overlap?overlap:.09));
          gain.gain.setValueAtTime(.055,t+span-(!second&&overlap?overlap:.12));
          gain.gain.linearRampToValueAtTime(0,t+span);
          osc.connect(gain);gain.connect(ctx.destination);
          if(second)osc.onended=()=>{if(ctx===mw.demoAudio)previewSetup()};
          osc.start(t);osc.stop(t+span);
        }
      };
    }
    if(n===4){
      const labels=['Заставка','Продолжить трек','Закрыть окно'];
      const notes=[s.startupAnimation?'Прыжок котика':'Без заставки',s.autostart?'С последней позиции':'Оставить на паузе',s.minimizeToTray?'Свернуть в трей':'Завершить работу'];
      node.innerHTML=labels.map((v,i)=>`<div class="sample-row"><small>${v}</small><b>${notes[i]}</b></div>`).join('')+`<small>${s.animations?'Плавные переходы':'Мгновенные переходы'} · ${s.autoCheckUpdates?'Автопроверка обновлений':'Ручные обновления'}</small>`;
    }
  }

  function onboardingRender() {
    const s=mw.state.settings, n=mw.onboardingStepIndex;
    const previous=mw.overlay.querySelector('.wizard button:focus');
    const focus=previous && JSON.stringify({...previous.dataset});
    const old=mw.overlay.querySelector('.wizard');
    const same=Number(old?.dataset.step)===n;
    const scroll=same?old.querySelector('.world-scroll').scrollTop:0;
    const choice=(title,rows,current,attrs)=>`<div class="setup-group"><strong>${title}</strong><div class="setup-options">${rows.map(([id,text])=>`<button type="button" ${attrs(id)} aria-pressed="${id===current}">${text}</button>`).join('')}</div></div>`;
    const options=(key,title)=>choice(title,mw.wizardOptions[key],s[key]??mw.wizardOptions[key][0][0],id=>`data-extra-action="setup-choice" data-key="${key}" data-value="${id}"`);
    const toggle=(key,text)=>`<label class="profile-field"><span>${text}</span><input type="checkbox" class="switch" aria-label="${text}" data-setting="${key}" ${s[key]?'checked':''}></label>`;
    const cover=mw.coverModeValue(s.coverTheme);
    let title,content;
    if(n===0){
      title='Добро пожаловать в ByAzen';
      content=`<p>Выбери оформление, настрой плеер и звук, затем войди в Яндекс Музыку или продолжи как гость. Любой параметр можно изменить позже.</p>
        <div class="welcome-art"><img src="assets/logo.png" alt=""><div><strong>Твоя музыка</strong><small>Любимые треки, плейлисты и Моя волна</small></div></div>`;
    }else if(n===1){
      title='Как будет выглядеть приложение?';
      content=choice('Стиль интерфейса',[['liquid-glass','Liquid Glass'],['md3e','Material 3']],s.uiTheme,id=>`data-extra-action="onboarding-theme" data-onboarding-theme="${id}"`)
        +choice('Палитра',[['dark','Тёмная'],['light','Светлая']],['mono-light','liquid-glass-light','md3e','cream'].includes(s.themePreset)?'light':'dark',id=>`data-extra-action="onboarding-tone" data-tone="${id}"`)
        +choice('Цвета по обложке трека',[['off','Выключены'],['dark','Тёмные'],['light','Светлые']],cover,id=>`data-extra-action="onboarding-cover" data-cover-mode="${id}"`)
        + options('listDensity','Плотность списков')+toggle('showCovers','Обложки в списках');
    }else if(n===2){
      title='Выбери вид плеера';
      content=options('fullscreenStyle','Полноэкранный режим')+options('coverShape','Форма обложки')
        +options('coverMotion','Вращение обложки')+toggle('showWave','Визуализатор в плеере')+options('visualizerMode','Вид визуализатора');
    }else if(n===3){
      title='Настрой звучание';
      content=options('quality','Качество воспроизведения и загрузок')+options('crossfade','Плавный переход между треками')
        +toggle('uiSounds','Звуки интерфейса')+toggle('startupSound','Звук при запуске')
        +toggle('preferLocalFiles','Предпочитать локальные файлы');
    }else if(n===4){
      title='Запуск и работа в фоне';
      content=toggle('startupAnimation','Заставка с котиком')+toggle('animations','Плавные анимации')
        +toggle('autostart','Возобновлять музыку при запуске')+toggle('minimizeToTray','Сворачивать в трей при закрытии')
        +toggle('autoCheckUpdates','Проверять обновления при запуске');
    }else{
      title=mw.state.authed?'Всё готово':'Подключи музыку';
      content=mw.state.authed?`<p>Яндекс Музыка · Твой профиль — ${mw.escapeHtml(mw.state.user?.name||'Слушатель')}.</p>`:
        `<p>Без входа доступны открытые треки Audius и музыка из папки загрузок. Лайки меняют подборку и сохраняются здесь. Вход в Яндекс подключает твою коллекцию.</p>
        <div class="setup-options">${mw.smallButton('onboarding-login','Войти через Яндекс')}${mw.state.guest?'':mw.smallButton('onboarding-guest','Слушать как гость')}</div>`;
    }
    const last=n===mw.steps.length-1;
    mw.overlay.innerHTML=`<div class="modal-backdrop world-backdrop"><section class="modal world wizard" role="dialog" aria-modal="true" aria-label="Настройка ByAzen" data-step="${n}">
      ${worldBar('Мастер настройки','onboarding-close')}
      <div class="world-scroll"><div class="setup-layout">
      <aside><ol aria-label="Этапы настройки">${mw.steps.map((label,i)=>`<li ${i===n?'aria-current="step"':''} class="${i<n?'passed':''}"><button type="button" class="step-link" data-extra-action="wizard-step" data-step-index="${i}"><b>${i<n?'✓':i+1}</b><span>${label}</span></button></li>`).join('')}</ol>${n>0 && n<5?'<div class="setup-preview" aria-label="Пример"></div>':''}</aside>
      <div class="setup-content">
        <small>Шаг ${n+1} из ${mw.steps.length}</small><h1>${title}</h1>
        <div class="step-progress" aria-hidden="true"><i style="width:${100*(n+1)/mw.steps.length}%"></i></div>
        <p class="step-guide">${['Можно перейти сразу к нужному шагу в меню этапов.','Цвета по обложке будут меняться вместе с треком.','Вид визуализатора можно сменить в настройках плеера.','Выбранные параметры применятся и к следующему треку.','Для работы от батареи попробуй режим сниженной нагрузки.','Вернуться к этим шагам можно из настроек приложения.'][n]}</p>
        ${content}
        <footer>${mw.smallButton(n?'onboarding-prev':'onboarding-skip',n?'Назад':'Пропустить')}
        ${mw.smallButton(last?'onboarding-finish':'onboarding-next',last?(!mw.state.authed&&!mw.state.guest?'Войти позже':'Готово'):n?'Далее':'Начать настройку')}</footer>
      </div></div></div></section></div>`;
    const world=mw.overlay.querySelector('.wizard');
    if(old)world.parentElement.classList.add('setup-next');
    previewSetup();
    if(same)world.classList.add('same-step');
    world.querySelector('.world-scroll').scrollTop=scroll;
    focusWorld(same && focus);
  }

  function openOnboarding(force) {
    if (!force && mw.state.settings.onboardingDone) return;
    if(!mw.overlay || (!force && mw.overlay.children.length))return;
    mw.onboardingStepIndex = 0;
    onboardingRender();
  }

  function finishOnboarding() {
    mw.state.settings.onboardingDone = true;
    mw.app.flushSettings();
    if(mw.state.view==='settings')mw.app.renderSettings();
    mw.fadeOutOverlay();
  }

  return { worldBar, focusWorld, releaseDemo, previewSetup, onboardingRender, openOnboarding, finishOnboarding };
};
