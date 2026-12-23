// Bar-Sim — the game view, drawn flat in 2D. Gameplay lives in shift.js in layout units; this file decides where that lands on
// the canvas and draws it. It is built to be light on a phone:
//   · #bg is painted once per shift (the room and the bar). A station on it is repainted only when something about it changes.
//   · #game, on top, is redrawn every frame, but people, order tickets, name tags, drink lists and the scoreboard are kept as
//     ready-made pictures (sprites) and only redrawn when they look different. Most frames just stamp about 25 pictures.
'use strict';

const View = (() => {
  const TAU = Math.PI * 2;
  const STEEL = '#e2dace', WOOD = '#a56a40';
  let G = null, builtFor = null, builtKey = '', lastTime = 0;
  const bgEl = document.getElementById('bg'), bg = bgEl.getContext('2d', { alpha: false });
  const base = document.createElement('canvas');       // the bar with its stations left out: what a repaint starts from
  let stationKeys = new Map(), people = new Map();
  const layers = new Map(), stamps = new Map();
  const stats = { sprites: 0, stations: 0, layers: 0 };

  const isBack = s => s.y >= LANE_Y1 && s.type !== 'counter';
  const isWell = s => s.y >= WELL_Y0 && s.y + s.h <= LANE_Y0;
  const seatOf = (S, i) => S.stations.find(s => s.type === 'mat' && s.seat === i);

  // ——— Where things are on the canvas ————————————————————————————————————
  // Left to right is a plain scale. Top to bottom goes band by band (guests, bar top, wells, work lane, back bar), so each band
  // gets the height it needs on a wide phone as well as on a computer.
  const LAY = [BAR_Y0, WELL_Y0, LANE_Y0, LANE_Y1, BACK_Y1];
  function geometry(S) {
    const c = S.compact, k = K(), gutter = c ? TouchUI.gutter : 0;
    const room = c ? 42 * k : (S.cfg.mode === 'training' ? 122 : 58) * k;             // the order tickets, under the scoreboard
    const top = hudHeight() + room, h = H - top;
    const share = c ? [0.205, 0.115, 0.2, 0.27, 0.185] : [0.17, 0.115, 0.185, 0.27, 0.2];
    const b = []; let y = top;
    for (const f of share) { y += h * f; b.push(y); }
    const z = (W - gutter - 12) / (FLOOR.x1 - FLOOR.x0 + 120 + (c ? 4 : -12));
    const cx = (W - gutter) / 2, ps = h * share[0] / 73;
    return { c, z, cx, b, ps, headTop: top, cut: b[0], a: c ? 1.5 : 1, lh: 14 * k };
  }
  const X = x => G.cx + (x - 640) * G.z;
  function Y(y) {
    const b = G.b;
    if (y <= LAY[0]) return b[0] - (LAY[0] - y) * G.z;
    for (let i = 1; i < 5; i++) if (y <= LAY[i]) return b[i - 1] + (y - LAY[i - 1]) / (LAY[i] - LAY[i - 1]) * (b[i] - b[i - 1]);
    return b[4] + (y - LAY[4]) * G.z;
  }
  const rectOf = s => ({ x: X(s.x), y: Y(s.y), w: s.w * G.z, h: Y(s.y + s.h) - Y(s.y) });

  // ——— Pictures kept between frames ——————————————————————————————————————
  function sized(cv, w, h) { w = Math.max(1, Math.ceil(w)); h = Math.max(1, Math.ceil(h)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; return true; } return false; }
  // One picture per id, redrawn only when its key changes. draw() paints in canvas units, in the box x, y, w, h; the picture is
  // stamped back where it was drawn, moved by dx, dy.
  function layer(ctx, id, key, x, y, w, h, draw, dx = 0, dy = 0) {
    let l = layers.get(id);
    if (!l) layers.set(id, l = { c: document.createElement('canvas'), key: null });
    key = `${key}|${PX}|${x.toFixed(1)},${y.toFixed(1)},${w.toFixed(1)},${h.toFixed(1)}`;
    if (l.key !== key) {
      l.key = key; stats.layers++;
      const g = l.c.getContext('2d');
      if (!sized(l.c, w * PX, h * PX)) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, l.c.width, l.c.height); }
      g.setTransform(PX, 0, 0, PX, -x * PX, -y * PX);
      draw(g);
    }
    ctx.drawImage(l.c, x + dx, y + dy, l.c.width / PX, l.c.height / PX);
  }

  // ——— The room and the bar ————————————————————————————————————————————
  // A rounded block of furniture, painted like the people: flat colour, soft lower edge, outline in its own darker tone.
  const box = (x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); const p = new Path2D(); p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); return p; };
  function slab(g, x, y, w, h, r, fill, lw = 1.8, line) { const a = G.a; g.save(); g.scale(a, a); paint(g, box(x / a, y / a, w / a, h / a, r / a), fill, lw, line); g.restore(); }
  const plate = (g, x, y, w, h, r, fill = STEEL) => slab(g, x, y, w, h, r, fill, 2);
  const line = (g, y) => { g.fillStyle = INK; g.fillRect(0, y - 1.3 * G.a, W, 2.6 * G.a); };

  // Each bar's own wall. Also drawn on the bar's card in the menus.
  function wallArt(g, P, x, y, w, h, a) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.scale(a, a); w /= a; h /= a;
    g.fillStyle = P.wall; g.fillRect(0, 0, w, h);
    if (P.art === 'brick') {
      for (let r = 0; r * 15 < h; r++) for (let c = -1; c * 38 < w + 38; c++) { const v = hash(r * 31 + c * 7); g.fillStyle = shade(P.wall, v * 0.09 - 0.055); g.fill(box(c * 38 + (r % 2) * 19 + 1.2, r * 15 + 1.2, 35.6, 12.6, 3)); }
    } else if (P.art === 'bunting') {
      g.fillStyle = shade(P.wall, 0.035); for (let i = 0; i < w; i += 64) g.fillRect(i, 0, 32, h);
      const cols = ['#d9503c', '#4f9f92', '#fbe6c4', '#f6bd3c', '#ee7d78'];
      for (let row = 0; row < 2; row++) { const y0 = 12 + row * 46, span = 210; for (let s = -1; s * span < w; s++) { const x0 = s * span + row * 90; g.strokeStyle = '#8a5a38'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + span / 2, y0 + 26, x0 + span, y0); g.stroke();
        for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6, px = x0 + span * t, py = y0 + 26 * 2 * t * (1 - t), p = new Path2D(`M ${px - 13},${py} L ${px + 13},${py} L ${px + 13},${py + 20} l -4.3,5 l -4.3,-5 l -4.4,5 l -4.3,-5 l -4.4,5 l -4.3,-5 Z`), c = cols[(i + s + row + 10) % 5]; paint(g, p, c, 1.3); dot(g, px, py + 10, 3, shade(c, -0.12)); dot(g, px - 7, py + 6, 1.4, shade(c, -0.12)); dot(g, px + 7, py + 6, 1.4, shade(c, -0.12)); } } }
    } else if (P.art === 'palms') {
      g.fillStyle = shade(P.wall, -0.035); for (let i = 0; i < w; i += 26) g.fillRect(i, 0, 1.6, h);
      const frond = (fx, fy, rot, s, c) => { g.save(); g.translate(fx, fy); g.rotate(rot); g.scale(s, s); for (let i = 0; i < 9; i++) for (const m of [-1, 1]) { g.save(); g.translate(12 + i * 9, 0); g.rotate(m * (1.15 - i * 0.07)); paint(g, `M 0,0 Q ${15 - i * 0.6},-5 ${32 - i * 2},0 Q ${15 - i * 0.6},5 0,0 Z`, c, 1.1); g.restore(); } pen(g, 'M 0,0 L 96,0', lineOf(c), 2.4); g.restore(); };
      for (let i = 0; i * 250 < w + 250; i++) { const bx = i * 250 - 40; frond(bx, -8, 0.5, 1, '#5f9a5b'); frond(bx + 20, -10, 1.15, 0.95, '#79ad63'); frond(bx + 60, -8, 2.3, 1, '#4e8a58'); }
      for (let i = 0; i * 250 < w; i++) flower(g, i * 250 + 128, 34, 13, i % 2 ? '#f6c548' : '#ee6455', '#d9792a', 1.4);
    } else if (P.art === 'awning') {
      g.fillStyle = shade(P.wall, -0.03); for (let i = 0; i < w; i += 90) g.fillRect(i, 0, 45, h);
      for (let i = 0; i * 34 < w; i++) paint(g, `M ${i * 34},-6 L ${i * 34 + 34},-6 L ${i * 34 + 34},34 Q ${i * 34 + 17},52 ${i * 34},34 Z`, i % 2 ? '#fff6e4' : '#d9604a', 1.5, '#8f3f2c');
    } else if (P.art === 'frames') {
      g.fillStyle = shade(P.wall, -0.03); for (let i = 0; i < w; i += 36) g.fillRect(i, 0, 18, h);
      g.fillStyle = shade(P.wall, 0.05); for (let r = 0; r * 26 < h; r++) for (let i = 0; i * 36 < w; i++) { const cx = i * 36 + 27, cy = r * 26 + (i % 2) * 13 + 6; g.beginPath(); g.moveTo(cx, cy - 6); g.quadraticCurveTo(cx + 6, cy, cx, cy + 6); g.quadraticCurveTo(cx - 6, cy, cx, cy - 6); g.fill(); }
      for (let i = 0; i * 230 < w; i++) { const cx = i * 230 + 115, cy = Math.min(48, h * 0.42); paint(g, disc(cx, cy, 25, 30), '#e0aa3a', 1.8); paint(g, disc(cx, cy, 19, 24), i % 2 ? '#f3dfb8' : '#c9dcc4', 1.4); if (i % 2) { paint(g, `M ${cx - 10},${cy - 9} L ${cx + 10},${cy - 9} L ${cx},${cy + 3} Z`, '#e8776a', 1.3); pen(g, `M ${cx},${cy + 3} L ${cx},${cy + 13} M ${cx - 6},${cy + 13} L ${cx + 6},${cy + 13}`, '#6a3a22', 1.7); } else { paint(g, disc(cx, cy + 3, 8.6, 7.6), '#f5ae6e', 1.3); dot(g, cx - 3, cy + 3, 1.1, '#3a2015'); dot(g, cx + 3, cy + 3, 1.1, '#3a2015'); pen(g, `M ${cx - 4},${cy + 7.6} Q ${cx},${cy + 5} ${cx + 4},${cy + 7.6}`, '#5a4238', 1.8); paint(g, `M ${cx - 13},${cy - 2} Q ${cx},${cy - 7} ${cx + 13},${cy - 2} L ${cx + 8},${cy - 4} L ${cx + 7},${cy - 14} L ${cx - 7},${cy - 14} L ${cx - 8},${cy - 4} Z`, '#5a4238', 1.3); } }
    } else if (P.art === 'skyline') {
      const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#5f7aa3'); sky.addColorStop(1, '#f0b79a'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
      dot(g, w * 0.74, 26, 15, '#fdeec4'); for (let i = 0; i < 26; i++) dot(g, hash(i) * w, hash(i + 60) * h * 0.5, 1.2, '#fdeec4');
      for (const [c, o, m] of [['#8a86a8', 0, 0.78], ['#5d6488', 40, 0.52]]) for (let i = 0; i * 52 < w + 52; i++) { const bh = h * m * (0.55 + hash(i * 3 + o) * 0.5), bx = i * 52 - o * 0.5, bw = 40 + hash(i + o) * 12; g.fillStyle = c; g.fillRect(bx, h - bh, bw, bh); g.fillStyle = '#fbd98f'; for (let r = 0; r * 10 < bh - 10; r++) for (let q = 0; q < 3; q++) if (hash(i * 50 + r * 5 + q + o) > 0.52) g.fillRect(bx + 6 + q * 11, h - bh + 7 + r * 10, 4.6, 5); }
      g.fillStyle = '#4c5878'; for (let i = 0; i * 180 < w; i++) g.fillRect(i * 180 + 88, 0, 5, h); g.fillRect(0, 0, w, 4);
    }
    g.restore();
  }

  function paintRoom(g, S) {
    const P = S.venue.pal, [b0, b1, b2, b3, b4] = G.b, x0 = X(FLOOR.x0), x1 = X(FLOOR.x1), a = G.a, hud = hudHeight();
    wallArt(g, P, 0, hud, W, b0 - hud, a);
    g.fillStyle = PAPER; g.fillRect(0, 0, W, hud);
    // Booth backs behind the guests.
    const wy = b0 - (b0 - G.headTop) * 0.5, seat = shade(P.counter, 0.05), sw = 104 * a;
    for (let x = G.cx % sw - sw * 1.5; x < W; x += sw) slab(g, x + 3 * a, wy, sw - 6 * a, b0 - wy + 30 * a, 16 * a, seat);
    for (const f of [-0.4, -0.2, 0.2, 0.4]) {
      const lx = G.cx + f * (FLOOR.x1 - FLOOR.x0) * G.z, ly = hud + 22 * a, R = 130 * a;
      const gl = g.createRadialGradient(lx, ly, 4, lx, ly, R); gl.addColorStop(0, 'rgba(255,226,150,0.5)'); gl.addColorStop(1, 'rgba(255,226,150,0)');
      g.fillStyle = gl; g.fillRect(lx - R, ly - R * 0.5, R * 2, R * 1.5);
      g.save(); g.translate(lx, ly); g.scale(a, a); pen(g, 'M 0,-24 L 0,-10', INK, 2); paint(g, disc(0, 3.6, 7, 5), '#fff0c0', 1.5, '#a8701f'); paint(g, 'M -5,-11 L 5,-11 C 7,-5 15,-3 17,4 L -17,4 C -15,-3 -7,-5 -5,-11 Z', P.accent, 2); g.restore();
    }
    // Bar top: wood with a brass rail on the guests' side.
    woodGrain(g, 0, b0, W, b1 - b0, P.top, 41);
    g.fillStyle = 'rgba(255,246,222,0.16)'; g.fillRect(0, b0 + 7 * a, W, 6 * a);
    g.fillStyle = 'rgba(92,38,14,0.16)'; g.fillRect(0, b1 - 7 * a, W, 7 * a);
    g.fillStyle = '#f0b93a'; g.fillRect(0, b0, W, 6 * a); g.fillStyle = 'rgba(255,250,226,0.6)'; g.fillRect(0, b0 + 1.4 * a, W, 1.6 * a); g.fillStyle = '#8a5a1c'; g.fillRect(0, b0 + 6 * a, W, 1.4 * a);
    line(g, b0);
    // Underbar the wells sit in.
    g.fillStyle = shade(P.counter, -0.05); g.fillRect(0, b1, W, b2 - b1);
    g.fillStyle = 'rgba(66,28,10,0.25)'; g.fillRect(0, b1, W, 7 * a);
    line(g, b1);
    S.wellSpans.forEach((sp, i) => {
      const sx = X(sp.x0) - 4 * a, sw2 = (sp.x1 - sp.x0) * G.z + 8 * a, owner = S.stations.find(s => s.type === 'pos' && s.well === i).owner;
      plate(g, sx, b1 + 4 * a, sw2, b2 - b1 - 6 * a, 10 * a);
      rr(g, sx + 9 * a, b2 - 8.5 * a, sw2 - 18 * a, 4.6 * a, 2.3 * a); g.fillStyle = owner != null ? PLAYER_COLORS[owner] : '#a3968a'; g.fill();
    });
    // Work lane: planks and a rubber mat.
    const rows = 6, rh = (b3 - b2) / rows;
    for (let i = 0; i < rows; i++) {
      g.fillStyle = i % 2 ? P.floor : P.floor2; g.fillRect(0, b2 + i * rh, W, rh + 1);
      g.fillStyle = 'rgba(92,46,18,0.2)'; g.fillRect(0, b2 + i * rh, W, 1.2 * a); for (let x = (i * 67 % 151) * a; x < W; x += 151 * a) g.fillRect(x, b2 + i * rh, 1.6 * a, rh);
    }
    const my = b2 + (b3 - b2) * 0.3, mh = (b3 - b2) * 0.48;
    slab(g, x0 + 14 * a, my, x1 - x0 - 28 * a, mh, 14 * a, P.mat, 2);
    g.fillStyle = 'rgba(255,240,214,0.13)';
    g.beginPath(); for (let j = 0, y = my + 10 * a; y < my + mh - 7 * a; y += 12 * a, j++) for (let x = x0 + 28 * a + (j % 2) * 8 * a; x < x1 - 26 * a; x += 16 * a) { g.moveTo(x + 2.7 * a, y); g.arc(x, y, 2.7 * a, 0, TAU); } g.fill();
    g.fillStyle = 'rgba(66,28,10,0.22)'; g.fillRect(0, b2, W, 7 * a);
    line(g, b2);
    // The returns that close the bar at each end.
    woodGrain(g, 0, b2, x0, b3 - b2, P.top, 21); woodGrain(g, x1, b2, W - x1, b3 - b2, P.top, 31);
    g.fillStyle = 'rgba(66,28,10,0.2)'; g.fillRect(x0, b2, 6 * a, b3 - b2);
    g.fillStyle = INK; g.fillRect(x0 - 1.3 * a, b2, 2.6 * a, b3 - b2); g.fillRect(x1 - 1.3 * a, b2, 2.6 * a, b3 - b2);
    // Back bar: its top, then its front.
    woodGrain(g, 0, b3, W, b4 - b3, P.top, 3);
    S.stations.filter(isBack).forEach(s => { const r = rectOf(s); plate(g, r.x + 2 * a, r.y + 5 * a, r.w - 4 * a, r.h - 10 * a, 9 * a, '#fbe7c6'); });
    line(g, b3);
    woodGrain(g, 0, b4, W, H - b4, P.counter, 9);
    g.fillStyle = 'rgba(66,28,10,0.25)'; g.fillRect(0, b4, W, 6 * a);
    line(g, b4);
    if (!S.compact) S.wellSpans.forEach((sp, i) => {      // whose well is whose, on the front of the back bar
      const owner = S.players.find(p => p.well === i), label = owner ? `Well ${i + 1} · ${owner.name}` : `Well ${i + 1}`, k = K();
      const cx = X((sp.x0 + sp.x1) / 2), cy = (b4 + H) / 2 + 1;
      g.font = `800 ${13 * k}px ${FONT}`; const pw = g.measureText(label).width + 26 * k;
      rr(g, cx - pw / 2, cy - 11 * k, pw, 22 * k, 11 * k); ink(g, owner ? owner.color : MINT, 2);
      text(g, label, cx, cy + k, { size: 13, color: owner ? CARD : COCOA, outline: owner ? 'rgba(66,32,15,0.55)' : null });
    });
  }

  // ——— Stations ———————————————————————————————————————————————————————
  function bottle(g, cx, by, w, h, color, frac, juice) {
    const a = G.a, body = h * (juice ? 0.76 : 0.68), nw = w * (juice ? 0.5 : 0.36), l = cx - w / 2, r = cx + w / 2, t = by - body, n = by - h, glass = '#eef0e2';
    const p = new Path2D(); p.moveTo(cx - nw / 2, n + 2 * a); p.lineTo(cx + nw / 2, n + 2 * a); p.lineTo(cx + nw / 2, t - body * 0.08); p.quadraticCurveTo(r, t + body * 0.02, r, t + body * 0.16); p.lineTo(r, by - 3 * a); p.quadraticCurveTo(r, by, r - 3 * a, by); p.lineTo(l + 3 * a, by); p.quadraticCurveTo(l, by, l, by - 3 * a); p.lineTo(l, t + body * 0.16); p.quadraticCurveTo(l, t + body * 0.02, cx - nw / 2, t - body * 0.08); p.closePath();
    g.fillStyle = glass; g.fill(p);
    const fh = body * clamp(frac, 0, 1);
    g.save(); g.clip(p); if (fh > 1) { g.fillStyle = color; g.fillRect(l, by - fh, w, fh); }
    if (!juice && w > 9 * a) { g.fillStyle = '#fdf3df'; g.fillRect(l, by - body * 0.62, w, body * 0.34); g.fillStyle = lineOf(color); g.fillRect(l, by - body * 0.62, w, a); g.fillRect(l, by - body * 0.28, w, a); g.fillStyle = shade(color, -0.12); g.beginPath(); g.arc(cx, by - body * 0.45, Math.min(w * 0.2, body * 0.1), 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(92,38,14,0.13)'; g.fillRect(r - w * 0.22, n, w * 0.22, h); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(l + w * 0.16, t + body * 0.14, 1.5 * a, body * 0.16); g.restore();
    g.lineJoin = 'round'; g.strokeStyle = mixInk(color); g.lineWidth = 1.5 * a; g.stroke(p);
    rr(g, cx - nw / 2 - a, n - 1.5 * a, nw + 2 * a, 5 * a, 1.6 * a); ink(g, juice ? '#d9604a' : '#8a5a38', 1.2 * a);
  }
  const mixInk = c => lineOf(shade(c, -0.18));
  function bottles(g, S, s, r, juice) {
    const ids = S.vs.ings.filter(id => INGREDIENTS[id].station === s.type), n = ids.length, st = S.wells[s.well].ings;
    if (!n) return;
    const rows = n > 10 ? 3 : n > 4 ? 2 : 1, per = Math.ceil(n / rows), bh = r.h * (rows === 1 ? 0.92 : rows === 2 ? 0.66 : 0.54), dx = Math.min(r.w / per, 24 * G.a), bw = Math.min(dx * 0.84, 16 * G.a);
    ids.forEach((id, i) => {
      const row = Math.floor(i / per), inRow = Math.min(per, n - row * per), y = r.y + bh + (rows > 1 ? row * (r.h - bh) / (rows - 1) : (r.h - bh) / 2);
      bottle(g, r.x + r.w / 2 + (i % per - (inRow - 1) / 2) * dx, y, bw, bh, INGREDIENTS[id].color, st[id] / INGREDIENTS[id].bottle, juice);
    });
  }

  function paintStation(g, S, s, t) {
    const R = rectOf(s), a = G.a, cx = R.x + R.w / 2, P = S.venue.pal, lh = G.lh;
    const label = (str, y, color = COCOA) => text(g, str, cx, y, { size: 10, color, outline: null, max: R.w - 3 });
    // r: the space for the station itself, with its name above it (wells) or below it (back bar).
    let r = R;
    if (isWell(s)) { r = { x: R.x + 3 * a, y: R.y + lh + 3 * a, w: R.w - 6 * a, h: R.h - lh - 13 * a }; label(s.label, R.y + 5 * a + lh / 2); }
    else if (isBack(s)) { r = { x: R.x + 7 * a, y: R.y + 9 * a, w: R.w - 14 * a, h: R.h - lh - 15 * a }; }
    const owner = s.type === 'pos' && s.owner != null ? S.players[s.owner] : null;
    if (isBack(s)) label(owner ? `${owner.name} POS` : s.label, R.y + R.h - 5.4 * a - lh / 2, owner ? shade(owner.color, -0.1) : COCOA);
    const my = r.y + r.h / 2;
    switch (s.type) {
      case 'mat': case 'counter': {
        const px = s.type === 'mat' ? 3 * a : 7 * a, w = R.w - px * 2, h = R.h - 14 * a;
        slab(g, R.x + px, R.y + 7 * a, w, h, 8 * a, s.type === 'mat' ? P.mat : shade(P.top, 0.07), 1.8);
        if (s.type === 'mat') { g.fillStyle = 'rgba(255,240,214,0.16)'; for (let x = R.x + px + 7 * a; x < R.x + px + w - 6 * a; x += 8 * a) for (let y = R.y + 13 * a; y < R.y + h; y += 8 * a) g.fillRect(x, y, 3 * a, 3 * a); }
        if (s.slot && s.type === 'mat') {      // on a bar napkin, so empties waiting to be cleared stand out from the dark mat
          const nw = Math.min(w * 0.72, h * 1.7);
          rr(g, cx - nw / 2, R.y + 10 * a, nw, h - 6 * a, 4 * a); ink(g, '#fff6e4', 1.6 * a);
        }
        if (s.slot) drawItem(g, s.slot, cx, R.y + R.h - 10 * a, itemScale(s.slot, R.h - 14 * a), t);
        break;
      }
      case 'stock':
        slab(g, R.x + 5 * a, R.y, R.w - 10 * a, R.h, 7 * a, '#b87a45', 2.2);
        slab(g, R.x + 11 * a, R.y + R.h * 0.36, R.w - 22 * a, R.h * 0.24, 4 * a, '#c98d56', 1.4);
        slab(g, R.x + 11 * a, R.y + R.h * 0.67, R.w - 22 * a, R.h * 0.24, 4 * a, '#c98d56', 1.4);
        circle(g, R.x + R.w - 14 * a, R.y + R.h * 0.635, 3.4 * a); ink(g, '#f0b93a', 1.4 * a);
        rr(g, R.x + 7 * a, R.y + 6 * a, R.w - 14 * a, lh, lh / 2); ink(g, MINT, 1.5 * a);
        text(g, 'Stock', cx, R.y + 6.6 * a + lh / 2, { size: 9.5, color: COCOA, outline: null, max: R.w - 20 * a });
        break;
      case 'mixers': plateDark(g, r, '#c9dfd0'); bottles(g, S, s, inset(r, 2 * a), true); break;
      case 'bottles': plateDark(g, r, WOOD); bottles(g, S, s, inset(r, 2 * a), false); break;
      case 'ice': {
        plateDark(g, r, '#8fb0ae');
        const q = inset(r, 4 * a), cs = 9 * a, cols = Math.max(3, Math.floor(q.w / cs)), rows = Math.max(2, Math.floor(q.h / (cs * 0.86))), n = Math.ceil(S.wells[s.well].ice / ICE_MAX * cols * rows);
        for (let i = 0; i < n; i++) { const x = q.x + (i % cols) * (q.w / cols), y = q.y + q.h - (Math.floor(i / cols) + 1) * (q.h / rows); rr(g, x + hash(i) * 2, y + hash(i + 9) * 2, cs - 1, cs - 1, 2 * a); ink(g, i % 3 ? '#fbfdf6' : '#e2f1ec', a, '#7d9a9c'); }
        break;
      }
      case 'gun': {
        const ids = S.vs.ings.filter(id => INGREDIENTS[id].station === 'gun'), w = Math.min(r.w * 0.72, 34 * a), h = Math.min(r.h * 0.5, 36 * a);
        g.beginPath(); g.moveTo(cx, r.y + h); g.bezierCurveTo(cx + 2 * a, r.y + r.h, cx - r.w * 0.45, r.y + r.h, cx - r.w * 0.3, r.y + r.h * 0.62); g.lineCap = 'round';
        g.strokeStyle = INK; g.lineWidth = 8 * a; g.stroke(); g.strokeStyle = '#8a7a72'; g.lineWidth = 4.8 * a; g.stroke();
        slab(g, cx - w / 2, r.y + 2 * a, w, h, 9 * a, '#5d504b', 2);
        const cr = Math.min(w / 6.4, h / 5.4);
        for (let i = 0; i < Math.max(4, ids.length); i++) { circle(g, cx + (i % 2 ? 1 : -1) * w * 0.22, r.y + 2 * a + h * (0.24 + 0.27 * Math.floor(i / 2)), cr); ink(g, ids[i] ? INGREDIENTS[ids[i]].color : '#76675f', a); }
        break;
      }
      case 'mix': {
        const sc = Math.min(r.h / 40, r.w / 44);
        rr(g, r.x, r.y + r.h - 9 * a, r.w, 9 * a, 4 * a); ink(g, '#6e9a80', 1.5 * a);
        drawVessel(g, newTool('tin'), cx - r.w * 0.24, r.y + r.h - 4 * a, sc); drawVessel(g, newTool('mixglass'), cx + r.w * 0.24, r.y + r.h - 4 * a, sc);
        break;
      }
      case 'pos': {
        const n = owner ? owner.unrung.length : S.players.reduce((q, p) => q + p.unrung.length, 0), w = Math.min(r.w * 0.86, 66 * a), h = Math.min(r.h * 0.74, 46 * a), y = r.y + (r.h - h - 8 * a) / 2;
        rr(g, cx - w * 0.36, y + h - 3 * a, w * 0.72, 11 * a, 3 * a); ink(g, owner ? owner.color : '#a3968a', 1.8 * a);
        slab(g, cx - w / 2, y, w, h, 8 * a, '#6d5247', 2);
        rr(g, cx - w / 2 + 4 * a, y + 4 * a, w - 8 * a, h - 8 * a, 4 * a); ink(g, n && Math.floor(t * 3) % 2 ? MUSTARD : '#c5e6d0', a);
        for (let i = 0; i < 6; i++) { rr(g, cx - w / 2 + 9 * a + (i % 3) * (w - 16 * a) / 3, y + 8.6 * a + Math.floor(i / 3) * (h - 14 * a) / 2, (w - 16 * a) / 3 - 3 * a, (h - 14 * a) / 2 - 3 * a, 2 * a); g.fillStyle = ['#6fae88', '#e8956a', '#6fae88', '#e8b94e', '#6fae88', '#6fae88'][i]; g.fill(); }
        break;
      }
      case 'glassrack': {
        plateDark(g, r, '#8dbba6'); for (let q = 1, n = grid(S.vs.glasses.length, r, 0.85).rows; q < n; q++) { g.fillStyle = '#6a4a30'; g.fillRect(r.x + 2 * a, r.y + r.h * q / n - 3 * a, r.w - 4 * a, 2.4 * a); }
        const gl = S.vs.glasses, { rows, cols } = grid(gl.length, r, 0.85), cw = r.w / cols, rh = r.h / rows, sc = Math.min(rh / 44, cw / 32);
        gl.forEach((id, i) => {
          const x = r.x + cw * (i % cols + 0.5), y = r.y + rh * (Math.floor(i / cols) + 1) - 3 * a, n = S.glasses[id];
          g.globalAlpha = n > 0 ? 1 : 0.25; drawVessel(g, { kind: 'glass', type: id, contents: {}, garnish: [] }, x - cw * 0.08, y, sc); g.globalAlpha = 1;
          if (!n || cw > 27 * K()) text(g, String(n), x + cw * 0.3, y - 5 * a, { size: 9, color: n ? COCOA : BRICK, outline: 'rgba(255,248,234,0.9)' });
        });
        break;
      }
      case 'garnish': {
        plateDark(g, r, '#fff6e4');
        const gs = S.vs.garnishes, q = inset(r, 3 * a), { rows, cols } = grid(gs.length, q, 1.15), cw = q.w / cols, ch = q.h / rows;
        gs.forEach((id, i) => {
          const x = q.x + (i % cols) * cw, y = q.y + Math.floor(i / cols) * ch, n = Math.min(4, Math.ceil(S.garnish[id] / GARNISH_STOCK * 4)), cr = Math.min(cw / 4.6, ch / 3.6);
          rr(g, x + a, y + a, cw - 2 * a, ch - 2 * a, 3 * a); ink(g, '#f0dcb8', a, '#c39a68');
          for (let j = 0; j < n; j++) { circle(g, x + cw / 2 + (j % 2 ? 1 : -1) * cr * 0.8, y + ch / 2 + (n > 2 ? (j > 1 ? -0.7 : 0.6) : 0) * cr, cr * 0.95); ink(g, GARNISHES[id].color, a); }
        });
        break;
      }
      case 'sink': {
        const q = inset(r, 3 * a);
        slab(g, q.x, q.y + 5 * a, q.w, q.h - 5 * a, 12 * a, '#c9c2b9', 2);
        rr(g, q.x + 4 * a, q.y + q.h * 0.45, q.w - 8 * a, q.h * 0.55 - 4 * a, 7 * a); g.fillStyle = '#9cc8c4'; g.fill(); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.6 * a; g.lineCap = 'round'; g.beginPath(); g.moveTo(q.x + 12 * a, q.y + q.h * 0.62); g.lineTo(q.x + 24 * a, q.y + q.h * 0.62); g.moveTo(q.x + q.w - 26 * a, q.y + q.h * 0.8); g.lineTo(q.x + q.w - 14 * a, q.y + q.h * 0.8); g.stroke();
        ellipse(g, cx, q.y + q.h * 0.74, 6 * a, 2.6 * a); ink(g, '#6f8f8d', a);
        rr(g, cx - 4 * a, q.y - 3 * a, 8 * a, q.h * 0.42, 3 * a); ink(g, '#eee7dc', 1.6 * a);
        circle(g, cx - 13 * a, q.y + 3 * a, 4 * a); ink(g, '#d9604a', 1.3 * a); circle(g, cx + 13 * a, q.y + 3 * a, 4 * a); ink(g, '#5a8fb5', 1.3 * a);
        break;
      }
      case 'washer': {
        const on = S.washer.length > 0;
        slab(g, r.x, r.y, r.w, r.h, 9 * a, '#e2dace', 2);
        rr(g, r.x + 8 * a, r.y + 13 * a, r.w - 16 * a, r.h - 20 * a, 5 * a); ink(g, on ? '#8cc6c4' : '#7f9a98', 1.6 * a);
        circle(g, r.x + r.w - 11 * a, r.y + 7 * a, 3 * a); ink(g, on ? '#8fd07a' : '#b9aca0', a);
        rr(g, r.x + 8 * a, r.y + 5 * a, r.w * 0.4, 4 * a, 2 * a); g.fillStyle = '#b9aca0'; g.fill();
        g.strokeStyle = 'rgba(255,250,234,0.45)'; g.lineWidth = 1.8 * a; g.beginPath(); for (let x = r.x + 18 * a; x < r.x + r.w - 12 * a; x += 10 * a) { g.moveTo(x, r.y + 17 * a); g.lineTo(x, r.y + r.h - 11 * a); } g.stroke();
        break;
      }
    }
  }
  // The rows and columns that give n things the most room in r, each about `shape` times as wide as it is tall.
  function grid(n, r, shape) {
    let best = { rows: 1, cols: n }, size = 0;
    for (let rows = 1; rows <= Math.min(n, 4); rows++) { const cols = Math.ceil(n / rows), v = Math.min(r.h / rows, r.w / cols / shape); if (v > size + 0.01) { size = v; best = { rows, cols }; } }
    return best;
  }
  const inset = (r, d) => ({ x: r.x + d, y: r.y + d, w: r.w - d * 2, h: r.h - d * 2 });
  function plateDark(g, r, fill) { slab(g, r.x, r.y, r.w, r.h, 7 * G.a, fill, 1.7); }
  // How big a glass, a stack of empties or a crate is drawn when it stands on the bar, given the height there.
  const itemScale = (it, room) => (it.kind === 'dirty' ? Math.min(G.ps * 1.2, room / 32) : it.kind === 'supply' ? Math.min(G.ps * 0.8, room / 36) : Math.min(G.ps * 0.9, room / 38));

  // Everything a station's picture depends on. Same key: leave it alone.
  function stationKey(S, s, t) {
    switch (s.type) {
      case 'mat': case 'counter': return itemKey(s.slot);
      case 'ice': return S.wells[s.well].ice;
      case 'bottles': case 'mixers': { let k = ''; for (const id in S.wells[s.well].ings) if (INGREDIENTS[id].station === s.type) k += Math.round(S.wells[s.well].ings[id] / INGREDIENTS[id].bottle * 16) + ','; return k; }
      case 'garnish': return S.vs.garnishes.map(id => Math.min(4, Math.ceil(S.garnish[id] / GARNISH_STOCK * 4))).join();
      case 'glassrack': return S.vs.glasses.map(id => S.glasses[id]).join();
      case 'washer': return S.washer.length > 0;
      case 'pos': { const n = s.owner != null ? S.players[s.owner].unrung.length : S.players.reduce((a, p) => a + p.unrung.length, 0); return n ? Math.floor(t * 3) % 2 : 0; }
      default: return '';
    }
  }
  function syncStations(S, t) {
    for (const s of S.stations) {
      const key = stationKey(S, s, t);
      if (stationKeys.get(s) === key) continue;
      stationKeys.set(s, key); stats.stations++;
      // Put the bare bar back under it, then draw it again. The clip keeps a tall glass from leaving marks on its neighbours.
      const R = rectOf(s);
      const x = Math.floor(R.x * PX), y = Math.floor(R.y * PX), w = Math.ceil((R.x + R.w) * PX) - x, h = Math.ceil((R.y + R.h) * PX) - y;
      bg.save(); bg.setTransform(1, 0, 0, 1, 0, 0);
      bg.beginPath(); bg.rect(x, y, w, h); bg.clip();
      bg.drawImage(base, 0, 0);
      bg.setTransform(PX, 0, 0, PX, 0, 0);
      paintStation(bg, S, s, t);
      bg.restore();
    }
  }

  function build(S, key) {
    G = geometry(S);
    if (builtFor !== S) { people = new Map(); layers.clear(); stamps.clear(); }
    people.forEach(v => { v.key = null; });
    builtFor = S; builtKey = key;
    const w = Math.round(W * PX), h = Math.round(H * PX);
    sized(bgEl, w, h); sized(base, w, h);
    const g = base.getContext('2d', { alpha: false });
    g.setTransform(PX, 0, 0, PX, 0, 0);
    paintRoom(g, S);
    bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(base, 0, 0);
    stationKeys = new Map();
  }

  // ——— People and what they hold ——————————————————————————————————————————
  function itemKey(it, t) {
    if (!it) return '';
    if (it.kind === 'dirty' || it.kind === 'supply') return it.kind + it.list.join();
    let k = `${it.kind}${it.type || ''}${it.ice ? 'i' : ''}${it.warm ? 'w' : ''}${it.watery ? 'd' : ''}${it.method || ''}${(it.garnish || []).join()}p${Math.round((it.progress || 0) * 30)}`;
    for (const id in it.contents) k += `${id}${Math.round(it.contents[id] * 4)}`;
    // A finished (or over-shaken) tin sparkles and drips, so it is redrawn a few times a second.
    if (t != null && it.kind !== 'glass' && (it.watery || (it.method && !it.warm))) k += '~' + Math.floor(t * 12);
    return k;
  }
  // A person's picture reaches from -50 to 50 across and from -112 (hat) to 16 (feet), in the units characters.js draws in.
  const BX = 50, BT = 112, BB = 16;
  function person(key, o, t) {
    let v = people.get(key);
    if (!v) people.set(key, v = { c: document.createElement('canvas'), key: null, fade: 1 });
    v.used = true;
    const blink = !o.drunk && o.expr === 'neutral' && Math.sin(t * 1.3 + o.seed) > 0.975;
    const step = o.moving ? Math.round((o.walk || 0) / TAU * 12) % 12 : 0, beat = o.pose === 'shake' || o.pose === 'stir' ? Math.floor(t * 24) : 0;
    const k = `${o.view}${o.flip}${o.pose}${step}${o.moving ? 'm' : ''}${beat}${o.expr}${blink ? 'b' : ''}${o.drunk ? 'd' : ''}${itemKey(o.held, t)}|${PX}`;
    if (v.key !== k) {
      v.key = k; stats.sprites++;
      const sc = G.ps * PX, g = v.c.getContext('2d');
      if (!sized(v.c, BX * 2 * sc, (BT + BB) * sc)) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, v.c.width, v.c.height); }
      g.setTransform(sc, 0, 0, sc, BX * sc, BT * sc);
      const time = beat ? beat / 24 : o.held ? t : ((blink ? Math.PI / 2 : 0) - o.seed) / 1.3;
      drawPerson(g, Object.assign({}, o, { x: 0, y: 0, s: 1, walk: step / 12 * TAU }), time);
    }
    return v;
  }
  // Stamps a person with their feet at x, y; nothing below `cut` is drawn (guests stand behind the bar).
  function stampPerson(ctx, v, x, y, s = 1, cut = null) {
    const u = G.ps * s; let h = BT + BB, sh = v.c.height;
    if (cut != null) { const show = clamp((cut - y) / u + BT, 0, h); if (show <= 0) return; sh = show / h * v.c.height; h = show; }
    ctx.drawImage(v.c, 0, 0, v.c.width, sh, x - BX * u, y - BT * u, BX * 2 * u, h * u);
  }
  // A guest's glass, as its own picture: it stands on the bar in front of them, so it is not cut off with their body.
  function stampGlass(ctx, it, x, y, rot) {
    const sc = G.ps * 0.8, k = itemKey(it) + rot;
    let c = stamps.get(k);
    if (!c) {
      if (stamps.size > 60) stamps.delete(stamps.keys().next().value);
      c = document.createElement('canvas'); sized(c, 64 * sc * PX, 70 * sc * PX); stats.sprites++;
      const g = c.getContext('2d'); g.setTransform(sc * PX, 0, 0, sc * PX, 32 * sc * PX, 58 * sc * PX);
      drawItem(g, it, 0, 0, 1, 0, rot);
      stamps.set(k, c);
    }
    ctx.drawImage(c, x - 32 * sc, y - 58 * sc, 64 * sc, 70 * sc);
  }

  const guestExpr = c => ({ happy: 'happy', angry: 'frustrated', annoyed: 'annoyed' }[c.mood] || 'neutral');
  const guestX = (S, c) => { const m = seatOf(S, c.seat); return X(m.x + m.w / 2) + (c.drunk ? Math.sin(c.sway * 2.2) * 5 * G.a : 0); };
  function drawGuests(ctx, S, t) {
    for (const c of S.customers) {
      if (!c) continue;
      // They come up to the bar from the back of the room, and go the same way.
      let far = 0;
      if (c.state === 'arriving') far = 1 - clamp(c.t / c.enterT, 0, 1);
      if (c.state === 'leaving') far = clamp(c.t / 1.2, 0, 1);
      const walking = c.state === 'arriving' || c.state === 'leaving', grow = 1 - far * 0.3, x = guestX(S, c);
      const feet = G.cut + 24 * G.ps - far * 34 * G.ps + (walking ? 0 : Math.sin(t * 2 + c.seat) * 0.6 * G.a);
      let pose = 'lean', glass = null;
      if (c.state === 'drinking' && c.glass) {
        const left = Math.max(1, Math.round(clamp(1 - c.t / c.drinkTime, 0, 1) * 8)) / 8;
        glass = Object.assign({}, c.glass, { contents: Object.fromEntries(Object.entries(c.glass.contents).map(([id, a]) => [id, a * left])) });
        pose = Math.sin(c.t * 1.4) > 0.6 ? 'sip' : 'hold';
      } else if (c.state === 'returning' && c.glass) { glass = Object.assign({}, c.glass, { contents: {} }); pose = 'setdown'; }
      const v = person(c, { view: c.state === 'leaving' ? 'back' : 'front', flip: 1, walk: c.t * 9, moving: walking, look: c.look || (c.look = randomLook()), pose: walking ? 'idle' : pose,
        outfit: 'guest', expr: guestExpr(c), drunk: c.drunk, seed: c.seat * 1.7 }, t);
      ctx.globalAlpha = 1 - far * far;
      stampPerson(ctx, v, x, feet, grow, G.cut);
      ctx.globalAlpha = 1;
      if (glass) {
        const [gx, gy, rot] = pose === 'sip' ? [11, -31, -0.5] : pose === 'hold' ? [18, -17, 0] : [14, -10, 0];
        stampGlass(ctx, glass, x + gx * G.ps, feet + gy * G.ps, rot);
        circle(ctx, x + (gx + (rot ? 0 : -1)) * G.ps, feet + (gy - (rot ? 13 : 11)) * G.ps, 4.5 * G.ps); ink(ctx, optColor('skin', c.look.skin), 1.5 * G.ps);
      }
    }
  }

  function drawCrew(ctx, S, t, dt) {
    const list = [];
    for (const p of S.players) if (!S.copEvents.some(e => e.p === p && e.phase === 'brawl')) list.push({ y: p.y, p });
    for (const e of S.copEvents) { if (e.phase === 'brawl') list.push({ y: e.y, e }); else for (const c of e.cops) list.push({ y: c.y, c, e }); }
    list.sort((a, b) => a.y - b.y);
    for (const { p, c, e } of list) {
      if (p) drawPlayer(ctx, S, p, t, dt);
      else if (c) {
        const { view, flip } = viewOf(c.fx || 1, c.fy || 0);
        stampPerson(ctx, person(c, { view, flip, walk: c.walk, moving: true, look: c.look, pose: 'idle', outfit: 'cop', expr: e.phase === 'enter' ? 'frustrated' : 'happy', seed: 3 }, t), X(c.x), Y(c.y));
      } else drawBrawl(ctx, e, t);
    }
  }
  function drawPlayer(ctx, S, p, t, dt) {
    const barback = p.role === 'barback', x = X(p.x), y = Y(p.y);
    let pose = 'idle';
    if (p.mixing) pose = p.held && p.held.kind === 'tin' ? 'shake' : 'stir';
    else if (p.pour) pose = 'pour';
    else if (p.held) pose = 'carry';
    if (p.held && p.held.kind === 'mixglass') p.held.stirring = pose === 'stir';
    // While mixing they turn round, so the frost on the tin can be seen.
    const { view, flip } = p.mixing ? { view: 'front', flip: 1 } : viewOf(p.fx, p.fy);
    const v = person(p, { view, flip, walk: p.walk * 1.25, moving: Math.hypot(p.vx, p.vy) > 5 && p.stun <= 0, look: p.ai ? AI_BARBACK_LOOK : Looks.cached(p.idx), pose: p.stun > 0 ? 'idle' : pose,
      held: p.stun > 0 ? null : p.held, outfit: barback ? 'barback' : 'bartender', cap: barback ? (p.ai ? '#6b7b4a' : p.color) : null, expr: playerExpression(p), seed: p.idx }, t);
    // See-through at a well, so they do not hide what they are using.
    const want = !p.mixing && p.stun <= 0 && p.y < LANE_Y0 + PLAYER_R + 40 ? 0.82 : 1;
    v.fade += (want - v.fade) * Math.min(1, dt * 10);
    if (!p.ai) { ellipse(ctx, x, y, 21 * G.ps, 7.5 * G.ps); ink(ctx, null, 3 * G.a, p.color); }
    const down = p.stun > 0 ? Math.min(1, (1.7 - p.stun) * 6) : 0;
    if (down > 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(-Math.PI / 2 * down); stampPerson(ctx, v, 0, 0); ctx.restore(); return; }
    ctx.globalAlpha = v.fade > 0.98 ? 1 : v.fade; stampPerson(ctx, v, x, y); ctx.globalAlpha = 1;
  }

  // Classic cartoon fight cloud: dust, flailing limbs, a hat, and a ring that shows how long it lasts.
  function drawBrawl(ctx, e, t) {
    const s = G.ps * 0.8;
    ctx.save(); ctx.translate(X(e.x), Y(e.y)); ctx.scale(s, s);
    const y = -40, wob = k => Math.sin(t * 22 + k * 1.7) * 5;
    ellipse(ctx, 0, 0, 70, 16); ctx.fillStyle = 'rgba(96,52,20,0.25)'; ctx.fill();
    ctx.lineCap = 'round';
    for (let k = 0; k < 7; k++) {
      const a = t * 7 + k * 0.9, len = 74 + Math.sin(t * 15 + k) * 12, ex = Math.cos(a) * len, ey = y + Math.sin(a) * len * 0.75;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(ex, ey); ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.stroke(); ctx.strokeStyle = k % 3 ? '#4d6591' : '#fcf4e6'; ctx.lineWidth = 6.5; ctx.stroke();
      if (k % 2) { circle(ctx, ex, ey, 6); ink(ctx, '#f5ae6e', 2); } else { ellipse(ctx, ex, ey, 8, 5, a); ink(ctx, '#43352f', 2); }
    }
    [[0, 0, 44], [-34, 10, 30], [34, 8, 32], [-20, -26, 28], [22, -28, 30], [0, 24, 30], [-44, -8, 22], [46, -10, 22]].forEach(([dx, dy, r], k) => { circle(ctx, dx + wob(k), y + dy + wob(k + 3), r); ink(ctx, k % 2 ? '#f3e0bf' : '#fdf3df', 2.6); });
    ctx.save(); ctx.translate([-30, 28, -6, 18][Math.floor(t * 5) % 4], y - 40 + wob(9)); ctx.rotate(Math.sin(t * 9) * 0.4);
    ctx.beginPath(); ctx.moveTo(-14, 6); ctx.lineTo(-11, -8); ctx.quadraticCurveTo(0, -14, 11, -8); ctx.lineTo(14, 6); ctx.closePath(); ink(ctx, '#46597f', 2.5);
    ctx.fillStyle = '#2c2a30'; ctx.fillRect(-14, 2, 28, 4); circle(ctx, 0, -5, 3); ink(ctx, BRASS, 1.2);
    ctx.restore(); ctx.restore();
    const cx = X(e.x), top = Y(e.y) - 100 * s;
    for (let k = 0; k < 4; k++) { const a = t * 6 + k * 1.6; text(ctx, '★', cx + Math.cos(a) * 52 * s, top + Math.sin(a) * 9, { size: 15, color: MUSTARD }); }
    ctx.beginPath(); ctx.arc(cx, top - 22 * G.a, 11 * G.a, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, 1 - e.t / COP_BRAWL)); ctx.strokeStyle = BRICK; ctx.lineWidth = 4 * G.a; ctx.stroke();
    text(ctx, e.p.name, cx, top - 44 * G.a, { size: 12, color: e.p.color });
  }

  // ——— Things drawn over the bar ——————————————————————————————————————————
  function drawUnder(ctx, S, t) {
    for (const s of S.spills) {
      if (s.y <= LANE_Y0 || s.y >= LANE_Y1) continue;
      ctx.globalAlpha = Math.min(0.65, s.t / 2);
      ellipse(ctx, X(s.x), Y(s.y), 24 * G.a, 10 * G.a, 0.1); ink(ctx, s.c, 1.5, 'rgba(0,0,0,0.3)');
      ctx.globalAlpha = 1;
    }
    for (const p of S.players) {      // the station each player would use
      if (p.ai || !p.target || p.stun > 0 || p.arrest) continue;
      const r = rectOf(p.target);
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 6);
      rr(ctx, r.x + 2, r.y + 3 * G.a, r.w - 4, r.h - 6 * G.a, 7 * G.a); ink(ctx, null, 3.5 * G.a, p.color);
      ctx.globalAlpha = 1;
    }
  }
  function drawStationNotes(ctx, S, t) {
    const a = G.a;
    for (const s of S.stations) {
      if (stationWarn(S, s) && Math.floor(t * 3) % 2) { const r = rectOf(s), k = Math.max(1, K() * 0.8); circle(ctx, r.x + r.w - 9 * a, r.y + (isWell(s) ? G.lh + 10 * a : 10 * a), 9 * k); ink(ctx, BRICK, 2); text(ctx, '!', r.x + r.w - 9 * a, r.y + (isWell(s) ? G.lh + 10 * a : 10 * a), { size: 12, outline: null }); }
      if (s.type === 'pos') {
        const n = s.owner != null ? S.players[s.owner].unrung.length : S.players.reduce((q, p) => q + p.unrung.length, 0);
        if (n) { const r = rectOf(s); text(ctx, `Ring ${n}`, r.x + r.w / 2, r.y + (r.h - G.lh) / 2, { size: 12, color: MUSTARD, max: r.w }); }
      }
      if (s.type === 'washer' && S.washer.length) { const r = rectOf(s); text(ctx, `${S.washer.reduce((n, b) => n + b.list.length, 0)} · ${Math.ceil(S.washer[0].t)}s`, r.x + r.w / 2, r.y + (r.h - G.lh) / 2 + 3 * a, { size: 12, color: '#eaf7ef', max: r.w }); }
    }
  }
  function drawTag(ctx, S, p, t) {
    if (S.copEvents.some(e => e.p === p && e.phase === 'brawl')) return;
    const k = K(), x = X(p.x), feet = Y(p.y), head = feet - 98 * G.ps, n = p.unrung.length;
    const label = p.ai ? (S.compact ? 'Barback' : 'Barback (AI)') : p.name;
    // A phone has one player, with a ring at their feet, so names would only cover the wells: just say when a drink is owed.
    if (p.stun <= 0 && !(S.compact && !n)) layer(ctx, 'tag' + p.idx, `${label}${n}`, -90 * k, -20 * k, 200 * k, 24 * k, g => {
      g.font = `800 ${11 * k}px ${FONT}`; const tw = S.compact ? -54 * k : g.measureText(label).width + 14 * k;
      if (!S.compact) { rr(g, -tw / 2, -16 * k, tw, 16 * k, 8 * k); ink(g, p.ai ? '#8a6f5e' : p.color, 2); text(g, label, 0, -7.6 * k, { size: 11, outline: 'rgba(66,32,15,0.5)' }); }
      if (n) { rr(g, tw / 2 + 4 * k, -17 * k, 46 * k, 18 * k, 5 * k); ink(g, MUSTARD, 2); text(g, `Ring ${n}`, tw / 2 + 27 * k, -8 * k, { size: 10, color: COCOA, outline: null }); }
    }, x, head);
    if (p.stamina < 1) {
      rr(ctx, x - 20 * k, feet + 8, 40 * k, 6 * k, 3 * k); ink(ctx, '#f0dcb8', 1.5);
      rr(ctx, x - 20 * k, feet + 8, 40 * k * p.stamina, 6 * k, 3 * k); ctx.fillStyle = p.stamina > 0.25 ? '#8cc46a' : BRICK; ctx.fill();
    }
    if (p.stun > 0) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; text(ctx, '★', x - 60 * G.ps + Math.cos(a) * 24 * G.a, feet - 24 * G.ps + Math.sin(a) * 8 * G.a, { size: 14, color: MUSTARD }); }
    if (p.ring > 0) text(ctx, '$', x + 24 * G.a, head - (0.6 - p.ring) * 50, { size: 18, color: '#c9efb0' });
    if (p.msg) bubble(ctx, p.msg.text, x, head - 22 * k, CARD, COCOA);
  }
  function drawOrders(ctx, S, t) {
    const k = K(), special = S.compact && S.cfg.mode === 'training' ? specGuest(S) : null;
    const gap = (seatOf(S, 1).x - seatOf(S, 0).x) * G.z, head = G.headTop - 2 * G.a, blink = Math.floor(t * 3) % 2;
    for (const c of S.customers) {
      if (!c) continue;
      const m = seatOf(S, c.seat), x = X(m.x + m.w / 2);
      if (c.state === 'waiting' || c.state === 'drinking') {
        const unrung = S.players.some(p => p.unrung.some(u => u.cust === c)), ratio = Math.round(clamp(c.patience / c.maxPatience, 0, 1) * 40);
        const key = [c.order, c.state, unrung, c.state === 'waiting' ? ratio : 0, c.drunk, c.idChecked, c.looksYoung && !c.idChecked ? blink : '', c.age, c === special].join();
        if (S.compact) { if (c.state === 'waiting' || unrung) layer(ctx, 'order' + c.seat, key, x - gap / 2, hudHeight(), gap, G.headTop + 20 * k - hudHeight(), g => drawSmallTicket(g, S, c, x, t, head, gap - 6, c === special)); }
        else {
          const w = Math.max(300 * k, gap + 20);
          layer(ctx, 'order' + c.seat, key, x - w / 2, hudHeight(), w, G.headTop + 4 - hudHeight(), g => drawTicket(g, S, c, x, t, head, gap - 5));
        }
      }
    }
    for (const c of S.customers) if (c && c.bubble) { const m = seatOf(S, c.seat); bubble(ctx, c.bubble.text, X(m.x + m.w / 2), G.cut - 8 * G.a, CARD, COCOA, 11); }
    // What the guest button would do for the guest in front of each player.
    const KEYS = ['Q', '/'], PROMPT = { serve: 'Serve', clear: 'Clear glass', id: 'Check ID', cutoff: 'Cut off' };
    for (const p of S.players) {
      if (p.ai || !p.guest || p.arrest || p.stun > 0) continue;
      const act = guestAct(S, p, p.guest);
      if (!act) continue;
      const x = X(p.guest.x + p.guest.w / 2), y = (G.b[0] + G.b[1]) / 2, label = TouchUI.on ? PROMPT[act] : `${KEYS[p.idx] || 'X'}  ${PROMPT[act]}`;
      ctx.font = `800 ${12 * k}px ${FONT}`;
      const pw = ctx.measureText(label).width + 16 * k;
      rr(ctx, x - pw / 2, y - 10 * k, pw, 20 * k, 10 * k); ink(ctx, p.color, 2);
      text(ctx, label, x, y + 0.6 * k, { size: 12, outline: 'rgba(66,32,15,0.6)' });
    }
  }
  function drawPanels(ctx, S) {
    UIHits.panel = null;
    for (const p of S.players) {
      if (!p.panel) { layers.delete('panel' + p.idx); continue; }
      const sp = isWell(p.panel.station) ? S.wellSpans[p.panel.station.well] : null;
      const at = Object.assign(Object.create(p), { x: X(p.x), y: Y(p.y), span: sp ? { x0: X(sp.x0) - 4 * G.a, x1: X(sp.x1) + 4 * G.a } : null });
      const key = [p.panel.station.id, p.panel.sel, p.pour ? p.pour.id : '', Math.round(at.x), Math.round(at.y), itemKey(p.held), p.panel.items.map(id => panelItem(S, p, p.panel.station, id).note).join()].join('|');
      const id = 'panel' + p.idx;
      layer(ctx, id, key, 0, 0, W, H, g => { drawPanel(g, S, at); layers.get(id).hits = UIHits.panel; });
      UIHits.panel = layers.get(id).hits || null;
    }
  }
  function drawScoreboard(ctx, S, t) {
    const spec = S.compact && S.cfg.mode === 'training' ? specGuest(S) : null, left = S.length - S.t;
    const key = [clockStr(S), left <= 30 && Math.floor(t * 2) % 2, S.lastCall, S.t / S.length * 60 | 0, score(S), S.served, S.tips, S.players.map(p => p.unrung.length + ':' + score(p.stats)).join(), spec ? spec.order : ''].join('|');
    layer(ctx, 'hud', key, 0, 0, W, hudHeight() + 1, g => drawHUD(g, S, t));
  }

  // ——— Frame ———————————————————————————————————————————————————————
  function frame(ctx, S, t) {
    const key = [W, PX, S.compact ? TouchUI.gutter : 0, K(), hudHeight()].join();
    if (builtFor !== S || builtKey !== key) build(S, key);
    const dt = clamp(t - lastTime, 0, 0.05); lastTime = t;
    syncStations(S, t);
    ctx.clearRect(0, 0, W, H);
    people.forEach(v => { v.used = false; });
    drawGuests(ctx, S, t);
    drawUnder(ctx, S, t);
    drawStationNotes(ctx, S, t);
    drawCrew(ctx, S, t, dt);
    people.forEach((v, k) => { if (!v.used) people.delete(k); });
    for (const p of S.players) drawTag(ctx, S, p, t);
    drawOrders(ctx, S, t);
    drawPanels(ctx, S);
    for (const f of S.floaters) { ctx.globalAlpha = clamp(f.t, 0, 1); text(ctx, f.text, X(f.x), Y(f.y), { size: 14, color: f.color }); ctx.globalAlpha = 1; }
    drawScoreboard(ctx, S, t);
    drawBanner(ctx, S);
  }

  // ——— Touch: what is under a finger? ——————————————————————————————————————
  // A station (walk there and use it), a guest (walk up and do the Guest action), or a spot on the floor. look: the station's
  // middle, so the player turns to face what was tapped.
  function pick(cx, cy, S) {
    if (!G) return null;
    const LO = LANE_Y0 + PLAYER_R, HI = LANE_Y1 - PLAYER_R, inX = x => clamp(x, FLOOR.x0 + PLAYER_R, FLOOR.x1 - PLAYER_R), lx = 640 + (cx - G.cx) / G.z;
    const go = (s, use) => { const my = s.y + s.h / 2; return { x: inX(s.x + s.w / 2), y: my < LANE_Y0 ? LO : my > LANE_Y1 ? HI : clamp(my, LO, HI), use, look: { x: s.x + s.w / 2, y: my }, id: s.id }; };
    const nearest = (list, slack) => { let best = null, bd = slack; for (const s of list) { const d = Math.max(s.x - lx, lx - s.x - s.w, 0); if (d < bd) { bd = d; best = s; } } return best; };
    const [, b1, b2, b3] = G.b;
    let s = null;
    if (cy < b1) { s = nearest(S.stations.filter(q => q.type === 'mat'), 60); if (s) return go(s, 'alt'); }
    else if (cy < b2) s = nearest(S.stations.filter(isWell), 14);
    else if (cy >= b3) s = nearest(S.stations.filter(q => q.y >= LANE_Y1), 14);
    else if (lx < FLOOR.x0 || lx > FLOOR.x1) s = S.stations.find(q => q.y >= LANE_Y0 && q.y < LANE_Y1 && lx < FLOOR.x0 === q.x < FLOOR.x0 && cy >= Y(q.y) - 6 && cy <= Y(q.y + q.h) + 6);
    if (s) return go(s, 'act');
    const ly = LANE_Y0 + (cy - b2) / (b3 - b2) * (LANE_Y1 - LANE_Y0);
    return { x: inX(lx), y: clamp(ly, LO, HI), use: null };
  }

  // The lettering has arrived (or something else every picture depends on has changed): draw them all again.
  function refresh() { builtFor = null; }
  // A bar's wall as a small picture for the menus.
  function wallThumb(cv, venue) { const g = cv.getContext('2d'), k = cv.width / 300; wallArt(g, venue.pal, 0, 0, cv.width, cv.height, k); }

  // An empty bar to stand behind the menus.
  function room(g, venue, w, h) {
    const P = venue.pal;
    wallArt(g, P, 0, 0, w, h * 0.68, 1.5);
    g.fillStyle = P.floor; g.fillRect(0, h * 0.62, w, h);
    for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? P.floor : P.floor2; g.fillRect(0, h * (0.62 + i * 0.058), w, h * 0.058); g.fillStyle = 'rgba(92,46,18,0.16)'; g.fillRect(0, h * (0.62 + i * 0.058), w, 1.5); }
    paint(g, box(-20, h * 0.44, w + 40, h * 0.25, 4), P.counter, 3); for (let x = 30; x < w; x += 150) paint(g, box(x, h * 0.49, 120, h * 0.15, 10), shade(P.counter, 0.05), 2);
    paint(g, box(-20, h * 0.405, w + 40, h * 0.045, 8), P.top, 3);
    [['coupe', { campari: 1.4, gin: 1.6 }, 'cherry'], ['highball', { lime: 1, soda: 6 }, 'lime_wheel'], ['martini', { gin: 3 }, 'lemon_twist'], ['rocks', { bourbon: 3 }, 'orange_twist'], ['wine', { aperol: 3, prosecco: 4 }, 'orange_slice'], ['flute', { prosecco: 5 }, 'lemon_twist']]
      .forEach(([type, contents, gar], i) => drawVessel(g, { kind: 'glass', type, contents, ice: type === 'rocks' || type === 'highball', garnish: GARNISHES[gar] ? [gar] : [], method: 'built' }, w * (0.05 + i * 0.18), h * 0.41, 1.7));
  }

  return { frame, refresh, wallThumb, room, pick, stats, at: (x, y) => ({ x: X(x), y: Y(y) }), rect: s => rectOf(s), geo: () => G };
})();
