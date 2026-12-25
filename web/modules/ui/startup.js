'use strict';

window.byazenModules.createUiStartup = function createUiStartup(mw) {
  async function prepareStartupAudio() {
    if (mw.state.settings.startupSound === false || !window.AudioContext) return null;
    let context;
    try {
      context = new AudioContext();
      await context.resume();
      return context;
    } catch (_) {
      if (context) context.close().catch(() => {});
      return null;
    }
  }

  function playLandingSound(context) {
    if (!context || context.state !== 'running') return;
    const start = context.currentTime + .005;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(185, start);
    oscillator.frequency.exponentialRampToValueAtTime(64, start + .24);
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(.19, start + .011);
    gain.gain.exponentialRampToValueAtTime(.0001, start + .24);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + .24);
  }

  async function waitForJumpContact(jump, time) {
    await jump.ready.catch(() => {});
    if (jump.playState === 'idle') return;
    await new Promise(resolve => setTimeout(resolve, Math.max(0, time - (jump.currentTime ?? 0))));
    while (jump.playState === 'running' && (jump.currentTime ?? 0) < time) {
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
  }

  let progressFrame = 0;
  function setStartupProgress(progress) {
    const splash = mw.$('#startup-splash');
    if (!splash) return;
    if (mw.startupFinished && progress < 1) return;
    const meter = splash.querySelector('.splash-meter');
    const target = Math.round(progress * 100);
    const from = Number(meter.getAttribute('aria-valuenow'));
    const start = performance.now();
    const duration = mw.startupMotion.matches || mw.state.settings.startupAnimation === false ||
      document.body.classList.contains('no-animations') ? 0 : progress === 1 ? 230 : 350;
    cancelAnimationFrame(progressFrame);
    function paint(now) {
      if (!splash.isConnected) return;
      const t = duration ? Math.min(1,Math.max(0,(now-start)/duration)) : 1;
      const value = Math.round(from + (target-from) * (1-(1-t)**2));
      meter.setAttribute('aria-valuenow',String(value));
      splash.style.setProperty('--splash-progress', String(value / 100));
      splash.querySelector('.splash-percent').textContent = value + '%';
      if (value !== target) progressFrame = requestAnimationFrame(paint);
    }
    paint(start);
    const label = progress === 1 ? 'Открываем плеер' :
      progress >= .84 ? (mw.state.authed ? 'Загружаем музыку и коллекцию' : 'Готовим главную страницу') :
      progress >= .68 ? 'Применяем оформление' : 'Загружаем настройки';
    splash.querySelector('.splash-status').setAttribute('aria-label', label);
    splash.querySelector('.splash-brand p').textContent = label;
  }

  function revealFromLogo(splash, target) {
    const canvas = splash.querySelector('.splash-black');
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas.animate({opacity:[1, 0]}, {duration:650, fill:'forwards'}).finished;
    const rgb = getComputedStyle(document.documentElement).getPropertyValue('--accent-rgb').trim() || '255,255,255';
    const tint = a => 'rgba(' + rgb + ',' + a + ')';
    const stops = [
      [0, tint(0)], [.26, tint(.08)], [.33, tint(.29)], [.37, tint(.09)],
      [.52, tint(.04)], [.74, tint(.28)], [.81, tint(.8)], [.84, '#fff'],
      [.87, tint(.92)], [.97, '#040505'], [1, '#000']
    ];
    let x, y, width, height, reach, feather, elapsed = 0, last, radius = 0;
    const duration = 1220;
    function fit() {
      const logo = target.getBoundingClientRect();
      x = logo.left + logo.width / 2;
      y = logo.top + logo.height / 2;
      width = Math.max(1, innerWidth);
      height = Math.max(1, innerHeight);
      // Cap the backing bitmap on high-DPI screens. The logo itself remains native.
      const scale = Math.min(devicePixelRatio, 1920 / Math.max(width, height));
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      ctx.globalCompositeOperation = 'copy';
      const corner = Math.hypot(Math.max(x, width-x), Math.max(y, height-y));
      feather ??= Math.min(132, Math.max(72, corner * .075));
      reach = corner + feather + 3;
      // Invert the easing to preserve the radius already drawn during a resize.
      elapsed = duration * (1 - Math.pow(Math.max(0, 1 - radius / reach), 1 / 1.35));
    }
    fit();
    return new Promise(resolve => {
      function frame(now) {
        if (!splash.isConnected) return resolve();
        if (width !== innerWidth || height !== innerHeight) fit();
        // Keep a slow frame from skipping the entire leading edge.
        elapsed += last == null ? 0 : Math.min(34, now - last);
        last = now;
        const t = Math.min(1, elapsed / duration);
        radius = reach * (1 - Math.pow(1 - t, 1.35));
        const outer = 1 + radius;
        const inner = Math.max(0, outer - feather);
        const wave = ctx.createRadialGradient(x, y, inner, x, y, outer);
        for (const [at, color] of stops) wave.addColorStop(at, color);
        ctx.fillStyle = wave;
        ctx.fillRect(0, 0, width, height);
        if (!elapsed) splash.classList.add('is-landing');
        if (t < 1) requestAnimationFrame(frame);
        else resolve();
      }
      requestAnimationFrame(frame);
    });
  }

  async function finishStartup() {
    if (mw.startupFinished) return;
    mw.startupFinished = true;
    document.body.classList.remove('boot-pending');
    clearTimeout(mw.startupFallback);
    const splash = mw.$('#startup-splash');
    if (!splash) return;
    setStartupProgress(1);

    const reduced = mw.state.settings.startupAnimation === false ||
      document.body.classList.contains('no-animations') || mw.startupMotion.matches;
    await new Promise(resolve => setTimeout(resolve, reduced ? 80 : Math.max(260, 1080 - (performance.now() - mw.bootStartedAt))));
    if (reduced) { splash.remove(); return; }

    splash.classList.add('splash-intro');
    const cat = splash.querySelector('.splash-cat');
    const pop = cat.getAnimations().find(animation => animation.animationName === 'gift-pop');
    if (pop) await pop.finished.catch(() => {});
    await new Promise(resolve => setTimeout(resolve, pop ? 80 : 510));
    if (!splash.isConnected) return;
    splash.classList.add('is-leaving-center');
    const target = mw.$('.side-logo img') || mw.$('.side-logo');
    const crouch = 155;
    const pushOff = 80;
    const airtime = 980;
    const contactTime = crouch + pushOff + airtime;
    const duration = contactTime + 165;
    function flightPath() {
      const sourceBox = cat.getBoundingClientRect();
      const targetBox = target?.getBoundingClientRect();
      if (!sourceBox.width || !targetBox?.width) return null;
      const x = targetBox.left + targetBox.width / 2;
      const y = targetBox.top + targetBox.height / 2;
      const dx = x - (sourceBox.left + sourceBox.width / 2);
      const dy = y - (sourceBox.top + sourceBox.height / 2);
      const targetScale = targetBox.width / sourceBox.width;
      const sourceX = sourceBox.left + sourceBox.width / 2;
      const sourceY = sourceBox.top + sourceBox.height / 2;
      const clearance = Math.max(4, Math.min(58, sourceBox.top - 9, targetBox.top - 9));
      const apex = Math.min(0, dy) - clearance;
      // The logo can sit above the cat's starting position. Solve the two sides
      // of the parabola so the cat still comes down onto the logo.
      const ascent = Math.sqrt(-apex);
      const descent = Math.sqrt(dy - apex);
      const apexTime = ascent / (ascent + descent);
      const curvature = (ascent + descent) ** 2;
      const edge = Math.max(0, Math.min(3, targetBox.left, targetBox.top, innerWidth - targetBox.right, innerHeight - targetBox.bottom));
      const keepInside = (center, halfSize, limit) =>
        Math.max(edge + halfSize, Math.min(limit - edge - halfSize, center));
      const pose = (ms, xOffset, yOffset, scaleX, scaleY, tilt = 0, easing = 'linear') => {
        const angle = tilt * Math.PI / 180;
        const cos = Math.abs(Math.cos(angle));
        const sin = Math.abs(Math.sin(angle));
        const width = sourceBox.width * scaleX / 2;
        const height = sourceBox.height * scaleY / 2;
        const boundedX = keepInside(sourceX + xOffset, width * cos + height * sin, innerWidth) - sourceX;
        const boundedY = keepInside(sourceY + yOffset, width * sin + height * cos, innerHeight) - sourceY;
        return {
          offset: ms / duration,
          transform: 'translate(' + boundedX + 'px, ' + boundedY + 'px) rotate(' + tilt + 'deg) scale(' + scaleX + ', ' + scaleY + ')',
          easing,
        };
      };
      const keyframes = [
        pose(0, 0, 0, 1, 1, 0, 'ease-in'),
        pose(crouch, 0, sourceBox.height * .10, 1.11, .80, 0, 'ease-out'),
        pose(crouch + pushOff, 0, 0, .94, 1.10),
      ];
      for (let index = 1; index <= 30; index++) {
        const t = index / 30;
        const progress = 1 - (1 - t) ** 1.27;
        const size = 1 + (targetScale - 1) * progress;
        const stretch = Math.max(0, 1 - t / .19);
        const tilt = -13 * Math.sin(2 * Math.PI * t) * (1 - .4 * t);
        const height = apex + curvature * (t - apexTime) ** 2;
        keyframes.push(pose(crouch + pushOff + t * airtime,
          dx * progress, height, size * (1 - .06 * stretch), size * (1 + .10 * stretch), tilt));
      }

      keyframes.push(
        pose(contactTime + 47, dx, dy + targetBox.height * .08, targetScale * 1.11, targetScale * .84, 0, 'ease-out'),
        pose(duration, dx, dy, targetScale, targetScale)
      );
      return keyframes;
    }
    const path = flightPath();
    if (!path) { splash.remove(); return; }
    const sound = { context: null, complete: false };
    prepareStartupAudio().then(context => {
      if (sound.complete) context?.close().catch(() => {});
      else sound.context = context;
    });

    const jump = cat.animate(path, { duration, fill: 'forwards' });
    // Measure the untransformed sprite after a resize, then keep the same timeline.
    const onResize = () => {
      const effect = jump.effect;
      effect.setKeyframes([]);
      effect.setKeyframes(flightPath() || path);
    };
    window.addEventListener('resize', onResize);
    await waitForJumpContact(jump, contactTime);
    if (!splash.isConnected) {
      window.removeEventListener('resize', onResize);
      sound.complete = true;
      sound.context?.close().catch(() => {});
      return;
    }

    playLandingSound(sound.context);
    sound.complete = true;
    if (sound.context) setTimeout(() => sound.context.close().catch(() => {}), 360);
    try {
      await Promise.allSettled([jump.finished, revealFromLogo(splash, target)]);
    } finally {
      window.removeEventListener('resize', onResize);
      splash.remove();
    }
  }

  return { setStartupProgress, finishStartup };
};
