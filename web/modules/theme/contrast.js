'use strict';

window.byazenModules.createThemeContrast = function createThemeContrast(mw) {
  function colorToRgb(hex, fallback) {
    const value = String(hex || '').trim();
    const rgbMatch = /^rgba?\(\s*(\d+)\s*[, ]\s*(\d+)\s*[, ]\s*(\d+)/i.exec(value);
    if (rgbMatch) return [rgbMatch[1], rgbMatch[2], rgbMatch[3]].join(', ');
    const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(value);
    if (!match) return fallback || '169, 164, 255';
    return [1, 2, 3].map((index) => parseInt(match[index], 16)).join(', ');
  }

  function mixHex(hex, targetHex, weight) {
    const parse = (value) => colorToRgb(value).split(',').map(Number);
    const base = parse(hex);
    const target = parse(targetHex);
    const ratio = Math.min(1, Math.max(0, Number(weight) || 0));
    return 'rgb(' + base.map((channel, index) =>
      Math.round(channel * (1 - ratio) + target[index] * ratio)).join(', ') + ')';
  }

  function relativeLuminance(rgbString) {
    const channels = String(rgbString || '').split(',').map((value) => {
      const channel = Math.min(1, Math.max(0, Number(value) / 255));
      return channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  }

  function contrastRatio(first, second) {
    const a = relativeLuminance(first);
    const b = relativeLuminance(second);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }

  function readableInk(bgRgb, preferredRgb) {
    const light = preferredRgb && contrastRatio(preferredRgb, bgRgb) >= 4.5
      ? preferredRgb
      : '245, 245, 245';
    const dark = '11, 9, 17';
    if (contrastRatio(light, bgRgb) >= contrastRatio(dark, bgRgb)) return light;
    return dark;
  }

  return { colorToRgb, mixHex, relativeLuminance, contrastRatio, readableInk };
};
