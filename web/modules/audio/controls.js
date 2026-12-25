'use strict';

window.byazenModules.createAudioControls = function createAudioControls(mw) {
  function adjustVolume(value) {
    mw.volume.value=String(Math.min(100,Math.max(0,Math.round(value))));
    mw.volume.dispatchEvent(new Event('input',{bubbles:true}));
  }

  function mute() {
    if (Number(mw.volume.value)>0) { mw.previousVolume=Number(mw.volume.value);adjustVolume(0); }
    else adjustVolume(mw.previousVolume);
  }

  function volumeState(value) {
    mw.$$('.mute-control').forEach(button=>{
      button.setAttribute('aria-pressed',String(Number(value)===0));
      button.title=Number(value)===0?'Включить звук':'Громкость '+value+'%';
    });
  }

  function speedState(){
    mw.speedButton.textContent=(Number(mw.state.settings.speed)||1)+'×';
    mw.speedButton.classList.toggle('is-active',Number(mw.state.settings.speed)!==1);
  }

  return { adjustVolume, mute, volumeState, speedState };
};

window.byazenModules.mountVolumePanel = function(area,button,input) {
  const panel=document.createElement('div');
  panel.id='volume-panel';
  panel.popover='manual';
  panel.setAttribute('role','group');
  panel.setAttribute('aria-label','Громкость');
  input.setAttribute('aria-orientation','vertical');
  button.setAttribute('aria-controls',panel.id);
  button.setAttribute('aria-expanded','false');
  area.append(panel);
  panel.append(area.querySelector('#volume-value'),input);
  let timeout,dragging=false,frame,inside=false;
  const opened=()=>panel.matches(':popover-open');
  function place(){
    if(!opened())return;
    if(!button.offsetWidth){close();return}
    const rect=button.getBoundingClientRect();
    const scale=panel.getBoundingClientRect().width/panel.offsetWidth;
    const left=(rect.left+rect.width/2)/scale-panel.offsetWidth/2;
    panel.style.left=Math.max(0,Math.min(innerWidth/scale-panel.offsetWidth,left))+'px';
    panel.style.top=(rect.top/scale-panel.offsetHeight+1)+'px';
    frame=requestAnimationFrame(place);
  }
  function open(){
    clearTimeout(timeout);
    if(opened())return;
    panel.showPopover();
    button.setAttribute('aria-expanded','true');
    place();
  }
  function close(){
    clearTimeout(timeout);
    cancelAnimationFrame(frame);
    dragging=inside=false;
    if(opened())panel.hidePopover();
    button.setAttribute('aria-expanded','false');
  }
  function scheduleClose(){
    clearTimeout(timeout);
    if(!opened()||dragging||inside)return;
    timeout=setTimeout(()=>{
      if(!dragging&&!inside&&!panel.matches(':focus-visible')&&!input.matches(':focus-visible'))close();
    },380);
  }
  function within(event){
    const box=panel.getBoundingClientRect(),anchor=button.getBoundingClientRect();
    return event.clientX>=box.left-3&&event.clientX<=box.right+3&&
      event.clientY>=box.top-3&&event.clientY<=anchor.bottom+3;
  }
  function trackPointer(event){
    if(!opened()||dragging)return;
    const over=within(event);
    if(inside===over)return;
    inside=over;
    if(over)clearTimeout(timeout);
    else scheduleClose();
  }
  area.addEventListener('pointerenter',()=>{inside=true;open()});
  area.addEventListener('pointerleave',trackPointer);
  panel.addEventListener('pointerenter',()=>{inside=true;clearTimeout(timeout)});
  document.addEventListener('pointermove',trackPointer,true);
  area.addEventListener('focusin',()=>{if(button.matches(':focus-visible'))open()});
  area.addEventListener('focusout',scheduleClose);
  input.addEventListener('pointerdown',()=>{dragging=true;clearTimeout(timeout)});
  for(const type of ['pointerup','pointercancel'])window.addEventListener(type,event=>{
    if(!dragging)return;
    dragging=false;
    inside=within(event);
    if(!inside)scheduleClose();
  },true);
  window.addEventListener('blur',close);
  document.addEventListener('pointerdown',event=>{if(opened()&&!area.contains(event.target))close()},true);
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&opened()){
      event.stopPropagation();
      if(panel.contains(document.activeElement))button.focus();
      close();
    }
  },true);
};
