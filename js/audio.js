// Tiny synthesized sound effects (no audio files needed — swap for real SFX later).
'use strict';

const AMBIENCE = [
  { url: 'audio/bar-chatter.mp3', vol: 0.35, xfade: 3 },
  { url: 'audio/shift-music.mp3', vol: 0.35, xfade: 0.01, lowpass: 700 }, // muffled, as if from the bar's speakers
];

const Sfx = (() => {
  let ctx = null;
  let muted = false;
  function ac() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type = 'sine', vol = 0.15, slide = 0) {
    const a = ac(); if (!a || muted) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, a.currentTime);
    if (slide) o.frequency.linearRampToValueAtTime(freq + slide, a.currentTime + dur);
    g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    o.connect(g).connect(a.destination);
    o.start(); o.stop(a.currentTime + dur);
  }
  function noise(dur, vol = 0.1, freq = 1200) {
    const a = ac(); if (!a || muted) return;
    const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    f.type = 'bandpass'; f.frequency.value = freq;
    g.gain.value = vol;
    src.buffer = buf; src.connect(f).connect(g).connect(a.destination); src.start();
  }
  // Blends the track's tail into its head so the loop point can't be heard.
  function seamlessLoop(a, buf, xfade) {
    const fade = Math.min(Math.floor(xfade * buf.sampleRate), Math.floor(buf.length / 2));
    const len = buf.length - fade;
    const out = a.createBuffer(buf.numberOfChannels, len, buf.sampleRate);
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const from = buf.getChannelData(c), to = out.getChannelData(c);
      to.set(from.subarray(0, len));
      for (let i = 0; i < fade; i++) {
        const k = i / fade;
        to[i] = from[i] * Math.sqrt(k) + from[len + i] * Math.sqrt(1 - k);
      }
    }
    return out;
  }
  function startLayer(a, def) {
    const layer = { def, gain: a.createGain(), vol: 0, ready: false };
    layer.gain.gain.value = 0;
    layer.gain.connect(a.destination);
    fetch(def.url).then(r => r.arrayBuffer()).then(b => a.decodeAudioData(b)).then(buf => {
      const src = a.createBufferSource();
      src.buffer = seamlessLoop(a, buf, def.xfade);
      src.loop = true;
      let out = src;
      // Two filters in a row: one alone still leaves too much top end to sound far away.
      for (let i = 0; def.lowpass && i < 2; i++) {
        const f = a.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.value = def.lowpass;
        out = out.connect(f);
      }
      out.connect(layer.gain);
      src.start();
      layer.ready = true;
    }).catch(e => console.warn('Could not load ' + def.url, e));
    return layer;
  }
  // Looping crowd and music under a shift. Level is 0..1 of each layer's vol; safe to call every frame.
  let layers = null;
  function ambience(level) {
    if (!layers) {
      if (!level) return;
      const a = ac(); if (!a) return;
      layers = AMBIENCE.map(def => startLayer(a, def));
    }
    layers.forEach(l => {
      const vol = muted ? 0 : level * l.def.vol;
      if (!l.ready || vol === l.vol) return;
      l.vol = vol;
      l.gain.gain.setTargetAtTime(vol, ctx.currentTime, 0.4);
    });
  }
  return {
    unlock: ac,
    ambience,
    toggleMute: () => (muted = !muted),
    isMuted: () => muted,
    blip: () => tone(660, 0.06, 'square', 0.05),
    pick: () => tone(520, 0.07, 'triangle', 0.12),
    place: () => tone(380, 0.08, 'triangle', 0.12),
    pour: () => noise(0.12, 0.05, 900),
    ice: () => { noise(0.08, 0.12, 3000); setTimeout(() => noise(0.06, 0.1, 3500), 60); },
    shake: () => noise(0.09, 0.09, 2400),
    serve: () => { tone(880, 0.09, 'sine', 0.15); setTimeout(() => tone(1320, 0.12, 'sine', 0.12), 80); },
    cash: () => { tone(1200, 0.05, 'square', 0.06); setTimeout(() => tone(1600, 0.1, 'square', 0.06), 60); },
    bad: () => tone(220, 0.3, 'sawtooth', 0.1, -80),
    writeup: () => { tone(150, 0.4, 'sawtooth', 0.14); setTimeout(() => tone(110, 0.5, 'sawtooth', 0.14), 250); },
    crash: () => { noise(0.25, 0.25, 600); tone(300, 0.3, 'square', 0.08, -200); },
    glassBreak: () => { noise(0.3, 0.2, 5000); },
    refill: () => { tone(500, 0.08, 'triangle', 0.1); setTimeout(() => tone(750, 0.1, 'triangle', 0.1), 70); },
    whistle: () => tone(1800, 0.25, 'sine', 0.08, 300),
    // Wee-woo police siren.
    siren: () => { for (let i = 0; i < 4; i++) setTimeout(() => tone(i % 2 ? 620 : 880, 0.32, 'square', 0.05, i % 2 ? 260 : -260), i * 320); },
    punch: () => { noise(0.08, 0.2, 400 + Math.random() * 500); tone(140 + Math.random() * 80, 0.08, 'square', 0.06, -60); },
  };
})();
