'use strict';

window.byazenModules.createAudioEqualizer = function createAudioEqualizer(mw) {
  function graphParam(param, value, context) {
    if (!param) return;
    if (param.setTargetAtTime) param.setTargetAtTime(value, context.currentTime, 0.02);
    else param.value = value;
  }

  function applyAudioGraph() {
    if (mw.state.audioGraph) return mw.state.audioGraph;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      const context = new AudioContextClass({latencyHint:'playback'});
      const elements = Array.isArray(mw.audioEls) && mw.audioEls.length ? mw.audioEls : [mw.audio.element || mw.audio];
      const gain = context.createGain();
      const deckSources = [];
      const deckGains = [];
      elements.forEach((el, idx) => {
        const src = context.createMediaElementSource(el);
        const dg = context.createGain();
        const initial = mw.deck && Array.isArray(mw.deck.levels) ? Number(mw.deck.levels[idx] ?? (idx === 0 ? 1 : 0)) : (idx === 0 ? 1 : 0);
        dg.gain.value = mw.clampNumber(initial, idx === 0 ? 1 : 0, 0, 1);
        src.connect(dg);
        dg.connect(gain);
        deckSources.push(src);
        deckGains.push(dg);
      });
      const filters = mw.EQ_FREQUENCIES.map((frequency) => {
        const filter = context.createBiquadFilter();
        filter.type = 'peaking';
        filter.frequency.value = frequency;
        filter.Q.value = 1;
        filter.gain.value = 0;
        return filter;
      });
      const analyser = context.createAnalyser();
      analyser.fftSize = 4096;
      analyser.minDecibels = -95;
      analyser.maxDecibels = -23;
      analyser.smoothingTimeConstant = 0.44;
      let tail = gain;
      filters.forEach((filter) => { tail.connect(filter); tail = filter; });
      tail.connect(analyser);
      analyser.connect(context.destination);
      mw.state.audioGraph = { context, source: deckSources[0], deckSources, deckGains, gain, filters, analyser };
      if (context.state === 'suspended') context.resume().catch(() => {});
      setEqualizer(mw.state.settings.equalizerEnabled, mw.state.settings.equalizerBands);
      return mw.state.audioGraph;
    } catch (error) {
      mw.toast('Не удалось включить обработку звука: ' + error.message, true);
      return null;
    }
  }

  function setGraphVolume(value) {
    const level = mw.clampNumber(value, 1, 0, 1);
    const graph = applyAudioGraph();
    if (graph) {
      if (graph.context.state === 'suspended') graph.context.resume().catch(() => {});
      graphParam(graph.gain.gain, level, graph.context);
    } else {
      mw.audio.volume = level;
    }
  }

  function setDeckLevel(index, value) {
    const level = mw.clampNumber(value, 1, 0, 1);
    const graph = applyAudioGraph();
    if (!graph || !graph.deckGains || !graph.deckGains[index]) return;
    if (graph.context.state === 'suspended') graph.context.resume().catch(() => {});
    const param = graph.deckGains[index].gain;
    const now = graph.context.currentTime;
    try {
      param.cancelScheduledValues(now);
      param.setValueAtTime(level, now);
    } catch (_) {
      param.value = level;
    }
  }

  function fadeDecks(outIndex, inIndex, seconds) {
    const graph = applyAudioGraph();
    if (!graph || !graph.deckGains || !graph.deckGains[outIndex] || !graph.deckGains[inIndex]) return;
    const duration = Math.max(0.3, Number(seconds) || 1);
    const schedule = () => {
      const now = graph.context.currentTime;
      const outParam = graph.deckGains[outIndex].gain;
      const inParam = graph.deckGains[inIndex].gain;
      const segments = 24;
      try {
        outParam.cancelScheduledValues(now);
        inParam.cancelScheduledValues(now);
        outParam.setValueAtTime(1, now);
        inParam.setValueAtTime(0, now);
        for (let i = 1; i <= segments; i += 1) {
          const p = i / segments;
          const t = now + p * duration;
          outParam.linearRampToValueAtTime(Math.cos(p * 0.5 * Math.PI), t);
          inParam.linearRampToValueAtTime(Math.sin(p * 0.5 * Math.PI), t);
        }
      } catch (_) {
        outParam.value = 0;
        inParam.value = 1;
      }
    };
    if (graph.context.state === 'suspended') {
      graph.context.resume().then(schedule).catch(schedule);
    } else {
      schedule();
    }
  }

  function resumeAudioContext() {
    window.__rdResume = 'no-call';
    const graph = mw.state.audioGraph ? mw.state.audioGraph : applyAudioGraph();
    if (graph && graph.context) {
      const c = graph.context;
      window.__rdResume = 'state:' + c.state;
      if (c.state !== 'running') {
        c.resume()
          .then(() => { window.__rdResume = 'ok:' + c.state; })
          .catch((e) => { window.__rdResume = 'err:' + e.message; });
      }
    } else {
      window.__rdResume = 'no-graph';
    }
  }

  function setEqualizer(enabled, bands) {
    const graph = applyAudioGraph();
    if (!graph) return;
    const values = Array.isArray(bands) ? bands : [];
    graph.filters.forEach((filter, index) => {
      const band = mw.clampNumber(values[index], 0, -12, 12);
      graphParam(filter.frequency, mw.EQ_FREQUENCIES[index], graph.context);
      graphParam(filter.gain, enabled ? band : 0, graph.context);
    });
  }

  return { applyAudioGraph, setGraphVolume, setDeckLevel, fadeDecks, resumeAudioContext, setEqualizer };
};
