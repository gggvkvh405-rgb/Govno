'use strict';

window.byazenModules.createApiLibrary = function createApiLibrary(mw) {
  async function loadLikes() {
    if (!mw.state.authed && !mw.state.guest) return;
    mw.state.loadingLikes = true;
    mw.state.likesVisible = 100;
    // Перерисовываем только страницу «Любимое»; на остальных вкладках
    // фоновое обновление лайков не должно мигать.
    if (mw.state.view === 'likes') mw.renderLikes();
    if (mw.state.guest && !mw.state.authed) {
      mw.state.loadingLikes = false;
      if (mw.state.view === 'home') mw.state.hooks.refreshMixes();
      if (mw.state.view === 'likes') mw.renderLikes();
      return;
    }
    try {
      const owner = mw.state.user;
      const result = await mw.api.getLikes();
      if (owner !== mw.state.user) return;
      if(result.ok){mw.state.likes=result.tracks;if(result.blocked)mw.state.remoteBans=new Set(result.blocked)}
      if (!result.ok && result.error) mw.toast(result.error, true);
      if (result.ok) mw.syncServerLikes(result.tracks);
    } catch (_) {}
    mw.state.loadingLikes = false;
    mw.state.hooks.refineWave();
    if (mw.state.view === 'home') mw.state.hooks.refreshMixes();
    if (mw.state.view === 'likes' || mw.state.view === 'dislikes' || mw.state.view === 'library') mw.renderCurrentView();
    if (mw.state.current) mw.updatePlayer(mw.state.current);
  }

  async function performSearch(query) {
    clearTimeout(mw.state.searchTimer);
    const request = ++mw.searchSequence;
    mw.state.hooks.resetResults();
    const owner=mw.state.user;
    mw.state.searchQuery = query;
    mw.state.searchExtra = null;
    mw.state.view = 'search';
    mw.setActiveNav('search');
    if (!query.trim()) {
      mw.state.searchResults = [];
      mw.state.loadingSearch = false;
      mw.renderSearch();
      return;
    }
    mw.state.loadingSearch = true;
    mw.renderSearch();
    try {
      const result = await mw.api.searchFull(query);
      if (request !== mw.searchSequence || owner !== mw.state.user || query !== mw.state.searchQuery) return;
      if (!result?.ok) throw Error(result?.error || 'Ошибка поиска');
      mw.state.searchExtra = result.value;
      mw.state.searchResults = result.value?.tracks || [];
      if (Object.values(result.value || {}).some(items=>items?.length)) mw.state.hooks.rememberQuery(query);
    } catch (error) {
      if (request !== mw.searchSequence || owner !== mw.state.user || query !== mw.state.searchQuery) return;
      mw.state.searchResults = [];
      mw.toast(error.message || 'Ошибка поиска', true);
    }
    mw.state.loadingSearch = false;
    if (mw.state.view === 'search') mw.renderCurrentView();
  }

  async function refreshDownloads() {
    try {
      const result = await mw.api.getDownloads();
      mw.state.downloads = result.items || [];
      mw.state.downloadsFolder = result.folder || '';
      if (mw.state.view === 'downloads') mw.renderDownloads();
      if (mw.state.view === 'settings') mw.renderSettings();
    } catch (_) {}
  }

  return { loadLikes, performSearch, refreshDownloads };
};
