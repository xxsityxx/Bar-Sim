// Bar-Sim — drawing helpers, glassware and garnishes, and the scoreboard, tickets, drink lists and pop-ups.
'use strict';

// The look is the "Bar-Sim Character Customization" sheet: warm paper, cocoa lettering, mint ribbons, mustard pills, and outlines
// that are a darker tone of whatever they go round (lineOf). Colours that turn up everywhere live here.
const FONT = 'Grandstander, "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const INK = '#4a2816', COCOA = '#4a2b1a', PAPER = '#fdf1dc', CARD = '#fff8ea', TAN = '#8a6348', MINT = '#b5dcc0', MUSTARD = '#f9c45c', BRICK = '#c4452f', LEAF = '#3f7d4a';

function rr(ctx, x, y, w, h, r) {
  w = Math.max(0, w); h = Math.max(0, h); r = Math.min(r, w / 2, h / 2);      // nothing to draw is not an error
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
// Fill the current path with a cartoon outline.
function ink(ctx, fill, lw = 2.5, line = fill ? lineOf(fill) : INK) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = line; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
function ellipse(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }

// ——— Touch scaling ———————————————————————————————————————————————
// On a phone the 1280x720 view is shrunk to a few hundred pixels, so everything drawn over the bar (text, tickets, the
// drink list, the scoreboard) is drawn bigger. K() is 1 on a computer. Code that already scales the canvas itself bumps _noK so
// its text is not made bigger twice.
let _noK = 0;
const K = () => (_noK || typeof TouchUI === 'undefined' || !TouchUI.on ? 1 : TouchUI.k);
// The scoreboard grows less than the rest, or it would eat the top of a phone screen.
const hudK = () => (typeof TouchUI !== 'undefined' && TouchUI.on ? TouchUI.hudK : 1);
const hudHeight = () => 46 * hudK();
// Where the drink list was drawn this frame, so a tap can pick an item (touch.js): { x, y, w, h, cells: [{ x, y, w, h }] }.
window.UIHits = { panel: null };

function text(ctx, str, x, y, { size = 14, color = CARD, align = 'center', weight = 'bold', outline = 'rgba(66,32,15,0.92)', base = 'middle', max } = {}) {
  size *= K();
  ctx.font = `${weight === 'bold' ? 800 : weight === 'normal' ? 600 : weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = base;
  if (outline) { ctx.lineWidth = Math.max(2.5, size / 4); ctx.strokeStyle = outline; ctx.lineJoin = 'round'; ctx.strokeText(str, x, y, max); }
  ctx.fillStyle = color; ctx.fillText(str, x, y, max);
}

function shade(hex, amt) {
  if (hex[0] !== '#') return hex;
  const n = parseInt(hex.slice(1), 16);
  const f = c => clamp(Math.round(c + amt * 255), 0, 255);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
// The outline that goes with a colour: the same hue, much darker and browner. Nothing in the game is outlined in black.
const _lines = new Map();
function lineOf(fill) {
  let l = _lines.get(fill);
  if (!l) {
    const m = fill[0] === '#' ? parseInt(fill.length === 4 ? fill.slice(1).replace(/./g, '$&$&') : fill.slice(1, 7), 16) : 0, c = fill[0] === '#' ? [m >> 16, (m >> 8) & 255, m & 255] : (fill.match(/[\d.]+/g) || [120, 80, 50]).map(Number);
    l = '#' + [0x46, 0x22, 0x10].map((d, i) => Math.round(c[i] * 0.3 + d * 0.7).toString(16).padStart(2, '0')).join('');
    _lines.set(fill, l);
  }
  return l;
}
// Deterministic pseudo-random for static texture details (wood grain etc.).
function hash(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

// ——— Glassware ——————————————————————————————————————————————————
const SHAPES = {
  shot:     { bowl: c => { c.moveTo(-7, -14); c.lineTo(7, -14); c.lineTo(5.5, -1); c.lineTo(-5.5, -1); c.closePath(); }, top: -14, bot: -2 },
  rocks:    { bowl: c => { c.moveTo(-12, -20); c.lineTo(12, -20); c.lineTo(10.5, -1); c.lineTo(-10.5, -1); c.closePath(); }, top: -20, bot: -4 },
  highball: { bowl: c => { c.moveTo(-8.5, -36); c.lineTo(8.5, -36); c.lineTo(7.5, -1); c.lineTo(-7.5, -1); c.closePath(); }, top: -36, bot: -4 },
  coupe:    { bowl: c => { c.moveTo(-15, -27); c.lineTo(15, -27); c.ellipse(0, -27, 15, 9, 0, 0, Math.PI); c.closePath(); }, top: -27, bot: -18, stem: [-18, 0] },
  martini:  { bowl: c => { c.moveTo(-16, -32); c.lineTo(16, -32); c.lineTo(0, -15); c.closePath(); }, top: -32, bot: -15, stem: [-15, 0] },
  flute:    { bowl: c => { c.moveTo(-6, -38); c.lineTo(6, -38); c.lineTo(5, -18); c.quadraticCurveTo(0, -12, -5, -18); c.closePath(); }, top: -38, bot: -14, stem: [-14, 0] },
  wine:     { bowl: c => { c.moveTo(-9, -34); c.lineTo(9, -34); c.bezierCurveTo(14, -26, 12, -14, 0, -13); c.bezierCurveTo(-12, -14, -14, -26, -9, -34); c.closePath(); }, top: -34, bot: -13, stem: [-13, 0] },
  mule:     { bowl: c => { rr(c, -11, -24, 22, 23, 4); }, top: -24, bot: -2, opaque: '#d5803f' },
  tin:      { bowl: c => { c.moveTo(-10, -34); c.lineTo(10, -34); c.lineTo(8, -1); c.lineTo(-8, -1); c.closePath(); }, top: -34, bot: -2, opaque: '#c9c2b9' },
  mixglass: { bowl: c => { c.moveTo(-12, -28); c.lineTo(12, -28); c.lineTo(11, -1); c.lineTo(-11, -1); c.closePath(); }, top: -28, bot: -4 },
};

// Frost speckle positions (stable).
const FROST = Array.from({ length: 22 }, (_, i) => [hash(i) * 18 - 9, -3 - hash(i + 50) * 29, 0.8 + hash(i + 99) * 1.4]);

function drawVessel(ctx, v, x, y, s = 1, t = 0, rot = 0) {
  const key = v.kind === 'glass' ? v.type : v.kind;
  const sh = SHAPES[key];
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  if (sh.stem) {
    ctx.beginPath(); ctx.moveTo(0, sh.stem[0]); ctx.lineTo(0, sh.stem[1]);
    ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.strokeStyle = '#f3f3ea'; ctx.lineWidth = 2; ctx.stroke();
    ellipse(ctx, 0, -1, 8, 2.6); ink(ctx, '#f3f3ea', 1.8, INK);
  }
  const amt = total(v), cap = capOf(v);
  const frac = clamp(amt / cap, 0, 1);
  const mixKind = v.kind === 'tin' || v.kind === 'mixglass';
  const frost = mixKind && v.ice ? clamp(v.progress || 0, 0, 1) : 0;
  // body
  ctx.beginPath(); sh.bowl(ctx);
  ctx.fillStyle = sh.opaque || 'rgba(247,250,242,0.5)'; ctx.fill();
  ctx.save(); ctx.beginPath(); sh.bowl(ctx); ctx.clip();
  if (!sh.opaque) {
    if (frac > 0) {
      const lvl = sh.bot - (sh.bot - sh.top) * frac;
      ctx.fillStyle = mixColor(v); ctx.globalAlpha = 0.9; ctx.fillRect(-20, lvl, 40, 50);
      ctx.globalAlpha = 0.35; ctx.fillStyle = '#fff'; ctx.fillRect(-20, lvl, 40, 1.5);
      ctx.globalAlpha = 1;
      if (v.kind === 'mixglass' && v.stirring) { // swirl
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(0, lvl + 6, 8, 2.5, 0, t * 9, t * 9 + 4); ctx.stroke();
      }
    }
    if (v.ice) {
      for (let i = 0; i < 4; i++) {
        const span = sh.bot - sh.top;
        const ix = -7 + (i % 2) * 8 + (i > 1 ? 2 : 0), iy = sh.bot - span * (0.22 + 0.3 * Math.floor(i / 2)) - 4;
        rr(ctx, ix, iy, 6, 6, 1.5); ink(ctx, 'rgba(255,255,255,0.82)', 0.9, 'rgba(120,158,160,0.9)');
      }
    }
  } else {
    // metal / copper shading
    ctx.fillStyle = 'rgba(92,38,14,0.16)'; ctx.fillRect(3, -40, 12, 42);
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(-7, -36, 3, 36);
  }
  // Frost creeps up from the bottom while shaking / stirring — it doubles as the progress meter.
  if (frost > 0) {
    const fullH = sh.bot - sh.top + 6, fh = fullH * frost, edge = 2 - fh;
    ctx.fillStyle = v.watery ? 'rgba(120,175,240,0.8)' : 'rgba(242,251,255,0.85)';
    ctx.beginPath(); ctx.moveTo(-20, 4); ctx.lineTo(-20, edge);
    for (let fx = -20; fx <= 20; fx += 4) ctx.lineTo(fx, edge + Math.sin(fx * 0.9 + t * 4) * 1.6);
    ctx.lineTo(20, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff';
    FROST.forEach(([fx, fy, r]) => { if (fy > edge + 2) { circle(ctx, fx, fy, r); ctx.fill(); } });
  }
  ctx.restore();
  if (sh.opaque && (frac > 0 || v.ice)) {
    ellipse(ctx, 0, sh.top + 1.5, key === 'tin' ? 9 : 10, 2.6); ink(ctx, frac > 0 ? mixColor(v) : '#f4fbff', 1.2);
  }
  ctx.beginPath(); sh.bowl(ctx); ink(ctx, null, 2.2);
  if (!sh.opaque) { // glass shine
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(sh.top < -30 ? -5 : -7, sh.top + 4); ctx.lineTo(sh.top < -30 ? -4.5 : -6, sh.bot - 3); ctx.stroke();
  }
  if (key === 'mule') { ctx.beginPath(); ctx.arc(12, -13, 6, -Math.PI / 2, Math.PI / 2); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = '#d5803f'; ctx.lineWidth = 2.5; ctx.stroke(); }
  if (key === 'mixglass') {
    ctx.strokeStyle = 'rgba(240,250,255,0.4)'; ctx.lineWidth = 1;
    for (let i = -7; i <= 7; i += 4.5) { ctx.beginPath(); ctx.moveTo(i, -25); ctx.lineTo(i * 0.9, -4); ctx.stroke(); }
  }
  // READY: glowing cyan outline + sparkles. OVER-DILUTED: blue and dripping.
  if (mixKind && v.method && !v.watery && !v.warm) {
    const pulse = (Math.sin(t * 9) + 1) / 2;
    ctx.beginPath(); sh.bowl(ctx); ctx.strokeStyle = 'rgba(249,196,92,0.5)'; ctx.lineWidth = 7 + pulse * 4; ctx.stroke();   // the glow
    ctx.strokeStyle = MUSTARD; ctx.lineWidth = 2.5; ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = t * 3 + i * 1.6, p2 = (Math.sin(t * 8 + i * 2) + 1) / 2;
      sparkle(ctx, Math.cos(a) * 15, -18 + Math.sin(a) * 18, 2.5 + p2 * 3.5);
    }
  }
  if (v.watery) {
    for (let i = 0; i < 4; i++) {
      const dy = ((t * 40 + i * 11) % 30);
      ctx.globalAlpha = 1 - dy / 30;
      ctx.beginPath(); const dx = -8 + i * 5.5, yy = 2 + dy;
      ctx.moveTo(dx, yy - 5); ctx.quadraticCurveTo(dx + 3, yy, dx, yy + 2); ctx.quadraticCurveTo(dx - 3, yy, dx, yy - 5);
      ink(ctx, '#5aa0ff', 1, '#1f4f99');
    }
    ctx.globalAlpha = 1;
  }
  if (v.garnish) v.garnish.forEach((g, i) => drawGarnish(ctx, g, sh.top, i, key));
  ctx.restore();
}

function sparkle(ctx, x, y, r) {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rad = i % 2 ? r * 0.36 : r * 1.2; ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
  ctx.closePath(); ink(ctx, '#ffdf85', 1, '#b9781c');
  ctx.restore();
}

function drawGarnish(ctx, g, top, i, key) {
  const col = GARNISHES[g].color;
  const rx = 6 + i * 5 - (key === 'shot' ? 3 : 0);
  ctx.save();
  switch (g) {
    case 'salt_rim':
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.setLineDash([2, 1.5]);
      ctx.beginPath(); ctx.moveTo(-13, top); ctx.lineTo(13, top); ctx.stroke(); break;
    case 'lemon_twist': case 'orange_peel':
      ctx.beginPath(); ctx.moveTo(rx - 4, top - 1); ctx.quadraticCurveTo(rx + 2, top - 8, rx + 6, top + 3);
      ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke(); break;
    case 'cherry': case 'olive':
      ctx.strokeStyle = '#f0dcb8'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(rx - 2, top - 10); ctx.lineTo(rx - 2, top + 5); ctx.stroke();
      circle(ctx, rx - 2, top + 3, 3.4); ink(ctx, col, 1.3);
      circle(ctx, rx - 3, top + 2, 1); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill(); break;
    case 'mint_sprig':
      for (let k = 0; k < 3; k++) { ellipse(ctx, rx - 4 + k * 3, top - 4 - (k % 2) * 3, 2.6, 4.2, k - 1); ink(ctx, col, 1); }
      break;
    case 'coffee_beans':
      for (let k = -1; k <= 1; k++) { ellipse(ctx, k * 4, top + 2, 2, 1.3); ink(ctx, col, 0.8, '#000'); }
      break;
    case 'pineapple_wedge': case 'grapefruit_wedge': case 'lime_wedge':
      ctx.beginPath(); ctx.moveTo(rx - 3, top + 1); ctx.lineTo(rx + 5, top - 7); ctx.lineTo(rx + 7, top + 3); ctx.closePath(); ink(ctx, col, 1.4);
      if (g === 'pineapple_wedge') { ctx.beginPath(); ctx.moveTo(rx + 5, top - 7); ctx.lineTo(rx + 4, top - 13); ctx.lineTo(rx + 8, top - 8); ink(ctx, '#3f9a3f', 1); }
      break;
    default: // wheels & slices
      circle(ctx, rx, top, 5.2); ink(ctx, col, 1.5); circle(ctx, rx, top, 3.9); ctx.fillStyle = 'rgba(255,250,226,0.62)'; ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 0.9;
      for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(rx, top); ctx.lineTo(rx + Math.cos(k * 1.05) * 3.8, top + Math.sin(k * 1.05) * 3.8); ctx.stroke(); }
  }
  ctx.restore();
}

// A closed cocktail shaker, standing on (0, 0).
function drawShaker(ctx) {
  const line = '#54291a';
  ctx.save(); ctx.translate(0, -26);
  paint(ctx, 'M -14,-6 L 14,-6 L 11,24 Q 0,28 -11,24 Z', '#cdc7be', 2.4, line);
  ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.fill(P('M -9.6,-3 L -5.4,-3 L -4.6,22 L -7.4,21 Z')); ctx.fillStyle = 'rgba(92,38,14,0.15)'; ctx.fill(P('M 5,-5 L 13,-5 L 10,23 L 4,25 Z'));
  paint(ctx, 'M -14,-6 C -13,-18 -8,-21 -7,-23 L 7,-23 C 8,-21 13,-18 14,-6 Q 0,-3 -14,-6 Z', '#e2ddd4', 2.4, line); paint(ctx, 'M -6.5,-23 L -6.5,-29 Q -6.5,-32 -3.500,-32 L 3.500,-32 Q 6.500,-32 6.500,-29 L 6.500,-23 Z', '#cdc7be', 2.2, line);
  ctx.restore();
}

function drawItem(ctx, it, x, y, s = 1, t = 0, rot = 0) {
  if (!it) return;
  if (it.kind === 'shaker') { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); drawShaker(ctx); ctx.restore(); return; }
  if (it.kind === 'glass' || it.kind === 'tin' || it.kind === 'mixglass') return drawVessel(ctx, it, x, y, s, t, rot);
  if (it.kind === 'dirty') {
    it.list.slice(0, 5).forEach((g, i) => {
      drawVessel(ctx, { kind: 'glass', type: g, contents: {}, garnish: [] }, x - 8 + (i % 3) * 8, y - Math.floor(i / 3) * 7, s * 0.75);
    });
    ctx.fillStyle = 'rgba(140,110,80,0.7)';
    circle(ctx, x + 3 * s, y - 10 * s, 2.5 * s); ctx.fill(); circle(ctx, x - 6 * s, y - 6 * s, 1.8 * s); ctx.fill();
    return;
  }
  if (it.kind === 'supply') it.list.forEach((sp, i) => drawSupply(ctx, sp, x + (i - (it.list.length - 1) / 2) * 24 * s, y - i * 4, s));
}

function drawSupply(ctx, sp, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (sp === 'ice') {
    ctx.beginPath(); ctx.arc(0, -22, 12, Math.PI, 0); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
    for (let i = -8; i <= 6; i += 5) { rr(ctx, i, -28 + Math.abs(i) / 3, 6, 6, 1.5); ink(ctx, '#f4fbf7', 1.2, '#7d9a9c'); }
    ctx.beginPath(); ctx.moveTo(-12, -22); ctx.lineTo(12, -22); ctx.lineTo(9, 0); ctx.lineTo(-9, 0); ctx.closePath(); ink(ctx, '#c9c2b9', 2.2);
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(-8, -19, 3, 16);
  } else if (sp === 'garnish') {
    ['#7cc142', '#f7e14b', '#f39b2b', '#a5122a'].forEach((c, i) => { circle(ctx, -9 + i * 6, -15, 3.8); ink(ctx, c, 1.2); });
    rr(ctx, -13, -14, 26, 14, 3); ink(ctx, MINT, 2.2);
  } else if (sp === 'cooler') {
    rr(ctx, -11, -28, 22, 28, 3); ink(ctx, '#f7f7f7', 2.2);
    ctx.fillStyle = '#ffd54f'; ctx.fillRect(-8, -16, 16, 13); ctx.fillStyle = '#9ad35a'; ctx.fillRect(-8, -24, 16, 7);
    rr(ctx, -4, -33, 8, 6, 2); ink(ctx, '#33807f', 1.5);
  } else {
    const cols = sp === 'rail' ? ['#eaf4fb', '#c0712a', '#f1f0dc'] : ['#c8102e', '#7a2617', '#f26a1b'];
    cols.forEach((c, i) => { rr(ctx, -11 + i * 8, -30, 7, 18, 2); ink(ctx, c, 1.5); rr(ctx, -9 + i * 8, -36, 3, 7, 1); ink(ctx, shade(c, -0.2), 1.2); });
    rr(ctx, -15, -15, 30, 15, 2); ink(ctx, '#b87a45', 2.2);
    ctx.strokeStyle = 'rgba(74,40,22,0.45)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-15, -8); ctx.lineTo(15, -8); ctx.stroke();
  }
  ctx.restore();
}

// ——— Room ———————————————————————————————————————————————————————
function woodGrain(ctx, x, y, w, h, base, seed, vertical = false) {
  ctx.fillStyle = base; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = shade(base, -0.07); ctx.lineWidth = 1;
  const n = Math.floor((vertical ? w : h) / 7);
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    if (vertical) { const gx = x + 4 + i * 7 + hash(seed + i) * 3; ctx.moveTo(gx, y); ctx.bezierCurveTo(gx + 3, y + h * 0.3, gx - 3, y + h * 0.7, gx, y + h); }
    else { const gy = y + 4 + i * 7 + hash(seed + i) * 3; ctx.moveTo(x, gy); ctx.bezierCurveTo(x + w * 0.3, gy + 2, x + w * 0.7, gy - 2, x + w, gy); }
    ctx.stroke();
  }
}

function stationWarn(S, s) {  if (s.type === 'glassrack') return Object.values(S.glasses).some(n => n <= 0);  if (s.well == null) return false;  const st = S.wells[s.well];  if (s.type === 'ice') return st.ice <= 5;  if (s.type === 'garnish') return Object.values(st.garnish).some(n => n <= 2);  if (s.type === 'bottles' || s.type === 'mixers')    return Object.keys(st.ings).some(id => INGREDIENTS[id].station === s.type && st.ings[id] <= INGREDIENTS[id].bottle * 0.15);  return false;}

// ——— People ———————————————————————————————————————————————————————
function playerExpression(p) {
  if (p.arrest || p.stun > 0) return 'surprised';
  if (p.expr && p.expr.t > 0) return p.expr.name;
  if (p.mixing) return 'focused';
  if (p.sprinting) return 'goofy';
  return 'neutral';
}

function bubble(ctx, str, x, y, bg = CARD, fg = COCOA, size = 12) {
  const k = K(), fsz = size * k;
  ctx.font = `800 ${fsz}px ${FONT}`;
  const w = Math.min(280 * k, ctx.measureText(str).width + 18 * k), h = fsz + 12 * k;
  const bx = clamp(x - w / 2, 4, W - w - 4);
  ctx.beginPath();
  rr(ctx, bx, y - h, w, h, 9 * k);
  ctx.moveTo(x - 6 * k, y - k); ctx.lineTo(x, y + 7 * k); ctx.lineTo(x + 6 * k, y - k);
  ink(ctx, bg, 2.2);
  ctx.fillStyle = bg; ctx.fillRect(x - 5 * k, y - 4 * k, 10 * k, 4 * k);
  text(ctx, str, bx + w / 2, y - h / 2, { size, color: fg, outline: null, max: w - 12 * k });
}

// Words of `str` on as many lines as it takes to stay within `max`, in the current font.
function wrapText(ctx, str, max) {
  const out = []; let l = '';
  for (const word of str.split(' ')) { const n = l ? l + ' ' + word : word; if (l && ctx.measureText(n).width > max) { out.push(l); l = word; } else l = n; }
  return l ? out.concat(l) : out;
}
// bottom: the ticket's lower edge; in training it is as tall as the recipe needs.
function drawTicket(ctx, S, c, cx, time, bottom, maxW) {
  const train = S.cfg.mode === 'training';
  const waiting = c.state === 'waiting';
  // On a phone the ticket is bigger, but not by the full amount: neighbours would overlap.
  const k = K(), kw = 1 + (k - 1) * 0.55;
  const w = Math.min(138 * kw, maxW), x = clamp(cx - w / 2, 4, W - w - 4), mx = x + w / 2, spec = [];
  if (train && waiting) {
    const sp = specLines(c.order); ctx.font = `600 ${9.5 * k}px ${FONT}`;
    for (const [str, color] of [[`${sp.glass.split(' or ')[0]}, ${sp.method}, ${sp.ice}`, '#6b4a34'], [sp.ings.join(', '), COCOA], ['Garnish: ' + sp.garnish, '#6b4a34']]) for (const l of wrapText(ctx, str, w - 12)) spec.push([l, color]);
  }
  const h = (36 + (spec.length ? spec.length * 10.6 + 2 : 0)) * k, y = bottom - h;
  ctx.save();
  if (!waiting) ctx.globalAlpha = 0.45;
  rr(ctx, x + 1, y + 1, w - 2, h - 2, 8 * k); ink(ctx, CARD, 2, '#8a5a38');
  const r = RECIPES[c.order];
  const unrung = S.players.some(p => p.unrung.some(u => u.cust === c));
  text(ctx, waiting ? r.name : unrung ? 'NOT RUNG IN' : 'enjoying…', mx, y + 13 * k, { size: 12, color: unrung && !waiting ? BRICK : COCOA, outline: null, max: w - 10 });
  if (waiting) {
    const ratio = clamp(c.patience / c.maxPatience, 0, 1);
    rr(ctx, x + 6, y + 22 * k, w - 12, 7 * k, 3 * k); ink(ctx, '#f0dcb8', 1);
    rr(ctx, x + 6, y + 22 * k, (w - 12) * ratio, 7 * k, 3 * k); ctx.fillStyle = ratio > 0.5 ? '#6cb084' : ratio > 0.2 ? '#f0ae35' : BRICK; ctx.fill();
    spec.forEach(([l, color], i) => text(ctx, l, mx, y + (39 + i * 10.6) * k, { size: 9.5, color, outline: null, weight: 'normal', max: w - 8 }));
  }
  ctx.restore();
  let fx = x + 4;
  const flag = (str, bg) => { ctx.font = `800 ${10 * k}px ${FONT}`; const fw = ctx.measureText(str).width + 10 * k; rr(ctx, fx, y - 17 * k, fw, 15 * k, 5 * k); ink(ctx, bg, 1.5); text(ctx, str, fx + fw / 2, y - 9 * k, { size: 10, outline: null }); fx += fw + 3; };
  if (c.state === 'waiting') {
    if (c.looksYoung && !c.idChecked) flag('ID?', Math.floor(time * 3) % 2 ? '#e0992a' : '#c47a1c');
    if (c.idChecked && c.age < 21) flag(`UNDER 21 (${c.age})`, BRICK);
    else if (c.idChecked) flag('ID OK', '#4a9168');
    if (c.drunk) flag('INTOXICATED', '#9c3322');
  }
}

// The phone's order ticket: as wide as one guest's share of the bar, with the drink's name on up to two lines and the patience bar.
// bottom: the ticket's lower edge. lit: this guest's recipe is the one on the scoreboard (training).
function drawSmallTicket(ctx, S, c, cx, time, bottom, w, lit) {
  const k = K(), waiting = c.state === 'waiting', name = RECIPES[c.order].name;
  const unrung = S.players.some(p => p.unrung.some(u => u.cust === c));
  if (!waiting && !unrung) return;   // enjoying their drink: nothing to tell you
  const words = (waiting ? name : 'RING IT IN').split(' ');
  // Break the name where the two lines come out most even.
  let lines = [words.join(' ')];
  ctx.font = `800 ${11 * k}px ${FONT}`;
  if (words.length > 1 && ctx.measureText(lines[0]).width > w - 10) {
    let best = 1e9;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), m = Math.max(ctx.measureText(a).width, ctx.measureText(b).width);
      if (m < best) { best = m; lines = [a, b]; }
    }
  }
  const lh = 12.5 * k, bar = waiting ? 8 * k : 0, h = lines.length * lh + bar + 6 * k, x = clamp(cx - w / 2, 2, W - w - 2), y = bottom - h, mx = x + w / 2;
  rr(ctx, x, y, w, h, 7 * k); ink(ctx, waiting ? CARD : MUSTARD, lit ? 5 : 2.4, lit ? BRICK : '#8a5a38');
  lines.forEach((l, i) => text(ctx, l, mx, y + 3 * k + lh * (i + 0.5), { size: 11, color: COCOA, outline: null, max: w - 8 }));
  if (waiting) {
    const ratio = clamp(c.patience / c.maxPatience, 0, 1), by = y + h - 8.5 * k;
    rr(ctx, x + 6, by, w - 12, 5.5 * k, 3); ink(ctx, '#f0dcb8', 1);
    rr(ctx, x + 6, by, (w - 12) * ratio, 5.5 * k, 3); ctx.fillStyle = ratio > 0.5 ? '#6cb084' : ratio > 0.2 ? '#f0ae35' : BRICK; ctx.fill();
    const flag = c.idChecked && c.age < 21 ? ['UNDER 21', BRICK] : c.drunk ? ['DRUNK', '#9c3322'] : c.looksYoung && !c.idChecked ? ['ID?', Math.floor(time * 3) % 2 ? '#e0992a' : '#c47a1c'] : c.idChecked ? ['ID OK', '#4a9168'] : null;
    if (flag) {
      ctx.font = `800 ${10 * k}px ${FONT}`;
      const fw = Math.min(w, ctx.measureText(flag[0]).width + 10 * k);
      rr(ctx, mx - fw / 2, bottom + 2, fw, 14 * k, 5 * k); ink(ctx, flag[1], 1.5);
      text(ctx, flag[0], mx, bottom + 2 + 7 * k, { size: 10, outline: null, max: fw - 6 });
    }
  }
}
// Training on a phone shows one recipe at a time, on the scoreboard: the guest you last stood in front of, or whoever has waited
// longest. While you are holding something it stays on the same guest, so it does not change as you walk along the bar mid-drink.
function specGuest(S) {
  const p = S.players.find(q => !q.ai), waiting = c => !!c && c.state === 'waiting' && S.customers[c.seat] === c;
  const front = p && p.guest && S.customers[p.guest.seat];
  if (waiting(front) && !(p.held && waiting(S.specFor))) S.specFor = front;
  if (!waiting(S.specFor)) S.specFor = S.customers.filter(waiting).sort((a, b) => a.patience - b.patience)[0] || null;
  return S.specFor;
}

// ——— Panels ———————————————————————————————————————————————————————
// What a list adds to: garnish goes on the glass, everything else in whatever is being built on that well's rail.
const panelVessel = (S, p, s) => (s.well == null || s.type === 'glassrack' ? null : s.type === 'garnish' ? railGlass(S, p, s.well) : building(S, p, s.well));
const willStrain = (S, p, s) => s.type === 'glassrack' && S.wells.some((w, n) => { const v = railTool(S, p, n); return v && v.method; });
// What one item of the list says: its name, its colour, and a note (how much is left, or that it is already in the drink).
function panelItem(S, p, s, id) {
  if (s.type === 'glassrack') return { name: GLASSES[id].name, color: '#dfe9dd', note: `${S.glasses[id]} clean`, noteCol: S.glasses[id] ? TAN : BRICK };
  if (s.type === 'mix') return { name: id === 'tin' ? 'Shaker Tin' : 'Mixing Glass', color: '#c9c2b9', note: id === 'tin' ? 'to shake' : 'to stir', noteCol: TAN };
  if (s.type === 'garnish') return { name: GARNISHES[id].name, color: GARNISHES[id].color, note: `×${S.wells[s.well].garnish[id]}`, noteCol: S.wells[s.well].garnish[id] ? TAN : BRICK };
  if (s.type === 'stock') return { name: SUPPLIES[id].name, color: SUPPLIES[id].color, note: 'for ' + SUPPLIES[id].target, noteCol: TAN };
  const ing = INGREDIENTS[id], out = { name: ing.name, color: ing.color, note: '', noteCol: TAN };
  if (ing.bottle) { const lv = S.wells[s.well].ings[id]; out.note = ing.unit === 'oz' ? `${lv.toFixed(1)} oz left` : `${Math.floor(lv)} left`; if (lv <= ing.bottle * 0.15) out.noteCol = BRICK; }
  const v = panelVessel(S, p, s); if (v && v.contents[id]) { out.note = 'added'; out.noteCol = LEAF; }
  return out;
}

// The list on a touch screen: finger-sized tiles in one to three columns. px is how many canvas units make one real pixel.
function drawTiles(ctx, S, p) {
  const pn = p.panel, s = pn.station, n = pn.items.length, px = TouchUI.unit;
  const cols = n > 10 ? 3 : n > 3 ? 2 : 1, rows = Math.ceil(n / cols), gap = 6 * px, pad = 8 * px, head = 30 * px;
  const vessel = panelVessel(S, p, s), contents = vessel ? Object.entries(vessel.contents).filter(([, a]) => a > 0.01) : [], foot = contents.length ? 18 * px : 0;
  const top = hudHeight() + 4, roomW = W - TouchUI.gutter - 12;
  const ch = Math.min(46 * px, (H - top - 6 - head - foot - pad - gap * (rows - 1)) / rows);
  // Beside the player, on the side with more room. A well's list goes beside the whole well, so the next stop (ice, soda) is one tap.
  const x0 = p.span ? p.span.x0 - 6 * px : p.x - 34 * px, x1 = p.span ? p.span.x1 + 6 * px : p.x + 34 * px;
  const fits = space => (space - pad * 2 - gap * (cols - 1)) / cols, beside = Math.max(6 + roomW - x1, x0 - 6);
  const cw = Math.min((cols === 1 ? 210 : 168) * px, fits(roomW), Math.max(fits(beside), 122 * px));
  const w = cw * cols + gap * (cols - 1) + pad * 2, h = head + rows * ch + (rows - 1) * gap + foot + pad;
  const x = clamp(6 + roomW - x1 >= x0 ? x1 : x0 - w, 6, Math.max(6, 6 + roomW - w));
  // Under the order tickets when it fits there; a well's short list then leaves the back bar in view too.
  const y = clamp(p.span ? top + 46 * px : p.y - h * 0.6, top, Math.max(top, H - h - 6));
  const label = (str, tx, ty, size, o = {}) => { _noK++; text(ctx, str, tx, ty, Object.assign({ size: size * px, outline: null, align: 'left' }, o)); _noK--; };
  rr(ctx, x, y, w, h, 12 * px); ink(ctx, PAPER, 4, p.color);
  const straining = willStrain(S, p, s);
  const title = straining ? 'Strain into…' : s.type === 'stock' ? 'Grab supplies' : s.label;
  ctx.font = `800 ${14 * px}px ${FONT}`; const tw = ctx.measureText(title).width + 20 * px;
  rr(ctx, x + pad, y + 5 * px, tw, 20 * px, 10 * px); ctx.fillStyle = MINT; ctx.fill();
  label(title, x + pad + 10 * px, y + head / 2 + px, 14, { color: COCOA });
  const cxX = x + w - pad - 7 * px, cyX = y + head / 2; ctx.strokeStyle = COCOA; ctx.lineWidth = 2.8 * px; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cxX - 5 * px, cyX - 5 * px); ctx.lineTo(cxX + 5 * px, cyX + 5 * px); ctx.moveTo(cxX + 5 * px, cyX - 5 * px); ctx.lineTo(cxX - 5 * px, cyX + 5 * px); ctx.stroke();
  const cells = [];
  pn.items.forEach((id, i) => {
    const cx = x + pad + (i % cols) * (cw + gap), cy = y + head + Math.floor(i / cols) * (ch + gap), it = panelItem(S, p, s, id);
    cells.push({ x: cx, y: cy, w: cw, h: ch });
    rr(ctx, cx, cy, cw, ch, 8 * px); ink(ctx, it.noteCol === LEAF ? '#d5ebd3' : CARD, 1.6, it.noteCol === LEAF ? '#7fb38a' : '#e0c092');
    rr(ctx, cx + 7 * px, cy + ch / 2 - 9 * px, 18 * px, 18 * px, 5 * px); ink(ctx, it.color, 2);
    const tx = cx + 32 * px, max = cw - 38 * px;
    label(it.name, tx, cy + ch * (it.note ? 0.38 : 0.53), 14, { max, color: COCOA });
    if (it.note) label(it.note, tx, cy + ch * 0.74, 10.5, { color: it.noteCol, weight: 'normal', max });
  });
  if (foot) label('In: ' + contents.map(([id]) => INGREDIENTS[id].name).join(' · '), x + pad, y + h - foot / 2 - 2 * px, 11, { color: '#6b4a34', weight: 'normal', max: w - pad * 2 });
  window.UIHits.panel = { x, y, w, h, cells };
  if (p.pour) bubble(ctx, `+ ${INGREDIENTS[p.pour.id].name}`, x + w / 2, y - 6 > top + 40 ? y - 6 : y + head, '#6cb084', '#fff', 14);
}

function drawPanel(ctx, S, p) {
  const pn = p.panel; if (!pn) return;
  if (typeof TouchUI !== 'undefined' && TouchUI.on) { drawTiles(ctx, S, p); return; }
  const k = K();
  const s = pn.station;
  const rowH = 19 * k, w = 240 * k;
  const header = s.type === 'stock' ? 'Grab supplies' : s.label;
  const well = S.wells[s.well];
  const straining = willStrain(S, p, s);
  const hint = straining ? 'Press to strain into this glass' : s.type === 'glassrack' || s.type === 'mix' || s.type === 'stock' ? 'Press to put it on the rail' : s.type === 'garnish' ? 'Press to garnish' : 'Press to add';
  const vessel = panelVessel(S, p, s), contents = vessel ? Object.entries(vessel.contents).filter(([, a]) => a > 0.01) : [];
  const h = (30 + 22) * k + pn.items.length * rowH + (contents.length ? 16 * k : 0);
  // Sit beside the player so the bar stays visible.
  const x0 = p.span ? p.span.x0 - 6 : p.x - 40 * k, x1 = p.span ? p.span.x1 + 6 : p.x + 40 * k;   // a well's list goes beside the whole well
  const x = x1 + w < W - 6 ? x1 : x0 - w, cells = [];
  const top = Math.max(46 * k + 6, Math.min(p.top || 0, H - h - 6));      // clear of the guests, who can be clicked while a list is open
  const y = clamp(p.y - 60 * k - h / 2, top, Math.max(top, H - h - 6));
  rr(ctx, x, y, w, h, 12 * k); ink(ctx, PAPER, 3.5, p.color);
  ctx.font = `800 ${12 * k}px ${FONT}`; const tw = ctx.measureText(header).width + 18 * k;
  rr(ctx, x + 8 * k, y + 5 * k, tw, 18 * k, 9 * k); ctx.fillStyle = MINT; ctx.fill(); text(ctx, header, x + 17 * k, y + 15 * k, { size: 12, align: 'left', color: COCOA, outline: null });
  pn.items.forEach((id, i) => {
    const ry = y + 26 * k + i * rowH;
    cells.push({ x: x + 4 * k, y: ry, w: w - 8 * k, h: rowH });
    if (i === pn.sel) { rr(ctx, x + 4 * k, ry, w - 8 * k, rowH, 5 * k); ctx.fillStyle = '#fbd98f'; ctx.fill(); }
    let name, color, right = '', rightCol = TAN;
    if (s.type === 'glassrack') { name = GLASSES[id].name; color = '#dfe9dd'; right = `${S.glasses[id]} clean`; if (!S.glasses[id]) rightCol = BRICK; }
    else if (s.type === 'mix') { name = id === 'tin' ? 'Shaker Tin (shake)' : 'Mixing Glass (stir)'; color = '#c9c2b9'; }
    else if (s.type === 'garnish') { name = GARNISHES[id].name; color = GARNISHES[id].color; right = `×${well.garnish[id]}`; if (!well.garnish[id]) rightCol = BRICK; }
    else if (s.type === 'stock') { name = SUPPLIES[id].name; color = SUPPLIES[id].color; right = 'for ' + SUPPLIES[id].target; }
    else {
      const ing = INGREDIENTS[id]; name = ing.name; color = ing.color;
      if (ing.bottle) { const lv = well.ings[id]; right = ing.unit === 'oz' ? `${lv.toFixed(1)} oz left` : `${Math.floor(lv)} left`; if (lv <= ing.bottle * 0.15) rightCol = BRICK; }
      if (vessel && vessel.contents[id]) { right = 'added'; rightCol = LEAF; }
    }
    rr(ctx, x + 10 * k, ry + 4 * k, 12 * k, 12 * k, 3 * k); ink(ctx, color, 1.5);
    text(ctx, name, x + 28 * k, ry + rowH / 2, { size: 12, align: 'left', outline: null, color: COCOA, weight: i === pn.sel ? 'bold' : 'normal' });
    text(ctx, right, x + w - 10 * k, ry + rowH / 2, { size: 10, align: 'right', outline: null, color: rightCol, weight: 'normal' });
  });
  let fy = y + 26 * k + pn.items.length * rowH + 4 * k;
  if (contents.length) {
    const str = 'In: ' + contents.map(([id]) => INGREDIENTS[id].name).join(' · ');
    text(ctx, str, x + 10 * k, fy + 6 * k, { size: 10, align: 'left', outline: null, color: '#6b4a34', weight: 'normal', max: w - 20 * k });
    fy += 16 * k;
  }
  text(ctx, `${hint} · ←/→ or click away to close`, x + w / 2, fy + 8 * k, { size: 10, outline: null, color: TAN, weight: 'normal', max: w - 12 * k });
  window.UIHits.panel = { x, y, w, h, cells };
  if (p.pour) {
    bubble(ctx, `+ ${INGREDIENTS[p.pour.id].name}`, p.x, p.y - 136 * k, '#6cb084', '#fff', 14);
  }
}

// ——— HUD ———————————————————————————————————————————————————————————
// Countdown to the end of the shift, e.g. "4:32".
function clockStr(S) {
  const left = Math.max(0, Math.ceil(S.length - S.t));
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
}

function drawHUD(ctx, S, time) {
  // Laid out as if the canvas were Wl wide, then drawn k times bigger (text inside is not scaled a second time).
  const k = hudK(), Wl = W / k, touch = typeof TouchUI !== 'undefined' && TouchUI.on;
  ctx.save(); ctx.scale(k, k); _noK++;
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, Wl, 46);
  ctx.fillStyle = MUSTARD; ctx.fillRect(0, 40.5, Wl, 3.5); ctx.fillStyle = INK; ctx.fillRect(0, 44, Wl, 2);
  const spec = S.compact && S.cfg.mode === 'training' ? specGuest(S) : null;
  if (spec) {   // a phone in training: the recipe to make goes where the bar's name was
    const sp = specLines(spec.order), max = Wl / 2 - 95;
    text(ctx, `${RECIPES[spec.order].name}: ${sp.glass.split(' or ')[0]} · ${sp.ice} · ${sp.method}`, 12, 14, { size: 13, align: 'left', color: BRICK, outline: null, max });
    text(ctx, `${sp.ings.join(', ')} · garnish: ${sp.garnish}`, 12, 31, { size: 12.5, align: 'left', color: COCOA, outline: null, weight: 'normal', max });
  } else text(ctx, S.venue.name, 14, touch ? 22 : 15, { size: touch ? 17 : 18, align: 'left', color: COCOA, outline: null });
  if (!touch) {
    const sub = `${S.venue.culture} · ${S.diff.name} (${S.menu.length} drinks) · ${S.cfg.mode === 'training' ? 'Training' : DAYS[(S.cfg.dayIndex || 0) % 7]}${isVersus(S) ? ' · SALES BATTLE' : ''}`;
    text(ctx, sub, 14, 32, { size: 11, align: 'left', color: TAN, outline: null, weight: 'normal' });
  }
  const hurry = S.length - S.t <= 30 && Math.floor(time * 2) % 2;
  const bw = touch ? 130 : 180;
  text(ctx, clockStr(S), Wl / 2, 15, { size: 21, color: hurry ? BRICK : S.lastCall ? '#a8620f' : COCOA, outline: null });
  rr(ctx, Wl / 2 - bw / 2, 28, bw, 8, 4); ink(ctx, '#f0dcb8', 1.5, '#8a5a38');
  rr(ctx, Wl / 2 - bw / 2, 28, bw * clamp(S.t / S.length, 0, 1), 8, 4); ctx.fillStyle = S.lastCall ? '#f0ae35' : '#6cb084'; ctx.fill();

  if (isVersus(S)) {
    const ts = S.players.filter(p => p.role === 'bartender').slice().sort((a, b) => score(b.stats) - score(a.stats));
    let x = Wl - 12;
    for (let i = ts.length - 1; i >= 0; i--) {
      const p = ts[i];
      const str = `${i === 0 && score(p.stats) > 0 ? '1st ' : ''}${p.name}  $${score(p.stats).toFixed(0)}`;
      ctx.font = `800 13px ${FONT}`;
      const w = ctx.measureText(str).width + 18;
      x -= w;
      rr(ctx, x, 7, w, 28, 14); ink(ctx, p.color, 2);
      text(ctx, str, x + w / 2, 21.5, { size: 13, outline: 'rgba(66,32,15,0.55)' });
      x -= 6;
    }
  } else {
    const unrung = S.players.reduce((a, p) => a + p.unrung.length, 0);
    const best = bestScore(S.cfg);
    const items = [
      ['Score', `$${score(S).toFixed(0)}`, '#a8620f'],
      ['Best', best != null ? `$${best.toFixed(0)}` : '—', best != null && score(S) > best ? LEAF : TAN],
      ['Drinks', String(S.served), COCOA],
      ['Tips', `$${S.tips.toFixed(2)}`, LEAF],
      ['To ring in', String(unrung), unrung ? BRICK : COCOA],
    ].filter(it => !touch || it[0] !== 'Best');   // a phone has room for four
    let x = Wl - 14;
    const step = touch ? 78 : 84;
    for (let i = items.length - 1; i >= 0; i--) {
      const [key, v, c] = items[i];
      text(ctx, v, x, 15, { size: 16, align: 'right', color: c, outline: null });
      text(ctx, key, x, 31.5, { size: touch ? 12 : 11, align: 'right', color: TAN, outline: null, weight: 'normal' });
      x -= step;
    }
  }
  _noK--; ctx.restore();
}

function drawBanner(ctx, S) {
  const b = S.banners[0];
  if (b) {
    const k = K();
    const a = clamp(Math.min(b.t, b.max - b.t) * 3, 0, 1);
    ctx.globalAlpha = a;
    ctx.save(); ctx.translate(W / 2, 310); ctx.scale(k, k); ctx.translate(-W / 2, -310); _noK++;
    ctx.font = `900 42px ${FONT}`; let bw = ctx.measureText(b.text).width; ctx.font = `600 18px ${FONT}`; if (b.sub) bw = Math.max(bw, ctx.measureText(b.sub).width);
    const x0 = W / 2 - bw / 2 - 44, x1 = W / 2 + bw / 2 + 44, y0 = 256, y1 = b.sub ? 362 : 330, tail = '#93c4a2';
    for (const s of [-1, 1]) { const e = s < 0 ? x0 : x1; ctx.beginPath(); ctx.moveTo(e - s * 20, y0 + 16); ctx.lineTo(e + s * 44, y0 + 16); ctx.lineTo(e + s * 24, (y0 + y1) / 2 + 8); ctx.lineTo(e + s * 44, y1 + 12); ctx.lineTo(e - s * 20, y1 + 12); ctx.closePath(); ink(ctx, tail, 3); }
    rr(ctx, x0, y0, x1 - x0, y1 - y0, 12); ink(ctx, MINT, 3.5);
    text(ctx, b.text, W / 2, 296, { size: 42, weight: 900, color: b.color === '#ff6b6b' ? '#a8321f' : COCOA, outline: null });
    if (b.sub) text(ctx, b.sub, W / 2, 336, { size: 18, color: COCOA, outline: null, weight: 'normal' });
    _noK--; ctx.restore();
    ctx.globalAlpha = 1;
  }
}
