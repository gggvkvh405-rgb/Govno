'use strict';

window.byazenModules.createUiIcons = function createUiIcons(mw) {
  function toast(message, isError) {
    // Всплывающие сообщения отключены полностью.
    return;
  }

  function volumeIcon(level) {
    const value = Math.min(100, Math.max(0, Math.round(Number(level) || 0)));
    const waves = value <= 0 ? 0 : value < 35 ? 1 : value < 70 ? 2 : 3;
    const wavePaths = ['M15 9.4a3.6 3.6 0 0 1 0 5.2', 'M17.6 6.8a7.4 7.4 0 0 1 0 10.4', 'M19.6 4.6a11 11 0 0 1 0 14.8'];
    const body = value <= 0
      ? '<path d="M4 10v4h3l4 3.2V6.8L7 10H4Z"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/>'
      : '<path d="M4 10v4h3l4 3.2V6.8L7 10H4Z"/>' +
        wavePaths.map((d, index) =>
          '<path class="volume-wave' + (index < waves ? ' is-on' : '') + '" style="--wave-i:' + index + '" d="' + d + '"/>').join('');
    return '<svg class="volume-icon" data-icon="' + (value <= 0 ? 'mute' : 'wave' + waves) + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  function icon(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (mw.ICON_PATHS[name] || mw.ICON_PATHS.note) + '</svg>';
  }

  function hydrateIcons(root) {
    mw.$$('svg[data-icon]', root || document).forEach((node) => {
      const name = node.getAttribute('data-icon');
      if (!mw.ICON_PATHS[name]) return;
      node.setAttribute('viewBox', '0 0 24 24');
      node.setAttribute('fill', 'none');
      node.setAttribute('stroke', 'currentColor');
      node.setAttribute('stroke-width', node.getAttribute('data-stroke') || '2');
      node.setAttribute('stroke-linecap', 'round');
      node.setAttribute('stroke-linejoin', 'round');
      node.innerHTML = mw.ICON_PATHS[name];
    });
  }

  function initials(name) {
    const parts = String(name || 'В').trim().split(/\s+/).filter(Boolean);
    return (parts[0] || 'В').slice(0, 1).toUpperCase();
  }

  return { toast, volumeIcon, icon, hydrateIcons };
};
