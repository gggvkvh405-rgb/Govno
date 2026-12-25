'use strict';

window.byazenModules.createUiViews = function createUiViews(mw) {
  function renderCurrentView() {
    if (mw.state.hooks.renderView && mw.state.hooks.renderView(mw.state.view)) {
      if (mw.state.hooks.afterRender) mw.state.hooks.afterRender(mw.state.view, mw.view);
      mw.paintRanges(mw.view);
      mw.syncCurrentRow();
      return;
    }
    if (mw.state.view === 'home') mw.renderHome();
    else if (mw.state.view === 'search') mw.renderSearch();
    else if (mw.state.view === 'likes') mw.renderLikes();
    else if (mw.state.view === 'downloads') mw.renderDownloads();
    else if (mw.state.view === 'settings') mw.renderSettings();
    if (mw.state.hooks.afterRender) mw.state.hooks.afterRender(mw.state.view, mw.view);
    mw.paintRanges(mw.view);
    mw.syncCurrentRow();
  }

  return { renderCurrentView };
};
