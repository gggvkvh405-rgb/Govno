(async()=>{
const wait=ms=>new Promise(r=>setTimeout(r,ms)),stats={},save=()=>window.__TAURI__.core.invoke("dispatch",{channel:"qa",payload:stats});
try{
await wait(4000);
const app=window.__byazenApp,api=app.api;
async function settled(selector) {
  const el=document.querySelector(selector);
  if(!el)return;
  const animations=el.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity);
  if(animations.length)await Promise.race([Promise.allSettled(animations.map(a=>a.finished)),wait(1200)]);
}
const measure=sel=>{const box=document.querySelector(sel)?.getBoundingClientRect();return box?[box.width,box.height]:null};
stats.origin=location.origin;stats.banner=measure('.wave-hero'); stats.sidebar=measure(".sidebar");stats.viewport=[innerWidth,innerHeight];stats.snow=measure("#winter-snow");stats.winterArt=document.querySelectorAll('.pendants .pendant').length;
{
 const balls=document.querySelectorAll('.pendants .pendant');
 if(balls.length===3){
   const lines=balls[2].querySelector('g[clip-path] path');
   const start=lines.getAttribute('d');
   const wasPlaying=document.body.classList.contains('is-playing');
   document.body.classList.add('is-playing');
   await wait(550);
   stats.movingBall=lines.getAttribute('d')!==start;
   document.body.classList.toggle('is-playing',wasPlaying);
 }
 const initialTheme=app.state.settings.uiTheme;
 stats.bannerButtons={};
 for(const theme of ['liquid-glass','md3e']){
   app.state.settings.uiTheme=theme;app.applyAppearance();await wait(400);
   const actions=[...document.querySelectorAll('.wave-actions button')].filter(el=>el.offsetWidth);
   const cy=el=>{const r=el.getBoundingClientRect();return r.top+r.height/2};
   const offsets=actions.map(el=>Math.max(0,...[...el.querySelectorAll('svg,span')].map(child=>Math.abs(cy(child)-cy(el)))));
   const date=document.querySelector('.frost-date');
   stats.bannerButtons[theme]=[offsets,date?Math.round(date.getBoundingClientRect().top-document.querySelector('.titlebar').getBoundingClientRect().bottom):null];
   if(!actions.length||offsets.some(n=>n>1))throw Error('Wave label alignment '+theme);
 }
 app.state.settings.uiTheme=initialTheme;app.applyAppearance();await wait(300);
 const prevQueue=app.state.queue,prevIndex=app.state.queueIndex;
 app.state.queue=Array.from({length:26},(_,i)=>({id:String(i+20),title:'Title '+i,artist:'Artist',duration:120000}));
 app.state.queueIndex=0;
 app.hooks.toggleQueue();await wait(450);
 const drawer=document.querySelector('#queue-drawer'),rect=el=>el.getBoundingClientRect();
 const list=drawer.querySelector('.drawer-content');
 stats.queueLayout=[rect(drawer).left-rect(document.querySelector('#view')).right,rect(drawer).width,list.clientHeight,list.scrollHeight,drawer.querySelectorAll('.drawer-row').length];
 if(list.scrollHeight<=list.clientHeight||drawer.querySelectorAll('.drawer-row').length!==26)throw Error('Queue layout');
 app.hooks.toggleQueue();app.state.queue=prevQueue;app.state.queueIndex=prevIndex;await wait(380);
 const tune=document.querySelector('[data-desk=tune]');
 tune.click();await wait(250);
 const form=document.querySelector('.radio-settings'),box=form.closest('.desk-dialog');
 const genres=document.createElement('div');genres.className='radio-styles';
 for(let i=0;i<17;i++){const label=document.createElement('label');label.textContent='Electronic pop';genres.append(label)}
 form.querySelector('.radio-styles')?.remove();form.querySelector('p').before(genres);
 stats.waveOverflow=box.scrollHeight-box.clientHeight;
 box.querySelector('header button').click();await wait(250);
 document.querySelector('.frost-open')?.click();await wait(350);
 const picker=document.querySelector('.frost-dialog');
 if(picker){stats.winterPicker=getComputedStyle(picker).backgroundColor;picker.querySelector('.frost-close').click();await wait(250)}
}
{
 if(api.spotify||api.soundcloud||document.querySelector('[data-extra-action=account-spotify],[data-extra-action=account-soundcloud]'))throw Error('Extra services');
}
{
 const hero=document.querySelector('.wave-hero'),scene=hero.querySelector('.frost-scene');
 const paths=Array.from(document.querySelectorAll('.hero-wave path'));
 stats.waveLayers=paths.map(el=>getComputedStyle(el).animationDuration);
 stats.flow=getComputedStyle(paths[0]).animationName;
 if(scene){
   const style=getComputedStyle(hero);
   stats.winterFrame=[style.borderTopWidth,style.boxShadow,style.backgroundColor,getComputedStyle(scene,'::after').boxShadow];
   if(style.borderTopWidth!=='0px'||style.boxShadow!=='none'||getComputedStyle(scene,'::after').boxShadow!=='none')throw Error('Winter frame');
 }
 for(const path of paths){
   const animation=path.getAnimations()[0];
   if(!animation)continue;
   const time=animation.currentTime;
   const d=getComputedStyle(path).d;
   animation.currentTime=Number(time)+2400;
   if(d===getComputedStyle(path).d)throw Error('Static wave');
   animation.currentTime=time;
 }
}
{
 const root=document.documentElement,wall=document.querySelector('#wallpaper'),state=app.state,s=state.settings;
 const prev={uiTheme:s.uiTheme,coverTheme:s.coverTheme,themeColors:s.themeColors,sidebarBlur:s.sidebarBlur,lowSpecMode:s.lowSpecMode,wallpaperBlur:s.wallpaperBlur,wallpaperDim:s.wallpaperDim};
 const before=state.wallpaperDataUrl,layer=wall.style.backgroundImage;
 Object.assign(s,{uiTheme:'liquid-glass',coverTheme:'off',sidebarBlur:20,lowSpecMode:false,wallpaperBlur:0,wallpaperDim:0});
 state.wallpaperDataUrl='assets/winter/solstice.svg';
 stats.clearWallpaper={};
 const savedOpacity=s.glassOpacity;
 for(const theme of ['md3e','liquid-glass']){
   Object.assign(s,{uiTheme:theme,glassOpacity:0,wallpaperDim:38});
   app.applyAppearance();await wait(450);
   stats.clearWallpaper[theme]=['.app-shell','.main','#view','.sidebar','#player'].map(sel=>getComputedStyle(document.querySelector(sel)).backgroundColor);
 }
 Object.assign(s,{glassOpacity:savedOpacity,wallpaperDim:0});
 stats.wallGlass=[];
 await wait(1400);
 for(const light of [false,true]){
   s.themeColors={...prev.themeColors,background:light?'#f8f8fa':'#121217',backgroundAlt:light?'#f0f3ff':'#101222',text:light?'#101217':'#fafafa',textMuted:light?'#383844':'#cacbd0',playerText:light?'#101217':'#fafafa'};
   wall.style.backgroundImage=light?'linear-gradient(115deg,#11234e,#672269 50%,#030414)':'url("assets/winter/solstice.svg"),linear-gradient(120deg,#ffdab2,#f98aff,#348dff)';
   s.sidebarBlur=0;s.wallpaperBlur=light?18:0;
   app.applyAppearance();await wait(450);
   const main=document.querySelector('.main');
   const result={filter:getComputedStyle(wall).filter,position:getComputedStyle(wall).backgroundPosition,edge:getComputedStyle(main).backdropFilter,tone:root.dataset.surfaceTone,lens:main.hasAttribute('data-lens'),tint:root.style.getPropertyValue('--lg-wall'),
     header:getComputedStyle(main.querySelector('.titlebar')).backgroundColor,page:getComputedStyle(main.querySelector('#view')).backgroundColor};
   stats.paneColors=['.sidebar','.main','#player'].map(sel=>getComputedStyle(document.querySelector(sel)).backgroundColor);
   if(new Set(stats.paneColors).size!==1)throw Error('Unequal Liquid Glass panes');
   stats.wallGlass.push(result);await save();
   if(result.lens||result.tone!==(light?'light':'dark')||result.page!==result.header)throw Error('wallpaper mismatch');
   await wait(1200);
 }
 Object.assign(s,prev);state.wallpaperDataUrl=before;wall.style.backgroundImage=layer;app.applyAppearance();
 await wait(80);

}
const RealDate=Date;const key='byazen-fireworks-year';localStorage.removeItem(key);
try{
  const mode=app.state.settings.winterMode;app.state.settings.winterMode='auto';stats.seasons=[];
  for(const [month,day] of [[10,30],[11,1],[1,29],[2,1]]){
    window.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[2028,month,day,12]))}};
    app.hooks.winter.apply();stats.seasons.push(document.body.classList.contains('winter-on'));
  }
  app.state.settings.winterMode=mode;
  window.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[2030,0,1,0,0,0]))}};
  app.hooks.winter.apply();app.hooks.winter.apply();
  stats.salute=document.querySelectorAll('#midnight-fireworks:popover-open').length;
}finally{window.Date=RealDate;app.hooks.winter.apply();localStorage.removeItem(key)}
stats.original=(await api.getSettings()).winterMode;
const marks=await api.censorMap();stats.markers=Object.keys(marks.value||{}).length;
if(stats.markers){const id=Object.keys(marks.value)[0];const st=app.state;st.authed=true;st.guest=false;st.censorIds=new Set([id]);const old=st.settings.censorBypass;const check=()=>st.hooks.csrBadge({id:id+':3',title:'QA'}).includes('csr');st.settings.censorBypass=true;stats.badge=check();st.settings.censorBypass=false;stats.badgeOff=check();st.settings.censorBypass=old;st.authed=false;st.guest=true;st.censorIds.clear()}
const orig=app.state.settings.coverShape;
stats.sizes={};
const fs=document.querySelector('#fullscreen-player');fs.style.display='flex';
for(const [shape] of app.coverShapeGroups.flatMap(g=>g.shapes)){
 app.state.settings.coverShape=shape;app.applyAppearance();
 const a=document.querySelector('#fs-cover');
 const dims=[a.offsetWidth,getComputedStyle(document.body).getPropertyValue('--thumb-factor')];
 document.body.classList.toggle('fs-ring-mode');
 dims.push(a.offsetWidth);stats.sizes[shape]=dims;
}
app.state.settings.coverShape=orig;app.applyAppearance();fs.style.removeProperty('display');
const fav=document.querySelector('.nav-item[data-view="likes"]'), divider=document.querySelector('.rail-divider');
stats.railBefore=divider.getBoundingClientRect().top;
app.switchView('likes');await wait(300);
stats.railAfter=divider.getBoundingClientRect().top;
stats.favTile=measure('.nav-item[data-view="likes"] .shortcut-cover');
stats.playerScale=getComputedStyle(document.querySelector('#player-cover')).scale;
stats.contour=getComputedStyle(fav.querySelector('.tile-outline')).maskImage.startsWith('url');
app.state.catalogItem={title:'Hoodtrap',description:'Проверка',kind:'123',ownerUid:'10'};
app.state.catalogTracks=[{id:'100',title:'Test',artist:'Artist',duration:120000},{id:'101',title:'Two',artist:'Guest',duration:200000}];
app.state.catalogListName='playlist';app.state.view='playlist';app.renderCurrentView();await wait(300);
stats.thumbnailScale=getComputedStyle(document.querySelector('.track-list .row-cover,.track-list .track-cover')).scale;
if(stats.thumbnailScale!=='1')throw Error('Thumbnail shrank');
stats.catalogButtons=Array.from(document.querySelectorAll('.catalog-page .music-page-tools button'),b=>[b.offsetWidth,b.offsetHeight]);
stats.catalogOverflow=document.querySelector('#view').scrollWidth-document.querySelector('#view').clientWidth;
stats.outline=measure('.tile-outline');stats.boot=true;await save();app.switchView("settings");await wait(1000);

{
 const s=app.state.settings;
 const prev={uiTheme:s.uiTheme,animations:s.animations,lowSpecMode:s.lowSpecMode,sidebarBlur:s.sidebarBlur};
 Object.assign(s,{uiTheme:'liquid-glass',animations:true,lowSpecMode:false,sidebarBlur:24});app.applyAppearance();await wait(550);
 const find=sel=>document.querySelector(sel);
 const diff=sel=>{
   const target=find(sel+' button.is-active'),drop=find(sel+' .lg-drop');
   if(!target||!drop)return 'missing';
   const a=target.getBoundingClientRect(),b=drop.getBoundingClientRect();
   return [Math.round(a.x-b.x),Math.round(a.y-b.y),Math.round(a.width-b.width),Math.round(a.height-b.height)];
 };
 const g=stats.glass={nav:diff('.sidebar .nav'),index:diff('.settings-index'),filters:document.querySelectorAll('[data-lens]').length,
  bg:getComputedStyle(find('#player')).backdropFilter,sel:getComputedStyle(find('.settings-index .is-active')).backgroundColor};
 g.page=getComputedStyle(find('.main')).backdropFilter;
 if(g.page.includes('refraction')||getComputedStyle(find('.main')).boxShadow==='none')throw Error('Missing glass on settings');
 const wallpaper=app.state.wallpaperDataUrl;
 g.profile=[];
 for(const wp of [null,wallpaper||'assets/winter/solstice.svg']){
   app.state.wallpaperDataUrl=wp;app.applyAppearance();
   find('#profile-card').click();await wait(400);
   const shell=find('.app-shell'),close=find('.profile-dialog .world-bar>button');
   if(!close||getComputedStyle(shell).opacity!=='0')throw Error('Profile overlap');
   close.click();await wait(450);
   if(find('.profile-dialog')||getComputedStyle(shell).opacity==='0'||!find('.settings-index'))throw Error('Profile return');
   g.profile.push(true);
 }
 app.state.wallpaperDataUrl=wallpaper;app.applyAppearance();
 g.grips=['#progress','#volume','#fs-progress','#fs-volume'].map(sel=>find(sel).style.getPropertyValue('--grip'));
 g.idleRims=['#quick-speed','#go-back','#player .mute-control'].map(sel=>getComputedStyle(find(sel)).boxShadow);
 g.glassFont=document.documentElement.style.getPropertyValue('--font');
 app.hooks.openOnboarding(true);await wait(190);
 g.wizard=[];
 for(let i=0;i<6;i++){
   find('.wizard [data-step-index="'+i+'"]').click();await wait(280);
   const sc=find('.wizard .world-scroll');
   g.wizard.push([sc.scrollHeight-sc.clientHeight,sc.scrollWidth-sc.clientWidth]);
 }
 find('.wizard .world-bar button').click();await wait(500);
 const toggle=find('#rail-toggle');
 const checkProfile=()=>{
   const card=find('#profile-card'), avatar=find('#side-avatar');
   const style=getComputedStyle(card);
   if(style.borderRadius.includes('%')||avatar.offsetWidth!==avatar.offsetHeight)throw Error('Profile ellipse');
   return [card.offsetWidth,avatar.offsetWidth,style.borderRadius];
 };
 g.profileSizes=[checkProfile()];
 toggle.click();await wait(700);g.open=diff('.sidebar .nav');g.profileSizes.push(checkProfile());toggle.click();await wait(700);
 const button=find('#play-button'),r=button.getBoundingClientRect();
 const emit=(el,type,x,y)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,button:0,pointerId:22,isPrimary:true,clientX:x,clientY:y}));
 const testButtons=mode=>{
   const all=[...document.querySelectorAll('button:enabled,[role="button"]')].filter(el=>el.offsetWidth&&el.offsetHeight&&!el.closest('[inert],[aria-disabled=true]'));
   const misses=[];
   for(const el of all){
     const b=el.getBoundingClientRect();
     emit(el,'pointerdown',b.x+2,b.y+2);
     if(mode==='glass'?!el.classList.contains('lg-press'):!el.getAnimations().length)misses.push(el.id||el.className);
     emit(window,'pointercancel',b.x+2,b.y+2);
   }
   return [all.length,misses];
 };
 g.glassButtons=testButtons('glass');
 emit(button,'pointerdown',r.right-2,r.top+15);await wait(200);
 g.scale=getComputedStyle(button).scale;g.light=getComputedStyle(button).backgroundImage.startsWith('radial');
 emit(button,'pointerup',r.right-2,r.top+15);await wait(700);g.released=!button.classList.contains('lg-press');
 const first=find('.settings-index .is-active').getBoundingClientRect();
 emit(find('.settings-index .is-active'),'pointerdown',first.x+12,first.y+10);
 emit(window,'pointermove',first.x+12,first.y+64);
 g.drag=find('.settings-index .lg-drop').classList.contains('dragging');
 emit(window,'pointercancel',first.x+12,first.y+64);
 s.lowSpecMode=true;app.applyAppearance();await wait(80);g.low=document.querySelectorAll('[data-lens]').length;
 s.lowSpecMode=false;s.uiTheme='md3e';app.applyAppearance();await wait(80);
 g.material=[!!find('#fs-progress').previousElementSibling.querySelector('svg path'),find('#play-button').offsetWidth,find('#player .player-controls').scrollWidth,find('#player .player-controls').clientWidth];
 g.materialButtons=testButtons('material');
 stats.buttonFaces={};stats.railChecks=[];stats.queueSettings=[];stats.layouts=[];
 const checkRail=async theme=>{
   const list=find('.rail-scroll'),frame=list.parentElement,items=find('#shortcuts');
   const extra=Array.from({length:18},()=>document.createElement('button'));
   extra[0].dataset.shortcut='qa';
   extra[0].innerHTML='<span class="shortcut-cover"></span><i class="tile-outline"></i><span class="rail-playlist">QA</span>';
   items.prepend(...extra);
   const top=el=>el.getBoundingClientRect().top;
   try{
     list.scrollTop=0;await wait(80);
     for(const row of [fav,extra[0]]){
       const face=row.querySelector('.shortcut-cover').getBoundingClientRect();
       const outline=row.querySelector('.tile-outline').getBoundingClientRect();
       const dx=outline.left+outline.width/2-face.left-face.width/2;
       const dy=outline.top+outline.height/2-face.top-face.height/2;
       if(Math.abs(dx)>1||Math.abs(dy)>1||Math.abs(outline.width-50)>.5||Math.abs(outline.height-50)>.5||getComputedStyle(row).boxShadow!=='none')throw Error('Playlist edge '+theme+' '+row.className+' '+dx+' '+dy+' '+outline.width);
     }
     const y=top(fav),fixed=top(divider),history=top(find('.side-card'));
     if(list.scrollHeight<=list.clientHeight||list.clientHeight<45)throw Error('Rail start '+theme+' '+list.clientHeight);
     list.scrollTop=60;await wait(90);
     if(Math.abs(y-top(fav)-60)>1||Math.abs(top(divider)-fixed)>.5||Math.abs(top(find('.side-card'))-history)>.5||
        getComputedStyle(frame).maskImage!=='none'||list.getBoundingClientRect().bottom>history+1||
        [fav,...extra].some(row=>getComputedStyle(row).filter.includes('blur(')))throw Error('Rail scroll '+theme);
     list.scrollTo({top:list.scrollHeight,behavior:'instant'});
     for(let i=0;i<20&&(list.scrollHeight-list.clientHeight-list.scrollTop>1);i++)await wait(30);
     if(list.scrollHeight-list.clientHeight-list.scrollTop>1)throw Error('Rail did not reach end '+theme);
     if(extra.at(-1).getBoundingClientRect().bottom>list.getBoundingClientRect().bottom+1)throw Error('Rail end '+theme);
     stats.railChecks.push([theme,toggle.ariaExpanded,list.clientHeight]);
   }finally{extra.forEach(el=>el.remove());list.scrollTop=0}
 };
 stats.volumePanels={};stats.transport=[];stats.barSizes={};
 for(const theme of ['liquid-glass','md3e']){
   app.state.settings.uiTheme=theme;app.applyAppearance();await wait(750);
   const rect=sel=>document.querySelector(sel).getBoundingClientRect();
   const p=rect('#player'),r=rect('#progress'),b=rect('#play-button');
   const seek=find('#progress').parentElement;
   const line=getComputedStyle(seek,'::before'),knob=getComputedStyle(seek,'::after');
   const dx=b.x+b.width/2-p.x-p.width/2,dy=b.y+b.height/2-p.y-p.height/2;
      const volume=rect('#volume');
   const mainBox=rect('.main'),backBox=rect('#go-back'),closeBox=rect('.titlebar .win-close');
   const gaps=[backBox.left-mainBox.left,backBox.top-mainBox.top,mainBox.right-closeBox.right,closeBox.top-mainBox.top];
   stats.transport.push([theme,volume.width,dx,dy,p.right-rect('#player .mute-control').right,rect("#player-cover").left-p.left,...gaps]);
   const bar=find('#player');
   const face=id=>getComputedStyle(find(id)).backgroundColor;
   const idle=[...document.querySelectorAll('#player :is(.player-controls,.player-right) button:not(#play-button),#fullscreen-player .fs-controls button:not(#fs-play)')].filter(el=>!el.matches(':hover,:active,:focus-visible'));
   const filled=idle.filter(el=>{
     const css=getComputedStyle(el);
     return css.backgroundColor!=='rgba(0, 0, 0, 0)'||css.backgroundImage!=='none'||css.boxShadow!=='none';
   }).map(el=>el.id||el.className);
   stats.buttonFaces[theme]=[idle.length,filled,face('#play-button'),face('#fs-play')];
   if(theme==='md3e' ? !filled.includes('prev-button')||!filled.includes('next-button')||face('#play-button')!==face('#fs-play') : filled.length)throw Error('Button surfaces '+theme);
   const measurements=stats.barSizes[theme]=[];
   const verifyBar=()=>{
     const visible=[...bar.querySelectorAll('.player-controls button,.player-right button,#volume,#volume-value,#time-current,#time-total')].filter(el=>el.offsetWidth&&getComputedStyle(el).visibility!=='hidden');
     const boxes=visible.map(el=>[el.id||el.className,el.getBoundingClientRect()]);
     for(const [name,a] of boxes)for(const [other,b] of boxes){
       if(a!==b&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.5)throw Error(theme+' '+bar.clientWidth+' overlap '+name+' '+other);
     }
     const button=find('#play-button'), play=rect('#play-button');
     (stats.playChecks??=[]).push([theme,bar.clientWidth,b.width,b.height,play.width,play.height,button.offsetWidth,button.offsetHeight,button.matches(':hover'),getComputedStyle(button).scale,getComputedStyle(button).transform]);
     const cover=find('#player-cover');
     measurements.push([bar.clientWidth,cover.offsetWidth,Math.round(rect('#time-current').top-bar.getBoundingClientRect().top)]);
     const size=theme==='md3e'?(bar.clientWidth<=740?40:50):56;
     if(cover.offsetWidth!==size||cover.offsetHeight!==size)throw Error('Small artwork '+theme);
     for(const id of ['#time-current','#time-total']){
       const stamp=find(id);
       if(!stamp.offsetWidth||getComputedStyle(stamp).opacity!=='1'||rect(id).bottom>bar.getBoundingClientRect().bottom)throw Error('Hidden time '+theme);
     }
     const material=theme==='md3e';
     if(play.width<(material?60:40)-.5||play.height<(material?36:40)-.5||
        Math.abs(play.width-b.width)>1||Math.abs(play.height-b.height)>1)
       throw Error(theme+' play button resized at '+bar.clientWidth);
   };
   verifyBar();await checkRail(theme);
   toggle.click();await wait(700);verifyBar();await checkRail(theme);
   app.switchView('settings');await wait(250);
   app.hooks.toggleQueue();await wait(510);await settled(".main");
   const main=rect('.main'),q=rect('#queue-drawer'),card=find('.ui-style-card');
   stats.queueSettings.push([theme,q.left-main.right,q.top-main.top,card?.offsetWidth,find('#view').scrollWidth-find('#view').clientWidth]);
   if(q.left-main.right<8||Math.abs(q.top-main.top)>1||!card||card.offsetWidth<170)throw Error('Queue settings layout');
   app.hooks.toggleQueue();await wait(420);
   find('[data-extra-action=player-layout-edit]').click();await wait(90);
   const preview=find('.layout-preview');
   if(!preview)throw Error('Missing layout editor');
   preview.querySelector('[data-key=shuffle]').click();
   preview.querySelector('[data-key=repeat]').click();
   if(preview.querySelector('button').dataset.key!=='repeat')throw Error('Control swap');
   preview.closest('dialog').close();
   app.openSoundModal();await wait(110);
   const flakes=find('#winter-snow');
   if(!flakes||getComputedStyle(flakes).visibility!=='visible')throw Error('Missing snowfall '+theme);
   find('.sound-modal button[data-extra-action=close-sound-modal]').click();await wait(350);
   if(find('#winter-snow')!==flakes||getComputedStyle(flakes).visibility==='hidden')throw Error('Snow reset');
   stats.layouts.push(theme);
   for(const width of [913,800,720]){
     bar.style.setProperty('width',width+'px','important');await wait(360);verifyBar();
   }
   bar.style.removeProperty('width');toggle.click();await wait(700);
   const speaker=find('#player .mute-control'),wrap=speaker.parentElement,panel=find('#volume-panel');
   wrap.dispatchEvent(new PointerEvent('pointerenter'));
   await wait(240);
   const v=rect('#volume'),a=speaker.getBoundingClientRect(),popup=panel.getBoundingClientRect();
   const delta=v.left+v.width/2-a.left-a.width/2;
   const centers=['#quick-speed','#desk-queue','#player-eq','#player .mute-control'].map(sel=>rect(sel).top+rect(sel).height/2);
   stats.volumePanels[theme]=[v.width,v.height,delta,centers];
   if(!panel.matches(':popover-open')||Math.abs(delta)>1||v.height<110||v.bottom>a.top||popup.top<0||Math.max(...centers)-Math.min(...centers)>1)throw Error('Volume panel '+theme);
   const slider=find('#volume'),x=v.left+v.width/2,y=v.top+v.height/2;
   emit(slider,'pointerdown',x,y);
   emit(wrap,'pointerleave',0,0);
   slider.dispatchEvent(new Event('input',{bubbles:true}));
   emit(window,'pointerup',x,y);
   await wait(480);
   if(!panel.matches(':popover-open'))throw Error('Volume closed on selection '+theme);
   emit(document,'pointermove',1,1);
   await wait(480);
   if(panel.matches(':popover-open'))throw Error('Volume stuck '+theme);
   wrap.dispatchEvent(new PointerEvent('pointerenter'));
   document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));
   if(panel.matches(':popover-open'))throw Error('Volume still open');
   if(getComputedStyle(seek.querySelector('i')).display!=='none'||!line.backgroundImage.includes('linear-gradient'))throw Error('Straight seek '+theme);
   const oldValue=seek.style.getPropertyValue('--played');
   for(const percent of [0,50,100]){
     seek.style.setProperty('--played',percent+'%');
     const center=parseFloat(knob.left)+parseFloat(knob.width)/2;
     if(Math.abs(center-seek.clientWidth*percent/100)>1||parseFloat(knob.top)!==3)throw Error('Knob alignment');
   }
   seek.style.setProperty('--played',oldValue);
   if(Math.abs(r.top-p.top)>.5||line.top!=='0px'||Math.abs(dx)>1||Math.abs(dy)>1)throw Error('Transport alignment '+theme);
   if(!seek.matches(':hover,:active,:has(#progress:focus-visible)')&&knob.opacity!=='0')throw Error('Visible seek thumb');
 }
 g.materialFont=document.documentElement.style.getPropertyValue('--font');
 g.layout=getComputedStyle(find('.player-center')).flexDirection;
 g.playShadow=getComputedStyle(button).boxShadow;
 if(!g.material[0]||g.materialButtons[1].length||g.glassButtons[1].length)throw Error('Transport controls');
 g.other=document.querySelectorAll('.lg-drop,[data-lens]').length;
 Object.assign(s,{uiTheme:"liquid-glass"});app.applyAppearance();
 const a=app.state, wp=find('#wallpaper');
 const snapshot={authed:a.authed,guest:a.guest,libraryLoaded:a.libraryLoaded,libraryTab:a.libraryTab,wallpaperDataUrl:a.wallpaperDataUrl};
 const previousImage=wp.style.backgroundImage;
 Object.assign(a,{authed:true,guest:false,libraryLoaded:true,libraryTab:'tracks',wallpaperDataUrl:'assets/winter/aurora.svg'});
 wp.style.backgroundImage='url("assets/winter/aurora.svg")';app.applyAppearance();
 a.view='library';app.renderCurrentView();await wait(450);
 const from=find('.collection-tabs .is-active'),to=find('.collection-tabs [data-tab="albums"]');
 const center=el=>{const b=el.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]};
 emit(from,'pointerdown',...center(from));emit(window,'pointermove',...center(to));emit(window,'pointerup',...center(to));
 await wait(600);await settled('.collection-tabs .lg-drop');g.library=diff('.collection-tabs');g.tab=a.libraryTab;
 if(!g.light||!g.drag||!g.released||g.low||g.other||g.tab!=='albums'||[g.nav,g.open,g.index,g.library].some(v=>!Array.isArray(v)||v.some(n=>Math.abs(n)>1)))throw Error('Liquid glass regression '+JSON.stringify([g.light,g.drag,g.released,g.low,g.other,g.tab,g.nav,g.open,g.index,g.library]));
 Object.assign(a,snapshot);wp.style.backgroundImage=previousImage;
 app.switchView('settings');
 Object.assign(s,prev);app.applyAppearance();await wait(500);
}
{
 const trigger=document.querySelector('[data-keys-open]');
 if(!trigger||document.querySelector('#mix-prev,#mix-next'))throw Error('navigation');
 trigger.click();await wait(250);
 const dlg=document.querySelector('dialog.key-editor');
 stats.keysBG=getComputedStyle(dlg).backgroundColor;
 if(stats.keysBG.includes(' / ')||stats.keysBG.startsWith('rgba('))throw Error('keys opacity '+stats.keysBG);
 const saved={hotkeys:app.state.settings.hotkeys,globalHotkeys:app.state.settings.globalHotkeys};
 dlg.querySelector('[data-scope=local]').click();
 if(dlg.querySelector('.key-hint input'))throw Error('Global switch still visible');
 dlg.querySelector('[data-record="shuffle"]').click();
 window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyJ',ctrlKey:true,key:'j',bubbles:true,cancelable:true}));
 dlg.querySelector('.key-save').click();
 for(let i=0;dlg.open&&i<40;i++)await wait(50);
 const stored=await api.getSettings();
 if(dlg.open||stored.hotkeys?.local?.shuffle!=='Ctrl+J')throw Error('save keys '+dlg.querySelector('.key-message').textContent);
 const bind=window.byazenHotkeys.normalize({});
 for(const key of Object.keys(bind.global))bind.global[key]='';
 bind.global.play='Ctrl+Alt+Shift+F23';
 const registered=await api.configureHotkeys({globalHotkeys:true,hotkeys:bind});
 stats.backgroundKeys=registered.ok && (await api.hotkeyStatus()).length===0;
 if(!stats.backgroundKeys)throw Error('global registration');
 bind.global.play='';
 const unbind=await api.configureHotkeys({globalHotkeys:true,hotkeys:bind});
 if(!unbind.ok)throw Error('undo test');
 Object.assign(app.state.settings,saved);app.hooks.loadHotkeys();
 for(const style of ['liquid-glass','md3e']){
  const old=app.state.settings.uiTheme;
  app.state.settings.uiTheme=style;app.applyAppearance();
  trigger.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));trigger.focus();
  trigger.dispatchEvent(new KeyboardEvent('keydown',{key:'Shift',code:'ShiftLeft',shiftKey:true,bubbles:true}));
  if(document.activeElement===trigger)throw Error('Shift focus '+style);
  app.state.settings.uiTheme=old;app.applyAppearance();
 }
 stats.shift=true;
}
const page=document.querySelector('#view');
stats.settingsSections=page.querySelectorAll('.settings-group-title').length;
if(stats.settingsSections<5||page.querySelector('.settings-pager')||page.scrollHeight<=page.clientHeight)throw Error('Settings layout');
page.querySelector('.settings-index [data-category="player"]').click();await wait(700);
if(page.scrollTop<1)throw Error('Settings jump');
const shapeSelect=document.querySelector('select[data-setting="coverShape"]');
const shapeTrigger=shapeSelect.__themedTrigger;
const originalShape=shapeSelect.value;
stats.shapeLabels={checked:0,misaligned:[]};
for(const option of shapeSelect.options){
 shapeSelect.value=option.value;
 shapeSelect.dispatchEvent(new Event('change'));
 const label=shapeTrigger.querySelector('.themed-select-label');
 const icon=label.querySelector('.cover-shape-demo').getBoundingClientRect();
 const range=document.createRange();range.selectNodeContents(label.lastChild);
 const text=range.getBoundingClientRect(),box=shapeTrigger.getBoundingClientRect();
 if(!icon.width||icon.right>text.left||Math.abs(icon.top+icon.height/2-text.top-text.height/2)>3||icon.top<box.top||text.bottom>box.bottom)stats.shapeLabels.misaligned.push(option.value);
 stats.shapeLabels.checked++;
}
shapeSelect.value=originalShape;shapeSelect.dispatchEvent(new Event('change'));
stats.customText=!!document.querySelector('#language-file-input');
stats.seasonControls=document.querySelectorAll('[data-setting^="winter"]').length;
if(document.querySelector('[data-setting="textLetterSpacing"],[data-setting="textLineHeight"],#fs-ring-toggle')||!document.querySelector('[data-setting="fullscreenVisualizer"]'))throw Error('Settings regression');
{
 const sz=document.querySelector('[data-setting="textFontSize"]');
 const old=sz.value; sz.scrollIntoView({block:'center',behavior:'instant'});await wait(100);
 const pos=()=>Math.round(sz.getBoundingClientRect().top);
 const startY=pos();sz.value=String(Number(old)+1);sz.dispatchEvent(new Event('input',{bubbles:true}));await wait(80);
 stats.sizeBefore=app.state.settings.textFontSize;
 sz.dispatchEvent(new Event('change',{bubbles:true}));await wait(250);stats.sizeAfter=app.state.settings.textFontSize;stats.deltaY=pos()-startY;
 sz.value=old;sz.dispatchEvent(new Event('change',{bubbles:true}));await wait(200);
 stats.weight=document.querySelector('[data-value-for="textWeight"]').textContent;stats.markersCount=document.querySelectorAll('.range-guide').length;stats.sliderWidth=sz.offsetWidth;
 const spec=document.querySelector('#player-spectrum');stats.bars=[spec.children.length,spec.getBoundingClientRect().right-spec.lastElementChild.getBoundingClientRect().right];
 sz.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));sz.value='101';sz.dispatchEvent(new Event('input',{bubbles:true}));stats.snap=sz.value;sz.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));
}
{
 const scale=document.querySelector('[data-setting="uiScale"]');
 scale.scrollIntoView({block:'center',behavior:'instant'});await wait(100);
 const pos=()=>Math.round(scale.getBoundingClientRect().top*devicePixelRatio);
 const start=pos(),initial=scale.value;
 scale.value='110';scale.dispatchEvent(new Event('input',{bubbles:true}));await wait(100);
 stats.scaleBefore=app.state.settings.uiScale;
 scale.dispatchEvent(new Event('change',{bubbles:true}));await wait(400);
 stats.scaleAfter=app.state.settings.uiScale;stats.scaleJump=pos()-start;stats.zoom=devicePixelRatio;
 const tab=document.querySelector('.settings-index .is-active'),drop=document.querySelector('.settings-index .lg-drop');
 if(tab&&drop)stats.glass.zoomGap=Math.round(tab.getBoundingClientRect().top-drop.getBoundingClientRect().top);
 scale.value=initial;scale.dispatchEvent(new Event('change',{bubbles:true}));await wait(400);
 stats.unmarked=[...document.querySelectorAll('input[type=range][data-setting]')].filter(el=>!el.closest('.range-guide')).map(el=>el.dataset.setting);
}
{
 let resets=0;
 for(const selector of ['footer button','.primary-button']){
   app.state.hooks.confirmStatsReset(()=>resets++);
   const ask=document.querySelector('dialog.stats-confirm[open]');
   if(!ask || ask.scrollWidth>ask.clientWidth)throw Error('reset layout');
   ask.querySelector(selector).click();
   await wait(60);
   if(resets!==Number(selector==='.primary-button'))throw Error('reset confirmation');
 }
 stats.resetDialog=true;
 await Promise.all(['lid','parcel'].map(async name=>{
   const img=new Image();img.src='assets/winter/'+name+'.svg';await img.decode();
 }));
 stats.giftImages=true;
}
stats.overflow=document.querySelector('#view').scrollWidth-document.querySelector('#view').clientWidth;stats.fir=measure('.winter-tree .fir');stats.buttonsY=Array.from(document.querySelectorAll('.settings-index-button'),b=>b.offsetTop);stats.tree=measure(".winter-tree");stats.settings=measure(".settings-index");stats.buttons=document.querySelectorAll("button").length;
{
 const tree=document.querySelector('.winter-tree .fir'),label=document.querySelector('.winter-tree .fir-label');
 stats.labelBelow=!!tree && tree.getBoundingClientRect().bottom<=label.getBoundingClientRect().top;
}
await api.setSettings({winterMode:"on",onboardingDone:true,guest:true});
{
 const fps=document.querySelector('[data-setting="effectsFps"]');
 stats.fps=Array.from(fps.options,o=>o.value);
 if(!stats.fps.includes("240")||document.querySelector('[data-setting="memorySaver"],[data-setting="lowSpecMode"]'))throw Error("system settings");
 stats.silentHeight=document.querySelector('#player-spectrum i')?.getBoundingClientRect().height;
 if(stats.silentHeight>0)throw Error('silent spectrum');
 app.openSoundModal();await wait(600);
 const out=document.querySelector("#sound-output"),tabs=document.querySelectorAll('.sound-tabs button');
 stats.outputs=Array.from(out.options,o=>o.value.startsWith('@')?o.value:o.value?'device':'system');
 if(stats.outputs.includes('@request')||tabs.length!==2)throw Error('sound modal');
 stats.soundPages=[];
 for(const tab of tabs){
   tab.click();await wait(100);
   const modal=document.querySelector('.sound-modal');
   stats.soundPages.push([modal.scrollHeight-modal.clientHeight,modal.scrollWidth-modal.clientWidth]);
 }
 tabs[0].click();
 const device=Array.from(out.options).find(o=>o.value.startsWith('wasapi:'));
 if(device){
   out.value=device.value;out.dispatchEvent(new Event('change',{bubbles:true}));await wait(900);
   const graph=app.state.audioGraph;
   stats.nativeRoute=!!graph.output;
   if(graph.output){
     const packet=new Uint32Array(2049);packet[0]=1;
     stats.nativePacket=await api.outputPacket(packet.buffer);
   }
   out.value='';out.dispatchEvent(new Event('change',{bubbles:true}));await wait(300);
   stats.defaultRoute=!graph.output;
 }
 document.querySelector("#overlay-host").replaceChildren();
 await save();
}
const r=await Promise.race([api.search('CUPSIZE'),wait(5500).then(()=>({error:"timeout"}))]);stats.publicSource=r.tracks?.[0]?.source||'other';stats.search=r.error||r.tracks?.length||r.value?.tracks?.length||Object.keys(r);if(r.tracks?.length){
stats.audioContext=app.state.audioGraph?.context.state;await save();const res=await api.getStream({trackId:r.tracks[0].id});
stats.preview=res.preview;stats.catalogSeconds=r.tracks[0].duration/1000;stats.stream=res.error||!!res.stream?.url;
if(res.stream?.url){const a=app.audioEls[0];const g=app.state.audioGraph;const tap=g.context.createAnalyser();g.deckSources[0].connect(tap);g.analyser.disconnect(g.context.destination);const silent=g.context.createGain();silent.gain.value=0;g.analyser.connect(silent).connect(g.context.destination);await g.context.resume();await Promise.race([app.playTrack(r.tracks[0],[r.tracks[0]],{force:true,silent:true}),wait(14000)]);if(!a.src||a.paused||app.state.pendingPlay)throw Error('Playback controller failed');await wait(800);stats.streamState=[a.readyState,a.networkState,a.error?.code,a.duration];stats.played=a.currentTime;const data=new Uint8Array(tap.frequencyBinCount);tap.getByteFrequencyData(data);stats.peak=Math.max(...data);stats.context=g.context.state;
const before=app.state.settings.volume;
app.state.settings.volume=0;
await wait(250);
stats.muteHeight=Math.max(...Array.from(document.querySelectorAll('#player-spectrum i'),b=>b.getBoundingClientRect().height));
app.state.settings.volume=before;
if(stats.muteHeight>0)throw Error('Muted spectrum');
const startTime=a.currentTime, src=a.src, interruptions=[];
const onInterrupt=e=>interruptions.push(e.type);
const events=['pause','waiting','emptied','error'];
events.forEach(name=>a.addEventListener(name,onInterrupt));
for(const tab of ['search','settings','search','settings']){
 app.switchView(tab);await wait(300);
}
events.forEach(name=>a.removeEventListener(name,onInterrupt));
stats.tabPlayback={advanced:a.currentTime-startTime,interruptions};
if(a.paused||a.src!==src||interruptions.length||stats.tabPlayback.advanced<.6)throw Error('Playback interrupted on navigation');
a.pause();a.removeAttribute('src');a.load()}
}
{
 const a=app.state, key='ByAzen:guestVotes',before=localStorage.getItem(key);
 const sample=(id,genre)=>({id:'au_test'+id,artist:'Artist'+id,title:'Test'+id,genre});
 try{
   Object.assign(a,{guest:true,authed:false,user:null,view:'home'});
   localStorage.removeItem(key);app.updateAuthUI();
   Object.assign(a,{waveSeed:null,waveQueue:true,queueIndex:0,queue:[sample(1,'rock'),sample(2,'pop'),sample(3,'rock')]});
   a.settings.shuffle=false;
   app.toggleFavorite(a.queue[0],'likes');
   stats.ranked=a.queue[1].genre;
   a.likes=[];app.updateAuthUI();
   stats.restored=a.likes.some(t=>t.id==='au_test1');
   app.toggleFavorite(a.likes[0],'dislikes');
   stats.excluded=!a.likes.length&&a.library.dislikes.length===1;
   if(stats.ranked!=='rock'||!stats.restored||!stats.excluded)throw Error('Guest votes');
 }finally{if(before===null)localStorage.removeItem(key);else localStorage.setItem(key,before)}
}
const ly=await api.getLyrics({track:{title:'Blinding Lights',artist:'The Weeknd',duration:200000},source:'auto'}); stats.lyrics=ly.value?.lines?.length||ly.error;stats.saved=(await api.getSettings()).winterMode;
}catch(e){stats.error=String(e)}
stats.done=true;await save();await window.byazen.close()
})();
