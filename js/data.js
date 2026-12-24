// Bar-Sim — game data: ingredients, glassware, garnishes, recipes, venues, economy.

// Saved data lives in the browser. The game used to be called BarShift Rush, so a save under the old key is still read (and
// moved to the new key the next time it is saved).
const Store = {
  get(key, oldKey) {
    try { let v = localStorage.getItem(key); if (v == null && oldKey) v = localStorage.getItem(oldKey); return v; } catch (e) { return null; }
  },
  set(key, value) { try { localStorage.setItem(key, value); return true; } catch (e) { return false; } },
  remove(key, oldKey) { try { localStorage.removeItem(key); if (oldKey) localStorage.removeItem(oldKey); } catch (e) { /* ignore */ } },
};
// Recipe specs follow the Bar-Shift Level 1 course ("The Core Classic Cocktails").
'use strict';

// unit: how the stock level is shown ('oz', 'dash', 'leaf').
// station: which back-bar station stocks it. cost is per unit (pour-cost math).
const INGREDIENTS = {
  // Speed rail — spirits
  vodka:          { name: 'Vodka',            station: 'bottles',    unit: 'oz', cost: 0.55, color: '#eaf4fb', bottle: 25 },
  gin:            { name: 'Gin',              station: 'bottles',    unit: 'oz', cost: 0.60, color: '#e3f1f6', bottle: 25 },
  white_rum:      { name: 'White Rum',        station: 'bottles',    unit: 'oz', cost: 0.50, color: '#f3f1e6', bottle: 25 },
  aged_rum:       { name: 'Aged Rum',         station: 'bottles',    unit: 'oz', cost: 0.75, color: '#c98a3a', bottle: 25 },
  dark_rum:       { name: 'Dark Rum',         station: 'bottles',    unit: 'oz', cost: 0.70, color: '#6b3a16', bottle: 25 },
  tequila:        { name: 'Blanco Tequila',   station: 'bottles',    unit: 'oz', cost: 0.70, color: '#f1f0dc', bottle: 25 },
  bourbon:        { name: 'Bourbon',          station: 'bottles',    unit: 'oz', cost: 0.75, color: '#c0712a', bottle: 25 },
  rye:            { name: 'Rye Whiskey',      station: 'bottles',    unit: 'oz', cost: 0.80, color: '#b4652a', bottle: 25 },
  // Back bar — liqueurs, vermouths, amari, bitters
  triple_sec:     { name: 'Triple Sec',       station: 'bottles', unit: 'oz', cost: 0.45, color: '#f6efd0', bottle: 25 },
  curacao:        { name: 'Orange Curaçao',   station: 'bottles', unit: 'oz', cost: 0.60, color: '#e9a23b', bottle: 25 },
  sweet_vermouth: { name: 'Sweet Vermouth',   station: 'bottles', unit: 'oz', cost: 0.35, color: '#7a2617', bottle: 25 },
  dry_vermouth:   { name: 'Dry Vermouth',     station: 'bottles', unit: 'oz', cost: 0.35, color: '#efeccd', bottle: 25 },
  campari:        { name: 'Campari',          station: 'bottles', unit: 'oz', cost: 0.65, color: '#c8102e', bottle: 25 },
  aperol:         { name: 'Aperol',           station: 'bottles', unit: 'oz', cost: 0.55, color: '#f26a1b', bottle: 25 },
  kahlua:         { name: 'Kahlúa',           station: 'bottles', unit: 'oz', cost: 0.50, color: '#2b160c', bottle: 25 },
  angostura:      { name: 'Angostura Bitters',station: 'bottles', unit: 'dash', cost: 0.04, color: '#5a1a0c', bottle: 60 },
  // Cooler — juices, syrups, fresh, bubbles
  lime:           { name: 'Lime Juice',       station: 'mixers',  unit: 'oz', cost: 0.20, color: '#d4e98a', bottle: 32 },
  lemon:          { name: 'Lemon Juice',      station: 'mixers',  unit: 'oz', cost: 0.20, color: '#f5ec8c', bottle: 32 },
  orange_juice:   { name: 'Orange Juice',     station: 'mixers',  unit: 'oz', cost: 0.12, color: '#ffa726', bottle: 32 },
  pineapple:      { name: 'Pineapple Juice',  station: 'mixers',  unit: 'oz', cost: 0.12, color: '#ffd54f', bottle: 32 },
  cranberry:      { name: 'Cranberry Juice',  station: 'mixers',  unit: 'oz', cost: 0.10, color: '#b0123a', bottle: 32 },
  simple:         { name: 'Simple Syrup',     station: 'mixers',  unit: 'oz', cost: 0.05, color: '#fbfbf2', bottle: 16 },
  orgeat:         { name: 'Orgeat',           station: 'mixers',  unit: 'oz', cost: 0.30, color: '#f4ead2', bottle: 16 },
  coconut_cream:  { name: 'Coconut Cream',    station: 'mixers',  unit: 'oz', cost: 0.25, color: '#fdfaf0', bottle: 16 },
  espresso:       { name: 'Chilled Espresso', station: 'mixers',  unit: 'oz', cost: 0.30, color: '#3b2314', bottle: 16 },
  prosecco:       { name: 'Prosecco',         station: 'mixers',  unit: 'oz', cost: 0.40, color: '#f6efb5', bottle: 25 },
  mint:           { name: 'Mint Leaves',      station: 'mixers',  unit: 'leaf', cost: 0.03, color: '#3f9a3f', bottle: 40 },
  // Soda gun — bag-in-box, never runs out
  soda:           { name: 'Soda Water',       station: 'gun',         unit: 'oz', cost: 0.02, color: '#f2f8fb' },
  tonic:          { name: 'Tonic',            station: 'gun',         unit: 'oz', cost: 0.04, color: '#eef6f2' },
  cola:           { name: 'Cola',             station: 'gun',         unit: 'oz', cost: 0.03, color: '#3a1d0e' },
  ginger_beer:    { name: 'Ginger Beer',      station: 'gun',         unit: 'oz', cost: 0.06, color: '#e7cf8a' },
  grapefruit_soda:{ name: 'Grapefruit Soda',  station: 'gun',         unit: 'oz', cost: 0.05, color: '#f7c3a8' },
};


const GLASSES = {
  shot:     { name: 'Shot Glass',  cap: 2,  count: 8 },
  rocks:    { name: 'Rocks Glass', cap: 10, count: 6 },
  highball: { name: 'Highball',    cap: 12, count: 6 },
  coupe:    { name: 'Coupe',       cap: 7,  count: 6 },
  martini:  { name: 'Martini',     cap: 7,  count: 5 },
  flute:    { name: 'Flute',       cap: 7,  count: 5 },
  wine:     { name: 'Wine Glass',  cap: 14, count: 5 },
  mule:     { name: 'Copper Mug',  cap: 14, count: 5 },
};

const GARNISHES = {
  lime_wedge:       { name: 'Lime Wedge',       color: '#7cc142' },
  lime_wheel:       { name: 'Lime Wheel',       color: '#9ad35a' },
  lemon_wheel:      { name: 'Lemon Wheel',      color: '#f7e14b' },
  lemon_twist:      { name: 'Lemon Twist',      color: '#f9e86a' },
  orange_peel:      { name: 'Orange Peel',      color: '#f39b2b' },
  orange_slice:     { name: 'Orange Slice',     color: '#ff9f1c' },
  cherry:           { name: 'Cherry',           color: '#a5122a' },
  olive:            { name: 'Olive',            color: '#7d8f2a' },
  mint_sprig:       { name: 'Mint Sprig',       color: '#2f8f3a' },
  salt_rim:         { name: 'Salt Rim',         color: '#ffffff' },
  coffee_beans:     { name: 'Coffee Beans',     color: '#3b2314' },
  pineapple_wedge:  { name: 'Pineapple Wedge',  color: '#ffd23f' },
  grapefruit_wedge: { name: 'Grapefruit Wedge', color: '#f47c6a' },
};
const GARNISH_STOCK = 15; // per garnish, refilled by a garnish tub

// Recipe format:
//  glasses: accepted glassware (first is the "correct" one shown in the book)
//  ice: true (over ice) | false (served up / neat) | 'any'
//  methods: accepted methods — 'built' | 'shaken' | 'stirred'
//  ings: [{ id, amt, alt?: [ids], top?: true (topped, loose tolerance) }]
//  garnish: required groups — each group needs one of its options
//  optional: garnishes that are welcome but not required
const RECIPES = {
  // —— Dive bar staples ——
  vodka_soda:   { name: 'Vodka Soda', glasses: ['highball'], ice: true, methods: ['built'],
                  ings: [{ id: 'vodka', amt: 1.5 }, { id: 'soda', amt: 4, top: true }],
                  garnish: [['lime_wedge', 'lime_wheel']], price: 7 },
  rum_coke:     { name: 'Rum & Coke', glasses: ['highball'], ice: true, methods: ['built'],
                  ings: [{ id: 'white_rum', amt: 1.5 }, { id: 'cola', amt: 4, top: true }],
                  garnish: [['lime_wedge']], price: 7 },
  gin_tonic:    { name: 'Gin & Tonic', glasses: ['highball'], ice: true, methods: ['built'],
                  ings: [{ id: 'gin', amt: 1.5 }, { id: 'tonic', amt: 4, top: true }],
                  garnish: [['lime_wedge', 'lime_wheel']], price: 8 },
  whiskey_coke: { name: 'Whiskey & Coke', glasses: ['highball'], ice: true, methods: ['built'],
                  ings: [{ id: 'bourbon', amt: 1.5 }, { id: 'cola', amt: 4, top: true }],
                  garnish: [], price: 7 },
  screwdriver:  { name: 'Screwdriver', glasses: ['highball'], ice: true, methods: ['built'],
                  ings: [{ id: 'vodka', amt: 1.5 }, { id: 'orange_juice', amt: 4, top: true }],
                  garnish: [['orange_slice']], price: 7 },
  whiskey_shot: { name: 'Shot of Whiskey', glasses: ['shot'], ice: false, methods: ['built'],
                  ings: [{ id: 'bourbon', amt: 1.5 }], garnish: [], price: 6 },
  whiskey_sour: { name: 'Whiskey Sour', glasses: ['rocks', 'coupe'], ice: 'any', methods: ['shaken'],
                  ings: [{ id: 'bourbon', amt: 2 }, { id: 'lemon', amt: 0.75 }, { id: 'simple', amt: 0.75 }],
                  garnish: [['cherry', 'lemon_wheel']], optional: ['cherry', 'lemon_wheel'], price: 10 },
  // —— Cantina ——
  margarita:    { name: 'Margarita', glasses: ['rocks'], ice: true, methods: ['shaken'],
                  ings: [{ id: 'tequila', amt: 2 }, { id: 'triple_sec', amt: 1 }, { id: 'lime', amt: 0.75 }],
                  garnish: [['lime_wheel', 'lime_wedge']], optional: ['salt_rim'], price: 11 },
  paloma:       { name: 'Paloma', glasses: ['highball'], ice: true, methods: ['built'],
                  ings: [{ id: 'tequila', amt: 2 }, { id: 'lime', amt: 0.5 }, { id: 'grapefruit_soda', amt: 4, top: true }],
                  garnish: [['lime_wheel', 'grapefruit_wedge', 'lime_wedge']], optional: ['salt_rim'], price: 10 },
  ranch_water:  { name: 'Ranch Water', glasses: ['highball'], ice: true, methods: ['built'],
                  ings: [{ id: 'tequila', amt: 2 }, { id: 'lime', amt: 0.5 }, { id: 'soda', amt: 4, top: true }],
                  garnish: [['lime_wedge', 'lime_wheel']], price: 9 },
  tequila_shot: { name: 'Tequila Shot', glasses: ['shot'], ice: false, methods: ['built'],
                  ings: [{ id: 'tequila', amt: 1.5 }], garnish: [], optional: ['lime_wedge', 'salt_rim'], price: 7 },
  // —— Tiki ——
  daiquiri:     { name: 'Daiquiri', glasses: ['coupe'], ice: false, methods: ['shaken'],
                  ings: [{ id: 'white_rum', amt: 2 }, { id: 'lime', amt: 0.75 }, { id: 'simple', amt: 0.75 }],
                  garnish: [], optional: ['lime_wheel'], price: 11 },
  mojito:       { name: 'Mojito', glasses: ['highball'], ice: true, methods: ['built', 'shaken'],
                  ings: [{ id: 'white_rum', amt: 2 }, { id: 'lime', amt: 0.75 }, { id: 'simple', amt: 0.75 },
                         { id: 'mint', amt: 6 }, { id: 'soda', amt: 3, top: true }],
                  garnish: [['mint_sprig']], optional: ['lime_wheel'], price: 12 },
  mai_tai:      { name: 'Mai Tai', glasses: ['rocks'], ice: true, methods: ['shaken'],
                  ings: [{ id: 'aged_rum', amt: 1.5 }, { id: 'curacao', amt: 0.75 }, { id: 'orgeat', amt: 0.5 },
                         { id: 'lime', amt: 0.75 }, { id: 'dark_rum', amt: 0.5 }],
                  garnish: [['mint_sprig']], optional: ['lime_wheel', 'pineapple_wedge'], price: 14 },
  dark_stormy:  { name: "Dark 'n' Stormy", glasses: ['highball'], ice: true, methods: ['built'],
                  ings: [{ id: 'dark_rum', amt: 2 }, { id: 'ginger_beer', amt: 4, top: true }],
                  garnish: [['lime_wedge', 'lime_wheel']], price: 11 },
  painkiller:   { name: 'Painkiller', glasses: ['highball'], ice: true, methods: ['shaken'],
                  ings: [{ id: 'dark_rum', amt: 2 }, { id: 'pineapple', amt: 4, top: true },
                         { id: 'orange_juice', amt: 1 }, { id: 'coconut_cream', amt: 1 }],
                  garnish: [['pineapple_wedge']], optional: ['cherry'], price: 13 },
  // —— Aperitivo ——
  negroni:      { name: 'Negroni', glasses: ['rocks'], ice: true, methods: ['stirred'],
                  ings: [{ id: 'gin', amt: 1 }, { id: 'sweet_vermouth', amt: 1 }, { id: 'campari', amt: 1 }],
                  garnish: [['orange_peel']], price: 13 },
  aperol_spritz:{ name: 'Aperol Spritz', glasses: ['wine'], ice: true, methods: ['built'],
                  ings: [{ id: 'prosecco', amt: 3 }, { id: 'aperol', amt: 2 }, { id: 'soda', amt: 1, top: true }],
                  garnish: [['orange_slice']], price: 12 },
  americano:    { name: 'Americano', glasses: ['highball'], ice: true, methods: ['built'],
                  ings: [{ id: 'campari', amt: 1.5 }, { id: 'sweet_vermouth', amt: 1.5 }, { id: 'soda', amt: 3, top: true }],
                  garnish: [['orange_slice', 'orange_peel']], price: 11 },
  sbagliato:    { name: 'Negroni Sbagliato', glasses: ['rocks'], ice: true, methods: ['built'],
                  ings: [{ id: 'campari', amt: 1 }, { id: 'sweet_vermouth', amt: 1 }, { id: 'prosecco', amt: 1 }],
                  garnish: [['orange_slice', 'orange_peel']], price: 12 },
  boulevardier: { name: 'Boulevardier', glasses: ['coupe', 'rocks'], ice: 'any', methods: ['stirred'],
                  ings: [{ id: 'bourbon', amt: 1.5, alt: ['rye'] }, { id: 'campari', amt: 1 }, { id: 'sweet_vermouth', amt: 1 }],
                  garnish: [['orange_peel']], price: 14 },
  // —— Speakeasy ——
  old_fashioned:{ name: 'Old Fashioned', glasses: ['rocks'], ice: true, methods: ['built', 'stirred'],
                  ings: [{ id: 'bourbon', amt: 2, alt: ['rye'] }, { id: 'simple', amt: 0.25 }, { id: 'angostura', amt: 2 }],
                  garnish: [['orange_peel']], optional: ['cherry'], price: 14 },
  manhattan:    { name: 'Manhattan', glasses: ['coupe', 'rocks'], ice: 'any', methods: ['stirred'],
                  ings: [{ id: 'rye', amt: 2, alt: ['bourbon'] }, { id: 'sweet_vermouth', amt: 1 }, { id: 'angostura', amt: 2 }],
                  garnish: [['cherry']], price: 15 },
  martini:      { name: 'Martini', glasses: ['martini', 'coupe'], ice: false, methods: ['stirred'],
                  ings: [{ id: 'gin', amt: 2.5, alt: ['vodka'] }, { id: 'dry_vermouth', amt: 0.5 }],
                  garnish: [['lemon_twist', 'olive']], price: 15 },
  french_75:    { name: 'French 75', glasses: ['flute'], ice: false, methods: ['shaken'],
                  ings: [{ id: 'gin', amt: 1.5 }, { id: 'lemon', amt: 0.5 }, { id: 'simple', amt: 0.5 },
                         { id: 'prosecco', amt: 3, top: true }],
                  garnish: [['lemon_twist']], price: 15 },
  tom_collins:  { name: 'Tom Collins', glasses: ['highball'], ice: true, methods: ['shaken'],
                  ings: [{ id: 'gin', amt: 2 }, { id: 'lemon', amt: 1 }, { id: 'simple', amt: 0.5 }, { id: 'soda', amt: 3, top: true }],
                  garnish: [['lemon_wheel']], optional: ['cherry'], price: 13 },
  // —— Modern lounge ——
  cosmopolitan: { name: 'Cosmopolitan', glasses: ['coupe', 'martini'], ice: false, methods: ['shaken'],
                  ings: [{ id: 'vodka', amt: 1.5 }, { id: 'triple_sec', amt: 0.5 }, { id: 'lime', amt: 0.5 }, { id: 'cranberry', amt: 1 }],
                  garnish: [['orange_peel']], price: 15 },
  espresso_martini: { name: 'Espresso Martini', glasses: ['coupe', 'martini'], ice: false, methods: ['shaken'],
                  ings: [{ id: 'vodka', amt: 1.5 }, { id: 'kahlua', amt: 0.5 }, { id: 'simple', amt: 0.5 }, { id: 'espresso', amt: 1 }],
                  garnish: [['coffee_beans']], price: 16 },
  moscow_mule:  { name: 'Moscow Mule', glasses: ['mule'], ice: true, methods: ['built'],
                  ings: [{ id: 'vodka', amt: 2 }, { id: 'lime', amt: 0.5 }, { id: 'ginger_beer', amt: 4, top: true }],
                  garnish: [['lime_wheel', 'lime_wedge']], optional: ['mint_sprig'], price: 14 },
};

// Venues = bar settings, each with its own cocktail culture.
// wage is per hour (8-hour shift); tipRate is the typical tip % for a perfect drink.
const VENUES = [
  { id: 'dive', name: 'The Rusty Tap', culture: 'American Dive Bar', city: 'Memphis, TN',
    blurb: 'Cheap highballs, shots and the occasional sour. Fast hands, simple builds.',
    menu: ['vodka_soda', 'rum_coke', 'gin_tonic', 'whiskey_coke', 'screwdriver', 'whiskey_shot', 'whiskey_sour'],
    music: { url: 'audio/rusty-tap.mp3', vol: 0.28, xfade: 0.02 },
    wage: 8, tipRate: 0.20, spawn: 9, patience: 70, unlock: 0, minShifts: 0,
    pal: { wall: '#cf8f68', floor: '#cf9f6c', floor2: '#c79562', counter: '#8a5433', top: '#bd7e4a', accent: '#c4452f', mat: '#5b463b', art: 'brick' } },
  { id: 'cantina', name: 'Cantina Sol', culture: 'Mexican Cantina', city: 'San Antonio, TX',
    blurb: 'Agave country. Margaritas by the dozen, Palomas and Ranch Water on a hot night.',
    menu: ['margarita', 'paloma', 'ranch_water', 'tequila_shot', 'vodka_soda'],
    music: { url: 'audio/cantina-sol.mp3', vol: 0.3, xfade: 0.02 },
    wage: 9, tipRate: 0.20, spawn: 8.5, patience: 70, unlock: 150, minShifts: 2,
    pal: { wall: '#f3ab68', floor: '#f0c990', floor2: '#e9be82', counter: '#2f8076', top: '#4f9f92', accent: '#e0992a', mat: '#2b625c', art: 'bunting' } },
  { id: 'tiki', name: 'Lava Lounge', culture: 'Tiki Bar', city: 'Honolulu, HI',
    blurb: 'Rum, citrus and orgeat. Shaken, layered and garnished like a postcard.',
    menu: ['daiquiri', 'mojito', 'mai_tai', 'dark_stormy', 'painkiller'],
    music: { url: 'audio/lava-lounge.mp3', vol: 0.3, loop: 155.4 },      // 259 beats at 100 bpm
    wage: 9, tipRate: 0.20, spawn: 9.5, patience: 75, unlock: 300, minShifts: 4,
    pal: { wall: '#a3c795', floor: '#e4c08a', floor2: '#dbb57d', counter: '#8d5a34', top: '#c28c52', accent: '#ee6455', mat: '#604432', art: 'palms' } },
  { id: 'aperitivo', name: 'Bar Aperitivo', culture: 'Italian Aperitivo', city: 'Milan, Italy',
    blurb: 'Bitter, bubbly and balanced. Negronis stirred, Spritzes built.',
    menu: ['negroni', 'aperol_spritz', 'americano', 'sbagliato', 'boulevardier'],
    music: { url: 'audio/bar-aperitivo.mp3', vol: 0.28, loop: 195.2 },      // starts again as its last chord fades out
    wage: 10, tipRate: 0.15, spawn: 9.5, patience: 80, unlock: 450, minShifts: 6,
    pal: { wall: '#fbe6c4', floor: '#ecdab8', floor2: '#e4d0aa', counter: '#5b9072', top: '#84b694', accent: '#c4452f', mat: '#3f6a53', art: 'awning' } },
  // Its id is from when it was The Gilded Key, a speakeasy: saved careers and best scores go by the id, so it stays.
  { id: 'speakeasy', name: 'Club Throb', culture: 'LGBTQ+ Dance Club', city: 'New York, NY',
    blurb: 'Everybody is welcome here. Stirred classics and bubbles under the disco balls, for guests who know their specs.',
    menu: ['old_fashioned', 'manhattan', 'martini', 'french_75', 'tom_collins', 'whiskey_sour'],
    music: { url: 'audio/club-throb.mp3', vol: 0.29, loop: 235.48 },      // 124 bars at 126.4 bpm
    wage: 11, tipRate: 0.22, spawn: 10, patience: 80, unlock: 650, minShifts: 8,
    pal: { wall: '#5d4a88', floor: '#cbb5d8', floor2: '#c1a9d0', counter: '#6b4a8c', top: '#b57fae', accent: '#e2578f', mat: '#43345f', art: 'pride' } },
  { id: 'lounge', name: 'Skyline Lounge', culture: 'Modern Cocktail Lounge', city: 'Las Vegas, NV',
    blurb: 'High volume, high expectations. The whole classic menu, all night long.',
    menu: ['cosmopolitan', 'espresso_martini', 'moscow_mule', 'margarita', 'old_fashioned', 'martini', 'aperol_spritz', 'negroni'],
    music: { url: 'audio/skyline-lounge.mp3', vol: 0.25, xfade: 0.02 },
    wage: 12, tipRate: 0.22, spawn: 7.5, patience: 70, unlock: 900, minShifts: 10,
    pal: { wall: '#7793b5', floor: '#a9b7c6', floor2: '#9fadbd', counter: '#4c5878', top: '#7c8daf', accent: '#f2785f', mat: '#3a4460', art: 'skyline' } },
];

// Things the barback (or anyone) can grab from the stockroom.
const SUPPLIES = {
  ice:     { name: 'Ice Bucket',          target: 'ice',     color: '#cfefff' },
  bottles: { name: 'Bottle Crate',        target: 'bottles', color: '#e0c08a' },
  mixers:  { name: 'Juice & Syrup Batch', target: 'mixers',  color: '#ffd54f' },
  garnish: { name: 'Garnish Tub',         target: 'garnish', color: '#7cc142' },
};

const ECONOMY = {
  startCash: 150,
  dailyLiving: 30,     // food, transit, phone
  rent: 300,           // due every RENT_EVERY days
  rentEvery: 7,
  shiftHours: 8,
  shiftSeconds: 300,   // real-time length of a shift: 5 minutes (6pm → 2am)
};

// Score deductions for responsible-service mistakes (score = sales + tips − penalties).
const PENALTY = { minor: 50, drunk: 25 };

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DAY_BUSY = [0.8, 0.85, 0.9, 1.0, 1.3, 1.4, 1.0]; // crowd multiplier

const UPGRADES = [
  { id: 'shoes',  name: 'Non-Slip Shoes',      cost: 120, desc: 'Move 15% faster behind the bar.' },
  { id: 'tins',   name: 'Pro Shaker Tins',     cost: 90,  desc: 'Shake 35% faster.' },
  { id: 'spoon',  name: 'Weighted Bar Spoon',  cost: 70,  desc: 'Stir 35% faster.' },
  { id: 'cardio', name: 'Cardio Training',     cost: 80,  desc: 'Bartenders can sprint 40% longer.' },
  { id: 'charm',  name: 'Guest Service Course',cost: 150, desc: 'Guests wait 15% longer before walking out.' },
  { id: 'cart',   name: 'Barback Speed Cart',  cost: 110, desc: 'Barbacks carry 2 supplies at once and sprint longer.' },
];

// Players don't measure: adding an ingredient pours its standard measure — the most common
// spec amount for it across all recipes (used for stock levels, pour cost and glass fill).
const STANDARD_POUR = (() => {
  const seen = {};
  for (const r of Object.values(RECIPES)) for (const i of r.ings) [i.id, ...(i.alt || [])].forEach(id => (seen[id] = seen[id] || []).push(i.amt));
  const out = {};
  for (const id in INGREDIENTS) {
    const a = seen[id] || [1.5];
    const counts = {};
    a.forEach(x => (counts[x] = (counts[x] || 0) + 1));
    out[id] = +Object.entries(counts).sort((p, q) => q[1] - p[1] || q[0] - p[0])[0][0];
  }
  return out;
})();

// Difficulty = how many cocktails guests can order. tipMult rewards harder menus;
// careerShifts = shifts worked before Career mode unlocks the level.
//  size: number of drinks taken from the bar's own menu (easiest first) — 'bar' = the whole bar menu
//  extra: drinks borrowed from other bars' menus · all: every cocktail in the game
const DIFFICULTIES = [
  { id: 1, name: 'Rookie',            size: 3,     tipMult: 0.9,  careerShifts: 0,  desc: "The bar's 3 simplest drinks." },
  { id: 2, name: 'Bartender',         size: 5,     tipMult: 1.0,  careerShifts: 0,  desc: "5 drinks from the bar's menu." },
  { id: 3, name: 'Head Bartender',    size: 'bar', tipMult: 1.1,  careerShifts: 3,  desc: "The bar's full menu." },
  { id: 4, name: 'Bar Manager',       size: 'bar', extra: 6, tipMult: 1.25, careerShifts: 6, desc: 'Full menu plus 6 off-menu requests from other bars.' },
  { id: 5, name: 'Master Mixologist', all: true,   tipMult: 1.4,  careerShifts: 10,  desc: `Any of all ${Object.keys(RECIPES).length} cocktails, at any bar.` },
];

// Rough build difficulty: ingredients, technique and garnish all add work.
function recipeComplexity(id) {
  const r = RECIPES[id];
  return r.ings.length + (r.methods.includes('built') ? 0 : 1.5) + r.garnish.length * 0.5 + (r.glasses[0] === 'shot' ? -1 : 0);
}

function shiftMenu(venue, diffId) {
  const d = DIFFICULTIES.find(x => x.id === diffId) || DIFFICULTIES[2];
  if (d.all) return Object.keys(RECIPES);
  const own = venue.menu.slice().sort((a, b) => recipeComplexity(a) - recipeComplexity(b));
  const menu = d.size === 'bar' ? own : own.slice(0, d.size);
  if (d.extra) {
    const others = Object.keys(RECIPES).filter(id => !menu.includes(id));
    for (let i = 0; i < d.extra && others.length; i++) menu.push(others.splice(Math.floor(Math.random() * others.length), 1)[0]);
  }
  return menu;
}

function recipeStock(menu) {
  // Everything the shift's menu needs, plus some common distractors.
  const set = new Set(['vodka', 'gin', 'white_rum', 'tequila', 'bourbon', 'lime', 'lemon', 'simple', 'soda', 'cola', 'tonic', 'triple_sec']);
  const gar = new Set(['lime_wedge', 'lime_wheel', 'lemon_twist', 'orange_peel', 'cherry']);
  for (const id of menu) {
    const r = RECIPES[id];
    for (const i of r.ings) { set.add(i.id); (i.alt || []).forEach(a => set.add(a)); }
    for (const g of r.garnish) g.forEach(x => gar.add(x));
    (r.optional || []).forEach(x => gar.add(x));
  }
  const glasses = new Set();
  menu.forEach(id => RECIPES[id].glasses.forEach(g => glasses.add(g)));
  ['rocks', 'highball', 'coupe'].forEach(g => glasses.add(g));
  const order = Object.keys(INGREDIENTS);
  return {
    ings: order.filter(k => set.has(k)),
    garnishes: Object.keys(GARNISHES).filter(k => gar.has(k)),
    glasses: Object.keys(GLASSES).filter(k => glasses.has(k)),
  };
}
