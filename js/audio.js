// Tiny synthesized sound effects (swap for real SFX later), the menu theme, and the crowd and music under a shift.
'use strict';

// Under every shift: the crowd. xfade: seconds of the end blended into the start, so the join cannot be heard.
const CHATTER = { url: 'audio/bar-chatter.mp3', vol: 0.35, xfade: 3 };

// Music, one song at a time. A bar with its own song has it as `music` in VENUES (data.js); the others share SHIFT_MUSIC.
// loop (instead of xfade): seconds from one start to the next, for a song whose last chord should ring out over its first bar.
// The menu theme is 25 bars at 112.6 bpm. A new song needs its own loop length, or just an xfade.
const MENU_THEME = { url: 'audio/menu-theme.mp3', vol: 0.3, loop: 53.286 };
const SHIFT_MUSIC = { url: 'audio/shift-music.mp3', vol: 0.2, xfade: 0.01 };
// Songs under a shift sound like a DJ playing in the room, not like headphones: the top is softened, the bass comes through, and
// the room answers a little. cutoff: Hz above which the song fades away (lower is more muffled); bass: dB; echo: how much of the
// room is mixed in; size: seconds the room rings. It hardly changes how loud a song is, unless the song is mostly bass.
const ROOM = { cutoff: 1800, bass: 3, echo: 0.35, size: 0.5 };

const Sfx = (() => {
  let ctx = null;
  let muted = Store.get('barsim_muted') === '1';
  function ac() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return ctx;
  }
  // Browsers keep a page silent until it is clicked, tapped or typed on. And nobody wants the music from a tab they have left.
  for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(e, () => { if (ctx && ctx.state !== 'running') ac(); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (ctx) { if (document.hidden) ctx.suspend().catch(() => {}); else ac(); } });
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
  // Loads a track and readies it to loop: the start is mixed into the end, and it then loops from just past the start. That way it
  // starts clean the first time, and long songs are not held in memory twice.
  function load(def) {
    const track = { def, buf: null, from: 0, to: 0 };
    fetch(def.url).then(r => r.arrayBuffer()).then(b => ac().decodeAudioData(b)).then(buf => {
      const over = def.loop ? buf.length - Math.round(def.loop * buf.sampleRate) : Math.floor(def.xfade * buf.sampleRate);
      const n = Math.max(0, Math.min(over, Math.floor(buf.length / 2))), len = buf.length - n;
      for (let c = 0; c < buf.numberOfChannels; c++) {
        const d = buf.getChannelData(c);
        for (let i = 0; i < n; i++) { const k = i / n; d[len + i] = def.loop ? d[len + i] + d[i] : d[len + i] * Math.sqrt(1 - k) + d[i] * Math.sqrt(k); }
      }
      track.from = n / buf.sampleRate; track.to = buf.length / buf.sampleRate; track.buf = buf;
    }).catch(e => console.warn('Could not load ' + def.url, e));
    return track;
  }
  // Passes a song through the bar it is playing in (see ROOM).
  let echoes = null;
  function inRoom(a, from) {
    const bass = a.createBiquadFilter(), top = a.createBiquadFilter(), room = a.createConvolver(), wet = a.createGain(), out = a.createGain();
    bass.type = 'lowshelf'; bass.frequency.value = 120; bass.gain.value = ROOM.bass;
    top.type = 'lowpass'; top.frequency.value = ROOM.cutoff; top.Q.value = -3;      // in dB: no bump at the cutoff
    if (!echoes) {      // echoes off the walls: noise that dies away, different in each ear
      echoes = a.createBuffer(2, Math.round(ROOM.size * a.sampleRate), a.sampleRate);
      for (let c = 0; c < 2; c++) { const d = echoes.getChannelData(c), early = Math.round(0.012 * a.sampleRate); for (let i = early; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-6 * i / d.length); }
    }
    room.buffer = echoes; wet.gain.value = ROOM.echo;
    from.connect(bass).connect(top); top.connect(out); top.connect(room).connect(wet).connect(out);
    return out;
  }
  function start(track, room) {
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    src.buffer = track.buf; src.loop = true; src.loopStart = track.from; src.loopEnd = track.to;
    gain.gain.value = 0;
    (room ? inRoom(ctx, src) : src).connect(gain).connect(ctx.destination);
    src.start();
    return { src, gain, vol: 0 };
  }
  function setVol(voice, vol, secs) { if (vol !== voice.vol) { voice.vol = vol; voice.gain.gain.setTargetAtTime(vol, ctx.currentTime, secs); } }

  // The looping crowd under a shift. Level is 0..1 of its vol; safe to call every frame.
  let crowd = null, crowdVoice = null;
  function ambience(level) {
    if (!crowd) {
      if (!level || !ac()) return;
      crowd = load(CHATTER);
    }
    if (!crowdVoice && crowd.buf) crowdVoice = start(crowd);
    if (crowdVoice) setVol(crowdVoice, muted ? 0 : level * CHATTER.vol, 0.4);
  }

  // The song that should be playing now; safe to call every frame. key: what it is playing for (the menus, or this very shift).
  // When that changes, the old song fades out and the new one starts from the top.
  const songs = new Map();
  let playing = null;
  function music(def, key, level = 1) {
    if (playing && (muted || playing.key !== key)) {
      setVol(playing.voice, 0, 0.25); playing.voice.src.stop(ctx.currentTime + 1.5);
      playing = null;
    }
    if (muted || !(ctx || ac())) return;
    if (!songs.has(def.url)) {
      for (const [url, t] of songs) if (t.def !== MENU_THEME && def !== MENU_THEME) songs.delete(url);      // one bar's song at a time: they are big
      songs.set(def.url, load(def));
    }
    const song = songs.get(def.url);
    if (!playing && song.buf && ctx.state === 'running') playing = { key, voice: start(song, def !== MENU_THEME) };
    if (playing) setVol(playing.voice, level * def.vol, 0.1);
  }
  return {
    unlock: ac,
    ambience, music,
    toggleMute: () => { muted = !muted; Store.set('barsim_muted', muted ? '1' : '0'); return muted; },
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
