// Bar-Sim — the people: bartenders, barbacks, guests and police, and everything they can wear.
// Drawn after the "Bar-Sim Character Customization" sheet: a big soft head turned a little to the right, dot eyes, mitten hands,
// chunky legs, flat gouache colour, and outlines that are a darker version of the colour they surround (lineOf), never black.
//
// Every piece of clothing is its own layer with its own slot in a look, and all of them are cut to the same body, so anything goes
// with anything. To add an item: add it to LOOK_OPTIONS, then draw it in that slot's function. It then shows up in the character
// creator (which draws the same function as its button), on random guests and on the bartenders.
//
// Units: feet at (0, 0), top of the hair about -100, y down. Head pieces are drawn from the middle of the head (HEAD_Y).
'use strict';

const LOOK_OPTIONS = {
  skin: [
    { id: 'fair', name: 'Fair', color: '#fde0c2' }, { id: 'light', name: 'Light', color: '#fbc792' }, { id: 'peach', name: 'Peach', color: '#f5ae6e' },
    { id: 'medium', name: 'Medium', color: '#dc9455' }, { id: 'tan', name: 'Tan', color: '#c47840' }, { id: 'dark', name: 'Dark', color: '#99552f' }, { id: 'deep', name: 'Deep', color: '#6d3d25' },
  ],
  hairColor: [
    { id: 'black', name: 'Black', color: '#43352f' }, { id: 'brown', name: 'Brown', color: '#6b3a26' }, { id: 'auburn', name: 'Auburn', color: '#96472a' }, { id: 'chestnut', name: 'Chestnut', color: '#b0713a' },
    { id: 'blonde', name: 'Blonde', color: '#f2b945' }, { id: 'ginger', name: 'Ginger', color: '#dc6b22' }, { id: 'gray', name: 'Gray', color: '#a99d95' }, { id: 'white', name: 'White', color: '#e9dfd2' },
    { id: 'pink', name: 'Pink', color: '#f2657f' }, { id: 'teal', name: 'Teal', color: '#33807f' }, { id: 'blue', name: 'Blue', color: '#5a7fb5' },
  ],
  hairStyle: [
    { id: 'curly', name: 'Short curls' }, { id: 'swept', name: 'Side swept' }, { id: 'topknot', name: 'Top knot' }, { id: 'sidewave', name: 'Side wave' }, { id: 'afro', name: 'Big curls' },
    { id: 'bald', name: 'Bald' }, { id: 'wavybob', name: 'Wavy bob' }, { id: 'longsweep', name: 'Long sweep' }, { id: 'bangs', name: 'Bob with bangs' }, { id: 'bun', name: 'Sleek bun' },
    { id: 'locs', name: 'Locs' }, { id: 'softcurls', name: 'Cloud curls' }, { id: 'longwavy', name: 'Long waves' }, { id: 'horseshoe', name: 'Balding' }, { id: 'messybun', name: 'Messy bun' },
    { id: 'short', name: 'Short crop' }, { id: 'ponytail', name: 'Ponytail' }, { id: 'braids', name: 'Braids' }, { id: 'spacebuns', name: 'Space buns' },
  ],
  facialHair: [
    { id: 'none', name: 'None' }, { id: 'fullbeard', name: 'Full beard' }, { id: 'mustache', name: 'Mustache' }, { id: 'walrus', name: 'Mustache & soul patch' }, { id: 'goatee', name: 'Goatee' },
    { id: 'stubble', name: 'Stubble' }, { id: 'chops', name: 'Mutton chops' },
  ],
  face: [
    { id: 'none', name: 'None' }, { id: 'freckles', name: 'Freckles' }, { id: 'blush', name: 'Rosy cheeks' }, { id: 'beautymark', name: 'Beauty mark' }, { id: 'eyeliner', name: 'Eyeliner' }, { id: 'boldlip', name: 'Red lips' },
  ],
  tattoo: [{ id: 'none', name: 'None' }, { id: 'rose', name: 'Rose sleeve' }, { id: 'vine', name: 'Vines' }, { id: 'anchor', name: 'Anchor' }],
  top: [
    { id: 'white', name: 'White shirt' }, { id: 'cream', name: 'Cream shirt' }, { id: 'red', name: 'Red shirt' }, { id: 'stripe', name: 'Mint stripe shirt' }, { id: 'tiki', name: 'Tiki shirt' },
    { id: 'ringer', name: 'Ringer tee' }, { id: 'martini', name: 'Martini tee' }, { id: 'polo', name: 'Teal polo' }, { id: 'sports', name: 'Sports polo' }, { id: 'tank', name: 'Black tank' }, { id: 'wrap', name: 'Black wrap top' },
  ],
  vest: [{ id: 'none', name: 'None' }, { id: 'black', name: 'Black waistcoat' }, { id: 'tweed', name: 'Tweed waistcoat' }, { id: 'cream', name: 'Cream waistcoat' }, { id: 'braces', name: 'Suspenders' }],
  jacket: [{ id: 'none', name: 'None' }, { id: 'leather', name: 'Leather jacket' }, { id: 'red', name: 'Red jacket' }, { id: 'sherpa', name: 'Sherpa jacket' }],
  apron: [{ id: 'none', name: 'None' }, { id: 'denim', name: 'Denim apron' }, { id: 'leather', name: 'Leather apron' }, { id: 'olive', name: 'Olive apron' }],
  bottoms: [
    { id: 'black', name: 'Black trousers' }, { id: 'khaki', name: 'Khakis' }, { id: 'cargo', name: 'Cargo pants' }, { id: 'pinstripe', name: 'Pinstripes' }, { id: 'ripped', name: 'Ripped jeans' },
    { id: 'jeans', name: 'Blue jeans' }, { id: 'shorts', name: 'Khaki shorts' }, { id: 'cargoshorts', name: 'Cargo shorts' },
  ],
  shoes: [
    { id: 'blackboots', name: 'Black boots' }, { id: 'brownboots', name: 'Brown boots' }, { id: 'redsneaks', name: 'Red sneakers' }, { id: 'hitops', name: 'Black hi-tops' }, { id: 'bluesneaks', name: 'Blue sneakers' }, { id: 'sandals', name: 'Sandals' },
  ],
  head: [
    { id: 'none', name: 'None' }, { id: 'flatcap', name: 'Flat cap' }, { id: 'trucker', name: 'Beer cap' }, { id: 'fedora', name: 'Straw hat' }, { id: 'beanie', name: 'Beanie' }, { id: 'bucket', name: 'Bucket hat' },
    { id: 'cowboy', name: 'Cowboy hat' }, { id: 'headband', name: 'Bow headband' }, { id: 'flower', name: 'Hibiscus' }, { id: 'pencil', name: 'Pencil' },
  ],
  eyes: [{ id: 'none', name: 'None' }, { id: 'round', name: 'Round glasses' }, { id: 'square', name: 'Black frames' }, { id: 'gold', name: 'Gold glasses' }],
  neck: [{ id: 'none', name: 'None' }, { id: 'redbow', name: 'Red bow tie' }, { id: 'blackbow', name: 'Black bow tie' }, { id: 'tie', name: 'Gray tie' }, { id: 'greentie', name: 'Striped tie' }],
  necklace: [{ id: 'none', name: 'None' }, { id: 'pendant', name: 'Gold pendant' }, { id: 'beads', name: 'Gold beads' }, { id: 'choker', name: 'Choker' }],
  ears: [{ id: 'none', name: 'None' }, { id: 'hoops', name: 'Gold hoops' }, { id: 'studs', name: 'Gold studs' }, { id: 'cuffs', name: 'Ear cuffs' }, { id: 'drops', name: 'Silver drops' }],
  nose: [{ id: 'none', name: 'None' }, { id: 'ring', name: 'Nose ring' }],
  watch: [{ id: 'none', name: 'None' }, { id: 'silver', name: 'Silver watch' }, { id: 'gold', name: 'Gold watch' }],
  tool: [{ id: 'none', name: 'None' }, { id: 'towel', name: 'Bar towel' }, { id: 'shaker', name: 'Shaker' }, { id: 'jigger', name: 'Jigger' }, { id: 'opener', name: 'Bottle opener' }, { id: 'chain', name: 'Wallet chain' }],
};
const EXPRESSIONS = ['neutral', 'happy', 'wink', 'surprised', 'focused', 'goofy', 'frustrated'];
const BRASS = '#f0b93a', SILVER = '#c3bdb6', DARK = '#43352f';
const optColor = (group, id) => (LOOK_OPTIONS[group].find(o => o.id === id) || LOOK_OPTIONS[group][0]).color;

const NO_EXTRAS = { facialHair: 'none', face: 'none', tattoo: 'none', vest: 'none', jacket: 'none', apron: 'none', head: 'none', eyes: 'none', neck: 'none', necklace: 'none', ears: 'none', nose: 'none', watch: 'none', tool: 'none' };
const look = o => Object.assign({}, NO_EXTRAS, o);
// The eight bartenders on the sheet. Each is only a set of choices, so any piece can be swapped.
const PRESETS = [
  { id: 'classic', name: 'Classic vest', look: look({ skin: 'peach', hairColor: 'gray', hairStyle: 'softcurls', facialHair: 'fullbeard', top: 'white', vest: 'black', bottoms: 'black', shoes: 'blackboots', neck: 'redbow' }) },
  { id: 'tattooed', name: 'Tattooed casual', look: look({ skin: 'peach', hairColor: 'brown', hairStyle: 'messybun', face: 'freckles', tattoo: 'rose', top: 'tank', bottoms: 'cargoshorts', shoes: 'brownboots', necklace: 'pendant', ears: 'hoops', tool: 'towel' }) },
  { id: 'club', name: 'Club', look: look({ skin: 'tan', hairColor: 'pink', hairStyle: 'longsweep', top: 'tank', jacket: 'leather', bottoms: 'ripped', shoes: 'blackboots', necklace: 'choker', ears: 'cuffs', nose: 'ring', tool: 'chain' }) },
  { id: 'tiki', name: 'Tiki', look: look({ skin: 'medium', hairColor: 'black', hairStyle: 'bun', facialHair: 'goatee', top: 'tiki', bottoms: 'shorts', shoes: 'sandals', head: 'flower', necklace: 'beads' }) },
  { id: 'craft', name: 'Craft', look: look({ skin: 'light', hairColor: 'ginger', hairStyle: 'messybun', top: 'white', apron: 'denim', bottoms: 'black', shoes: 'brownboots', head: 'pencil', eyes: 'round' }) },
  { id: 'speakeasy', name: 'Speakeasy', look: look({ skin: 'light', hairColor: 'gray', hairStyle: 'short', facialHair: 'mustache', top: 'cream', vest: 'braces', bottoms: 'pinstripe', shoes: 'brownboots', head: 'flatcap', neck: 'blackbow' }) },
  { id: 'sports', name: 'Sports bar', look: look({ skin: 'peach', hairColor: 'chestnut', hairStyle: 'short', facialHair: 'stubble', top: 'sports', bottoms: 'shorts', shoes: 'bluesneaks', head: 'trucker', watch: 'gold' }) },
  { id: 'glam', name: 'Glamorous', look: look({ skin: 'tan', hairColor: 'white', hairStyle: 'wavybob', top: 'wrap', bottoms: 'black', shoes: 'brownboots', necklace: 'pendant', ears: 'hoops' }) },
];
const DEFAULT_LOOKS = [PRESETS[0].look, PRESETS[1].look, PRESETS[3].look, PRESETS[4].look];
const AI_BARBACK_LOOK = look({ skin: 'tan', hairColor: 'black', hairStyle: 'short', facialHair: 'stubble', top: 'ringer', bottoms: 'jeans', shoes: 'redsneaks', head: 'beanie' });

function randomLook(rand = Math.random) {
  const any = g => LOOK_OPTIONS[g][Math.floor(rand() * LOOK_OPTIONS[g].length)].id;
  const some = (g, p) => (rand() < p ? LOOK_OPTIONS[g][1 + Math.floor(rand() * (LOOK_OPTIONS[g].length - 1))].id : 'none');
  const L = { skin: any('skin'), hairColor: rand() < 0.85 ? LOOK_OPTIONS.hairColor[Math.floor(rand() * 8)].id : any('hairColor'), hairStyle: any('hairStyle'), top: any('top'), bottoms: any('bottoms'), shoes: any('shoes') };
  const odds = { facialHair: 0.3, face: 0.35, tattoo: 0.2, vest: 0.15, jacket: 0.2, apron: 0, head: 0.3, eyes: 0.25, neck: 0.12, necklace: 0.2, ears: 0.35, nose: 0.06, watch: 0.25, tool: 0 };
  for (const g in odds) L[g] = some(g, odds[g]);
  return L;
}

// Turns any saved look into one that fits today's wardrobe: looks saved before it (2026-12) named their pieces differently.
const OLD_HAIR = { messy: 'swept', bob: 'bangs', wavy: 'longwavy', slicked: 'short', longtied: 'ponytail' };
const OLD_OUTFIT = { classic: ['white', 'none', 'black'], olive: ['martini', 'olive', 'none'], brown: ['sports', 'leather', 'none'], tan: ['red', 'leather', 'none'], gray: ['polo', 'none', 'none'], denim: ['ringer', 'denim', 'none'] };
const OLD_IDS = { facialHair: { shortbeard: 'fullbeard' }, head: { cap: 'trucker' }, neck: { bowtie: 'redbow', scarf: 'none' }, ears: { stars: 'drops' } };
function fixLook(saved, base) {
  const s = Object.assign({}, saved), out = Object.assign({}, base);
  if (s.outfit) {
    [s.top, s.apron, s.vest] = OLD_OUTFIT[s.outfit] || OLD_OUTFIT.classic;
    if (s.hairStyle === 'bun') s.hairStyle = 'messybun';
    for (const g in NO_EXTRAS) if (!(g in s)) out[g] = 'none';
  }
  s.hairStyle = OLD_HAIR[s.hairStyle] || s.hairStyle;
  for (const g in OLD_IDS) s[g] = OLD_IDS[g][s[g]] || s[g];
  for (const g in LOOK_OPTIONS) if (LOOK_OPTIONS[g].some(o => o.id === s[g])) out[g] = s[g];
  return out;
}

// Saved bartender looks for P1–P4.
const Looks = {
  KEY: 'barsim_looks_v1', OLD_KEY: 'barshift_rush_looks_v1',
  all() {
    let saved = null;
    try { saved = JSON.parse(Store.get(this.KEY, this.OLD_KEY)); } catch (e) { /* ignore */ }
    return DEFAULT_LOOKS.map((d, i) => fixLook(saved && saved[i], d));
  },
  get(i) { return this.all()[i % 4]; },
  set(i, l) {
    const a = this.all(); a[i] = l;
    Store.set(this.KEY, JSON.stringify(a));
    this._cache = null;
  },
  cached(i) { if (!this._cache) this._cache = this.all(); return this._cache[i % 4]; },
};

// ——— Paint ————————————————————————————————————————————————————————
const LW = 1.65;                                  // the one outline weight; details use thinner lines of the same colour
const _paths = new Map();
const P = d => { let p = _paths.get(d); if (!p) _paths.set(d, p = new Path2D(d)); return p; };
const disc = (x, y, rx, ry = rx, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); return p; };
// A filled shape: flat colour, a soft shadow along its right and lower edge, and an outline in a darker tone of the colour.
function paint(ctx, path, fill, lw = LW, line = lineOf(fill)) {
  if (typeof path === 'string') path = P(path);
  ctx.fillStyle = fill; ctx.fill(path);
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.save(); ctx.clip(path); ctx.translate(-1.2, -1.5); ctx.strokeStyle = 'rgba(92,38,14,0.17)'; ctx.lineWidth = 4.4; ctx.stroke(path); ctx.restore();
  if (lw) { ctx.strokeStyle = line; ctx.lineWidth = lw; ctx.stroke(path); }
}
const inside = (ctx, path, fn) => { ctx.save(); ctx.clip(typeof path === 'string' ? P(path) : path); fn(); ctx.restore(); };
function pen(ctx, d, color, w = 1.2) { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(P(d)); }
function dot(ctx, x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
// Circles melted into one shape with one outline (curls, foam, fleece).
function cloud(ctx, list, color, lw = LW) {
  ctx.fillStyle = lineOf(color); ctx.beginPath(); for (const [x, y, r] of list) { ctx.moveTo(x + r + lw / 2, y); ctx.arc(x, y, r + lw / 2, 0, Math.PI * 2); } ctx.fill();
  ctx.fillStyle = shade(color, -0.055); ctx.beginPath(); for (const [x, y, r] of list) { const q = r - lw / 2; ctx.moveTo(x + q, y); ctx.arc(x, y, q, 0, Math.PI * 2); } ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); for (const [x, y, r] of list) { const q = r - lw / 2 - 0.9; ctx.moveTo(x - 0.8 + q, y - 0.9); ctx.arc(x - 0.8, y - 0.9, q, 0, Math.PI * 2); } ctx.fill();
}
function curls(ctx, list, color) { ctx.strokeStyle = lineOf(color); ctx.lineWidth = 1; ctx.lineCap = 'round'; ctx.globalAlpha *= 0.75; for (const [x, y, r, a] of list) { ctx.beginPath(); ctx.arc(x, y, r, a, a + 2.3); ctx.stroke(); } ctx.globalAlpha /= 0.75; }
function flower(ctx, x, y, r, petals, heart, lw = 0.9) {
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4 - Math.PI / 2; paint(ctx, disc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5), petals, lw); }
  dot(ctx, x, y, r * 0.42, petals); dot(ctx, x, y, r * 0.24, heart);
}
function leaf(ctx, x, y, len, rot, color) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len / 2, -len * 0.42, len, 0); ctx.quadraticCurveTo(len / 2, len * 0.42, 0, 0); ctx.fillStyle = color; ctx.fill(); ctx.restore(); }
function beerMug(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  pen(ctx, 'M 2.6,-1.4 C 5.4,-2 5.4,2.4 2.6,1.8', '#8a4a12', 2.1); pen(ctx, 'M 2.6,-1.4 C 5.4,-2 5.4,2.4 2.6,1.8', '#f6c04b', 1);
  paint(ctx, 'M -2.9,-2.4 L 2.9,-2.4 L 2.6,3.2 L -2.6,3.2 Z', '#f6b536', 0.8, '#8a4a12');
  paint(ctx, 'M -3.4,-2 C -4,-4.6 -1.6,-4.9 -1.2,-4 C -0.6,-5.4 1.4,-5.2 1.6,-4 C 3.4,-4.8 4,-2.4 3,-1.8 Z', '#fff6e2', 0.8, '#8a4a12');
  ctx.restore();
}

// ——— Legs and shoes ————————————————————————————————————————————————————
const PANTS = { black: '#4a3d38', khaki: '#c89f66', cargo: '#7f7d4c', pinstripe: '#5a4238', ripped: '#453a38', jeans: '#567394', shorts: '#d3ab72', cargoshorts: '#7f7d4c' };
const isShorts = id => id === 'shorts' || id === 'cargoshorts';
const LEG = 'M -7.7,-4 L 7.4,-4 L 6.1,23 Q 0,24.6 -6.6,23 Z', SHORT_LEG = 'M -7.8,-4 L 7.5,-4 L 7.3,13 Q 0,15 -8,13 Z';
// One trouser leg from the hip (0, 0) down; m mirrors the outside to the left leg.
function trouserLeg(ctx, id, m) {
  const c = PANTS[id], line = lineOf(c), d = isShorts(id) ? SHORT_LEG : LEG;
  ctx.save(); ctx.scale(m, 1);
  paint(ctx, d, c);
  if (id === 'cargo' || id === 'cargoshorts') { const y = id === 'cargo' ? 8 : 2.5; paint(ctx, `M 1.4,${y} L 7.4,${y} L 7,${y + 8} L 1.6,${y + 8} Z`, shade(c, 0.03), 1.1); pen(ctx, `M 1.4,${y + 2.6} L 7.3,${y + 2.6}`, line, 1); }
  if (id === 'pinstripe') inside(ctx, d, () => { for (let x = -6; x < 8; x += 2.9) pen(ctx, `M ${x},-4 L ${x * 0.86},25`, 'rgba(255,236,206,0.3)', 0.7); });
  if (id === 'ripped') { paint(ctx, 'M -4.2,8.5 Q 0,6.8 4.6,8.4 Q 4,11.6 0,11.4 Q -4,11.4 -4.2,8.5 Z', '#c47840', 0.9, line); pen(ctx, 'M -2.6,9.6 L 3,9.4', '#efe2cd', 0.7); pen(ctx, 'M -3,17 L 2.4,16.6 M -2,18.4 L 3,18', '#8d7d74', 0.8); }
  if (id === 'jeans') { pen(ctx, 'M 4.8,-3 L 4.2,21', 'rgba(255,214,140,0.55)', 0.7); paint(ctx, 'M -6.9,19.6 L 6.6,19.6 L 6.4,23.6 Q 0,25 -6.8,23.6 Z', '#89a3bd', 1.2, line); }
  if (id === 'khaki') pen(ctx, 'M -0.4,2 L -0.6,21', 'rgba(110,66,24,0.28)', 0.9);
  ctx.restore();
}
// A shoe standing on (0, 0), toe to the right.
function shoe(ctx, id, skin) {
  const sneaker = (body, toe, stripe, high) => {
    paint(ctx, high ? 'M -7,-3 L -6.2,-12.5 L 2.8,-12.5 L 4.4,-8 C 8,-7.4 9.4,-5.4 9.4,-3 Z' : 'M -7.4,-3 L -7,-9.4 L 1.6,-9.4 L 4,-7.4 C 8,-7 9.4,-5.2 9.4,-3 Z', body);
    if (toe) paint(ctx, 'M 4.4,-3 C 4.4,-6 6,-7.2 7.4,-6.6 C 9,-5.8 9.6,-4.6 9.4,-3 Z', toe, 1);
    paint(ctx, 'M -8,-3.4 L 9.8,-3.4 Q 10.6,0.6 8.4,0.6 L -7,0.6 Q -8.8,0.4 -8,-3.4 Z', '#fffaf0', 1.4, lineOf('#e9d9c2'));
    pen(ctx, high ? 'M 0.2,-11 L 3,-10.6 M 0.8,-8.4 L 4,-8' : 'M 0,-8 L 3.4,-7.4 M -1,-6 L 3,-5.4', '#fffaf0', 1.2);
    if (stripe) pen(ctx, 'M -4.6,-7.6 L -2.6,-4.6', stripe, 1.8);
  };
  if (id === 'redsneaks') return sneaker('#c4452f', '#fffaf0', '#fffaf0', false);
  if (id === 'bluesneaks') return sneaker('#f8efe0', '#4f7396', '#4f7396', false);
  if (id === 'hitops') return sneaker('#4a4140', '#fffaf0', null, true);
  if (id === 'sandals') {
    paint(ctx, 'M -7,-1.6 C -7.4,-6.6 -4.4,-7.6 0,-7.2 C 6,-7 9.6,-5 9.4,-1.6 Z', skin);
    pen(ctx, 'M 6.4,-4.6 L 7,-2.4 M 8,-4 L 8.3,-2.2', lineOf(skin), 0.9);
    paint(ctx, 'M -2.6,-7.8 L 2,-7.8 L 5.6,-1.6 L 1,-1.6 Z', '#4a3a33', 1.2);
    paint(ctx, 'M -8,-2.2 L 10,-2.2 Q 10.6,0.6 8.6,0.6 L -7,0.6 Q -8.6,0.4 -8,-2.2 Z', '#8d5a34', 1.4);
    return;
  }
  const c = id === 'brownboots' ? '#9a5f33' : '#433836';
  paint(ctx, 'M -7,-2.6 L -6.4,-12.6 L 3.6,-12.6 L 4.6,-8 C 8.6,-7.6 9.8,-5 9.6,-2.6 Z', c);
  pen(ctx, 'M 1,-10.8 L 4,-10.4 M 1.6,-8.2 L 4.8,-7.8 M 4.4,-6.8 C 3,-5.6 2.8,-4.4 3,-3', id === 'brownboots' ? '#f0c58c' : '#8f7f78', 1.1);
  paint(ctx, 'M -7.6,-3 L 10,-3 Q 10.6,0.6 8.8,0.6 L -6.8,0.6 Q -8.4,0.4 -7.6,-3 Z', shade(c, -0.06), 1.4);
}
// A whole leg hanging from (x, -31): swung by `ang` (walking sideways) or lifted (walking towards or away).
function drawLeg(ctx, L, x, m, lift, ang, toe) {
  ctx.save(); ctx.translate(x, -31 - lift); ctx.rotate(ang);
  if (isShorts(L.bottoms)) paint(ctx, 'M -5.4,6 L 5,6 L 4.8,24 L -5.2,24 Z', L.skinColor);
  ctx.save(); ctx.translate(0, 31); ctx.scale(toe, 1); if (L.shoes === 'sandals') paint(ctx, 'M -4.6,-12 L 4.6,-12 L 4.4,-5 L -4.6,-5 Z', L.skinColor); shoe(ctx, L.shoes, L.skinColor); ctx.restore();
  trouserLeg(ctx, L.bottoms, m);
  ctx.restore();
}

// ——— Tops, waistcoats, aprons, jackets (body from the shoulders at -57 to the hem at -27) ————————————————————
const TORSO = 'M -9,-58 C -14.6,-57.4 -16.4,-53 -16.6,-47 L -17,-29 Q 0,-24.6 17,-29 L 16.6,-47 C 16.4,-53 14.6,-57.4 9,-58 Z';
// c: colour, s: how much of the arm the sleeve covers, cuff: the band at its end.
const TOPS = {
  white: { c: '#fcf4e6', s: 0.56, cuff: '#fffaf1', shirt: true }, cream: { c: '#f7e6c4', s: 0.56, cuff: '#fbeed3', shirt: true, buttons: '#b98a4a' }, red: { c: '#b94a38', s: 0.56, cuff: '#c65a46', shirt: true },
  stripe: { c: '#bfe0c6', s: 0.5, cuff: '#cfe9d3', shirt: true }, tiki: { c: '#2f8076', s: 0.5, shirt: true, buttons: '#f4cd62' },
  ringer: { c: '#fbf0dc', s: 0.44, cuff: '#b94a38', band: '#b94a38' }, martini: { c: '#453a38', s: 0.46, band: '#574a47' }, polo: { c: '#33696b', s: 0.46, cuff: '#285658', polo: true },
  sports: { c: '#3b3f5c', s: 0.48, polo: true }, tank: { c: '#453a38', s: 0 }, wrap: { c: '#463b39', s: 0.6, puff: 2.4, cuff: '#574a47' },
  cop: { c: '#4d6591', s: 0.5, cuff: '#435a84', shirt: true, buttons: '#f0b93a' },
};
function drawTop(ctx, id, back) {
  const T = TOPS[id], line = lineOf(T.c);
  if (id === 'tank') {
    const d = back ? 'M -10,-58 L -5.4,-58.6 C -4,-53 4,-53 5.4,-58.6 L 10,-58 C 9.6,-51 12,-47 16.6,-45 L 17,-29 Q 0,-24.6 -17,-29 L -16.6,-45 C -12,-47 -9.6,-51 -10,-58 Z' : 'M -10,-58 L -5.8,-58.6 C -5,-47 5,-47 5.8,-58.6 L 10,-58 C 9.6,-51 12,-47 16.6,-45 L 17,-29 Q 0,-24.6 -17,-29 L -16.6,-45 C -12,-47 -9.6,-51 -10,-58 Z';
    paint(ctx, d, T.c); return;
  }
  if (id === 'wrap' && !back) {
    paint(ctx, 'M -9,-58 C -14.6,-57.4 -16.4,-53 -16.6,-47 L -17,-29 Q 0,-24.6 17,-29 L 16.6,-47 C 16.4,-53 14.6,-57.4 9,-58 L 6.4,-58 L 0.6,-43.6 L -6.4,-58 Z', T.c);
    pen(ctx, 'M 0.6,-43.6 L -8,-31', line, 1.2);
    paint(ctx, 'M -17,-33.4 Q 0,-29.4 17,-33.4 L 17,-29.4 Q 0,-25.2 -17,-29.4 Z', '#4b2f22', 1.2); paint(ctx, 'M -3,-32.4 L 3,-32.4 L 3,-26.6 L -3,-26.6 Z', BRASS, 1.1); pen(ctx, 'M -0.8,-30.4 L 1.2,-30.4 L 1.2,-28.6 L -0.8,-28.6 Z', '#4b2f22', 0.8);
    return;
  }
  paint(ctx, TORSO, T.c);
  inside(ctx, TORSO, () => {
    if (id === 'stripe') for (let x = -15; x <= 15; x += 4.3) pen(ctx, `M ${x},-60 L ${x * 1.04},-24`, '#8cc3a0', 1.3);
    if (id === 'tiki') { for (const [x, y, r] of back ? [[-8, -48, 5.4], [8, -40, 5.8], [-7, -33, 4.6]] : [[-9.4, -47, 5], [9.6, -42, 5.4], [-8.4, -32, 5.2], [10.4, -30, 3.6]]) { leaf(ctx, x, y, r * 1.7, 2.4, '#7db05c'); leaf(ctx, x, y, r * 1.7, -0.5, '#7db05c'); flower(ctx, x, y, r, '#f6c548', '#d9792a', 0.8); } }
    if (id === 'sports') { pen(ctx, 'M -19,-27.6 Q 0,-23 19,-27.6', '#c4452f', 1.6); }
  });
  if (back) { pen(ctx, 'M -7.4,-57.4 Q 0,-54 7.4,-57.4', line, 1.3); return; }
  if (T.shirt) {
    pen(ctx, 'M 0.4,-51 L 0.4,-26.6', line, 1); for (const y of [-46.5, -40, -33.5]) dot(ctx, 2.6, y, 0.95, T.buttons || lineOf(T.c));
    paint(ctx, 'M -7.6,-58.6 L -0.2,-52 L -4.6,-47.6 L -10,-54.6 Z', shade(T.c, 0.025), 1.4, line); paint(ctx, 'M 7.6,-58.6 L 1,-52 L 5.4,-47.6 L 10,-54.6 Z', shade(T.c, 0.025), 1.4, line);
    if (id === 'red' || id === 'cop') paint(ctx, 'M 6,-44.6 L 12.6,-44.6 L 12.4,-39 L 9.2,-37.4 L 6.2,-39 Z', shade(T.c, 0.02), 1, line);
  } else if (T.polo) {
    pen(ctx, 'M 0.4,-52 L 0.4,-43', line, 1.2); for (const y of [-49, -45.4]) dot(ctx, 0.4, y, 0.9, '#f4e6cc');
    paint(ctx, 'M -7.6,-58.6 L 0,-52.4 L -5,-49.4 L -10,-55 Z', shade(T.c, 0.04), 1.3, line); paint(ctx, 'M 7.6,-58.6 L 0.8,-52.4 L 5.8,-49.4 L 10,-55 Z', shade(T.c, 0.04), 1.3, line);
    beerMug(ctx, 9.2, -42.6, 0.92);
  } else {
    pen(ctx, 'M -7.6,-57.8 C -5,-50.4 5,-50.4 7.6,-57.8', line, 4); pen(ctx, 'M -7.6,-57.8 C -5,-50.4 5,-50.4 7.6,-57.8', T.band, 2.2);
    if (id === 'martini') { pen(ctx, 'M 0.6,-39 L 0.6,-33.4 M -2.6,-33 L 3.8,-33', '#fbf0dc', 1.2); paint(ctx, 'M -5.4,-45.6 L 6.6,-45.6 L 0.6,-38.6 Z', '#f2737b', 1.1, '#fbf0dc'); pen(ctx, 'M 2.6,-42 L 6.4,-48', '#fbf0dc', 0.8); dot(ctx, 3.4, -43.4, 1.2, '#9ec05a'); }
  }
}
const VEST = 'M -10.6,-58 L -5.4,-58.4 L 0.4,-43.4 L 5.8,-58.4 L 10.6,-58 C 10.2,-51.6 12,-47.4 15.4,-45 L 16.6,-28.6 L 6,-24.4 L 0.4,-27.6 L -5.4,-24.4 L -16.6,-28.6 L -15.4,-45 C -12,-47.4 -10.2,-51.6 -10.6,-58 Z';
const VEST_BACK = 'M -10.6,-58 Q 0,-55 10.6,-58 C 10.2,-51.6 12,-47.4 15.4,-45 L 16.6,-28.6 Q 0,-24.2 -16.6,-28.6 L -15.4,-45 C -12,-47.4 -10.2,-51.6 -10.6,-58 Z';
function drawVest(ctx, id, back) {
  if (id === 'none') return;
  if (id === 'braces') {
    const c = '#6d4429';
    for (const d of back ? ['M -8.4,-57.4 L 6.6,-29', 'M 8.4,-57.4 L -6.6,-29'] : ['M -9.6,-57 L -9.8,-31', 'M 9.8,-57 L 10,-31']) { pen(ctx, d, lineOf(c), 4.8); pen(ctx, d, c, 3); }
    for (const x of back ? [-6.6, 6.6] : [-9.8, 10]) paint(ctx, `M ${x - 2.4},-32.6 L ${x + 2.4},-32.6 L ${x + 2.4},-28.4 L ${x - 2.4},-28.4 Z`, BRASS, 1.1);
    return;
  }
  const c = { black: '#453a38', tweed: '#8d6748', cream: '#f4e2bd' }[id], d = back ? VEST_BACK : VEST, line = lineOf(c);
  paint(ctx, d, c);
  if (id === 'tweed') inside(ctx, d, () => { for (let i = -5; i < 6; i++) { pen(ctx, `M ${i * 4 - 14},-60 L ${i * 4 + 14},-22`, 'rgba(60,34,16,0.28)', 0.8); pen(ctx, `M ${i * 4 + 14},-60 L ${i * 4 - 14},-22`, 'rgba(60,34,16,0.28)', 0.8); } });
  if (back) { pen(ctx, 'M -9,-37 L 9,-37', line, 1.2); paint(ctx, 'M -2.2,-39 L 2.2,-39 L 2.2,-35 L -2.2,-35 Z', BRASS, 0.9); return; }
  pen(ctx, 'M 0.4,-43 L 0.4,-28', line, 1.1); pen(ctx, 'M -12.6,-35 L -6.4,-34 M 7.2,-34 L 13.4,-35', line, 1.1);
  for (const y of [-39.6, -34.4, -29.6]) paint(ctx, disc(3, y, 1.45), id === 'cream' ? '#c08a43' : BRASS, 0.7);
}
const APRONS = { denim: ['#54708f', '#3d5570', '#54708f'], leather: ['#9c623a', '#7c4a29', '#7c4a29'], olive: ['#7d7f4c', '#63653a', '#63653a'] };
function drawApron(ctx, id, back) {
  if (id === 'none') return;
  const [c, dark, strap] = APRONS[id], line = lineOf(c);
  const band = (d, w = 3) => { pen(ctx, d, line, w + 1.8); pen(ctx, d, strap, w); };
  if (back) {
    band('M -9.4,-57 L 8.6,-34'); band('M 9.4,-57 L -8.6,-34'); band('M -16.6,-34 Q 0,-30.6 16.6,-34', 2.6);
    paint(ctx, 'M 0,-32.6 C -4,-38 -9,-36 -8,-32.4 C -7,-29.4 -3,-30.6 0,-32.6 Z', strap, 1.2); paint(ctx, 'M 0,-32.6 C 4,-38 9,-36 8,-32.4 C 7,-29.4 3,-30.6 0,-32.6 Z', strap, 1.2); band('M -0.6,-31.6 L -3.6,-23.6', 1.6); band('M 0.6,-31.6 L 3.6,-22.6', 1.6);
    return;
  }
  band('M -7.6,-49 L -9.4,-57.4', 2.8); band('M 8.4,-49 L 10,-57.4', 2.8);
  paint(ctx, 'M -9.4,-50 Q 0.4,-47.6 10.2,-50 L 11.4,-39.6 C 13,-37.6 15,-36.8 17.2,-36.4 L 18,-13.6 Q 0.4,-9.6 -17.4,-13.6 L -17,-36.4 C -14.8,-36.8 -12,-37.6 -10.8,-39.6 Z', c);
  pen(ctx, 'M -8,-47.6 Q 0.4,-45.4 8.8,-47.6', id === 'denim' ? 'rgba(255,214,140,0.7)' : 'rgba(255,232,196,0.4)', 0.8);
  dot(ctx, -7.4, -48.4, 1.2, BRASS); dot(ctx, 8.2, -48.4, 1.2, BRASS);
  if (id !== 'leather') { for (const [x, col] of [[2.4, '#fbeed3'], [5.2, '#e08a3c'], [8, '#fbeed3']]) paint(ctx, `M ${x - 1.1},-42 L ${x + 1.1},-42 L ${x + 1.1},-33 L ${x - 1.1},-33 Z`, col, 0.8); }
  paint(ctx, id === 'leather' ? 'M -6,-43.4 L 7,-43.4 L 6.6,-35.4 Q 0.4,-33.8 -5.6,-35.4 Z' : 'M 0,-37 L 10.6,-37 L 10.2,-29.8 Q 5.4,-28.6 0.4,-29.8 Z', shade(c, 0.03), 1.1, line);
  paint(ctx, 'M -12.4,-28.6 L 13,-28.6 L 12.6,-19 Q 0.4,-16.6 -12,-19 Z', shade(c, 0.03), 1.1, line); pen(ctx, 'M 0.4,-28.4 L 0.4,-18', line, 1);
}
const JACKETS = { leather: { c: '#463c3b', lining: '#5a4b48', s: 0.66, cuff: '#352c2b' }, red: { c: '#c55744', lining: '#a8432f', s: 0.66, cuff: '#d66a54' }, sherpa: { c: '#7a7c4b', lining: '#f3e0b8', s: 0.66, cuff: '#63653a' } };
const JACKET_L = 'M -9,-59 C -15.4,-58 -17.6,-53 -17.8,-47 L -18.8,-26.4 Q -13,-24 -7.4,-24.4 L -5.4,-43 L -5.6,-58.6 Z', JACKET_R = 'M 9.4,-59 C 15.4,-58 17.6,-53 17.8,-47 L 18.8,-26.4 Q 13.6,-24 8.6,-24.4 L 6.4,-43 L 6.4,-58.6 Z';
function drawJacket(ctx, id, back) {
  if (id === 'none') return;
  const J = JACKETS[id], line = lineOf(J.c);
  if (back) {
    paint(ctx, 'M -9,-59 C -15.4,-58 -17.6,-53 -17.8,-47 L -18.8,-26.4 Q 0,-21.6 18.8,-26.4 L 17.8,-47 C 17.6,-53 15.4,-58 9,-59 Z', J.c); pen(ctx, 'M -17.6,-31 Q 0,-26.4 17.6,-31', line, 1.2);
    if (id === 'sherpa') cloud(ctx, [[-9, -57, 3.6], [-3, -56, 3.8], [3, -56, 3.8], [9, -57, 3.6]], J.lining, 1.2);
    return;
  }
  paint(ctx, JACKET_L, J.c); paint(ctx, JACKET_R, J.c);
  if (id === 'sherpa') { cloud(ctx, [[-10.4, -56.6, 3.4], [-7.4, -52.4, 3.4], [-6.6, -47.4, 3]], J.lining, 1.2); cloud(ctx, [[11, -56.6, 3.4], [8.2, -52.4, 3.4], [7.4, -47.4, 3]], J.lining, 1.2); }
  else { paint(ctx, 'M -9.6,-59 L -5.6,-57 L -5.6,-46 L -11.6,-51 Z', shade(J.c, 0.04), 1.2, line); paint(ctx, 'M 10,-59 L 6.4,-57 L 6.4,-46 L 12.4,-51 Z', shade(J.c, 0.04), 1.2, line); }
  if (id === 'leather') { for (const [x, y] of [[-8.6, -54], [9.4, -54], [-8, -40], [9, -40], [-9, -28], [10.2, -28]]) dot(ctx, x, y, 1.05, '#efe6da'); pen(ctx, 'M 12,-41 L 15,-35 M -15.6,-35 L -12,-41', '#b9aea6', 1.1); }
  else { pen(ctx, 'M -15.6,-35.6 L -10.4,-36.6 M 11.4,-36.6 L 16.6,-35.6', line, 1.3); }
}
// The barback's work vest, over whatever they are wearing.
function drawWorkVest(ctx, back) {
  const c = '#f2bb45';
  if (back) paint(ctx, VEST_BACK, c); else { paint(ctx, 'M -10.8,-58 L -5.6,-58.4 L -3.4,-44 L -4,-25.6 L -17,-28.6 L -15.6,-45 C -12,-47.4 -10.4,-51.6 -10.8,-58 Z', c); paint(ctx, 'M 11.2,-58 L 6.2,-58.4 L 4.2,-44 L 4.8,-25.6 L 17,-28.6 L 15.6,-45 C 12.2,-47.4 10.8,-51.6 11.2,-58 Z', c); }
  for (const y of [-41, -33.4]) { if (back) pen(ctx, `M -15.4,${y} Q 0,${y + 2.4} 15.4,${y}`, '#fff4dc', 2.6); else { pen(ctx, `M -14.8,${y} L -5,${y + 1.4}`, '#fff4dc', 2.6); pen(ctx, `M 5.6,${y + 1.4} L 14.8,${y}`, '#fff4dc', 2.6); } }
}

// ——— Things at the neck and hip ——————————————————————————————————————————
function drawNeckwear(ctx, id) {
  if (id === 'redbow' || id === 'blackbow') {
    const c = id === 'redbow' ? '#c4402f' : '#453a38';
    paint(ctx, 'M 0.4,-51.6 C -3,-56.6 -8.4,-57 -8.8,-55.4 C -9.6,-52.6 -9.4,-49.4 -8.4,-47.6 C -7.4,-46.6 -3,-48 0.4,-51.6 Z', c, 1.5); paint(ctx, 'M 0.4,-51.6 C 3.8,-56.6 9.2,-57 9.6,-55.4 C 10.4,-52.6 10.2,-49.4 9.2,-47.6 C 8.2,-46.6 3.8,-48 0.4,-51.6 Z', c, 1.5);
    paint(ctx, disc(0.4, -51.6, 2.3, 2.7), shade(c, 0.05), 1.3); pen(ctx, 'M -4,-52.6 L -6.4,-53.4 M 4.8,-52.6 L 7.2,-53.4', lineOf(c), 0.9);
  } else if (id === 'tie' || id === 'greentie') {
    const c = id === 'tie' ? '#77716f' : '#6f8a4a', d = 'M -1.8,-49.6 L 2.6,-49.6 L 4.6,-35 L 0.4,-30.6 L -3.8,-35 Z';
    paint(ctx, d, c, 1.4); if (id === 'greentie') inside(ctx, d, () => { for (let y = -50; y < -28; y += 4.4) pen(ctx, `M -6,${y + 3} L 7,${y - 3}`, '#a9bd6a', 1.5); });
    paint(ctx, 'M -3.4,-54 L 4.2,-54 L 2.8,-49 L -2,-49 Z', c, 1.4);
  }
}
function drawNecklace(ctx, id, skin) {
  if (id === 'pendant') { pen(ctx, 'M -6.6,-56 C -4,-49.6 4.6,-49.6 7.2,-56', lineOf(BRASS), 2.2); pen(ctx, 'M -6.6,-56 C -4,-49.6 4.6,-49.6 7.2,-56', BRASS, 1.1); paint(ctx, disc(0.4, -48.6, 2.1, 2.5), BRASS, 1); }
  if (id === 'beads') for (const [x, y] of [[-9, -54.6], [-7, -51], [-3.8, -48.6], [0.2, -47.8], [4.2, -48.6], [7.4, -51], [9.6, -54.6]]) paint(ctx, disc(x, y, 2.4), BRASS, 1.1);
  if (id === 'choker') { pen(ctx, 'M -6.4,-55.2 Q 0.4,-51.8 7.2,-55.2', '#33241f', 2.8); dot(ctx, 0.4, -52.6, 1.5, BRASS); }
}
function drawTool(ctx, id, back) {
  if (id === 'none') return;
  ctx.save(); if (back) ctx.scale(-1, 1);
  if (id === 'towel') { paint(ctx, 'M -15,-31.6 C -13,-34 -7.4,-34 -6,-31.4 L -5.6,-14.4 Q -10.6,-11.6 -16.4,-14 Z', '#fdf6e8', 1.5); pen(ctx, 'M -10.6,-31 L -10.8,-14.6', '#d8c4a4', 0.9); pen(ctx, 'M -15.8,-18.6 L -6,-19 M -15.9,-16.6 L -6,-17', '#d4604a', 1); }
  if (id === 'shaker') { paint(ctx, 'M -15,-29 L -6,-29 L -7,-13.6 Q -10.6,-12.2 -14.2,-13.6 Z', SILVER, 1.4); paint(ctx, 'M -15.4,-29 C -15,-33.6 -12.8,-35 -12.6,-36.4 L -8.4,-36.4 C -8.2,-35 -6,-33.6 -5.6,-29 Z', '#d6d0c8', 1.4); paint(ctx, 'M -12.4,-36.4 L -12,-40 L -9,-40 L -8.6,-36.4 Z', SILVER, 1.3); pen(ctx, 'M -12.8,-26 L -12.2,-16.6', '#f2ede6', 1.6); }
  if (id === 'jigger') { paint(ctx, 'M -15,-31 L -6.4,-31 L -9.4,-24.6 L -12,-24.6 Z', SILVER, 1.3); paint(ctx, 'M -12,-24.6 L -9.4,-24.6 L -7,-17 L -14.4,-17 Z', '#d6d0c8', 1.3); pen(ctx, 'M -13,-29.4 L -11.2,-25.8', '#f2ede6', 1.2); }
  if (id === 'opener') { ctx.translate(-10.6, -23); ctx.rotate(0.2); paint(ctx, 'M -3,-10 Q 0,-12.4 3,-10 L 2.6,8 Q 0,11 -2.6,8 Z', SILVER, 1.3); paint(ctx, disc(0, -7.6, 1.5), '#8d7f76', 0.8); paint(ctx, disc(0, 6.4, 1.3), '#8d7f76', 0.8); }
  if (id === 'chain') { pen(ctx, 'M 5,-28 C 6,-18 14,-18 16,-27', lineOf(SILVER), 2.6); ctx.setLineDash([1.6, 1.4]); pen(ctx, 'M 5,-28 C 6,-18 14,-18 16,-27', '#e6e0d8', 1.5); ctx.setLineDash([]); }
  ctx.restore();
}

// ——— Arms —————————————————————————————————————————————————————————
const ARM_W = 10;
function armPoints(ax, ay, bx, by, bend) {
  const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, cx = (ax + bx) / 2 - dy / l * bend * 2, cy = (ay + by) / 2 + dx / l * bend * 2, out = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16, u = 1 - t; out.push([u * u * ax + 2 * u * t * cx + t * t * bx, u * u * ay + 2 * u * t * cy + t * t * by]); }
  return out;
}
// Which way an elbow bends so it looks natural: out and down from the front, back and down from the side.
function elbowBend(ax, ay, bx, by, mag, side) {
  const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, px = -dy / l, py = dx / l;
  const score = s => { const ex = (ax + bx) / 2 + px * mag * s, ey = (ay + by) / 2 + py * mag * s; return side ? ey - ex * 1.5 : Math.abs(ex) + ey * 0.3; };
  return score(1) >= score(-1) ? mag : -mag;
}
function tube(ctx, pts, t0, t1, w, color, cap) {
  const n = pts.length - 1, at = t => { const f = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; };
  ctx.beginPath(); ctx.moveTo(...at(t0)); for (let i = 0; i <= n; i++) if (i / n > t0 && i / n < t1) ctx.lineTo(...pts[i]); ctx.lineTo(...at(t1));
  ctx.lineCap = cap; ctx.lineJoin = 'round'; ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
  return at;
}
function drawArm(ctx, L, pts, which) {
  const skin = L.skinColor, line = lineOf(skin), J = JACKETS[L.jacket], T = J || TOPS[L.top];
  tube(ctx, pts, 0, 1, ARM_W + LW, line, 'round'); tube(ctx, pts, 0, 1, ARM_W - LW, shade(skin, -0.055), 'round');
  ctx.save(); ctx.translate(-0.7, -0.6); const at = tube(ctx, pts, 0, 1, ARM_W - LW - 1.8, skin, 'round'); ctx.restore();
  const [hx, hy] = at(1), [ex, ey] = at(0.86), a = Math.atan2(hy - ey, hx - ex);
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(a); pen(ctx, which ? 'M 1.4,2.8 C -0.8,2.4 -1.6,0.8 -1.4,-0.4' : 'M 1.4,-2.8 C -0.8,-2.4 -1.6,-0.8 -1.4,0.4', line, 1.1); ctx.restore();   // thumb
  if (L.tattoo === 'rose' || L.tattoo === 'vine') {
    const [x0, y0] = at(0.4), [x1, y1] = at(0.74), g = '#5f7a45';
    ctx.strokeStyle = g; ctx.lineWidth = 0.9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    for (const t of [0.44, 0.56, 0.68]) { const [x, y] = at(t); leaf(ctx, x, y, 3.8, 0.5, g); leaf(ctx, x, y, 3.8, 2.6, g); }
    if (L.tattoo === 'rose') { const [x, y] = at(which ? 0.62 : 0.4); paint(ctx, disc(x, y, 2.7), '#d2543f', 0.8); pen(ctx, `M ${(x - 1).toFixed(1)},${y.toFixed(1)} q 1,-1.6 2,0`, '#7a2418', 0.7); }
  } else if (L.tattoo === 'anchor' && !which) { const [x, y] = at(0.62); ctx.save(); ctx.translate(x, y); pen(ctx, 'M 0,-3 L 0,3 M -2,-1.2 L 2,-1.2 M -2.8,1 Q 0,5 2.8,1', '#46617e', 1.2); ctx.restore(); }
  if (L.watch !== 'none' && !which) {
    const [x, y] = at(0.8), [x2, y2] = at(0.86), b = Math.atan2(y2 - y, x2 - x), c = L.watch === 'gold' ? BRASS : SILVER;
    ctx.save(); ctx.translate(x, y); ctx.rotate(b); paint(ctx, 'M -1.9,-5.2 L 1.9,-5.2 L 1.9,5.2 L -1.9,5.2 Z', L.watch === 'gold' ? '#8d5a34' : '#5b524f', 1.1); paint(ctx, disc(0, 0, 3.4), c, 1.1); dot(ctx, 0, 0, 2, '#fff8ea'); pen(ctx, 'M 0,0 L 0,-1.4 M 0,0 L 1,0.4', '#4a2b1a', 0.6); ctx.restore();
  }
  if (!T || !T.s) return;
  const w = ARM_W + 1.6 + (T.puff || 0), sl = lineOf(T.c), end = T.s;
  dot(ctx, pts[0][0], pts[0][1], (w + LW) / 2, sl); tube(ctx, pts, 0, end + 0.035, w + LW, sl, 'butt');
  dot(ctx, pts[0][0], pts[0][1], (w - LW) / 2, shade(T.c, -0.045)); tube(ctx, pts, 0, end - 0.02, w - LW, shade(T.c, -0.045), 'butt');
  ctx.save(); ctx.translate(-0.8, -0.6); dot(ctx, pts[0][0], pts[0][1], (w - LW) / 2 - 0.9, T.c); tube(ctx, pts, 0, end - 0.02, w - LW - 1.8, T.c, 'butt'); ctx.restore();
  const id = J ? '' : L.top;
  if (id === 'stripe') { ctx.save(); ctx.translate(-2, 0); tube(ctx, pts, 0.05, end - 0.12, 1.2, '#8cc3a0', 'butt'); ctx.translate(4, 0); tube(ctx, pts, 0.05, end - 0.12, 1.2, '#8cc3a0', 'butt'); ctx.restore(); }
  if (id === 'tiki') { const [x, y] = at(0.24); flower(ctx, x, y, 3.6, '#f6c548', '#d9792a', 0.7); }
  if (T.cuff) { tube(ctx, pts, end - 0.17, end + 0.045, w + 1 + LW, lineOf(T.cuff), 'butt'); tube(ctx, pts, end - 0.13, end + 0.005, w + 1 - LW, T.cuff, 'butt'); }
  if (id === 'sports') { tube(ctx, pts, end - 0.17, end - 0.03, w - LW + 0.6, '#fbf0dc', 'butt'); tube(ctx, pts, end - 0.13, end - 0.07, w - LW + 0.6, '#c4452f', 'butt'); }
}

// ——— Hair (from the middle of the head) —————————————————————————————————————
const HEAD = 'M -20.8,-6 C -20.4,-16 -11,-19.6 1,-19.6 C 14,-19.6 22,-14 22.4,-3 C 22.8,7 20,15.4 11,18 C 3,20 -8,19.6 -14,16.4 C -20,13 -21.2,4 -20.8,-6 Z';
const HAIR = {
  curly: { puffs: [[-20.4, -1, 5], [-21.4, -8.4, 5.4], [-17.4, -15.4, 6], [-9.6, -20.4, 6.4], [0, -22, 6.6], [9.8, -20.6, 6.4], [17.8, -15.6, 6], [21.6, -8.6, 5], [-10, -12.6, 5.4], [0, -13.6, 5.4], [10, -12.8, 5.2]], curl: [[-16, -14, 3, 3], [-7, -19, 3.4, 3.4], [4, -20, 3.4, 3.8], [14, -15.4, 3, 4], [-4, -13, 2.8, 0.4], [7, -13, 2.8, 0.6]] },
  softcurls: { puffs: [[-20.8, 2.6, 5.4], [-23, -5.6, 6.2], [-20, -14.4, 7], [-11.6, -21, 7.4], [0, -23.4, 7.6], [11.6, -20.8, 7.2], [19.8, -14, 6.4], [22.4, -6, 5], [-9.6, -13.4, 5.6], [1.6, -14.4, 5.6], [11, -13.4, 5]], curl: [[-18.4, -13, 3.8, 3], [-8.4, -19.6, 4, 3.4], [4, -21, 4, 3.9], [15, -15, 3.4, 4.2], [-20.6, -3.4, 3, 2.4]] },
  afro: { back: [[-23, 6, 9], [-28, -5, 10], [-26, -17, 10.6], [-16, -27, 11], [-2, -31.4, 11.4], [13, -28, 11], [25, -18, 10.4], [28.6, -6, 9.4], [25, 5, 8]], puffs: [[-19.6, -7, 5], [-15, -14, 6], [-6, -17.4, 6.2], [4, -17.8, 6.2], [13.4, -15, 6], [20, -8, 4.8]], curl: [[-25, -15, 5, 2.8], [-14, -26, 5, 3.2], [2, -30, 5, 3.6], [17, -25, 5, 4], [26, -12, 4.4, 4.4], [-25, -2, 4, 2.4]] },
  swept: { cap: 'M -21.6,0.4 C -27.4,-3.4 -27,-10 -23.4,-12.6 C -22,-22 -10,-26.4 1,-25.6 C 8,-27.6 12,-26 13.4,-24 C 21,-21.6 26,-12 22.6,-1 C 20.6,-3 20,-6.6 19.4,-9 C 15,-6.8 9.4,-7 5.4,-9.4 C 0.4,-5.6 -7.6,-5 -12.6,-7.6 C -14.6,-4.4 -17.6,-1.6 -21.6,0.4 Z', lines: 'M -14,-9.4 C -7,-10 -1,-14 3,-19 M 5.4,-10 C 10,-12 13,-15.4 14,-19.6' },
  topknot: { bun: [[0, -31, 7.6], [-6, -27, 4.6], [6, -27, 4.6]], cap: 'M -21.8,1.6 C -24.6,-15.4 -14,-25 1,-25 C 16,-25 26,-15.4 22.8,0.6 C 21,-3 20,-5.4 18.4,-8 C 10,-6.6 2,-8.4 -2.4,-13 C -6,-8.6 -13,-6 -18.4,-6 C -19.6,-4 -20.6,-1.4 -21.8,1.6 Z', lines: 'M -2.4,-13.4 C 0,-17 1.6,-20 1.6,-23.6 M -14,-9 C -10,-12 -7,-16 -6,-20', twist: true },
  bun: { bun: [[-5, -28.4, 7.4]], cap: 'M -21.6,1 C -24.4,-15 -14.6,-24.4 0.6,-24.4 C 16,-24.4 25.4,-15.4 22.8,0.4 C 21.4,-5 17.6,-9.6 10.6,-11.6 C 4,-13.2 -5,-13 -11.6,-11 C -17,-9 -20.2,-4.6 -21.6,1 Z', lines: 'M -13,-13 C -11,-17.6 -8.6,-20.6 -5.6,-22.6 M 9,-13.4 C 5,-17 1,-20.6 -2.6,-22.6', twist: true },
  messybun: { bun: [[-8, -30.6, 8], [-15.4, -25.6, 5.6], [0.6, -28.6, 5.6], [-3, -35.4, 4.6]], back: [[-24, -2, 4.6], [-25.4, 5, 3.6], [-24, 11, 3]], cap: 'M -21,3 C -25.6,-1 -25.6,-15 -15,-21.4 C -5,-27.6 12,-26.4 19.4,-18.6 C 25,-13 24.4,-4 23.4,0 C 26,6 26.6,11 22.8,16.4 C 20.4,18 18.8,16 20,14 C 21.4,9 19.2,3.6 18.6,-3 C 18,-8 15,-11.4 10,-13.4 C 4,-5 -7,-2.4 -14.4,-4 C -15.4,3 -14.4,9 -15.4,14.4 C -17,19 -20.6,17.4 -20.6,14 C -20,10 -20,6.4 -21,3 Z', lines: 'M -14,-6 C -4,-7.4 4,-12 8.4,-18 M -18,-4 C -17,-12 -10,-18.6 -3,-20.6', twist: true },
  sidewave: { back: 'M -8,-20 C -28,-20 -28,-4 -30,2 C -35,8 -31,14 -32.6,20 C -33.6,28 -24,31.4 -18.6,26.4 C -13,25.6 -12,18 -14,13 L 12,8 L 14,-14 Z', cap: 'M 22.6,1 C 25.6,-14 16,-25.6 0.6,-25.6 C -16,-25.8 -25.6,-15 -23.4,2 C -24.4,9 -29,13 -27,20 C -22,22 -17.6,17 -17,10 C -14,1 -7,-9 4,-13.6 C 11,-13 18,-9 22.6,1 Z', lines: 'M -20,4 C -16,-7 -7,-15 3,-18.6 M -23,15 C -20,13 -19,9.6 -18.6,6' },
  longsweep: { back: 'M -6,-22 C -26,-22 -30,-8 -30,-1 C -36,5 -32.6,12 -34.6,18 C -37,27 -28,34 -20,30 C -12,31 -9,22 -12,15 L 10,8 L 12,-14 Z', cap: 'M 17,-13.4 C 14,-24 4,-27.6 -4,-26.4 C -20,-26 -27.6,-13 -25,2 C -30,8 -26,13 -29,20 C -23.6,24.6 -17,19 -18,11 C -16,0 -8,-5 0,-8 C 8,-11 14,-11.4 17,-13.4 Z', lines: 'M -21,6 C -18,-6 -9,-14 3,-17.6 M -25,17 C -22,14.4 -21.6,10 -21.4,6', fade: true },
  wavybob: { back: 'M -10,-22 C -30,-20 -31,-6 -29,0 C -35,6 -33,14 -29,17 C -29,23 -20,24.6 -15,20 L 15,20 C 22,24 31,21 29.6,15 C 34,11 34,3 28.6,-1 C 31,-14 24,-21 10,-23 Z', cap: 'M -21.6,6 C -28.6,0 -27.6,-14 -19,-20.4 C -13,-28.6 -1,-30.4 7,-27 C 19,-28 28.6,-14 24,1.6 C 23.4,4.6 22.6,6 21.6,7 C 21.6,-1 19,-6.6 12.4,-10.6 C 4.6,-10.4 -3,-13 -6.4,-17 C -8.4,-8 -16,-2 -21.6,6 Z', lines: 'M -20,0 C -18,-9 -12,-13 -8,-20 M 12,-13 C 6,-16 2,-20 1,-24.6 M 21,-3 C 20,-10 17,-15 12,-19' },
  bangs: { back: 'M -16,-20 C -28,-14 -27,4 -26,12 C -25,17 -18,18 -14,16 L 15,16 C 20,18 26,16 26,11 C 27,2 27,-14 16,-20 Z', cap: 'M -24,9 C -28,-14 -17,-26 0.6,-26 C 18,-26 28,-14 24.6,8 C 22,8 20.6,4 20.4,-1.6 C 14,-0.6 9,-1.8 6,-4.4 C 0,-1 -8,-1 -12,-3.6 C -14.6,-1.8 -17.4,-1 -19.4,-1 C -19.6,4 -21,8 -24,9 Z', lines: 'M 6,-5 C 8,-9 9,-13 8.6,-18 M -12,-4.4 C -10,-8 -9,-12 -9.4,-17 M -1,-3.6 C 0,-7 0.4,-10 0,-13' },
  longwavy: { back: 'M -10,-22 C -28,-20 -29,-6 -28,2 C -33,8 -28,14 -31,21 C -31,29 -22,31 -16,27 L 17,26 C 24,30 32,26 30.6,19 C 28,13 32.6,7 28,1 C 30,-12 24,-21 10,-23 Z', cap: 'M -22,8 C -28.4,-13 -16,-26.4 0.6,-26 C 18,-26.4 28,-13 23.6,7 C 21.6,3 20.8,-4 16.6,-9.6 C 9,-9.6 0,-13 -3.6,-17.6 C -7,-10 -13,-6.4 -17.6,-5 C -19.4,-1 -20.4,4 -22,8 Z', lines: 'M -20,-1 C -16,-7 -9,-11 -5,-19 M 17.6,-11 C 12,-14 7,-18 5,-23' },
  locs: { back: 'locs', cap: 'M -21.6,1 C -25,-15 -14,-25.4 1,-25.4 C 16,-25.4 26,-15.4 23,0 C 20,-5.6 18.6,-10 15,-12 C 11,-9 6.6,-10 4,-13 C 0.6,-9.6 -4.6,-9.6 -7.4,-12.6 C -10,-9 -14,-7.6 -17,-8.4 C -19,-6 -20.6,-2.6 -21.6,1 Z', lines: 'M -7.4,-13.4 C -7,-17 -5,-20.6 -2,-23 M 4,-13.8 C 4,-17.4 4.6,-20.6 6.4,-22.6 M 15,-12.8 C 15,-16 14.4,-18.6 13,-20.6 M -17,-9.4 C -16,-14 -13,-17.6 -9.6,-20.4', locs: true },
  short: { cap: 'M -21.4,3 C -23,2 -23.6,-6 -22.6,-9 C -21,-19 -12,-24.4 1,-24.4 C 15,-24.4 24,-17.6 23.6,-5 C 23.6,-2 23.4,0 22.8,1.4 C 21.4,-2 21.4,-7 18.8,-10.6 C 11,-13.2 -5,-13 -12.4,-10.4 C -15.6,-8 -16.4,-4.4 -16.6,1.4 C -18,3.4 -20,4 -21.4,3 Z', lines: 'M -6,-16.6 C -2,-18.6 3,-19 7,-18.4' },
  ponytail: { back: 'M -10,-20 C -24,-24 -34,-16 -34,-6 C -34,4 -38,10 -33,18 C -28,17 -22,10 -21.6,0 C -21,-6 -18,-8 -14,-8 Z', cap: 'M -21.6,1 C -24.4,-15 -14.6,-24.8 0.6,-24.8 C 16,-24.8 25.4,-15.4 22.8,0.4 C 21.4,-4 19,-7.4 15.6,-9 C 6,-7 -4,-8.6 -10,-13 C -14,-10 -19,-6 -21.6,1 Z', lines: 'M -10,-13.4 C -5,-15 0,-19 2,-23', tie: [-20.6, -15.6] },
  braids: { back: 'braids', cap: 'M -21.8,2 C -24.6,-15.4 -14,-25 1,-25 C 16,-25 26,-15.4 22.8,1 C 21,-5 17,-9.6 10,-10.4 C 5,-11 2,-14 1,-17 C -1,-13 -6,-10.4 -11,-9.6 C -17,-8 -20,-4 -21.8,2 Z', lines: 'M 1,-17 L 1,-24', braids: true },
  spacebuns: { bun: [[-17, -23, 7.6], [18, -23, 7.6]], cap: 'M -21.8,2 C -24.6,-15.4 -14,-25 1,-25 C 16,-25 26,-15.4 22.8,1 C 21,-5 17,-9.6 10,-10.4 C 5,-11 2,-14 1,-17 C -1,-13 -6,-10.4 -11,-9.6 C -17,-8 -20,-4 -21.8,2 Z', lines: 'M 1,-17 L 1,-24', twist: true },
  horseshoe: { puffs: [[-20.6, -3.6, 5], [-20.4, 2.6, 4.4], [-18.6, -9, 3.4]], puffs2: [[22, -4, 4], [21.6, 1, 3.4]], bald: true }, bald: { bald: true },
};
const HATS = new Set(['flatcap', 'trucker', 'fedora', 'beanie', 'bucket', 'cowboy', 'police', 'cap']);
const strand = (ctx, d, c, w = 4) => { pen(ctx, d, lineOf(c), w + LW); pen(ctx, d, c, w - LW + 0.4); };
const BRAID = (ctx, x, c) => { for (let k = 0; k < 5; k++) paint(ctx, disc(x + (k % 2 ? 0.8 : -0.8), 8 + k * 6, 4, 3.8), c, 1.4); paint(ctx, disc(x, 38, 2.4, 3.4), c, 1.3); paint(ctx, disc(x, 34.6, 2.6, 1.5), '#c4452f', 1); };

function hairBehind(ctx, L, c, hat, back) {
  const h = HAIR[L.hairStyle];
  if (h.locs) { for (const d of ['M -21,-6 C -26,2 -25,12 -26,22', 'M -17,-4 C -20,6 -19.6,16 -20.6,27', 'M 22,-6 C 26,2 25,10 26,19', 'M 18,-4 C 21,6 20,14 21,24']) strand(ctx, d, c, 5.4); if (back) for (const x of [-13, -6.6, 0, 6.6, 13]) strand(ctx, `M ${x},-6 C ${x * 1.1},6 ${x},16 ${x * 1.06},${26 - Math.abs(x) * 0.2}`, c, 5.6); return; }
  if (h.braids) { BRAID(ctx, -20, c); BRAID(ctx, 21, c); return; }
  if (Array.isArray(h.back)) cloud(ctx, hat ? h.back.filter(p => p[1] > -12) : h.back, c); else if (h.back) paint(ctx, h.back, c);
}
function hairTop(ctx, L, c, hat, back) {
  const h = HAIR[L.hairStyle], line = lineOf(c);
  if (h.bald && !back) pen(ctx, 'M -6,-15 C -3,-16.6 1,-17 4,-16.8', 'rgba(255,248,230,0.6)', 2);
  ctx.save();
  if (hat) { ctx.beginPath(); ctx.rect(-60, -9.4, 120, 90); ctx.clip(); }
  if (h.bun && !hat) { cloud(ctx, h.bun, c); if (h.twist) curls(ctx, h.bun.map(([x, y, r]) => [x, y, r * 0.55, 3.4]), c); }
  if (back) {
    if (!h.bald) paint(ctx, 'M -21.8,-4 C -22,-19 -12,-25 0.8,-25 C 14,-25 23.6,-19 23.4,-4 C 23.4,8 20,16.6 11,18.4 C 3,20 -8,20 -13,17.6 C -20,14 -21.8,6 -21.8,-4 Z', c);
    else if (L.hairStyle === 'horseshoe') paint(ctx, 'M -21,-1 C -10,3 12,3 22.6,-1 C 22.6,9 19,16.6 11,18.4 C 3,20 -8,20 -13,17.6 C -19,14 -21,8 -21,-1 Z', c);
    if (!h.bald && !h.puffs) pen(ctx, 'M -10,-14 C -12,-6 -12,4 -9,12 M 0.6,-17 C 0,-6 0,4 0.6,14 M 11,-14 C 13,-6 13,4 10,12', line, 1);
    if (h.back && typeof h.back === 'string' && h.back.length > 9) { paint(ctx, 'M -19,-4 C -27,6 -25,16 -27,22 C -20,29 20,29 27,21 C 25,15 28,6 21,-4 Z', c); pen(ctx, 'M -11,0 C -14,8 -12,16 -14,23 M 0,2 C -1,10 1,17 0,25 M 12,0 C 15,8 13,16 15,22', line, 1.1); }
  }
  if (h.puffs && !(back && h.bald)) { cloud(ctx, h.puffs, c); if (h.puffs2) cloud(ctx, h.puffs2, c); if (back && !h.bald) cloud(ctx, [[-12, -8, 8], [0, -9, 8.4], [12, -8, 8], [-13, 4, 8], [0, 4, 9], [13, 4, 8], [-7, 13, 6], [7, 13, 6]], c); if (h.curl) curls(ctx, back ? h.curl.concat([[-8, 0, 3.4, 3], [6, 2, 3.4, 3.4], [-1, 11, 3, 3.2]]) : h.curl, c); }
  if (!back) {
    if (h.fade) inside(ctx, HEAD, () => { ctx.fillStyle = hexA(c, 0.3); ctx.fill(P('M 10,-22 L 26,-22 L 26,2 L 20.6,2 C 19.6,-5 17,-10 12,-13 Z')); for (const [x, y] of [[17, -12], [20, -8], [19.6, -4], [21.6, -1]]) dot(ctx, x, y, 0.6, line); });
    if (h.cap) paint(ctx, h.cap, c);
    if (h.lines) pen(ctx, h.lines, line, 1.1);
  }
  if (h.tie) paint(ctx, disc(h.tie[0], h.tie[1], 2.6, 3.4, 0.6), '#c4452f', 1.2);
  ctx.restore();
}
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }

// ——— Face and head ———————————————————————————————————————————————————
const EYE = '#3a2015';
function facialHair(ctx, id, c, fx) {
  const line = lineOf(c);
  if (id === 'fullbeard') paint(ctx, 'M -20.6,-1 C -21.4,9 -19,16 -11,19.4 C -3,22.4 12,22 18,16.6 C 22.4,12 23,5 22.4,-1 C 20.6,3 19.6,7 16.6,8 C 13,6 11,4.6 8,5 L -2,5 C -6,5 -8,7.4 -10.6,8.4 C -15,8.6 -17,4 -20.6,-1 Z', c);
  if (id === 'chops') { paint(ctx, 'M -20.8,-3 C -21.4,8 -19,14.6 -11,17.6 C -7.6,17 -7,13.6 -9.4,11.6 C -14,10.6 -16.6,5 -17,-2 Z', c); paint(ctx, 'M 22.6,-3 C 23,7 20.6,14 14,17.4 C 11,17 10.6,13.6 13,11.6 C 17,10 19,5 19.4,-2 Z', c); }
  if (id === 'stubble') { ctx.strokeStyle = hexA(line.startsWith('#') ? line : '#5a3018', 0.55); ctx.lineWidth = 0.9; ctx.lineCap = 'round'; ctx.beginPath(); for (const [x, y] of [[-17, 6], [-15.4, 9.6], [-12, 11.4], [-13, 14.4], [-8.6, 14], [-8, 17], [-4.4, 15.6], [-1, 17.6], [2, 15.6], [5, 17.8], [8, 15.4], [11, 16.6], [13, 13.2], [16.4, 13], [17.6, 9.4], [19.6, 6.6]]) { ctx.moveTo(x, y); ctx.lineTo(x + 0.3, y + 1.7); } ctx.stroke(); }
  ctx.save(); ctx.translate(fx, 0);
  if (id === 'goatee') paint(ctx, 'M -5.4,12.4 C -5,10.6 -2,11.6 0,11.6 C 2,11.6 5,10.6 5.4,12.4 C 5.4,17 3,19.8 0,19.8 C -3,19.8 -5.4,17 -5.4,12.4 Z', c, 1.4);
  if (id === 'walrus') paint(ctx, disc(0, 14.6, 1.9, 2.4), c, 1.2);
  if (id !== 'none' && id !== 'stubble' && id !== 'chops') paint(ctx, 'M 0,5.4 C -2.4,3 -6.4,3 -8.4,6 C -9.4,7.4 -11,7.8 -12,7.2 C -11.4,10.6 -6.4,12 -3.4,10.6 C -1.6,9.8 -0.6,9 0,8.6 C 0.6,9 1.6,9.8 3.4,10.6 C 6.4,12 11.4,10.6 12,7.2 C 11,7.8 9.4,7.4 8.4,6 C 6.4,3 2.4,3 0,5.4 Z', c, 1.4);
  ctx.restore();
}
function drawFace(ctx, L, fx, expr, o, time) {
  const c = optColor('hairColor', L.hairColor), line = lineOf(L.skinColor), hairyLip = ['fullbeard', 'mustache', 'walrus', 'goatee'].includes(L.facialHair);
  const blink = o.blink || expr === 'neutral' && Math.sin(time * 1.3 + (o.seed || 0)) > 0.975, wink = expr === 'wink' || expr === 'goofy';
  const ex = [fx - 7.6, fx + 7.6], red = o.drunk || L.face === 'blush';
  for (const s of [-1, 1]) { ctx.fillStyle = o.drunk ? 'rgba(214,62,42,0.5)' : `rgba(228,96,66,${red ? 0.42 : 0.2})`; ctx.fill(disc(fx + s * 12, 6.4, 3.5, 2.5)); }
  if (L.face === 'freckles') for (const s of [-1, 1]) for (const [x, y] of [[-1.6, 5], [1, 4.6], [-0.2, 7], [2.4, 6.8]]) dot(ctx, fx + s * 12 + x, y, 0.75, hexA('#9a4a22', 0.75));
  if (L.face === 'beautymark') dot(ctx, fx + 8.6, 9.4, 1, EYE);
  facialHair(ctx, L.facialHair, c, fx);
  ctx.strokeStyle = EYE; ctx.lineWidth = 1.9; ctx.lineCap = 'round';
  ex.forEach((x, i) => {
    const arc = up => { ctx.beginPath(); up ? ctx.arc(x, 2.6, 2.7, Math.PI * 1.1, Math.PI * 1.9) : ctx.arc(x, -0.4, 2.7, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke(); };
    if (o.drunk) return arc(false);
    if (blink || (wink && i === 1)) return arc(true);
    if (expr === 'happy' && L.happyEyes) return arc(true);
    const k = expr === 'surprised' ? 1.25 : expr === 'focused' || expr === 'frustrated' || expr === 'annoyed' ? 0.82 : 1;
    ctx.fillStyle = EYE; ctx.fill(disc(x, 1, 2.15 * Math.sqrt(k), 3.1 * k)); dot(ctx, x + 0.7, -0.2, 0.75, 'rgba(255,248,232,0.9)');
    if (L.face === 'eyeliner') pen(ctx, `M ${x - 3},-0.6 Q ${x},-4 ${x + 2.6},-1.4 L ${x + 4.6},-2.8`, EYE, 1.5);
  });
  // Brows: heavier for men with grey or dark beards on the sheet, but always the hair's colour.
  ctx.strokeStyle = shade(c, -0.09); ctx.lineWidth = 1.9;
  ex.forEach((x, i) => {
    const s = i ? 1 : -1; ctx.beginPath();
    if (expr === 'focused' || expr === 'frustrated') { ctx.moveTo(x - s * 3.2, -4.6); ctx.lineTo(x + s * 3, -7.4); }
    else if (expr === 'annoyed') { ctx.moveTo(x - 3, -5.6); ctx.lineTo(x + 3, -5.6); }
    else { const y = expr === 'surprised' ? -9 : -6.4; ctx.moveTo(x - 2.8, y + 0.8); ctx.quadraticCurveTo(x + s * 0.4, y - 1.5, x + 2.8, y + 0.8); }
    ctx.stroke();
  });
  if (L.nose === 'ring') { ctx.lineWidth = 2.3; ctx.strokeStyle = lineOf(BRASS); ctx.beginPath(); ctx.arc(fx, 4.4, 1.9, -0.3, Math.PI + 0.3); ctx.stroke(); ctx.lineWidth = 1.2; ctx.strokeStyle = BRASS; ctx.stroke(); }
  const my = hairyLip ? 12 : 8.4, open = L.facialHair === 'goatee' || L.facialHair === 'walrus' ? 0 : 1;
  const mouth = d => { ctx.save(); ctx.translate(fx, my); if (d === 'grin') { paint(ctx, 'M -4.4,-0.6 Q 0,0.8 4.4,-0.6 C 4,4.4 -4,4.4 -4.4,-0.6 Z', '#8f3527', 1.3, '#4a1f14'); ctx.fillStyle = '#fff6e6'; ctx.fill(P('M -3.4,0.1 Q 0,1 3.4,0.1 L 3,1.5 Q 0,2.3 -3,1.5 Z')); } else if (d === 'o') paint(ctx, disc(0, 1.6, 2, 2.6), '#8f3527', 1.3, '#4a1f14'); else pen(ctx, d, hairyLip && L.facialHair === 'fullbeard' ? lineOf(c) : '#4a1f14', 1.5); ctx.restore(); };
  if (expr === 'happy' || expr === 'wink') { if (open) mouth('grin'); else mouth('M -3.4,-0.6 Q 0,2 3.4,-0.6'); }
  else if (expr === 'surprised') mouth('o');
  else if (expr === 'goofy') { mouth('M -4,-0.4 Q 0,3.4 4,-0.4'); ctx.save(); ctx.translate(fx + 1.4, my + 2.4); paint(ctx, 'M -2,-0.6 L 2,-0.8 C 2.4,3 -1.8,3.2 -2,-0.6 Z', '#ee7d78', 1); ctx.restore(); }
  else if (expr === 'focused') mouth('M -2.4,0.6 L 2.4,0.4');
  else if (expr === 'frustrated' || expr === 'annoyed') mouth('M -3,1.6 Q 0,-1.2 3,1.6');
  else if (L.facialHair !== 'fullbeard') mouth('M -2.9,-0.4 Q 0,2.9 2.9,-0.4');
  if (L.face === 'boldlip' && expr !== 'happy' && expr !== 'wink' && expr !== 'surprised') { ctx.save(); ctx.translate(fx, my + 0.6); paint(ctx, 'M -3.4,-0.4 Q -1.4,-2 0,-1 Q 1.4,-2 3.4,-0.4 Q 0,3 -3.4,-0.4 Z', '#cf3f36', 1); ctx.restore(); }
  return line;
}
function drawEyewear(ctx, id, fx, ear) {
  if (id === 'none') return;
  const c = id === 'square' ? '#3d302c' : id === 'gold' ? '#e0a42e' : '#6d5a4e', d = id === 'gold' ? '#8d5a14' : c, w = id === 'square' ? 2.1 : 1.6;
  const shapes = [-8, 8].map(e => { const p = new Path2D(); if (id === 'square') { p.moveTo(fx + e - 5.2, -3.4); p.lineTo(fx + e + 5.2, -3.4); p.lineTo(fx + e + 6.2, -2.4); p.lineTo(fx + e + 5.4, 5.6); p.lineTo(fx + e - 5.4, 5.6); p.lineTo(fx + e - 6.2, -2.4); p.closePath(); } else p.arc(fx + e, 1.2, 6.8, 0, Math.PI * 2); return p; });
  const go = (col, lw) => { ctx.strokeStyle = col; ctx.lineWidth = lw; for (const p of shapes) ctx.stroke(p); pen(ctx, `M ${fx - 1.6},0.6 Q ${fx},-0.6 ${fx + 1.6},0.6 M ${fx - 14.4},0 L ${ear},1`, col, lw); };
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; for (const p of shapes) ctx.fill(p);
  if (id === 'gold') go(d, 2.9);
  go(c, w);
}
function drawEar(ctx, L, x, y, r, near) {
  paint(ctx, disc(x, y, r, r * 1.04), L.skinColor);
  if (near) pen(ctx, `M ${x + 1.6},${y - 2.4} C ${x - 2.4},${y - 3} ${x - 3},${y + 1.6} ${x + 0.4},${y + 2}`, lineOf(L.skinColor), 1.1);
  const by = y + r * 0.86, bx = x - (near ? 1 : 0);
  if (L.ears === 'hoops') { ctx.beginPath(); ctx.arc(bx, by + 3.4, 3.2, 0, Math.PI * 2); ctx.strokeStyle = lineOf(BRASS); ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = BRASS; ctx.lineWidth = 1.6; ctx.stroke(); }
  if (L.ears === 'studs') paint(ctx, disc(bx, by - 0.6, 1.8), BRASS, 1);
  if (L.ears === 'cuffs' && near) for (const [dx, dy] of [[-r + 0.6, -1.6], [-r + 1, 1.8], [-r + 3.4, 4.6]]) paint(ctx, disc(x + dx, y + dy, 1.5), '#efe8de', 0.9);
  if (L.ears === 'drops') { pen(ctx, `M ${bx},${by} L ${bx},${by + 3}`, lineOf(SILVER), 1.4); paint(ctx, disc(bx, by + 5, 1.8, 2.5), '#dcd6ce', 1); }
}
function drawHat(ctx, id, back, side, capColor) {
  const s = side ? 3 : 0;
  if (id === 'flatcap') {
    const c = '#6f5444'; paint(ctx, 'M -25,-8 C -29,-19 -19,-30 1,-30 C 20,-30 31,-20 27.4,-8.6 C 17,-13.4 -13,-13.4 -25,-8 Z', c);
    inside(ctx, 'M -25,-8 C -29,-19 -19,-30 1,-30 C 20,-30 31,-20 27.4,-8.6 C 17,-13.4 -13,-13.4 -25,-8 Z', () => { for (let i = -7; i < 8; i++) for (let j = 0; j < 4; j++) pen(ctx, `M ${i * 4 + (j % 2) * 2},${-27 + j * 5} l 1.4,1.6 l 1.4,-1.6`, 'rgba(48,26,14,0.26)', 0.8); });
    pen(ctx, 'M 1,-29.6 C -6,-26 -10,-20 -11,-13 M 1,-29.6 C 8,-26 13,-20 14,-13', lineOf(c), 1);
    if (!back) paint(ctx, `M ${-22 + s},-9 C -13,-17 ${15 + s},-17 ${25 + s},-9.4 C ${27 + s},-4.6 ${21 + s},-4.4 ${15 + s},-6.4 C 7,-8.4 -5,-8.4 -13,-5.8 C -19,-4 -24,-5 ${-22 + s},-9 Z`, shade(c, -0.03));
  } else if (id === 'trucker' || id === 'cap') {
    const c = id === 'cap' ? capColor || '#6b7b4a' : '#b8402f', front = id === 'cap' ? shade(c, 0.05) : '#fdf3df', dome = 'M -22.8,-7 C -25,-22 -14,-30.6 1,-30.6 C 17,-30.6 27,-22 24.4,-7 Q 1,-13 -22.8,-7 Z';
    paint(ctx, dome, c); if (back) { paint(ctx, 'M -6,-11 Q 1,-17 8,-11 Q 1,-9.6 -6,-11 Z', '#6b3a26', 1.2); return; }
    paint(ctx, `M ${-12 + s},-10.6 C -12,-22 ${-7 + s},-29.6 ${2 + s},-30.4 C ${13 + s},-29.6 ${18 + s},-22 ${18 + s},-10.8 Q ${3 + s},-13 ${-12 + s},-10.6 Z`, front, 1.4, lineOf(c)); if (id === 'trucker') beerMug(ctx, 3 + s, -19.6, 1.5);
    paint(ctx, `M ${-19 + s},-9.6 C -10,-15 ${14 + s},-15.6 ${24 + s},-9.8 C ${30 + s},-6 ${27 + s},-3 ${22 + s},-4.4 C ${12 + s},-7.6 -6,-7.4 ${-16 + s},-4.2 C ${-22 + s},-3 ${-23 + s},-7 ${-19 + s},-9.6 Z`, c);
  } else if (id === 'fedora') {
    const c = '#f3c667'; paint(ctx, disc(1, -10, 32, 6.4), c); paint(ctx, 'M -18.4,-11 C -18.6,-22 -15,-31.4 -6,-31.4 C -2,-31.4 0,-29 2,-29 C 4,-29 6,-31.4 10,-31.4 C 18,-31 20.4,-22 20.2,-11 Q 1,-6.6 -18.4,-11 Z', c); paint(ctx, 'M -18.6,-16 Q 1,-11.4 20.4,-16 L 20.2,-10.8 Q 1,-6.4 -18.4,-10.8 Z', '#4b3a33', 1.4);
  } else if (id === 'beanie') {
    const c = '#bf4a36'; paint(ctx, 'M -22.6,-10 C -24,-24 -12,-31.4 1,-31.4 C 15,-31.4 25.6,-24 24.2,-10 Z', c); pen(ctx, 'M -12,-13 C -12,-21 -8,-27 -4,-30 M 0.8,-13 L 0.8,-31 M 14,-13 C 14,-21 10,-27 6,-30', lineOf(c), 1.1);
    paint(ctx, 'M -23.6,-14.4 Q 1,-19 25.2,-14.4 Q 26.6,-8 24.6,-5.8 Q 1,-10 -23,-5.8 Q -25,-8 -23.6,-14.4 Z', shade(c, 0.03)); pen(ctx, 'M -17,-15 L -17,-8 M -10.6,-16 L -10.6,-9 M -4,-16.4 L -4,-9.4 M 2.6,-16.4 L 2.6,-9.4 M 9.2,-16.2 L 9.2,-9.2 M 15.6,-15.6 L 15.6,-8.4', lineOf(c), 0.9);
  } else if (id === 'bucket') {
    const c = '#2f8076', crown = 'M -18,-15 C -18,-26 -13,-31 1,-31 C 15,-31 20,-26 20,-15 Z', brim = 'M -19,-17 Q 1,-21.4 21,-17 C 25,-13 29,-8 30.4,-4.8 Q 1,-13 -28.4,-4.8 C -27,-8 -23,-13 -19,-17 Z';
    paint(ctx, crown, c); inside(ctx, crown, () => { flower(ctx, -8, -25, 4.6, '#f6c548', '#d9792a', 0.8); flower(ctx, 11, -23, 4.6, '#f2785f', '#f6c548', 0.8); });
    paint(ctx, brim, c); inside(ctx, brim, () => { flower(ctx, -17, -11.6, 4, '#f2785f', '#f6c548', 0.8); flower(ctx, 2, -15, 4, '#f6c548', '#d9792a', 0.8); flower(ctx, 20, -11, 4, '#f6c548', '#d9792a', 0.8); });
  } else if (id === 'cowboy') {
    const c = '#b87a45'; paint(ctx, 'M -17,-13 C -17.6,-24 -14,-33 -7,-33 C -3,-33 -1,-30.4 1,-30.4 C 3,-30.4 5,-33 9,-33 C 16,-33 19.4,-24 19,-13 Q 1,-9 -17,-13 Z', c);
    paint(ctx, 'M -17.2,-17.4 Q 1,-13.4 19.2,-17.4 L 19,-12.6 Q 1,-8.6 -17,-12.6 Z', '#6d3f22', 1.3); paint(ctx, 'M -34,-17.6 C -36,-20.6 -31,-21.6 -28.6,-18.6 C -22,-10.6 24,-10.6 30.6,-18.6 C 33,-21.6 38,-20.6 36,-17.6 C 30,-6 16,-5.4 1,-5.4 C -14,-5.4 -28,-6 -34,-17.6 Z', c);
  } else if (id === 'police') {
    const c = '#46597f'; paint(ctx, 'M -26,-17 C -28,-24 -16,-31.6 1,-31.6 C 18,-31.6 30,-24 27.6,-17 C 24,-13 23,-12 22.6,-8 Q 1,-13 -20.8,-8 C -21,-12 -22,-13 -26,-17 Z', c); paint(ctx, 'M -21.6,-13.4 Q 1,-18 23.4,-13.4 L 22.6,-7.6 Q 1,-12 -20.8,-7.6 Z', '#33405c', 1.3);
    if (!back) { paint(ctx, `M ${-15 + s},-9.6 C -6,-13 ${10 + s},-13 ${19 + s},-9.6 C ${20 + s},-4.6 ${12 + s},-4.6 ${2 + s},-5 C ${-8 + s},-4.6 ${-16 + s},-4.6 ${-15 + s},-9.6 Z`, '#2c2a30', 1.4); paint(ctx, starPath(2 + s, -21.6, 5), BRASS, 1.2); }
  } else if (id === 'headband') {
    const c = '#f6bd3c', d = back ? 'M -21,-9 Q 1,-15 23,-9' : 'M -21,-7 C -15,-20.6 17,-20.6 23,-7'; pen(ctx, d, lineOf(c), 5.8); pen(ctx, d, c, 3.6); if (back) return;
    paint(ctx, 'M 6,-19 C 1,-26.4 -5,-26 -4.6,-21.6 C -4.4,-17 1,-16.4 6,-19 Z', c, 1.5); paint(ctx, 'M 6,-19 C 11,-26.4 17,-26 16.6,-21.6 C 16.4,-17 11,-16.4 6,-19 Z', c, 1.5); paint(ctx, disc(6, -19, 2.4), shade(c, 0.03), 1.3);
  } else if (id === 'flower') {
    if (back) return; ctx.save(); ctx.translate(side ? -10 : -16, -11); leaf(ctx, -2, 2, 11, 2.7, '#5f8a4a'); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4 - 1.2; paint(ctx, disc(Math.cos(a) * 4.8, Math.sin(a) * 4.8, 4.4, 3.6, a), '#ee6455', 1.3); } dot(ctx, 0, 0, 2.6, '#c93c33'); pen(ctx, 'M 0,0 L 3.6,4.4', '#f6c548', 1.4); dot(ctx, 3.8, 4.6, 1.2, '#f6c548'); ctx.restore();
  } else if (id === 'pencil') {
    if (back) return; ctx.save(); ctx.translate(side ? -16 : -22, -7); ctx.rotate(0.42); paint(ctx, 'M -11,-2 L 7,-2 L 7,2 L -11,2 L -15.4,0 Z', '#f0b93a', 1.3); paint(ctx, 'M -11,-2 L -11,2 L -15.4,0 Z', '#f8e0b4', 1); dot(ctx, -14.6, 0, 0.9, EYE); pen(ctx, 'M -10,0 L 6,0', '#c98a1f', 0.8); ctx.restore();
  }
}
function starPath(x, y, r) { const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.46 : r; p.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } p.closePath(); return p; }

// The head, with its middle at (0, 0). behind: draw the hair that hangs behind it too (off when the body comes in between).
function drawHead(ctx, o, view, time, behind = true) {
  const L = o.look, back = view === 'back', side = view === 'side', fx = side ? 7 : 3, c = optColor('hairColor', L.hairColor);
  const id = L.head === 'none' && o.cap ? 'cap' : L.head, hat = HATS.has(id), long = ['sidewave', 'longsweep', 'wavybob', 'longwavy', 'bangs', 'locs'].includes(L.hairStyle);
  if (behind) hairBehind(ctx, L, c, hat, back);
  if (back) {
    if (!long) { drawEar(ctx, L, -20.6, 4.6, 5, false); drawEar(ctx, L, 22, 4.6, 5, false); }
    paint(ctx, HEAD, L.skinColor); hairTop(ctx, L, c, hat, true); if (L.hairStyle === 'ponytail') { paint(ctx, 'M -5,-9 C -9,6 -7,16 -2,27 C 6,20 9,6 6,-9 Z', c); paint(ctx, disc(0.4, -8.6, 5.4, 2.6), '#c4452f', 1.2); } if (HAIR[L.hairStyle].locs) hairBehind(ctx, L, c, hat, true);
    drawHat(ctx, id, true, false, o.cap); return;
  }
  if (!side) drawEar(ctx, L, 21.8, 4.4, 4.6, false);
  paint(ctx, HEAD, L.skinColor);
  drawFace(ctx, L, fx, o.expr || 'neutral', o, time);
  // Turned sideways, the hair wraps further round and the ear sits on it.
  if (side && !HAIR[L.hairStyle].bald) { if (hat) { ctx.save(); ctx.beginPath(); ctx.rect(-60, -9.4, 120, 90); ctx.clip(); } paint(ctx, 'M -1,-20 C -17,-22 -23.4,-12 -22.6,1 C -22,9 -20,15 -15,17.6 C -10.6,14 -10,8 -10.4,1 C -10,-8 -6,-14 -1,-20 Z', c); if (hat) ctx.restore(); }
  const earOver = side || !long;
  if (!earOver) drawEar(ctx, L, -19.4, 5.6, 5.8, true);
  hairTop(ctx, L, c, hat, false);
  if (earOver) drawEar(ctx, L, side ? -11.6 : -19.6, 5.6, 5.8, true);
  drawEyewear(ctx, L.eyes, fx, side ? -10 : -17.6);
  drawHat(ctx, id, false, side, o.cap);
}

// ——— The whole person —————————————————————————————————————————————————
const BODY_SCALE = 0.9, HEAD_Y = -73;
// o: { x, y, s, view: front|side|back, flip, walk, moving, look, pose, held, outfit: bartender|barback|guest|cop, cap, expr, blink, drunk, seed, floating: no shadow }
function drawPerson(ctx, o, time) {
  const view = o.view, side = view === 'side', back = view === 'back', cop = o.outfit === 'cop', barback = o.outfit === 'barback';
  const L = Object.assign({}, NO_EXTRAS, o.look); L.skinColor = optColor('skin', L.skin);
  if (cop) Object.assign(L, { top: 'cop', vest: 'none', jacket: 'none', apron: 'none', neck: 'none', necklace: 'none', bottoms: 'black', shoes: 'blackboots', tool: 'none' });
  if (barback) Object.assign(L, { jacket: 'none', apron: 'none', vest: 'none' });
  ctx.save();
  ctx.translate(o.x, o.y);
  if (o.s) ctx.scale(o.s, o.s);
  ctx.scale(BODY_SCALE, BODY_SCALE);
  if (!o.floating) { ctx.fillStyle = 'rgba(96,52,20,0.22)'; ctx.fill(disc(0, 0.4, 24, 5.6)); }
  if (side) ctx.scale(o.flip || 1, 1);
  const ph = o.walk || 0, mv = o.moving ? 1 : 0, bob = mv ? -Math.abs(Math.sin(ph)) * 2.2 : 0;

  if (side) { const a = Math.sin(ph) * 0.42 * mv; ctx.save(); ctx.translate(0, bob * 0.4); drawLeg(ctx, L, -3.4, -1, 0, a, 1); drawLeg(ctx, L, 4.4, 1, 0, -a, 1); ctx.restore(); }
  else { const l1 = Math.max(0, Math.sin(ph)) * 5 * mv, l2 = Math.max(0, -Math.sin(ph)) * 5 * mv; drawLeg(ctx, L, -8.2, -1, l1, 0, -1); drawLeg(ctx, L, 8.4, 1, l2, 0, 1); }

  ctx.translate(0, bob);
  const swing = Math.sin(ph) * 7 * mv, pose = o.pose;
  let hands, item = null;
  if (pose === 'shake') { const k = Math.sin(time * 30), tx = 30 + k * 3, ty = -46 + k * 8; hands = [[tx - 6, ty - 24], [tx, ty - 5]]; item = { x: tx, y: ty, rot: 0.35 + k * 0.1, s: 1.1 }; }
  else if (pose === 'stir') { const gx = side ? 14 : 5, gy = -19, a = time * 11, sx = gx + Math.cos(a) * 4, sy = gy - 37 + Math.sin(a) * 1.5; hands = [[gx - 12, gy - 11], [sx, sy]]; item = { x: gx, y: gy, rot: 0, s: 1.05, spoon: [sx, sy, gx + Math.cos(a) * 3, gy - 12] }; }
  else if (pose === 'pour' || pose === 'carry') {
    const r = pose === 'pour' ? 6 : 0;
    if (side) { hands = [[16 + r, -34], [20 + r, -31]]; item = { x: 19 + r, y: -20, rot: 0, s: 1 }; }
    else if (back) { hands = [[-20, -36], [21, -38]]; item = { x: 23, y: -28, rot: 0, s: 1 }; }
    else { hands = [[-8, -29], [9, -29]]; item = { x: 0.6, y: -18, rot: 0, s: 1 }; }
  } else if (pose === 'lean' || pose === 'hold' || pose === 'sip' || pose === 'setdown') hands = [[-7, -31], pose === 'lean' ? [8, -31] : pose === 'hold' ? [19, -31] : pose === 'sip' ? [13, -48] : [16, -31]];
  else if (pose === 'shakelow') { const k = Math.sin(time * 30), ty = -16 + k * 4.5; hands = [[-7, ty - 8], [9, ty - 22]]; item = { x: 1 + k, y: ty, rot: 0.2 + k * 0.07, s: 0.66 }; }      // in front of the chest: the face stays clear
  else if (pose === 'cheer') hands = [[-34, -69], [35, -69]];
  else if (pose === 'toast') { hands = [[-28, -69], [17, -31]]; item = { x: -29, y: -66, rot: -0.08, s: 0.92 }; }
  else if (pose === 'hip') hands = [[-22, -28], [17, -31]];
  else hands = side ? [[-swing * 1.3, -29], [swing * 1.3 + 2, -29]] : [[-22, -28 + swing * 0.3], [22.4, -28 - swing * 0.3]];
  const shoulders = side ? [[1, -51], [0, -51]] : [[-14.4, -51], [14.6, -51]];
  const arm = i => { const [ax, ay] = shoulders[i], [bx, by] = hands[i]; drawArm(ctx, L, armPoints(ax, ay, bx, by, elbowBend(ax, ay, bx, by, pose === 'hip' && i ? 6.4 : pose === 'idle' || (pose === 'hip' && !i) ? 1.6 : 4, side)), i); };

  if (!back) { ctx.save(); ctx.translate(0, HEAD_Y); hairBehind(ctx, L, optColor('hairColor', L.hairColor), HATS.has(L.head) || (L.head === 'none' && !!o.cap), false); ctx.restore(); }
  if (side) arm(0);
  // The body. From the side it is the same clothes on a narrower body, turned a little towards us.
  ctx.save(); if (side) { ctx.translate(1.4, 0); ctx.scale(0.8, 1); }
  paint(ctx, TORSO, L.skinColor);
  drawTop(ctx, L.top, back);
  if (!back) { ctx.save(); ctx.translate(0, 2.6); drawNecklace(ctx, L.necklace); ctx.restore(); }
  if (!back && L.neck.endsWith('tie') && !L.vest.startsWith('braces')) drawNeckwear(ctx, L.neck);
  if (L.vest !== 'braces') drawVest(ctx, L.vest, back);
  if (L.vest === 'braces') drawVest(ctx, L.vest, back);
  drawApron(ctx, L.apron, back);
  drawJacket(ctx, L.jacket, back);
  if (barback) drawWorkVest(ctx, back);
  if (cop) { paint(ctx, 'M -17,-32.6 Q 0,-28.6 17,-32.6 L 17,-28.4 Q 0,-24.2 -17,-28.4 Z', '#33292a', 1.2); if (!back) { paint(ctx, 'M -3,-31.6 L 3,-31.6 L 3,-26.4 L -3,-26.4 Z', BRASS, 1); paint(ctx, starPath(-8.6, -42, 4.6), BRASS, 1.1); } }
  drawTool(ctx, L.tool, back);
  if (!back && L.neck.endsWith('tie') && L.vest === 'braces') drawNeckwear(ctx, L.neck);
  ctx.restore();

  const held = () => {
    if (!item || !o.held) return;
    drawItem(ctx, o.held, item.x, item.y, item.s, time, item.rot);
    if (item.spoon) { const [a, b, c, d] = item.spoon; for (const [col, w] of [[lineOf(SILVER), 3.2], ['#e6e0d8', 1.6]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke(); } }
  };
  const head = () => { ctx.save(); ctx.translate(0, HEAD_Y); drawHead(ctx, Object.assign({}, o, { look: L }), view, time, back); ctx.restore(); };
  if (back) { arm(0); arm(1); held(); head(); }
  else { head(); if (L.neck.endsWith('bow')) { ctx.save(); ctx.translate(side ? 5 : 1.4, 2); drawNeckwear(ctx, L.neck); ctx.restore(); } held(); if (!side) arm(0); arm(1); }
  ctx.restore();
}

// One item on its own, as on the sheet's inventory: this is what the character creator shows on its buttons. (0, 0) is the middle.
function drawOption(ctx, group, id, L0) {
  const L = Object.assign({}, NO_EXTRAS, L0); L.skinColor = optColor('skin', L.skin);
  const at = (x, y, s) => { ctx.scale(s, s); ctx.translate(-x, -y); };
  const sleeves = l => { for (const i of [0, 1]) if ((JACKETS[l.jacket] || TOPS[l.top]).s) { const m = i ? 1 : -1; sleeveOnly(ctx, l, armPoints(m * 14.4, -51, m * 25, -33, m * 1.4), i); } };
  ctx.save();
  if (id === 'none') { ctx.strokeStyle = '#d9bd92'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.moveTo(-9, 9); ctx.lineTo(9, -9); ctx.stroke(); }
  else if (group === 'top') { at(0, -42, 1.35); drawTop(ctx, id, false); sleeves({ top: id }); }
  else if (group === 'vest') { at(0, -42, 1.45); drawVest(ctx, id, false); }
  else if (group === 'jacket') { at(0, -42, 1.3); paint(ctx, 'M -9,-58 L 9,-58 L 14,-26 L -14,-26 Z', JACKETS[id].lining); drawJacket(ctx, id, false); sleeves({ jacket: id }); }
  else if (group === 'apron') { at(0, -34, 1.12); drawApron(ctx, id, false); }
  else if (group === 'bottoms') { at(0, isShorts(id) ? -26 : -21.6, isShorts(id) ? 1.7 : 1.45); for (const m of [-1, 1]) { ctx.save(); ctx.translate(m * 8.2, -31); trouserLeg(ctx, id, m); ctx.restore(); } }
  else if (group === 'shoes') { at(0, -6, 1.7); ctx.save(); ctx.translate(-7, -2.4); shoe(ctx, id, L.skinColor); ctx.restore(); ctx.translate(6, 1.6); shoe(ctx, id, L.skinColor); }
  else if (group === 'head') { at(id === 'flower' ? -16 : id === 'pencil' ? -24 : 1, id === 'flower' ? -11 : id === 'pencil' ? -8 : id === 'headband' ? -15 : -17, id === 'flower' || id === 'pencil' ? 2.1 : id === 'cowboy' || id === 'fedora' ? 0.86 : 1); drawHat(ctx, id, false, false); }
  else if (group === 'eyes') { at(3, 1, 1.35); drawEyewear(ctx, id, 3, -11.4); }
  else if (group === 'neck') { const bow = id.endsWith('bow'); at(0.4, bow ? -51.6 : -42.4, bow ? 2.3 : 1.8); drawNeckwear(ctx, id); }
  else if (group === 'necklace') { at(0.4, id === 'choker' ? -54 : -51.4, 2.4); drawNecklace(ctx, id); }
  else if (group === 'watch') { ctx.scale(2.6, 2.6); const c = id === 'gold' ? BRASS : SILVER; paint(ctx, 'M -2.4,-9.4 L 2.4,-9.4 L 2.4,9.4 L -2.4,9.4 Z', id === 'gold' ? '#8d5a34' : '#5b524f', 1.1); paint(ctx, disc(0, 0, 5.2), c, 1.2); dot(ctx, 0, 0, 3.4, '#fff8ea'); pen(ctx, 'M 0,0 L 0,-2.4 M 0,0 L 1.8,0.8', '#4a2b1a', 0.8); }
  else if (group === 'tool') { at(id === 'chain' ? 10.5 : -10.6, id === 'chain' ? -24 : id === 'shaker' ? -26 : -23.4, id === 'chain' ? 2.2 : 1.8); drawTool(ctx, id, false); }
  else if (group === 'facialHair') { const c = optColor('hairColor', L.hairColor); at(id === 'fullbeard' || id === 'chops' || id === 'stubble' ? 1 : 3, id === 'mustache' ? 7.4 : id === 'fullbeard' ? 10 : 10.4, 1.15); if (id === 'stubble') { ctx.globalAlpha = 0.5; paint(ctx, HEAD, L.skinColor); ctx.globalAlpha = 1; } facialHair(ctx, id, c, 3); }
  else if (group === 'tattoo') { ctx.scale(1.9, 1.9); drawArm(ctx, Object.assign({}, L, { tattoo: id, top: 'tank', jacket: 'none', watch: 'none' }), armPoints(3, -17, -3, 12, 1.4), 0); }
  else { // hair, face, ears and nose are shown on a head
    const l = Object.assign({}, L, { head: 'none', eyes: 'none', facialHair: 'none', face: 'none', ears: 'none', nose: 'none' }, { [group]: id });
    if (group === 'ears') { at(-16, 8, 1.7); } else if (group === 'nose' || group === 'face') at(4, 4, 1.3); else at(['longsweep', 'sidewave'].includes(id) ? -3 : 0, ['longsweep', 'sidewave', 'longwavy', 'locs'].includes(id) ? 1 : id === 'braids' ? 6 : ['topknot', 'bun', 'messybun', 'afro'].includes(id) ? -8 : -2, id === 'braids' ? 0.8 : id === 'afro' ? 0.88 : 0.95);
    drawHead(ctx, { look: l, expr: 'neutral' }, 'front', 0);
  }
  ctx.restore();
}
// A sleeve with nothing in it: the arm is painted, then only what the sleeve covers is kept.
function sleeveOnly(ctx, l, pts, i) {
  const T = JACKETS[l.jacket] || TOPS[l.top], n = pts.length - 1, f = Math.min(n - 1, Math.round((T.s + 0.05) * n)), [x, y] = pts[f], [x2, y2] = pts[f + 1], a = Math.atan2(y2 - y, x2 - x);
  ctx.save(); ctx.beginPath(); ctx.translate(x, y); ctx.rotate(a); ctx.rect(-90, -60, 91, 120); ctx.rotate(-a); ctx.translate(-x, -y); ctx.clip();
  drawArm(ctx, Object.assign({}, NO_EXTRAS, { top: 'white', skinColor: '#fbc792' }, l), pts, i); ctx.restore();
}

function viewOf(fx, fy) {
  if (Math.abs(fy) >= Math.abs(fx) * 0.9) return { view: fy < 0 ? 'back' : 'front', flip: 1 };
  return { view: 'side', flip: fx >= 0 ? 1 : -1 };
}
