// Bar-Sim — 2D canvas layer: the HUD, tickets, panels and pop-ups drawn over the 3D view, and the menu backdrop glassware.
'use strict';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const INK = '#1d1420';

function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
// Fill the current path with a cartoon outline.
function ink(ctx, fill, lw = 2.5, line = INK) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = line; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
function ellipse(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }

function text(ctx, str, x, y, { size = 14, color = '#fff', align = 'center', weight = 'bold', outline = 'rgba(20,12,24,0.85)', base = 'middle', max } = {}) {
  ctx.font = `${weight} ${size}px ${FONT}`;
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
  mule:     { bowl: c => { rr(c, -11, -24, 22, 23, 4); }, top: -24, bot: -2, opaque: '#c9743c' },
  tin:      { bowl: c => { c.moveTo(-10, -34); c.lineTo(10, -34); c.lineTo(8, -1); c.lineTo(-8, -1); c.closePath(); }, top: -34, bot: -2, opaque: '#b9c4cc' },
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
    ctx.strokeStyle = '#e8f4ff'; ctx.lineWidth = 2; ctx.stroke();
    ellipse(ctx, 0, -1, 8, 2.4); ink(ctx, '#e8f4ff', 1.8);
  }
  const amt = total(v), cap = capOf(v);
  const frac = clamp(amt / cap, 0, 1);
  const mixKind = v.kind === 'tin' || v.kind === 'mixglass';
  const frost = mixKind && v.ice ? clamp(v.progress || 0, 0, 1) : 0;
  // body
  ctx.beginPath(); sh.bowl(ctx);
  ctx.fillStyle = sh.opaque || 'rgba(215,238,255,0.22)'; ctx.fill();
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
        rr(ctx, ix, iy, 6, 6, 1.5); ink(ctx, 'rgba(255,255,255,0.8)', 0.8, 'rgba(150,200,230,0.9)');
      }
    }
  } else {
    // metal / copper shading
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(3, -40, 12, 42);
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
  if (key === 'mule') { ctx.beginPath(); ctx.arc(12, -13, 6, -Math.PI / 2, Math.PI / 2); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = '#a5582b'; ctx.lineWidth = 2.5; ctx.stroke(); }
  if (key === 'mixglass') {
    ctx.strokeStyle = 'rgba(240,250,255,0.4)'; ctx.lineWidth = 1;
    for (let i = -7; i <= 7; i += 4.5) { ctx.beginPath(); ctx.moveTo(i, -25); ctx.lineTo(i * 0.9, -4); ctx.stroke(); }
  }
  // READY: glowing cyan outline + sparkles. OVER-DILUTED: blue and dripping.
  if (mixKind && v.method && !v.watery && !v.warm) {
    const pulse = (Math.sin(t * 9) + 1) / 2;
    ctx.save(); ctx.shadowColor = '#7df9ff'; ctx.shadowBlur = 8 + pulse * 8;
    ctx.beginPath(); sh.bowl(ctx); ctx.strokeStyle = '#7df9ff'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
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
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rad = i % 2 ? r * 0.35 : r; ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
  ctx.closePath(); ink(ctx, '#ffffff', 1, '#7fd8ff');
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
      ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(rx - 2, top - 10); ctx.lineTo(rx - 2, top + 5); ctx.stroke();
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
      circle(ctx, rx, top, 4.8); ink(ctx, col, 1.4);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 0.8;
      for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(rx, top); ctx.lineTo(rx + Math.cos(k) * 3.4, top + Math.sin(k) * 3.4); ctx.stroke(); }
  }
  ctx.restore();
}

function drawItem(ctx, it, x, y, s = 1, t = 0, rot = 0) {
  if (!it) return;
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
    for (let i = -8; i <= 6; i += 5) { rr(ctx, i, -28 + Math.abs(i) / 3, 6, 6, 1.5); ink(ctx, '#f2fbff', 1.2); }
    ctx.beginPath(); ctx.moveTo(-12, -22); ctx.lineTo(12, -22); ctx.lineTo(9, 0); ctx.lineTo(-9, 0); ctx.closePath(); ink(ctx, '#cfd8dd', 2.2);
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(-8, -19, 3, 16);
  } else if (sp === 'garnish') {
    ['#7cc142', '#f7e14b', '#f39b2b', '#a5122a'].forEach((c, i) => { circle(ctx, -9 + i * 6, -15, 3.8); ink(ctx, c, 1.2); });
    rr(ctx, -13, -14, 26, 14, 3); ink(ctx, '#eef0f2', 2.2);
  } else if (sp === 'cooler') {
    rr(ctx, -11, -28, 22, 28, 3); ink(ctx, '#f7f7f7', 2.2);
    ctx.fillStyle = '#ffd54f'; ctx.fillRect(-8, -16, 16, 13); ctx.fillStyle = '#9ad35a'; ctx.fillRect(-8, -24, 16, 7);
    rr(ctx, -4, -33, 8, 6, 2); ink(ctx, '#3a86ff', 1.5);
  } else {
    const cols = sp === 'rail' ? ['#eaf4fb', '#c0712a', '#f1f0dc'] : ['#c8102e', '#7a2617', '#f26a1b'];
    cols.forEach((c, i) => { rr(ctx, -11 + i * 8, -30, 7, 18, 2); ink(ctx, c, 1.5); rr(ctx, -9 + i * 8, -36, 3, 7, 1); ink(ctx, shade(c, -0.2), 1.2); });
    rr(ctx, -15, -15, 30, 15, 2); ink(ctx, '#9c6a3a', 2.2);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-15, -8); ctx.lineTo(15, -8); ctx.stroke();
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

function bubble(ctx, str, x, y, bg = '#fff', fg = '#222', size = 12) {
  ctx.font = `bold ${size}px ${FONT}`;
  const w = Math.min(280, ctx.measureText(str).width + 18), h = size + 12;
  const bx = clamp(x - w / 2, 4, W - w - 4);
  ctx.beginPath();
  rr(ctx, bx, y - h, w, h, 9);
  ctx.moveTo(x - 6, y - 1); ctx.lineTo(x, y + 7); ctx.lineTo(x + 6, y - 1);
  ink(ctx, bg, 2.2);
  ctx.fillStyle = bg; ctx.fillRect(x - 5, y - 4, 10, 4);
  text(ctx, str, bx + w / 2, y - h / 2, { size, color: fg, outline: null, max: w - 12 });
}

function drawTicket(ctx, S, c, cx, time, ty) {
  const train = S.cfg.mode === 'training';
  const waiting = c.state === 'waiting';
  const w = 138, h = train && waiting ? 72 : 36, x = cx - w / 2, y = ty;
  ctx.save();
  if (!waiting) ctx.globalAlpha = 0.45;
  rr(ctx, x, y, w, h, 5); ink(ctx, '#fffdf4', 2);
  ctx.fillStyle = '#e94f37'; ctx.fillRect(x + 2, y + 2, w - 4, 3);
  const r = RECIPES[c.order];
  const unrung = S.players.some(p => p.unrung.some(u => u.cust === c));
  text(ctx, waiting ? r.name : unrung ? 'NOT RUNG IN' : 'enjoying…', cx, y + 13, { size: 12, color: unrung && !waiting ? '#c0392b' : '#222', outline: null, max: w - 10 });
  if (waiting) {
    const ratio = clamp(c.patience / c.maxPatience, 0, 1);
    rr(ctx, x + 6, y + 22, w - 12, 7, 3); ink(ctx, '#ddd', 1);
    rr(ctx, x + 6, y + 22, (w - 12) * ratio, 7, 3); ctx.fillStyle = ratio > 0.5 ? '#2ec4b6' : ratio > 0.2 ? '#ffbe0b' : '#e63946'; ctx.fill();
    if (train) {
      const sp = specLines(c.order);
      text(ctx, `${sp.glass.split(' or ')[0]} · ${sp.ice} · ${sp.method}`, cx, y + 38, { size: 9, color: '#555', outline: null, weight: 'normal', max: w - 8 });
      text(ctx, sp.ings.join(', '), cx, y + 50, { size: 9, color: '#222', outline: null, weight: 'normal', max: w - 8 });
      text(ctx, 'Garnish: ' + sp.garnish, cx, y + 62, { size: 9, color: '#555', outline: null, weight: 'normal', max: w - 8 });
    }
  }
  ctx.restore();
  let fx = x + 4;
  const flag = (str, bg) => { ctx.font = `bold 10px ${FONT}`; const fw = ctx.measureText(str).width + 10; rr(ctx, fx, y - 17, fw, 15, 5); ink(ctx, bg, 1.5); text(ctx, str, fx + fw / 2, y - 9, { size: 10, outline: null }); fx += fw + 3; };
  if (c.state === 'waiting') {
    if (c.looksYoung && !c.idChecked) flag('ID?', Math.floor(time * 3) % 2 ? '#e09f3e' : '#c77d1a');
    if (c.idChecked && c.age < 21) flag(`UNDER 21 (${c.age})`, '#e63946');
    else if (c.idChecked) flag('ID ✓', '#2a9d8f');
    if (c.drunk) flag('INTOXICATED', '#9b2226');
  }
}

// ——— Panels ———————————————————————————————————————————————————————
function drawPanel(ctx, S, p) {
  const pn = p.panel; if (!pn) return;
  const s = pn.station;
  const rowH = 19, w = 240;
  const header = s.type === 'stock' ? 'Grab supplies' : s.label;
  const well = S.wells[s.well];
  const straining = s.type === 'glassrack' && p.held && p.held.kind !== 'glass';
  const hint = straining ? 'Press to strain into this glass' : s.type === 'glassrack' || s.type === 'mix' || s.type === 'stock' ? 'Press to take' :
               s.type === 'garnish' ? 'Press to garnish' : 'Press to add';
  const contents = isVessel(p.held) ? Object.entries(p.held.contents).filter(([, a]) => a > 0.01) : [];
  const h = 30 + pn.items.length * rowH + 22 + (contents.length ? 16 : 0);
  // Sit beside the player so the bar stays visible.
  const x = p.x + 40 + w < W - 6 ? p.x + 40 : p.x - 40 - w;
  const y = clamp(p.y - 60 - h / 2, 50, H - h - 6);
  rr(ctx, x, y, w, h, 10); ink(ctx, 'rgba(24,18,30,0.95)', 3, p.color);
  text(ctx, `${p.name} · ${header}`, x + 10, y + 14, { size: 12, align: 'left', color: p.color, outline: null });
  pn.items.forEach((id, i) => {
    const ry = y + 26 + i * rowH;
    if (i === pn.sel) { rr(ctx, x + 4, ry, w - 8, rowH, 5); ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fill(); }
    let name, color, right = '', rightCol = '#aaa';
    if (s.type === 'glassrack') { name = GLASSES[id].name; color = '#cfe8ff'; right = `${S.glasses[id]} clean`; if (!S.glasses[id]) rightCol = '#f66'; }
    else if (s.type === 'mix') { name = id === 'tin' ? 'Shaker Tin (shake)' : 'Mixing Glass (stir)'; color = '#b9c2c9'; }
    else if (s.type === 'garnish') { name = GARNISHES[id].name; color = GARNISHES[id].color; right = `×${S.garnish[id]}`; if (!S.garnish[id]) rightCol = '#f66'; }
    else if (s.type === 'stock') { name = SUPPLIES[id].name; color = SUPPLIES[id].color; right = '→ ' + SUPPLIES[id].target; }
    else {
      const ing = INGREDIENTS[id]; name = ing.name; color = ing.color;
      if (ing.bottle) { const lv = well.ings[id]; right = ing.unit === 'oz' ? `${lv.toFixed(1)} oz left` : `${Math.floor(lv)} left`; if (lv <= ing.bottle * 0.15) rightCol = '#f66'; }
      if (p.held && p.held.contents && p.held.contents[id]) { right = '✓ added'; rightCol = '#8f8'; }
    }
    rr(ctx, x + 10, ry + 4, 12, 12, 3); ink(ctx, color, 1.5);
    text(ctx, name, x + 28, ry + rowH / 2, { size: 12, align: 'left', outline: null, color: '#fff', weight: i === pn.sel ? 'bold' : 'normal' });
    text(ctx, right, x + w - 10, ry + rowH / 2, { size: 10, align: 'right', outline: null, color: rightCol, weight: 'normal' });
  });
  let fy = y + 26 + pn.items.length * rowH + 4;
  if (contents.length) {
    const str = 'In: ' + contents.map(([id]) => INGREDIENTS[id].name).join(' · ');
    text(ctx, str, x + 10, fy + 6, { size: 10, align: 'left', outline: null, color: '#cde', weight: 'normal', max: w - 20 });
    fy += 16;
  }
  text(ctx, `${hint} · ←/→ close`, x + w / 2, fy + 8, { size: 10, outline: null, color: '#999', weight: 'normal' });
  if (p.pour) {
    bubble(ctx, `+ ${INGREDIENTS[p.pour.id].name}`, p.x, p.y - 136, '#2ec4b6', '#fff', 14);
  }
}

// ——— HUD ———————————————————————————————————————————————————————————
// Countdown to the end of the shift, e.g. "4:32".
function clockStr(S) {
  const left = Math.max(0, Math.ceil(S.length - S.t));
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
}

function drawHUD(ctx, S, time) {
  ctx.fillStyle = 'rgba(14,10,18,0.92)'; ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = S.venue.pal.accent; ctx.fillRect(0, 44, W, 2);
  text(ctx, S.venue.name, 14, 15, { size: 16, align: 'left', color: S.venue.pal.accent });
  const sub = `${S.venue.culture} · ${S.diff.name} (${S.menu.length} drinks) · ${S.cfg.mode === 'training' ? 'Training' : DAYS[(S.cfg.dayIndex || 0) % 7]}${isVersus(S) ? ' · SALES BATTLE' : ''}`;
  text(ctx, sub, 14, 34, { size: 11, align: 'left', color: '#bbb', weight: 'normal' });
  const hurry = S.length - S.t <= 30 && Math.floor(time * 2) % 2;
  text(ctx, clockStr(S), W / 2, 15, { size: 20, color: hurry ? '#ff6b6b' : S.lastCall ? '#ffd166' : '#fff' });
  rr(ctx, W / 2 - 90, 29, 180, 8, 4); ink(ctx, '#333', 1.5);
  rr(ctx, W / 2 - 90, 29, 180 * clamp(S.t / S.length, 0, 1), 8, 4); ctx.fillStyle = S.lastCall ? '#ffd166' : '#2ec4b6'; ctx.fill();

  if (isVersus(S)) {
    const ts = S.players.filter(p => p.role === 'bartender').slice().sort((a, b) => score(b.stats) - score(a.stats));
    let x = W - 12;
    for (let i = ts.length - 1; i >= 0; i--) {
      const p = ts[i];
      const str = `${i === 0 && score(p.stats) > 0 ? '👑 ' : ''}${p.name}  $${score(p.stats).toFixed(0)}`;
      ctx.font = `bold 13px ${FONT}`;
      const w = ctx.measureText(str).width + 18;
      x -= w;
      rr(ctx, x, 9, w, 28, 8); ink(ctx, p.color, 2);
      text(ctx, str, x + w / 2, 23, { size: 13, outline: 'rgba(0,0,0,0.5)' });
      x -= 6;
    }
  } else {
    const unrung = S.players.reduce((a, p) => a + p.unrung.length, 0);
    const best = bestScore(S.cfg);
    const items = [
      ['Score', `$${score(S).toFixed(0)}`, '#ffd166'],
      ['Best', best != null ? `$${best.toFixed(0)}` : '—', best != null && score(S) > best ? '#8f8' : '#bbb'],
      ['Drinks', String(S.served), '#fff'],
      ['Tips', `$${S.tips.toFixed(2)}`, '#8f8'],
      ['To ring in', String(unrung), unrung ? '#ffd166' : '#fff'],
    ];
    let x = W - 14;
    for (let i = items.length - 1; i >= 0; i--) {
      const [k, v, c] = items[i];
      text(ctx, v, x, 16, { size: 15, align: 'right', color: c });
      text(ctx, k, x, 34, { size: 10, align: 'right', color: '#999', weight: 'normal' });
      x -= 84;
    }
  }
}

function drawBanner(ctx, S) {
  const b = S.banners[0];
  if (b) {
    const a = clamp(Math.min(b.t, b.max - b.t) * 3, 0, 1);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 250, W, 120);
    text(ctx, b.text, W / 2, 292, { size: 42, color: b.color });
    if (b.sub) text(ctx, b.sub, W / 2, 338, { size: 18, color: '#fff', weight: 'normal' });
    ctx.globalAlpha = 1;
  }
}
