'use strict';

window.byazenModules.createUiComponents = function createUiComponents(mw) {
  function settingLabel(key, value) {
    return mw.state.hooks.settingLabel ? mw.state.hooks.settingLabel(key, value) : String(value);
  }

  function head(eyebrow, title, subtitle, actions) {
    return '<div class="section-head"><div><div class="eyebrow">' + mw.escapeHtml(eyebrow) + '</div>' +
      '<h1 class="page-title">' + mw.escapeHtml(title) + '</h1>' +
      (subtitle ? '<p class="page-subtitle">' + mw.escapeHtml(subtitle) + '</p>' : '') +
      '</div>' + (actions ? '<div class="action-row" style="margin-top:0">' + actions + '</div>' : '') + '</div>';
  }

  function runDecodeEffectOnView(rootEl) {
    const rootNode = rootEl || mw.view;
    if (!rootNode) return;
    const textNodes = [];
    const walker = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT, null);
    let current;
    while ((current = walker.nextNode())) {
      const value = current.nodeValue || '';
      if (value.trim() && current.parentElement && !current.parentElement.closest('script,style,textarea,input,[contenteditable]')) {
        textNodes.push(current);
      }
    }
    if (!textNodes.length) return;
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzАБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя0123456789';
    const duration = 500;
    const start = performance.now();
    const originals = textNodes.map((node) => node.nodeValue);
    let raf = 0;
    if (typeof mw.decodeEffectRafExtra === 'number') cancelAnimationFrame(mw.decodeEffectRafExtra);
    function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      for (let i = 0; i < textNodes.length; i += 1) {
        const original = originals[i];
        let out = '';
        for (let j = 0; j < original.length; j += 1) {
          const ch = original[j];
          if (ch === '\n' || ch === ' ' || ch === '\t') { out += ch; continue; }
          const reveal = t * 1.7 + j / Math.max(1, original.length) * 0.45;
          out += (reveal >= 1 || t >= 1) ? ch : alphabet[Math.floor(Math.random() * alphabet.length)];
        }
        textNodes[i].nodeValue = out;
      }
      if (t < 1) raf = requestAnimationFrame(tick);
    }
    mw.decodeEffectRafExtra = raf;
    raf = requestAnimationFrame(tick);
  }

  function panel(title, body, wide, category) {
    return '<section class="panel' + (wide ? ' panel-wide' : '') + '" data-category="' + mw.escapeAttr(category || 'system') + '">' +
      '<h2 class="panel-title">' + mw.escapeHtml(title) + '</h2>' + body + '</section>';
  }

  function rows(tracks, listName, showColumns = false) {
    if (!tracks || !tracks.length) return mw.emptyState({ icon: mw.icon('note'), title: 'Пока пусто', text: 'Здесь появятся треки.' });
    return '<div class="track-list' + (showColumns ? ' detailed-tracks' : '') + '">' +
      (showColumns ? mw.trackTableHeading() : '') + tracks.slice(0, mw.state.catalogVisible || 300).map((track, index) => mw.trackRow(track, index, listName)).join('') + '</div>' +
      (tracks.length > (mw.state.catalogVisible || 300) ? '<button class="small-button" data-more-catalog>Показать ещё</button>' : '');
  }

  return { settingLabel, head, panel, rows };
};
