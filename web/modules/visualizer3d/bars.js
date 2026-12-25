'use strict';

window.byazenModules.createVisualizer3dBars = function createVisualizer3dBars(mw) {
  function visualizerHost() {
    return mw.state.fullscreenOpen ? mw.$('#fs-wave') : mw.$('#player-spectrum');
  }

  function updateWaveBars() {
    if(mw.state.fullscreenOpen && mw.state.settings.fullscreenVisualizer==='off')return;
    const host = visualizerHost();
    const analyser = mw.state.audioGraph?.analyser;
    if (!host || !analyser || mw.audio.paused) return;

    const tracker = mw.state.waveBars;
    if (tracker.host !== host || tracker.analyser !== analyser) {
      tracker.host = host;
      tracker.analyser = analyser;
      tracker.bars = Array.from(host.children);
      tracker.drawn = new Array(tracker.bars.length);
      tracker.levels = Array(tracker.bars.length).fill(0);
      tracker.bands = mw.spectrumBands(analyser, mw.state.audioGraph.context.sampleRate, tracker.bars.length);
      tracker.spectrum = new Uint8Array(analyser.frequencyBinCount);
      tracker.waveform = new Uint8Array(analyser.fftSize);
    }

    const ring = host.id==='fs-wave' && mw.state.settings.fullscreenVisualizer==='ring' && !mw.$('#fullscreen-player').classList.contains('vinyl-mode');
    const waveMode = !ring && mw.state.settings.visualizerMode === 'wave';
    if (waveMode) analyser.getByteTimeDomainData(tracker.waveform);
    else analyser.getByteFrequencyData(tracker.spectrum);

    for(let index=0; index<tracker.bars.length; index++){
      let magnitude;
      if (waveMode) {
        const samples = tracker.waveform;
        const from = Math.floor(index * samples.length / tracker.bars.length);
        const to = Math.floor((index + 1) * samples.length / tracker.bars.length);
        let sum = 0;
        for (let sample = from; sample < to; sample++) sum += ((samples[sample] - 128) / 128) ** 2;
        magnitude = Math.min(1, Math.sqrt(sum / Math.max(1, to - from)) * 3);
      } else {
        const [from, to] = tracker.bands[index];
        let peak = 0;
        let sum = 0;
        for (let bin = from; bin < to; bin++) {
          const sample = tracker.spectrum[bin] / 255;
          peak = Math.max(peak, sample);
          sum += sample;
        }
        magnitude = (.62 * peak) + (.38 * sum / (to - from));
      }

      const target = Number(mw.state.settings.volume)===0 || magnitude<.012 ? 0 : Math.pow(magnitude, ring ? .69 : .82);
      const level = tracker.levels[index];
      const next = level + (target - level) * (ring ? (target > level ? .60 : .32) : (target > level ? .65 : .29));
      tracker.levels[index] = next;
      if(ring) continue;
      const value=next<.005 || Number(mw.state.settings.volume)===0 ? '0' : next.toFixed(3);
      if(tracker.drawn[index]!==value){
        tracker.bars[index].style.setProperty('--wave-level',value);
        tracker.drawn[index]=value;
      }
    }
    if(ring) mw.drawRing(tracker.levels);
  }

  function stopWaveBars() {
    const tracker = mw.state.waveBars;
    if (tracker.frame) cancelAnimationFrame(tracker.frame);
    tracker.frame = null;
    tracker.bars?.forEach(bar=>bar.style.removeProperty('--wave-level'));
    tracker.host = null;
    tracker.lastFrame = 0;
  }

  function waveBarLoop(now) {
    const tracker = mw.state.waveBars;
    if (!mw.state.settings.showWave || mw.audio.paused || document.hidden) { stopWaveBars(); return; }
    const interval = mw.state.hooks.frameInterval();
    const elapsed=now-tracker.lastFrame;
    if (elapsed+.3 >= interval) {
      tracker.lastFrame = interval && elapsed < interval*2 ? tracker.lastFrame+interval : now;
      updateWaveBars();
    }
    tracker.frame = requestAnimationFrame(waveBarLoop);
  }

  function startWaveBars() {
    if (!mw.state.settings.showWave || mw.state.waveBars.frame || mw.audio.paused || document.hidden || !mw.applyAudioGraph()) return;
    mw.state.waveBars.frame = requestAnimationFrame(waveBarLoop);
  }

  return { stopWaveBars, startWaveBars };
};
