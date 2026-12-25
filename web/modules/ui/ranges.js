'use strict';

window.byazenModules.createUiRanges = function createUiRanges(mw) {
  // Draw only the played length. Taper both ends to the centre line
  // independently of the phase, including while dragging or resizing.
  const visibleWaves = new Map();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, last = 0, phase = 0;
  function paintWave(path, width) {
    const n = Math.ceil(width / 3);
    let d = 'M0 9';
    for (let i = 1; i < n; i++) {
      const x = width * i / n;
      const t = Math.min(1, x / 15, (width - x) / 15);
      const y = 9 - 3.75 * t*t*(3-2*t) * Math.sin(x*Math.PI/15 + phase);
      d += 'L' + x.toFixed(2) + ' ' + y.toFixed(2);
    }
    path.setAttribute('d', d + 'L' + width + ' 9');
  }
  let splashWave = document.querySelector('#startup-splash .splash-meter svg');
  function animate(now) {
    frame = 0;
    if (!visibleWaves.size || document.hidden || reduced.matches ||
        document.body.matches('.no-animations,.low-spec') ||
        (!splashWave?.isConnected && !document.body.classList.contains('is-playing'))) {
      last = 0;
      return;
    }
    frame = requestAnimationFrame(animate);
    if (now - last < Math.max(1000/60, mw.state.hooks.frameInterval?.() || 0) - 1) return;
    if (last) phase = (phase + Math.min(now-last,100)*2*Math.PI/1650) % (2*Math.PI);
    last = now;
    for (const [path,width] of visibleWaves) paintWave(path,width);
  }
  function wake() {
    if (!frame && visibleWaves.size) frame = requestAnimationFrame(animate);
  }
  const sizes = new ResizeObserver(entries => {
    for (const {target, contentRect} of entries) {
      const path = target.querySelector('path');
      if (!contentRect.width || !contentRect.height || !target.isConnected) {
        visibleWaves.delete(path);
        if (!target.isConnected) {
          sizes.unobserve(target);
          if (target === splashWave) splashWave = null;
        }
      } else {
        visibleWaves.set(path,contentRect.width);
        paintWave(path,contentRect.width);
      }
    }
    wake();
  });
  if (splashWave) sizes.observe(splashWave);
  new MutationObserver(wake).observe(document.body,{attributes:true,attributeFilter:['class']});
  reduced.addEventListener('change',wake);
  document.addEventListener('visibilitychange',wake);

  function updateRangeFill(input) {
    if (!input || input.type !== 'range') return;
    const min = Number(input.min || 0);
    const max = Number(input.max || 100);
    const value = Number(input.value || 0);
    const percent = max === min ? 0 : Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
    // Native thumb travel ends half a thumb from each edge. At the limits
    // fill the actual track, including the caps, even with an invisible thumb.
    if(input.parentElement?.classList.contains('seek-surface')){
      const fill = input.previousElementSibling;
      if (fill && !fill.firstElementChild) {
        fill.innerHTML = '<svg aria-hidden="true"><path/></svg>';
        sizes.observe(fill);
      }
      input.parentElement.style.setProperty('--played',percent+'%');
    }
    const thumb = document.documentElement.dataset.uiTheme==='liquid-glass' ? 14 : input.closest('#player') ? 10 : 6;
    if(!input.classList.contains('eq-slider')){
      input.style.setProperty('--grip','calc('+percent+'% + '+((.5-percent/100)*14).toFixed(3)+'px)');
    }
    if(input.dataset.setting || input.dataset.colorAlpha)mw.markDefault(input,min,max,thumb);
    const offset = (0.5 - percent/100)*thumb;
    const atEdge = percent === 0 || percent === 100;
    input.style.setProperty('--fill',atEdge || input.classList.contains('eq-slider') ? percent+'%' :
      'calc('+percent+'% + '+offset.toFixed(2)+'px)');
  }

  function beginProgressSeek(input) {
    if (!input) return;
    mw.state.seekingProgress = true;
    mw.state.seekingInput = input;
    if (mw.state.seekGuardTimer) {
      clearTimeout(mw.state.seekGuardTimer);
      mw.state.seekGuardTimer = null;
    }
  }

  function endProgressSeek() {
    if (!mw.state.seekingProgress) return;
    if (mw.state.seekGuardTimer) clearTimeout(mw.state.seekGuardTimer);
    mw.state.seekGuardTimer = setTimeout(() => {
      mw.state.seekingProgress = false;
      mw.state.seekingInput = null;
      mw.state.seekGuardTimer = null;
    }, 500);
  }

  function isSeeking(input) {
    return Boolean(input && mw.state.seekingProgress && mw.state.seekingInput === input);
  }

  function paintRanges(root) {
    mw.$$('input[type="range"]', root || document).forEach(updateRangeFill);
  }

  return { updateRangeFill, beginProgressSeek, endProgressSeek, isSeeking, paintRanges };
};
