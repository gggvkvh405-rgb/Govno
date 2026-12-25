'use strict';

window.byazenModules.createThemeAppearance = function createThemeAppearance(mw) {
  function coverThemeMode(value) {
    if (value === true) return 'dark';
    return value === 'light' || value === 'dark' ? value : 'off';
  }

  function applyAppearance() {
    const root = document.documentElement;
    const s = mw.state.settings;
    if(mw.state.view==='settings')mw.queueSettingsSpy(true);
    const opacity = Math.min(1, Math.max(0, Number.isFinite(Number(s.glassOpacity)) ? Number(s.glassOpacity) : 0.9));
    const blur = Math.min(48, Math.max(0, Number(s.sidebarBlur ?? 24) || 0));
    const tint = mw.colorToRgb(s.glassTint, '20, 18, 28');
    const colors = Object.assign({}, mw.DEFAULT_THEME_COLORS, s.themeColors || {});
    const mode = ['dark', 'light', 'custom'].includes(s.themeMode) ? s.themeMode : 'dark';
    if (coverThemeMode(s.coverTheme)!=='off') {
      const base=coverThemeMode(s.coverTheme)==='light'?'mono-light':'mono';
      Object.assign(colors, mw.DEFAULT_THEME_COLORS, mw.BUILTIN_THEME_PRESETS[base].colors, mw.state.coverThemeColors || {});
    }
    const manualKeys = coverThemeMode(s.coverTheme) === 'off' && Array.isArray(s.manualThemeKeys) ? s.manualThemeKeys : [];
    for (const [key, value] of Object.entries(colors)) {
      if (!Object.hasOwn(mw.DEFAULT_THEME_COLORS, key)) continue;
      const name = key.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase());
      root.style.setProperty('--palette-' + name, CSS.supports('color', value) ? value : mw.DEFAULT_THEME_COLORS[key]);
      root.toggleAttribute('data-palette-' + name, manualKeys.includes(key));
    }
    const mint = s.themePreset === 'mono' && !manualKeys.includes('accent') && colors.accent === '#ffffff' && coverThemeMode(s.coverTheme) === 'off';
    const accent = mint ? '#def5cb' : colors.accent || s.accent || '#a9a4ff';
    const accentRgb = mw.colorToRgb(accent, '169, 164, 255');
    const accent2 = colors.accent2 || mw.mixHex(accent, '#ffffff', 0.35);
    const accent3 = colors.accent3 || mw.mixHex(accent, '#000000', 0.28);
    const accent4 = colors.accent4 || mw.mixHex(accent3, '#ffffff', 0.16);
    const channels = accentRgb.split(',').map((value) => Number(value) / 255);
    const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];

    root.style.setProperty('--glass-opacity', String(opacity));
    root.style.setProperty('--glass-blur', blur + 'px');
    const sidebarBlur = blur;
    root.style.setProperty('--sidebar-blur', sidebarBlur + 'px');
    root.style.setProperty('--glass-tint', tint);
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--accent-rgb', accentRgb);
    root.style.setProperty('--accent-2', accent2);
    root.style.setProperty('--accent-2-rgb', mw.colorToRgb(accent2, accentRgb));
    root.style.setProperty('--accent-3', accent3);
    root.style.setProperty('--accent-3-rgb', mw.colorToRgb(accent3, accentRgb));
    root.style.setProperty('--accent-4', accent4);
    root.style.setProperty('--accent-4-rgb', mw.colorToRgb(accent4, accentRgb));
    root.style.setProperty('--palette-menu-ink', mw.relativeLuminance(mw.colorToRgb(colors.sidebarButtonActive, accentRgb)) > .179 ? '#000' : '#fff');
    const accentInk = mw.relativeLuminance(accentRgb) > .179 ? '#000000' : '#ffffff';
    root.style.setProperty('--accent-ink', accentInk);
    root.style.setProperty('--accent-soft', 'rgba(' + accentRgb + ', 0.14)');
    root.style.setProperty('--color-accent', accent);
    root.style.setProperty('--color-accent-ink', accentInk);

    const textColor = colors.text || s.textColor || (mode === 'light' ? '#17121f' : '#f8f4f7');
    const textRgb = mw.colorToRgb(textColor, '248, 244, 247');
    const bgRgb = mw.colorToRgb(colors.backgroundAlt || colors.background, tint);
    const safeTextRgb = mw.readableInk(bgRgb, textRgb);
    const safeTextColor = manualKeys.includes('text') ? colors.text : 'rgb(' + safeTextRgb + ')';
    const requestedMuted = colors.textMuted || 'rgba(' + textRgb + ', 0.64)';
    const mutedRgb = mw.colorToRgb(requestedMuted, safeTextRgb);
    const muted = manualKeys.includes('textMuted') || mw.contrastRatio(mutedRgb, bgRgb) >= 2.6 ? requestedMuted : 'rgba(' + safeTextRgb + ', 0.68)';
    const faint = 'rgba(' + safeTextRgb + ', 0.48)';
    const isDarkInk = safeTextRgb === '11, 9, 17';
    const shellTopRgb = mw.colorToRgb(colors.backgroundAlt || colors.background || tint, tint);
    const shellBaseRgb = mw.colorToRgb(colors.background || colors.backgroundAlt || tint, tint);
    const panelRgb = mw.colorToRgb(colors.surface || colors.surfaceAlt || tint, tint);
    const strongRgb = mw.colorToRgb(colors.surfaceAlt || colors.surface || tint, tint);
    const playerRgb = mw.colorToRgb(colors.player || colors.surfaceAlt || tint, tint);
    const materialRgb = strongRgb;
    const lightMaterial = mw.relativeLuminance(bgRgb) > .32;
    /* Плотность поверхностей масштабируется ползунком 0–100 %.
       Нижняя граница оставляет текст на читаемой подложке даже
       при максимальной прозрачности. */
    const hasWallpaper = Boolean(mw.state.wallpaperDataUrl);
    root.toggleAttribute('data-wallpaper',hasWallpaper);
    if (hasWallpaper) mw.wallpaperContrast(root,lightMaterial,opacity,accentRgb,shellBaseRgb);
    const shellAlpha = hasWallpaper ? Math.min(0.995, 0.46 + opacity * 0.53) : 1;
    const chromeAlpha = Math.min(0.98, 0.38 + opacity * 0.60);
    const panelAlpha = Math.min(0.985, 0.52 + opacity * 0.46);
    const strongAlpha = Math.min(0.99, 0.60 + opacity * 0.39);
    const playerAlpha = Math.min(0.99, 0.58 + opacity * 0.41);
    const fieldAlpha = Math.min(0.42, 0.14 + opacity * 0.24);
    const modalAlpha = Math.min(0.995, 0.86 + opacity * 0.13);
    root.style.setProperty('--material-tint', materialRgb);
    root.style.setProperty('--material-shell', 'rgba(' + shellBaseRgb + ', ' + shellAlpha.toFixed(3) + ')');
    root.style.setProperty('--material-shell-top', 'rgba(' + shellTopRgb + ', ' + Math.min(1, shellAlpha + 0.01).toFixed(3) + ')');
    root.style.setProperty('--material-chrome', 'rgba(' + shellTopRgb + ', ' + chromeAlpha.toFixed(3) + ')');
    root.style.setProperty('--material-panel', 'rgba(' + panelRgb + ', ' + panelAlpha.toFixed(3) + ')');
    root.style.setProperty('--material-panel-strong', 'rgba(' + strongRgb + ', ' + strongAlpha.toFixed(3) + ')');
    root.style.setProperty('--material-player', 'rgba(' + playerRgb + ', ' + playerAlpha.toFixed(3) + ')');
    root.style.setProperty('--material-field', 'rgba(' + panelRgb + ', ' + fieldAlpha.toFixed(3) + ')');
    root.style.setProperty('--material-modal', 'rgba(' + strongRgb + ', ' + modalAlpha.toFixed(3) + ')');
    root.style.setProperty('--material-hairline', 'rgba(' + safeTextRgb + ', ' + (lightMaterial ? 0.12 : 0.14) + ')');
    root.style.setProperty('--material-highlight', 'rgba(255, 255, 255, ' + (lightMaterial ? 0.62 : 0.09) + ')');
    root.style.setProperty('--material-shadow', '0 16px 44px rgba(0, 0, 0, ' + (lightMaterial ? 0.14 : 0.30) + ')');
    root.style.setProperty('--control-hover', 'rgba(' + safeTextRgb + ', 0.08)');
    root.style.setProperty('--control-pressed', 'rgba(' + safeTextRgb + ', 0.14)');
    root.style.setProperty('--control-border', 'rgba(' + safeTextRgb + ', 0.19)');
    root.style.setProperty('--color-text', safeTextColor);
    root.style.setProperty('--color-text-muted', muted);
    root.style.setProperty('--color-bg', colors.background || '#0b0911');
    root.style.setProperty('--color-bg-alt', colors.backgroundAlt || '#17111f');
    root.style.setProperty('--color-surface', colors.surface || 'rgba(22, 20, 30, 0.58)');
    root.style.setProperty('--color-surface-alt', colors.surfaceAlt || 'rgba(27, 24, 36, 0.84)');
    root.style.setProperty('--color-border', colors.border || (isDarkInk ? 'rgba(0, 0, 0, 0.14)' : 'rgba(255, 255, 255, 0.12)'));
    root.style.setProperty('--color-sidebar', colors.sidebar || 'rgba(255, 255, 255, 0.03)');
    root.style.setProperty('--color-sidebar-button', colors.sidebarButton || 'transparent');
    root.style.setProperty('--color-sidebar-button-hover', colors.sidebarButtonHover || (isDarkInk ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.09)'));
    root.style.setProperty('--color-sidebar-button-active', colors.sidebarButtonActive || accent);
    root.style.setProperty('--color-player', colors.player || '#14121c');
    const playerInk = manualKeys.includes('playerText') ? colors.playerText : 'rgb(' + mw.readableInk(playerRgb, textRgb) + ')';
    root.style.setProperty('--color-player-text', playerInk);
    root.style.setProperty('--panel-filter', blur && !s.lowSpecMode ? 'blur('+blur+'px)' : 'none');
    root.toggleAttribute('data-artwork-theme', coverThemeMode(s.coverTheme)!=='off' && !!mw.state.coverThemeColors);
    root.style.setProperty('--color-lyrics-bg', colors.lyricsBg || 'rgba(255, 255, 255, 0.04)');
    root.style.setProperty('--color-lyrics-text', faint);
    root.style.setProperty('--color-lyrics-active', colors.lyricsActive || accent);
    root.style.setProperty('--ink', safeTextColor);
    root.style.setProperty('--text-rgb', safeTextRgb);
    root.style.setProperty('--muted', muted);
    root.style.setProperty('--muted-2', faint);
    root.style.setProperty('--contrast-ink', safeTextColor);
    root.style.setProperty('--contrast-muted', muted);
    root.style.setProperty('--contrast-faint', faint);
    root.style.setProperty('--contrast-hover', isDarkInk ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.10)');
    root.style.setProperty('--contrast-border', isDarkInk ? 'rgba(0, 0, 0, 0.14)' : 'rgba(255, 255, 255, 0.14)');
    root.style.setProperty('--contrast-track', isDarkInk ? 'rgba(0, 0, 0, 0.18)' : 'rgba(255, 255, 255, 0.16)');
    const fontStack = s.textFontFamily
      ? String(s.textFontFamily)
      : s.uiTheme==='md3e' ? 'Roboto, Bahnschrift, "Segoe UI", sans-serif'
      : '"SF Pro", "SF Pro Text", "Segoe UI Variable Text", "Segoe UI Variable", "Segoe UI", Arial, sans-serif';
    const userFont = s.fontFilePath && s.fontFileFamily ? '"' + s.fontFileFamily + '", ' : '';
    root.style.setProperty('--font', userFont + fontStack);
    root.style.setProperty('--text-font', userFont + fontStack);
    root.style.setProperty('--text-scale', String((Number(s.textFontSize) || 100) / 100));
    root.style.setProperty('--text-weight', String(Number(s.textWeight) || 600));
    root.style.removeProperty('--text-gradient');
    document.body.classList.remove('text-gradient');

    root.setAttribute('data-theme', mode);
    root.setAttribute('data-surface-tone', lightMaterial ? 'light' : 'dark');
    root.setAttribute('data-ui-theme', s.uiTheme === 'liquid-glass' ? 'liquid-glass' : 'md3e');
    document.body.classList.toggle('no-animations', s.animations === false || Boolean(s.lowSpecMode));
    document.body.classList.toggle('low-spec', Boolean(s.lowSpecMode));
    mw.state.hooks.winter?.apply();
    if(mw.state.booted)document.body.classList.remove("boot-pending");
    document.body.classList.toggle('no-glass-blur', blur === 0 || Boolean(s.lowSpecMode));
    document.body.classList.toggle('density-compact', s.listDensity === 'compact');
    document.body.classList.toggle('no-covers', s.showCovers === false);
    const coverShape = mw.COVER_SHAPES.includes(s.coverShape) ? s.coverShape : 'rounded';
    for (const shape of mw.COVER_SHAPES) document.body.classList.toggle('cover-' + shape, coverShape === shape);
    mw.state.hooks.sizeArtwork?.();
    document.body.dataset.coverMotion = ['playing', 'hover', 'off'].includes(s.coverMotion) ? s.coverMotion : 'playing';

    const wpVideo = document.querySelector('#wallpaper .wallpaper-video');
    if (wpVideo) {
      if (s.lowSpecMode || document.hidden) wpVideo.pause();
      else wpVideo.play().catch(() => {});
    }
    mw.api.setInterfaceScale?.(Number(s.uiScale) || 100);

    const layout = s.playerLayout || {};
    window.byazenModules.playerLayout.apply(layout);
    [['cover', '.player-cover', 'hide-player-cover'], ['title', '#player-title', 'hide-player-title'],
     ['artist', '#player-artist', 'hide-player-artist'], ['progress', '.progress-row', 'hide-player-progress'],
     ['controls', '.player-controls', 'hide-player-controls'], ['volume', '.volume-wrap', 'hide-player-volume'],
     ['like', '.action-like', 'hide-player-like'], ['dislike', '.action-dislike', 'hide-player-dislike'],
     ['shuffle', '#shuffle-button', 'hide-player-shuffle'], ['repeat', '#repeat-button', 'hide-player-repeat'],
      ['eq', '#player-eq', 'hide-player-eq']]
      .forEach(([key, selector, className]) => {
        const visible = layout[key] !== false;
        document.body.classList.toggle(className, !visible);
        mw.$$(selector).forEach((node) => { node.style.display = visible ? '' : 'none'; });
      });

    for (const key of ['like','dislike','shuffle','repeat']) {
      mw.$('#fs-'+key).hidden = layout[key] === false;
    }

    const fit = ['cover', 'contain', 'stretch', 'tile', 'custom'].includes(s.wallpaperFit) ? s.wallpaperFit : 'cover';
    const wallpaperSize = fit === 'stretch' ? '100% 100%'
      : fit === 'contain' ? 'contain'
      : fit === 'tile' ? 'auto'
      : fit === 'custom'
        ? Math.min(400, Math.max(20, Number(s.wallpaperScaleX == null ? s.wallpaperScale : s.wallpaperScaleX) || 100)) + '% ' +
          Math.min(400, Math.max(20, Number(s.wallpaperScaleY == null ? s.wallpaperScale : s.wallpaperScaleY) || 100)) + '%'
        : 'cover';
    const position = s.wallpaperPosition === 'custom'
      ? Math.min(100, Math.max(0, Number(s.wallpaperPositionX) || 0)) + '% ' +
        Math.min(100, Math.max(0, Number(s.wallpaperPositionY) || 0)) + '%'
      : (s.wallpaperPosition || 'center');
    root.style.setProperty('--wallpaper-size', wallpaperSize);
    root.style.setProperty('--wallpaper-position', position);
    root.style.setProperty('--wallpaper-repeat', s.wallpaperRepeat ? 'repeat' : 'no-repeat');
    const radius=Math.min(48,Math.max(0,Number(s.wallpaperBlur)||0));
    root.style.setProperty('--wallpaper-blur',radius+'px');
    const gaussian=document.getElementById('wall-blur');
    if(gaussian.getAttribute('stdDeviation')!==String(radius))gaussian.setAttribute('stdDeviation',String(radius));
    root.toggleAttribute('data-soft-wall',radius>0);
    root.style.setProperty('--wallpaper-opacity', String(Math.min(1, Math.max(0, Number(s.wallpaperOpacity ?? 100) / 100))));
    root.style.setProperty('--wallpaper-saturate', String(mw.wallpaperSaturation(s.wallpaperSaturate) / 100));

    const shade = mw.$('#wallpaper-shade');
    if (shade) shade.style.opacity = '0';
    const dimRaw = s.wallpaperDim == null ? 38 : Number(s.wallpaperDim);
    const dim = Number.isFinite(dimRaw) ? Math.min(100, Math.max(0, dimRaw)) : 38;
    root.style.setProperty('--wallpaper-dim', String(dim / 100 * opacity * .25));

    mw.paintRanges(document);
    // Защита от рекурсии: хук палитры обложки сам вызывает applyAppearance.
    if (mw.state.hooks.appearance && !mw.state.appearanceHookBusy) {
      mw.state.appearanceHookBusy = true;
      try { mw.state.hooks.appearance(s); } finally { mw.state.appearanceHookBusy = false; }
    }
  }

  return { coverThemeMode, applyAppearance };
};
