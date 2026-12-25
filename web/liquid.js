(() => {
  'use strict';
  const root=document.documentElement, body=document.body, view=document.querySelector('#view');
  const enabled=()=>root.dataset.uiTheme==='liquid-glass';
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const motion=()=>enabled()&&!body.classList.contains('no-animations')&&!reduce.matches;
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  const controls='button,[role="button"],[role="menuitem"],[role="tab"],[role="switch"],summary,.chip-toggle,.themed-select,.side-card';
  const interactive=()=>!body.classList.contains('no-animations')&&!reduce.matches;
  const controlFor=e=>e.target.closest?.(controls);
  const blocked=b=>!b||b.matches(':disabled,[aria-disabled=true],.fs-lyric-line')||b.closest('[inert]');
  const responses=new WeakMap();
  function material(button){
    responses.get(button)?.cancel();
    const box=button.getBoundingClientRect();
    const base=getComputedStyle(button);
    const radius=base.borderTopLeftRadius;
    const round=box.width<=box.height*1.35;
    const amp=Math.min(.09,7/Math.max(1,box.width));
    const effect=button.animate([
      {scale:'1',borderRadius:radius},
      {scale:(1+amp)+' .94',borderRadius:round?'10px':'14px',filter:'brightness(1.16)',offset:.32},
      {scale:'.99 1.02',borderRadius:radius,offset:.77},
      {scale:'1',borderRadius:radius}
    ],{duration:390,easing:'ease-in-out'});
    responses.set(button,effect);
  }
  const selectable='button:is(.nav-item:not([data-view=likes]),.settings-index-button[data-category],.tab-button)';
  const groups=new Map();
  let press=null,drag=null,collectionRect=null;

  // A rounded slab has a flat center and a curved rim. Encode its inward
  // surface normals in R/G for Chromium to refract the live backdrop only.
  const svgNS='http://www.w3.org/2000/svg';
  const svg=name=>document.createElementNS(svgNS,name);
  const defs=svg('svg');
  defs.style.cssText='position:fixed;pointer-events:none;width:0;height:0;overflow:hidden';
  defs.setAttribute('aria-hidden','true');
  body.append(defs);
  const surfaces=new Map();
  let serial=0;
  const mapCache=new Map();
  function displacement(w,h,r,rim){
    const key=[w,h,r,rim].join(':');
    if(mapCache.has(key))return mapCache.get(key);
    const c=document.createElement('canvas'),s=Math.min(1,900/Math.max(w,h));
    c.width=Math.ceil(w*s);c.height=Math.ceil(h*s);
    const ctx=c.getContext('2d'),img=ctx.createImageData(c.width,c.height);
    for(let y=0;y<c.height;y++){
      const py=(y+.5)*h/c.height,dy=clamp(py,r,h-r)-py;
      for(let x=0;x<c.width;x++){
        const px=(x+.5)*w/c.width,dx=clamp(px,r,w-r)-px;
        const length=Math.sqrt(dx*dx+dy*dy),t=clamp((r-length)/rim,0,1);
        const gain=length>0&&t<1 ? 126*Math.pow(1-t,1.15)/length : 0;
        const i=(y*c.width+x)*4;
        img.data[i]=128+dx*gain;img.data[i+1]=128+dy*gain;img.data[i+3]=255;
      }
    }
    ctx.putImageData(img,0,0);
    const url=c.toDataURL();
    if(mapCache.size>=12)mapCache.delete(mapCache.keys().next().value);
    mapCache.set(key,url);
    return url;
  }
  function updateMap(el){
    const surface=surfaces.get(el);
    if(!surface)return;
    const w=el.offsetWidth,h=el.offsetHeight;
    if(!w||!h||surface.size===w+'x'+h)return;
    surface.size=w+'x'+h;
    const r=Math.min(w/2,h/2,parseFloat(getComputedStyle(el).borderTopLeftRadius)||20);
    const rim=Math.min(r,el.classList.contains('lg-drop')?10:23);
    surface.map.setAttribute('scale',String(rim*2.15));
    surface.img.setAttribute('href',displacement(w,h,r,rim));
    el.style.setProperty('--lg-map','url(#'+surface.filter.id+')');
    el.setAttribute('data-lens','');
  }
  const lensResize=new ResizeObserver(entries=>{
    for(const {target} of entries){
      const item=surfaces.get(target);
      if(!item)continue;
      clearTimeout(item.timer);
      item.timer=setTimeout(()=>updateMap(target),105);
    }
  });
  function addLens(el){
    if(surfaces.has(el)||body.classList.contains('low-spec')||!CSS.supports('backdrop-filter','url(#lens)'))return;
    const filter=svg('filter'),img=svg('feImage'),map=svg('feDisplacementMap');
    filter.id='refraction-'+(++serial);
    for(const [k,v] of Object.entries({x:0,y:0,width:'100%',height:'100%'})){
      filter.setAttribute(k,v);img.setAttribute(k,v);
    }
    filter.setAttribute('color-interpolation-filters','sRGB');
    img.setAttribute('preserveAspectRatio','none');img.setAttribute('result','normals');
    map.setAttribute('in','SourceGraphic');map.setAttribute('in2','normals');
    map.setAttribute('xChannelSelector','R');map.setAttribute('yChannelSelector','G');
    filter.append(img,map);defs.append(filter);
    surfaces.set(el,{filter,img,map});updateMap(el);lensResize.observe(el);
  }
  function removeLens(el){
    const item=surfaces.get(el);if(!item)return;
    lensResize.unobserve(el);clearTimeout(item.timer);item.filter.remove();
    el.style.removeProperty('--lg-map');el.removeAttribute('data-lens');surfaces.delete(el);
  }

  // The lens moves separately from the labels. Remember the outgoing tab
  // when the collection replaces its entire DOM after a selection.
  function bounds(button){
    return {x:button.offsetLeft,y:button.offsetTop,w:button.offsetWidth,h:button.offsetHeight};
  }
  function place(group,rect,animate){
    const {drop}=group;
    const prev=group.rect;
    if(prev&&Object.keys(rect).every(k=>prev[k]===rect[k]))return;
    const old=animate&&prev&&motion()?drop.getBoundingClientRect():null;
    group.rect=rect;
    group.animation?.cancel();
    Object.assign(drop.style,{left:rect.x+'px',top:rect.y+'px',width:rect.w+'px',height:rect.h+'px'});
    if(!old||!old.width)return;
    const now=drop.getBoundingClientRect();
    const dx=old.x-now.x+(old.width-now.width)/2,dy=old.y-now.y+(old.height-now.height)/2;
    const horizontal=Math.abs(dx)>Math.abs(dy);
    const stretch=Math.min(.32,Math.hypot(dx,dy)/200);
    group.animation=drop.animate([
      {transform:'translate('+dx+'px,'+dy+'px) scale('+old.width/rect.w+','+old.height/rect.h+')'},
      {transform:'translate('+dx*.45+'px,'+dy*.45+'px) scale('+(horizontal?1+stretch:.94)+','+(horizontal ? .94 : 1+stretch)+')',offset:.32},
      {transform:'translate('+(-dx*.023)+'px,'+(-dy*.023)+'px) scale(.99)',offset:.75},
      {transform:'none'}
    ],{duration:420,easing:'cubic-bezier(.22,.62,.35,1)'});
  }
  function align(group){
    if(group===drag?.group)return;
    const button=group.node.querySelector(selectable+'.is-active');
    if(!button?.offsetWidth){group.drop.hidden=true;group.rect=null;return}
    group.drop.hidden=false;
    const changed=group.active!==button;
    group.active=button;
    place(group,bounds(button),changed);
  }
  function attach(node){
    const drop=document.createElement('span');
    drop.setAttribute('aria-hidden','true');drop.className='lg-drop';
    node.classList.add('lg-group');
    if(getComputedStyle(node).position==='static')node.classList.add('lg-relative');
    node.append(drop);
    const group={node,drop};
    groups.set(node,group);
    if(node.matches('.collection-tabs')&&collectionRect)place(group,collectionRect,false);
    align(group);
    // A rail resize only changes the nav width. One observation covers all rows.
    const resize=new ResizeObserver(()=>align(group));
    const observe=new MutationObserver(()=>align(group));
    resize.observe(node);
    for(const b of node.querySelectorAll(selectable)){
      if(!node.matches('.sidebar .nav'))resize.observe(b);
      observe.observe(b,{attributes:true,attributeFilter:['class','hidden','style']});
    }
    group.dispose=()=>{
      if(drag?.group===group)drag=null;
      resize.disconnect();observe.disconnect();removeLens(drop);drop.remove();
      node.classList.remove('lg-group','lg-relative');groups.delete(node);
    };
  }
  const main=document.querySelector('.app-shell .main');
  function sync(){
    const active=enabled();
    for(const [node,g] of groups){
      if(active&&node.isConnected&&g.drop.isConnected)continue;
      if(node.matches('.collection-tabs'))collectionRect=g.rect;
      g.dispose();
    }
    if(!motion()){clearPress();cancelDrag()}
    if(active){
      for(const node of document.querySelectorAll('.sidebar .nav,#view .settings-index,#view .collection-tabs')){
        if(!groups.has(node))attach(node);
      }
    }
    collectionRect=null;
    if(!active||body.classList.contains('low-spec')){
      for(const el of surfaces.keys())removeLens(el);
    }else{
      for(const el of document.querySelectorAll('.lg-drop'))addLens(el);

    }
  }

  function cancelDrag(){
    if(!drag)return;
    const {group}=drag;drag=null;
    group.drop.classList.remove('dragging');group.active=null;align(group);
  }
  function moveDrag(e){
    const {group,x,y}=drag;
    if(!drag.moved&&Math.hypot(e.clientX-x,e.clientY-y)<5)return;
    drag.moved=true;
    const box=group.node.getBoundingClientRect();
    let closest,dist=Infinity,first=Infinity,last=-Infinity;
    for(const button of group.node.querySelectorAll(selectable)){
      if(!button.offsetWidth||button.disabled)continue;
      first=Math.min(first,button.offsetTop);
      last=Math.max(last,button.offsetTop+button.offsetHeight);
      const r=button.getBoundingClientRect();
      const d=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
      if(d<dist){dist=d;closest=button}
    }
    if(!closest)return;
    const inside=e.clientX>=box.left-12&&e.clientX<=box.right+12&&e.clientY>=box.top-12&&e.clientY<=box.bottom+12;
    drag.target=inside?closest:null;
    const rect=bounds(closest);
    const vertical=!group.node.matches('.collection-tabs');
    const nx=e.clientX-box.left+group.node.scrollLeft-rect.w/2;
    const ny=e.clientY-box.top+group.node.scrollTop-rect.h/2;
    if(vertical){
      rect.y=clamp(ny,first,last-rect.h);
      const pointerY=ny+rect.h/2;
      if(pointerY<first-6||pointerY>last+6)drag.target=null;
    }
    else rect.x=clamp(nx,0,group.node.scrollWidth-rect.w);
    group.drop.classList.add('dragging');group.drop.hidden=false;
    place(group,rect,false);
  }

  // Only the pressed button is animated. A damped spring follows pointer
  // motion, with a tighter travel limit in the compact transport controls.
  const props=['--lg-sx','--lg-sy','--lg-x','--lg-y','--lg-px','--lg-py','--lg-a'];
  function clearPress(){
    if(!press)return;
    cancelAnimationFrame(press.frame);
    const {button}=press;press=null;
    button.classList.remove('lg-press','lg-art');
    for(const prop of props)button.style.removeProperty(prop);
  }
  function spring(time){
    const p=press;
    if(!p||!p.button.isConnected||!motion()){clearPress();return}
    const dt=clamp((time-p.last)/1000,.001,.032);p.last=time;
    const {button,rect}=p,style=button.style;
    const down=p.down||time-p.start<80;
    const dx=p.px-rect.width/2,dy=p.py-rect.height/2;
    const travel=p.compact?3:8;
    const targets=down?[1,travel*Math.tanh(dx/75),travel*Math.tanh(dy/75)]:[0,0,0];
    let still=true;
    for(let i=0;i<3;i++){
      const delta=targets[i]-p.values[i];
      p.v[i]+=(delta*480-p.v[i]*31)*dt;
      p.values[i]+=p.v[i]*dt;
      if(Math.abs(delta)>.001||Math.abs(p.v[i])>.01)still=false;
    }
    if(still&&!down){clearPress();return}
    const [amount,x,y]=p.values;
    const grow=1+amount*Math.min(p.compact ? .08 : .11,10/rect.width);
    const stretch=1+(Math.abs(x)-Math.abs(y))*.006;
    const values=[grow*stretch,grow/stretch,x+'px',y+'px',p.px+'px',p.py+'px',clamp(amount*.26,0,.32)];
    props.forEach((key,i)=>style.setProperty(key,values[i]));
    p.frame=still?0:requestAnimationFrame(spring);
  }
  function wake(){
    if(press.frame)return;
    press.last=performance.now();press.frame=requestAnimationFrame(spring);
  }
  function release(e){
    if(press&&(!e||e.pointerId===press.id)){press.down=false;wake()}
    if(!drag||e&&e.pointerId!==drag.id)return;
    const {target,moved}=drag;cancelDrag();
    if(moved&&e?.type==='pointerup'){
      // Suppress only the native click generated by this completed drag.
      const stop=click=>{
        if(click.pointerId===e.pointerId&&click.detail){click.preventDefault();click.stopImmediatePropagation()}
      };
      window.addEventListener('click',stop,true);
      setTimeout(()=>window.removeEventListener('click',stop,true),0);
      target?.click();
    }
  }
  function begin(button,x,y,id){
    if(blocked(button)||!interactive())return;
    if(root.dataset.uiTheme==='md3e'){material(button);return}
    if(!enabled())return;
    clearPress();
    const group=groups.get(button.parentElement);
    if(group&&button.matches(selectable)){
      if(id!==-1)drag={group,id,x,y};
    }

    const rect=button.getBoundingClientRect();
    if(!rect.width)return;
    press={button,rect,id,down:id!==-1,start:performance.now(),
      px:x-rect.x,py:y-rect.y,values:[0,0,0],v:[0,0,0],compact:rect.width<48};
    button.classList.toggle('lg-art',getComputedStyle(button).backgroundImage.includes('url('));
    button.classList.add('lg-press');wake();
  }
  document.addEventListener('pointerdown',e=>{
    if(e.isPrimary&&e.button===0)begin(controlFor(e),e.clientX,e.clientY,e.pointerId);
  },true);
  document.addEventListener('keydown',e=>{
    if(e.repeat||!['Enter',' '].includes(e.key))return;
    const button=controlFor(e);if(blocked(button))return;
    const box=button.getBoundingClientRect();
    begin(button,box.x+box.width/2,box.y+box.height/2,-1);
  },true);
  window.addEventListener('pointermove',e=>{
    if(drag?.id===e.pointerId){moveDrag(e);if(drag?.moved)clearPress()}
    if(press?.id===e.pointerId&&press.down){
      press.px=e.clientX-press.rect.x;press.py=e.clientY-press.rect.y;wake();
    }
  },{capture:true,passive:true});
  for(const type of ['pointerup','pointercancel'])window.addEventListener(type,release,true);
  window.addEventListener('blur',()=>{cancelDrag();clearPress()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelDrag();clearPress()}});
  const observe=new MutationObserver(sync);
  observe.observe(root,{attributes:true,attributeFilter:['data-ui-theme','data-wallpaper','data-palette-background-alt']});
  observe.observe(view,{childList:true});
  let mode='';
  new MutationObserver(()=>{
    const next=['low-spec','no-animations'].map(c=>body.classList.contains(c)).join();
    if(next!==mode){mode=next;sync()}
  }).observe(body,{attributes:true,attributeFilter:['class']});
  const cover=document.querySelector('#player-cover');
  const syncArt=()=>{
    const image=cover.style.backgroundImage;
    document.querySelector('#player').style.setProperty('--playing-art',image||'none');
  };
  new MutationObserver(syncArt).observe(cover,{attributes:true,attributeFilter:['style']});
  syncArt();
  sync();
})();
