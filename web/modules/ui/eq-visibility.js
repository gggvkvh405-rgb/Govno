'use strict';

window.byazenModules.createUiEqVisibility = function createUiEqVisibility(mw) {
  function syncEqVisibility() {
    const button = mw.$('#player-eq');
    if (!button) return;
    const layout = mw.state.settings.playerLayout || {};
    button.style.display = layout.eq === false ? 'none' : '';
  }

  return { syncEqVisibility };
};
