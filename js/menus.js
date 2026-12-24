// Bar-Sim — what every menu behind the title screen shares with it: headings in the title's lettering, little pictures that wake up
// when you point at them, and one of the crew looking over the top of the page with something to say. js/ui.js fills the pages in.
'use strict';

const Menus = (() => {
  const A = Title.art, TAU = Math.PI * 2, LINE = A.INKY;
  const DRINKS = ['#e4553f', '#f4913a', '#f2bd35', '#5db184', '#4fa9c4', '#e2709a'];
  const alive = c => document.body.contains(c);
  const dpr = () => Math.min(2.5, window.devicePixelRatio || 1);
  let now = 0, fonts = 0;

  // A page: heading on the wall, the paper with its contents (the only part that scrolls), and the buttons underneath.
  function page({ id, title, says = '', host = true, body, foot = '', extra = '', cls = '' }) {
    return `<div class="screen ${cls}" data-page="${id}">
      <header class="top"><h1>${esc(title)}</h1>${extra}${host ? `<div class="host" aria-hidden="true"><div class="says"><p>${esc(says)}</p></div><canvas></canvas></div>` : ''}</header>
      <div class="sheet" tabindex="0" role="region" aria-label="${esc(title)}">${body}</div>
      <div class="row">${foot}</div>
    </div>`;
  }

  // ——— Headings ——————————————————————————————————————————————————————————
  // The same letters as the title: a glass each, two thirds full. Drawn once, then only again while they hop.
  let heads = [];
  // The width a heading may take: its own where it shares a line with something (the wardrobe), else the page's.
  const spaceFor = el => (getComputedStyle(el).flexGrow === '0' ? el.parentElement : el).clientWidth;
  function buildHead(h) {
    const m = document.createElement('canvas').getContext('2d'), room = spaceFor(h.el) - 6, px = dpr();
    let S = parseFloat(getComputedStyle(h.el).fontSize);
    const lay = () => { m.font = `900 ${S}px ${FONT}`; let x = S * 0.24; h.at = [...h.text].map(ch => { const w = ch === ' ' ? S * 0.27 : m.measureText(ch).width + S * 0.035, a = { ch, x: x + w / 2, w }; x += w; return a; }); return x + S * 0.24; };
    let wide = lay(); if (wide > room) { S *= room / wide; wide = lay(); }
    const pad = S * 0.26, bh = S * 1.5, by = S * 0.98, high = S * 1.72;
    let n = 0;
    h.at = h.at.filter(a => a.ch !== ' ');
    h.at.forEach((a, i) => {
      const drink = DRINKS[n++ % DRINKS.length], bw = a.w + pad * 2, box = m.measureText(a.ch), top = by - box.actualBoundingBoxAscent, bottom = by + box.actualBoundingBoxDescent;
      const ready = g => { g.font = `900 ${S}px ${FONT}`; g.lineJoin = 'round'; g.textAlign = 'center'; }, mid = bw / 2;
      const edge = (g, w, color, dy) => { g.lineWidth = w; g.strokeStyle = color; g.strokeText(a.ch, mid, by + dy); };
      const face = A.sheet(bw, bh, px, g => {
        ready(g); g.fillStyle = '#fff3da'; g.fillText(a.ch, mid, by); g.globalCompositeOperation = 'source-atop';
        const y = bottom + 1 - (bottom - top) * 0.64, pool = (dy, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(0, bh); for (let x = 0; x <= bw + 2; x += 2) g.lineTo(x, y + dy + Math.sin(x * 9 / S + i) * S * 0.022); g.lineTo(bw + 2, bh); g.fill(); };
        pool(-S * 0.03, shade(drink, 0.16)); pool(S * 0.015, drink);
      });
      const light = A.sheet(bw, bh, px, g => { ready(g); g.fillStyle = '#fff'; g.fillText(a.ch, mid, by); g.globalCompositeOperation = 'destination-out'; g.fillText(a.ch, mid + S * 0.025, by + S * 0.03); });
      a.halo = A.sheet(bw, bh, px, g => { ready(g); g.shadowColor = 'rgba(92,46,18,0.35)'; g.shadowBlur = S * 0.05 * px; g.shadowOffsetY = S * 0.035 * px; edge(g, S * 0.27, '#fffaf0', S * 0.03); });
      a.body = A.sheet(bw, bh, px, g => { ready(g); const deep = Math.max(2, Math.round(S * 0.055)); for (let d = deep; d >= 0; d--) edge(g, S * 0.15, d ? '#7c3a22' : LINE, d); g.drawImage(face, 0, 0, bw, bh); g.globalAlpha = 0.7; g.drawImage(light, 0, 0, bw, bh); });
      Object.assign(a, { bw, rot: (i % 2 ? 1 : -1) * (0.02 + 0.03 * hash(i + 4)), dy: (hash(i + 11) - 0.5) * S * 0.07 }, a.vy == null ? A.hopper() : {});
    });
    Object.assign(h, { S, wide, high, bh, by, px });
    const c = h.canvas; c.width = Math.ceil(wide * px); c.height = Math.ceil(high * px); c.style.width = wide + 'px'; c.style.height = high + 'px';
  }
  function drawHeading(h, dt) {
    const g = h.canvas.getContext('2d'); g.setTransform(h.px, 0, 0, h.px, 0, 0); g.clearRect(0, 0, h.wide, h.high);
    for (const a of h.at) A.move(a, dt);
    const each = pic => { for (const a of h.at) { g.save(); g.translate(a.x, h.high - h.bh + h.by + a.dy + a.y); g.rotate(a.rot); g.scale(1 - a.sq * 0.8, 1 + a.sq); g.drawImage(a[pic], -a.bw / 2, -h.by, a.bw, h.bh); g.restore(); } };
    each('halo'); each('body');
  }
  const hopHead = h => { h.busy = now + 1.8; h.at.forEach((a, i) => A.hop(a, h.S * 4.6, i * 0.03)); };

  // ——— Little pictures ———————————————————————————————————————————————————————
  // Like the ones on the title: drawn around (0, 0) in a 72-unit box; on: awake or not, t: seconds since it woke.
  const wag = (t, speed, fade) => Math.sin(t * speed) * Math.exp(-t * fade);
  const bar = (g, x, y, w, h, r, fill, lw = 2.4) => { rr(g, x, y, w, h, r); ink(g, fill, lw, LINE); };
  const GLASS = { shot: 2.3, rocks: 1.9, highball: 1.34, coupe: 1.62, martini: 1.55, flute: 1.36, wine: 1.5, mule: 1.75 };
  function drink(g, id, on, t) {
    const r = RECIPES[id], type = r.glasses[0], sum = r.ings.reduce((s, i) => s + i.amt, 0), k = GLASSES[type].cap * 0.84 / sum * (on ? clamp(t * 1.9, 0.12, 1) : 1), contents = {};
    for (const i of r.ings) contents[i.id] = i.amt * k;
    drawVessel(g, { kind: 'glass', type, contents, ice: r.ice === true || (r.ice === 'any' && type === 'rocks'), garnish: r.garnish.map(x => x[0]), method: r.methods[0] }, 0, 29, GLASS[type] || 1.4, t, on * wag(t, 11, 2.6) * 0.16);
  }
  const cube = (g, x, y, s, r) => { g.save(); g.translate(x, y); g.rotate(r); rr(g, -s, -s, s * 2, s * 2, s * 0.45); ink(g, '#e3f3f4', 2.4, '#5d8488'); g.fillStyle = '#fff'; g.fillRect(-s * 0.55, -s * 0.55, s * 0.4, s * 0.85); g.restore(); };
  const bottle = (g, x, color, label, tip) => {
    g.save(); g.translate(x, 28); g.rotate(tip);
    paint(g, 'M -4,-55 L 4,-55 L 4,-41 C 5,-36 11,-35 11,-28 L 11,-3 Q 11,0 8,0 L -8,0 Q -11,0 -11,-3 L -11,-28 C -11,-35 -5,-36 -4,-41 Z', color, 2.4, LINE);
    rr(g, -5.5, -59, 11, 7, 2); ink(g, '#54291a', 1); rr(g, -8.5, -24, 17, 14, 2); ink(g, label, 1.2, LINE); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(-8, -32, 2.6, 7); g.restore();
  };
  const PICS = {
    // Work a shift, gear shop, certifications
    shop(g, on, t) {
      g.save(); g.translate(2, -26); g.rotate(0.12 + on * (0.4 * wag(t, 7, 1) + 0.05 * Math.sin(t * 3))); pen(g, 'M 0,0 Q 7,-8 2,-9', LINE, 2.4);
      paint(g, 'M -8,-4 L 8,-4 L 21,12 L 21,48 Q 21,52 17,52 L -17,52 Q -21,52 -21,48 L -21,12 Z', '#f9c45c', 2.6, LINE); dot(g, 0, 5, 4, '#6b3a22');
      g.font = `900 32px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#a93522'; g.fillText('$', 0, 32); g.restore();
    },
    certs(g, on, t) {
      g.save(); g.rotate(-0.05 + on * wag(t, 9, 2.5) * 0.12); bar(g, -29, -23, 58, 41, 5, '#fffaf0', 2.6); rr(g, -24, -18, 48, 31, 3); ink(g, null, 1.6, '#e0b45c');
      for (const [y, w] of [[-10, 24], [-3, 32], [4, 16]]) pen(g, `M ${-w / 2 - 3},${y} L ${w / 2 - 3},${y}`, '#c9a57c', 2.8);
      const s = 1 + on * Math.max(0, wag(t, 8, 3)) * 0.5; g.translate(17, 12); g.scale(s, s); paint(g, 'M -6,5 L -9,20 L -3,16 L 0,21 L 3,16 L 9,20 L 6,5 Z', '#bb3f2b', 2, LINE); paint(g, disc(0, 0, 10), '#f9c45c', 2.4, LINE); dot(g, 0, 0, 5, '#fff3c9'); g.restore();
    },
    // The gear
    shoes(g, on, t) { const s = on * Math.sin(t * 9) * Math.exp(-t * 0.6); g.save(); g.translate(0, 2 - Math.abs(s) * 7); g.rotate(s * 0.14); g.scale(1.1, 1.1); drawOption(g, 'shoes', 'redsneaks', PRESETS[0].look); g.restore(); },
    tins(g, on, t) { A.PICTURES.quick(g, on, t); },
    spoon(g, on, t) {
      g.save(); g.translate(0, 27); drawVessel(g, { kind: 'mixglass', contents: { rye: 5, sweet_vermouth: 4 }, ice: true, stirring: on > 0, garnish: [] }, 0, 0, 1.5, t); g.restore();
      const x = on ? Math.cos(t * 9) * 8 : 6; g.save(); g.translate(x * 0.4, -14); g.rotate(x * 0.022); pen(g, 'M 0,-20 L 0,24', LINE, 5.4); pen(g, 'M 0,-20 L 0,24', '#e2ddd4', 2.4); paint(g, disc(0, -20, 4.5), '#bb3f2b', 2, LINE); g.restore();
    },
    cardio(g, on, t) {
      g.save(); g.rotate(on * wag(t, 40, 3) * 0.12); bar(g, -5, -32, 10, 10, 2, '#cdc7be'); g.save(); g.rotate(0.7); bar(g, -3.5, -29, 7, 8, 2, '#bb3f2b'); g.restore();
      paint(g, disc(0, 4, 25), '#f4913a', 2.8, LINE); paint(g, disc(0, 4, 18.5), '#fffaf0', 2, LINE); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; dot(g, Math.cos(a) * 14.5, 4 + Math.sin(a) * 14.5, i % 3 ? 1.1 : 2, '#8a5a38'); }
      g.translate(0, 4); g.rotate(0.6 + (on ? t * 5 : 0)); pen(g, 'M 0,4 L 0,-12', '#bb3f2b', 3.4); g.restore(); dot(g, 0, 4, 3, LINE);
    },
    charm(g, on, t) {
      const r = on * Math.sin(t * 26) * Math.exp(-(t % 1.3) * 3); g.save(); g.translate(0, 18); g.rotate(r * 0.16); paint(g, disc(0, -31, 4.6), '#e9a93a', 2.4, LINE);
      paint(g, 'M -25,0 C -25,-36 25,-36 25,0 Z', '#f9c45c', 2.8, LINE); pen(g, 'M -16,-7 C -15,-17 -9,-21 -4,-22', '#fff3c9', 4); g.restore(); bar(g, -29, 16, 58, 9, 4, '#8a5433');
      if (on) for (const s of [-1, 1]) pen(g, `M ${s * 28},${-14} Q ${s * 33},${-7} ${s * 30},0`, `rgba(107,58,34,${Math.abs(r)})`, 3);
    },
    cart(g, on, t) {
      const x = on * Math.sin(t * 4) * 5; g.save(); g.translate(x, -Math.abs(on * Math.sin(t * 16)) * 1.4); pen(g, 'M 24,14 L 24,-22 L 31,-26', LINE, 6); pen(g, 'M 24,14 L 24,-22 L 31,-26', '#cdc7be', 2.8);
      bar(g, -25, -8, 23, 20, 3, '#c98d56'); pen(g, 'M -25,2 L -2,2', '#8a5433', 2); bar(g, -1, -4, 21, 16, 3, '#e3a96a'); bar(g, -19, -26, 20, 18, 3, '#d99b5e'); cube(g, 9, -10, 5, 0.3); bar(g, -29, 12, 56, 7, 3, '#5db184'); g.restore();
      for (const w of [-18, 15]) { g.save(); g.translate(w + x, 24); g.rotate(x * 0.3); paint(g, disc(0, 0, 6.5), '#54402f', 2.2, LINE); pen(g, 'M -3,0 L 3,0', '#cdb79c', 2.4); g.restore(); }
    },
    // How to play
    well(g, on, t) { bottle(g, -13, '#f2bd35', '#fff3da', on * wag(t, 10, 2) * -0.2); bottle(g, 14, '#5db184', '#fff3da', on * wag(t, 10, 2) * 0.2); },
    rail(g, on, t) {
      const h = on ? Math.abs(Math.sin(t * 6)) * 7 * Math.exp(-t * 0.7) : 0; bar(g, -32, 16, 64, 12, 4, '#54402f'); for (let i = 0; i < 7; i++) dot(g, -24 + i * 8, 22, 1.6, '#8a7462');
      drawVessel(g, { kind: 'tin', contents: {}, garnish: [] }, -13, 18 - h, 1.25); drawVessel(g, { kind: 'mixglass', contents: { rye: 4, sweet_vermouth: 3 }, garnish: [] }, 14, 18 - (on ? 7 * Math.exp(-t * 0.7) * Math.abs(Math.cos(t * 6)) : 0), 1.25);
    },
    ice(g, on, t) { const h = i => (on ? Math.abs(Math.sin(t * 6 + i)) * 9 * Math.exp(-t * 0.6) : 0); cube(g, -13, 13 - h(0), 13, -0.12); cube(g, 15, 14 - h(1), 12, 0.2); cube(g, 1, -11 - h(2) * 1.3, 12.5, 0.1); },
    garnish(g, on, t) { A.citrus(g, -10, 7, 20, '#7cba4c', '#b9dd7a', on * t * 2.4); g.save(); g.translate(0, on ? -Math.abs(Math.sin(t * 6)) * 6 : 0); A.cherry(g, 17, 10, 12); g.restore(); },
    pos(g, on, t) {
      g.save(); g.rotate(-0.04 + on * wag(t, 12, 4) * 0.08); bar(g, -13, 16, 26, 11, 3, '#bb3f2b'); bar(g, -30, -27, 60, 44, 8, '#6d5a4c', 2.6); bar(g, -24, -21, 48, 32, 4, '#cfe9d6', 1.8);
      const lit = on ? Math.floor(t * 6) % 6 : -1; for (let i = 0; i < 6; i++) { rr(g, -20 + (i % 3) * 14, -17 + Math.floor(i / 3) * 13, 11, 10, 2.5); g.fillStyle = i === lit ? '#fffaf0' : ['#5db184', '#f4913a', '#5db184', '#f9c45c', '#5db184', '#5db184'][i]; g.fill(); } g.restore();
    },
    score(g, on, t) {
      paint(g, 'M -20,-14 L 20,-14 L 18,26 Q 0,31 -18,26 Z', 'rgba(222,240,238,0.95)', 2.6, LINE); g.save(); g.beginPath(); g.rect(-19, 4, 38, 30); g.clip(); for (let i = 0; i < 9; i++) paint(g, disc(-13 + (i % 4) * 8.5, 22 - Math.floor(i / 4) * 7, 6, 4.4), '#f9c45c', 1.6, '#a8641f'); g.restore();
      bar(g, -23, -19, 46, 7, 3, '#cdc7be'); const p = on ? (t * 1.4) % 1 : 0.35, y = -40 + p * 28; g.save(); g.beginPath(); g.rect(-36, -36, 72, 17.5); g.clip(); paint(g, disc(0, y, 8, 8 - 3 * Math.abs(Math.sin(p * 6))), '#f9c45c', 2.2, LINE); g.restore();
    },
    barback(g, on, t) { g.save(); g.translate(0, 9); g.rotate(on * wag(t, 8, 1.4) * 0.16); g.scale(1.02, 1.02); faceOf(g, AI_BARBACK_LOOK, on ? 'happy' : 'neutral'); g.restore(); },
    pads(g, on, t) {
      g.save(); g.rotate(on * wag(t, 30, 2.5) * 0.1); paint(g, 'M -18,-15 L 18,-15 C 28,-15 31,-4 32,8 C 33,20 23,22 17,13 L 13,8 L -13,8 L -17,13 C -23,22 -33,20 -32,8 C -31,-4 -28,-15 -18,-15 Z', '#4fa9c4', 2.6, LINE);
      pen(g, 'M -20,-3 L -10,-3 M -15,-8 L -15,2', '#fffaf0', 4.4); for (const [x, y, c] of [[15, -8, '#f9c45c'], [20, -3, '#e4553f'], [10, -3, '#5db184'], [15, 2, '#f2a7a0']]) { dot(g, x, y, 3, c); } g.restore();
    },
    keys(g, on, t) { ['W', 'A', 'S', 'D'].forEach((k, i) => { const x = i ? (i - 2) * 21 : 0, y = i ? 11 : -11, d = on && Math.floor(t * 5) % 4 === i ? 3 : 0; bar(g, x - 9.5, y - 6, 19, 19, 5, '#c98d56'); bar(g, x - 9.5, y - 10 + d, 19, 18, 5, '#fffaf0'); g.font = `900 12px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = LINE; g.fillText(k, x, y + d); }); },
    phone(g, on, t) { g.save(); g.rotate(on * wag(t, 9, 2) * 0.15); bar(g, -31, -17, 62, 36, 8, '#54402f', 2.6); bar(g, -24, -12, 48, 26, 3, '#fbe3bb', 1.4); const p = on ? (t * 1.5) % 1 : 0.3; g.lineWidth = 2.6; g.strokeStyle = `rgba(187,63,43,${1 - p})`; g.beginPath(); g.arc(4, 1, 4 + p * 9, 0, TAU); g.stroke(); dot(g, 4, 1, 4, '#bb3f2b'); g.restore(); },
  };
  const faceOf = (g, look, expr) => drawHead(g, { look: Object.assign({}, NO_EXTRAS, look, { skinColor: optColor('skin', look.skin) }), expr }, 'front', 0);
  const picture = (name, on, t, g) => (name.startsWith('drink:') ? drink(g, name.slice(6), on, t) : (PICS[name] || A.PICTURES[name])(g, on, t));
  const pic = name => `<canvas class="pic" data-pic="${name}" aria-hidden="true"></canvas>`;
  let pics = [];
  function drawPics() {
    pics = pics.filter(p => alive(p.canvas));
    for (const p of pics) {
      const w = p.canvas.clientWidth; if (!w) continue;
      const on = !A.calm() && (p.over || now < p.until) ? 1 : 0, px = dpr() * w / 72, state = on ? 'live' : `${px.toFixed(2)}|${fonts}`;
      if (!on && p.state === state) continue;
      p.state = state; const n = Math.round(w * dpr()); if (p.canvas.width !== n) p.canvas.width = p.canvas.height = n;
      const g = p.canvas.getContext('2d'); g.setTransform(px, 0, 0, px, 36 * px, 36 * px); g.clearRect(-36, -36, 72, 72);
      _noK++; try { picture(p.name, on, on ? now - p.since : 0, g); } finally { _noK--; }
    }
  }

  // ——— People ———————————————————————————————————————————————————————————
  // Someone standing on a page. s: size, foot: how far down the canvas their feet are (further than it is high: they look over an edge).
  const DO = {
    hip: { pose: 'hip', expr: 'happy' }, idle: { pose: 'idle', expr: 'happy' }, calm: { pose: 'idle', expr: 'neutral' }, cheer: { pose: 'cheer', expr: 'happy' }, wink: { pose: 'hip', expr: 'wink' },
    wow: { pose: 'cheer', expr: 'surprised' }, sad: { pose: 'idle', expr: 'frustrated' },
  };
  let people = [], host = null;
  function person(canvas, look, { s = 1.9, foot, outfit = 'bartender', act = 'hip' } = {}) {
    const p = Object.assign(A.hopper(), { canvas, look, i: outfit + JSON.stringify(look), s, foot, outfit, act, act0: act, until: 0, nextBlink: now + 1 + Math.random() * 3 });
    people.push(p); return p;
  }
  const perform = (p, act, secs = 0.8, speed = 280) => { if (!p) return; p.act = act; p.until = now + secs; A.hop(p, speed); };
  function drawPeople(dt) {
    people = people.filter(p => alive(p.canvas));
    for (const p of people) {
      const w = p.canvas.clientWidth, h = p.canvas.clientHeight; if (!w) continue;
      A.move(p, dt);
      if (p.until && now > p.until) { p.act = p.act0; p.until = 0; }
      if (now > p.nextBlink + 0.13) p.nextBlink = now + 1.6 + Math.random() * 4;
      const a = DO[p.act], still = A.calm(), blink = !still && now > p.nextBlink && a.expr !== 'wink', px = dpr(), cw = Math.round(w * px), ch = Math.round(h * px);
      p.px = px * 1.5; if (p.canvas.width !== cw || p.canvas.height !== ch) { p.canvas.width = cw; p.canvas.height = ch; }
      const g = p.canvas.getContext('2d'), k = (1 + (still ? 0 : Math.sin(now * 1.7 + p.s) * 0.008)) * (1 + p.sq * 0.55), kx = 1 - p.sq * 0.4, W1 = 124 * p.s, H1 = 122 * p.s;
      g.setTransform(px, 0, 0, px, 0, 0); g.clearRect(0, 0, w, h); g.drawImage(A.person(p, a, 0, blink), w / 2 - W1 / 2 * kx, p.foot + p.y - 115 * p.s * k, W1 * kx, H1 * k);
    }
  }
  // Who looks over the page: a look, and what they do (DO).
  function setHost(look, act = 'hip') {
    const c = ui().querySelector('.host canvas'); if (!c) { host = null; return; }
    const same = host && host.canvas === c; if (same) people = people.filter(p => p !== host);
    host = person(c, look, { s: 1.75, foot: 206, act }); if (same) { host.y = 60; perform(host, 'cheer', 0.7, 520); }
  }
  function say(words, act) {
    const b = ui().querySelector('.host .says'); if (!b) return;
    if (b.firstElementChild.textContent !== words) { b.firstElementChild.textContent = words; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
    if (act) perform(host, act);
  }

  // ——— Putting a page to life ————————————————————————————————————————————————————
  function mount(root) {
    root.querySelectorAll('h1:not(.wordmark)').forEach(el => {
      if (el.firstElementChild) return;
      const text = el.textContent.trim(), canvas = document.createElement('canvas'); el.setAttribute('aria-label', text); el.textContent = ''; canvas.setAttribute('aria-hidden', 'true'); el.append(canvas);
      heads.push({ el, canvas, text, key: '', hello: true });
    });
    root.querySelectorAll('canvas[data-pic]').forEach(canvas => {
      if (pics.some(p => p.canvas === canvas)) return;
      const p = { canvas, name: canvas.dataset.pic, over: false, since: 0, until: 0, state: '' }, own = canvas.closest('button, label, .recipe, .card, .step') || canvas; pics.push(p);
      const wake = () => { if (!p.over && now >= p.until) p.since = now; };
      own.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') { wake(); p.over = true; } }); own.addEventListener('pointerleave', () => { p.over = false; });
      own.addEventListener('focus', () => { if (own.matches(':focus-visible')) { wake(); p.over = true; } }); own.addEventListener('blur', () => { p.over = false; });
      own.addEventListener('click', () => { wake(); p.until = now + 1.5; });
    });
  }
  // The picture on the tab or page that was just opened moves for a moment.
  const wake = el => { for (const p of pics) if (el && el.contains(p.canvas)) { p.since = now; p.until = now + 1.5; } };

  function frame(t, dt) {
    now = t;
    heads = heads.filter(h => alive(h.canvas));
    for (const h of heads) {
      const k = `${spaceFor(h.el)}|${dpr()}|${fonts}|${getComputedStyle(h.el).fontSize}`;
      if (!h.el.parentElement.clientWidth) continue;
      if (h.key !== k) { h.key = k; buildHead(h); if (h.hello) { h.hello = false; hopHead(h); } h.fresh = true; }
      if (h.fresh || now < h.busy) { h.fresh = false; drawHeading(h, Math.min(dt, 0.04)); }
    }
    drawPics(); drawPeople(Math.min(dt, 0.04));
    if (!ui().classList.contains('home')) A.drawBits(ui(), dt);
  }

  // Anything pressed on a page squashes and springs back.
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.screen button, .screen label'); if (!b || b.disabled || (b.matches('label') && e.target.matches('input') === false && b.querySelector('input'))) return;      // a label sends a second click from its input
    b.classList.remove('boing'); void b.offsetWidth; b.classList.add('boing');
  });
  document.addEventListener('animationend', e => { if (e.animationName === 'boing') e.target.classList.remove('boing'); });

  return { page, pic, mount, frame, person, perform, setHost, say, wake, get host() { return host; }, refresh() { fonts++; } };
})();
