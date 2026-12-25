'use strict';

// A seasonal layer over the existing home screen. Never change theme or wallpaper preferences.
(() => {
  const app = window.__byazenApp;
  const {state, hooks, api, icon, escapeHtml: esc, playTrack, switchView} = app;
  const root = document.body;
  let library, midnight, dayKey, panel;
  const snow = '<i class="frost-flurry" aria-hidden="true"></i>';
  const shapes = {
    snow: '<path d="M12 2v20M3.34 7l17.32 10M3.34 17L20.66 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M20 14l-4 1 1 4M4 14l4 1-1 4M20 10l-4-1 1-4"/>',
    mug: '<path d="M3 9h14v5a7 7 0 0 1-14 0ZM17 10h1a3 3 0 0 1 0 6h-1M7 6c2-2-2-2 0-4M12 6c2-2-2-2 0-4"/>',
    star: '<path d="m12 2 3.1 6.6L22 10l-5 5 .9 7-5.9-3.3L6 22l1-7-5-5 7-1.4Z"/>',
    gift: '<path d="M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8c0-7-7-7-7-3q0 3 7 3c0-7 7-7 7-3q0 3-7 3"/>'
  };
  const glyph = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shapes[name]+'</svg>';
  const moods = [
    {id:'snow', title:'Первый снег', copy:'Эмбиент, инди и дрим-поп', query:'winter ambient',
      pattern:/ambient|chill|dream.?pop|indie|lo.?fi|downtempo|neoclass|piano|эмбиент|инди|фортепиано/i},
    {id:'mug', title:'У камина', copy:'Джаз, соул и акустика', query:'winter jazz',
      pattern:/jazz|blues|soul|acoustic|bossa|swing|джаз|блюз|акустик|соул/i},
    {id:'star', title:'Новогодняя ночь', copy:'Праздничные песни и танцевальные хиты', query:'новогодние песни',
      pattern:/dance|disco|house|edm|electronic|club|party|танц|диско|вечерин/i}
  ];
  const festive = /christmas|xmas|jingle bells|new year|новогод|нов(ый|ым|ого) год|рождеств|дед мороз|снегуроч|ёлочк|курант/i;
  const winter = /winter|snow|снег|зим[ануы]|декабр|январ/i;
  const pad = x => String(x).padStart(2,'0');
  const dateId = d => [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
  const newYear = d => new Date(d.getFullYear()+1,0,1);
  const words = new Intl.PluralRules('ru');
  const count = (n, labels) => n+' '+labels[words.select(n)];
  const active = date => state.settings.winterMode==='on' ||
    (state.settings.winterMode!=='off' && [11,0,1].includes(date.getMonth()));

  function greeting(now) {
    if (now.getMonth()===0) return 'С Новым '+now.getFullYear()+' годом!';
    if (now.getMonth()!==11) return 'Зимняя коллекция';
    const days=Math.floor((newYear(now)-now)/86400000);
    return now.getDate()===31?'Сегодня новогодняя ночь':'До Нового года '+count(days,{one:'день',few:'дня',many:'дней'});
  }

  // One non-interactive canvas spans the main window and fullscreen player.
  function createSnowfall(){
    const player=document.getElementById('player');
    const canvas=document.createElement('canvas');
    canvas.id='winter-snow';
    canvas.setAttribute('aria-hidden','true');
    const c=canvas.getContext('2d');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let frame=0,last=0,clock=0,w=0,h=0,ratio=0,active=false,moving=false,full=false;
    let ice=[];
    let ledgeScale=1,left=0,span=1,floor=0,step=1,depth=[],limits=[],flakes=[],spray=[];
    const pointer={x:-999,y:-999,vx:0,vy:0,at:-Infinity};
    const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
    const cover=document.getElementById('fs-cover');
    const artwork=document.getElementById('fs-artwork');
    const fullscreen=document.getElementById('fullscreen-player');
    const snowSpeed=()=>clamp(Number(state.settings.winterSnowSpeed)||100,25,175)/100;
    const banks=[{depth:[]},{depth:[]}];
    let rim=null;
    // Keep snow mass in cover coordinates. Only the upper silhouette catches flakes.
    function moveRim(dt){
      if(!state.settings.winterCover || !full || !root.classList.contains('fullscreen-player-open') || !state.current || fullscreen.classList.contains('vinyl-mode')){
        rim=null;return;
      }
      const box=cover.getBoundingClientRect();
      if(!box.width){rim=null;return}
      const points=hooks.coverOutline().points;
      const fresh=rim?.points!==points || rim.track!==state.current.id;
      if(fresh){
        rim={slides:[],points,track:state.current.id,edge:points.map(()=>({snow:0})),bins:[]};
      }
      const {edge,bins}=rim, n=edge.length;
      const turn=el=>parseFloat(getComputedStyle(el).rotate)||0;
      const a=(turn(artwork)+turn(cover))*Math.PI/180;
      const cos=Math.cos(a),sin=Math.sin(a);
      const scale=box.width/(200*(Math.abs(cos)+Math.abs(sin)));
      const cx=box.left+box.width/2,cy=box.top+box.height/2;
      for(let i=0;i<n;i++){
        const p=points[i],v=edge[i];
        v.x=cx+scale*(p.x*cos-p.y*sin);
        v.y=cy+scale*(p.x*sin+p.y*cos);
      }
      bins.length=Math.ceil(box.width)+6;bins.fill(-1);
      rim.origin=box.left-3;
      for(let i=0;i<n;i++){
        const v=edge[i],next=edge[(i+1)%n],prev=edge[(i+n-1)%n];
        const dx=next.x-prev.x,dy=next.y-prev.y;
        const ds=Math.max(.001,Math.hypot(dx,dy));
        v.up=dx/ds;v.slope=dy/ds;v.ds=ds*.5;
        if(next.x<=v.x)continue;
        for(let x=Math.ceil(v.x-rim.origin);x<next.x-rim.origin;x++){
          if(bins[x]<0 || edge[bins[x]].y>v.y)bins[x]=i;
        }
      }
      // Powder starts creeping at shallow angles. Release it a grain at a time,
      // with different friction and release phases along the rotating contour.
      const rate=snowSpeed();
      for(let i=0;i<n;i++){
        const v=edge[i],j=bins[Math.round(v.x-rim.origin)];
        const exposed=j>=0 && v.y<=edge[j].y+4;
        if(fresh){
          v.grip=.12+.08*Math.sin(i*.18)+.12*Math.random();
          v.flow=0;v.delta=0;
          v.loose=Math.random();
          if(exposed && v.up>.62)v.snow=(6.6+1.55*Math.sin(i*.31)+.55*Math.cos(i*.8))*v.up;
        }
        const slope=Math.abs(v.slope);
        const slip=clamp((slope-v.grip+.06)*3.1,0,1);
        if(exposed && v.up>.6){
          const limit=clamp(scale*6.7,5,12)*(.87+.11*Math.cos(i*.41)+.09*Math.sin(i*.88));
          v.snow=Math.min(limit,v.snow+dt*rate*1.8*v.up*(1-slip));
        }
        if(v.snow<=0)continue;
        const next=edge[(i+n+Math.sign(v.slope))%n];
        // Move settled powder downhill before releasing individual grains.
        v.flow+=(slip*(6+42*slope)-v.flow)*(1-Math.exp(-dt*6));
        if(v.up>.18 && next.up>.12){
          const flux=Math.min(v.snow*.45,v.snow*v.flow*dt/Math.max(1,v.ds),Math.max(0,9-next.snow));
          v.delta-=flux;next.delta+=flux;
        }
        const loss=Math.min(v.snow*.48,dt*(v.up<=.18 ? 23 : slip*(1.4+5*slope)+Math.max(0,v.snow-7.5)*1.5));
        v.snow-=loss;
        v.loose+=loss*1.35;
        if(v.loose>=1){
          startSlide(i,.36+Math.random()*.56);
          v.loose-=1;
        }
      }
      for(const v of edge){v.snow=Math.max(0,v.snow+v.delta);v.delta=0}
      moveSlides(dt);
    }
    function startSlide(i,r){
      const {edge,slides}=rim,v=edge[i];
      if(slides.length>=420)return;
      slides.push({t:i+Math.random()*.65,r,speed:v.slope*(24+Math.random()*55),x:v.x,y:v.y,
        drag:.64+Math.random()*.82,offset:Math.random()*2,release:.12+.40*Math.random()});
    }
    function moveSlides(dt){
      const {edge,slides}=rim,n=edge.length;
      for(let k=slides.length-1;k>=0;k--){
        const p=slides[k];
        let time=dt;
        do{
          const i=Math.floor(p.t),v=edge[i],next=edge[(i+1)%n],f=p.t-i;
          const tx=v.up+(next.up-v.up)*f, ty=v.slope+(next.slope-v.slope)*f;
          const lift=p.r+p.offset+v.snow*.6;
          p.x=v.x+(next.x-v.x)*f+ty*lift;
          p.y=v.y+(next.y-v.y)*f-tx*lift;
          if(tx<p.release){
            if(spray.length<540)spray.push({x:p.x,y:p.y,r:p.r,
              vx:clamp(tx*p.speed+Math.sign(ty)*(8+Math.random()*30),-85,85),
              vy:Math.max(32,ty*p.speed),fall:true,drag:p.drag});
            slides.splice(k,1);break;
          }
          // Limit each integration step to a fraction of an outline segment.
          const sub=Math.min(time,.009,.8*v.ds/(Math.abs(p.speed)+7));
          p.speed+=(ty*390-p.speed*p.drag*2.15)*sub;
          if(Math.abs(p.speed)<9 && Math.abs(ty)<v.grip){
            v.snow=Math.min(10,v.snow+p.r*.55);slides.splice(k,1);break;
          }
          p.t=(p.t+n+p.speed*sub/v.ds)%n;
          time-=sub;
        }while(time>0);
      }
    }
    function landOnRim(f,prev){
      if(!rim || f.vy<=0)return false;
      const i=rim.bins[Math.floor(f.x-rim.origin)];
      if(!(i>=0))return false;
      const edge=rim.edge,v=edge[i],top=v.y-v.snow;
      if(prev-f.r>top+1 || f.y+f.r<top)return false;
      if(Math.abs(v.slope)>v.grip)startSlide(i,.52+f.r*.39);
      else for(let d=-2;d<=2;d++){
        const p=edge[(i+d+edge.length)%edge.length];
        if(p.up>.7)p.snow=Math.min(10,p.snow+f.r*.58*(1-Math.abs(d)/3));
      }
      return true;
    }

    function paintRim(){
      if(!rim)return;
      const edge=rim.edge;
      c.save();c.lineCap='round';c.globalAlpha=1;
      for(let k=0;k<2;k++){
        c.strokeStyle=k?'#f8fdff':'#abd3ec';
        for(let i=0;i<edge.length;i++){
          const v=edge[i],p=edge[(i+1)%edge.length];
          if(v.snow<.25)continue;
          const q=p.snow>.25?p:v;
          c.lineWidth=Math.max(.6,(v.snow+q.snow)*.5*(k ? .79:1)+.7);
          c.beginPath();
          c.moveTo(v.x,v.y-v.snow*(k ? .48:.31));
          c.lineTo(q.x,q.y-q.snow*(k ? .48:.31));
          c.stroke();
        }
      }
      for(const p of rim.slides){
        c.fillStyle='#cee8fa';c.beginPath();c.arc(p.x,p.y,p.r,0,Math.PI*2);c.fill();
        c.fillStyle='#ffffff';c.beginPath();c.arc(p.x,p.y-p.r*.25,p.r*.86,0,Math.PI*2);c.fill();
      }
      c.restore();
    }


    function seed(f,initial){
      const size=Math.random()**1.5;
      f.x=Math.random()*w;f.y=initial?Math.random()*h:-6;
      f.r=.65+size*1.65;f.speed=29+size*48;f.vx=0;f.vy=f.speed*snowSpeed();
      f.phase=Math.random()*Math.PI*2;f.alpha=.27+size*.5;
      f.crystal=size>.86 && Math.random()<.54;
      return f;
    }
    function layout(redraw=true){
      if(!active)return;
      const scale=Math.min(devicePixelRatio,1.5,Math.sqrt(3500000/(innerWidth*innerHeight)));
      if(w!==innerWidth||h!==innerHeight||ratio!==scale){
        w=innerWidth;h=innerHeight;ratio=scale;
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
        c.setTransform(ratio,0,0,ratio,0,0);
        const count=clamp(Math.round(w*h/6900),62,320);
        flakes=flakes.filter(f=>f.x<w&&f.y<h).slice(0,count);
        while(flakes.length<count)flakes.push(seed({},true));
      }
      const box=player.getBoundingClientRect();
      // Keep the ledge and fullscreen ground independent, including across resizes.
      const wasFull=full;
      full=root.classList.contains('fullscreen-player-open')||!box.width||!box.height;
      if(full!==wasFull){spray=[];rim=null}
      // Only the horizontal part of the player can support a drift.
      const style=full?null:getComputedStyle(player);
      const inset=r=>Math.min(box.width/2,box.height/2,parseFloat(r)||0);
      const start=full?0:inset(style.borderTopLeftRadius);
      const end=full?0:inset(style.borderTopRightRadius);
      left=full?0:box.left+start;
      span=full?w:Math.max(1,box.width-start-end);
      if(!full && !ice.length){
        ice=makeIce();
      }
      floor=full?h:box.top;
      // Fit the powder into the existing gutter at every interface scale.
      if(!full){
        const gap=box.top-document.querySelector('.app-shell .main').getBoundingClientRect().bottom;
        ledgeScale=clamp((gap+3)/20,.42,1);
      }
      // Preserve the same snow samples as the rail changes width.
      const n=Math.max(2,Math.round(w/4));
      step=span/n;
      const bank=banks[Number(full)];
      if(bank.depth.length!==n+1){
        const prev=bank.depth;
        const hash=i=>{const x=Math.sin(88.71*i+5.28)*43758;return x-Math.floor(x)};
        const noise=(x,size,offset)=>{
          const u=x/size,i=Math.floor(u),t=u-i;
          return hash(i+offset)+(hash(i+offset+1)-hash(i+offset))*t*t*(3-2*t);
        };
        bank.limits=Array.from({length:n+1},(_,i)=>{
          const x=i*step;
          return 5+10*noise(x,68,0)+4*noise(x,28,100)+1.5*noise(x,12,330);
        });
        bank.depth=bank.limits.map((limit,i)=>{
          if(!prev.length)return limit*(full ? .32:.87);
          const x=i*(prev.length-1)/n,j=Math.floor(x);
          return prev[j]+((prev[j+1]??prev[j])-prev[j])*(x-j);
        });
      }
      depth=bank.depth;limits=bank.limits;


      if(!moving)moveRim(0);
      if(redraw)paint();
    }
    // ResizeObserver can report the final box before its animated corners settle.
    function settleLedge(event){
      if(event.target===player && /radius|transform|margin|padding/.test(event.propertyName))scheduleLayout();
    }
    // Coalesce resize, theme and class notifications into the next snow frame.
    let pendingLayout=false;
    function scheduleLayout(){
      if(!active)return;
      if(moving)pendingLayout=true;
      else layout();
    }
    const observer=new ResizeObserver(scheduleLayout);
    const modeObserver=new MutationObserver(scheduleLayout);
    function height(i){
      if(full)return depth[i];
      const distance=Math.min(i*step,span-i*step);
      const shoulder=clamp(distance/6,0,1);
      return depth[i]*ledgeScale*shoulder*shoulder*(3-2*shoulder);
    }
    function paintBank(){
      if(full && !state.settings.winterFloor)return;
      const snow=c.createLinearGradient(0,floor-(full?23:Math.max(3,12*ledgeScale)),0,floor+1);
      snow.addColorStop(0,'#fff');snow.addColorStop(.64,'#e1f4ff');snow.addColorStop(1,'#a4d4ec');
      c.fillStyle=snow;
      c.beginPath();
      c.moveTo(left,floor-height(0));
      for(let i=1;i<depth.length;i++){
        const x=left+(i-1)*step,mid=x+step*.5;
        c.quadraticCurveTo(x,floor-height(i-1),mid,floor-(height(i-1)+height(i))*.5);
      }
      const right=left+span;
      c.lineTo(right,floor-height(depth.length-1));
      c.lineTo(right,floor);
      c.lineTo(left,floor);
      c.closePath();if(full || state.settings.winterBank)c.fill();
      if(full || !state.settings.winterIce)return;
      for(const ic of ice){
        const x=left+ic.u*span,y=floor-.8;
        if(x<left+10 || x>left+span-10)continue;
        const size=iceSize(ic);
        if(size<.6)continue;
        const r=ic.width*Math.min(1,size/4);
        c.fillStyle='#92c6e8';
        c.beginPath();c.moveTo(x-r*1.6,y);c.quadraticCurveTo(x-r*.65,y+1,x-r*.6,y+size*.43);
        c.lineTo(x+.3,y+size);c.quadraticCurveTo(x+r*.76,y+1,x+r*1.5,y);c.closePath();c.fill();
        c.fillStyle='#effcff';
        c.beginPath();c.moveTo(x-r,y);c.lineTo(x,y+size*.88);c.lineTo(x+r*.25,y);c.closePath();c.fill();
      }
    }
    const iceSize=ic=>ic.length*clamp((clock-ic.regrow)/5,0,1);
    function makeIce(){
      const result=[];
      for(let x=12;x<span-12;x+=16+Math.random()*32){
        const count=1+Math.floor(Math.random()*3);
        for(let i=0;i<count && x<span-10;i++,x+=5+Math.random()*5){
          result.push({u:x/span,length:i===0?12+Math.random()*9:5+Math.random()*7,
            width:1.9+Math.random()*1.35,regrow:-6});
        }
      }
      return result;
    }
    function knockIce(x,y,fromX,fromY){
      if(!state.settings.winterIce)return;
      if(full || Math.min(y,fromY)>floor+21 || Math.max(y,fromY)<floor-4)return;
      // Sweep the pointer segment so quick swipes cannot skip narrow tips.
      for(const ic of ice){
        const px=left+ic.u*span,py=floor,length=iceSize(ic);
        if(length<1 || px<left+10 || px>left+span-10)continue;
        const t=x===fromX ? 1:clamp((px-fromX)/(x-fromX),0,1);
        if(Math.abs(fromX+(x-fromX)*t-px)>ic.width+3)continue;
        const yy=fromY+(y-fromY)*t;
        if(yy<py-3 || yy>py+length+4)continue;
        ic.regrow=clock+5+Math.random()*6;
        for(let j=0;j<4 && spray.length<160;j++){
          spray.push({x:px,y:py+length*j/4,r:.7+Math.random()*1.2,
            vx:pointer.vx*.12+Math.random()*60-30,vy:-15+Math.random()*52,life:.27+Math.random()*.22});
        }
      }
    }

    function paint(){
      c.clearRect(0,0,w,h);
      c.fillStyle='#f5fbff';
      for(const f of flakes){
        c.globalAlpha=f.alpha*(f.y>floor ? .45 : 1);
        c.beginPath();
        if(f.crystal){
          c.strokeStyle='#e6f7ff';c.lineWidth=1.1;
          for(let i=0;i<6;i++){
            const angle=f.phase+clock*.45+i*Math.PI/3;
            const x=Math.cos(angle),y=Math.sin(angle);
            c.moveTo(f.x,f.y);c.lineTo(f.x+5*x,f.y+5*y);
            c.moveTo(f.x+4*x-y,f.y+4*y+x);
            c.lineTo(f.x+2.6*x,f.y+2.6*y);c.lineTo(f.x+4*x+y,f.y+4*y-x);
          }
          c.stroke();
        }else{c.arc(f.x,f.y,f.r,0,Math.PI*2);c.fill()}
      }
      if (overDialog) { c.globalAlpha=1; return; }
      paintRim();
      for(const p of spray){
        c.globalAlpha=p.fall?1:Math.min(1,p.life*3);
        c.beginPath();c.arc(p.x,p.y,p.r,0,Math.PI*2);c.fill();
      }
      c.globalAlpha=1;
      paintBank();
    }
    const overlayHost=document.getElementById('overlay-host');
    let overDialog=false, topDialog=null;
    function syncLayer(){
      if(!active)return;
      const dialogs=document.querySelectorAll('dialog[open]');
      const top=dialogs[dialogs.length-1] || null;
      const covered=!!top || !!overlayHost?.querySelector('.modal-backdrop:not(.is-closing),:scope > .modal,:scope > [role="dialog"]:not(.is-closing)');
      if(top!==topDialog && canvas.showPopover){
        if(canvas.matches(':popover-open'))canvas.hidePopover();
        if(top){
          canvas.popover='manual';
          canvas.showPopover();
        }else canvas.removeAttribute('popover');
      }
      topDialog=top;
      if(overDialog!==covered){overDialog=covered;paint()}
    }
    const layers=new MutationObserver(changes=>{
      if(changes.some(e=>e.type==='attributes' || e.target===root || e.target===overlayHost))syncLayer();
    });
    function brush(e){
      if(overDialog)return;
      if(!active || e.pointerType==='touch' && e.type!=='pointerdown')return;
      const now=performance.now(), elapsed=now-pointer.at;
      const dt=Math.max(.012,elapsed/1000);
      pointer.vx=elapsed<140?clamp((e.clientX-pointer.x)/dt,-850,850):0;
      pointer.vy=elapsed<140?clamp((e.clientY-pointer.y)/dt,-500,500):0;
      const sweep=e.type==='pointermove' && elapsed<100;
      knockIce(e.clientX,e.clientY,sweep?pointer.x:e.clientX,sweep?pointer.y:e.clientY);
      if(!moving){paint();return}
      pointer.x=e.clientX;pointer.y=e.clientY;pointer.at=now;
      const index=Math.round((pointer.x-left)/step);
      if(index<0||index>=depth.length||pointer.y>floor+5||pointer.y<floor-height(index)-6)return;
      for(let i=Math.max(0,index-7);i<=Math.min(depth.length-1,index+7);i++){
        const removed=depth[i]*Math.max(0,1-Math.abs(i-index)/7);
        depth[i]-=removed;
        if(removed>1.3 && spray.length<72) spray.push({x:left+i*step,y:floor-4,r:1+Math.random()*1.7,
          vx:pointer.vx*.24+(i-index)*10,vy:-44-Math.random()*88,life:.45+Math.random()*.23});
      }
    }
    let nextSnow=0;
    function tick(now){
      frame=requestAnimationFrame(tick);
      const interval=state.hooks.frameInterval();
      if(interval && now+.35<nextSnow)return;
      if(pendingLayout){pendingLayout=false;layout(false)}
      nextSnow=(interval && now-nextSnow<interval ? nextSnow : now)+interval;
      const dt=Math.min(.06,(now-last)/1000);
      last=now;clock+=dt;
      moveRim(dt);
      const speed=snowSpeed();
      const wind=12*Math.sin(clock*.51)+6*Math.sin(clock*1.27);
      const impulse=Math.max(0,1-(now-pointer.at)/350);
      for(const f of flakes){
        const dx=f.x-pointer.x,dy=f.y-pointer.y;
        const push=impulse*Math.max(0,1-(dx*dx+dy*dy)/8100)**2;
        f.vx+=(wind+16*Math.sin(clock+f.phase)-f.vx)*dt*2.7+push*(dx*16+pointer.vx)*dt;
        f.vy+=(f.speed*speed-f.vy)*dt*3+push*(dy*14+pointer.vy)*dt;
        const prev=f.y;
        f.x=(f.x+f.vx*dt+w)%w;f.y+=f.vy*dt;
        if(landOnRim(f,prev)){seed(f,false);continue}
        const idx=Math.round((f.x-left)/step);
        if(!overDialog && idx>=0 && idx<depth.length && f.vy>0){
          const top=floor-height(idx);
          if(prev-f.r<=top && f.y+f.r>=top){
            for(let j=Math.max(0,idx-2);j<=Math.min(depth.length-1,idx+2);j++)
              if(depth[j]<limits[j]*(full ? .55:1))
                depth[j]+=f.r*(full ? .15 : .65)*(1-Math.abs(j-idx)/3);
            seed(f,false);continue;
          }
        }
        if(f.y>h+6)seed(f,false);
      }
      // Loose snow settles under its angle of repose. Preserve shallow irregular drifts.
      const ceiling=Math.min(23,h*.031);
      for(let i=0;i<depth.length-1;i++){
        const diff=depth[i]-depth[i+1];
        const flow=Math.sign(diff)*Math.max(0,Math.abs(diff)-step*(full ? .29 : .52))*Math.min(.48,dt*11);
        depth[i]-=flow;depth[i+1]+=flow;
        const base=limits[i]*(full ? .35:1);
        depth[i]+=(base-depth[i])*dt*(depth[i]>base ? .024:.093)*speed;
        if(full)depth[i]=Math.min(depth[i],ceiling);
      }
      for(let i=spray.length-1;i>=0;i--){
        const p=spray[i];
        if(p.fall){
          p.vx+=(wind+9*Math.sin(clock*2+p.drag*12)-p.vx)*dt*1.25;
          p.vy+=(320-p.vy*p.drag*1.85)*dt;
        }else p.vy+=dt*370;
        p.x+=p.vx*dt;p.y+=p.vy*dt;
        if(!p.fall){
          p.life-=dt;
          if(p.life<=0)spray.splice(i,1);
          continue;
        }
        const j=Math.round((p.x-left)/step);
        if(j<0 || j>=depth.length){spray.splice(i,1);continue}
        if(p.y+p.r<floor-height(j))continue;
        // Transfer each grain to the impact site, spreading over a wider base as it builds up.
        const radius=Math.ceil((11+p.r*3+depth[j]*.7)/step);
        // A wider footprint spreads the same grain over more cells.
        const mass=.48*p.r*p.r/(step*radius*16/15);
        for(let d=-radius;d<=radius;d++){
          const idx=j+d;
          if(idx<0 || idx>=depth.length)continue;
          const weight=1-(d/radius)**2;
          depth[idx]=Math.min(ceiling,depth[idx]+mass*weight*weight*Math.max(0,1-depth[idx]/ceiling));
        }
        spray.splice(i,1);
      }


      paint();
    }
    function sync(){
      root.style.setProperty('--snow-speed',String(snowSpeed()));
      const show=root.classList.contains('winter-flakes');
      const animate=show && !document.hidden && !reduced.matches && !state.settings.lowSpecMode && state.settings.animations!==false;
      if(active===show && moving===animate)return;
      if(frame)cancelAnimationFrame(frame);
      frame=0;moving=animate;
      if(show!==active){
        active=show;
        if(show){
          root.append(canvas);observer.observe(player);
          layers.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
          if(overlayHost)layers.observe(overlayHost,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
          syncLayer();
          modeObserver.observe(root,{attributes:true,attributeFilter:['class']});
          modeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-ui-theme','data-wallpaper']});
          player.addEventListener('transitionend',settleLedge);
          player.addEventListener('transitioncancel',settleLedge);
          window.addEventListener('resize',scheduleLayout);
          window.addEventListener('pointermove',brush,{passive:true});
          window.addEventListener('pointerdown',brush,{passive:true,capture:true});
        }else{
          layers.disconnect();topDialog=null;overDialog=false;
          canvas.removeAttribute('popover');
          observer.disconnect();modeObserver.disconnect();
          player.removeEventListener('transitionend',settleLedge);
          player.removeEventListener('transitioncancel',settleLedge);
          window.removeEventListener('resize',scheduleLayout);window.removeEventListener('pointermove',brush);
          window.removeEventListener('pointerdown',brush,true);ice=[];
          canvas.remove();canvas.width=canvas.height=0;w=h=0;rim=null;flakes=[];depth=[];spray=[];banks.forEach(bank=>bank.depth=[]);
        }
      }
      if(!active)return;
      layout();
      if(moving){last=performance.now()-32;frame=requestAnimationFrame(tick)}
    }

    document.addEventListener('visibilitychange',sync);
    reduced.addEventListener('change',sync);
    return sync;
  }
  const syncSnow=createSnowfall();


  let artSource, stopSwing;
  async function decorate(scene){
    try {
      artSource ??= fetch('assets/winter/ornaments.svg').then(r=>{
        if(!r.ok)throw Error('ornaments');
        return r.text();
      });
      const svg=new DOMParser().parseFromString(await artSource,'image/svg+xml').documentElement;
      if(!scene.isConnected || svg.localName!=='svg')return;
      svg.classList.add('pendants');
      stopSwing?.();
      scene.append(svg);
      const balls=Array.from(svg.querySelectorAll('.pendant'));
      // Keep the glass edges and caps fixed while the artwork moves inside.
      const pearl=balls[0].querySelector('circle');
      const shine=pearl.cloneNode();
      shine.setAttribute('fill','white');
      shine.setAttribute('r','13');
      shine.setAttribute('opacity','.28');
      pearl.after(shine);
      const stripes=balls[1].querySelector('g[clip-path]');
      const ribbon=balls[2].querySelectorAll('g[clip-path] path');
      function animatePatterns(t){
        shine.setAttribute('cx',(-34+22*Math.sin(t*.81)).toFixed(2));
        shine.setAttribute('cy',(-41+9*Math.cos(t*.64)).toFixed(2));
        shine.setAttribute('opacity',(.18+.11*Math.cos(t)+levels[0]*.15).toFixed(3));
        stripes.setAttribute('transform','rotate('+(18*Math.sin(t*.39)+6*Math.sin(t*.83)+levels[1]*9).toFixed(2)+')');
        const lift=27*Math.sin(t*.78)+levels[2]*18;
        const bend=65*Math.sin(t*.65+.9)+20*Math.sin(t*1.12);
        ribbon.forEach((path,index)=>{
          const lane=index/(ribbon.length-1)-.5;
          const a=lift+lane*32, b=bend-lane*70, c=-bend-lane*62;
          const end=lane*34+23*Math.cos(t*.57);
          path.setAttribute('d','M-110 '+a.toFixed(2)+' C-25 '+b.toFixed(2)+' 24 '+c.toFixed(2)+' 110 '+end.toFixed(2));
        });
      }
      const angles=[0,0,0],velocity=[0,0,0],levels=[0,0,0], bands=[[210,2300],[2300,13500],[30,210]];
      let bins,frame,last=0,phase=0,visible=false,envelope=0;
      const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});
      const motion=matchMedia('(prefers-reduced-motion: reduce)');
      function sync(){
        if(!scene.isConnected)return dispose();
        const run=state.settings.winterOrnaments && visible && !document.hidden && !motion.matches &&
          root.classList.contains('is-playing') && !root.matches('.no-animations,.low-spec,.fullscreen-player-open') && !document.querySelector('#overlay-host .modal-backdrop');
        if(run&&!frame){last=performance.now();frame=requestAnimationFrame(tick)}
        if(!run&&frame){cancelAnimationFrame(frame);frame=0}
      }
      function tick(now){
        if(!scene.isConnected)return dispose();
        frame=requestAnimationFrame(tick);
        if(now-last<Math.max(30,state.hooks.frameInterval()))return;
        const dt=Math.min(.09,(now-last)/1000);
        last=now;
        const graph=state.audioGraph, analyser=graph?.analyser;
        if(analyser){
        if(bins?.length!==analyser.frequencyBinCount)bins=new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(bins);
        const unit=analyser.fftSize/graph.context.sampleRate;
        balls.forEach((ball,i)=>{
          const [lo,hi]=bands[i],start=Math.floor(lo*unit),end=Math.min(bins.length,Math.ceil(hi*unit));
          let energy=0;
          for(let j=start;j<end;j++)energy+=bins[j]*bins[j];
          const target=Math.min(1,energy/Math.max(1,end-start)/[29000,15500,43500][i]);
          levels[i]+=(target-levels[i])*(1-Math.exp(-dt*1.35));
        });
        }else levels.fill(0);
        const music=levels[2]*.55+levels[0]*.3+levels[1]*.15;
        envelope+=(music-envelope)*(1-Math.exp(-dt*.85));
        phase+=dt*(.19+.075*envelope);
        animatePatterns(phase*4);
        const shared=Math.sin(phase)+.17*Math.sin(phase*.56);
        balls.forEach((ball,i)=>{
          const sway=shared+.09*Math.sin(phase*1.55-i*.48);
          const pull=sway*(.36+1.55*envelope+.4*levels[i])*[1.2,.95,.8][i];
          const k=[2.6,2.1,1.8][i];
          velocity[i]+=((pull-angles[i])*k-velocity[i]*2.35)*dt;
          angles[i]+=velocity[i]*dt;
          const angle=angles[i];
          ball.setAttribute('transform','rotate('+angle.toFixed(2)+' '+ball.dataset.pivot+' 0)');
        });
      }
      const changes=new MutationObserver(sync);
      function dispose(){
        observer.disconnect();changes.disconnect();cancelAnimationFrame(frame);
        document.removeEventListener('visibilitychange',sync);motion.removeEventListener('change',sync);
      }
      stopSwing=dispose;
      observer.observe(scene);changes.observe(document.querySelector('#overlay-host'),{childList:true});changes.observe(root,{attributes:true,attributeFilter:['class']});
      document.addEventListener('visibilitychange',sync);motion.addEventListener('change',sync);
    } catch {artSource=null} // CSS retains the static artwork if loading fails.
  }

  // Local calendar time, including resume from sleep during the first minute.
  function celebrate(now){
    if(now.getMonth()!==0 || now.getDate()!==1 || now.getHours() || now.getMinutes())return;
    if(document.hidden || state.settings.animations===false || matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const key='byazen-fireworks-year', year=String(now.getFullYear());
    if(localStorage.getItem(key)===year)return;
    localStorage.setItem(key,year);
    const canvas=document.createElement('canvas');
    canvas.id='midnight-fireworks';canvas.setAttribute('aria-hidden','true');
    canvas.popover='manual';root.append(canvas);canvas.showPopover();
    const ctx=canvas.getContext('2d'),style=getComputedStyle(root);
    const colors=['#ffe2a2','#f8fbff',...['0','1','2'].map(i=>style.getPropertyValue('--polar-'+i).trim()||'#95dfff')];
    const start=performance.now(), particles=[], reduced=state.settings.lowSpecMode;
    let frame,last=-100,next=0;
    function finish(){
      cancelAnimationFrame(frame);canvas.remove();document.removeEventListener('visibilitychange',finish);
    }
    function draw(time){
      const ms=time-start;
      if(ms>10800 || !canvas.isConnected || !root.classList.contains('season-fireworks'))return finish();
      frame=requestAnimationFrame(draw);
      if(ms-last<(reduced?32:15))return;
      last=ms;
      const w=innerWidth,h=innerHeight,unit=Math.min(w,h);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
      ctx.clearRect(0,0,w,h);
      ctx.globalCompositeOperation='lighter';
      if(ms>=next && ms<8600){
        next=ms+(reduced?800:ms>6800?230:510);
        const x=w*(.12+Math.random()*.76),y=h*(.14+Math.random()*.45);
        const color=colors[Math.floor(Math.random()*colors.length)];
        const count=reduced?44:94;
        for(let i=0;i<count;i++){
          const a=i*6.283185/count,v=unit*(.14+Math.random()*.23);
          particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,born:ms+510,
            life:1+Math.random()*.65,color:i%4?color:'#fff3ce'});
        }
      }
      for(let i=particles.length-1;i>=0;i--){
        const p=particles[i], t=(ms-p.born)/1000;
        if(t>p.life){particles.splice(i,1);continue}
        ctx.lineCap='round';ctx.beginPath();
        if(t<0){
          if(i && particles[i-1].born===p.born)continue;
          ctx.strokeStyle='#ffedbd';ctx.globalAlpha=.85;ctx.lineWidth=2;
          const y=p.y+(h-p.y)*Math.pow(-t/.51,1.5);
          ctx.moveTo(p.x,y);ctx.lineTo(p.x,y+unit*.035);
        }else{
          ctx.strokeStyle=p.color;ctx.globalAlpha=(1-t/p.life)**1.4;ctx.lineWidth=2.6-t;
          const u=Math.max(0,t-.054),a=(1-Math.exp(-1.55*u))/1.55,b=(1-Math.exp(-1.55*t))/1.55;
          ctx.moveTo(p.x+p.vx*a,p.y+p.vy*a+unit*.095*u*u);
          ctx.lineTo(p.x+p.vx*b,p.y+p.vy*b+unit*.095*t*t);
        }
        ctx.stroke();
      }
    }
    document.addEventListener('visibilitychange',finish);
    frame=requestAnimationFrame(draw);
  }

  function apply(){
    const now=new Date(), enabled=active(now), date=dateId(now);
    const changed=root.classList.contains('winter-on')!==enabled;
    root.classList.toggle('winter-on',enabled);
    for(const k of ['Banner','Ornaments','Aurora','Palette','Countdown','Mixes','Intro','Tree','Fireworks'])
      root.classList.toggle('season-'+k.toLowerCase(),enabled && state.settings['winter'+k]);
    root.classList.toggle('winter-flakes',enabled && state.settings.winterSnow!==false);
    syncSnow();
    if(enabled && state.settings.winterFireworks)celebrate(now);
    if(changed || date!==dayKey || Boolean(document.querySelector('.dashboard .wave-hero .frost-scene'))!==root.classList.contains('season-banner')){
      if(!enabled) panel?.close();
      mount();
    }
    if(date!==dayKey){
      dayKey=date;
      if(panel?.open){
        panel.querySelector('.frost-message').textContent='';
        renderGift(panel);
      }
    }
    clearTimeout(midnight);
    if(state.settings.winterMode!=='off'){
      const tomorrow=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
      midnight=setTimeout(apply,Math.max(100,tomorrow-Date.now()+30));
    }
  }

  function mount(){
    const hero=document.querySelector('.dashboard .wave-hero');
    if(!hero) return;
    if(!root.classList.contains('season-banner')){
      stopSwing?.();
      hero.querySelectorAll('.frost-scene,.frost-date,.frost-open').forEach(el=>el.remove());
      return;
    }
    if(!hero.querySelector('.frost-scene')){
      hero.insertAdjacentHTML('afterbegin','<div class="frost-scene" aria-hidden="true"></div><div class="frost-date">'+glyph('snow')+'<span></span></div>');
      decorate(hero.querySelector('.frost-scene'));
    }
    hero.querySelector('.frost-date span').textContent=greeting(new Date());
    if(hero.querySelector('#wave-play')&&!hero.querySelector('.frost-open')){
      const button=document.createElement('button');
      button.type='button';
      button.className='wave-config frost-open';
      button.setAttribute('aria-haspopup','dialog');
      button.innerHTML=glyph('gift')+'<span>Зимние миксы</span>';
      button.onclick=open;
      hero.querySelector('.wave-actions').append(button);
    }
  }

  // Account-scoped preferences and existing recording identity rules also apply to seasonal tracks.
  function eligibility(){
    const dislikes=[...(state.dislikes||[]),...(state.library?.dislikes||[])];
    const blocked=new Set(dislikes.filter(t=>t?.id).flatMap(library.recentKey));
    return t=>t?.id && !t.localPath && t.available!==false && !app.isDisliked(t)
      && !library.recentKey(t).some(k=>blocked.has(k)) && !(state.settings.hideAiMusic && hooks.isAi(t));
  }
  function pool(){
    const valid=eligibility();
    const tracks=[...state.likes,...state.myWave,...library.source(),...state.history];
    const favorites=new Set(state.likes.filter(valid).flatMap(library.recentKey));
    const heard=new Set([...library.heard().flat(),...state.history.filter(valid).flatMap(library.recentKey)]);
    const seed=library.keyFor('winter')+':'+dateId(new Date())+':';
    const rank=(t,tag)=>library.hash(seed+tag+':'+t.id)/4294967296;
    return {valid,tracks,rank,liked:t=>app.isFavorite(t)||library.recentKey(t).some(k=>favorites.has(k)),
      familiar:t=>library.recentKey(t).some(k=>heard.has(k))};
  }
  async function search(query){
    let timer;
    try{
      const data=await Promise.race([api.search(query),new Promise(resolve=>{timer=setTimeout(resolve,4500)})]);
      return data?.ok && Array.isArray(data.tracks)?data.tracks:[];
    }catch{return []}
    finally{clearTimeout(timer)}
  }
  function makeMix(mood,extra){
    const {tracks,valid,rank,liked,familiar}=pool();
    const seen=new Set(), choice=[], knownArtists=new Set(state.likes.filter(valid).map(library.artistOf));
    const current=state.current?.id?library.recentKey(state.current):[];
    for(const t of tracks.concat(extra)){
      if(!valid(t)) continue;
      const keys=library.recentKey(t);
      if(keys.some(k=>seen.has(k))) continue;
      const info=[t.title,t.album].join(' ');
      const holiday=festive.test(info);
      const style=[t.genre,t.mood,info].join(' ');
      if(!(mood.pattern.test(style) || (mood.id==='star' && holiday))) continue;
      const artist=library.artistOf(t);
      const bonus=mood.id==='star' && holiday?2:winter.test(info) ? .65 : 0;
      const score=rank(t,mood.id)+bonus+(knownArtists.has(artist) ? .45 : 0)-(familiar(t) ? .32 : 0)
        -(keys.some(k=>current.includes(k))?4:0);
      choice.push({t,score,artist,liked:liked(t)});
      keys.forEach(k=>seen.add(k));
    }
    choice.sort((a,b)=>b.score-a.score);
    const list=[],recent=[],counts=new Map();
    while(list.length<24 && choice.length){
      const available=c=>(counts.get(c.artist)||0)<3;
      const spaced=c=>available(c)&&!recent.includes(c.artist);
      let i=choice.findIndex(c=>spaced(c)&&c.liked===(list.length%2===1));
      if(i<0)i=choice.findIndex(spaced);
      if(i<0)i=choice.findIndex(available);
      if(i<0)break;
      const item=choice.splice(i,1)[0];
      recent.push(item.artist);
      if(recent.length>2)recent.shift();
      counts.set(item.artist,(counts.get(item.artist)||0)+1);
      list.push(item.t);
    }
    return list;
  }

  function reveal(track){
    const prev=library.read('winterPresent',null);
    const previous=Array.isArray(prev?.previous)?prev.previous:[];
    const record={date:dateId(new Date()),previous:[...library.recentKey(track),...previous].slice(0,40)};
    // Keep only playback metadata. No stream URLs, credentials or local files.
    const {id,title,artist,artistId,artists,artistsIds,album,albumId,duration,genre,explicit,ai,cover}=track;
    record.track={id,title,artist,artistId,artists,artistsIds,album,albumId,duration,genre,explicit,ai,
      cover:/^https:\/\//.test(cover)?cover:''};
    library.save('winterPresent',record);
  }

  function dailySong(source){
    const {tracks,liked,familiar,rank,valid}=pool();
    const previous=library.read('winterPresent',null)?.previous;
    const past=new Set(Array.isArray(previous)?previous:[]);
    const current=state.current?.id?library.recentKey(state.current):[];
    let winner, best=-Infinity;
    for(const t of tracks.concat(source)){
      if(!valid(t))continue;
      const keys=library.recentKey(t);
      const same=keys.some(k=>current.includes(k));
      const season=festive.test(t.title)||winter.test(t.title);
      const score=rank(t,'present')+(season ? .65 : 0)+(liked(t)?0:2)+(familiar(t)?0:2)
        -(keys.some(k=>past.has(k))?6:0)-(same?12:0);
      if(score>best){winner=t;best=score}
    }
    return winner;
  }

  function renderGift(node,track){
    const btn=node.querySelector('.frost-present');
    if(!track){
      const saved=library.read('winterPresent',null);
      if(saved?.date===dateId(new Date()) && eligibility()(saved.track))track=saved.track;
    }
    btn.classList.toggle('unwrapped',!!track);
    if(track){
      const safe=hooks.trackPolicy(track);
      btn.innerHTML='<span class="frost-icon">'+glyph('gift')+'</span><span class="gift-info"><small>Подарок дня</small><strong>'+esc(safe.title)+hooks.csrBadge(track)+' · '+esc(safe.artist)+'</strong></span><span class="gift-action">'+icon('play')+'Слушать</span>';
      btn.onclick=()=>{
        if(!eligibility()(track)){renderGift(node);return}
        node.close();
        playTrack(track,[track],{force:true,keepOrder:true});
      };
    }else{
      btn.innerHTML='<span class="frost-icon">'+glyph('gift')+'</span><span class="gift-info"><strong>Подарок дня</strong><small>Каждый день здесь новая песня</small></span><span class="gift-action">Открыть</span>';
      btn.onclick=()=>load(node,btn,null);
    }
  }

  async function load(node,button,mood){
    if(node.hasAttribute('aria-busy'))return;
    const day=dateId(new Date());
    const status=node.querySelector('.frost-message');
    node.setAttribute('aria-busy','true');
    button.setAttribute('aria-busy','true');
    status.textContent='Подбираю музыку…';
    try{
      const result=mood?await search(mood.query):dailySong([]);
      const fallback=!mood && !result ? await search('зимние песни') : [];
      if(!node.open || node!==panel || day!==dateId(new Date()))return;
      if(!mood){
        const gift=result||dailySong(fallback);
        if(gift){
          reveal(gift);
          renderGift(node,gift);
          status.textContent='Следующий подарок откроется завтра.';
          return;
        }
      }else{
        const list=makeMix(mood,result);
        if(list.length){
          const artists=[...new Set(list.map(t=>hooks.trackPolicy(t)?.artist).filter(Boolean))].slice(0,4).join(', ');
          state.openMix={winter:mood.id,mood:mood.title,tracks:list,artists};
          node.close();
          switchView('mix');
          return;
        }
      }
      status.textContent='Не нашлось треков. Проверь подключение и попробуй ещё раз.';
    }catch{
      status.textContent='Не удалось открыть подборку. Попробуй ещё раз.';
    }finally{
      node.removeAttribute('aria-busy');button.removeAttribute('aria-busy');
      if(status.textContent==='Подбираю музыку…')status.textContent='';
    }
  }

  function artwork(id){
    return '<span class="mix-cover frost-icon frost-'+id+'" aria-hidden="true">'+glyph(id)+'</span>';
  }
  function open(){
    if(panel?.open || !root.classList.contains('winter-on'))return;
    const node=panel=document.createElement('dialog');
    node.className='frost-dialog';
    node.setAttribute('aria-labelledby','frost-heading');
    node.innerHTML='<div class="frost-top"><div class="frost-scene" aria-hidden="true">'+snow+'</div>'+
      '<h2 id="frost-heading">Зимние миксы</h2><div class="frost-clock"></div>'+
      '<button class="frost-close" type="button" aria-label="Закрыть">'+icon('close')+'</button></div>'+
      '<div class="frost-content"><div class="frost-list">'+moods.map(m=>
        '<button type="button" class="frost-choice">'+artwork(m.id)+'<span><strong>'+m.title+'</strong><small>'+m.copy+'</small></span>'+icon('chevronRight')+'</button>').join('')+
      '</div><button type="button" class="frost-present"></button><div class="frost-message" role="status"></div></div>';
    node.querySelectorAll('.frost-choice').forEach((btn,i)=>btn.onclick=()=>load(node,btn,moods[i]));
    node.querySelector('.frost-close').onclick=()=>node.close();
    node.onclick=e=>{
      if(e.target!==node)return;
      const r=node.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)node.close();
    };
    const clock=node.querySelector('.frost-clock');
    function tick(){
      const now=new Date();
      if(now.getMonth()!==11){clock.textContent=greeting(now);return}
      const remain=Math.ceil((newYear(now)-now)/1000);
      const days=Math.floor(remain/86400);
      clock.textContent='До Нового года  ·  '+(days?days+' дн. ':'')+
        [Math.floor(remain/3600)%24,Math.floor(remain/60)%60,remain%60].map(pad).join(':');
    }
    renderGift(node);
    tick();
    const interval=setInterval(tick,1000);
    node.onclose=()=>{clearInterval(interval);node.remove();if(panel===node)panel=null};
    document.body.append(node);
    node.showModal();
  }
  function mountTree(nav){
    if(!nav)return;
    const modes={chase:'Бегущие огни',pulse:'Дыхание',rainbow:'Переливы',warm:'Тёплый свет',off:'Выключена'};
    const keys=Object.keys(modes);
    const bulbs=[[-10,37],[2,43],[15,49],[26,73],[16,81],[3,86],[-11,89],[-25,91],
      [-36,111],[-23,117],[-9,121],[6,124],[21,125],[36,126],[51,152],[39,159],[25,164],
      [10,168],[-5,170],[-21,171],[-37,172],[-53,172]];
    const stack=document.createElement('div'),button=document.createElement('button');
    stack.className='winter-stack';
    button.type='button';
    button.className='winter-tree';
    button.innerHTML='<span class="fir" aria-hidden="true"><svg viewBox="-91 -26 182 266">'+
      bulbs.map(([x,y],i)=>'<g transform="translate('+x+' '+y+')" style="--phase:-'+(22-i)*.112+'s;--h:'+i*36+'deg">'+
        '<circle r="10" opacity=".19"/><circle r="5.6" opacity=".44"/><circle r="3.3"/><circle r="1.7" fill="#fff"/></g>').join('')+
      '</svg></span><span class="fir-label" aria-live="polite"></span>';
    function show(key){
      button.dataset.lights=key;
      button.lastElementChild.textContent=modes[key];
      button.title='Нажмите, чтобы переключить гирлянду';
      button.setAttribute('aria-label','Гирлянда. '+modes[key]+'. Переключить режим');
    }
    show(keys.includes(state.settings.winterLights)?state.settings.winterLights:keys[0]);
    button.onclick=()=>{
      const next=keys[(keys.indexOf(button.dataset.lights)+1)%keys.length];
      show(next);
      state.settings.winterLights=next;
      app.scheduleSettingsSave();
      if(state.settings.animations!==false && !state.settings.lowSpecMode && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        button.firstElementChild.animate([{transform:'skewX(0deg)'},{transform:'skewX(-4deg)'},{transform:'skewX(3deg)'},{transform:'skewX(0deg)'}],{duration:420,easing:'ease-out'});
    };
    nav.before(stack);
    stack.append(nav,button);
  }

  hooks.winter={
    mountTree,
    init(helpers){
      library=helpers;
      document.addEventListener('visibilitychange',()=>{if(!document.hidden && state.booted)apply()});
      window.addEventListener('focus',()=>{if(state.booted)apply()});
    },
    apply, mount, artwork, reset:()=>panel?.close()
  };
})();
