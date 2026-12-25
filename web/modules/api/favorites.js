'use strict';

window.byazenModules.createApiFavorites = function createApiFavorites(mw) {
  function loadFavorites() {
    try {
      const raw = mw.readStored('byazen:favorites', []);
      mw.state.favorites = new Set(Array.isArray(raw) ? raw.map(String) : []);
    } catch (_) {
      mw.state.favorites = new Set();
    }
  }

  function saveFavorites() {
    try {
      if(mw.state.guest)return;
      mw.writeStored('byazen:favorites', Array.from(mw.state.favorites));
    } catch (_) {}
  }

  function isFavorite(track) {
    const id = track && String(track.id);
    return Boolean(id && (mw.state.favorites.has(id) || mw.state.favorites.has(id + ':likes')));
  }

  function syncServerLikes(tracks) {
    const list = Array.isArray(tracks) ? tracks : [];
    let changed = false;
    for (const track of list) {
      const id = track && String(track.id || track.trackId || '');
      if (!id) continue;
      if (!mw.state.favorites.has(id) && !mw.state.favorites.has(id + ':likes')) {
        mw.state.favorites.add(id + ':likes');
        changed = true;
      }
    }
    if (changed) saveFavorites();
    return changed;
  }

  function isDisliked(track) {
    const id = track && String(track.id);
    return Boolean(id && (mw.state.favorites.has(id + ':dislikes') || mw.state.favorites.has(id.split(':')[0]+':dislikes') || mw.state.remoteBans?.has(id.split(':')[0])));
  }

  return { loadFavorites, saveFavorites, isFavorite, syncServerLikes, isDisliked };
};
