'use strict';

window.byazenModules.createApiStatistics = function createApiStatistics(mw) {
  function statsDate(date = new Date()) {
    const two = n => String(n).padStart(2,'0');
    return date.getFullYear() + '-' + two(date.getMonth()+1) + '-' + two(date.getDate());
  }

  function readStats() {
    if (mw.state.statsPending) return mw.state.statsPending.data;
    try {
      const data = JSON.parse(localStorage.getItem(mw.statsKey()));
      if (data && typeof data==='object' && !Array.isArray(data)) return data;
    } catch (_) {}
    return {};
  }

  function flushStats() {
    if (!mw.state.statsPending) return;
    try {
      localStorage.setItem(mw.statsKey(), JSON.stringify(mw.state.statsPending.data));
      mw.state.statsPending = null;
    } catch (_) { return; }
    mw.state.hooks.refreshStats?.();
  }

  function resetStats() {
    localStorage.removeItem(mw.statsKey());
    mw.state.statsPending = null;
    mw.countedDay = '';
    mw.uncountedSeconds = 0;
    if (mw.statsSample) beginStats();
    mw.state.hooks.refreshStats?.();
  }

  function beginStats() {
    mw.statsSample = !mw.audio.paused && mw.state.current ? {
      at:performance.now(), position:mw.audio.currentTime, rate:mw.audio.playbackRate || 1, track:mw.state.current
    } : null;
  }

  function addListeningTime(stats, key, track, seconds) {
    if (seconds <= 0) return;
    const day = stats[key] ||= {seconds:0,tracks:0};
    day.seconds = (Number(day.seconds) || 0) + seconds;
    if (mw.countedDay) return;
    mw.countedDay = key;
    day.tracks = (Number(day.tracks) || 0) + 1;
    const title = String(track.title || track.id);
    const artist = String(track.artist || 'Неизвестный исполнитель');
    const songs = day.songs ||= {};
    const id = 'track:' + String(track.id);
    const entry = songs[id] ||= {title,artist,count:0};
    entry.count++;
  }

  function recordStats() {
    const prev = mw.statsSample;
    if (!prev || prev.track !== mw.state.current || mw.audio.seeking) return;
    const now = performance.now(), position = mw.audio.currentTime;
    // Use real listening time. Buffering, seeking and playback speed must not
    // manufacture minutes, even when Chromium throttles background events.
    let delta = Math.min((now-prev.at)/1000,(position-prev.position)/prev.rate);
    mw.statsSample = {at:now,position,rate:mw.audio.playbackRate || 1,track:prev.track};
    if (!(delta>0)) return;
    if (!mw.countedDay) {
      const duration=Number(prev.track.duration)/1000 || mw.audio.duration;
      const threshold=duration>0 ? Math.min(30,duration/2) : 30;
      mw.uncountedSeconds+=delta;
      if(mw.uncountedSeconds<threshold)return;
      delta=mw.uncountedSeconds;
      mw.uncountedSeconds=0;
    }
    const end = new Date();
    const pending = mw.state.statsPending ||= {at:now,data:readStats()};
    const midnight = new Date(end.getFullYear(),end.getMonth(),end.getDate());
    const today = Math.min(delta,(end-midnight)/1000);
    if (today<delta) addListeningTime(pending.data,statsDate(new Date(+midnight-1)),prev.track,delta-today);
    addListeningTime(pending.data,statsDate(end),prev.track,today);
    if (now-pending.at>=5000) flushStats();
  }

  function stopStats() {
    recordStats();
    mw.statsSample = null;
    flushStats();
  }

  function newStatsPlay() {
    recordStats();
    mw.statsSample = null;
    mw.countedDay = '';
    mw.uncountedSeconds = 0;
  }

  return { statsDate, readStats, flushStats, resetStats, beginStats, recordStats, stopStats, newStatsPlay };
};
