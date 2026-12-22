// Bar-Sim — customizable cartoon characters (bartenders, barbacks, guests).
// Follows the "Bartender Character Design Sheet": chibi proportions, big eyes, rolled-sleeve
// shirt, leather-strapped apron with brass plate + towel, rolled jeans, sneakers.
// (x, y) of a person is their feet; everything is drawn in local units and scaled.
'use strict';

// ——— Options (mirrors the design sheets) ————————————————————————————
const LOOK_OPTIONS = {
  skin: [
    { id: 'fair', name: 'Fair', color: '#ffdfc4' },
    { id: 'light', name: 'Light', color: '#f6c49b' },
    { id: 'medium', name: 'Medium', color: '#d39a68' },
    { id: 'tan', name: 'Tan', color: '#a8714a' },
    { id: 'dark', name: 'Dark', color: '#7a4b2e' },
    { id: 'deep', name: 'Deep', color: '#4f2f1c' },
  ],
  hairColor: [
    { id: 'brown', name: 'Brown', color: '#5a3418' },
    { id: 'black', name: 'Black', color: '#1f1a1a' },
    { id: 'auburn', name: 'Auburn', color: '#8a3a1c' },
    { id: 'blonde', name: 'Blonde', color: '#d9b25c' },
    { id: 'ginger', name: 'Ginger', color: '#c65a1e' },
    { id: 'gray', name: 'Gray', color: '#a3a3a8' },
    { id: 'pink', name: 'Pink', color: '#e86aa6' },
    { id: 'blue', name: 'Blue', color: '#3f6fd8' },
  ],
  hairStyle: [
    { id: 'messy', name: 'Messy' }, { id: 'bun', name: 'Messy Bun' }, { id: 'ponytail', name: 'Ponytail' },
    { id: 'bob', name: 'Short Bob' }, { id: 'braids', name: 'Braids' }, { id: 'wavy', name: 'Wavy' },
    { id: 'spacebuns', name: 'Space Buns' }, { id: 'slicked', name: 'Slicked Back' }, { id: 'curly', name: 'Curly' },
    { id: 'short', name: 'Short' }, { id: 'longtied', name: 'Long (Tied)' },
  ],
  facialHair: [
    { id: 'none', name: 'None' }, { id: 'stubble', name: 'Stubble' }, { id: 'mustache', name: 'Mustache' },
    { id: 'shortbeard', name: 'Short Beard' }, { id: 'fullbeard', name: 'Full Beard' },
  ],
  face: [
    { id: 'none', name: 'None' }, { id: 'freckles', name: 'Freckles' }, { id: 'eyeliner', name: 'Eyeliner' },
    { id: 'blush', name: 'Blush' }, { id: 'boldlip', name: 'Bold Lip' }, { id: 'beautymark', name: 'Beauty Mark' },
  ],
  outfit: [
    { id: 'classic', name: 'White + Black', shirt: '#f4efe6', apron: '#26252c' },
    { id: 'olive', name: 'Black + Olive', shirt: '#2b2b30', apron: '#5f6d3b' },
    { id: 'brown', name: 'Navy + Brown', shirt: '#23365f', apron: '#7b4a2a' },
    { id: 'tan', name: 'Burgundy + Tan', shirt: '#7c1f2b', apron: '#cfb68c' },
    { id: 'gray', name: 'Green + Gray', shirt: '#3f6b3c', apron: '#6d6d73' },
    { id: 'denim', name: 'Pink + Denim', shirt: '#f2c4cc', apron: '#34507e' },
  ],
  head: [
    { id: 'none', name: 'None' }, { id: 'cap', name: 'Cap' }, { id: 'fedora', name: 'Fedora' },
    { id: 'headband', name: 'Headband' }, { id: 'flower', name: 'Flower Clip' },
  ],
  eyes: [{ id: 'none', name: 'None' }, { id: 'round', name: 'Round Glasses' }, { id: 'square', name: 'Square Glasses' }],
  neck: [{ id: 'none', name: 'None' }, { id: 'bowtie', name: 'Bow Tie' }, { id: 'scarf', name: 'Neck Scarf' }],
  ears: [{ id: 'none', name: 'None' }, { id: 'hoops', name: 'Hoops' }, { id: 'studs', name: 'Studs' }, { id: 'stars', name: 'Star Drops' }],
};
const EXPRESSIONS = ['neutral', 'happy', 'wink', 'surprised', 'focused', 'goofy', 'frustrated'];
const PANTS = '#2c2c34', CUFF = '#5a5a66', LEATHER = '#8a5326', BRASS = '#d8a640';
const optColor = (group, id) => (LOOK_OPTIONS[group].find(o => o.id === id) || LOOK_OPTIONS[group][0]).color;

const DEFAULT_LOOKS = [
  { skin: 'light', hairColor: 'brown', hairStyle: 'messy', facialHair: 'stubble', face: 'none', outfit: 'classic', head: 'none', eyes: 'none', neck: 'none', ears: 'none' },
  { skin: 'medium', hairColor: 'brown', hairStyle: 'bun', facialHair: 'none', face: 'blush', outfit: 'classic', head: 'none', eyes: 'none', neck: 'none', ears: 'hoops' },
  { skin: 'dark', hairColor: 'black', hairStyle: 'curly', facialHair: 'shortbeard', face: 'none', outfit: 'brown', head: 'none', eyes: 'square', neck: 'none', ears: 'none' },
  { skin: 'fair', hairColor: 'ginger', hairStyle: 'braids', facialHair: 'none', face: 'freckles', outfit: 'denim', head: 'headband', eyes: 'none', neck: 'none', ears: 'studs' },
];
const AI_BARBACK_LOOK = { skin: 'tan', hairColor: 'black', hairStyle: 'short', facialHair: 'mustache', face: 'none', outfit: 'classic', head: 'cap', eyes: 'none', neck: 'none', ears: 'none' };

function randomLook(rand = Math.random) {
  const pickOpt = g => LOOK_OPTIONS[g][Math.floor(rand() * LOOK_OPTIONS[g].length)].id;
  const sometimes = (g, p) => (rand() < p ? pickOpt(g) : 'none');
  return {
    skin: pickOpt('skin'), hairColor: rand() < 0.85 ? LOOK_OPTIONS.hairColor[Math.floor(rand() * 6)].id : pickOpt('hairColor'),
    hairStyle: pickOpt('hairStyle'), facialHair: sometimes('facialHair', 0.35), face: sometimes('face', 0.4),
    outfit: pickOpt('outfit'), head: sometimes('head', 0.2), eyes: sometimes('eyes', 0.25), neck: sometimes('neck', 0.12), ears: sometimes('ears', 0.3),
  };
}

// Saved bartender looks for P1–P4.
const Looks = {
  KEY: 'barsim_looks_v1', OLD_KEY: 'barshift_rush_looks_v1',
  all() {
    let saved = null;
    try { saved = JSON.parse(Store.get(this.KEY, this.OLD_KEY)); } catch (e) { /* ignore */ }
    return DEFAULT_LOOKS.map((d, i) => Object.assign({}, d, saved && saved[i]));
  },
  get(i) { return this.all()[i % 4]; },
  set(i, look) {
    const a = this.all(); a[i] = look;
    Store.set(this.KEY, JSON.stringify(a));
    this._cache = null;
  },
  cached(i) { if (!this._cache) this._cache = this.all(); return this._cache[i % 4]; },
};

// ——— Drawing helpers —————————————————————————————————————————————————
function limb(ctx, ax, ay, bx, by, bend, w1, c1, c2, cuffAt) {
  // Two-segment limb with an elbow/knee bend; c1 upper colour, c2 lower colour.
  const mx = (ax + bx) / 2, my = (ay + by) / 2;
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
  const ex = mx + (-dy / len) * bend, ey = my + (dx / len) * bend;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex, ey); ctx.lineTo(bx, by);
  ctx.strokeStyle = INK; ctx.lineWidth = w1 + 3.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(bx, by); ctx.strokeStyle = c2; ctx.lineWidth = w1 - 0.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex, ey); ctx.strokeStyle = c1; ctx.lineWidth = w1; ctx.stroke();
  if (cuffAt) { // rolled sleeve / trouser cuff band
    const t = cuffAt;
    const cx = ax + (ex - ax) * t, cy = ay + (ey - ay) * t;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.strokeStyle = shade(c1 === '#f4efe6' ? '#e3dccd' : c1, 0.08); ctx.lineWidth = w1 + 1.5; ctx.stroke();
  }
  return [ex, ey];
}

// Pick which way an elbow bends so it looks natural: from the front/back the elbow points
// outward and down; in profile it points backward and down (the person faces +x).
function elbowBend(ax, ay, bx, by, mag, view) {
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
  const px = -dy / len, py = dx / len; // elbow offset direction for a positive bend
  const score = s => {
    const ex = (ax + bx) / 2 + px * mag * s, ey = (ay + by) / 2 + py * mag * s;
    return view === 'side' ? ey - ex * 1.5 : Math.abs(ex) + ey * 0.3;
  };
  return score(1) >= score(-1) ? mag : -mag;
}

function sneaker(ctx, x, y, side) {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.moveTo(-6, -1); ctx.quadraticCurveTo(-6, -7, 0, -7); ctx.quadraticCurveTo(7 + side * 2, -6, 8 + side * 2, -1); ctx.closePath();
  ink(ctx, '#23232a', 1.8);
  rr(ctx, -7, -2, 16 + side * 2, 4, 2); ink(ctx, '#f4f4f4', 1.6);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-1, -6); ctx.lineTo(3, -5); ctx.stroke();
  ctx.restore();
}

// ——— Hair ——————————————————————————————————————————————————————————
// Drawn in two layers: behind the head (long hair, tails) and over the head (cap, fringe, buns).
function hairBehind(ctx, L, view, hx, hy, r, hc) {
  const s = L.hairStyle;
  const dark = shade(hc, -0.08);
  if (view === 'back') {
    if (s === 'wavy') { wavyMass(ctx, hx, hy, r, 34, hc); }
    if (s === 'bob') { rr(ctx, hx - r - 3, hy - 4, (r + 3) * 2, r + 10, 8); ink(ctx, hc, 2.2); }
    return;
  }
  if (s === 'wavy') wavyMass(ctx, hx, hy, r, view === 'side' ? 26 : 30, dark, view === 'side' ? -6 : 0);
  if (s === 'bob') { rr(ctx, hx - r - 3 - (view === 'side' ? 4 : 0), hy - 6, (r + 3) * 2, r + 9, 9); ink(ctx, dark, 2.2); }
  if (s === 'ponytail') {
    const px = view === 'side' ? hx - r - 4 : hx + r - 2;
    ctx.beginPath(); ctx.moveTo(px - 4, hy - r + 2); ctx.bezierCurveTo(px + 14, hy - 6, px + 8, hy + 18, px + 1, hy + 26);
    ctx.bezierCurveTo(px - 6, hy + 14, px - 6, hy, px - 4, hy - r + 2); ink(ctx, dark, 2.2);
  }
  if (s === 'longtied' && view === 'side') { circle(ctx, hx - r + 1, hy - 4, 7); ink(ctx, dark, 2.2); }
}

function wavyMass(ctx, hx, hy, r, len, col, off = 0) {
  ctx.beginPath();
  ctx.moveTo(hx - r - 3 + off, hy - 6);
  for (let i = 0; i <= 4; i++) ctx.quadraticCurveTo(hx - r - 9 + off + (i % 2) * 6, hy + i * len / 4 - len / 8, hx - r - 4 + off + (i % 2 ? -2 : 2), hy + i * len / 4);
  ctx.quadraticCurveTo(hx + off, hy + len + 6, hx + r + 4 + off, hy + len);
  for (let i = 4; i >= 0; i--) ctx.quadraticCurveTo(hx + r + 9 + off - (i % 2) * 6, hy + i * len / 4 - len / 8, hx + r + 3 + off, hy + i * len / 4 - 6);
  ctx.closePath(); ink(ctx, col, 2.2);
}

function hairOver(ctx, L, view, hx, hy, r, hc, time) {
  const s = L.hairStyle;
  const hi = shade(hc, 0.12), lo = shade(hc, -0.1);
  // Base cap of hair on top of the head.
  ctx.save();
  ctx.beginPath(); ctx.ellipse(hx, hy, r + 1, r, 0, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = hc;
  if (view === 'back') {
    ctx.fillRect(hx - r - 2, hy - r - 2, (r + 2) * 2, s === 'short' || s === 'slicked' ? r * 1.6 : r * 2 + 4);
  } else if (view === 'side') {
    // Hair over the crown and back of the head; the face (right side) stays clear.
    ctx.beginPath(); ctx.ellipse(hx - 5, hy - 8, r - 1, r - 6, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(hx - r - 2, hy - r, r - 1, r * 2); // the whole back of the head, down to the nape
  }
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(hx, hy, r + 1, r, 0, 0, Math.PI * 2); ink(ctx, null, 2.5);
  if (view === 'front') {
    // Hair mass sits on and slightly outside the skull (volume), with a curved hairline above the brows.
    const tight = s === 'short' || s === 'slicked';
    const puff = tight ? 1.5 : s === 'messy' || s === 'curly' ? 4 : 3;
    const temple = tight ? -3 : s === 'bob' || s === 'wavy' ? 6 : 2;
    const line = tight ? -10 : -11;
    ctx.beginPath();
    ctx.moveTo(hx - r - puff + 1, hy + temple);
    ctx.bezierCurveTo(hx - r - puff - 2, hy - r - puff - 9, hx + r + puff + 2, hy - r - puff - 9, hx + r + puff - 1, hy + temple);
    ctx.quadraticCurveTo(hx + r - 4, hy - 4, hx + r - 7, hy + line + 2);
    ctx.quadraticCurveTo(hx, hy + line - 6, hx - r + 7, hy + line + 2);
    ctx.quadraticCurveTo(hx - r + 4, hy - 4, hx - r - puff + 1, hy + temple);
    ctx.closePath(); ink(ctx, hc, 2.4);
    ctx.strokeStyle = hi; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(hx - 9, hy - r - 2); ctx.quadraticCurveTo(hx - 3, hy - r - 5, hx + 3, hy - r - 4); ctx.stroke();
  }

  const front = view === 'front';
  // Style-specific shapes over the cap.
  if (s === 'curly') {
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (1.08 + i * 0.84 / (n - 1));
      const x = hx + Math.cos(a) * (r - 1) - (view === 'side' ? 4 : 0), y = hy - 3 + Math.sin(a) * (r - 1);
      circle(ctx, x, y, 5.5); ink(ctx, i % 2 ? hc : hi, 1.8);
    }
  }
  if (s === 'messy') {
    // Tousled tufts flicking up and out from the crown.
    const tufts = view === 'side' ? [[-13, -10, -1.2], [-6, -17, -0.5], [2, -19, 0.3]] :
      [[-12, -17, -0.9], [-4, -22, -0.4], [4, -22, 0.3], [12, -17, 0.9]];
    for (const [dx, dy, lean] of tufts) {
      const x = hx + dx, y = hy + dy;
      ctx.beginPath(); ctx.moveTo(x - 6, y + 6);
      ctx.quadraticCurveTo(x + lean * 3, y - 3, x + lean * 7, y - 4);
      ctx.quadraticCurveTo(x + 3 + lean * 2, y + 1, x + 7, y + 7); ctx.closePath();
      ink(ctx, hc, 1.8);
    }
    if (front && s === 'messy') { // swoopy fringe
      ctx.beginPath(); ctx.moveTo(hx - 8, hy - r + 4); ctx.quadraticCurveTo(hx - 2, hy - 5, hx + 8, hy - r + 6); ctx.quadraticCurveTo(hx + 1, hy - r - 1, hx - 8, hy - r + 4);
      ink(ctx, hi, 1.6);
    }
  }
  if (s === 'bun' || s === 'longtied') {
    const bx = s === 'bun' ? hx : hx + (front ? r - 4 : view === 'side' ? -r : 0), by = s === 'bun' ? hy - r - 10 : hy - (view === 'back' ? 6 : r - 2);
    const br = s === 'bun' ? 9 : 6;
    circle(ctx, bx, by, br); ink(ctx, hc, 2.2);
    ctx.strokeStyle = lo; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(bx - 2, by + 1, br * 0.55, 3.6, 6.2); ctx.stroke(); ctx.beginPath(); ctx.arc(bx + 2, by - 1, br * 0.45, 0.4, 2.8); ctx.stroke();
    if (s === 'bun') { // loose strands
      ctx.strokeStyle = INK; ctx.lineWidth = 3.4;
      const strand = (x, flip) => { ctx.beginPath(); ctx.moveTo(x, hy - 4); ctx.bezierCurveTo(x + 6 * flip, hy + 4, x - 3 * flip, hy + 10, x + 2 * flip, hy + 16); ctx.stroke(); };
      if (view !== 'back') { strand(hx - r + 1, -1); if (front) strand(hx + r - 1, 1); }
      ctx.strokeStyle = hc; ctx.lineWidth = 2;
      if (view !== 'back') { const st = (x, flip) => { ctx.beginPath(); ctx.moveTo(x, hy - 4); ctx.bezierCurveTo(x + 6 * flip, hy + 4, x - 3 * flip, hy + 10, x + 2 * flip, hy + 16); ctx.stroke(); }; st(hx - r + 1, -1); if (front) st(hx + r - 1, 1); }
    }
  }
  if (s === 'spacebuns') for (const sx of view === 'side' ? [-4] : [-1, 1]) {
    const bx = hx + sx * (r - 2), by = hy - r - 3;
    circle(ctx, bx, by, 7.5); ink(ctx, hc, 2.2);
    ctx.strokeStyle = lo; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(bx, by, 4, 0.5, 4); ctx.stroke();
  }
  if (s === 'ponytail') {
    if (view === 'back') {
      ctx.beginPath(); ctx.moveTo(hx - 5, hy + 2); ctx.bezierCurveTo(hx - 9, hy + 18, hx + 4, hy + 26, hx + 2, hy + 32); ctx.bezierCurveTo(hx + 9, hy + 20, hx + 7, hy + 10, hx + 5, hy + 2); ink(ctx, hc, 2.2);
    }
    circle(ctx, view === 'back' ? hx : view === 'side' ? hx - r + 1 : hx + r - 4, view === 'back' ? hy + 2 : hy - r + 4, 3); ink(ctx, '#e94f37', 1.4);
  }
  if (s === 'braids' && view !== 'side') for (const sx of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const bx = hx + sx * (r - 2) + (k % 2 ? sx : -sx) * 1.2, by = hy + 4 + k * 6.5;
      ellipse(ctx, bx, by, 4.2, 4.6); ink(ctx, k % 2 ? hc : hi, 1.6);
    }
    circle(ctx, hx + sx * (r - 2), hy + 36, 2.8); ink(ctx, '#e94f37', 1.2);
  }
  if (s === 'braids' && view === 'side') for (let k = 0; k < 5; k++) { ellipse(ctx, hx - r + 3, hy + 4 + k * 6.5, 4.2, 4.6); ink(ctx, k % 2 ? hc : hi, 1.6); }
  if (s === 'slicked' && view !== 'back') {
    ctx.strokeStyle = hi; ctx.lineWidth = 1.6;
    for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.arc(hx + 6, hy + 6, r + k * 3, Math.PI * 1.15, Math.PI * 1.55); ctx.stroke(); }
  }
  if ((s === 'bob' || s === 'wavy') && front) { // bangs / side part
    ctx.beginPath(); ctx.moveTo(hx - r + 1, hy - 1); ctx.quadraticCurveTo(hx - 6, hy - r - 2, hx + 4, hy - r + 2);
    ctx.quadraticCurveTo(hx + r, hy - r + 2, hx + r - 1, hy + 2); ctx.lineTo(hx + r - 4, hy - 5); ctx.quadraticCurveTo(hx, hy - r + 8, hx - r + 4, hy - 4); ctx.closePath();
    ink(ctx, hc, 1.8);
  }
}

// ——— Face ——————————————————————————————————————————————————————————
function drawFace(ctx, L, view, hx, hy, expr, o, time) {
  const side = view === 'side';
  const eyes = side ? [7] : [-6, 6];
  const ey = hy + 1;
  const hc = optColor('hairColor', L.hairColor);
  const blink = expr === 'neutral' && Math.sin(time * 1.3 + (o.seed || 0)) > 0.975;
  // cheeks
  const blushA = L.face === 'blush' ? 0.55 : o.drunk ? 0.55 : 0.28;
  ctx.fillStyle = o.drunk ? `rgba(230,50,60,${blushA})` : `rgba(240,110,110,${blushA})`;
  for (const ex of eyes) { ellipse(ctx, hx + ex * 1.25 + (side ? 1 : 0), hy + 7, 3.6, 2.3); ctx.fill(); }
  if (L.face === 'freckles') { ctx.fillStyle = 'rgba(140,70,40,0.7)'; for (const ex of eyes) for (let k = 0; k < 4; k++) { circle(ctx, hx + ex * 1.2 + (k - 1.5) * 1.8, hy + 5 + (k % 2) * 1.6, 0.7); ctx.fill(); } }
  if (L.face === 'beautymark' && !side) { circle(ctx, hx + 6, hy + 10, 0.9); ctx.fillStyle = INK; ctx.fill(); }
  // eyes
  for (let n = 0; n < eyes.length; n++) {
    const ex = hx + eyes[n];
    const closedArc = (up) => { ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.beginPath(); up ? ctx.arc(ex, ey + 2, 3.4, Math.PI * 1.15, Math.PI * 1.85) : ctx.arc(ex, ey - 1, 3.4, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); };
    if (o.drunk) { closedArc(false); continue; }
    if (blink || expr === 'happy' || ((expr === 'wink' || expr === 'goofy') && (side || n === 1))) { closedArc(true); continue; }
    const big = expr === 'surprised';
    const ry = expr === 'focused' || expr === 'frustrated' ? 3.4 : 4.8;
    ellipse(ctx, ex, ey, big ? 4.2 : 3.8, big ? 5 : ry); ink(ctx, '#fff', 1.6);
    const look = side ? 1.3 : 0;
    circle(ctx, ex + look, ey + 0.6, big ? 2 : 2.9); ctx.fillStyle = '#2a1a12'; ctx.fill();
    circle(ctx, ex + look + 1, ey - 0.8, 1); ctx.fillStyle = '#fff'; ctx.fill();
    if (L.face === 'eyeliner') { ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(ex, ey + 0.5, 4, Math.PI * 1.1, Math.PI * 1.95); ctx.lineTo(ex + (eyes[n] < 0 ? -2 : 6), ey - 4); ctx.stroke(); }
  }
  // brows
  ctx.strokeStyle = shade(hc, -0.15); ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (const e of eyes) {
    const bx = hx + e, by = ey - 8;
    const inner = side ? -1 : e < 0 ? 1 : -1;
    ctx.beginPath();
    if (expr === 'focused' || expr === 'frustrated') { ctx.moveTo(bx - 4 * inner, by - 1); ctx.lineTo(bx + 4 * inner, by + 2.5); }
    else if (expr === 'surprised') { ctx.arc(bx, by + 1, 4, Math.PI * 1.15, Math.PI * 1.85); }
    else { ctx.moveTo(bx - 4, by + 1); ctx.quadraticCurveTo(bx, by - 2, bx + 4, by + 1); }
    ctx.stroke();
  }
  // nose
  if (side) { ctx.beginPath(); ctx.moveTo(hx + 16, hy - 1); ctx.quadraticCurveTo(hx + 21, hy + 4, hx + 16, hy + 6); ink(ctx, L.skinColor, 1.8); }
  else { ctx.strokeStyle = shade(L.skinColor, -0.25); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(hx - 1.5, hy + 6); ctx.quadraticCurveTo(hx, hy + 7.5, hx + 1.5, hy + 6); ctx.stroke(); }
  // facial hair (under the mouth so the mouth reads on top)
  const fh = L.facialHair;
  const mx = hx + (side ? 9 : 0), my = hy + 11;
  if (fh === 'stubble' || fh === 'shortbeard' || fh === 'fullbeard') {
    ctx.save(); ctx.beginPath(); ctx.ellipse(hx, hy, 18, 17, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = fh === 'stubble' ? `${hexA(hc, 0.32)}` : hc;
    ctx.beginPath();
    const depth = fh === 'fullbeard' ? 14 : fh === 'shortbeard' ? 9 : 7;
    if (side) ctx.ellipse(hx + 9, hy + 9, 9, depth, 0, 0, Math.PI);
    else { ctx.moveTo(hx - 16, hy + 1); ctx.quadraticCurveTo(hx - 15, hy + 10 + depth, hx, hy + 12 + depth); ctx.quadraticCurveTo(hx + 15, hy + 10 + depth, hx + 16, hy + 1); ctx.lineTo(hx + 12, hy + 4); ctx.quadraticCurveTo(hx, hy + 18, hx - 12, hy + 4); ctx.closePath(); }
    ctx.fill(); ctx.restore();
    if (fh === 'fullbeard') { ctx.beginPath(); ctx.moveTo(hx - 13, hy + 9); ctx.quadraticCurveTo(hx, hy + 30, hx + 13, hy + 9); ink(ctx, hc, 2); }
  }
  if (fh === 'mustache' || fh === 'shortbeard' || fh === 'fullbeard') {
    ctx.beginPath(); ctx.moveTo(mx, my - 3);
    ctx.quadraticCurveTo(mx - 6, my - 5, mx - 8, my - 1); ctx.quadraticCurveTo(mx - 4, my - 1, mx, my - 1.5);
    ctx.quadraticCurveTo(mx + 4, my - 1, mx + 8, my - 1); ctx.quadraticCurveTo(mx + 6, my - 5, mx, my - 3);
    ink(ctx, hc, 1.4);
  }
  // mouth
  ctx.lineWidth = 2; ctx.strokeStyle = INK;
  const lip = L.face === 'boldlip' ? '#c0283c' : '#b0464e';
  ctx.beginPath();
  if (expr === 'happy' || expr === 'wink') { // open grin
    ctx.moveTo(mx - 6, my); ctx.quadraticCurveTo(mx, my + 9, mx + 6, my); ctx.closePath(); ink(ctx, '#7a2230', 1.8);
    ctx.fillStyle = '#fff'; ctx.fillRect(mx - 4, my + 0.4, 8, 1.8);
  } else if (expr === 'surprised') { ellipse(ctx, mx, my + 3, 3, 4); ink(ctx, '#7a2230', 1.8); }
  else if (expr === 'goofy') {
    ctx.moveTo(mx - 6, my); ctx.quadraticCurveTo(mx, my + 7, mx + 6, my); ink(ctx, null, 2);
    ctx.beginPath(); ctx.ellipse(mx + 1.5, my + 5, 3, 3.6, 0.2, 0, Math.PI * 2); ink(ctx, '#e8707f', 1.4);
  } else if (expr === 'focused') { ctx.moveTo(mx - 4, my + 2); ctx.lineTo(mx + 4, my + 1); ctx.stroke(); }
  else if (expr === 'frustrated') {
    rr(ctx, mx - 5.5, my, 11, 5, 2); ink(ctx, '#fff', 1.8);
    ctx.beginPath(); ctx.moveTo(mx - 5, my + 2.5); ctx.lineTo(mx + 5, my + 2.5); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke();
  } else if (expr === 'annoyed') { ctx.moveTo(mx - 4, my + 2); ctx.lineTo(mx + 4, my + 1); ctx.stroke(); }
  else { ctx.arc(mx, my - 1, 4.5, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke(); }
  if (L.face === 'boldlip' && expr !== 'surprised') { ctx.beginPath(); ctx.ellipse(mx, my + 2, 3.8, 1.6, 0, 0, Math.PI * 2); ink(ctx, lip, 1); }
}
function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

// ——— Accessories ————————————————————————————————————————————————————
function drawEyewear(ctx, L, view, hx, hy) {
  if (L.eyes === 'none' || view === 'back') return;
  const eyes = view === 'side' ? [7] : [-6, 6];
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  for (const e of eyes) {
    ctx.beginPath();
    if (L.eyes === 'round') ctx.arc(hx + e, hy + 1, 5.6, 0, Math.PI * 2);
    else rr(ctx, hx + e - 6, hy - 3.5, 12, 9, 2);
    ctx.fillStyle = 'rgba(200,230,255,0.18)'; ctx.fill(); ctx.stroke();
  }
  ctx.beginPath();
  if (view === 'side') { ctx.moveTo(hx + 1, hy); ctx.lineTo(hx - 8, hy - 1); }
  else { ctx.moveTo(hx - 1, hy); ctx.lineTo(hx + 1, hy); ctx.moveTo(hx - 12, hy); ctx.lineTo(hx - 16, hy - 1); ctx.moveTo(hx + 12, hy); ctx.lineTo(hx + 16, hy - 1); }
  ctx.stroke();
}

function drawEars(ctx, L, view, hx, hy, r) {
  const xs = view === 'front' ? [-r, r] : view === 'side' ? [-3] : [];
  for (const ex of xs) {
    circle(ctx, hx + ex, hy + 3, 4.2); ink(ctx, L.skinColor, 2);
    if (L.ears === 'hoops') { ctx.beginPath(); ctx.arc(hx + ex, hy + 11, 3.6, 0, Math.PI * 2); ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke(); ctx.strokeStyle = BRASS; ctx.lineWidth = 1.8; ctx.stroke(); }
    if (L.ears === 'studs') { circle(ctx, hx + ex, hy + 7, 1.8); ink(ctx, '#e8eef4', 1); }
    if (L.ears === 'stars') {
      ctx.strokeStyle = BRASS; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(hx + ex, hy + 7); ctx.lineTo(hx + ex, hy + 11); ctx.stroke();
      ctx.save(); ctx.translate(hx + ex, hy + 13); ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 1.2 : 3; ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
      ctx.closePath(); ink(ctx, BRASS, 0.8); ctx.restore();
    }
  }
}

function drawHeadwear(ctx, L, view, hx, hy, r, capColor) {
  const head = L.head === 'none' && capColor ? 'cap' : L.head;
  const front = view === 'front', side = view === 'side';
  if (head === 'cap') {
    const c = capColor || '#2d3142';
    ctx.beginPath(); ctx.arc(hx, hy - 4, r + 1.5, Math.PI, 0); ctx.closePath(); ink(ctx, c, 2.5);
    ctx.strokeStyle = shade(c, 0.12); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(hx, hy - r - 5); ctx.lineTo(hx, hy - 5); ctx.stroke();
    circle(ctx, hx, hy - r - 5, 1.8); ink(ctx, c, 1);
    if (front) { ctx.beginPath(); ctx.ellipse(hx, hy - 4, r + 1, 4.5, 0, 0, Math.PI); ink(ctx, shade(c, -0.12), 2); }
    else if (side) { ctx.beginPath(); ctx.ellipse(hx + r, hy - 4, 11, 3.2, 0, 0, Math.PI * 2); ink(ctx, shade(c, -0.12), 2); }
    else { rr(ctx, hx - 6, hy - 6, 12, 4, 2); ink(ctx, shade(c, -0.2), 1.5); }
  } else if (head === 'police') {
    // Peaked police cap: navy crown, black visor, gold badge.
    ctx.beginPath(); ctx.moveTo(hx - r - 2, hy - 8); ctx.lineTo(hx - r + 1, hy - r - 9); ctx.quadraticCurveTo(hx, hy - r - 15, hx + r - 1, hy - r - 9); ctx.lineTo(hx + r + 2, hy - 8); ctx.closePath();
    ink(ctx, '#22355f', 2.5);
    ctx.fillStyle = '#111'; ctx.fillRect(hx - r - 1, hy - 11, (r + 1) * 2, 4);
    if (view !== 'back') {
      ctx.beginPath(); ctx.ellipse(hx + (side ? 8 : 0), hy - 7, side ? 12 : r, 3.5, 0, 0, Math.PI); ink(ctx, '#111', 2);
      circle(ctx, hx + (side ? 6 : 0), hy - r - 4, 3.2); ink(ctx, BRASS, 1.2);
    }
  } else if (head === 'fedora') {
    ctx.beginPath(); ctx.ellipse(hx, hy - 8, r + 10, 5, 0, 0, Math.PI * 2); ink(ctx, '#2b2622', 2.5);
    ctx.beginPath(); ctx.moveTo(hx - r + 1, hy - 8); ctx.quadraticCurveTo(hx - r + 2, hy - r - 13, hx, hy - r - 10); ctx.quadraticCurveTo(hx + r - 2, hy - r - 13, hx + r - 1, hy - 8); ctx.closePath(); ink(ctx, '#3a332e', 2.5);
    ctx.fillStyle = '#b8862e'; ctx.fillRect(hx - r + 2, hy - 13, (r - 2) * 2, 4);
  } else if (head === 'headband' && view !== 'back') {
    ctx.beginPath(); ctx.arc(hx, hy + 2, r + 0.5, Math.PI * 1.08, Math.PI * 1.92); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
    ctx.strokeStyle = '#2d3e8f'; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.fillStyle = '#e94f37'; for (let k = 0; k < 4; k++) { const a = Math.PI * (1.2 + k * 0.18); circle(ctx, hx + Math.cos(a) * (r + 0.5), hy + 2 + Math.sin(a) * (r + 0.5), 0.9); ctx.fill(); }
    const bx = hx + (side ? -r + 4 : r - 2), by = hy - r + 6;
    ctx.beginPath(); ctx.ellipse(bx - 3, by - 3, 5, 3, -0.6, 0, Math.PI * 2); ink(ctx, '#d92b3a', 1.6);
    ctx.beginPath(); ctx.ellipse(bx + 3, by - 4, 5, 3, 0.6, 0, Math.PI * 2); ink(ctx, '#d92b3a', 1.6);
  } else if (head === 'flower' && view !== 'back') {
    const fx = hx + (side ? -6 : -r + 5), fy = hy - r + 7;
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; circle(ctx, fx + Math.cos(a) * 3.6, fy + Math.sin(a) * 3.6, 2.8); ink(ctx, '#ffc93c', 1.2); }
    circle(ctx, fx, fy, 2.2); ink(ctx, '#e07a1f', 1);
  }
}

function drawNeckwear(ctx, L, view, y) {
  if (L.neck === 'none' || view === 'back') return;
  if (L.neck === 'bowtie') {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(-7, y - 4); ctx.lineTo(-7, y + 4); ctx.closePath(); ink(ctx, '#d62f2f', 1.6);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(7, y - 4); ctx.lineTo(7, y + 4); ctx.closePath(); ink(ctx, '#d62f2f', 1.6);
    circle(ctx, 0, y, 2); ink(ctx, '#a81f1f', 1.2);
  } else {
    ctx.beginPath(); ctx.ellipse(0, y - 1, 9, 3.5, 0, 0, Math.PI * 2); ink(ctx, '#c9283a', 1.8);
    ctx.beginPath(); ctx.moveTo(3, y); ctx.lineTo(9, y + 9); ctx.lineTo(4, y + 8); ctx.closePath(); ink(ctx, '#c9283a', 1.4);
    ctx.fillStyle = '#fff'; for (const [dx, dy] of [[-5, -1], [1, -2], [5, 0], [6, 5]]) { circle(ctx, dx, y + dy, 0.8); ctx.fill(); }
  }
}

// ——— Head ——————————————————————————————————————————————————————————
function drawHead(ctx, o, view, hx, hy, time) {
  const L = o.look;
  const r = 17;
  const hc = optColor('hairColor', L.hairColor);
  if (!o.behindDone) hairBehind(ctx, L, view, hx, hy, r, hc);
  if (view === 'front') drawEars(ctx, L, view, hx, hy, r);
  ctx.beginPath(); ctx.ellipse(hx, hy, r + 1, r, 0, 0, Math.PI * 2); ink(ctx, L.skinColor, 2.5);
  if (view !== 'back') drawFace(ctx, L, view, hx, hy, o.expr || 'neutral', o, time);
  hairOver(ctx, L, view, hx, hy, r, hc, time);
  if (view === 'side') drawEars(ctx, L, view, hx, hy, r); // ear sits on top of the hair in profile
  drawEyewear(ctx, L, view, hx, hy);
  drawHeadwear(ctx, L, view, hx, hy, r, o.cap);
}

// ——— Full body —————————————————————————————————————————————————————
// o: { x, y, s, view: front|side|back, flip, walk, moving, look, pose, held, outfit: bartender|barback|guest,
//      cap, stunned, stunAngle, expr, drunk, seed, handY, shirt (guest shirt colour), pants }
function drawPerson(ctx, o, time) {
  const view = o.view, flip = o.flip || 1;
  const L = Object.assign({}, o.look);
  L.skinColor = optColor('skin', L.skin);
  const outfit = LOOK_OPTIONS.outfit.find(x => x.id === L.outfit) || LOOK_OPTIONS.outfit[0];
  const cop = o.outfit === 'cop';
  const shirt = cop ? '#2b4a8c' : o.outfit === 'guest' ? (o.shirt || outfit.shirt) : o.outfit === 'barback' ? '#5b6168' : outfit.shirt;
  const apronC = outfit.apron;
  const pants = cop ? '#1b2440' : o.pants || PANTS;
  ctx.save();
  ctx.translate(o.x, o.y);
  if (o.s) ctx.scale(o.s, o.s);
  ellipse(ctx, 0, 0, 19, 6); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fill();
  if (o.stunned) ctx.rotate(o.stunAngle);
  if (view === 'side') ctx.scale(flip, 1);
  const ph = o.walk || 0;
  const mv = o.moving ? 1 : 0;
  const bob = mv ? -Math.abs(Math.sin(ph)) * 2.5 : 0;
  const hipY = -20 + bob, shY = -44 + bob, headY = -62 + bob;

  // Legs: rolled jeans + sneakers.
  if (view === 'side') {
    const s1 = Math.sin(ph) * 10 * mv;
    limb(ctx, -1, hipY, -s1, -5, -3, 8, shade(pants, -0.12), shade(pants, -0.12));
    limb(ctx, 1, hipY, s1, -5, -3, 8, pants, pants); // knees always bend forward
    for (const fx of [-s1, s1]) { ctx.fillStyle = CUFF; ctx.fillRect(fx - 4.5, -9, 9, 4); }
    sneaker(ctx, -s1 + 1, -1, 1); sneaker(ctx, s1 + 1, -1, 1);
  } else {
    const l1 = Math.max(0, Math.sin(ph)) * 5 * mv, l2 = Math.max(0, -Math.sin(ph)) * 5 * mv;
    limb(ctx, -6, hipY, -7, -5 - l1, 0, 9, pants, pants);
    limb(ctx, 6, hipY, 7, -5 - l2, 0, 9, pants, pants);
    for (const [fx, l] of [[-7, l1], [7, l2]]) { rr(ctx, fx - 5.5, -10 - l, 11, 4.5, 1.5); ink(ctx, CUFF, 1.4); }
    sneaker(ctx, -8, -1 - l1, 0); sneaker(ctx, 6, -1 - l2, 0);
  }

  // Hands / held item per pose.
  const swing = Math.sin(ph) * 7 * mv;
  let hands, item = null;
  const pose = o.pose;
  if (pose === 'shake') {
    const k = Math.sin(time * 30);
    const tx = 27 + k * 3, ty = shY + 4 + k * 8;
    hands = [[tx - 6, ty - 22], [tx + 1, ty - 4]];
    item = { x: tx, y: ty, rot: 0.35 + k * 0.1, s: 0.95 };
  } else if (pose === 'stir') {
    const gx = view === 'side' ? 12 : 6, gy = -10 + bob;
    const a = time * 11;
    const sx = gx + Math.cos(a) * 4, sy = gy - 34 + Math.sin(a) * 1.5;
    hands = [[gx - 10, gy - 12], [sx, sy]];
    item = { x: gx, y: gy, rot: 0, s: 0.95, spoon: [sx, sy, gx + Math.cos(a) * 3, gy - 12] };
  } else if (pose === 'pour' || pose === 'carry') {
    const reach = pose === 'pour' ? 6 : 0;
    if (view === 'side') { hands = [[14 + reach, shY + 13], [17 + reach, shY + 17]]; item = { x: 16 + reach, y: shY + 27, rot: 0, s: 0.85 }; }
    else if (view === 'back') { hands = [[-13, shY + 7], [13, shY + 7]]; item = { x: 16, y: shY + 2, rot: 0, s: 0.85 }; }
    else { hands = [[-7, shY + 19], [7, shY + 19]]; item = { x: 0, y: shY + 29, rot: 0, s: 0.85 }; }
  } else if (pose === 'lean' || pose === 'hold' || pose === 'sip' || pose === 'setdown') {
    const hy = o.handY;
    // Forearms folded on the bar: hands toward the middle, elbows out at the sides.
    const rest = Math.max(hy, shY + 6);
    if (pose === 'lean') hands = [[-7, rest], [7, rest]];
    else if (pose === 'hold') { hands = [[-7, rest], [17, shY + 20]]; item = { x: 17, y: shY + 31, rot: 0, s: 0.8 }; }
    else if (pose === 'sip') { hands = [[-7, rest], [8, headY + 17]]; item = { x: 10, y: headY + 29, rot: -0.5, s: 0.8 }; }
    else { hands = [[-7, rest], [16, rest - 2]]; item = { x: 18, y: rest + 6, rot: 0, s: 0.8 }; }
  } else if (pose === 'hip') { // character-sheet pose: one hand on hip
    hands = [[-14, hipY + 1], [19, hipY + 4]];
  } else {
    hands = view === 'side' ? [[-swing, hipY + 3], [swing, hipY + 3]] : [[-18, hipY + 3 + swing * 0.3], [18, hipY + 3 - swing * 0.3]];
  }
  const tw = view === 'side' ? 21 : 32;
  const shoulders = view === 'side' ? [[-2, shY + 5], [2, shY + 5]] : [[-tw / 2 + 2, shY + 5], [tw / 2 - 2, shY + 5]];
  const drawArm = (i) => {
    const [ax, ay] = shoulders[i], [bx, by] = hands[i];
    limb(ctx, ax, ay, bx, by, elbowBend(ax, ay, bx, by, view === 'side' ? 4 : 6, view), 7.5, shirt, L.skinColor, 0.62);
  };
  const drawHand = (i) => { circle(ctx, hands[i][0], hands[i][1], 4.3); ink(ctx, L.skinColor, 2); };

  // Long hair hangs behind the body (except from the back, where it covers it).
  if (view !== 'back') hairBehind(ctx, L, view, 0, headY, 17, optColor('hairColor', L.hairColor));
  if (view === 'side') { drawArm(0); drawHand(0); }
  // Torso (shirt).
  rr(ctx, -tw / 2, shY, tw, hipY - shY + 6, 10); ink(ctx, shirt, 2.5);
  if (view === 'front' && o.outfit !== 'barback') { // collar
    ctx.beginPath(); ctx.moveTo(-8, shY + 1); ctx.lineTo(-1, shY + 8); ctx.lineTo(-3, shY + 1); ctx.closePath(); ink(ctx, shade(shirt, 0.08), 1.6);
    ctx.beginPath(); ctx.moveTo(8, shY + 1); ctx.lineTo(1, shY + 8); ctx.lineTo(3, shY + 1); ctx.closePath(); ink(ctx, shade(shirt, 0.08), 1.6);
  }
  if (cop) { // duty belt + gold badge
    rr(ctx, -tw / 2, hipY - 4, tw, 5, 1.5); ink(ctx, '#15151a', 1.6);
    if (view !== 'back') {
      ctx.save(); ctx.translate(view === 'side' ? 4 : -7, shY + 11); ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 2 : 4.5; ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
      ctx.closePath(); ink(ctx, BRASS, 1.2); ctx.restore();
    }
  }
  if (o.outfit === 'bartender') drawApron(ctx, view, shY, hipY, tw, apronC);
  else if (o.outfit === 'barback') {
    const vest = '#d4ff3a';
    if (view === 'side') { rr(ctx, -tw / 2 + 2, shY + 3, tw - 4, hipY - shY - 1, 5); ink(ctx, vest, 2); }
    else { rr(ctx, -tw / 2 + 1, shY + 3, 12, hipY - shY - 1, 4); ink(ctx, vest, 2); rr(ctx, tw / 2 - 13, shY + 3, 12, hipY - shY - 1, 4); ink(ctx, vest, 2); }
    ctx.fillStyle = '#e8e8e8'; ctx.fillRect(-tw / 2 + 2, shY + 14, tw - 4, 3); ctx.fillRect(-tw / 2 + 2, hipY - 6, tw - 4, 3);
  }
  if (view === 'front') drawNeckwear(ctx, L, view, shY + 3);

  const drawHeld = () => {
    if (!item || !o.held) return;
    drawItem(ctx, o.held, item.x, item.y, item.s, time, item.rot);
    if (item.spoon) {
      const [a, b, c, d] = item.spoon;
      ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.strokeStyle = '#e3e8ec'; ctx.lineWidth = 1.8; ctx.stroke();
    }
  };
  if (view !== 'side') drawArm(0);
  drawArm(1);
  const headView = view === 'side' ? 'side' : view;
  const headO = Object.assign({}, o, { look: L, behindDone: view !== 'back' });
  if (view === 'back') { drawHand(0); drawHand(1); drawHead(ctx, headO, 'back', 0, headY, time); drawHeld(); }
  else { drawHead(ctx, headO, headView, 0, headY, time); drawHeld(); if (view !== 'side') drawHand(0); drawHand(1); }
  ctx.restore();
}

function drawApron(ctx, view, shY, hipY, tw, col) {
  const strap = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = INK; ctx.lineWidth = 4.2; ctx.stroke(); ctx.strokeStyle = LEATHER; ctx.lineWidth = 2.6; ctx.stroke(); };
  if (view === 'back') {
    // Crossed straps and a tied bow at the waist.
    strap(-tw / 2 + 4, shY + 2, tw / 2 - 5, hipY - 7); strap(tw / 2 - 4, shY + 2, -tw / 2 + 5, hipY - 7);
    ctx.beginPath(); ctx.moveTo(-tw / 2, hipY - 7); ctx.lineTo(tw / 2, hipY - 7); ctx.strokeStyle = INK; ctx.lineWidth = 4.2; ctx.stroke(); ctx.strokeStyle = LEATHER; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-4, hipY - 7, 4.5, 2.6, -0.4, 0, Math.PI * 2); ink(ctx, LEATHER, 1.5);
    ctx.beginPath(); ctx.ellipse(4, hipY - 7, 4.5, 2.6, 0.4, 0, Math.PI * 2); ink(ctx, LEATHER, 1.5);
    strap(-1, hipY - 6, -3, hipY + 2); strap(1, hipY - 6, 3, hipY + 2);
    // apron skirt edges peeking at the sides
    ctx.fillStyle = col; ctx.fillRect(-tw / 2 - 1, hipY - 4, 4, 12); ctx.fillRect(tw / 2 - 3, hipY - 4, 4, 12);
    return;
  }
  const side = view === 'side';
  const bibW = side ? 8 : 18, skirtW = side ? 12 : tw + 2;
  const off = side ? 4 : 0;
  ctx.beginPath();
  ctx.moveTo(off - bibW / 2, shY + 9); ctx.lineTo(off + bibW / 2, shY + 9);
  ctx.lineTo(off + bibW / 2 + 1, hipY - 7); ctx.lineTo(off + skirtW / 2, hipY - 7);
  ctx.lineTo(off + skirtW / 2 - 1, hipY + 12); ctx.quadraticCurveTo(off, hipY + 14, off - skirtW / 2 + 1, hipY + 12);
  ctx.lineTo(off - skirtW / 2, hipY - 7); ctx.lineTo(off - bibW / 2 - 1, hipY - 7); ctx.closePath();
  ink(ctx, col, 2.2);
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(off - bibW / 2 + 2, shY + 11, 2, hipY - shY);
  if (!side) {
    strap(-bibW / 2 + 1, shY + 10, -tw / 2 + 5, shY + 1); strap(bibW / 2 - 1, shY + 10, tw / 2 - 5, shY + 1);
    circle(ctx, -bibW / 2 + 1, shY + 10, 1.6); ink(ctx, BRASS, 1); circle(ctx, bibW / 2 - 1, shY + 10, 1.6); ink(ctx, BRASS, 1);
    rr(ctx, 2, shY + 13, 6, 2.6, 0.8); ink(ctx, BRASS, 1);                          // brass name plate
    ctx.beginPath(); ctx.moveTo(-tw / 2 - 1, hipY - 7); ctx.lineTo(tw / 2 + 1, hipY - 7); ctx.strokeStyle = LEATHER; ctx.lineWidth = 2; ctx.stroke();
    rr(ctx, 3, hipY - 3, 9, 8, 1.5); ink(ctx, shade(col, 0.05), 1.3);              // pocket
    ctx.strokeStyle = '#c47a2c'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(10, hipY - 7); ctx.lineTo(10, hipY - 1); ctx.stroke();
    // bar towel tucked at the hip
    ctx.beginPath(); ctx.moveTo(-tw / 2 + 2, hipY - 8); ctx.lineTo(-tw / 2 + 10, hipY - 8);
    ctx.lineTo(-tw / 2 + 9, hipY + 10); ctx.quadraticCurveTo(-tw / 2 + 5, hipY + 12, -tw / 2 + 1, hipY + 9); ctx.closePath();
    ink(ctx, '#f6f3ea', 1.6);
    ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-tw / 2 + 5, hipY - 6); ctx.lineTo(-tw / 2 + 5, hipY + 9); ctx.stroke();
  } else {
    strap(off, shY + 10, -1, shY + 1);
  }
}

function viewOf(fx, fy) {
  if (Math.abs(fy) >= Math.abs(fx) * 0.9) return { view: fy < 0 ? 'back' : 'front', flip: 1 };
  return { view: 'side', flip: fx >= 0 ? 1 : -1 };
}
