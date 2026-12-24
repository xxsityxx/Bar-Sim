// Bar-Sim — one bar shift: layout, players, stations, drinks, guests, barback, scoring.
'use strict';

// The canvas is H tall and W wide. W is 1280 (16:9), except on a phone, where main.js widens it to fill the whole screen.
let W = 1280;
const H = 720;
// Layout (y, top of screen to bottom): guests · bar top 60–130 · wells 130–212 · work lane 212–352 ·
// back bar 352–446. Positions of people are their feet.
const BAR_Y0 = 60, WELL_Y0 = 130, LANE_Y0 = 212, LANE_Y1 = 352, BACK_Y1 = 446, GUEST_Y = BAR_Y0 - 27;
const FLOOR = { x0: 60, x1: 1220, y0: LANE_Y0, y1: LANE_Y1 };   // x0 and x1 are set by setLayout()
// Each bartender's well is one stainless cocktail station, seen from the bartender's side. Along the top is the rail, the steel drip mat
// where drinks are built. Under it: the garnish tray with the prep top (tools) in front of it, the ice bin, and the soda gun on the
// right. Along the front are the bottles, mixers on the left half and liquor on the right.
// box: where a part is within the well (left, top, right, bottom; 0 to 1). In this order, left to right, they share the floor in front
// of the well: that is how the Use button knows which one is meant.
const WELL_LAYOUT = [
  { type: 'garnish', label: 'Garnish', box: [0, 0.17, 0.42, 0.4] },
  { type: 'mix',     label: 'Tools',   box: [0, 0.4, 0.42, 0.64] },
  { type: 'mixers',  label: 'Mixers',  box: [0, 0.64, 0.4, 1] },
  { type: 'rail',    label: 'Rail',    box: [0, 0, 1, 0.17] },
  { type: 'bottles', label: 'Liquor',  box: [0.4, 0.64, 0.8, 1] },
  { type: 'ice',     label: 'Ice',     box: [0.42, 0.17, 0.8, 0.64] },
  { type: 'gun',     label: 'Soda',    box: [0.8, 0.17, 1, 1] },
];
const WELLS = 2;
const SEATS = 8;
const ICE_MAX = 30;
const TOOL_CAP = 16;
const PLAYER_R = 18;
const REACH = 30;
const MIX_OVER = 1.75;   // shaking/stirring past this progress over-dilutes the drink
const BASE_SPEED = 280;
const PLAYER_COLORS = ['#c0432d', '#3f74a0', '#34795a', '#80598f'];
const SOLID = [];
// One bar, two wells, with the sink and the glass washer between them. A phone's is a little shorter, so the camera can come closer.
// wellW: a well's width; midW: the sink's and the washer's. Both seat the same number of guests. Always centred on x = 640.
let wellW = 0, midW = 0;
function setLayout(compact) {
  const half = compact ? 320 : 360;
  wellW = compact ? 204 : 156; midW = compact ? 56 : 54;      // bigger on a phone, or its parts would be too small for a finger
  FLOOR.x0 = 640 - half; FLOOR.x1 = 640 + half;
  SOLID.length = 0;
  SOLID.push(
    { x: -2000, y: 0, w: 6000, h: LANE_Y0 },                                       // front bar + guest side
    { x: -2000, y: LANE_Y1, w: 6000, h: H - LANE_Y1 },                             // well counter
    { x: FLOOR.x0 - 60, y: LANE_Y0, w: 60, h: LANE_Y1 - LANE_Y0 },                 // stockroom wall
    { x: FLOOR.x1, y: LANE_Y0, w: 60, h: LANE_Y1 - LANE_Y0 },                      // right side counter
  );
}
setLayout(false);

const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt$ = n => '$' + n.toFixed(2);

function newGlass(type) { return { kind: 'glass', type, contents: {}, ice: false, garnish: [], method: 'built', warm: false }; }
function newTool(kind) { return { kind, contents: {}, ice: false, progress: 0, method: null, warm: false }; }
function capOf(v) { return v.kind === 'glass' ? GLASSES[v.type].cap : TOOL_CAP; }
function total(v) { let t = 0; for (const k in v.contents) t += v.contents[k]; return t; }
function isVessel(it) { return it && (it.kind === 'glass' || it.kind === 'tin' || it.kind === 'mixglass'); }
function itemLabel(it) {
  if (!it) return '';
  if (it.kind === 'glass') return GLASSES[it.type].name;
  if (it.kind === 'tin') return 'Shaker Tin';
  if (it.kind === 'mixglass') return 'Mixing Glass';
  if (it.kind === 'dirty') return `${it.list.length} dirty glass${it.list.length > 1 ? 'es' : ''}`;
  if (it.kind === 'supply') return it.list.map(s => SUPPLIES[s].name).join(' + ');
  return '';
}

// ——— Drink grading ———————————————————————————————————————————
function gradeDrink(glass, recipeId) {
  const r = RECIPES[recipeId];
  const issues = [];
  let score = 100, major = false;
  const add = (pts, text, say, isMajor) => { score -= pts; issues.push({ text, say }); if (isMajor) major = true; };

  if (!r.glasses.includes(glass.type))
    add(15, `Wrong glass — ${GLASSES[glass.type].name} instead of ${GLASSES[r.glasses[0]].name}`, `A ${GLASSES[glass.type].name.toLowerCase()}? Really?`);
  if (r.ice === true && !glass.ice) add(10, 'Served without ice — should be over ice', "Uh, where's the ice?");
  if (r.ice === false && glass.ice) add(10, 'Served over ice — should be served up / neat', 'Why is there ice in this?');

  // Only the combination of ingredients matters — the game pours a standard measure for you.
  const used = new Set();
  for (const ing of r.ings) {
    const ids = [ing.id, ...(ing.alt || [])];
    ids.forEach(id => { if (glass.contents[id]) used.add(id); });
    const nm = INGREDIENTS[ing.id].name;
    if (!ids.some(id => glass.contents[id] > 0.01)) add(35, `Missing ${nm}`, `This is missing the ${nm.toLowerCase()}…`, true);
  }
  for (const id in glass.contents) {
    if (!used.has(id) && glass.contents[id] > 0.05) {
      const nm = INGREDIENTS[id].name;
      add(30, `${nm} doesn't belong in a ${r.name}`, `Why does this taste like ${nm.toLowerCase()}?`, true);
    }
  }
  const method = glass.method || 'built';
  if (!r.methods.includes(method)) {
    const want = r.methods[0];
    const say = want === 'stirred' && method === 'shaken' ? "You shook it? It's all cloudy." :
                want === 'stirred' ? 'This should have been stirred over ice.' :
                want === 'shaken' ? "This wasn't shaken — it's flat." : 'This was supposed to be built in the glass.';
    add(15, `Method: ${method} — spec says ${r.methods.join(' or ')}`, say);
  }
  if (glass.warm) add(10, 'Mixed without ice — the drink is warm and undiluted', "It's warm!");
  if (glass.watery) add(10, `Over-diluted — ${method === 'stirred' ? 'stirred' : 'shaken'} too long (watch for the frost)`, 'This is so watery…');

  const g = glass.garnish;
  for (const group of r.garnish) {
    if (!group.some(x => g.includes(x)))
      add(8, `Missing garnish: ${group.map(x => GARNISHES[x].name).join(' or ')}`, `No ${GARNISHES[group[0]].name.toLowerCase()}?`);
  }
  const allowed = new Set([...r.garnish.flat(), ...(r.optional || [])]);
  for (const x of g) if (!allowed.has(x)) add(5, `Wrong garnish: ${GARNISHES[x].name}`, `A ${GARNISHES[x].name.toLowerCase()}…? Odd.`);

  return { score: Math.max(0, score), issues, major };
}

function specLines(recipeId) {
  const r = RECIPES[recipeId];
  // ings: what goes in (all the game checks). specs: the real-world measures, shown as reference.
  const ings = r.ings.map(i => `${INGREDIENTS[i.id].name}${i.alt ? ' (or ' + i.alt.map(a => INGREDIENTS[a].name).join('/') + ')' : ''}`);
  const specs = r.ings.map(i => {
    const u = INGREDIENTS[i.id].unit;
    return i.top ? `top ${i.amt} oz` : u === 'oz' ? `${i.amt} oz` : `${i.amt} ${u === 'leaf' ? 'leaves' : 'dashes'}`;
  });
  const ice = r.ice === true ? 'over ice' : r.ice === false ? 'up / no ice' : 'up or on the rocks';
  const gar = r.garnish.length ? r.garnish.map(gr => gr.map(x => GARNISHES[x].name).join(' or ')).join(', ') : 'none';
  return { glass: r.glasses.map(g => GLASSES[g].name).join(' or '), ice, method: r.methods.join(' or '), ings, specs, garnish: gar };
}

// ——— Shift setup ————————————————————————————————————————————————
function createShift(cfg) {
  // cfg: { venueId, mode: 'career'|'training', team: 'coop'|'versus', roles: ['bartender'|'barback'...],
  //        aiBarback: bool, upgrades: {}, dayIndex, difficulty: 1–5 }
  const compact = !!cfg.compact;
  setLayout(compact);
  const venue = VENUES.find(v => v.id === cfg.venueId);
  const diff = DIFFICULTIES.find(d => d.id === cfg.difficulty) || DIFFICULTIES[2];
  const menu = shiftMenu(venue, diff.id);
  const vs = recipeStock(menu);
  const up = cfg.upgrades || {};
  const S = {
    cfg, venue, vs, up, diff, menu, compact,
    t: 0, length: ECONOMY.shiftSeconds,
    busy: DAY_BUSY[cfg.dayIndex == null ? 4 : cfg.dayIndex % 7],
    stations: [], players: [], customers: new Array(SEATS).fill(null),
    glasses: {}, wells: [], wellSpans: [], // glassware is shared; ice, liquor, juices and garnish belong to a well
    washer: [], spills: [], floaters: [], banners: [], log: [],
    spawnT: 2, complaints: 0, penalties: 0,
    sales: 0, tips: 0, cost: 0, served: 0, perfect: 0, scoreSum: 0, graded: 0, walkouts: 0, knockdowns: 0, broken: 0,
    lostSales: 0, unrungLost: 0, copEvents: [],
    over: false, lastCall: false,
  };
  for (let w = 0; w < WELLS; w++) {
    const well = { ice: 18, ings: {}, garnish: {}, rail: [] };     // rail: what is being built there, [{ who, v }]
    for (const id of vs.ings) {
      const ing = INGREDIENTS[id];
      if (ing.bottle) well.ings[id] = Math.round(ing.bottle * (0.35 + Math.random() * 0.65) * 4) / 4;
    }
    for (const g of vs.garnishes) well.garnish[g] = 5 + Math.floor(Math.random() * 8);
    S.wells.push(well);
  }
  for (const g of vs.glasses) S.glasses[g] = GLASSES[g].count;

  // Front of the bar, just under the bar top, facing the guests: a well, the sink, the washer, a well.
  const wellH = LANE_Y0 - WELL_Y0, gap = (FLOOR.x1 - FLOOR.x0 - wellW * 2 - midW * 2) / 4;
  const ext = Math.min(38, gap / 2), step = (wellW + ext * 2) / WELL_LAYOUT.length;      // their floor runs a little past the well
  for (let n = 0; n < WELLS; n++) {
    const x0 = n ? FLOOR.x1 - gap - wellW : FLOOR.x0 + gap;
    WELL_LAYOUT.forEach(({ type, label, box }, i) => {
      S.stations.push({ id: `${type}${n}`, type, label, well: n, x: x0 + box[0] * wellW, y: WELL_Y0 + box[1] * wellH, w: (box[2] - box[0]) * wellW, h: (box[3] - box[1]) * wellH,
        zone: { x: x0 - ext + step * i, y: WELL_Y0, w: step, h: wellH } });
    });
    S.wellSpans.push({ x: x0, y: WELL_Y0, w: wellW, h: wellH, x0, x1: x0 + wellW });
  }

  [['sink', 'Sink'], ['washer', 'Washer']].forEach(([id, label], i) => {
    const st = { id, type: id, label, x: FLOOR.x0 + gap * 2 + wellW + i * midW, y: WELL_Y0, w: midW, h: wellH };
    st.zone = { x: st.x, y: st.y, w: st.w, h: st.h };
    S.stations.push(st);
  });

  // On the wall behind each bartender: clean glasses and their POS.
  const back = (id, type, label, x, w, extra) => S.stations.push(Object.assign({ id, type, label, x, y: LANE_Y1, w, h: BACK_Y1 - LANE_Y1 }, extra));
  const POS_W = 84, RACK_W = compact ? 158 : 176;
  S.wellSpans.forEach((sp, n) => {
    const x = (sp.x0 + sp.x1) / 2 - (POS_W + RACK_W) / 2;
    back(`glass${n}`, 'glassrack', 'Glasses', x, RACK_W, { well: n });
    back(`pos${n}`, 'pos', 'POS', x + RACK_W, POS_W, { well: n, owners: [] });
  });

  S.stations.push({ id: 'stock', type: 'stock', label: 'Stockroom', x: FLOOR.x0 - 60, y: LANE_Y0 + 4, w: 60, h: 84 });
  S.stations.push({ id: 'c_left', type: 'counter', label: 'Counter', x: FLOOR.x0 - 60, y: LANE_Y0 + 92, w: 60, h: 46, slot: null });
  S.stations.push({ id: 'c_r0', type: 'counter', label: 'Counter', x: FLOOR.x1, y: LANE_Y0 + 4, w: 60, h: 64, slot: null });
  S.stations.push({ id: 'c_r1', type: 'counter', label: 'Counter', x: FLOOR.x1, y: LANE_Y0 + 72, w: 60, h: 64, slot: null });
  // Guests also use the ends of the bar top, so eight of them still have elbow room.
  const over = 50, seatW = (FLOOR.x1 - FLOOR.x0 + over * 2) / SEATS, matW = Math.min(100, seatW - 8);
  for (let i = 0; i < SEATS; i++) {
    const cx = FLOOR.x0 - over + seatW * (i + 0.5);
    S.stations.push({ id: 'mat' + i, type: 'mat', label: 'Seat ' + (i + 1), seat: i, x: cx - matW / 2, y: BAR_Y0 + 2, w: matW, h: 44, slot: null });
  }
  S.byType = t => S.stations.find(st => st.type === t);

  // Bartenders take a well each and ring in at the POS behind it. With three or four of them, they share. A free well is open to all.
  const roles = cfg.roles && cfg.roles.length ? cfg.roles : ['bartender'], crew = roles.filter(q => q === 'bartender').length;
  let taken = 0;
  roles.forEach((role, i) => {
    const p = makePlayer(i, role, FLOOR.x0 + 40, (LANE_Y0 + LANE_Y1) / 2);
    if (role === 'bartender') {
      const n = taken % WELLS, span = S.wellSpans[n], shared = crew > n + WELLS;
      p.well = n; p.y = LANE_Y0 + PLAYER_R + 6; p.x = (span.x0 + span.x1) / 2 + (shared ? (taken < WELLS ? -38 : 38) : 0);
      S.stations.find(st => st.type === 'pos' && st.well === n).owners.push(i);
      taken++;
    }
    S.players.push(p);
  });
  if (cfg.aiBarback && !roles.includes('barback')) {
    const ai = makePlayer(roles.length, 'barback', 640, LANE_Y1 - 26);
    ai.ai = { task: null, wait: 0 }; ai.name = 'Barback'; ai.color = '#9aa0a6';
    S.players.push(ai);
  }
  return S;
}

function makePlayer(idx, role, x, y) {
  return {
    idx, role, name: role === 'barback' ? `P${idx + 1} Barback` : `P${idx + 1}`, color: PLAYER_COLORS[idx % 4],
    x, y, fx: 0, fy: 1, vx: 0, vy: 0, held: null, panel: null, target: null,
    pour: null, mixing: false, stun: 0, stamina: 1, sprinting: false, msg: null, walk: 0,
    unrung: [], ring: 0,
    stats: { sales: 0, tips: 0, penalties: 0, served: 0, perfect: 0, complaints: 0, scoreSum: 0, graded: 0, knockdowns: 0, crashes: 0, restocks: 0, bussed: 0 },
  };
}

// ——— Helpers ———————————————————————————————————————————————————
function say(p, text, t = 1.8) { p.msg = { text, t }; }
function emote(p, name, t = 1.5) { p.expr = { name, t }; }
function floater(S, x, y, text, color = '#fff') { S.floaters.push({ x, y, text, color, t: 1.6 }); }
function banner(S, text, sub, color = '#e94f37', t = 3) { S.banners.push({ text, sub, color, t, max: t }); }
const bartenders = S => S.players.filter(p => p.role === 'bartender');
const isVersus = S => S.cfg.team === 'versus' && S.players.filter(p => p.role === 'bartender').length > 1;

function addIng(S, p, v, id, amt) {
  const space = capOf(v) - total(v);
  const ing = INGREDIENTS[id];
  const real = Math.max(0, Math.min(amt, space));
  v.contents[id] = (v.contents[id] || 0) + real;
  S.cost += amt * ing.cost;            // spilled overpour still costs money
  p.stats.cost = (p.stats.cost || 0) + amt * ing.cost;
  if (amt - real > 0.001) { say(p, 'Overflowing!', 1); S.spills.push({ x: p.x, y: p.y + 10, t: 4, c: ing.color }); }
  return real;
}

function emptyVessel(v) {
  v.contents = {}; v.ice = false; v.progress = 0; v.method = v.kind === 'glass' ? 'built' : null;
  v.warm = false; v.watery = false; if (v.garnish) v.garnish = [];
}

function strain(S, p, from, glass) {
  if (total(from) <= 0) return say(p, 'Nothing to strain');
  let spilled = 0;
  for (const id in from.contents) {
    const space = capOf(glass) - total(glass);
    const amt = from.contents[id];
    const real = Math.min(space, amt);
    glass.contents[id] = (glass.contents[id] || 0) + real;
    spilled += amt - real;
  }
  if (spilled > 0.05) say(p, 'Glass overflowed!');
  glass.method = from.method || 'built';
  glass.warm = glass.warm || from.warm;
  glass.watery = glass.watery || from.watery;
  emptyVessel(from);
  Sfx.pour();
  floater(S, p.x, p.y - 104, 'Strained', '#d8f3e2');
}

function dropHeld(S, p, breakIt) {
  const it = p.held;
  if (!it) return;
  p.held = null;
  if (isVessel(it) && total(it) > 0) S.spills.push({ x: p.x + p.fx * 20, y: p.y + p.fy * 20, t: 6, c: mixColor(it) });
  if (breakIt && (it.kind === 'glass' || it.kind === 'dirty')) {
    const n = it.kind === 'dirty' ? it.list.length : 1;
    S.broken += n;
    Sfx.glassBreak();
    floater(S, p.x, p.y - 104, n > 1 ? `${n} glasses smashed!` : 'Glass smashed!', '#ffe08a');
  } else if (breakIt && (it.kind === 'tin' || it.kind === 'mixglass')) {
    // tools clatter back to the station eventually — nothing lost but the drink
  }
}

function mixColor(v) {
  let r = 0, g = 0, b = 0, tot = 0;
  for (const id in v.contents) {
    const a = v.contents[id]; if (a <= 0) continue;
    const c = INGREDIENTS[id].color;
    const w = INGREDIENTS[id].unit === 'oz' ? a : a * 0.05;
    r += parseInt(c.slice(1, 3), 16) * w; g += parseInt(c.slice(3, 5), 16) * w; b += parseInt(c.slice(5, 7), 16) * w; tot += w;
  }
  if (!tot) return 'rgba(255,255,255,0)';
  return `rgb(${Math.round(r / tot)},${Math.round(g / tot)},${Math.round(b / tot)})`;
}

// ——— Scoring: score = sales + tips − penalties ——————————————————————
const score = o => o.sales + o.tips - o.penalties;

function complaint(S, who, reason) {
  Sfx.bad();
  S.complaints++;
  if (who) who.stats.complaints++;
  S.log.push({ type: 'complaint', reason, who: who ? who.name : 'Crew' });
}

// Responsible-service slip-ups cost points straight off the score.
function penalty(S, who, amount, reason) {
  S.penalties += amount; who.stats.penalties += amount;
  S.log.push({ type: 'penalty', reason: `${reason} (−$${amount})`, who: who.name });
  banner(S, `BUSTED! −$${amount}`, `${who.name}: ${reason}`, '#4d7cff', 2.5);
  callCops(S, who);
}

// ——— The cops: rush in, 3-second slapstick brawl (stun), jog back out ——————
const COP_BRAWL = 3;
function callCops(S, p) {
  if (S.copEvents.some(e => e.p === p)) return;
  Sfx.siren();
  dropHeld(S, p, true);
  p.panel = null; p.pour = null; p.mixing = false; p.sprinting = false; p.vx = p.vy = 0;
  p.arrest = true;
  const ys = [LANE_Y0 + 40, LANE_Y1 - 30, (LANE_Y0 + LANE_Y1) / 2];
  const cops = [0, 1, 2].map(i => {
    const fromX = i === 1 ? FLOOR.x1 + 110 : FLOOR.x0 - 110 - i * 30;
    return { x: fromX, y: ys[i], fromX, fromY: ys[i], look: Object.assign(randomLook(), { head: 'police', eyes: 'none', ears: 'none' }), walk: 0, angle: i * 2.1 };
  });
  S.copEvents.push({ p, phase: 'enter', t: 0, x: p.x, y: p.y, cops, hit: 0 });
}

function updateCops(S, dt) {
  for (const e of S.copEvents) {
    e.t += dt;
    if (e.phase === 'enter') {
      let arrived = 0;
      e.cops.forEach((c, i) => {
        const tx = e.x + Math.cos(c.angle) * 34, ty = e.y + Math.sin(c.angle) * 14;
        const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
        if (d < 8) { arrived++; return; }
        const step = Math.min(d, 720 * dt);
        c.x += dx / d * step; c.y += dy / d * step; c.walk += dt * 18; c.fx = dx / d; c.fy = dy / d;
      });
      if (arrived === e.cops.length || e.t > 1.4) { e.phase = 'brawl'; e.t = 0; }
    } else if (e.phase === 'brawl') {
      e.p.stun = 0; // the cloud replaces the normal knocked-down pose
      if ((e.hit -= dt) <= 0) {
        e.hit = 0.18 + Math.random() * 0.12; Sfx.punch();
        floater(S, e.x + (Math.random() - 0.5) * 70, e.y - 60 - Math.random() * 40, pick(['POW!', 'BONK!', 'BAM!', 'WHACK!', 'OOF!', 'THWACK!']), pick(['#f9c45c', '#ffb09a', '#c8f0e2', '#fff']));
      }
      if (e.t >= COP_BRAWL) {
        e.phase = 'leave'; e.t = 0;
        e.p.arrest = false; e.p.stun = 0.6; // a moment of seeing stars before getting back to work
        e.cops.forEach(c => { c.x = e.x + Math.cos(c.angle) * 34; c.y = e.y + Math.sin(c.angle) * 14; });
      }
    } else {
      e.cops.forEach(c => {
        const dx = c.fromX - c.x, dy = c.fromY - c.y, d = Math.hypot(dx, dy);
        if (d < 4) return;
        const step = Math.min(d, 560 * dt);
        c.x += dx / d * step; c.y += dy / d * step; c.walk += dt * 15; c.fx = dx / d; c.fy = dy / d;
      });
      if (e.t > 1.8) e.done = true;
    }
  }
  S.copEvents = S.copEvents.filter(e => !e.done);
}

function endShift(S) {
  if (S.over) return;
  S.over = true;
  S.endDelay = 2.5;
}

// ——— Customers ———————————————————————————————————————————————
function spawnCustomer(S) {
  const free = [];
  for (let i = 0; i < SEATS; i++) if (!S.customers[i]) free.push(i);
  if (!free.length) return;
  const seat = pick(free);
  const looksYoung = Math.random() < 0.16;
  const age = looksYoung ? (Math.random() < 0.35 ? 19 + Math.floor(Math.random() * 2) : 21 + Math.floor(Math.random() * 8)) : 25 + Math.floor(Math.random() * 40);
  const train = S.cfg.mode === 'training' ? 1.5 : 1;
  const maxP = S.venue.patience * (S.up.charm ? 1.15 : 1) * train;
  S.customers[seat] = {
    seat, state: 'arriving', t: 0, enterT: 1.2,
    order: pick(S.menu), patience: maxP, maxPatience: maxP,
    drinks: 0, tolerance: 2 + Math.floor(Math.random() * 3), drunk: false,
    looksYoung, age, idChecked: false,
    look: randomLook(),
    pants: pick(['#3d405b', '#2b2d42', '#5a4636', '#1f3b57', '#6b6b6b', '#2f4f2f']), glass: null,
    mood: 'neutral', bubble: null, sway: Math.random() * 6,
  };
}

function customerSay(c, text, t = 2.5) { c.bubble = { text, t }; }

function customerLeave(S, c, mood) {
  c.state = 'leaving'; c.t = 0; c.mood = mood || c.mood;
  // Any drink still not rung in when the guest walks is product given away.
  for (const p of S.players) {
    const lost = p.unrung.filter(u => u.cust === c);
    if (!lost.length) continue;
    p.unrung = p.unrung.filter(u => u.cust !== c);
    lost.forEach(u => loseUnrung(S, p, u));
  }
}

function loseUnrung(S, p, u) {
  S.lostSales += u.price; S.unrungLost++;
  floater(S, u.x, u.y, `${u.name} never rung in! −${fmt$(u.price)}`, '#ffb09a');
  complaint(S, p, `Didn't ring in a ${u.name} — the guest left and it became a free drink`);
}

function ringIn(S, p) {
  if (!p.unrung.length) return say(p, 'Nothing to ring in', 1.2);
  let sales = 0, tips = 0;
  for (const u of p.unrung) { sales += u.price; tips += u.tip; }
  S.sales += sales; S.tips += tips;
  p.stats.sales += sales; p.stats.tips += tips;
  const n = p.unrung.length;
  p.unrung = [];
  p.ring = 0.6;
  emote(p, 'wink', 1);
  Sfx.cash();
  const pos = p.target;
  floater(S, pos.x - 40, pos.y + 10, `Rang in ${n} · +${fmt$(sales)}  tips ${fmt$(tips)}`, '#c9efb0');
}

function updateCustomers(S, dt) {
  for (let i = 0; i < SEATS; i++) {
    const c = S.customers[i];
    if (!c) continue;
    c.t += dt; c.sway += dt;
    if (c.bubble && (c.bubble.t -= dt) <= 0) c.bubble = null;
    const mat = S.stations.find(s => s.type === 'mat' && s.seat === i);
    if (c.state === 'arriving' && c.t >= c.enterT) { c.state = 'waiting'; c.t = 0; }
    else if (c.state === 'waiting') {
      c.patience -= dt * (S.over ? 4 : 1);
      const ratio = c.patience / c.maxPatience;
      c.mood = ratio > 0.5 ? 'neutral' : ratio > 0.2 ? 'annoyed' : 'angry';
      if (c.patience <= 0) {
        S.walkouts++;
        if (c.age >= 21 && !c.drunk && !S.over) {
          customerSay(c, "Forget it, I'm leaving!");
          complaint(S, null, `Guest at seat ${i + 1} walked out waiting for a ${RECIPES[c.order].name}`);
        }
        customerLeave(S, c, 'angry');
      }
    } else if (c.state === 'drinking') {
      if (c.t >= c.drinkTime) { c.state = 'returning'; c.t = 0; }
    } else if (c.state === 'returning') {
      // Guest sets the empty glass back on the bar for the barback / bartender to bus.
      if (c.t >= 0.6) {
        if (c.glass) {
          leaveDirty(mat, c.glass.type);
          c.glass = null;
        }
        c.drinks++;
        if (c.drinks >= c.tolerance) c.drunk = true;
        const again = !S.lastCall && Math.random() < (c.drunk ? 0.8 : 0.5);
        if (again) {
          c.state = 'waiting'; c.t = 0; c.patience = c.maxPatience;
          c.order = Math.random() < 0.5 ? c.order : pick(S.menu);
          customerSay(c, c.drunk ? 'One more! *hic*' : 'Another round!', 2);
          c.mood = 'neutral';
        } else {
          customerSay(c, pick(['Thanks!', 'Cheers!', 'Good night!']), 1.5);
          customerLeave(S, c, 'happy');
        }
      }
    } else if (c.state === 'leaving' && c.t > 1.2) {
      S.customers[i] = null;
    }
  }
  // spawn
  if (!S.lastCall && !S.over) {
    S.spawnT -= dt;
    if (S.spawnT <= 0) {
      spawnCustomer(S);
      const n = Math.max(1, bartenders(S).length);
      const rush = 0.65 + 0.7 * Math.sin(Math.PI * clamp(S.t / S.length, 0, 1));
      S.spawnT = S.venue.spawn / (S.busy * rush * (1 + 0.5 * (n - 1))) * (0.7 + Math.random() * 0.6);
    }
  }
}

// An empty glass on the bar in front of a guest, waiting to be bussed.
function leaveDirty(mat, type) {
  if (mat.slot) mat.slot.list.push(type); else mat.slot = { kind: 'dirty', list: [type] };
}

// Hands a drink to a guest. An old glass still in front of them does not stop it.
function serveDrink(S, p, mat, glass) {
  const c = S.customers[mat.seat];
  const r = RECIPES[c.order];

  // Responsible service checks come first.
  if (c.age < 21) {
    customerSay(c, 'Sweet, they didn\'t card me!');
    penalty(S, p, PENALTY.minor, `Served a minor (age ${c.age})`);
    leaveDirty(mat, glass.type);
    customerLeave(S, c, 'happy');
    return;
  }
  if (c.drunk) {
    customerSay(c, '*hic* Thanksh, buddy…');
    penalty(S, p, PENALTY.drunk, 'Served an intoxicated guest');
  } else if (c.looksYoung && !c.idChecked) {
    complaint(S, p, `Didn't card a guest who looked under 30 (they were ${c.age})`);
  }

  const g = gradeDrink(glass, c.order);
  S.scoreSum += g.score; S.graded++; p.stats.scoreSum += g.score; p.stats.graded++;
  if (g.issues.length) S.log.push({ type: 'drink', who: p.name, drink: r.name, score: g.score, issues: g.issues.map(x => x.text) });

  if (g.score < 60) {
    customerSay(c, g.issues[0] ? g.issues[0].say : 'This is wrong.', 3);
    floater(S, mat.x + 50, mat.y - 10, `Sent back (${g.score}%)`, '#ffb09a');
    complaint(S, p, `Sent back a ${r.name}: ${g.issues[0] ? g.issues[0].text : 'wrong drink'}`);
    emote(p, 'frustrated', 2);
    leaveDirty(mat, glass.type);
    customerLeave(S, c, 'angry');
    return;
  }
  const q = g.score >= 95 ? 1.1 : g.score >= 85 ? 1 : g.score >= 70 ? 0.6 : 0.3;
  // Speed is king: an instant serve tips ~5× more than one at the last second.
  const quick = clamp(c.patience / c.maxPatience, 0, 1);
  const speed = 0.3 + 1.4 * quick;
  if (quick > 0.75) floater(S, mat.x + 50, mat.y - 30, 'FAST!', '#c8f0e2');
  const tip = Math.round(r.price * S.venue.tipRate * S.diff.tipMult * q * speed * (S.busy > 1.2 ? 1.1 : 1) * 100) / 100;
  // Sale and tip only count once the bartender rings it in at the POS.
  p.unrung.push({ cust: c, name: r.name, price: r.price, tip, x: mat.x + 50, y: mat.y - 10 });
  S.served++; p.stats.served++;
  if (g.score >= 95) { S.perfect++; p.stats.perfect++; }
  Sfx.serve();
  floater(S, mat.x + 50, mat.y - 10, `${g.score >= 95 ? 'Perfect! ' : 'Served! '}Ring it in at the POS`, g.score >= 85 ? '#c9efb0' : '#f9c45c');
  customerSay(c, g.score >= 95 ? pick(['Perfect!', 'Now THAT is a drink.', 'Wow!', 'Exactly how I like it.']) :
                 g.score >= 85 ? pick(['Nice, thanks!', 'Cheers!', 'Good stuff.']) : g.issues[0].say, 2.5);
  c.mood = g.score >= 85 ? 'happy' : 'neutral';
  if (g.score >= 95) emote(p, 'happy', 1.5);
  // The guest picks the drink up and holds it until it's finished.
  c.glass = glass;
  c.state = 'drinking'; c.t = 0; c.drinkTime = 10 + Math.random() * 8;
  c.servedBy = p.idx;
}

// ——— Interaction ————————————————————————————————————————————————
function stationCenter(s) { return { x: s.x + s.w / 2, y: s.y + s.h / 2 }; }
function distToRect(px, py, s) {
  const cx = clamp(px, s.x, s.x + s.w), cy = clamp(py, s.y, s.y + s.h);
  return Math.hypot(px - cx, py - cy);
}
function findTarget(S, p) {
  let best = null, bestScore = 1e9;
  for (const s of S.stations) {
    const z = s.zone || s, d = distToRect(p.x, p.y, z);
    if (d > PLAYER_R + REACH) continue;
    const c = stationCenter(z);
    const dx = c.x - p.x, dy = c.y - p.y, len = Math.hypot(dx, dy) || 1;
    // The parts of a well stand close together, so among them only where the bartender stands counts, not which way they came from.
    const facing = s.zone ? (p.fy > 0.5 ? -p.fy : 1) : (dx * p.fx + dy * p.fy) / len;
    const score = d - facing * 22;
    if (score < bestScore) { bestScore = score; best = s; }
  }
  return best;
}

// Could they use this without taking a step? Standing at a well, everything in it is within reach. Mouse and touch use this.
// A guest always counts: click one and the bartender goes over by themselves (tendGuest).
function canReach(S, p, s) {
  if (s.type === 'mat') return true;
  return distToRect(p.x, p.y, s.zone ? S.wellSpans[s.well] || s.zone : s) <= PLAYER_R + REACH;
}

// ——— The rail ————————————————————————————————————————————————————
// A bartender can have one tin or mixing glass and one glass on each well's rail. Everything they add goes into one of them there.
const isTool = v => v.kind === 'tin' || v.kind === 'mixglass';
const onRail = (S, p, n, test) => { const it = n == null ? null : S.wells[n].rail.find(q => q.who === p.idx && test(q.v)); return it ? it.v : null; };
const railTool = (S, p, n) => onRail(S, p, n, isTool);
const railGlass = (S, p, n) => onRail(S, p, n, v => v.kind === 'glass');
const putOnRail = (S, p, n, v) => { S.wells[n].rail.push({ who: p.idx, v }); };
const offRail = (S, n, v) => { S.wells[n].rail = S.wells[n].rail.filter(q => q.v !== v); };
// What the next ingredient goes into: the tin until it has been shaken, then the glass.
function building(S, p, n) {
  const tool = railTool(S, p, n), glass = railGlass(S, p, n);
  return tool && !(tool.method && glass) ? tool : glass;
}
// The well they are standing at, or null.
function wellAt(S, p) {
  const n = S.wellSpans.findIndex(sp => distToRect(p.x, p.y, sp) <= PLAYER_R + REACH);
  return n < 0 ? null : n;
}
// Where something on the rail stands, in layout units: tins left of glasses, and each bartender at their own place.
function railSpot(S, n, who, v) {
  const sp = S.wellSpans[n], owners = S.stations.find(s => s.type === 'pos' && s.well === n).owners, list = owners.includes(who) ? owners : owners.concat(who), i = list.indexOf(who);
  return { x: sp.x + sp.w * (i + 0.5) / list.length + (isTool(v) ? -1 : 1) * sp.w * 0.085, y: sp.y + sp.h * 0.125 };
}
const railNote = (S, p, n, v, str, color) => { const q = railSpot(S, n, p.idx, v); floater(S, q.x, q.y - 40, str, color); };

function strainOnRail(S, p, n) {
  const tool = railTool(S, p, n), glass = railGlass(S, p, n);
  strain(S, p, tool, glass);
  offRail(S, n, tool);      // the empty tin goes back to Tools
}

const DRINK_STATIONS = ['rail', 'glassrack', 'mix', 'bottles', 'mixers', 'gun', 'garnish'];

function panelItems(S, s) {
  if (s.type === 'glassrack') return S.vs.glasses;
  if (s.type === 'mix') return ['tin', 'mixglass'];
  if (s.type === 'garnish') return S.vs.garnishes;
  if (s.type === 'stock') return Object.keys(SUPPLIES);
  return S.vs.ings.filter(id => INGREDIENTS[id].station === s.type);
}

function openPanel(S, p, s) {
  const items = panelItems(S, s);
  const prev = p.lastSel && p.lastSel[s.type];
  p.panel = { station: s, items, sel: prev != null && prev < items.length ? prev : 0, armed: false };
  Sfx.blip();
}

// A glass in the hand goes (back) on the rail, if there is room for it.
function setDown(S, p, n) {
  if (!p.held || p.held.kind !== 'glass' || railGlass(S, p, n)) return false;
  putOnRail(S, p, n, p.held); p.held = null; Sfx.place();
  return true;
}

// Turn towards a station. At a well that is always the bar in front of them.
function face(p, s) {
  if (s.zone) { p.fx = 0; p.fy = -1; return; }
  const c = stationCenter(s), dx = c.x - p.x, dy = c.y - p.y, l = Math.hypot(dx, dy) || 1;
  p.fx = dx / l; p.fy = dy / l;
}

// Everyone whose drinks are rung in at this POS.
const posCrew = (S, s) => (s.owners.length ? s.owners.map(i => S.players[i]) : S.players);
const toRing = (S, s) => posCrew(S, s).reduce((n, p) => n + p.unrung.length, 0);

function supplyCap(S, p) { return p.role === 'barback' && S.up.cart ? 2 : 1; }

function interact(S, p, s = p.target) {
  if (!s) return;
  const h = p.held;
  if (p.role === 'barback' && DRINK_STATIONS.includes(s.type) && !(h && h.kind === 'supply')) {
    return say(p, "Barbacks don't make drinks — restock & bus!");
  }
  switch (s.type) {
    case 'glassrack':
      if (!h) return openPanel(S, p, s);
      if (h.kind === 'glass' && total(h) === 0 && !h.ice) { S.glasses[h.type]++; p.held = null; Sfx.place(); return; }
      return say(p, h.kind === 'glass' ? 'Dump it in the sink first' : 'Hands are full');
    case 'ice': {
      if (h && h.kind === 'supply' && h.list.includes('ice')) return deliver(S, p, s, 'ice');
      if (h && h.kind !== 'glass') return say(p, 'Hands are full');
      setDown(S, p, s.well);
      const v = building(S, p, s.well);
      if (!v) return say(p, 'Put a glass or a tin on the rail first');
      if (v.ice) return say(p, 'Already has ice');
      const well = S.wells[s.well];
      if (well.ice <= 0) return say(p, 'Ice well is empty! BARBACK!');
      well.ice--; v.ice = true; Sfx.ice(); railNote(S, p, s.well, v, '+ Ice', '#fff');
      return;
    }
    case 'bottles': case 'mixers': case 'gun':
      if (h && h.kind === 'supply' && h.list.includes(s.type)) return deliver(S, p, s, s.type);
      if (h && h.kind !== 'glass') return say(p, 'Hands are full');
      setDown(S, p, s.well);
      if (!building(S, p, s.well)) return say(p, 'Put a glass or a tin on the rail first');
      return openPanel(S, p, s);
    case 'garnish':
      if (h && h.kind === 'supply' && h.list.includes('garnish')) return deliver(S, p, s, 'garnish');
      if (h && h.kind !== 'glass') return say(p, 'Hands are full');
      setDown(S, p, s.well);
      if (!railGlass(S, p, s.well)) return say(p, railTool(S, p, s.well) ? 'Garnish goes on the glass' : 'Put a glass on the rail first');
      return openPanel(S, p, s);
    case 'mix': {
      if (h && h.kind !== 'glass') return say(p, 'Hands are full');
      const tool = railTool(S, p, s.well);
      if (!tool) return openPanel(S, p, s);
      if (total(tool) === 0) { offRail(S, s.well, tool); Sfx.place(); return; }      // put the empty tool back
      if (!tool.method) return say(p, tool.kind === 'tin' ? 'Hold to shake' : 'Hold to stir', 1);
      if (!railGlass(S, p, s.well)) return say(p, 'Get a glass to strain into');
      return strainOnRail(S, p, s.well);
    }
    case 'rail': {
      const n = s.well, tool = railTool(S, p, n), glass = railGlass(S, p, n);
      if (h) return h.kind === 'glass' ? setDown(S, p, n) || say(p, 'Your rail already has a glass') : say(p, 'Hands are full');
      if (tool && tool.method && glass) return strainOnRail(S, p, n);
      if (tool && total(tool) > 0) return say(p, tool.method ? 'Get a glass to strain into' : tool.kind === 'tin' ? 'Hold to shake' : 'Hold to stir', 1.2);
      if (glass && total(glass) > 0) { offRail(S, n, glass); p.held = glass; Sfx.pick(); return; }      // take it to the guest
      return say(p, tool || glass ? 'Add the ingredients' : 'Pick a glass, or a tin from Tools');
    }
    case 'sink':
      if (!h) {      // hands free: tip away what is on their rail, the tin first
        const wells = S.wellSpans.map((sp, n) => n).sort((a, b) => distToRect(p.x, p.y, S.wellSpans[a]) - distToRect(p.x, p.y, S.wellSpans[b]));
        for (const n of wells) for (const v of [railTool(S, p, n), railGlass(S, p, n)]) if (v && (total(v) > 0 || v.ice || (v.garnish && v.garnish.length))) {
          emptyVessel(v); if (isTool(v)) offRail(S, n, v);
          Sfx.pour(); return floater(S, p.x, p.y - 104, 'Dumped', '#aaa');
        }
      }
      if (!isVessel(h)) return say(p, h && h.kind === 'dirty' ? 'Dirty glasses go in the washer' : 'Nothing to dump');
      if (total(h) === 0 && !h.ice && !(h.garnish && h.garnish.length)) return say(p, 'Already empty');
      S.spills.push({ x: s.x + s.w / 2, y: s.y + s.h / 2, t: 0.6, c: mixColor(h) });
      emptyVessel(h); Sfx.pour(); floater(S, p.x, p.y - 104, 'Dumped', '#aaa');
      return;
    case 'washer':
      if (h && h.kind === 'dirty') {
        S.washer.push({ list: h.list.slice(), t: 6 });
        p.stats.bussed += h.list.length;
        floater(S, p.x, p.y - 104, `Washing ${h.list.length}`, '#cfeaf0');
        p.held = null; Sfx.place();
        return;
      }
      return say(p, 'Bring dirty glasses here');
    case 'stock':
      if (h && h.kind !== 'supply') return say(p, 'Hands are full');
      if (h && h.list.length >= supplyCap(S, p)) return say(p, "Can't carry more");
      return openPanel(S, p, s);
    case 'pos':
      if (p.role === 'barback') return say(p, 'Bartenders ring in drinks');
      if (s.owners.length && !s.owners.includes(p.idx)) return say(p, `That's P${s.owners[0] + 1}'s POS!`);
      return ringIn(S, p);
    case 'counter':
      if (!h && s.slot) { p.held = s.slot; s.slot = null; Sfx.pick(); return; }
      if (h && !s.slot) { s.slot = h; p.held = null; Sfx.place(); return; }
      if (h && s.slot) {
        const a = h, b = s.slot;
        if (a.kind === 'dirty' && b.kind === 'dirty') return mergeDirty(S, p, s);
        return say(p, 'Counter is taken');
      }
      return;
    case 'mat': {      // bussing; everything else to do with a guest is in tendGuest()
      if (s.slot && s.slot.kind === 'dirty') {
        const cap = p.role === 'barback' ? 5 : 2;
        if (!h) { p.held = { kind: 'dirty', list: s.slot.list.slice(0, cap) }; s.slot.list.splice(0, cap); }
        else if (h.kind === 'dirty' && h.list.length < cap) { const n = cap - h.list.length; h.list.push(...s.slot.list.splice(0, n)); }
        else return say(p, 'Hands are full');
        if (!s.slot.list.length) s.slot = null;
        Sfx.pick();
      }
      return;
    }
  }
}

function mergeDirty(S, p, s) {
  const cap = p.role === 'barback' ? 5 : 2;
  const n = Math.min(cap - p.held.list.length, s.slot.list.length);
  if (n <= 0) return say(p, "Can't carry more");
  p.held.list.push(...s.slot.list.splice(0, n));
  if (!s.slot.list.length) s.slot = null;
}

function deliver(S, p, s, supply) {
  const h = p.held;
  h.list.splice(h.list.indexOf(supply), 1);
  if (!h.list.length) p.held = null;
  const well = S.wells[s.well];
  if (supply === 'ice') well.ice = ICE_MAX;
  else if (supply === 'garnish') for (const g in well.garnish) well.garnish[g] = GARNISH_STOCK;
  else for (const id in well.ings) if (INGREDIENTS[id].station === supply) well.ings[id] = INGREDIENTS[id].bottle;
  p.stats.restocks++;
  Sfx.refill();
  floater(S, s.x + s.w / 2, s.y - 10, `${SUPPLIES[supply].name} restocked!`, '#cfeaf0');
}

// ——— Across the bar ————————————————————————————————————————————————
// The wells sit between the bartenders and the guests, so guests are dealt with across the bar: click or tap any of them, or press
// the guest button for the one straight ahead. The bartender does whatever that guest needs, and walks over first if they have to.
const AT_BAR = LANE_Y0 + PLAYER_R + REACH;      // no further than this from the bar, they can reach across it
const PASS = 160;                               // how far along it they can hand something without taking a step
const seatX = mat => mat.x + mat.w / 2;

// The guest straight ahead of someone at the bar.
function guestMat(S, p) {
  if (p.y > AT_BAR) return null;
  let best = null, bd = 1e9;
  for (const s of S.stations) {
    if (s.type !== 'mat') continue;
    const d = Math.abs(seatX(s) - p.x);
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}

// The drink they would give this guest: the one in their hand, or else a glass on a rail. With one on each rail, it is the
// one that suits the order better. n: whose rail it is on, or null.
function drinkFor(S, p, c) {
  const h = p.held;
  if (h && h.kind === 'glass') return total(h) > 0 ? { v: h, n: null } : null;
  const here = wellAt(S, p);
  let best = null, top = -1;
  for (let n = 0; n < S.wells.length; n++) {
    const v = railGlass(S, p, n);
    if (!v || total(v) <= 0) continue;
    const fit = gradeDrink(v, c.order).score + (n === here ? 0.5 : 0);
    if (fit > top) { top = fit; best = { v, n }; }
  }
  return best;
}

// What seeing to this guest would do right now ('' = nothing), also shown on screen.
function guestAct(S, p, mat) {
  const c = S.customers[mat.seat], h = p.held;
  if (p.role !== 'barback' && c && c.state === 'waiting') {
    const drink = drinkFor(S, p, c);
    if (drink && drink.v === h) return 'serve';
    if (c.looksYoung && !c.idChecked) return 'id';
    if (c.drunk || c.age < 21) return 'cutoff';
    if (drink) return 'serve';      // straight off the rail
  }
  if (mat.slot && (!h || (h.kind === 'dirty' && h.list.length < (p.role === 'barback' ? 5 : 2)))) return 'clear';
  return '';
}

// Clicked, tapped, or the guest button: make up their mind what to do. tendGuest() then does it.
function guestAction(S, p, mat = p.guest) {
  p.panel = null;
  if (!mat) return;
  const act = guestAct(S, p, mat), c = S.customers[mat.seat];
  if (act) { p.goal = { mat, c, act, t: 0, took: false }; p.focus = null; return; }
  p.goal = null;
  if (mat.slot) return say(p, 'Hands are full');
  if (!c || c.state !== 'waiting') return;
  if (p.role === 'barback') return say(p, 'Only bartenders serve drinks');
  if (p.held && p.held.kind === 'glass') return say(p, 'That glass is empty!');
  const tool = S.wells.map((w, n) => railTool(S, p, n)).find(v => v && total(v) > 0);
  if (tool) return say(p, tool.method ? 'Get a glass to strain into' : tool.kind === 'tin' ? 'Shake it first' : 'Stir it first');
  say(p, `Make a ${RECIPES[c.order].name} first`);
}

// One frame of seeing to a guest: fetch the drink if it is on a rail, walk until the guest is within reach, and do it.
function tendGuest(S, p, dt) {
  const g = p.goal, { mat, c, act } = g, stop = () => { p.goal = null; move(S, p, 0, 0, false, dt); };
  if ((S.customers[mat.seat] || null) !== (c || null) || guestAct(S, p, mat) !== act) { if (act === 'serve' && c.state === 'leaving') say(p, 'Too late, they left'); return stop(); }
  if ((g.t += dt) > 6) return stop();      // something is in the way
  const go = x => {
    const [mx, my] = aiSteer(p, clamp(x, FLOOR.x0 + PLAYER_R, FLOOR.x1 - PLAYER_R), LANE_Y0 + PLAYER_R + 4);
    move(S, p, mx, my, false, dt);
  };
  const drink = act === 'serve' ? drinkFor(S, p, c) : null;
  if (drink && drink.n != null && !g.took) {
    const sp = S.wellSpans[drink.n];
    if (distToRect(p.x, p.y, sp) > PLAYER_R + REACH) return go(sp.x + sp.w / 2);
    g.took = true;
    if (!p.held) { offRail(S, drink.n, drink.v); p.held = drink.v; Sfx.pick(); }      // with their hands full, it goes along on the bar
  }
  if (p.y > AT_BAR || Math.abs(seatX(mat) - p.x) > PASS) return go(seatX(mat));
  stop();
  p.fx = 0; p.fy = -1;
  if (act === 'serve') {
    if (p.held === drink.v) p.held = null; else offRail(S, drink.n, drink.v);
    serveDrink(S, p, mat, drink.v);
  } else if (act === 'clear') interact(S, p, mat);
  else if (act === 'id') cardGuest(S, c, mat);
  else cutOff(S, c, mat);
}

function cardGuest(S, c, s) {
  c.idChecked = true;
  if (c.age < 21) { customerSay(c, '…it\'s a real ID, I swear.', 3); floater(S, s.x + 50, s.y - 10, `ID: AGE ${c.age} — UNDER 21!`, '#ffb09a'); }
  else { customerSay(c, 'Here you go.', 1.5); floater(S, s.x + 50, s.y - 10, `ID OK — age ${c.age}`, '#c9efb0'); }
  Sfx.blip();
}

function cutOff(S, c, s) {
  if (c.drunk) { customerSay(c, 'Aw c\'mon… fine.', 2); floater(S, s.x + 50, s.y - 10, 'Cut off — good call', '#c9efb0'); }
  else { customerSay(c, 'Ugh. Fine.', 2); floater(S, s.x + 50, s.y - 10, 'Refused minor — good call', '#c9efb0'); }
  customerLeave(S, c, 'neutral');
}

function updatePanel(S, p, inp, dt) {
  const pn = p.panel;
  const s = pn.station;
  // Touch: a tapped row is picked straight away, as if it was highlighted and Use was pressed.
  if (inp.pickRow != null && inp.pickRow >= 0 && inp.pickRow < pn.items.length) {
    pn.sel = inp.pickRow; pn.armed = true;
    inp = Object.assign({}, inp, { act: true, actPressed: true });
  }
  if (inp.upPressed) { pn.sel = (pn.sel - 1 + pn.items.length) % pn.items.length; Sfx.blip(); }
  if (inp.downPressed) { pn.sel = (pn.sel + 1) % pn.items.length; Sfx.blip(); }
  p.lastSel = p.lastSel || {}; p.lastSel[s.type] = pn.sel;
  if (inp.altPressed) return guestAction(S, p);      // the guest button puts the list away and sees to the guest
  if (inp.leftPressed || inp.rightPressed) { p.panel = null; return; }
  if (!inp.act) { pn.armed = true; return; }
  if (!pn.armed) return;
  const id = pn.items[pn.sel];
  const h = p.held;
  switch (s.type) {
    case 'glassrack':
      if (!inp.actPressed) return;
      if (S.glasses[id] <= 0) return say(p, `Out of clean ${GLASSES[id].name}s! Bus & wash!`);
      {
        // It goes on the rail of the well in front of this rack, or wherever their shaken tin is waiting for it.
        const n = [s.well, ...S.wells.keys()].find(k => { const v = railTool(S, p, k); return v && v.method; }) ?? s.well, old = railGlass(S, p, n), tool = railTool(S, p, n);
        if (old && (total(old) > 0 || old.ice)) return say(p, 'Finish the glass on your rail first');
        if (old) { S.glasses[old.type]++; offRail(S, n, old); }
        S.glasses[id]--;
        putOnRail(S, p, n, newGlass(id));
        if (tool && tool.method) strainOnRail(S, p, n);
      }
      p.panel = null; Sfx.pick(); return;
    case 'mix':
      if (!inp.actPressed) return;
      putOnRail(S, p, s.well, newTool(id)); p.panel = null; Sfx.pick(); return;
    case 'stock':
      if (!inp.actPressed) return;
      if (p.held && p.held.kind === 'supply') p.held.list.push(id); else p.held = { kind: 'supply', list: [id] };
      Sfx.pick();
      if (p.held.list.length >= supplyCap(S, p)) p.panel = null;
      return;
    case 'garnish': {
      const glass = railGlass(S, p, s.well);
      if (!glass) { p.panel = null; return; }
      if (!inp.actPressed) return;
      if (glass.garnish.includes(id)) return say(p, 'Already garnished with that', 1);
      const tray = S.wells[s.well].garnish;
      if (tray[id] <= 0) return say(p, `Out of ${GARNISHES[id].name}! BARBACK!`);
      tray[id]--; glass.garnish.push(id); Sfx.place();
      railNote(S, p, s.well, glass, GARNISHES[id].name, GARNISHES[id].color);
      p.panel = null;      // serving comes next, and on a phone the list would be over the guests
      return;
    }
    default: { // ingredient stations: one press adds a standard pour
      const v = building(S, p, s.well);
      if (!v) { p.panel = null; return; }
      if (!inp.actPressed) return;
      const ing = INGREDIENTS[id];
      if (v.contents[id]) return say(p, `${ing.name} is already in`, 1);
      const amt = STANDARD_POUR[id];
      const well = S.wells[s.well]; // soda-gun lines have no bottle and never run out
      const stocked = ing.bottle ? well.ings[id] : Infinity;
      if (stocked < amt) return say(p, `Out of ${ing.name}! BARBACK!`);
      if (ing.bottle) well.ings[id] -= amt;
      addIng(S, p, v, id, amt);
      p.pour = { id, t: 0.35 };
      Sfx.pour();
      railNote(S, p, s.well, v, `+ ${ing.name}`, '#fff');
    }
  }
}

// ——— Movement & physics ————————————————————————————————————————
function collide(p) {
  for (const r of SOLID) {
    const cx = clamp(p.x, r.x, r.x + r.w), cy = clamp(p.y, r.y, r.y + r.h);
    const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
    if (d < PLAYER_R) {
      if (d === 0) { p.y = r.y + r.h + PLAYER_R; continue; }
      p.x = cx + dx / d * PLAYER_R; p.y = cy + dy / d * PLAYER_R;
    }
  }
  p.x = clamp(p.x, FLOOR.x0 + PLAYER_R, FLOOR.x1 - PLAYER_R);
  p.y = clamp(p.y, FLOOR.y0 + PLAYER_R, FLOOR.y1 - PLAYER_R);
}

function move(S, p, mx, my, sprintHeld, dt) {
  let speed = BASE_SPEED * (S.up.shoes ? 1.15 : 1);
  p.sprinting = false;
  // Everyone can sprint on stamina; barbacks are built for it (faster, longer).
  const barback = p.role === 'barback';
  const moving = Math.hypot(mx, my) > 0.1;
  if (sprintHeld && moving && p.stamina > 0.02) {
    p.sprinting = true; speed *= barback ? 1.75 : 1.55;
    p.stamina = Math.max(0, p.stamina - dt * (barback ? (S.up.cart ? 0.3 : 0.42) : (S.up.cardio ? 0.36 : 0.5)));
  } else p.stamina = Math.min(1, p.stamina + dt * 0.28);
  p.vx = mx * speed; p.vy = my * speed;
  p.x += p.vx * dt; p.y += p.vy * dt;
  if (Math.hypot(mx, my) > 0.1) { const l = Math.hypot(mx, my); p.fx = mx / l; p.fy = my / l; p.walk += dt * speed / 40; }
  collide(p);
}

function playerCollisions(S) {
  const ps = S.players;
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    const a = ps[i], b = ps[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d >= PLAYER_R * 2 || d === 0) continue;
    // Sprinting barback slams into a bartender → bartender goes down.
    for (const [bb, bt] of [[a, b], [b, a]]) {
      if (bb.role === 'barback' && bb.sprinting && bt.role === 'bartender' && bt.stun <= 0 && !bt.arrest) {
        bt.stun = 1.7; bt.panel = null; bt.focus = null; bt.pour = null; bt.mixing = false;
        dropHeld(S, bt, true);
        bt.stats.knockdowns++; bb.stats.crashes++; S.knockdowns++;
        bb.stun = 0.45; bb.sprinting = false; bb.stamina = Math.max(0, bb.stamina - 0.3);
        Sfx.crash();
        floater(S, bt.x, bt.y - 84, pick(['CRASH!', 'WATCH IT!', 'BEHIND!!', 'OOF!']), '#f9c45c');
        say(bt, pick(['Say "behind"!', 'Ow!!', 'Come ON!']), 1.6);
      }
    }
    const push = (PLAYER_R * 2 - d) / 2;
    a.x -= dx / d * push; a.y -= dy / d * push; b.x += dx / d * push; b.y += dy / d * push;
    collide(a); collide(b);
  }
}

// ——— AI barback ————————————————————————————————————————————————
function aiChooseTask(S, p) {
  for (let w = 0; w < S.wells.length; w++) {
    const st = S.wells[w];
    if (st.ice <= 6) return { type: 'fetch', supply: 'ice', well: w, urgent: st.ice <= 2 };
    for (const sid of ['bottles', 'mixers']) {
      const ids = Object.keys(st.ings).filter(id => INGREDIENTS[id].station === sid);
      const low = ids.filter(id => st.ings[id] <= INGREDIENTS[id].bottle * 0.25);
      if (low.length) return { type: 'fetch', supply: sid, well: w, urgent: low.some(id => st.ings[id] <= 0.5) };
    }
    const g = Object.values(st.garnish);
    if (g.some(n => n <= 2)) return { type: 'fetch', supply: 'garnish', well: w, urgent: g.some(n => n === 0) };
  }
  const dirty = S.stations.filter(s => s.type === 'mat' && s.slot && s.slot.kind === 'dirty');
  if (dirty.length) {
    const outOfGlass = Object.values(S.glasses).some(n => n === 0);
    return { type: 'bus', urgent: dirty.length >= 3 || outOfGlass };
  }
  return { type: 'idle', t: 1.5 + Math.random() };
}

// The work lane is open, so the AI just heads straight for its spot.
function aiSteer(p, tx, ty) {
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  return d < 4 ? [0, 0] : [dx / d, dy / d];
}

function approachPoint(s) {
  const left = FLOOR.x0 + PLAYER_R + 6, right = FLOOR.x1 - PLAYER_R - 6;
  if (s.type === 'mat') return { x: s.x + s.w / 2, y: LANE_Y0 + PLAYER_R + 4 };
  if (s.zone) return { x: s.zone.x + s.zone.w / 2, y: LANE_Y0 + PLAYER_R + 4 }; // the wells
  if (s.x < FLOOR.x0) return { x: left, y: s.y + s.h / 2 };
  if (s.x >= FLOOR.x1) return { x: right, y: s.y + s.h / 2 };
  return { x: s.x + s.w / 2, y: LANE_Y1 - PLAYER_R - 4 };
}

function updateAI(S, p, dt) {
  const ai = p.ai;
  if (p.stun > 0) return;
  if (!ai.task) ai.task = aiChooseTask(S, p);
  const task = ai.task;
  let target = null;
  if (task.type === 'idle') {
    task.t -= dt;
    const [mx, my] = aiSteer(p, 640, LANE_Y1 - 26);      // waits between the wells, out of everyone's way
    move(S, p, mx * 0.5, my * 0.5, false, dt);
    if (task.t <= 0) ai.task = null;
    return;
  }
  if (task.type === 'fetch') {
    const has = p.held && p.held.kind === 'supply' && p.held.list.includes(task.supply);
    if (!has && p.held) { ai.task = { type: 'stash' }; return; }
    target = has ? S.stations.find(s => s.type === SUPPLIES[task.supply].target && (task.well == null || s.well === task.well)) : S.byType('stock');
  } else if (task.type === 'bus') {
    const cap = 5;
    const dirtyMats = S.stations.filter(s => s.type === 'mat' && s.slot && s.slot.kind === 'dirty');
    const holding = p.held && p.held.kind === 'dirty' ? p.held.list.length : 0;
    if (p.held && p.held.kind !== 'dirty') { ai.task = { type: 'stash' }; return; }
    if (holding < cap && dirtyMats.length) {
      dirtyMats.sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x));
      target = dirtyMats[0];
    } else if (holding) target = S.byType('washer');
    else { ai.task = null; return; }
  } else if (task.type === 'stash') {
    // Holding something we can't use: drop it on a free counter.
    target = S.stations.filter(s => s.type === 'counter' && !s.slot).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    if (!target || !p.held) { ai.task = null; return; }
  }
  const ap = approachPoint(target);
  const dist = distToRect(p.x, p.y, target.zone || target);
  // Mats are across the bar: the AI reaches them from the lane edge, like everyone else.
  const inReach = target.type === 'mat' ? p.y <= LANE_Y0 + PLAYER_R + 44 && Math.abs(p.x - (target.x + target.w / 2)) < target.w / 2 : dist <= PLAYER_R + REACH - 6;
  if (inReach) {
    ai.wait += dt;
    if (ai.wait < 0.25) return;
    ai.wait = 0;
    const c = stationCenter(target); const l = Math.hypot(c.x - p.x, c.y - p.y) || 1;
    p.fx = (c.x - p.x) / l; p.fy = (c.y - p.y) / l;
    p.target = target;
    if (target.type === 'stock') {
      if (p.held && p.held.kind === 'supply') p.held.list.push(task.supply); else p.held = { kind: 'supply', list: [task.supply] };
      Sfx.pick();
    } else interact(S, p);
    if (task.type !== 'bus' && !(task.type === 'fetch' && target.type === 'stock')) ai.task = null;
    return;
  }
  const [mx, my] = aiSteer(p, ap.x, ap.y);
  move(S, p, mx, my, task.urgent && p.stamina > 0.25, dt);
}

// ——— Main update ——————————————————————————————————————————————
function updateShift(S, inputs, dt) {
  if (S.over) {
    S.endDelay -= dt;
    tickEffects(S, dt);
    return S.endDelay <= 0;
  }
  S.t += dt;
  if (!S.lastCall && S.t >= S.length * 0.9) { S.lastCall = true; banner(S, 'LAST CALL!', 'No new guests — finish your tickets', '#f9c45c', 2.5); Sfx.whistle(); }
  if (S.t >= S.length) {
    // Close out: anything still un-rung is lost.
    for (const p of S.players) { const left = p.unrung; p.unrung = []; left.forEach(u => loseUnrung(S, p, u)); }
    endShift(S);
  }

  for (const p of S.players) {

    if (p.msg && (p.msg.t -= dt) <= 0) p.msg = null;
    if (p.ring > 0) p.ring -= dt;
    if (p.pour && (p.pour.t -= dt) <= 0) p.pour = null;
    if (p.expr && p.expr.t > 0) p.expr.t -= dt;
    if (p.arrest || p.stun > 0) p.goal = null;
    if (p.arrest) { p.vx = p.vy = 0; continue; }
    if (p.stun > 0) { p.stun -= dt; p.sprinting = false; continue; }
    if (p.ai) { updateAI(S, p, dt); continue; }
    const inp = inputs[p.idx] || {};
    // Clicked or tapped something within reach: that is what they use, until they take a step.
    const at = inp.at && S.stations.find(s => s.id === inp.at);
    if (at && at.type === 'mat') guestAction(S, p, at);
    else if (at && canReach(S, p, at)) {
      p.goal = null;
      const again = p.panel && p.panel.station === at;
      p.panel = null; p.focus = p.target = at; face(p, at);
      if (again) { move(S, p, 0, 0, false, dt); continue; }    // its list was open: put it away
    }
    if (p.focus && (Math.hypot(inp.mx || 0, inp.my || 0) > 0.1 || !canReach(S, p, p.focus))) p.focus = null;
    if (p.goal && (Math.hypot(inp.mx || 0, inp.my || 0) > 0.1 || inp.actPressed)) p.goal = null;      // changed their mind
    if (p.goal) {
      p.mixing = false;
      tendGuest(S, p, dt);
      p.target = findTarget(S, p); p.guest = guestMat(S, p);
      continue;
    }
    if (p.panel) {
      updatePanel(S, p, inp, dt);
      if (p.panel && !canReach(S, p, p.panel.station)) p.panel = null;
      move(S, p, 0, 0, false, dt);
      continue;
    }
    // Mixing: hold at Tools, or on the tin itself. They pick it up off the rail for as long as they hold.
    const was = p.mixing, t = p.target, v = t && (t.type === 'mix' || t.type === 'rail') && !p.held && p.role === 'bartender' ? railTool(S, p, t.well) : null;
    p.mixing = false;
    if (inp.act && v && total(v) > 0 && (!v.method || was)) {      // once it is ready and put down, the next press strains it
      const shake = v.kind === 'tin';
      const time = shake ? (S.up.tins ? 1.5 : 2.3) : (S.up.spoon ? 1.9 : 2.9);
      v.progress = Math.min(2.2, v.progress + dt / time);
      p.mixing = true;
      if (shake && Math.random() < dt * 10) Sfx.shake();
      if (v.progress >= 1 && !v.method) {
        v.method = shake ? 'shaken' : 'stirred'; v.warm = !v.ice;
        floater(S, p.x, p.y - 104, v.warm ? `${v.method} — no ice!` : `Frosted — ${shake ? 'stop shaking' : 'stop stirring'}!`, v.warm ? '#f9c45c' : '#c9efb0');
        Sfx.blip();
      }
      if (v.progress >= MIX_OVER && !v.watery && v.ice) {
        v.watery = true;
        floater(S, p.x, p.y - 104, 'Over-diluted! Too long', '#ffb09a');
        Sfx.bad();
      }
      move(S, p, 0, 0, false, dt);
      continue;
    }
    move(S, p, inp.mx || 0, inp.my || 0, inp.sprint, dt);
    p.target = p.focus || findTarget(S, p);
    p.guest = guestMat(S, p);
    if (inp.actPressed) { if (p.target) interact(S, p); else guestAction(S, p); }
    if (inp.altPressed) guestAction(S, p);
  }
  updateCops(S, dt);
  playerCollisions(S);
  updateCustomers(S, dt);

  for (const w of S.washer) w.t -= dt;
  while (S.washer.length && S.washer[0].t <= 0) {
    const w = S.washer.shift();
    w.list.forEach(g => { S.glasses[g] = (S.glasses[g] || 0) + 1; });
    const wsh = S.byType('washer');
    floater(S, wsh.x + wsh.w / 2, wsh.y - 8, `+${w.list.length} clean glasses`, '#cfeaf0');
  }
  tickEffects(S, dt);
  return false;
}

function tickEffects(S, dt) {
  S.floaters.forEach(f => { f.t -= dt; f.y -= dt * 28; });
  S.floaters = S.floaters.filter(f => f.t > 0);
  S.spills.forEach(s => s.t -= dt);
  S.spills = S.spills.filter(s => s.t > 0);
  if (S.banners.length) { S.banners[0].t -= dt; if (S.banners[0].t <= 0) S.banners.shift(); }
}

function shiftResults(S) {
  const tenders = S.players.filter(p => p.role === 'bartender');
  const ranking = tenders.slice().sort((a, b) => score(b.stats) - score(a.stats));
  const mistakes = {};
  S.log.filter(l => l.type === 'drink').forEach(l => l.issues.forEach(i => {
    const key = `${l.drink}: ${i}`; mistakes[key] = (mistakes[key] || 0) + 1;
  }));
  return {
    venue: S.venue, mode: S.cfg.mode, team: S.cfg.team, versus: isVersus(S), difficulty: S.diff, menuSize: S.menu.length,
    sales: S.sales, tips: S.tips, penalties: S.penalties, score: score(S), served: S.served, perfect: S.perfect,
    avgScore: S.graded ? S.scoreSum / S.graded : 0, graded: S.graded,
    lostSales: S.lostSales, unrungLost: S.unrungLost,
    complaints: S.complaints, walkouts: S.walkouts, knockdowns: S.knockdowns, broken: S.broken,
    players: S.players.map(p => ({ name: p.name, role: p.role, color: p.color, ai: !!p.ai, stats: p.stats })),
    ranking: ranking.map(p => ({ name: p.name, color: p.color, stats: p.stats })),
    incidents: S.log.filter(l => l.type !== 'drink'),
    mistakes: Object.entries(mistakes).sort((a, b) => b[1] - a[1]).slice(0, 10),
  };
}
