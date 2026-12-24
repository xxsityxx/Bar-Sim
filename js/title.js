// Bar-Sim — the title screen: the big lettering, the menu with its little pictures, and the crew behind it all.
// Everything is drawn with the game's own art. The lettering and the menu pictures are small canvases in the page, so they can sit
// anywhere on any screen; the room and the crew are on the game's canvas underneath.
'use strict';

const Title = (() => {
  const calmly = window.matchMedia('(prefers-reduced-motion: reduce)');
  const calm = () => calmly.matches;
  const sheet = (w, h, px, fn) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * px); c.height = Math.ceil(h * px); const g = c.getContext('2d'); g.scale(px, px); fn(g); return c; };
  const TAU = Math.PI * 2, INKY = '#54291a';

  // A thing that can hop: y is how far it is above its spot (negative is up), sq how squashed it is.
  const hopper = () => ({ y: 0, vy: 0, sq: 0, vs: 0, wait: 0, jump: 0 });
  function hop(b, speed, wait = 0) { if (calm()) return; b.jump = speed; b.wait = wait; }
  function move(b, dt) {
    if (b.jump) { b.wait -= dt; if (b.wait <= 0) { b.vy = -b.jump; b.vs += b.jump / 130; b.jump = 0; } }
    if (b.vy || b.y < 0) {
      b.vy += 2600 * dt; b.y += b.vy * dt;
      if (b.y >= 0 && b.vy > 0) { const hit = b.vy; b.y = 0; b.vy = hit > 420 ? -hit * 0.24 : 0; b.vs -= hit / 110; b.landed = hit; }
    }
    b.vs += (-420 * b.sq - 17 * b.vs) * dt; b.sq = clamp(b.sq + b.vs * dt, -0.22, 0.22);      // sq > 0: stretched, < 0: squashed
  }

  // ——— The lettering ————————————————————————————————————————————————————
  // Each letter is a glass with a drink in it. rot and dy: how it sits in the row.
  const VIEW = { w: 900, h: 272, base: 222 };
  const LETTERS = [
    { ch: 'B', drink: '#e4553f', rot: -0.07, dy: 2 }, { ch: 'a', drink: '#f4913a', rot: 0.04, dy: -3 }, { ch: 'r', drink: '#f2bd35', rot: -0.03, dy: 3 }, { ch: '-', drink: '#f2a7a0', rot: 0.05, dy: -4 },
    { ch: 'S', drink: '#5db184', rot: -0.05, dy: 0 }, { ch: 'ı', drink: '#4fa9c4', rot: 0.05, dy: 3 }, { ch: 'm', drink: '#e2709a', rot: 0.04, dy: -2 },
  ].map(l => Object.assign(l, hopper(), { fill: 1, slosh: 0, pour: 0 }));
  const LEVEL = 0.64;
  let word = null, wordKey = '', played = false, scratch = null;

  function buildWord(px) {
    const m = document.createElement('canvas').getContext('2d');
    m.font = `900 100px ${FONT}`;
    const space = l => (l.ch === '-' ? 7 : 1.5), wide = LETTERS.reduce((s, l) => s + m.measureText(l.ch).width + space(l), 0), size = 100 * 810 / wide;      // the hyphen needs more room, or its neighbours run into it
    let x = (VIEW.w - 810) / 2;
    word = { px, size, letters: LETTERS.map(l => {
      const w = m.measureText(l.ch).width * size / 100, h = size, pad = 40, bw = w + pad * 2, bh = h + pad * 1.6, by = h * 0.86 + pad * 0.6;      // the letter's own box; by: its baseline in it
      const glyph = (g, dx = 0, dy = 0) => g.fillText(l.ch, pad + dx, by + dy);
      const edge = (g, width, color, dy = 0) => { g.lineWidth = width; g.strokeStyle = color; g.strokeText(l.ch, pad, by + dy); };
      const ready = g => { g.font = `900 ${size}px ${FONT}`; g.lineJoin = 'round'; g.textBaseline = 'alphabetic'; };
      x += space(l) * size / 200;
      const at = { l, x: x + w / 2, w, bw, bh, by, pad };
      at.halo = sheet(bw, bh, px, g => { ready(g); g.shadowColor = 'rgba(92,46,18,0.35)'; g.shadowBlur = 9 * px; g.shadowOffsetY = 7 * px; edge(g, 37, '#fffaf0', 5); });
      at.body = sheet(bw, bh, px, g => { ready(g); for (let i = 11; i >= 0; i--) edge(g, 19, i ? '#7c3a22' : INKY, i); });
      at.mask = sheet(bw, bh, px, g => { ready(g); g.fillStyle = '#000'; glyph(g); });
      // Light from the top left, shade at the bottom right: the letter less a copy of itself moved over.
      const rim = (dx, dy, color) => sheet(bw, bh, px, g => { ready(g); g.fillStyle = color; glyph(g); g.globalCompositeOperation = 'destination-out'; glyph(g, dx, dy); });
      at.light = rim(4, 5, '#ffffff'); at.dark = rim(-5, -7, '#6e281e');
      const box = m.measureText(l.ch), k = size / 100;
      at.top = by - box.actualBoundingBoxAscent * k; at.bottom = by + box.actualBoundingBoxDescent * k;
      x += w + space(l) * size / 200;
      return at;
    }) };
    scratch = document.createElement('canvas'); scratch.width = Math.ceil(Math.max(...word.letters.map(a => a.bw)) * px); scratch.height = Math.ceil(word.letters[0].bh * px);
  }

  function citrus(g, x, y, r, rind, flesh, rot = 0) {
    g.save(); g.translate(x, y); g.rotate(rot);
    paint(g, disc(0, 0, r), rind, 3); dot(g, 0, 0, r * 0.8, '#fff6dc');
    g.fillStyle = flesh; for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8); g.beginPath(); g.moveTo(0, -r * 0.1); g.lineTo(r * 0.25, -r * 0.6); g.quadraticCurveTo(0, -r * 0.82, -r * 0.25, -r * 0.6); g.closePath(); g.fill(); g.restore(); }
    g.restore();
  }
  function cherry(g, x, y, r) {
    pen(g, `M ${x},${y - r * 0.7} C ${x + r * 0.2},${y - r * 1.8} ${x + r * 0.9},${y - r * 2.3} ${x + r * 1.5},${y - r * 2.5}`, lineOf('#5f8a3e'), 6); pen(g, `M ${x},${y - r * 0.7} C ${x + r * 0.2},${y - r * 1.8} ${x + r * 0.9},${y - r * 2.3} ${x + r * 1.5},${y - r * 2.5}`, '#7fa651', 2.6);
    paint(g, `M ${x},${y - r * 0.72} C ${x + r * 0.5},${y - r * 1.15} ${x + r * 1.1},${y - r * 0.7} ${x + r * 1.05},${y} C ${x + r},${y + r * 0.7} ${x + r * 0.5},${y + r} ${x},${y + r} C ${x - r * 0.5},${y + r} ${x - r},${y + r * 0.7} ${x - r * 1.05},${y} C ${x - r * 1.1},${y - r * 0.7} ${x - r * 0.5},${y - r * 1.15} ${x},${y - r * 0.72} Z`, '#d23a35', 3.4);
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.fill(disc(x - r * 0.42, y - r * 0.28, r * 0.17, r * 0.3, 0.5));
  }
  function umbrella(g, x, y, s, rot) {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
    pen(g, 'M 0,-30 L 0,46', lineOf('#d9a866'), 6.4); pen(g, 'M 0,-30 L 0,46', '#e6bd80', 3);
    const cols = ['#f9c45c', '#e4553f', '#f9c45c', '#e4553f'];
    paint(g, 'M -42,2 C -36,-24 -16,-34 0,-35 C 16,-34 36,-24 42,2 Q 32,-6 21,3 Q 10,-6 0,3 Q -10,-6 -21,3 Q -32,-6 -42,2 Z', '#f9c45c', 3.2);
    [['M -42,2 C -36,-24 -16,-34 0,-35 C -12,-28 -19,-14 -21,3 Q -32,-6 -42,2 Z', 1], ['M 0,-35 C 12,-28 19,-14 21,3 Q 10,-6 0,3 Z', 3]].forEach(([d, c]) => { g.fillStyle = cols[c]; g.fill(new Path2D(d)); pen(g, d, lineOf('#e4553f'), 1.6); });
    g.restore();
  }

  function drawWord(g, t, dt) {
    const px = word.px, s = scratch.getContext('2d'), still = calm(); if (still) t = 0;      // no waves or bubbles rising
    for (const a of word.letters) {
      const l = a.l;
      move(l, dt);
      if (l.landed) { l.slosh = Math.min(1.4, l.slosh + l.landed / 900); if (l.pour === 0 && l.fill < 1) l.pour = 1; l.landed = 0; }
      if (l.pour && l.fill < 1) { l.fill = Math.min(1, l.fill + dt * 1.7); l.slosh = Math.max(l.slosh, 0.7); }
      l.slosh *= Math.exp(-dt * 1.9);
    }
    const place = (a, i, fn) => {
      const l = a.l, sway = still ? 0 : Math.sin(t * 1.5 + i * 0.9) * 0.012;
      g.save(); g.translate(a.x, VIEW.base + l.dy + l.y); g.rotate(l.rot + sway); g.scale(1 - l.sq * 0.8, 1 + l.sq); g.translate(-a.bw / 2, -a.by); fn(a, l, i); g.restore();
    };
    const each = fn => word.letters.forEach((a, i) => place(a, i, fn));
    each(a => g.drawImage(a.halo, 0, 0, a.bw, a.bh));
    each(a => g.drawImage(a.body, 0, 0, a.bw, a.bh));
    each((a, l, i) => {
      // Cream glass, then the drink with its wavy top, all cut to the letter's shape.
      s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, scratch.width, scratch.height); s.setTransform(px, 0, 0, px, 0, 0);
      s.fillStyle = '#fff3da'; s.fillRect(0, 0, a.bw, a.bh);
      const ease = 1 - (1 - l.fill) ** 2, y = a.bottom + 4 - (a.bottom - a.top + 4) * (l.ch === '-' ? 0.72 : LEVEL) * ease, amp = still ? 2 : 2.4 + l.slosh * 13;
      const top = x => y + Math.sin(x * 0.052 + t * 4.2 + i) * amp * 0.6 + Math.sin(x * 0.024 - t * 3 + i * 2) * amp * 0.5;
      const pool = (dy, color) => { s.fillStyle = color; s.beginPath(); s.moveTo(0, a.bh); for (let x = 0; x <= a.bw + 6; x += 6) s.lineTo(x, top(x) + dy); s.lineTo(a.bw + 6, a.bh); s.fill(); };
      pool(-5, shade(l.drink, 0.16)); pool(3, l.drink);
      for (let b = 0; b < 5; b++) {      // bubbles
        const life = (t * (0.24 + hash(b + i * 9) * 0.2) + hash(b * 3 + i)) % 1, bx = a.pad + a.w * (0.16 + 0.68 * hash(b + i * 5)), byy = a.bottom - (a.bottom - y - 8) * life;
        s.fillStyle = 'rgba(255,250,235,0.55)'; s.beginPath(); s.arc(bx, byy, 2.2 + hash(b + 40 + i) * 2.8, 0, TAU); s.fill();
      }
      s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'destination-in'; s.drawImage(a.mask, 0, 0);
      const cw = a.mask.width, ch = a.mask.height;
      s.globalCompositeOperation = 'destination-out'; if (cw < scratch.width) s.fillRect(cw, 0, scratch.width - cw, scratch.height);
      g.drawImage(scratch, 0, 0, cw, ch, 0, 0, a.bw, a.bh);
      g.globalAlpha = 0.22; g.drawImage(a.dark, 0, 0, a.bw, a.bh); g.globalAlpha = 0.72; g.drawImage(a.light, 0, 0, a.bw, a.bh); g.globalAlpha = 1;
    });
    // Garnishes ride on their letters, and lag a little behind when those hop.
    each((a, l) => {
      const lag = -clamp(l.vy / 60, -7, 7), tip = clamp(l.vy / 2600, -0.3, 0.3), mid = a.bw / 2;
      if (l.ch === 'B') citrus(g, a.pad + a.w * 0.9, a.top + 12 + lag, 25, '#f5a02c', '#ffc25a', 0.3 + tip * 2);
      if (l.ch === 'ı') cherry(g, mid, a.top - 31 + lag * 1.6, 20);
      if (l.ch === 'm') umbrella(g, a.pad + a.w * 0.88, a.top - 4 + lag, 0.95, 0.42 + tip);
    });
  }
  const jiggle = (speed = 330) => LETTERS.forEach((l, i) => hop(l, speed, i * 0.035));

  // ——— The menu's little pictures ———————————————————————————————————————————
  // Each draws around (0, 0) in a 64-unit box. on: 0 to 1, how awake it is; t: seconds since it was selected.
  const wag = (t, speed, fade) => Math.sin(t * speed) * Math.exp(-t * fade);
  const PICTURES = {
    // The glass is topped up.
    continue(g, on, t) {
      const f = on ? clamp(t * 1.8, 0.12, 1) : 0.55;
      drawVessel(g, { kind: 'glass', type: 'highball', contents: { campari: 6 * f, soda: 1.6 * f }, ice: true, garnish: ['orange_slice'], method: 'built' }, 0, 25, 1.26, t, on * wag(t, 11, 2.6) * 0.16);
    },
    // The sign on the door swings round.
    new(g, on, t) {
      g.save(); g.translate(0, -25); g.rotate(on * (0.34 * Math.sin(t * 6.5) * Math.exp(-t * 0.9) + 0.05 * Math.sin(t * 3)));
      pen(g, 'M -17,17 L 0,0 L 17,17', INKY, 2.4); dot(g, 0, 0, 3.4, '#f0b93a'); g.lineWidth = 1.6; g.strokeStyle = INKY; g.beginPath(); g.arc(0, 0, 3.4, 0, TAU); g.stroke();
      rr(g, -28, 15, 56, 28, 8); ink(g, '#fff6e2', 2.6, INKY); rr(g, -24, 19, 48, 20, 5); ink(g, '#5db184', 1.4);
      g.font = `900 15px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fffaf0'; g.fillText('OPEN', 0, 30.4); g.restore();
    },
    // The shaker shakes.
    quick(g, on, t) {
      const k = on ? Math.sin(t * 30) : 0;
      g.save(); g.translate(k * 2, k * 4.5); g.rotate(0.3 + k * 0.07);
      g.translate(0, 28); drawShaker(g); g.restore();
      if (on) for (let i = 0; i < 3; i++) { const p = (t * 1.7 + i / 3) % 1; g.globalAlpha = 1 - p; sparkle(g, [-24, 25, -20][i] - (i - 1) * -3 * p, [-14, -18, 17][i] - p * 7, 3 + p * 3); g.globalAlpha = 1; }
    },
    // The ticket's boxes get their ticks, one after another.
    train(g, on, t) {
      const p = on ? t % 2.6 : 9;
      g.save(); g.rotate(-0.06 + on * wag(t, 12, 4) * 0.1);
      paint(g, 'M -20,-27 L 20,-27 L 20,24 l -5,5 l -5,-5 l -5,5 l -5,-5 l -5,5 l -5,-5 l -5,5 l -5,-5 Z', '#fffaf0', 2.4, INKY); rr(g, -20, -27, 40, 11, 0); ink(g, '#f4913a', 2, INKY);
      for (let i = 0; i < 3; i++) {
        const y = -7 + i * 11.5, k = clamp((p - 0.15 - i * 0.32) * 7, 0, 1);
        rr(g, -15, y - 4, 8, 8, 2); ink(g, '#fbe3bb', 1.4, '#8a5a38'); pen(g, `M -3,${y} L ${[14, 9, 12][i]},${y}`, '#c9a57c', 2.6);
        if (k > 0) { g.save(); g.translate(-11, y); g.scale(0.4 + 0.6 * k, 0.4 + 0.6 * k); pen(g, 'M -4,-1 L -1,3 L 6,-6', '#2f7d4a', 3.2); g.restore(); }
      }
      g.restore();
    },
    // Player one tries on hats.
    looks(g, on, t) {
      const hats = ['fedora', 'cowboy', 'beanie', 'trucker', 'bucket'], own = Looks.get(0), beat = t / 0.62, n = Math.floor(beat), into = beat - n;
      const L = Object.assign({}, NO_EXTRAS, own, on ? { head: hats[n % hats.length] } : {}); L.skinColor = optColor('skin', L.skin);
      const sq = on ? Math.sin(Math.min(1, into * 3) * Math.PI) * 0.09 : 0;
      g.save(); g.translate(0, 8); g.scale(1.06 * (1 + sq), 1.06 * (1 - sq)); drawHead(g, { look: L, expr: on ? (n % 2 ? 'wink' : 'happy') : 'neutral' }, 'front', 0); g.restore();
    },
    // The pages turn.
    book(g, on, t) {
      g.save(); g.translate(0, 3); g.rotate(-0.05);
      paint(g, 'M 0,-19 Q -15,-26 -30,-20 L -30,20 Q -15,14 0,21 Q 15,14 30,20 L 30,-20 Q 15,-26 0,-19 Z', '#e4553f', 2.6, INKY);
      paint(g, 'M 0,-19 Q -14,-25 -26,-20.5 L -26,15 Q -13,10 0,17 Z', '#fffaf0', 1.8, INKY); paint(g, 'M 0,-19 Q 14,-25 26,-20.5 L 26,15 Q 13,10 0,17 Z', '#fffaf0', 1.8, INKY);
      for (const y of [-11, -4, 3]) pen(g, `M -21,${y - 1} Q -12,${y - 4} -5,${y}`, '#d9bd92', 2.2);
      g.save(); g.translate(13, -4); g.scale(0.46, 0.46); citrus(g, 0, 0, 17, '#7cba4c', '#b9dd7a'); g.restore();
      if (on) { const k = Math.cos(((t * 1.25) % 1) * Math.PI), lift = Math.sqrt(1 - k * k) * 9; paint(g, `M 0,-19 Q ${14 * k},${-25 - lift} ${26 * k},${-20.5 - lift} L ${26 * k},${15 - lift} Q ${13 * k},${10 - lift * 0.6} 0,17 Z`, k > 0 ? '#fff3da' : '#fbe3bb', 1.8, INKY); }
      g.restore();
    },
    // The question hops in its bubble.
    how(g, on, t) {
      const b = on ? Math.abs(Math.sin(t * 5.4)) : 0;
      g.save(); g.translate(0, 2); const p = new Path2D('M -4,-26 C 14,-28 28,-18 28,-3 C 28,11 15,19 2,19 C -1,19 -4,18.6 -7,18 C -11,24 -18,27 -24,26 C -20,22 -18,18 -18,13 C -25,9 -28,3 -28,-3 C -28,-16 -18,-25 -4,-26 Z'); paint(g, p, '#fffaf0', 2.6, INKY);
      g.font = `900 34px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.translate(1, 9 - b * 6); g.rotate(on * Math.sin(t * 5.4) * 0.14); g.lineWidth = 5; g.strokeStyle = INKY; g.strokeText('?', 0, 0); g.fillStyle = '#4fa9c4'; g.fillText('?', 0, 0); g.restore();
    },
  };

  // ——— The crew ———————————————————————————————————————————————————————
  // What they do while a line of the menu is selected. Pictures of people are drawn once each and kept while they are in use.
  const ROUND = [{ type: 'coupe', contents: { campari: 1.4, gin: 1.6 }, garnish: ['cherry'] }, { type: 'highball', contents: { lime: 1, soda: 6 }, garnish: ['lime_wheel'], ice: true }, { type: 'martini', contents: { gin: 3 }, garnish: ['olive'] }, { type: 'rocks', contents: { bourbon: 3 }, garnish: ['orange_peel'], ice: true }, { type: 'wine', contents: { aperol: 3, prosecco: 4 }, garnish: ['orange_slice'] }].map(v => Object.assign({ kind: 'glass', method: 'built' }, v));
  const SHAKER = { kind: 'shaker' }, MIXING = { kind: 'mixglass', contents: { rye: 2, sweet_vermouth: 1 }, ice: true, garnish: [] };
  const CLOTHES = ['top', 'vest', 'jacket', 'apron', 'neck', 'bottoms', 'shoes', 'head', 'eyes', 'necklace', 'tool'];
  const ACTS = {
    none: m => ({ pose: m.i % 3 === 1 ? 'hip' : 'idle', expr: m.i % 2 ? 'neutral' : 'happy' }),
    cheer: () => ({ pose: 'cheer', expr: 'happy' }),
    continue: m => (m.i ? { pose: 'toast', expr: 'happy', held: ROUND[m.i % ROUND.length] } : { pose: 'hip', expr: 'happy' }),      // the first one is doing the talking
    new: () => ({ pose: 'cheer', expr: 'happy' }),
    quick: m => (m.i % 5 === 1 || m.i % 5 === 3 ? { pose: 'shakelow', expr: 'happy', held: SHAKER, frames: 4, rate: 19 } : { pose: 'hip', expr: 'happy' }),
    train: m => (m.i % 5 === 0 || m.i % 5 === 2 ? { pose: 'stir', expr: 'focused', held: MIXING, frames: 6, rate: 11 } : { pose: 'idle', expr: 'neutral' }),
    looks: (m, t) => ({ pose: 'hip', expr: 'happy', swap: 1 + Math.floor(Math.max(0, t - m.i * 0.05) / 0.95) % 7 }),
    book: () => ({ pose: 'idle', expr: 'happy', view: 'side' }),
    how: m => ({ pose: 'hip', expr: m.i % 2 ? 'surprised' : 'wink' }),
  };
  const pictures = new Map();
  let crew = [], key = '', shape = 'wide', act = 'none', actAt = 0, lastT = 0, now = 0;

  function person(m, a, frame, blink) {
    const id = [m.i, a.pose, a.expr, a.view || '', a.swap || 0, frame, blink ? 1 : 0].join();
    let p = pictures.get(id);
    if (!p) {
      const s = m.s, px = m.px || Math.min(PX, 1.6), own = m.look || PRESETS[m.k].look, from = a.swap ? PRESETS[(m.k + a.swap) % PRESETS.length].look : null, look = Object.assign({}, own);
      if (from) for (const c of CLOTHES) look[c] = from[c];
      const time = a.pose === 'shakelow' ? frame * Math.PI / 2 / 30 : a.pose === 'stir' ? frame * TAU / 6 / 11 : 0;
      p = sheet(124 * s, 122 * s, px, g => drawPerson(g, { x: 62 * s, y: 115 * s, s, view: a.view || 'front', flip: -1, look, pose: a.pose, expr: a.expr, held: a.held, blink, floating: true, outfit: m.outfit || 'bartender' }, time));
      for (const old of pictures.keys()) { if (pictures.size < (TouchUI.phone ? 22 : 44)) break; pictures.delete(old); }
    } else pictures.delete(id);
    pictures.set(id, p);      // the ones not used for longest are first in line to go
    return p;
  }

  // The bar behind the menus, painted once over the whole window. The picture (the crew's floor and counter) keeps its place in it.
  const room = document.getElementById('room');
  function build(home) {
    pictures.clear();
    const r = canvas.getBoundingClientRect(), s = r.width / W, w = window.innerWidth / s, h = window.innerHeight / s, g = room.getContext('2d');
    room.width = Math.round(w * PX); room.height = Math.round(h * PX); g.setTransform(PX, 0, 0, PX, 0, 0);
    View.room(g, VENUES[3], w, H, home ? [] : undefined, r.top / s, h - H - r.top / s);
    // On a wide screen the menu stands on the left, so the crew stands on the right; on an upright one it is above them.
    const order = [0, 4, 1, 6, 3, 2, 7, 5], land = shape === 'land', x0 = W * (shape === 'wide' ? 0.47 : land ? 0.6 : 0.02), n = land ? 4 : 5, step = (W - x0 - (shape === 'tall' ? 26 : 40)) / n, was = crew;
    crew = !home ? [] : order.slice(0, land ? 7 : 8).map((k, i) => {
      const back = i >= n, s = land ? (back ? 3.1 : 3.6) : shape === 'tall' ? (back ? 3.8 : 4.3) : (back ? 2.7 : 3.05);
      return Object.assign(hopper(), was[i] && was[i].k === k ? { pose: was[i].pose } : {}, { k, i, back, s, x: back ? x0 + step * (i - n + 1) : x0 + step * (i + 0.5), foot: back ? (land ? 540 : shape === 'tall' ? 505 : 524) : 700, pose: 'none', due: 0, nextBlink: 1 + hash(i) * 4 });
    }).sort((a, b) => b.back - a.back);
  }

  // Everyone changes what they are doing, in a wave along the bar.
  function perform(name, speed = 300) {
    if (act === name) return;
    act = name; actAt = now;
    for (const m of crew) { m.due = now + (calm() ? 0 : m.x / W * 0.16); if (name !== 'none') hop(m, speed * (0.86 + 0.28 * hash(m.i + 3)), m.x / W * 0.16); }
  }

  function drawCrew(g, t, dt) {
    for (const m of crew) {
      move(m, dt);
      const lift = 1 + m.y / 260;      // the shadow stays on the floor, and shrinks under a jump
      g.fillStyle = 'rgba(96,52,20,0.22)'; g.beginPath(); g.ellipse(m.x, m.foot, 21.6 * m.s * lift, 5 * m.s * lift, 0, 0, TAU); g.fill();
      if (m.due && t >= m.due) { m.doing = act; m.due = 0; }
      const a = ACTS[m.doing || 'none'](m, t - actAt), still = calm();
      if (a.swap !== m.swap) { if (m.swap && a.swap) { m.vs -= 1.8; } m.swap = a.swap; }
      const frame = a.frames && !still ? Math.floor(t * a.rate) % a.frames : 0;
      if (t > m.nextBlink + 0.13) m.nextBlink = t + 1.6 + hash(Math.floor(t * 10) + m.i) * 4;
      const blink = !still && t > m.nextBlink && a.expr !== 'wink', img = person(m, a, frame, blink);
      const k = (1 + (still ? 0 : Math.sin(t * 1.7 + m.i * 1.3) * 0.008)) * (1 + m.sq * 0.55), kx = 1 - m.sq * 0.4, w = 124 * m.s, h = 122 * m.s;
      g.drawImage(img, m.x - w / 2 * kx, m.foot + m.y - 115 * m.s * k, w * kx, h * k);
    }
  }

  // Garnishes thrown in the air when a line is picked, on a sheet of their own in front of the menu.
  let bits = [];
  function burst(x, y) {
    if (calm()) return;
    for (let i = 0; i < 16; i++) { const a = -Math.PI * (0.08 + 0.84 * (i + Math.random()) / 16), v = 420 + Math.random() * 380; bits.push({ x, y, vx: Math.cos(a) * v * 1.25, vy: Math.sin(a) * v, r: Math.random() * TAU, vr: (Math.random() - 0.5) * 12, kind: i % 4, t: 0, s: 0.75 + Math.random() * 0.5 }); }
  }
  function drawBits(el, dt) {
    const c = el.querySelector('.bits'); if (!c || !bits.length) return;
    const g = c.getContext('2d'), s = canvas.clientWidth / W, px = Math.min(1.5, window.devicePixelRatio || 1), r = canvas.getBoundingClientRect(), o = c.getBoundingClientRect();
    fitCanvas(c, o.width, o.height, px); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(s * px, 0, 0, s * px, (r.left - o.left) * px, (r.top - o.top) * px);
    bits = bits.filter(b => (b.t += dt) < 1.1);
    for (const b of bits) {
      b.vy += 1700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
      g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.scale(b.s, b.s); g.globalAlpha = clamp((1.1 - b.t) * 4, 0, 1);
      if (b.kind === 0) citrus(g, 0, 0, 15, '#7cba4c', '#b9dd7a'); else if (b.kind === 1) citrus(g, 0, 0, 16, '#f5a02c', '#ffc25a'); else if (b.kind === 2) cherry(g, 0, 0, 10); else { rr(g, -10, -10, 20, 20, 5); ink(g, 'rgba(235,248,250,0.92)', 2, '#7d9a9c'); }
      g.restore();
    }
  }

  // ——— Frame ———————————————————————————————————————————————————————
  // Three layouts, by the room there is: wide (a computer or tablet), land (a phone on its side), tall (anything upright).
  function layout() {
    const s = canvas.clientWidth / W || 1;
    return window.innerHeight > window.innerWidth ? 'tall' : TouchUI.phone || s < 0.7 ? 'land' : 'wide';
  }
  function fitCanvas(c, w, h, px) { const cw = Math.round(w * px), ch = Math.round(h * px); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } }
  function draw(g, t) {
    const dt = clamp(t - lastT, 0, 0.04), el = ui(), home = el.classList.contains('home'); lastT = now = t;
    shape = home ? layout() : 'wide';
    document.body.classList.toggle('home-tall', layout() === 'tall');      // held upright, the room is along the bottom
    room.hidden = false;
    const k = `${W}|${PX}|${home}|${shape}|${window.innerWidth}|${window.innerHeight}|${canvas.offsetTop}`;
    if (k !== key) { key = k; build(home); act = 'none'; if (home) { const h = el.querySelector('.title'); if (h) h.dataset.shape = shape; } }
    g.clearRect(0, 0, W, H);
    drawCrew(g, t, dt);
    if (home) drawPage(el, t, dt);
  }
  function drawPage(el, t, dt) {
    const c = el.querySelector('.wordmark canvas'); if (!c) return;
    const wide = c.clientWidth; if (!wide) return;
    const px = Math.min(2, (window.devicePixelRatio || 1) * wide / VIEW.w), cut = shape === 'wide' ? 0 : 34, wk = px.toFixed(3);
    if (wordKey !== wk) { wordKey = wk; buildWord(px); }
    fitCanvas(c, VIEW.w, VIEW.h - cut, px);
    const g = c.getContext('2d'); g.setTransform(px, 0, 0, px, 0, -cut * px); g.clearRect(0, 0, VIEW.w, VIEW.h + 10);
    drawWord(g, t, dt);
    drawBits(el, dt);
    for (const it of items) {
      const p = it.canvas, on = it.id === selected ? 1 : 0;
      if (!p || !p.clientWidth) continue;
      const ipx = Math.min(3, window.devicePixelRatio || 1) * p.clientWidth / 72, state = on && !calm() ? 'live' : `${on}|${ipx.toFixed(2)}|${wordKey}`;
      if (state !== 'live' && it.state === state) continue;      // at rest: already drawn
      it.state = state; fitCanvas(p, 72, 72, ipx);
      const q = p.getContext('2d'); q.setTransform(ipx, 0, 0, ipx, 36 * ipx, 36 * ipx); q.clearRect(-36, -36, 72, 72);
      _noK++; PICTURES[it.id](q, state === 'live' ? 1 : 0, state === 'live' ? t - it.since : 0); _noK--;
    }
  }

  // ——— The page ————————————————————————————————————————————————————————
  let items = [], selected = null, leaving = false, talk = '';
  function select(id) {
    if (id === selected || leaving) return;
    selected = id;
    const el = ui().querySelector('.title'); if (!el) return;
    for (const it of items) { it.button.classList.toggle('sel', it.id === id); if (it.id === id) it.since = now; }
    say(id ? items.find(i => i.id === id).says : HELLO);
    perform(id || 'none');
    if (id) Sfx.tick();
  }
  const HELLO = 'Real specs, real guests, five minutes on the clock.';
  function say(words) {
    const b = ui().querySelector('.says'); if (!b || talk === words) return;
    talk = words; b.firstElementChild.textContent = words;
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  }
  function choose(it) {
    if (leaving) return;
    Sfx.unlock();
    if (it.ask && !confirm(it.ask)) return;
    select(it.id);
    if (pick(it.button, it.go)) { act = ''; perform('cheer', 520); jiggle(430); }
  }
  // A button that starts something: it squashes, garnishes fly up, and then it goes. Also used by the pages behind the title.
  function pick(button, go) {
    if (leaving) return false;
    Sfx.unlock(); Sfx.serve();
    if (calm()) { go(); return false; }
    leaving = true;
    button.classList.add('picked'); celebrate(button);
    setTimeout(() => { leaving = false; go(); }, 480);
    return true;
  }
  function celebrate(el) { const r = el.getBoundingClientRect(), c = canvas.getBoundingClientRect(), s = c.width / W; burst((r.left + r.width * 0.55 - c.left) / s, (r.top - c.top) / s + 8); }

  function open() {
    Game.state = 'menu';
    const save = Career.load();
    items = [
      save && { id: 'continue', name: 'Continue career', says: `Welcome back! It's day ${save.day + 1} and you have ${money(save.cash)}.`, go: showHub },
      { id: 'new', name: 'New career', says: 'Start at a dive bar and work your way up.', ask: save && 'Start a new career? Your current career will be erased.', go: () => { Career.fresh(); showHub(); } },
      { id: 'quick', name: 'Quick play', says: `Any bar, ${TouchUI.on ? 'any night. Jump right in!' : '1\u00a0to\u00a04\u00a0players. Jump right in!'}`, go: () => showSetup({ mode: 'quick' }) },
      { id: 'train', name: 'Training', says: 'Specs on every ticket, and very patient guests.', go: () => showSetup({ mode: 'training' }) },
      { id: 'looks', name: 'Dress your bartenders', says: 'Hair, clothes and extras. Give us a new look!', go: () => showCreator(0, showTitle) },
      { id: 'book', name: 'Recipe book', says: `All ${Object.keys(RECIPES).length} drinks, with their specs.`, go: () => showBook(null, showTitle) },
      { id: 'how', name: 'How to play', says: 'First shift? Start here.', go: showHowTo },
    ].filter(Boolean);
    selected = null; leaving = false; talk = HELLO; key = ''; bits = [];
    show(`
    <div class="title" data-page="title" data-shape="${layout()}" style="--n:${items.length}">
      <h1 class="wordmark" aria-label="Bar-Sim"><canvas aria-hidden="true"></canvas></h1>
      <nav class="menu" aria-label="Main menu">${items.map((it, i) => `
        <button id="b-${it.id}" class="line${i ? '' : ' first'}" aria-describedby="d-${it.id}"><span class="plate"><canvas aria-hidden="true"></canvas><span class="name">${it.name}</span></span><span id="d-${it.id}" hidden>${esc(it.says)}</span></button>`).join('')}
      </nav>
      <div class="says" aria-hidden="true"><p>${HELLO}</p></div>
      <div class="corner">
        <button id="b-mute" class="round"></button>
        ${TouchUI.canFullscreen ? '<button id="b-full" class="round" aria-label="Full screen" title="Full screen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button>' : ''}
      </div>
      <p class="foot">Built on the Bar-Shift Academy curriculum</p>
      <canvas class="bits" aria-hidden="true"></canvas>
    </div>`);
    const page = ui().querySelector('.title'), menu = page.querySelector('.menu');
    for (const it of items) {
      const b = it.button = document.getElementById('b-' + it.id); it.canvas = b.querySelector('canvas'); it.state = '';
      b.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') select(it.id); });
      b.addEventListener('focus', () => { if (b.matches(':focus-visible')) select(it.id); });
      b.addEventListener('click', () => choose(it));
    }
    menu.addEventListener('pointerleave', () => { const f = items.find(it => it.button === document.activeElement && it.button.matches(':focus-visible')); select(f ? f.id : null); });
    menu.addEventListener('focusout', e => { if (!menu.contains(e.relatedTarget)) select(null); });
    const mute = document.getElementById('b-mute'), sound = () => {
      const off = Sfx.isMuted(); mute.title = `Sound: ${off ? 'off' : 'on'}`; mute.setAttribute('aria-label', mute.title);
      mute.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="solid" d="M4 9.5h3.5L12 5.5v13l-4.500-4H4z"/><path d="${off ? 'M16 9.500l5 5M21 9.500l-5 5' : 'M15.500 9.500q1.800 2.500 0 5M18.200 7q3.800 5 0 10'}"/></svg>`;
    };
    sound(); mute.addEventListener('click', () => { Sfx.toggleMute(); sound(); Sfx.blip(); });
    const full = document.getElementById('b-full'); if (full) full.addEventListener('click', () => TouchUI.fullscreen());
    // Poke a letter and it hops.
    const mark = page.querySelector('.wordmark canvas'); let over = -1;
    const poke = (e, speed) => { if (!word) return; const r = mark.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * VIEW.w, i = word.letters.findIndex(a => Math.abs(a.x - x) < a.w / 2); if (i !== over || e.type === 'pointerdown') { over = i; if (i >= 0 && LETTERS[i].y === 0) hop(LETTERS[i], speed); } };
    mark.addEventListener('pointermove', e => poke(e, 300)); mark.addEventListener('pointerdown', e => { Sfx.unlock(); Sfx.ice(); poke(e, 560); }); mark.addEventListener('pointerleave', () => { over = -1; });
    // The letters drop in and are poured, the first time only.
    if (!played && !calm()) LETTERS.forEach((l, i) => Object.assign(l, { y: -330 - i * 95, vy: 1, fill: 0, pour: 0, slosh: 0 })); else jiggle(260);
    played = true;
  }

  // Up and down walk the menu.
  document.addEventListener('keydown', e => {
    if (!ui().classList.contains('home') || !items.length || leaving) return;
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!step) return;
    e.preventDefault();
    const i = items.findIndex(it => it.button === document.activeElement), from = i < 0 ? items.findIndex(it => it.id === selected) : i;
    const to = items[from < 0 ? (step > 0 ? 0 : items.length - 1) : (from + step + items.length) % items.length];
    to.button.focus(); select(to.id);
  });

  const art = { INKY, PICTURES, citrus, cherry, sheet, calm, hopper, hop, move, person, drawBits };
  return { open, draw, pick, celebrate, art, refresh() { key = wordKey = ''; }, get state() { return { selected, shape, act, pictures: pictures.size, leaving }; } };
})();
const showTitle = () => Title.open();
