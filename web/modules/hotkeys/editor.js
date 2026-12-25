'use strict';

window.byazenModules.createHotkeysEditor = function createHotkeysEditor(mw) {
  function rowTrack(row) {
    const btn=row.querySelector('.row-play');
    return btn && mw.app.findTrack(btn.dataset.trackId,btn.dataset.list);
  }

  function refreshKeyHints(){
    const hint=mw.$('.search-box kbd');
    if(hint){
      hint.textContent=mw.keys.format(mw.bindings.local.search);
      hint.hidden=!mw.bindings.local.search;
    }
    const summary=mw.$('#hotkey-summary');
    if(summary) summary.textContent=mw.hooks.hotkeySummary();
  }

  function seekBy(delta){
    const audio=mw.app.audio;
    if(!Number.isFinite(audio.duration) || !audio.duration) return;
    audio.currentTime=Math.max(0,Math.min(audio.duration,audio.currentTime+delta));
  }

  function inView(action){
    if(mw.state.fullscreenOpen) mw.hooks.openFullscreen(false);
    action();
  }

  function localKey(event){
    if(event.defaultPrevented || event.isComposing || mw.$('dialog[open],:popover-open,.themed-select-menu,#overlay-host .modal')) return;
    const target=event.target;
    if(target?.isContentEditable || target?.closest?.('input,textarea,select,[role=textbox]')) return;
    if(['Space','Enter'].includes(event.code) && target?.closest?.('button,[role=button],a') && target.matches(':focus-visible')) return;
    const combo=mw.keys.fromEvent(event);
    if(!combo) return;
    const action=Object.keys(mw.bindings.local).find(id=>mw.bindings.local[id]===combo);
    if(!action) return;
    event.preventDefault();
    if(Object.values(mw.bindings.global).includes(combo) && !mw.unavailable.some(x=>x.combo===combo)) return;
    if(event.repeat && !['volumeDown','volumeUp','backward','forward'].includes(action)) return;
    mw.commands[action]();
  }

  function openKeys(){
    if(mw.editor?.node.open) return;
    const draft=mw.keys.normalize(mw.bindings);
    const node=mw.dialog('Горячие клавиши',`
      <div class="key-scope"><button data-scope="local" aria-pressed="true">В приложении</button>
        <button data-scope="global" aria-pressed="false">В фоновом режиме</button></div>
      <div class="key-hint"><span></span></div>
      <div class="key-list"></div>
      <div class="key-message" role="status" aria-live="polite"></div>
      <footer><button class="key-reset">По умолчанию</button><button class="key-cancel">Отмена</button>
        <button class="key-save">Сохранить</button></footer>`);
    node.id='keys-editor';
    node.classList.add('key-editor');
    const list=node.querySelector('.key-list'),message=node.querySelector('.key-message');
    const saveButton=node.querySelector('.key-save');
    let scope='local',saving=false;
    const session=mw.editor={node,recording:null,assign};
    function say(text,error=false){
      message.classList.toggle('key-error',error);
      message.textContent=text;
    }
    function row(id){
      const combo=draft[scope][id];
      const listening=session.recording===id;
      const label=mw.keys.labels[id];
      return `<div class="key-row${listening?' listening':''}">
        <span>${label}</span>
        <button class="key-combo" data-record="${id}" aria-label="${label}. ${mw.keys.format(combo)||'Назначить'}" aria-pressed="${listening}">
          ${listening?'Нажмите клавиши…':combo ? combo.split('+').map(k=>'<kbd>'+mw.esc(mw.keys.format(k))+'</kbd>').join('<i>+</i>'):'<small>Назначить</small>'}
        </button>
        <button class="key-clear" data-clear="${id}" aria-label="Убрать сочетание для команды «${label}»" title="Убрать сочетание" ${!combo?'disabled':''}>${mw.icon('close')}</button>
      </div>`;
    }
    function paint(focus){
      const top=list.scrollTop;
      for(const b of node.querySelectorAll('[data-scope]')) b.setAttribute('aria-pressed',String(b.dataset.scope===scope));
      node.querySelector('.key-hint span').textContent=scope==='global'?'Глобальные горячие клавиши работают и при свёрнутом окне.':'Выберите команду и нажмите новое сочетание. Раскладка клавиатуры не важна.';
      list.innerHTML=mw.keys.groups.map(([title,items])=>{
        const rows=items.filter(([id])=>Object.hasOwn(draft[scope],id));
        return rows.length?'<h3>'+title+'</h3>'+rows.map(([id])=>row(id)).join(''):'';
      }).join('');
      list.scrollTop=top;
      if(focus) list.querySelector('[data-record="'+focus+'"]')?.focus({preventScroll:true});
    }
    function conflictText(combo,taken){
      const where=taken.scope==='global'?'в фоновом режиме':'в приложении';
      return mw.keys.format(combo)+' уже назначено для «'+mw.keys.labels[taken.id]+'» '+where+'.';
    }
    function assign(combo){
      const id=session.recording;
      if(!id || saving) return;
      const issue=mw.keys.problem(combo,scope);
      if(issue) return say(issue,true);
      const taken=mw.keys.conflict(draft,scope,id,combo);
      if(taken) return say(conflictText(combo,taken),true);
      draft[scope][id]=combo;
      session.recording=null;
      paint(id);
      say('«'+mw.keys.labels[id]+'» — '+(mw.keys.format(combo)||'без сочетания'));
    }
    function cancelRecord(){
      if(!session.recording) return;
      const id=session.recording;
      session.recording=null;
      paint(id);say('');
    }
    function record(event){
      if(!node.open || !session.recording) return;
      event.stopImmediatePropagation();
      if(event.code==='Tab') {cancelRecord();return;}
      event.preventDefault();
      if(event.key==='Escape') return cancelRecord();
      if(event.repeat || event.isComposing || /^(Control|Shift|Alt|Meta)(Left|Right)$/.test(event.code)) return;
      const combo=mw.keys.fromEvent(event);
      if(!combo) return say('Выберите букву, цифру, стрелку или функциональную клавишу.',true);
      assign(combo);
    }
    window.addEventListener('keydown',record,true);
    window.addEventListener('blur',cancelRecord);
    node.addEventListener('close',()=>{
      window.removeEventListener('keydown',record,true);
      window.removeEventListener('blur',cancelRecord);
      if(mw.editor===session) mw.editor=null;
    });
    node.addEventListener('cancel',event=>{
      if(saving || session.recording) {event.preventDefault();cancelRecord();}
    });
    node.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(!button || saving) return;
      const data=button.dataset;
      if(data.record){
        session.recording=session.recording===data.record?null:data.record;
        paint(data.record);
        say(session.recording?'Нажмите сочетание. Esc отменяет запись.':'');
      }else if(data.clear){
        session.recording=data.clear;
        assign('');
      }else if(data.scope){
        session.recording=null;scope=data.scope;paint();list.scrollTop=0;
        say(scope==='global' && mw.unavailable.length?'Заняты в Windows — '+mw.unavailable.map(x=>mw.keys.format(x.combo)).join(', '):'',scope==='global' && !!mw.unavailable.length);
      }else if(button.classList.contains('key-reset')){
        session.recording=null;
        draft[scope]=mw.keys.defaults(scope);
        paint();say('Восстановлены стандартные сочетания этой вкладки.');
      }else if(button.classList.contains('key-cancel')) node.close();
    });
    saveButton.onclick=async()=>{
      if(saving) return;
      cancelRecord();
      for(const tab of ['local','global']) for(const [id,combo] of Object.entries(draft[tab])){
        const taken=mw.keys.conflict(draft,tab,id,combo);
        if(taken){
          scope=tab;paint(id);list.querySelector('[data-record="'+id+'"]').scrollIntoView({block:'nearest'});
          return say(conflictText(combo,taken),true);
        }
      }
      saving=true;node.inert=true;
      try{
        if (mw.state.saveTimer) mw.app.flushSettings();
        const patch={globalHotkeys:true,hotkeys:draft};
        const result=await mw.api.configureHotkeys(patch);
        if(!result?.ok){
          if(result?.failed?.length){
            const {action,combo}=result.failed[0];
            scope='global';paint();
            list.querySelector('[data-record="'+action+'"]')?.scrollIntoView({block:'nearest'});
            return say(mw.keys.format(combo)+' занято или недоступно в Windows. Выберите другое сочетание для «'+mw.keys.labels[action]+'».',true);
          }
          return say(result?.error||'Не удалось сохранить горячие клавиши.',true);
        }
        mw.bindings=draft;
        Object.assign(mw.state.settings,patch);
        mw.unavailable=result.failed||[];
        refreshKeyHints();
        node.close();
        mw.toast(mw.unavailable.length?'Сохранено. Часть сочетаний занята в Windows.':'Горячие клавиши сохранены');
      }catch(_){say('Не удалось сохранить горячие клавиши.',true);}
      finally{node.inert=false;saving=false;}
    };
    paint();
    if(mw.unavailable.length) node.querySelector('[data-scope=global]').click();
  }

  return { rowTrack, refreshKeyHints, seekBy, inView, localKey, openKeys };
};
