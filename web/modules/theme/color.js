'use strict';

window.byazenModules.createThemeColor = function createThemeColor(mw) {
  function hexToRgba(hex, alpha) {
    const clean = String(hex || '').trim().replace(/^#/, '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.slice(0, 6);
    if (!/^[0-9a-fA-F]{6}$/.test(full)) return String(hex || '#ffffff');
    const a = Math.max(0, Math.min(1, Number.isFinite(alpha) ? alpha : 1));
    if (a >= 1) return '#' + full.toLowerCase();
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + Number(a.toFixed(2)) + ')';
  }

  return { hexToRgba };
};
