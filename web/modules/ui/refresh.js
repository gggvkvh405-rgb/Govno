'use strict';

window.byazenModules.createUiRefresh = function createUiRefresh(mw) {
  function afterRender(name, root) {
    if (!root) return;
    mw.closeSelectMenu();
    mw.enhanceSelects(root);
    refreshTrackFlags(root);
    mw.armLyricsAutoScroll(mw.$('#fs-lyrics-lines'));
    if (typeof mw.app.syncCurrentRow === 'function') mw.app.syncCurrentRow();
  }

  function refreshTrackFlags(root=mw.view) {
    mw.aiObserver.disconnect();
    mw.visibleRows.clear();
    mw.$$('.track-row[data-track-id], .track-card[data-track-id]', root).forEach((element) => {
      const id = element.dataset.trackId;
      if (!id) return;
      const list = element.querySelector('.row-play, .track-card-play')?.dataset.list;
      const track = (list ? mw.findTrack(id, list) : null) || mw.findTrack(id);
      if (!track) return;
      const policy = mw.trackPolicy(track);
      if (!policy) return;
      mw.rowTracks.set(element,track);
      mw.paintAi(element,track);
      if ((mw.state.settings.checkAiBadges || mw.state.settings.hideAiMusic) && !policy.ai && !track.localPath) mw.aiObserver.observe(element);
      const titleNode = element.querySelector('.row-title, .track-card-title, #player-title');
      const artistNode = element.querySelector('.row-artist, .track-card-artist, #player-artist');
      if (titleNode && policy.title !== track.title) titleNode.textContent = policy.title;
      if (artistNode && policy.artist !== track.artist) artistNode.textContent = policy.artist;
      mw.paintCsr(titleNode,track);
    });
  }

  return { afterRender, refreshTrackFlags };
};
