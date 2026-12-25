'use strict';

window.byazenModules.createUiNavigation = function createUiNavigation(mw) {
  function setActiveNav(viewName) {
    if (mw.state.view !== 'search') clearTimeout(mw.state.searchTimer);
    mw.state.hooks.desktopRoute();
    mw.$$('.nav-item').forEach((item) => item.classList.toggle('is-active', item.dataset.view === viewName));
  }

  function runDecodeEffect() {
    const root = mw.view;
    if (!root) return;
    const nodes = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const text = node.nodeValue || '';
      if (text.trim() && node.parentElement && !node.parentElement.closest('script,style,textarea,input,[contenteditable]')) {
        nodes.push(node);
      }
    }
    if (!nodes.length) return;
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzАБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя0123456789';
    const duration = 500;
    const start = performance.now();
    const originals = nodes.map((node) => node.nodeValue);
    let rafId = 0;
    if (typeof mw.decodeEffectRaf === 'number') cancelAnimationFrame(mw.decodeEffectRaf);
    function frame(now) {
      const t = Math.min(1, (now - start) / duration);
      for (let i = 0; i < nodes.length; i += 1) {
        const original = originals[i];
        let out = '';
        for (let j = 0; j < original.length; j += 1) {
          const ch = original[j];
          if (ch === '\n' || ch === ' ' || ch === '\t') {
            out += ch;
            continue;
          }
          const reveal = t * 1.7 + j / Math.max(1, original.length) * 0.45;
          if (reveal >= 1 || t >= 1) {
            out += ch;
          } else {
            out += alphabet[Math.floor(Math.random() * alphabet.length)];
          }
        }
        nodes[i].nodeValue = out;
      }
      if (t < 1) rafId = requestAnimationFrame(frame);
    }
    mw.decodeEffectRaf = rafId;
    rafId = requestAnimationFrame(frame);
  }

  function switchView(viewName) {
    if(viewName==='queue')return mw.state.hooks.toggleQueue?.();
    // Повторное нажатие на активный пункт не перерисовывает страницу.
    if (viewName !== mw.state.view) mw.state.catalogVisible = 300;
    if (viewName === 'library' && mw.state.view==='library') mw.state.libraryLoaded = false;
    else if (mw.state.view === viewName && mw.view.children.length) return;
    const changed = mw.state.view !== viewName;
    mw.state.view = viewName;
    setActiveNav(viewName);
    document.body.classList.toggle('is-home-view', viewName === 'home');
    if (viewName !== 'home') mw.view.classList.remove('is-scroll-locked');
    mw.renderCurrentView();
    if (changed) {
      // Coalesce rapid tab changes without forcing layout of the new track list.
      mw.view.classList.add('view-enter');
      clearTimeout(mw.state.viewEnterTimer);
      mw.state.viewEnterTimer = setTimeout(() => mw.view.classList.remove('view-enter'), 320);
    }
    if (viewName === 'likes' && (mw.state.authed || mw.state.guest) && !mw.state.likes.length) mw.loadLikes();
    if (viewName === 'downloads') mw.refreshDownloads();
  }

  return { setActiveNav, switchView };
};
