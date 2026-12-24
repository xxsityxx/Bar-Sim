// Bar-Sim — menus, career save, shift setup, reports (DOM overlay on top of the canvas).
'use strict';

const SAVE_KEY = 'barsim_career_v1', OLD_SAVE_KEY = 'barshift_rush_career_v1';
const ui = () => document.getElementById('ui');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = n => (n < 0 ? '-$' : '$') + Math.abs(n).toFixed(2);

const Career = {
  data: null,
  load() {
    try { const raw = Store.get(SAVE_KEY, OLD_SAVE_KEY); this.data = raw ? JSON.parse(raw) : null; } catch (e) { this.data = null; }
    return this.data;
  },
  save() { Store.set(SAVE_KEY, JSON.stringify(this.data)); },
  wipe() { this.data = null; Store.remove(SAVE_KEY, OLD_SAVE_KEY); },
  fresh() {
    this.data = {
      day: 0, cash: ECONOMY.startCash, shifts: 0, scoreSum: 0, served: 0, bestShift: 0,
      unlocked: ['dive'], upgrades: {}, venue: 'dive', history: [],
      crew: [{ role: 'bartender' }, { role: 'off' }, { role: 'off' }, { role: 'off' }], aiBarback: true,
    };
    this.save();
    return this.data;
  },
};

// Personal best shift score per bar + difficulty (training kept separate — it has extra patience).
const BEST_KEY = 'barsim_best_v1', OLD_BEST_KEY = 'barshift_rush_best_v1';
function bestKey(cfg) { return `${cfg.venueId}|${cfg.difficulty || 3}|${cfg.mode === 'training' ? 'training' : 'play'}`; }
function loadBests() { try { return JSON.parse(Store.get(BEST_KEY, OLD_BEST_KEY)) || {}; } catch (e) { return {}; } }
function bestScore(cfg) { const b = loadBests()[bestKey(cfg)]; return b == null ? null : b; }
function saveBest(cfg, value) {
  const all = loadBests(), k = bestKey(cfg);
  if (all[k] != null && all[k] >= value) return false;
  all[k] = value;
  Store.set(BEST_KEY, JSON.stringify(all));
  return true;
}

const PLAYER_CONTROLS = [
  'Keyboard: WASD move · Space/E use (hold to shake/stir) · Q guest · L-Shift sprint · or Gamepad 1',
  'Keyboard: Arrows move · Enter use · / guest · R-Shift sprint · or Gamepad 2',
  'Gamepad 3: Stick move · A use · X guest · B/RT sprint',
  'Gamepad 4: Stick move · A use · X guest · B/RT sprint',
];
const PLAYER_DEVICES = ['Keyboard (WASD) or gamepad 1', 'Keyboard (arrows) or gamepad 2', 'Gamepad 3', 'Gamepad 4'];
// The bartender who speaks for each bar.
const HOSTS = { dive: 6, cantina: 1, tiki: 3, aperitivo: 0, speakeasy: 2, lounge: 7 };
const hostLook = venueId => PRESETS[HOSTS[venueId] || 0].look;
const TICK = '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5"/><path d="M7 12.5l3.5 3.5L17 9"/></svg>';
// A row of choices that belong together, one of them on.
const seg = (name, label, options, value) => `<div class="seg" role="radiogroup" aria-label="${esc(label)}">${options.map(([v, text]) => `<label><input type="radio" name="${name}" value="${v}" ${v === value ? 'checked' : ''}><span>${esc(text)}</span></label>`).join('')}</div>`;

function show(html) {
  const el = ui(), was = el.dataset.page; el.innerHTML = html; el.classList.add('open'); el.scrollTop = 0;
  const page = el.querySelector('[data-page]'), home = page.classList.contains('title');
  el.classList.toggle('home', home); el.dataset.page = page.dataset.page;
  if (!home) { el.insertAdjacentHTML('beforeend', '<canvas class="bits" aria-hidden="true"></canvas>'); page.classList.toggle('enter', was !== page.dataset.page); Menus.mount(el); }
  el.querySelectorAll('canvas.wall').forEach(c => View.wallThumb(c, VENUES.find(v => v.id === c.dataset.venue)));
}
const wall = v => `<canvas class="wall" data-venue="${v.id}" width="440" height="150"></canvas>`;
// Difficulty as cocktail glasses, filled up to n.
const pips = n => `<span class="pips" role="img" aria-label="${n} of 5">${[1, 2, 3, 4, 5].map(i => `<svg class="${i <= n ? '' : 'off'}" viewBox="0 0 18 20" aria-hidden="true"><path d="M2 2h14L9 10z"/><path d="M9 10v7M5 18h8"/></svg>`).join('')}</span>`;
const who = (name, color) => `<b class="who" style="background:${color}">${esc(name)}</b>`;
function hide() { const el = ui(); el.innerHTML = ''; el.classList.remove('open'); delete el.dataset.page; }
function on(id, fn) { const el = document.getElementById(id); if (el) el.addEventListener('click', () => { Sfx.unlock(); Sfx.blip(); fn(); }); }

function showHowTo() {
  const tap = TouchUI.on, step = (pic, title, text) => `<li class="step">${Menus.pic(pic)}<div><h3>${title}</h3><p>${text}</p></div></li>`;
  const part = (pic, title, items) => `<div class="card part">${Menus.pic(pic)}<h2>${title}</h2><ul>${items.map(i => `<li>${i}</li>`).join('')}</ul></div>`;
  show(Menus.page({ id: 'how', title: 'How to play', says: 'First shift? Here is how it goes.', body: `
    ${tap ? part('phone', 'On a phone or tablet', [
      '<b>Walk:</b> drag anywhere on the bar, or just <b>tap</b> where you want to go.',
      '<b>Use a station:</b> tap it (part of a well, the glass rack, the POS…). If it is out of reach you walk over first, then its list opens. <b>Tap an item</b> to pick it; tap anywhere else to close the list.',
      '<b>USE</b> does the same as tapping the station you are standing at. To shake or stir, <b>press and hold</b> on Tools or on the tin.',
      '<b>Serve:</b> tap the guest the drink is for, anywhere along the bar. You walk over by yourself if you need to. <b>GUEST</b> does the same for whoever is in front of you.',
      '<b>RUN</b> sprints while you hold it. <b>Book</b> opens the recipes and <b>Pause</b> stops the clock.']) : ''}
    <h2>Build the drink</h2>
    <ol class="steps">
      ${step('well', 'Work at a well', `Garnish, tools, ice, soda, and the bottles along the front, <b>mixers on the left, liquor on the right</b>. ${tap ? 'Tap' : 'Click'} the part you want while you stand there. Your <b>Glasses</b> and <b>POS</b> are behind you, and the <b>Sink</b> and <b>Washer</b> are between the wells.`)}
      ${step('rail', 'Start on the rail', 'Drinks are built on the <b>rail</b>, the steel mat along the top of the well. <b>Shaken or stirred?</b> Pick the <b>shaker tin</b> or <b>mixing glass</b> from Tools. <b>Built in the glass?</b> Turn around and pick the glass. Either one goes on your rail.')}
      ${step('ice', 'Add ice and ingredients', 'They go into whatever is on the rail, and the right measure pours itself. Get the <b>combination</b> right: a missing or extra ingredient ruins it.')}
      ${step('quick', 'Shake or stir', '<b>Hold</b> on Tools, or on the tin itself, until it <b>frosts over and sparkles</b>, then stop! Keep going and it is over-diluted. Then pick a glass, and the drink is <b>strained</b> into it on the rail.')}
      ${step('garnish', 'Garnish and serve', `Garnish the glass, then <b>${tap ? 'tap' : 'click'} the guest it is for</b>. You take it off the rail and hand it over, and walk there first if they are further along. ${tap ? 'Tapping' : 'Clicking'} a guest also checks an ID, cuts them off or clears their empty glass: the sign on them says which.${tap ? '' : ' On the keys, <b>Q</b> does it for the guest in front of you.'}`)}
      ${step('pos', 'Ring it in', 'At your own <b>POS</b>. No ring, no sale: if the guest leaves first, it is a free drink and a complaint.')}
    </ol>
    <div class="cols">
      ${part('score', 'Score big', [
        'Every shift is <b>5 minutes</b>. <b>Score = sales + tips</b>, rung in at the POS.',
        '<b>Speed pays:</b> serve a guest fast and they tip up to 5× more than one left waiting.',
        'Wrong drink? It is sent back: no sale, no tip.',
        `<b>ID?</b> guests: ${tap ? 'tap' : 'click'} them to check ID <b>before you pick up their drink</b>. Serve a <b>minor</b> and <b>the cops rush in</b>: you are stuck in a brawl for 3 seconds and lose <b>$${PENALTY.minor}</b>.`,
        `Serving an <b>intoxicated</b> guest brings the cops too, and costs <b>$${PENALTY.drunk}</b>. ${tap ? 'Tap' : 'Click'} them to cut them off instead.`,
        'Beat your <b>personal best</b> for each bar and difficulty, or beat your friends in a Sales Battle.'])}
      ${part('barback', 'The barback', [
        'Ice, bottles, juice and garnish <b>run out</b>. Glasses come back <b>dirty</b>.',
        'Barbacks grab supplies from the <b>Stockroom</b> and deliver them to the station, and bus dirty glasses to the <b>Glass Washer</b>.',
        'Guests set their <b>empty glasses back on the bar</b>. Bus them to the washer, or you run out of clean ones.',
        'Everyone can <b>sprint</b> (Shift) on a stamina bar, and barbacks sprint fastest. But a sprinting barback who crashes into a bartender knocks them to the floor, dropping (and smashing) whatever they held.',
        'No human barback? An AI barback works the shift.'])}
      ${part('pads', 'Multiplayer', [
        '1–4 players on one screen (keyboard + gamepads). Online: use Steam <b>Remote Play Together</b>.',
        '<b>Co-op:</b> one crew, one shared score. Chase your crew\'s best.',
        '<b>Sales Battle:</b> every bartender for themselves. The highest score (sales + tips) when the 5 minutes are up wins.'])}
      ${part('keys', 'Controls', [...PLAYER_CONTROLS.map(esc), 'Tab / Gamepad Y: recipe book · Esc / Start: pause'])}
    </div>`, foot: '<button id="b-back" class="primary">Back</button>' }));
  Menus.setHost(PRESETS[5].look, 'wink');
  on('b-back', showTitle);
}

// ——— Recipe book ————————————————————————————————————————————————
function recipeCard(id) {
  const r = RECIPES[id], sp = specLines(id);
  return `<div class="recipe">${Menus.pic('drink:' + id)}<div>
    <div class="rname">${esc(r.name)} <span>$${r.price}</span></div>
    <div class="rmeta">${esc(sp.glass)} · ${esc(sp.ice)} · <b>${esc(sp.method)}</b></div>
    <ul>${sp.ings.map((i, k) => `<li>${esc(i)} <span class="spec">${esc(sp.specs[k])}</span></li>`).join('')}</ul>
    <div class="rmeta">Garnish: ${esc(sp.garnish)}${r.optional ? ` <i>(optional: ${r.optional.map(g => GARNISHES[g].name).join(', ')})</i>` : ''}</div>
  </div></div>`;
}

// One bar's drinks at a time, with a tab for each bar.
const SIGNATURE = { dive: 'whiskey_coke', cantina: 'margarita', tiki: 'mai_tai', aperitivo: 'negroni', speakeasy: 'french_75', lounge: 'cosmopolitan' };
const bookHTML = () => `<div class="tabs pictures" id="bk-tabs">${VENUES.map(v => `<button data-bar="${v.id}">${Menus.pic('drink:' + SIGNATURE[v.id])}<span>${esc(v.name)}</span></button>`).join('')}</div><div id="bk-page"></div>`;
function openBook(first, turned) {
  const tabs = document.querySelectorAll('#bk-tabs button'), leaf = document.getElementById('bk-page');
  const turn = id => {
    const v = VENUES.find(x => x.id === id);
    tabs.forEach(b => { b.classList.toggle('on', b.dataset.bar === id); b.setAttribute('aria-pressed', b.dataset.bar === id); });
    leaf.innerHTML = `<h2>${esc(v.name)} <small>${esc(v.culture)}, ${v.menu.length} drinks</small></h2><div class="recipes">${v.menu.map(recipeCard).join('')}</div>`;
    leaf.classList.remove('turned'); void leaf.offsetWidth; leaf.classList.add('turned'); Menus.mount(leaf);
  };
  tabs.forEach(b => b.addEventListener('click', () => { Sfx.blip(); turn(b.dataset.bar); if (turned) turned(VENUES.find(v => v.id === b.dataset.bar)); }));
  turn(first);
}

function menuBookHTML(S) {
  const own = S.menu.filter(id => S.venue.menu.includes(id));
  const off = S.menu.filter(id => !S.venue.menu.includes(id));
  return `<h2>${esc(S.venue.name)} <small>${esc(S.diff.name)} · ${S.menu.length} drinks</small></h2>
    <div class="recipes">${own.map(recipeCard).join('')}</div>
    ${off.length ? `<h2>Off-menu requests <small>guests may ask for these too</small></h2><div class="recipes">${off.map(recipeCard).join('')}</div>` : ''}`;
}

function showBook(venueId, back) {
  show(Menus.page({ id: 'book', title: 'Recipe book', says: `All ${Object.keys(RECIPES).length} drinks, with their specs.`, body: bookHTML(), foot: '<button id="b-back" class="primary">Back</button>' }));
  Menus.setHost(PRESETS[4].look);
  openBook(venueId || 'dive', v => { Menus.setHost(hostLook(v.id)); Menus.say(v.blurb); });
  on('b-back', back);
}

// In-shift recipe book overlay (game keeps running — just like real service).
function toggleShiftBook(S) {
  const el = document.getElementById('book');
  if (el.classList.contains('open')) { el.classList.remove('open'); el.innerHTML = ''; return; }
  el.innerHTML = `<div class="bookhead">The bar is still running! <button id="book-x" class="bookx">Close</button></div>${menuBookHTML(S)}`;
  el.classList.add('open'); Menus.mount(el);
  document.getElementById('book-x').addEventListener('click', closeShiftBook);
}
function closeShiftBook() { const el = document.getElementById('book'); el.classList.remove('open'); el.innerHTML = ''; }

// ——— Crew / shift setup ——————————————————————————————————————————
const ROLES = [['bartender', 'Bartender'], ['barback', 'Barback'], ['off', 'Off']];
const crewCards = crew => `<div class="crew">${crew.map((c, i) => `
  <div class="crew-card crew-p${i} ${c.role === 'off' ? 'off' : ''}" data-card="${i}">
    <canvas class="stand" aria-hidden="true"></canvas>
    <div class="crew-who">${who('P' + (i + 1), PLAYER_COLORS[i])}<span class="small">${esc(PLAYER_DEVICES[i])}</span><button class="mini" data-look="${i}" aria-label="Edit player ${i + 1}'s look">Edit look</button></div>
    ${seg('role' + i, `Player ${i + 1}`, i ? ROLES : ROLES.slice(0, 2), c.role)}
  </div>`).join('')}</div>`;

const readCrew = () => [0, 1, 2, 3].map(i => ({ role: document.querySelector(`input[name=role${i}]:checked`).value }));

function showSetup({ mode }) {
  const career = mode === 'career';
  const d = career ? Career.data : null;
  const venues = career ? VENUES.filter(v => d.unlocked.includes(v.id)) : VENUES;
  const st = Game.setup = Game.setup || { venue: 'dive', crew: [{ role: 'bartender' }, { role: 'off' }, { role: 'off' }, { role: 'off' }], team: 'coop', ai: true, difficulty: 2 };
  const crew = career ? d.crew : st.crew;
  const venueSel = career ? d.venue : st.venue;
  const diffOpen = diff => !career || d.shifts >= diff.careerShifts;
  let diffSel = (career ? d.difficulty : st.difficulty) || 2;
  if (!diffOpen(DIFFICULTIES.find(x => x.id === diffSel))) diffSel = 2;
  const venueCard = v => `
      <label class="venue pickable">
        <input type="radio" name="venue" value="${v.id}" ${v.id === venueSel ? 'checked' : ''}>${TICK}${wall(v)}
        <b>${esc(v.name)}</b><span>${esc(v.culture)}</span><span>${esc(v.city)}</span><em class="blurb">${esc(v.blurb)}</em>
      </label>`;
  const diffCard = df => {
    const open = diffOpen(df);
    return `<label class="diff pickable ${open ? '' : 'locked'}">
        <input type="radio" name="diff" value="${df.id}" ${df.id === diffSel ? 'checked' : ''} ${open ? '' : 'disabled'}>${TICK}
        ${pips(df.id)}
        <strong>${esc(df.name)}</strong><em>${esc(df.desc)}</em>
        <span class="small">${open ? `Tips ×${df.tipMult}` : `Unlocks after ${df.careerShifts} shifts`}</span>
      </label>`;
  };
  const chosen = name => document.querySelector(`input[name=${name}]:checked`).value;
  const best = () => {
    const b = bestScore({ venueId: chosen('venue'), difficulty: +chosen('diff'), mode });
    return b != null ? `Your best here is ${money(b)}. Beat it!` : mode === 'training' ? 'Specs on every ticket. Take your time!' : 'No best score here yet. Go and set one!';
  };
  show(Menus.page({
    id: 'setup', title: career ? `Day ${d.day + 1}: ${DAYS[d.day % 7]} shift` : mode === 'training' ? 'Training' : 'Quick play', says: 'Where are we working tonight?',
    body: `
    <h2>Pick a bar</h2>
    <div class="venues">${venues.map(venueCard).join('')}</div>
    <h2>Difficulty <small>how many cocktails guests can order</small></h2>
    <div class="diffs">${DIFFICULTIES.map(diffCard).join('')}</div>
    <h2 class="crew-h">Crew <small>1 to 4 players on this screen, gamepads found: <b id="padn">${Input.padCount()}</b></small></h2>
    ${crewCards(crew)}
    <div class="opts">
      ${career ? '' : `<div class="setup-mode">${seg('team', 'Mode', [['coop', 'Co-op: one crew'], ['versus', 'Sales Battle: most sales wins']], st.team)}</div>`}
      <label class="check"><input type="checkbox" id="ai" ${(career ? d.aiBarback : st.ai) ? 'checked' : ''}> AI barback when no player is barbacking</label>
    </div>`,
    foot: '<p id="warn" role="alert"></p><button id="b-back">Back</button><button id="b-go" class="primary big-go">Start shift</button>',
  }));
  Menus.setHost(hostLook(venueSel));
  document.querySelectorAll('[data-card]').forEach(card => {
    const i = +card.dataset.card, c = card.querySelector('canvas'), stand = role => Menus.person(c, Looks.get(i), { s: 0.96, foot: 114, outfit: role === 'barback' ? 'barback' : 'bartender', act: role === 'off' ? 'calm' : 'hip' });
    let p = stand(crew[i].role);
    card.querySelectorAll('input').forEach(r => r.addEventListener('change', () => { Sfx.blip(); card.classList.toggle('off', r.value === 'off'); p.canvas = document.createElement('canvas'); p = stand(r.value); if (r.value !== 'off') Menus.perform(p, 'cheer', 0.7, 240); }));
  });
  document.querySelectorAll('input[name=venue]').forEach(r => r.addEventListener('change', () => { Sfx.blip(); const v = VENUES.find(x => x.id === r.value); Menus.setHost(hostLook(v.id)); Menus.say(v.blurb); }));
  document.querySelectorAll('input[name=diff]').forEach(r => r.addEventListener('change', () => { Sfx.blip(); Menus.say(best(), 'cheer'); }));
  on('b-back', career ? showHub : showTitle);
  document.querySelectorAll('[data-look]').forEach(b => b.addEventListener('click', () => {
    Sfx.blip();
    if (career) d.crew = readCrew(); else Object.assign(st, { crew: readCrew() });
    showCreator(+b.dataset.look, () => showSetup({ mode }));
  }));
  on('b-go', () => {
    const venue = document.querySelector('input[name=venue]:checked').value;
    const crewNow = readCrew();
    const active = crewNow.filter(c => c.role !== 'off');
    const stop = why => { document.getElementById('warn').textContent = why; Menus.say(why, 'wow'); };
    if (!active.some(c => c.role === 'bartender')) return stop('You need at least one bartender.');
    // Active players must be contiguous from P1 so controls map cleanly.
    const firstOff = crewNow.findIndex(c => c.role === 'off');
    if (firstOff !== -1 && crewNow.slice(firstOff).some(c => c.role !== 'off')) return stop('Fill player slots in order (P1, P2, P3…).');
    const ai = document.getElementById('ai').checked;
    const team = career ? 'coop' : chosen('team');
    if (team === 'versus' && active.filter(c => c.role === 'bartender').length < 2) return stop('Sales Battle needs at least 2 bartenders.');
    const difficulty = +document.querySelector('input[name=diff]:checked').value;
    if (career) { d.venue = venue; d.crew = crewNow; d.aiBarback = ai; d.difficulty = difficulty; Career.save(); }
    else Object.assign(st, { venue, crew: crewNow, team, ai, difficulty });
    document.getElementById('warn').textContent = '';
    Menus.perform(Menus.host, 'cheer', 1, 420);
    Title.pick(document.getElementById('b-go'), () => startShift({
      venueId: venue, mode, team, roles: active.map(c => c.role), aiBarback: ai, difficulty,
      upgrades: career ? d.upgrades : {}, dayIndex: career ? d.day : 4,
    }));
  });
}

// ——— Career hub ————————————————————————————————————————————————————
function showHub(tab = 'work') {
  Game.state = 'menu';
  const d = Career.data || Career.load();
  if (!d) return showTitle();
  const daysToRent = ECONOMY.rentEvery - (d.day % ECONOMY.rentEvery);
  const rep = d.served ? Math.round(d.scoreSum / d.served) : 0;
  const tabs = { work: ['Work a shift', 'new'], shop: ['Gear shop', 'shop'], certs: ['Bar certifications', 'certs'], book: ['Recipe book', 'book'] };
  const busy = DAY_BUSY[d.day % 7], today = DAYS[d.day % 7];
  const talk = { work: `It's ${today}. ${busy >= 1.3 ? 'We are going to get slammed!' : busy >= 1 ? 'It should be busy.' : 'It should be a slow one.'}`, shop: d.cash < Math.min(...UPGRADES.map(u => u.cost)) ? 'Save up a little first.' : 'What could we use?', certs: 'New bars pay better. Get certified!', book: 'Know your specs before you clock in.' };
  let body = '';
  if (tab === 'work') {
    const v = VENUES.find(x => x.id === d.venue) || VENUES[0];
    body = `<div class="card today">${wall(v)}<div><h2>${esc(v.name)}</h2>
      <p>Today is <b>${DAYS[d.day % 7]}</b> (crowd: ${DAY_BUSY[d.day % 7] >= 1.3 ? '<b class="hot">slammed</b>' : DAY_BUSY[d.day % 7] >= 1 ? 'busy' : 'slow'}).
      This shift pays <b>$${v.wage}/hr</b> plus tips.</p>
      <p class="small">After every shift you pay ${money(ECONOMY.dailyLiving)} living costs. Rent of ${money(ECONOMY.rent)} is due every ${ECONOMY.rentEvery} days — can't pay it and you're evicted.</p></div></div>`;
  } else if (tab === 'shop') {
    body = `<div class="grid">${UPGRADES.map(u => {
      const owned = d.upgrades[u.id];
      return `<div class="card shop gear ${owned ? 'owned' : ''}">${owned ? TICK : ''}${Menus.pic(u.id)}<b>${esc(u.name)}</b><p>${esc(u.desc)}</p>
        <button data-buy="${u.id}" class="${owned ? '' : 'buy'}" ${owned || d.cash < u.cost ? 'disabled' : ''}>${owned ? 'Owned' : 'Buy ' + money(u.cost)}</button></div>`;
    }).join('')}</div>`;
  } else if (tab === 'certs') {
    body = `<div class="grid">${VENUES.map(v => {
      const has = d.unlocked.includes(v.id);
      const can = d.cash >= v.unlock && d.shifts >= v.minShifts;
      return `<div class="card shop ${has ? 'owned' : ''}">${has ? TICK : ''}${wall(v)}<b>${esc(v.name)}</b>
        <p>${esc(v.culture)} · ${esc(v.city)}<br><span class="small">${esc(v.blurb)}</span></p>
        <p class="small">Pay $${v.wage}/hr · tips ~${Math.round(v.tipRate * 100)}%</p>
        ${has ? '<button disabled>Certified</button>' :
          `<button data-cert="${v.id}" class="buy" ${can ? '' : 'disabled'}>Certify ${money(v.unlock)}${d.shifts < v.minShifts ? ` · needs ${v.minShifts} shifts` : ''}</button>`}</div>`;
    }).join('')}</div>`;
  } else if (tab === 'book') {
    body = bookHTML();
  }
  show(Menus.page({ id: 'hub', title: `Day ${d.day + 1}: ${today}`, says: talk[tab], body: `
    <div class="hub-top">
      <div><div class="big ${d.cash < 50 ? 'bad' : ''}">${money(d.cash)}</div><div class="small">cash</div></div>
      <div><div class="big">${daysToRent} ${daysToRent === 1 ? 'day' : 'days'}</div><div class="small">until rent (${money(ECONOMY.rent)})</div></div>
      <div><div class="big">${d.bestShift ? money(d.bestShift) : '—'}</div><div class="small">best shift score</div></div>
      <div><div class="big">${rep ? rep + '%' : '—'}</div><div class="small">avg drink score · ${d.shifts} shifts</div></div>
    </div>
    <div class="tabs pictures" id="hub-tabs">${Object.entries(tabs).map(([k, [n, p]]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}" aria-pressed="${k === tab}">${Menus.pic(p)}<span>${n}</span></button>`).join('')}</div>
    <div id="hub-body">${body}</div>`,
    foot: '<button id="b-quit">Save and quit to title</button><button id="b-shift" class="primary big-go">Set up shift</button>' }));
  Menus.setHost(Looks.get(0));
  if (tab === 'book') openBook('dive', v => Menus.say(v.blurb, 'cheer'));
  document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { Sfx.blip(); showHub(b.dataset.tab); Menus.wake(document.querySelector('.tabs .on')); Menus.perform(Menus.host, 'hip', 0.1, 240); }));
  document.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => {
    const u = UPGRADES.find(x => x.id === b.dataset.buy);
    if (d.cash < u.cost) return;
    d.cash -= u.cost; d.upgrades[u.id] = true; Career.save(); Sfx.cash(); Title.celebrate(b); showHub('shop'); Menus.say('Sold! That will help.', 'cheer');
  }));
  document.querySelectorAll('[data-cert]').forEach(b => b.addEventListener('click', () => {
    const v = VENUES.find(x => x.id === b.dataset.cert);
    d.cash -= v.unlock; d.unlocked.push(v.id); d.venue = v.id; Career.save(); Sfx.cash(); Title.celebrate(b); showHub('certs'); Menus.say(`Welcome to ${v.name}!`, 'cheer');
  }));
  on('b-shift', () => showSetup({ mode: 'career' }));
  on('b-quit', () => { Career.save(); showTitle(); });
}

// ——— Shift report ——————————————————————————————————————————————————
function showReport(R) {
  Game.state = 'menu';
  let careerBlock = '', over = null;
  if (R.mode === 'career') {
    const d = Career.data;
    const wage = R.venue.wage * ECONOMY.shiftHours;
    const rentDue = (d.day + 1) % ECONOMY.rentEvery === 0;
    const lines = [];
    d.cash += wage + R.tips - R.penalties - ECONOMY.dailyLiving;
    lines.push(['Wage', `$${R.venue.wage}/hr × ${ECONOMY.shiftHours}h`, wage], ['Tips', '', R.tips]);
    if (R.penalties) lines.push(['Penalties', 'responsible-service fines', -R.penalties]);
    lines.push(['Living costs', 'food · transit · phone', -ECONOMY.dailyLiving]);
    if (rentDue) { d.cash -= ECONOMY.rent; lines.push(['Rent', 'weekly', -ECONOMY.rent]); }
    d.day++; d.shifts++; d.served += R.graded; d.scoreSum += R.avgScore * R.graded;
    d.bestShift = Math.max(d.bestShift || 0, R.score);
    d.history.push({ day: d.day, venue: R.venue.id, score: R.score, sales: R.sales, tips: R.tips });
    if (d.cash < 0) over = { title: 'Evicted', why: `You couldn't make rent. Money management matters as much as your Margaritas.` };
    if (over) Career.wipe(); else Career.save();
    careerBlock = over ? '' : `<div class="card"><h2>Pay</h2><table>${lines.map(([a, b, c]) =>
      `<tr><td>${a}</td><td class="small">${b}</td><td class="num ${c < 0 ? 'bad' : 'good'}">${money(c)}</td></tr>`).join('')}
      <tr class="tot"><td>Cash now</td><td></td><td class="num">${money(d.cash)}</td></tr></table></div>`;
  }
  const pScore = p => p.stats.sales + p.stats.tips - p.stats.penalties;
  const winner = R.versus ? R.ranking[0] : null;
  const mvp = !R.versus && R.ranking.length > 1 ? R.ranking[0] : null;
  // Personal best (solo / co-op only — a Sales Battle is about beating each other).
  const prevBest = R.versus ? null : bestScore(Game.lastCfg);
  const newBest = !R.versus && R.score > 0 && saveBest(Game.lastCfg, R.score);
  const title = over ? over.title : R.versus ? `${winner.name} wins!` : newBest ? 'New personal best!' : 'Time!';
  const sub = over ? over.why : R.versus ? `${money(pScore(winner))} — top score in the Sales Battle`
    : `${R.venue.name} · ${R.difficulty.name} (${R.menuSize} drinks)${prevBest != null && !newBest ? ` · best to beat: ${money(prevBest)}` : ''}`;
  const pRows = R.players.filter(p => !p.ai || p.stats.restocks || p.stats.bussed).map(p => `<tr>
      <td>${who(p.ai ? 'AI barback' : p.name, p.ai ? '#7a5440' : p.color)}${winner && winner.name === p.name ? '<span class="won">Winner</span>' : ''}${mvp && mvp.name === p.name ? '<span class="won">MVP</span>' : ''}</td>
      <td>${p.role}</td><td class="num"><b>${p.role === 'bartender' ? money(pScore(p)) : '—'}</b></td>
      <td class="num">${money(p.stats.sales)}</td><td class="num">${money(p.stats.tips)}</td>
      <td class="num">${p.stats.penalties ? `<span class="bad">${money(-p.stats.penalties)}</span>` : '—'}</td>
      <td class="num">${p.stats.served}</td><td class="num">${p.stats.graded ? Math.round(p.stats.scoreSum / p.stats.graded) + '%' : '—'}</td>
      <td class="num">${p.stats.restocks}/${p.stats.bussed}</td><td class="num">${p.stats.knockdowns}/${p.stats.crashes}</td></tr>`).join('');
  const mistakes = R.mistakes.length ? `<ul class="mistakes">${R.mistakes.map(([m, n]) => `<li>${esc(m)}${n > 1 ? ` <b>×${n}</b>` : ''}</li>`).join('')}</ul>` : '<p class="good">No mistakes on the drinks you served. Clean shift!</p>';
  const incidents = R.incidents.length ? `<ul class="mistakes">${R.incidents.map(i => `<li><b class="${i.type === 'penalty' ? 'bad' : ''}">${i.type === 'penalty' ? 'Penalty' : 'Complaint'}</b> (${esc(i.who)}): ${esc(i.reason)}</li>`).join('')}</ul>` : '<p class="good">No complaints.</p>';
  show(Menus.page({ id: 'report', title, says: over ? 'Oh no. Try again?' : newBest ? 'That is a new best. Nice work!' : R.versus ? 'What a battle!' : R.perfect && R.perfect === R.served ? 'Every drink was perfect!' : 'Good shift. Here is how it went.', body: `
    <p class="tag">${esc(sub)}</p>
    <div class="hub-top">
      <div><div class="big">${money(R.score)}</div><div class="small">score${newBest ? ', new best' : ''}</div></div>
      <div><div class="big">${R.served}</div><div class="small">drinks · ${R.perfect} perfect</div></div>
      <div><div class="big">${R.served ? (ECONOMY.shiftSeconds / R.served).toFixed(1) + 's' : '—'}</div><div class="small">per drink</div></div>
      <div><div class="big">${money(R.sales)}</div><div class="small">sales</div></div>
      <div><div class="big good">${money(R.tips)}</div><div class="small">tips</div></div>
      <div><div class="big ${R.unrungLost ? 'bad' : ''}">${money(R.lostSales)}</div><div class="small">lost, ${R.unrungLost} never rung in</div></div>
      <div><div class="big">${R.knockdowns}</div><div class="small">knockdowns · ${R.broken} glasses broken</div></div>
    </div>
    <div class="card"><h2>${R.versus ? 'Sales Battle standings' : 'Crew'}</h2>
      <div class="scroll"><table class="crew-table"><tr><th>Player</th><th>Role</th><th>Score</th><th>Sales</th><th>Tips</th><th>Penalties</th><th>Drinks</th><th>Accuracy</th><th>Restock/Bussed</th><th>Down/Crashes</th></tr>${pRows}</table></div></div>
    ${careerBlock}
    <div class="cols">
      <div class="card"><h2>Drink mistakes: study these</h2>${mistakes}</div>
      <div class="card"><h2>Guest incidents</h2>${incidents}</div>
    </div>`, foot: `
      ${R.mode === 'career' ? (over ? '<button id="b-title" class="primary">Back to title</button>' : '<button id="b-hub" class="primary">Continue</button>')
        : '<button id="b-title">Title</button><button id="b-again" class="primary big-go">Play again</button>'}` }));
  Menus.setHost(hostLook(R.venue.id), over ? 'sad' : 'hip');
  if (newBest || R.versus) Menus.perform(Menus.host, 'cheer', 2.5, 480);
  on('b-hub', () => showHub());
  on('b-title', showTitle);
  const again = document.getElementById('b-again'); if (again) again.addEventListener('click', () => { Menus.perform(Menus.host, 'cheer', 1, 420); Title.pick(again, () => startShift(Game.lastCfg)); });
}

function showPause() {
  const el = document.getElementById('pause');
  el.innerHTML = `<div class="screen small-screen"><h1>Paused</h1>
    <div class="sheet menu"><button id="p-resume" class="primary">Resume</button><button id="p-book">Recipe book</button><button id="p-sound">Sound: ${Sfx.isMuted() ? 'off' : 'on'}</button>${TouchUI.canFullscreen ? '<button id="p-full">Full screen</button>' : ''}<button id="p-quit">Quit shift (no pay)</button></div></div>`;
  el.classList.add('open'); Menus.mount(el);
  on('p-resume', resume);
  on('p-book', () => { resume(); toggleShiftBook(Game.S); });
  on('p-sound', () => { Sfx.toggleMute(); document.getElementById('p-sound').firstChild.textContent = 'Sound: ' + (Sfx.isMuted() ? 'off' : 'on'); });
  on('p-full', () => TouchUI.fullscreen());
  on('p-quit', () => {
    el.classList.remove('open'); closeShiftBook();
    Game.paused = false; Game.S = null;
    if (Game.lastCfg.mode === 'career') showHub(); else showTitle();
  });
}
function resume() { document.getElementById('pause').classList.remove('open'); Game.paused = false; }

// ——— Character creator ————————————————————————————————————————————————
// Everything is its own piece, so any item goes with any other: a category per kind of thing, and one row of buttons per slot.
const CREATOR_TABS = [
  ['outfits', 'Outfits', []],
  ['hair', 'Hair and face', [['skin', 'Skin'], ['hairColor', 'Hair color'], ['hairStyle', 'Hairstyle'], ['facialHair', 'Facial hair'], ['face', 'Face'], ['tattoo', 'Tattoos']]],
  ['clothes', 'Clothes', [['top', 'Tops'], ['vest', 'Waistcoats'], ['jacket', 'Jackets'], ['apron', 'Aprons'], ['bottoms', 'Bottoms'], ['shoes', 'Shoes']]],
  ['extras', 'Extras', [['head', 'Hats and hair pieces'], ['eyes', 'Glasses'], ['neck', 'Ties'], ['necklace', 'Necklaces'], ['ears', 'Earrings'], ['nose', 'Nose'], ['watch', 'Watch'], ['tool', 'On the belt']]],
];
function thumbCanvas(w, h, draw) {
  const c = document.createElement('canvas'), k = 2;
  c.width = w * k; c.height = h * k; c.style.width = w + 'px'; c.style.height = h + 'px';
  const x = c.getContext('2d'); x.scale(k, k); draw(x);
  return c;
}
const optionThumb = (group, id, look) => thumbCanvas(80, 66, x => { x.translate(40, 33); x.scale(0.84, 0.84); drawOption(x, group, id, look); });
const faceThumb = look => thumbCanvas(46, 46, x => { x.translate(22, 27); x.scale(0.72, 0.72); drawHead(x, { look: Object.assign({}, look, { skinColor: optColor('skin', look.skin) }), expr: 'neutral' }, 'front', 0); });
const personThumb = look => thumbCanvas(104, 132, x => drawPerson(x, { x: 52, y: 125, s: 1.17, view: 'front', look, pose: 'idle', expr: 'neutral', outfit: 'bartender' }, 0));

function showCreator(slot, back) {
  Game.state = 'menu';
  const TURNS = [['front', 1], ['side', 1], ['back', 1], ['side', -1]];
  let look = Looks.get(slot), tab = 'outfits', turn = 0, expr = 'neutral', glad = 0, spin = 0, clock = 0;
  const $ = id => document.getElementById(id), me = Title.art.hopper();
  const wear = l => { look = l; Looks.set(slot, look); glad = clock + 0.9; Title.art.hop(me, 330); const f = document.querySelector('#cc-slots .on canvas'); if (f) f.replaceWith(faceThumb(look)); };
  show(Menus.page({ id: 'looks', cls: 'creator', title: 'Dress your bartenders', host: false, extra: '<div class="tabs pictures" id="cc-slots" role="group" aria-label="Player"></div>', body: `
    <div class="cc">
      <div class="cc-left">
        <canvas id="cc-canvas" width="720" height="840"></canvas>
        <div class="chips"><button class="mini" id="cc-turn">Turn</button><button class="mini" id="cc-expr" aria-label="Change expression">Mood</button><button class="mini" id="cc-random">Surprise me</button></div>
      </div>
      <div class="cc-right"><div class="tabs" id="cc-tabs"></div><div id="cc-opts"></div></div>
    </div>`, foot: '<button id="cc-done" class="primary">Done</button>' }));
  const slots = () => {
    $('cc-slots').innerHTML = [0, 1, 2, 3].map(i => `<button class="${i === slot ? 'on' : ''}" data-slot="${i}" aria-pressed="${i === slot}" aria-label="Player ${i + 1}"><i></i><span>P${i + 1}</span></button>`).join('');
    $('cc-slots').querySelectorAll('button').forEach(b => { b.firstElementChild.replaceWith(faceThumb(Looks.get(+b.dataset.slot))); b.addEventListener('click', () => { Sfx.blip(); slot = +b.dataset.slot; look = Looks.get(slot); Title.art.hop(me, 420); slots(); options(); }); });
  };
  // The small pictures use the person's own skin and hair, so they are redrawn when those change.
  const options = () => {
    $('cc-tabs').innerHTML = CREATOR_TABS.map(([id, name]) => `<button class="mini ${id === tab ? 'on' : ''}" data-tab="${id}" aria-pressed="${id === tab}">${name}</button>`).join('');
    $('cc-tabs').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { Sfx.blip(); tab = b.dataset.tab; options(); }));
    const el = $('cc-opts');
    if (tab === 'outfits') {
      el.innerHTML = `<h2>Start from a whole look</h2><div class="opts-row">${PRESETS.map(p => `<button class="thumb person" data-preset="${p.id}"><i></i><em>${esc(p.name)}</em></button>`).join('')}</div>
        <p class="small">Then swap any piece under Hair and face, Clothes and Extras.</p>`;
      el.querySelectorAll('[data-preset]').forEach(b => {
        const p = PRESETS.find(q => q.id === b.dataset.preset);
        b.classList.toggle('sel', Object.keys(p.look).every(g => p.look[g] === look[g]));
        b.querySelector('i').replaceWith(personThumb(p.look));
        b.addEventListener('click', () => { Sfx.blip(); wear(Object.assign({}, p.look)); el.querySelectorAll('.sel').forEach(q => q.classList.remove('sel')); b.classList.add('sel'); });
      });
      return;
    }
    el.innerHTML = CREATOR_TABS.find(t => t[0] === tab)[2].map(([g, label]) => `<h2>${label}</h2><div class="opts-row" data-group="${g}">${LOOK_OPTIONS[g].map(o => {
      const cls = look[g] === o.id ? 'sel' : '', a = `data-id="${o.id}" aria-pressed="${look[g] === o.id}"`;
      return o.color ? `<button class="swatch ${cls}" ${a} title="${esc(o.name)}" aria-label="${esc(o.name)}" style="background:${o.color}"></button>` : `<button class="thumb ${cls}" ${a}><i></i><em>${esc(o.name)}</em></button>`;
    }).join('')}</div>`).join('');
    const pictures = () => el.querySelectorAll('.thumb').forEach(b => b.firstElementChild.replaceWith(optionThumb(b.parentElement.dataset.group, b.dataset.id, look)));
    pictures();
    el.querySelectorAll('.opts-row button').forEach(b => b.addEventListener('click', () => {
      Sfx.blip();
      const g = b.parentElement.dataset.group;
      wear(Object.assign({}, look, { [g]: b.dataset.id }));
      b.parentElement.querySelectorAll('button').forEach(q => { q.classList.toggle('sel', q === b); q.setAttribute('aria-pressed', q === b); });
      if (g === 'skin' || g === 'hairColor' || g === 'hairStyle') pictures();
    }));
  };
  slots(); options();
  on('cc-turn', () => { turn = (turn + 1) % TURNS.length; });
  on('cc-expr', () => { expr = EXPRESSIONS[(EXPRESSIONS.indexOf(expr) + 1) % EXPRESSIONS.length]; });
  on('cc-random', () => { spin = Title.art.calm() ? 0 : clock + 0.42; wear(Object.assign(randomLook(), Math.random() < 0.35 ? { apron: pick(LOOK_OPTIONS.apron).id } : {})); options(); });
  on('cc-done', () => { Looks._cache = null; back(); });
  const cv = $('cc-canvas'), x = cv.getContext('2d'), t0 = performance.now(), room = Title.art.sheet(360, 420, 2, g => { g.translate(-120, 0); View.room(g, VENUES[3], 640, 420, []); });
  const tick = now => {
    if (!document.body.contains(cv)) return;
    const t = (now - t0) / 1000, dt = Math.min(0.04, t - clock), [view, flip] = TURNS[t < spin ? Math.floor((spin - t) / 0.07) % 4 : turn]; clock = t;
    Title.art.move(me, dt);
    x.setTransform(2, 0, 0, 2, 0, 0);
    x.drawImage(room, 0, 0, 360, 420);
    x.fillStyle = 'rgba(96,52,20,0.22)'; x.beginPath(); x.ellipse(180, 394, 77 * (1 + me.y / 300), 18 * (1 + me.y / 300), 0, 0, Math.PI * 2); x.fill();
    x.translate(180, 392 + me.y); x.scale(1 - me.sq * 0.4, 1 + me.sq * 0.55);
    drawPerson(x, { x: 0, y: 0, floating: true, s: 3.55, view, flip, look, pose: view === 'front' ? 'hip' : 'idle', outfit: 'bartender', expr: t < glad && expr === 'neutral' ? 'happy' : expr, seed: slot }, t);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
