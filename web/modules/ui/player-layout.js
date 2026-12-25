'use strict';

window.byazenModules.playerLayout=(()=>{
  const groups=[
    ['shuffle','dislike','prev','play','next','like','repeat'],
    ['speed','queue','eq','volume']
  ];
  const aliases={like:'.action-like',speed:'#quick-speed',queue:'#desk-queue',eq:'#player-eq',volume:'.volume-wrap'};
  const names={shuffle:'Перемешать',dislike:'Не нравится',prev:'Предыдущий',play:'Воспроизведение',next:'Следующий',like:'Нравится',repeat:'Повтор',speed:'Скорость',queue:'Очередь',eq:'Эквалайзер',volume:'Громкость',cover:'Обложка',title:'Название',artist:'Исполнитель',progress:'Прогресс'};
  const optional=['cover','title','artist','progress','shuffle','dislike','like','repeat','eq','volume'];
  const node=key=>document.querySelector('#player '+(aliases[key]||'#'+key+'-button'));
  const order=(layout,keys)=>{
    const saved=layout.order;
    return Array.isArray(saved)?[...new Set([...saved.filter(x=>keys.includes(x)),...keys])]:[...keys];
  };
  function apply(layout){
    for(const keys of groups)order(layout,keys).forEach((key,i)=>{
      const el=node(key);
      if(el)el.style.order=String(i);
    });
  }
  function edit(mw){
    const dialog=document.createElement('dialog');
    dialog.className='desk-dialog layout-editor';
    let draft={...mw.state.settings.playerLayout},selected=null;
    dialog.innerHTML='<header><h2>Раскладка плеера</h2><button class="small-button" aria-label="Закрыть">×</button></header>'+
      '<p>Перетащи кнопку на другую или нажми две кнопки по очереди, чтобы поменять их местами внутри группы.</p>'+
      '<div class="layout-preview"></div><h3>Показывать в плеере</h3><div class="layout-options"></div>'+
      '<footer><button class="small-button" data-reset>Сбросить</button><button class="primary-button" data-save>Готово</button></footer>';
    const preview=dialog.querySelector('.layout-preview');
    function move(a,b){
      const keys=groups.find(row=>row.includes(a)&&row.includes(b));
      if(!keys)return;
      const all=groups.flatMap(row=>order(draft,row));
      const i=all.indexOf(a),j=all.indexOf(b);
      [all[i],all[j]]=[all[j],all[i]];
      draft.order=all;selected=null;paint();
      preview.querySelector('[data-key="'+a+'"]').focus({preventScroll:true});
    }
    function paint(){
      preview.replaceChildren();
      for(const keys of groups){
        const row=document.createElement('div');
        for(const key of order(draft,keys)){
          if(draft[key]===false)continue;
          const el=document.createElement('button');
          el.title=names[key];el.setAttribute('aria-label',names[key]);el.dataset.key=key;
          const svg=node(key)?.querySelector('svg');
          if(svg&&key!=='play'){
            const copy=svg.cloneNode(true);
            copy.removeAttribute('id');copy.removeAttribute('class');
            el.append(copy);
          }
          else el.textContent=key==='speed'?'1×':'▶';
          el.draggable=true;
          el.ondragstart=e=>{e.dataTransfer.setData('text/plain',key);e.dataTransfer.effectAllowed='move'};
          el.ondragover=e=>{e.preventDefault();el.classList.add('target')};
          el.ondragleave=()=>el.classList.remove('target');
          el.ondrop=e=>{e.preventDefault();el.classList.remove('target');move(e.dataTransfer.getData('text/plain'),key)};
          el.onclick=()=>{
            if(selected&&keys.includes(selected)){move(selected,key);return}
            preview.querySelector('.target')?.classList.remove('target');
            selected=key;el.classList.add('target');
          };
          row.append(el);
        }
        preview.append(row);
      }
    }
    function options(){
      const host=dialog.querySelector('.layout-options');host.replaceChildren();
      for(const key of optional){
        const label=document.createElement('label'),input=document.createElement('input');
        input.type='checkbox';input.className='switch';input.checked=draft[key]!==false;
        input.onchange=()=>{draft[key]=input.checked;selected=null;paint()};
        label.append(names[key],input);host.append(label);
      }
    }
    dialog.querySelector('header button').onclick=()=>dialog.close();
    dialog.querySelector('[data-reset]').onclick=()=>{draft={};selected=null;options();paint()};
    dialog.querySelector('[data-save]').onclick=()=>{
      mw.state.settings.playerLayout=draft;
      mw.applyAppearance();mw.scheduleSettingsSave();dialog.close();
    };
    dialog.onclose=()=>dialog.remove();
    document.body.append(dialog);options();paint();dialog.showModal();
  }
  return {apply,edit};
})();
