'use strict';

window.byazenModules.createVisualizer3dContour = function createVisualizer3dContour(mw) {
  function coverOutline(){
    const shape=mw.state.settings.coverShape;
    if(mw.outlineCache.has(shape))return mw.outlineCache.get(shape);
    const style=getComputedStyle(document.body);
    const mask=style.getPropertyValue('--cover-mask');
    const svg=mask.startsWith('url(') ? decodeURIComponent(mask) : '';
    const r=Math.min(50,parseFloat(style.getPropertyValue('--cover-radius'))||0);
    const d=svg.match(/<path\s+d="([^"]+)"/)?.[1] ||
      `M50 0 H${100-r} A${r} ${r} 0 0 1 100 ${r} V${100-r}
      A${r} ${r} 0 0 1 ${100-r} 100 H${r} A${r} ${r} 0 0 1 0 ${100-r}
      V${r} A${r} ${r} 0 0 1 ${r} 0 Z`;
    const edge=document.createElementNS('http://www.w3.org/2000/svg','path');
    edge.setAttribute('d',d);
    const length=edge.getTotalLength();
    const points=Array.from({length:320},(_,i)=>{
      const p=edge.getPointAtLength(length*i/320);
      const x=p.x*2-100,y=p.y*2-100;
      const radius=Math.hypot(x,y);
      // getPointAtLength samples a uniform distance even around sharp corners.
      const arc=2*Math.PI*i/320;
      return {x,y,radius,arc,room:Math.max(14,181-radius)};
    });
    const inner=new Path2D();
    inner.addPath(new Path2D(d),new DOMMatrix([2,0,0,2,-100,-100]));
    const outline={points,inner,d};
    mw.outlineCache.set(shape,outline);
    return outline;
  }

  function drawRing(levels){
    const c=mw.ringContext, size=mw.ringCanvas.width;
    if(!size || !c)return;
    const now=performance.now();
    const dt=Math.min(.07,(now-mw.lastBeat)/1000);
    if(now-mw.lastBeat>300 || !levels.length){mw.average.fill(0);mw.pulse.fill(0)}
    mw.lastBeat=now;
    for(let i=0;i<5;i++){
      let total=0;
      for(let j=mw.ranges[i];j<mw.ranges[i+1];j++)total+=levels[j]||0;
      const energy=Math.max(0,total/(mw.ranges[i+1]-mw.ranges[i])-.04);
      mw.average[i]+=(energy-mw.average[i])*(1-Math.exp(-dt*3));
      const target=Math.min(1,energy*.68+Math.max(0,energy-mw.average[i])*3.6);
      mw.pulse[i]+=(target-mw.pulse[i])*(1-Math.exp(-dt*(target>mw.pulse[i]?29:8)));
    }
    // Smooth neighboring frequencies without suppressing transients in the five envelopes.
    for(let i=0;i<levels.length;i++){
      let total=0, weight=0;
      for(let j=Math.max(0,i-5);j<=Math.min(levels.length-1,i+5);j++){
        const w=6-Math.abs(j-i);
        total+=levels[j]*w;
        weight+=w;
      }
      mw.smoothBins[i]=total/weight;
    }
    c.setTransform(size/380,0,0,size/380,size/2,size/2);
    c.clearRect(-190,-190,380,380);
    if(!mw.ringPaint || mw.ringPaint.size!==size){
      mw.ringPaint={size,bands:[0,1,2].map(n=>mw.ringGradient(c,n))};
    }
    const outline=coverOutline();
    // Project the contour onto screen coordinates, so rotating artwork never
    // moves a bass hit to the treble zone. Each half spans 20 Hz to 20 kHz.
    const rotation=(parseFloat(getComputedStyle(mw.ringCanvas.parentElement).rotate)||0)*Math.PI/180;
    if(levels.length && mw.state.settings.animations!==false)mw.ringDrift=(mw.ringDrift+dt*.36)%(2*Math.PI);
    const flowing=levels.length && mw.state.settings.animations!==false && !document.body.classList.contains('no-animations');
    const direction=rotation;
    const sin=Math.sin(direction),cos=Math.cos(direction);
    let point=0;
    for(const {x,y,radius} of outline.points){
      const vertical=(x*sin+y*cos)/radius;
      const band=Math.acos(Math.max(-1,Math.min(1,vertical)))*95/Math.PI;
      const j=Math.floor(band);
      const local=levels.length ? mw.smoothBins[j]+((mw.smoothBins[j+1]??mw.smoothBins[j])-mw.smoothBins[j])*(band-j) : 0;
      // Interpolate neighboring envelopes around the log-frequency band centers.
      const centers=mw.ringCenters;
      let hi=1;
      while(hi<4 && band>centers[hi])hi++;
      const t=Math.max(0,Math.min(1,(band-centers[hi-1])/(centers[hi]-centers[hi-1])));
      const strength=mw.pulse[hi-1]+(mw.pulse[hi]-mw.pulse[hi-1])*t*t*(3-2*t);
      mw.ringEnergy[point++]=strength*16+local*local*19;
    }
    for(let layer=0;layer<3;layer++){
      const path=new Path2D();
      let n=0;
      for(const {x,y,radius,room,arc} of outline.points){
        // Move broad crests through the full depth of each band. Frequency energy stays anchored.
        const phase=arc+rotation;
        const swell=.5+.5*Math.cos(2*phase-5*mw.ringDrift+layer*.8);
        const ripple=.5+.5*Math.cos(3*phase-6*mw.ringDrift+layer*1.1+.5*Math.sin(phase-mw.ringDrift));
        const flow=flowing ? .65*swell*swell+.35*ripple*ripple : .3;
        const energy=mw.ringEnergy[n];
        const lift=2.6-layer*.75+(1-layer*.26)*(energy*.42+(11+energy*1.5)*flow*Math.min(1,energy*.25));
        const limit=Math.min(room,32);
        const scale=1+limit*(1-Math.exp(-lift/limit))/radius;
        mw.ringX[n]=x*scale;
        mw.ringY[n++]=y*scale;
      }
      // Join at midpoints so the closing segment has the same tangent.
      path.moveTo((mw.ringX[n-1]+mw.ringX[0])/2,(mw.ringY[n-1]+mw.ringY[0])/2);
      for(let i=0;i<n;i++){
        const k=(i+1)%n;
        path.quadraticCurveTo(mw.ringX[i],mw.ringY[i],(mw.ringX[i]+mw.ringX[k])/2,(mw.ringY[i]+mw.ringY[k])/2);
      }
      path.closePath();
      path.addPath(outline.inner);
      c.fillStyle=mw.ringPaint.bands[layer];
      c.shadowColor=layer?'transparent':'rgba('+mw.ringColors[0].join(',')+',.68)';
      c.shadowBlur=layer?0:size*.021;
      c.fill(path,'evenodd');

    }
  }

  return { coverOutline, drawRing };
};
