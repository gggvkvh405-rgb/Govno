'use strict';

window.byazenModules.createThemeCover = function createThemeCover(mw) {
  async function extractPalette(dataUrl, sample) {
    const image = new Image();
    image.src = dataUrl;
    await image.decode();
    const side = 96;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = side;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0, side, side);
    const pixels = context.getImageData(0, 0, side, side).data;
    sample?.(pixels);
    const buckets = new Map();
    for (let index = 0; index < pixels.length; index += 4) {
      if (pixels[index + 3] < 160) continue;
      const red = pixels[index];
      const green = pixels[index + 1];
      const blue = pixels[index + 2];
      const key = (red >> 3) + ',' + (green >> 3) + ',' + (blue >> 3);
      const slot = buckets.get(key) || { count: 0, red: 0, green: 0, blue: 0 };
      slot.count++; slot.red += red; slot.green += green; slot.blue += blue;
      buckets.set(key, slot);
    }
    const ranked = Array.from(buckets.values())
      .map((slot) => ({
        rgb: [Math.round(slot.red / slot.count), Math.round(slot.green / slot.count), Math.round(slot.blue / slot.count)],
        count: slot.count,
      }))
      .sort((a, b) => b.count - a.count);
    const clusters = [];
    ranked.forEach((entry) => {
      const near = clusters.find((cluster) =>
        Math.abs(cluster.rgb[0] - entry.rgb[0]) + Math.abs(cluster.rgb[1] - entry.rgb[1]) + Math.abs(cluster.rgb[2] - entry.rgb[2]) < 60);
      if (near) {
        const total = near.count + entry.count;
        near.rgb = near.rgb.map((value, index) => Math.round((value * near.count + entry.rgb[index] * entry.count) / total));
        near.count = total;
      } else if (clusters.length < 20) {
        clusters.push({ rgb: entry.rgb.slice(), count: entry.count });
      }
    });
    clusters.sort((a, b) => b.count - a.count);
    const total = clusters.reduce((sum, cluster) => sum + cluster.count, 0) || 1;
    return clusters.map((cluster) => ({ rgb: cluster.rgb, share: cluster.count / total }));
  }

  function pickCoverColors(clusters) {
    const fallback = [[235, 235, 240], [120, 90, 180], [60, 120, 140]];
    if (!clusters || !clusters.length) return fallback;

    const distance = (a, b) => {
      const dr = a[0] - b[0];
      const dg = a[1] - b[1];
      const db = a[2] - b[2];
      return Math.sqrt(0.3 * dr * dr + 0.59 * dg * dg + 0.11 * db * db) / 255;
    };
    const hueDistance = (a, b) => {
      const d = Math.abs(a - b) % 1;
      return Math.min(d, 1 - d);
    };
    const harmony = (a, b) => {
      const d = hueDistance(a.h, b.h);
      if (d <= 0.10) return 1;
      if (d <= 0.18) return 0.8;
      if (d >= 0.28 && d <= 0.38) return 0.72;
      if (d >= 0.44 && d <= 0.56) return 0.62;
      return 0.25;
    };

    const pool = clusters
      .map((cluster) => {
        const hsl = mw.rgbToHsl(cluster.rgb);
        return { rgb: cluster.rgb.slice(), share: cluster.share, h: hsl.hue, s: hsl.saturation, l: hsl.lightness };
      })
      // Совсем чёрные и совсем белые пятна — это фон и блики, а не цвет темы.
      .filter((cluster) => cluster.share >= 0.006 && !(cluster.l < 0.07 && cluster.s < 0.25) && !(cluster.l > 0.97 && cluster.s < 0.15))
      .sort((a, b) => b.share - a.share);
    if (!pool.length) return fallback;

    // Цветные пятна в приоритете: у них есть собственный оттенок.
    const colourful = pool.filter((cluster) => cluster.s >= 0.1 && cluster.l > 0.08 && cluster.l < 0.94);
    // Если цветных мало — добираем реальными, пусть и приглушёнными цветами обложки.
    const source = colourful.length >= 3 ? colourful : pool;
    const base = source.slice().sort((a, b) => (b.s * 2.4 + b.share * 0.8) - (a.s * 2.4 + a.share * 0.8))[0];
    const chosen = [base];

    while (chosen.length < 5) {
      let best = null;
      let bestScore = -Infinity;
      for (const candidate of source) {
        if (chosen.some((color) => color.rgb.join() === candidate.rgb.join())) continue;
        const minDistance = Math.min(...chosen.map((color) => distance(color.rgb, candidate.rgb)));
        if (minDistance < 0.07) continue;
        const affinity=chosen.reduce((n,c)=>n+harmony(c,candidate),0)/chosen.length;
        const score = affinity*.75 + harmony(base,candidate)*.65 + Math.sqrt(candidate.share)*1.5 + candidate.s * 0.35 + Math.min(0.5, minDistance) * 0.8;
        if (score > bestScore) { bestScore = score; best = candidate; }
      }
      if (!best) break;
      chosen.push(best);
    }

    // На обложке меньше трёх цветных пятен: берём оттенки уже найденных
    // цветов — тот же тон, другая светлота, без новых красок.
    while (chosen.length < 5) {
      const previous = chosen[chosen.length - 1];
      const step = [0,.16,-.28,.19,-.09][chosen.length];
      const lightness = Math.max(0.14, Math.min(0.86, previous.l + step));
      chosen.push({ rgb: mw.hslToRgb(previous.h, previous.s, lightness), h: previous.h, s: previous.s, l: lightness });
    }

    return chosen.map((color) => color.rgb);
  }

  function setCoverColors(colors, mode) {
    const root = document.documentElement;
    const light = mode === 'light';
    const palette = (Array.isArray(colors) ? colors : [colors]).map((color) => (Array.isArray(color) ? color : mw.colorToRgb(color)));
    const main = palette[0];
    const second = palette[1] || main;
    const third = palette[2] || second;
    const blend=(a,b)=>a.map((v,i)=>Math.round(v*.65+b[i]*.35));
    const fourth=blend(main,palette[3]||second);
    const fifth=blend(second,palette[4]||third);

    const background = light ? mw.tuneColor(main, 0.91, 0.66) : mw.tuneColor(main, 0.095, 0.72);
    const backgroundAlt = light ? mw.tuneColor(second, 0.84, 0.68) : mw.tuneColor(second, 0.16, 0.70);
    const surface = light ? mw.tuneColor(fourth, 0.96, 0.52) : mw.tuneColor(fourth, 0.19, 0.60);
    const surfaceAlt = light ? mw.tuneColor(second, 0.96, 0.34) : mw.tuneColor(second, 0.18, 0.5);
    const player = light ? mw.tuneColor(fifth, 0.91, 0.62) : mw.tuneColor(fifth, 0.16, 0.66);

    const accent = mw.vividAccent(main, backgroundAlt, light, 0);
    const accent2 = mw.distinctAccent(second, background, light, light ? -0.1 : 0.14, [accent]);
    const accent3 = mw.distinctAccent(third, background, light, light ? 0.12 : -0.16, [accent, accent2]);
    const accentInk = mw.readableTextFor(accent);
    const textRgb = mw.readableTextFor(background);
    const text = 'rgb(' + textRgb.join(', ') + ')';
    const textMutedRgb = mw.mutedTextFor(textRgb, background);
    const borderRgb = mw.mixRgb(textRgb, background, light ? 0.7 : 0.62);

    const accentRgb = accent.join(', ');
    const accent2Rgb = accent2.join(', ');
    const accent3Rgb = accent3.join(', ');
    mw.state.coverThemeColors = {
      text,
      textMuted: 'rgb(' + textMutedRgb.join(', ') + ')',
      background: 'rgb(' + background.join(', ') + ')',
      backgroundAlt: 'rgb(' + backgroundAlt.join(', ') + ')',
      surface: 'rgba(' + surface.join(', ') + ', ' + (light ? '0.9' : '0.62') + ')',
      surfaceAlt: 'rgba(' + surfaceAlt.join(', ') + ', ' + (light ? '0.97' : '0.88') + ')',
      border: 'rgba(' + borderRgb.join(', ') + ', 0.45)',
      sidebar: 'rgba(' + accent2Rgb + ', ' + (light ? '0.08' : '0.06') + ')',
      sidebarButton: 'transparent',
      sidebarButtonHover: 'rgba(' + accent2Rgb + ', ' + (light ? '0.16' : '0.14') + ')',
      sidebarButtonActive: 'rgb(' + accentRgb + ')',
      accent: 'rgb(' + accentRgb + ')',
      accent2: 'rgb(' + accent2Rgb + ')',
      accent3: 'rgb(' + accent3Rgb + ')',
      player: 'rgba(' + player.join(', ') + ', ' + (light ? '0.97' : '0.9') + ')',
      playerText: text,
      lyricsBg: 'rgba(' + third.join(', ') + ', ' + (light ? '0.12' : '0.10') + ')',
      lyricsText: 'rgba(' + textRgb.join(', ') + ', 0.42)',
      lyricsActive: 'rgb(' + accentRgb + ')',
    };
    root.style.setProperty('--cover-rgb', accentRgb);
    root.style.setProperty('--cover-2-rgb', accent2Rgb);
    root.style.setProperty('--cover-3-rgb', accent3Rgb);
    root.style.setProperty('--cover-4-rgb', fourth.join(', '));
    root.style.setProperty('--cover-ink', 'rgb(' + accentInk.join(', ') + ')');
    mw.paletteAppearanceGuard = true;
    try { mw.app.applyAppearance(); } finally { mw.paletteAppearanceGuard = false; }
    if (mw.state.fullscreenOpen) mw.renderFullscreen();
  }

  async function applyCoverPalette(track) {
    const root = document.documentElement;
    const mode = mw.coverModeValue(mw.state.settings.coverTheme);
    const cover = track?.cover || '';
    const derived = track && track.derivedColors;
    const hasDerived = Boolean(derived && (derived.accent || derived.average || derived.waveText || derived.miniPlayer));
    if (mode === 'off' || (!cover && !hasDerived)) {
      if (!mw.lastPaletteCover && !mw.state.coverThemeColors) return;
      mw.paletteToken++;
      mw.lastPaletteCover = '';
      mw.state.coverThemeColors = null;
      root.style.removeProperty('--cover-ink');
      root.style.removeProperty('--cover-rgb');
      root.style.removeProperty('--cover-2-rgb');
      root.style.removeProperty('--cover-3-rgb');
      root.style.removeProperty('--cover-4-rgb');
      mw.app.applyAppearance();
      return;
    }
    const signature = mode+':'+(cover || ('derived:' + track.id));
    if (signature === mw.lastPaletteCover) return;
    mw.lastPaletteCover = signature;
    const token = ++mw.paletteToken;
    if (hasDerived) {
      const accent = mw.colorToRgb(derived.accent || derived.average);
      const average = mw.colorToRgb(derived.average || derived.accent);
      const third = mw.colorToRgb(derived.waveText || derived.miniPlayer || derived.accent);
      setCoverColors([accent, average, third], mode);
    }
    if (!cover) return;
    try {
      const {theme:colors} = await mw.colorsForCover(cover);
      if (token !== mw.paletteToken) return;
      setCoverColors(colors, mode);
    } catch (_) {
      if (token !== mw.paletteToken) return;
      mw.lastPaletteCover = '';
      if (hasDerived) return;
      mw.state.coverThemeColors = null;
      for (const key of ['rgb','2-rgb','3-rgb','4-rgb','ink']) root.style.removeProperty('--cover-'+key);
      mw.app.applyAppearance();
    }
  }

  return { extractPalette, pickCoverColors, setCoverColors, applyCoverPalette };
};
