'use strict';

window.byazenModules.createThemePalette = function createThemePalette(mw) {
  function clampNumber(value, fallback, min, max) {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.min(max, Math.max(min, number));
  }

  function colorToRgb(value) {
    const text = String(value == null ? '' : value).trim();
    const short = /^#([0-9a-f]{3})$/i.exec(text);
    if (short) return short[1].split('').map((char) => parseInt(char + char, 16));
    const long = /^#([0-9a-f]{6})$/i.exec(text);
    if (long) return [0, 2, 4].map((index) => parseInt(long[1].slice(index, index + 2), 16));
    const functional = /^rgba?\(\s*([\d.]+)\s*[, ]\s*([\d.]+)\s*[, ]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+)\s*%?)?\s*\)$/i.exec(text);
    if (functional) return [0, 1, 2].map((index) => clampNumber(functional[index + 1], 0, 0, 255));
    return [255, 255, 255];
  }

  function hexToRgba(hex, alpha) {
    const [red, green, blue] = colorToRgb(hex);
    let opacity = clampNumber(alpha, 255, 0, 255);
    if (opacity > 1) opacity /= 255;
    return 'rgba(' + red + ', ' + green + ', ' + blue + ', ' + Math.round(opacity * 1000) / 1000 + ')';
  }

  function rgbaToHexAlpha(value) {
    const text = String(value == null ? '' : value).trim();
    const functional = /^rgba?\(\s*[\d.]+\s*[, ]\s*[\d.]+\s*[, ]\s*[\d.]+(?:\s*[,/]\s*([\d.]+)\s*(%)?)?\s*\)$/i.exec(text);
    let alpha = text.toLowerCase() === 'transparent' ? 0 : 100;
    if (functional && functional[1] != null) {
      const raw = clampNumber(functional[1], 100, 0, functional[2] ? 100 : 1);
      alpha = functional[2] ? raw : Math.round(raw * 100);
    }
    const hex = '#' + colorToRgb(text).map((channel) => channel.toString(16).padStart(2, '0')).join('');
    return { hex, alpha: Math.round(clampNumber(alpha, 100, 0, 100)) };
  }

  function rgbChannels(value) {
    const text = String(value == null ? '' : value).trim();
    const plain = /^([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)$/.exec(text);
    if (plain) return [0, 1, 2].map((index) => clampNumber(plain[index + 1], 0, 0, 255));
    return colorToRgb(text);
  }

  function relativeLuminance(channels) {
    const linear = channels.map((channel) => {
      const value = clampNumber(channel, 0, 0, 255) / 255;
      return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  }

  function rgbToHsl(rgb) {
    const channels = rgb.map((value) => clampNumber(value, 0, 0, 255) / 255);
    const max = Math.max(channels[0], channels[1], channels[2]);
    const min = Math.min(channels[0], channels[1], channels[2]);
    const lightness = (max + min) / 2;
    let hue = 0;
    let saturation = 0;
    if (max !== min) {
      const delta = max - min;
      saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
      if (max === channels[0]) hue = (channels[1] - channels[2]) / delta + (channels[1] < channels[2] ? 6 : 0);
      else if (max === channels[1]) hue = (channels[2] - channels[0]) / delta + 2;
      else hue = (channels[0] - channels[1]) / delta + 4;
      hue /= 6;
    }
    return { hue, saturation, lightness };
  }

  function hslToRgb(hue, saturation, lightness) {
    const wrap = (value) => ((value % 1) + 1) % 1;
    const h = wrap(hue);
    const s = clampNumber(saturation, 0, 0, 1);
    const l = clampNumber(lightness, 0, 0, 1);
    if (s <= 0) {
      const grey = Math.round(l * 255);
      return [grey, grey, grey];
    }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const channel = (t) => {
      const x = wrap(t);
      if (x < 1 / 6) return p + (q - p) * 6 * x;
      if (x < 1 / 2) return q;
      if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
      return p;
    };
    return [channel(h + 1 / 3), channel(h), channel(h - 1 / 3)].map((value) => Math.round(value * 255));
  }

  function tuneColor(rgb, lightness, maxSaturation) {
    const { hue, saturation } = rgbToHsl(rgb);
    return hslToRgb(hue, Math.min(saturation, maxSaturation == null ? 0.7 : maxSaturation), lightness);
  }

  function mixRgb(first, second, amount) {
    const t = clampNumber(amount, 0.5, 0, 1);
    return first.map((value, index) => Math.round(value * (1 - t) + second[index] * t));
  }

  function colorContrast(first, second) {
    const a = relativeLuminance(first);
    const b = relativeLuminance(second);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }

  function readableTextFor(background) {
    const light = [247, 247, 248];
    const dark = [11, 11, 17];
    return colorContrast(background, light) >= colorContrast(background, dark) ? light : dark;
  }

  function mutedTextFor(textRgb, background) {
    let result = mixRgb(textRgb, background, 0.18);
    let amount = 0.18;
    while (colorContrast(result, background) > 3.2 && amount < 0.58) {
      amount += 0.06;
      result = mixRgb(textRgb, background, amount);
    }
    return result;
  }

  function vividAccent(rgb, background, light, offset) {
    const shift = Number(offset) || 0;
    const { hue, saturation, lightness } = rgbToHsl(rgb);
    // Серый остаётся серым: насыщенность не выдумываем, если её нет на обложке.
    const sat = saturation < 0.1 ? saturation : Math.min(0.92, Math.max(0.42, saturation));
    // Держимся исходной светлоты: сначала пробуем оттенки рядом с ней.
    const offsets = [0, 0.06, -0.06, 0.12, -0.12, 0.18, -0.18, 0.24, -0.24]
      .map((value) => clampNumber(lightness + value + shift, 0.92, 0.16, 0.9))
      .sort((a, b) => Math.abs(a - (lightness + shift)) - Math.abs(b - (lightness + shift)));
    for (const candidateLightness of offsets) {
      const candidate = hslToRgb(hue, sat, candidateLightness);
      if (colorContrast(candidate, background) >= 3) return candidate;
    }
    const fallback = colorContrast(hslToRgb(hue, sat, 0.2), background) > colorContrast(hslToRgb(hue, sat, 0.88), background) ? 0.2 : 0.88;
    return hslToRgb(hue, sat, fallback);
  }

  function accentDistance(a, b) {
    const dr = a[0] - b[0];
    const dg = a[1] - b[1];
    const db = a[2] - b[2];
    return Math.sqrt(0.3 * dr * dr + 0.59 * dg * dg + 0.11 * db * db) / 255;
  }

  function distinctAccent(rgb, background, light, offset, taken) {
    const first = vividAccent(rgb, background, light, offset);
    if (!taken.length || taken.every((color) => accentDistance(color, first) >= 0.14)) return first;
    const { hue, saturation, lightness } = rgbToHsl(rgb);
    const sat = saturation < 0.1 ? saturation : Math.min(0.92, Math.max(0.42, saturation));
    const ladder = [];
    for (let value = 0.18; value <= 0.9; value += 0.04) ladder.push(value);
    ladder.sort((a, b) => Math.abs(a - lightness) - Math.abs(b - lightness));
    let best = null;
    let bestScore = Infinity;
    for (const value of ladder) {
      const candidate = hslToRgb(hue, sat, value);
      if (colorContrast(candidate, background) < 3) continue;
      const minDistance = Math.min(...taken.map((color) => accentDistance(color, candidate)));
      if (minDistance >= 0.14) return candidate;
      const score = 0.14 - minDistance + Math.abs(value - lightness) * 0.2;
      if (score < bestScore) { bestScore = score; best = candidate; }
    }
    return best || first;
  }

  function coverModeValue(value) {
    if (value === true) return 'dark';
    return value === 'light' || value === 'dark' ? value : 'off';
  }

  return { clampNumber, colorToRgb, hexToRgba, rgbaToHexAlpha, rgbToHsl, hslToRgb, tuneColor, mixRgb, readableTextFor, mutedTextFor, vividAccent, distinctAccent, coverModeValue };
};
