'use strict';

window.byazenModules.createAudioDecks = function createAudioDecks(mw) {
  function makeDeckFacade(resolve) {
    const wrappers = new Map();
    const facade = {
      get element() { return resolve(); },
      play() { return resolve().play(); },
      pause() { return resolve().pause(); },
      load() { return resolve().load(); },
      removeAttribute(name) { return resolve().removeAttribute(name); },
      setAttribute(name, value) { return resolve().setAttribute(name, value); },
      getAttribute(name) { return resolve().getAttribute(name); },
      addEventListener(type, fn, options) {
        if (typeof fn !== 'function') return;
        let byType = wrappers.get(type);
        if (!byType) { byType = new Map(); wrappers.set(type, byType); }
        if (byType.has(fn)) return;
        const once = Boolean(options && typeof options === 'object' && options.once);
        const wrapper = (event) => {
          if (event.target !== resolve()) return;
          if (once) facade.removeEventListener(type, fn);
          fn.call(facade, event);
        };
        byType.set(fn, wrapper);
        mw.audioEls.forEach((el) => el.addEventListener(type, wrapper));
      },
      removeEventListener(type, fn) {
        const byType = wrappers.get(type);
        const wrapper = byType && byType.get(fn);
        if (!wrapper) return;
        byType.delete(fn);
        mw.audioEls.forEach((el) => el.removeEventListener(type, wrapper));
      },
    };
    ['currentTime', 'duration', 'paused', 'ended', 'src', 'currentSrc', 'volume', 'muted',
      'playbackRate', 'readyState', 'networkState', 'preload', 'buffered', 'seeking', 'error']
      .forEach((prop) => {
        Object.defineProperty(facade, prop, {
          enumerable: true,
          get() { return resolve()[prop]; },
          set(value) { try { resolve()[prop] = value; } catch (_) {} },
        });
      });
    return facade;
  }

  return { makeDeckFacade };
};
