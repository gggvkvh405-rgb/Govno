'use strict';

window.byazenModules.createLyricsGenius = function createLyricsGenius(mw) {
  async function geniusSearchCurrent() {
    const track = mw.state.current;
    if (!track) return;
    if (!mw.state.settings.geniusToken) {
      mw.toast('Укажите Genius client access token в настройках', true);
      return;
    }
    const query = track.title + ' ' + String(track.artist || '').split(',')[0];
    const result = await mw.api.geniusSearch(query);
    if (!result || !result.ok) { mw.toast((result && result.error) || 'Genius недоступен', true); return; }
    mw.state.geniusResults = (result.value || []).slice(0, 8);
    if (mw.state.fullscreenLyrics) mw.renderLyricsTools();
  }

  async function geniusOpenSong(id) {
    const result = await mw.api.geniusSong(id);
    if (!result || !result.ok) { mw.toast((result && result.error) || 'Не удалось открыть песню Genius', true); return; }
    mw.state.geniusSong = result.value;
    if (result.value.lines && result.value.lines.length) {
      mw.state.lyrics = { source: 'genius', lines: result.value.lines, trackId: mw.state.current && mw.state.current.id };
      mw.state.lyricsTrack = mw.state.current && mw.state.current.id;
      mw.state.lyricsError = '';
    }
    if (mw.state.fullscreenOpen) mw.renderLyricsOverlay();
  }

  return { geniusSearchCurrent, geniusOpenSong };
};
