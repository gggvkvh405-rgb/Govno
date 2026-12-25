'use strict';

window.byazenModules.createVisualizer3dSpectrum = function createVisualizer3dSpectrum(mw) {
  function spectrumBands(analyser, sampleRate, count) {
    const resolutions = sampleRate / analyser.fftSize;
    const low = 20;
    const high = Math.min(20000, sampleRate / 2);
    const bins = analyser.frequencyBinCount;
    return Array.from({ length: count }, (_, index) => {
      const start = Math.floor(low * Math.pow(high / low, index / count) / resolutions);
      const end = Math.ceil(low * Math.pow(high / low, (index + 1) / count) / resolutions);
      const from = Math.min(bins - 1, Math.max(1, start));
      return [from, Math.min(bins, Math.max(from + 1, end))];
    });
  }

  function colorsForCover(cover) {
    if (mw.paletteSource===cover && mw.palettePromise) return mw.palettePromise;
    mw.paletteSource=cover;
    const pending=(async()=>{
      const result=cover.startsWith('data:image/') ? {ok:true,dataUrl:cover} : await mw.api.fetchImageDataUrl(cover);
      if(!result?.ok) throw Error('cover unavailable');
      let samples=[];
      const clusters=await mw.extractPalette(result.dataUrl,pixels=>{samples=sleeveLights(pixels)});
      return {theme:mw.pickCoverColors(clusters),lights:lightPalette(samples)};
    })();
    mw.palettePromise=pending;
    pending.catch(()=>{if(mw.palettePromise===pending) mw.palettePromise=null});
    return pending;
  }

  function sleeveLights(pixels) {
    const bins=new Map();
    for(let i=0;i<pixels.length;i+=4){
      if(pixels[i+3]<170)continue;
      const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
      if(Math.min(r,g,b)>210 || Math.max(r,g,b)<19)continue;
      const key=(r>>5)*64+(g>>5)*8+(b>>5);
      let bin=bins.get(key);
      if(!bin){bin={sum:[0,0,0],indexes:[]};bins.set(key,bin)}
      bin.sum[0]+=r;bin.sum[1]+=g;bin.sum[2]+=b;bin.indexes.push(i);
    }
    const ranked=[];
    for(const {sum,indexes} of bins.values()){
      const mean=sum.map(c=>c/indexes.length);
      let best=Infinity,at=0;
      for(const i of indexes){
        const d=(pixels[i]-mean[0])**2+(pixels[i+1]-mean[1])**2+(pixels[i+2]-mean[2])**2;
        if(d<best){best=d;at=i}
      }
      const rgb=Array.from(pixels.slice(at,at+3));
      const chroma=Math.max(...rgb)-Math.min(...rgb);
      const weight=indexes.length*(1+Math.min(3,chroma/32));
      ranked.push({rgb,weight,chroma,count:indexes.length});
    }
    ranked.sort((a,b)=>b.weight-a.weight);
    const colored=ranked.filter(t=>t.chroma>=19 && t.count>=12);
    const palette=[];
    for(const {rgb} of colored.length?colored:ranked){
      if(palette.some(p=>Math.hypot(...p.map((c,i)=>c-rgb[i]))<56))continue;
      palette.push(rgb);
      if(palette.length===3)break;
    }
    return palette;
  }

  function lightPalette(samples){
    if(!samples.length)return mw.polar;
    const adjusted=samples.map(rgb=>{
      const {hue,saturation,lightness}=mw.rgbToHsl(rgb);
      // Preserve hue and saturation. Limit glare to keep white snow legible.
      let l=Math.min(.59,Math.max(.26,lightness));
      let color=mw.hslToRgb(hue,saturation,l);
      while(color[0]*.213+color[1]*.715+color[2]*.072>165){
        l-=.015;color=mw.hslToRgb(hue,saturation,l);
      }
      return color;
    });
    if(adjusted.length===1)return [.57,.78,1].map(f=>adjusted[0].map(c=>Math.round(c*f)));
    if(adjusted.length===2)adjusted.push(adjusted[0].map(c=>Math.round(c*.64)));
    return adjusted;
  }

  function setRingColors(colors){
    mw.ringColors=colors;
    mw.ringPaint=null;
    colors.forEach((rgb,i)=>document.body.style.setProperty('--polar-'+i,'rgb('+rgb.join(',')+')'));
    if(mw.state.fullscreenOpen && mw.audio.paused && mw.ringCanvas.width)mw.drawRing([]);
  }

  function syncRingCover(track=mw.state.current){
    if(!document.body.classList.contains('winter-on') &&
       !(mw.state.fullscreenOpen && mw.state.settings.showWave && mw.state.settings.fullscreenVisualizer!=='off'))return;
    const url=track?.cover||'';
    const key=url||'missing:'+track?.id;
    if(key===mw.ringCover)return;
    mw.ringCover=key;
    setRingColors(mw.polar);
    if(url)colorsForCover(url).then(({lights})=>{
      if(mw.ringCover===key)setRingColors(lights);
    }).catch(()=>{if(mw.ringCover===key)mw.ringCover=null});
  }

  function ringGradient(c,layer){
    const g=c.createLinearGradient(-100,-104,100,104);
    for(let i=0;i<3;i++){
      const rgb=mw.ringColors[(layer+i)%3];
      g.addColorStop(i/2,'rgb('+rgb.join(',')+')');
    }
    return g;
  }

  return { spectrumBands, colorsForCover, syncRingCover, ringGradient };
};
