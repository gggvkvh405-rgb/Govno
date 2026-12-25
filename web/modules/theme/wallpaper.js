'use strict';

window.byazenModules.createThemeWallpaper = function createThemeWallpaper(mw) {
  function measureWallpaper(payload) {
    const revision = ++mw.wallpaperRevision;
    mw.wallpaperRange = null;
    if (!payload?.dataUrl || payload.kind === 'video' || /^data:image\/gif/i.test(payload.dataUrl)) return;
    const image = new Image();
    image.onload = () => {
      if (revision !== mw.wallpaperRevision) return;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 80;
        canvas.height = 50;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(image, 0, 0, 80, 50);
        const pixels = ctx.getImageData(0, 0, 80, 50).data;
        const levels = [];
        for (let i = 0; i < pixels.length; i += 4) {
          levels.push((.213*pixels[i] + .715*pixels[i+1] + .072*pixels[i+2])/255);
        }
        levels.sort((a,b) => a-b);
        mw.wallpaperRange = [levels[20], levels[3979]];
        mw.applyAppearance();
      } catch (_) { /* The conservative fallback also works without pixel data. */ }
    };
    image.src = payload.dataUrl;
  }

  function wallpaperContrast(root, light, opacity, accentRgb, baseRgb) {
    const ink = light ? '12, 14, 19' : '255, 255, 255';
    const muted = light ? '#282b32' : '#f0f1f5';
    const range = mw.wallpaperRange || [0,1];
    const risk = light ? 1-range[0] : range[1];
    const mix = (a,b,t) => a.split(',').map((n,i) =>
      Math.round(Number(n)*(1-t) + Number(b.split(',')[i])*t)).join(', ');
    const base = mix(baseRgb,light?'255,255,255':'6,8,13',.79);
    const depth = opacity * (.46 + .12*risk);
    const set = (key,value) => root.style.setProperty('--'+key,value);
    const veil = .035 * opacity;
    // The main glass is the single contrast layer behind the title bar and content.
    const density = opacity * (.36 + .16 * risk);
    set('lg-wall', 'rgba('+base+', '+density+')');
    set('wall-veil', 'rgba('+base+', '+veil+')');
    const baseLevel = base.split(',').reduce((sum, n, i) =>
      sum + Number(n) * [.213, .715, .072][i] / 255, 0);
    const photoAlpha = (1-veil) * Math.min(1, Math.max(0, Number(mw.state.settings.wallpaperOpacity ?? 100) / 100));
    const photoBrightness = 1 - (Number(mw.state.settings.wallpaperDim) || 0) * .0055 * opacity * .25;
    const bottom = baseLevel * (1-photoAlpha) + range[0] * photoBrightness * photoAlpha;
    const top = baseLevel * (1-photoAlpha) + range[1] * photoBrightness * photoAlpha;
    const useDarkText = bottom > .60 || (top >= .40 && light);
    set('wall-exposed-ink', useDarkText ? '#101319' : '#ffffff');
    set('wall-surface', 'rgba('+base+', '+depth+')');
    set('wall-chrome', 'rgba('+base+', '+depth+')');
    set('wall-dialog', 'rgba('+base+', .97)');
    set('wall-field', 'rgba('+base+', '+(.28*opacity)+')');
    set('wall-card', 'rgba('+base+', '+(.26*opacity)+')');
    set('wall-ink', 'rgb('+ink+')');
    set('wall-secondary', muted);
    const worst = mix(base, light?'0,0,0':'255,255,255', (1-depth)*risk+.08);
    let link = accentRgb;
    for (let i=1; i<=10 && mw.contrastRatio(link,worst)<4.6; i++) link=mix(accentRgb,ink,i/10);
    set('wall-link','rgb('+link+')');
  }

  function setWallpaper(payload) {
    measureWallpaper(payload);
    const layer = mw.$('#wallpaper');
    if (!layer) return;
    const oldVideo = layer.querySelector('.wallpaper-video');
    if (oldVideo) { try { oldVideo.pause(); } catch (_) {} oldVideo.remove(); }
    if (payload && payload.kind === 'video' && payload.url) {
      layer.style.backgroundImage = '';
      const video = document.createElement('video');
      video.className = 'wallpaper-video';
      video.src = payload.url;
      video.autoplay = true;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      layer.appendChild(video);
      if (!mw.state.settings.lowSpecMode && !document.hidden) video.play().catch(() => {});
      mw.state.wallpaperDataUrl = payload.url;
      mw.state.wallpaperIsVideo = true;
      mw.state.settings.wallpaperPath = payload.path || mw.state.settings.wallpaperPath;
    } else if (payload && payload.dataUrl) {
      layer.style.backgroundImage = 'url("' + payload.dataUrl + '")';
      mw.state.wallpaperDataUrl = payload.dataUrl;
      mw.state.wallpaperIsVideo = false;
      mw.state.settings.wallpaperPath = payload.path || mw.state.settings.wallpaperPath;
    } else {
      layer.style.backgroundImage = '';
      mw.state.wallpaperDataUrl = null;
      mw.state.wallpaperIsVideo = false;
      mw.state.settings.wallpaperPath = null;
    }
    mw.applyAppearance();
  }

  return { wallpaperContrast, setWallpaper };
};
