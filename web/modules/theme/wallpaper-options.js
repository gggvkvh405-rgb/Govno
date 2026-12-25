'use strict';

window.byazenModules.createThemeWallpaperOptions = function createThemeWallpaperOptions(mw) {
  function wallpaperSaturation(value) {
    const { min, max, neutral } = mw.WALLPAPER_SATURATION;
    const number = Number(value ?? neutral);
    return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : neutral;
  }

  return { wallpaperSaturation };
};
