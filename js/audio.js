/* =====================================================================
   JARVIS — Web Audio API Zen Focus Ambience, Success & Welcome Chime
   ===================================================================== */

window.JARVIS_AUDIO = (function() {
  let ctx = null;
  let activeNodes = [];
  let currentMode = 'off';

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function stopAmbient() {
    activeNodes.forEach(n => {
      try { n.stop && n.stop(); } catch (e) {}
      try { n.disconnect && n.disconnect(); } catch (e) {}
    });
    activeNodes = [];
    currentMode = 'off';
  }

  function startAmbient(mode) {
    stopAmbient();
    if (!mode || mode === 'off') return 'off';
    const c = ensureCtx();
    if (!c) return 'off';
    currentMode = mode;

    const master = c.createGain();
    master.gain.value = 0.08;
    master.connect(c.destination);
    activeNodes.push(master);

    if (mode === 'binaural') {
      const o1 = c.createOscillator();
      const o2 = c.createOscillator();
      o1.type = 'sine'; o2.type = 'sine';
      o1.frequency.value = 216;
      o2.frequency.value = 226;
      o1.connect(master); o2.connect(master);
      o1.start(); o2.start();
      activeNodes.push(o1, o2);
    } else if (mode === 'rain') {
      const bufferSize = c.sampleRate * 2;
      const noiseBuf = c.createBuffer(1, bufferSize, c.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + (0.04 * white)) / 1.04;
        lastOut = data[i];
      }
      const noise = c.createBufferSource();
      noise.buffer = noiseBuf;
      noise.loop = true;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 680;
      noise.connect(filter);
      filter.connect(master);
      noise.start();
      activeNodes.push(noise, filter);
    } else if (mode === 'lofi') {
      [196, 246.94, 293.66].forEach(freq => {
        const osc = c.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        const g = c.createGain();
        g.gain.value = 0.25;
        osc.connect(g);
        g.connect(master);
        osc.start();
        activeNodes.push(osc, g);
      });
    }
    return currentMode;
  }

  function playSuccessChime() {
    const c = ensureCtx();
    if (!c) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = c.currentTime + idx * 0.11;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.11, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  // Subtle Arc Reactor JARVIS Boot-Up Chime on Login
  function playWelcomeChime() {
    const c = ensureCtx();
    if (!c) return;
    const chord = [293.66, 440.0, 587.33, 880.0];
    chord.forEach((freq, idx) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      const t = c.currentTime + idx * 0.075;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(idx === 0 ? 0.07 : 0.055, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.68);
    });
  }

  return { startAmbient, stopAmbient, playSuccessChime, playWelcomeChime, getMode: () => currentMode };
})();
