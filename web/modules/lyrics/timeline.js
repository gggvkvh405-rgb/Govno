'use strict';

window.byazenModules.createLyricsTimeline = function createLyricsTimeline(mw) {
  function lyricsLines() {
    return (mw.state.lyrics && mw.state.lyrics.lines) || [];
  }

  function lyricMarkup(line) {
    const text = String(line.text || '');
    const tokens = [...text.matchAll(/<(\d{1,3}):(\d{2}(?:[.:]\d{1,3})?)>([^<]*)/g)];
    if (!tokens.length) return mw.escapeHtml(text);
    return mw.escapeHtml(text.slice(0,tokens[0].index)) + tokens.map(match => {
      const at = Number(match[1])*60 + Number(match[2].replace(':','.'));
      return '<span class="lyric-word" data-at="' + at + '">' + mw.escapeHtml(match[3]) + '</span>';
    }).join('');
  }

  function renderLyricsTools() {
    const tools = mw.$('#fs-lyrics-tools .fs-lyrics-options');
    if (!tools) return;
    const sources = ['auto', 'lrclib', 'yandex', 'genius'];
    const sourceButtons = sources.map((source) =>
      '<button type="button" class="tab-button' + ((mw.state.settings.lyricsSource || 'auto') === source ? ' is-active' : '') +
      '" data-extra-action="lyrics-source" data-source="' + source + '">' +
      ({ auto: 'Авто', lrclib: 'LRCLIB', yandex: 'Яндекс', genius: 'Genius' }[source]) + '</button>').join('');
    tools.innerHTML = '<div class="tab-bar">' + sourceButtons +
        '<button class="tab-button" data-extra-action="load-lrc">Открыть LRC</button>' +
        '<button class="tab-button" data-extra-action="offset-minus" title="Показать текст позже">−0,1 с</button>' +
        '<button class="tab-button" data-extra-action="offset-reset" title="Сброс сдвига" id="offset-value">' + (mw.state.lyricOffset || 0).toFixed(1) + ' с</button>' +
        '<button class="tab-button" data-extra-action="offset-plus" title="Показать текст раньше">+0,1 с</button></div>' +
        '<div class="action-row">' + mw.smallButton('lyrics-reload', 'Обновить текст') +
        mw.smallButton('genius-search-current', 'Найти на Genius') +
        (mw.state.settings.geniusToken ? mw.smallButton('genius-clear-cache', 'Очистить кэш Genius') : '') + '</div>' +
        (mw.state.geniusSong ? renderGeniusSong(mw.state.geniusSong) : '') +
        (mw.state.geniusResults ? '<div class="section"><h3 class="panel-title">Genius: результаты</h3><div class="library-list">' +
          mw.state.geniusResults.map((hit) => '<div class="library-item"><div class="library-copy"><strong>' + mw.escapeHtml(hit.title) + '</strong><small>' + mw.escapeHtml(hit.artist) + '</small></div>' +
          '<div class="library-actions">' + mw.smallButton('genius-open-song', 'Открыть', ' data-id="' + mw.escapeAttr(hit.id) + '"') +
          mw.smallButton('genius-open-artist', 'Артист', ' data-id="' + mw.escapeAttr(hit.artistId) + '"') + '</div></div>').join('') + '</div></div>' : '');
  }

  function renderGeniusSong(song) {
    const credits = (song.credits || []).map((group) =>
      '<div class="credit-group"><strong>' + mw.escapeHtml(group.label || 'Участники') + '</strong><span>' +
      group.people.map((person) => mw.escapeHtml(person.name)).join(', ') + '</span></div>').join('');
    const referents = (song.referents || []).map((item) =>
      '<div class="annotation"><em>' + mw.escapeHtml(item.fragment) + '</em><p>' + mw.escapeHtml(item.body) + '</p></div>').join('');
    return '<div class="section"><h3 class="panel-title">Genius: ' + mw.escapeHtml(song.title) + '</h3>' +
      '<p class="panel-text">' + mw.escapeHtml(song.artist || '') + '</p>' +
      (song.description ? '<p class="panel-text">' + mw.escapeHtml(song.description) + '</p>' : '') +
      (credits ? '<div class="credits">' + credits + '</div>' : '') +
      (referents ? '<h4 class="panel-title">Аннотации</h4>' + referents : '') +
      '<div class="action-row">' + mw.smallButton('open-url', 'Открыть на Genius', ' data-url="' + mw.escapeAttr(song.url) + '"') + '</div></div>';
  }

  async function loadLyrics(force) {
    const track = mw.state.current;
    if (!track || !track.title) return;
    const requestedId = track.id;
    if (!force && (String(mw.state.lyricsTrack) === String(requestedId) ||
        String(mw.state.lyricsPending) === String(requestedId))) return;
    const request = ++mw.lyricsRequest;
    mw.state.lyricsPending = requestedId;
    mw.state.lyricsLoading = true;
    mw.state.lyricsError = '';
    if (mw.state.fullscreenOpen) mw.renderLyricsOverlay();
    let result;
    try {
      result = await mw.api.getLyrics({track,source:mw.state.settings.lyricsSource || 'auto'});
    } catch (error) { result = {ok:false,error:error.message}; }
    if (request !== mw.lyricsRequest) return;
    mw.state.lyricsPending = null;
    mw.state.lyricsLoading = false;
    if (String(mw.state.current?.id) !== String(requestedId)) return;
    if (result && result.ok) {
      mw.state.lyrics = result.value;
      mw.state.lyricsTrack = requestedId;
    } else {
      mw.state.lyrics = null;
      mw.state.lyricsTrack = requestedId;
      mw.state.lyricsError = (result && result.error) || 'Текст недоступен';
    }
    if (mw.state.fullscreenOpen) mw.renderLyricsOverlay();
    syncLyrics(mw.audio.currentTime * 1000);
  }

  function armLyricsAutoScroll(host) {
    if (!host || host.dataset.lyricsScrollArmed === '1') return;
    host.dataset.lyricsScrollArmed = '1';
    let timer = null;
    const markScrolling = () => {
      host.dataset.userScrolling = '1';
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        delete host.dataset.userScrolling;
        delete host.dataset.scrolledActiveIndex;
        syncLyrics(mw.audio.currentTime * 1000);
      }, 3000);
    };
    host.addEventListener('wheel', markScrolling, { passive: true });
    host.addEventListener('touchstart', markScrolling, { passive: true });
  }

  function lyricTimeline() {
    const lines=lyricsLines();
    const duration=Number(mw.audio.duration)||mw.state.current?.duration;
    if(mw.timelineCache?.lines!==lines || mw.timelineCache.duration!==duration || mw.timelineCache.length!==lines.length){
      mw.timelineCache={lines,duration,length:lines.length,value:buildTimeline()};
    }
    return mw.timelineCache.value;
  }

  function buildTimeline() {
    const lines = lyricsLines();
    if (!lines.length) return { times: [] };
    const raw = lines.map((line) => {
      const value = line && line.time;
      if (value == null || value === '') return null;
      const number = Number(value);
      return Number.isFinite(number) ? number : null;
    });
    const timed = raw.filter((value) => value != null);
    const trackDuration = Number(mw.state.current && mw.state.current.duration) || 0;
    const duration = Number(mw.audio.duration) || (trackDuration > 1000 ? trackDuration / 1000 : trackDuration) || 0;
    let scale = 1;
    if (duration > 0 && timed.length) {
      const maxTimed = Math.max.apply(null, timed);
      if (maxTimed > Math.max(1000,duration * 10)) scale = 0.001;
    }
    if (timed.length) {
      const times = raw.map((value) => (Number.isFinite(value) ? value * scale : null));
      for (let index = 0; index < times.length; index += 1) {
        if (times[index] != null) continue;
        let previous = index - 1;
        while (previous >= 0 && times[previous] == null) previous -= 1;
        let next = index + 1;
        while (next < times.length && times[next] == null) next += 1;
        if (previous >= 0 && next < times.length) {
          times[index] = times[previous] + ((times[next] - times[previous]) * (index - previous)) / (next - previous);
        } else if (previous >= 0) {
          times[index] = times[previous] + Math.max(0,duration-times[previous])/(times.length-previous);
        } else if (next < times.length) {
          times[index] = times[next]*index/next;
        } else {
          times[index] = index;
        }
      }
      return { times };
    }
    /* Текст без таймкодов (Яндекс/Genius): распределяем строки по
       длительности трека, чтобы строки всё равно шли за песней. */
    const start = 4;
    const span = Math.max(12, (duration || 180) - start - 6);
    return { times: lines.map((_, index) => start + (span * index) / Math.max(1, lines.length - 1)) };
  }

  function syncLyrics(positionMs) {
    if (!mw.state.fullscreenOpen || !mw.state.fullscreenLyrics) return;
    const lines = lyricsLines();
    if (!lines.length) return;
    const seconds = Number(positionMs) / 1000 + (mw.state.lyricOffset || 0);
    if (!Number.isFinite(seconds)) return;
    const timeline = lyricTimeline().times;
    let active = -1;
    for (let index = 0; index < lines.length; index += 1) {
      const time = Number(timeline[index]);
      if (!Number.isFinite(time)) continue;
      if (time > seconds) break;
      active = index;
    }
    const host = mw.$('#fs-lyrics-lines');
    if (!host) return;
    const buttons=host.children;
    const previous=buttons[host.dataset.activeLine];
    if(previous!==buttons[active]){
      previous?.classList.remove('is-active');
      previous?.querySelectorAll('.heard').forEach(word=>word.classList.remove('heard'));
      buttons[active]?.classList.add('is-active');
      host.dataset.activeLine=String(active);
    }else if(previous && !previous.classList.contains('is-active')) previous.classList.add('is-active');
    if (buttons[active]) {
      const words = [...buttons[active].querySelectorAll('.lyric-word')];
      for (const word of words) word.classList.toggle('heard', Number(word.dataset.at) <= seconds);
    }
    if (host.dataset.userScrolling) {
      host.dataset.scrolledActiveIndex = String(active);
      return;
    }
    if (host.dataset.scrolledActiveIndex === String(active)) return;
    host.dataset.scrolledActiveIndex = String(active);
    if (active < 0 || !buttons[active]) return;
    const behavior = mw.state.settings.animations === false ? 'auto' : 'smooth';
    if (host.scrollHeight > host.clientHeight + 4) {
      const hostBox = host.getBoundingClientRect();
      const nodeBox = buttons[active].getBoundingClientRect();
      const top = nodeBox.top - hostBox.top + host.scrollTop - host.clientHeight / 2 + nodeBox.height / 2;
      host.scrollTo({ top: Math.max(0, top), behavior });

    }
  }

  return { lyricsLines, lyricMarkup, renderLyricsTools, loadLyrics, armLyricsAutoScroll, syncLyrics };
};
