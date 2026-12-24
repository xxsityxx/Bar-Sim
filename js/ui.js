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

function show(html) {
  const el = ui(); el.innerHTML = html; el.classList.add('open'); el.scrollTop = 0;
  el.classList.toggle('home', !!el.querySelector('.title'));
  el.querySelectorAll('canvas.wall').forEach(c => View.wallThumb(c, VENUES.find(v => v.id === c.dataset.venue)));
}
const wall = v => `<canvas class="wall" data-venue="${v.id}" width="440" height="150"></canvas>`;
// Difficulty as cocktail glasses, filled up to n.
const pips = n => `<span class="pips" role="img" aria-label="${n} of 5">${[1, 2, 3, 4, 5].map(i => `<svg class="${i <= n ? '' : 'off'}" viewBox="0 0 18 20" aria-hidden="true"><path d="M2 2h14L9 10z"/><path d="M9 10v7M5 18h8"/></svg>`).join('')}</span>`;
const who = (name, color) => `<b class="who" style="background:${color}">${esc(name)}</b>`;
function hide() { const el = ui(); el.innerHTML = ''; el.classList.remove('open'); }
function on(id, fn) { const el = document.getElementById(id); if (el) el.addEventListener('click', () => { Sfx.unlock(); Sfx.blip(); fn(); }); }

// ——— Title ———————————————————————————————————————————————————————
function showTitle() {
  Game.state = 'menu';
  const save = Career.load();
  show(`
  <div class="screen title">
    <div class="logo">Bar-Sim</div>
    <p class="tag">Real specs, real guests, five minutes on the clock.</p>
    <div class="menu">
      ${save ? `<button id="b-continue" class="primary">Continue career <small>Day ${save.day + 1}, ${money(save.cash)}</small></button>` : ''}
      <button id="b-new" class="${save ? '' : 'primary'}">New career</button>
      <button id="b-quick">Quick play <small>Any bar, 1 to 4 players</small></button>
      <button id="b-train">Training <small>Specs on every ticket, patient guests</small></button>
      <button id="b-looks">Dress your bartenders <small>Hair, clothes and extras</small></button>
      <button id="b-book">Recipe book</button>
      <button id="b-how">How to play</button>
    </div>
    <p class="foot">Built on the Bar-Shift Academy curriculum · <a href="#" id="b-mute">Sound: ${Sfx.isMuted() ? 'off' : 'on'}</a>${TouchUI.canFullscreen ? ' · <a href="#" id="b-full">Full screen</a>' : ''}</p>
  </div>`);
  on('b-continue', showHub);
  on('b-new', () => {
    if (save && !confirm('Start a new career? Your current career will be erased.')) return;
    Career.fresh(); showHub();
  });
  on('b-quick', () => showSetup({ mode: 'quick' }));
  on('b-train', () => showSetup({ mode: 'training' }));
  on('b-looks', () => showCreator(0, showTitle));
  on('b-book', () => showBook(null, showTitle));
  on('b-how', showHowTo);
  const m = document.getElementById('b-mute');
  m.addEventListener('click', e => { e.preventDefault(); m.textContent = 'Sound: ' + (Sfx.toggleMute() ? 'off' : 'on'); });
  const fsl = document.getElementById('b-full');
  if (fsl) fsl.addEventListener('click', e => { e.preventDefault(); TouchUI.fullscreen(); });
}

function showHowTo() {
  show(`
  <div class="screen">
    <h1>How to play</h1>
    ${TouchUI.on ? `<div class="card"><h3>On a phone or tablet</h3><ul>
      <li><b>Walk:</b> drag anywhere on the bar, or just <b>tap</b> where you want to go.</li>
      <li><b>Use a station:</b> tap it (part of a well, the glass rack, the POS…). If it is out of reach you walk over first, then its list opens. <b>Tap an item</b> to pick it; tap anywhere else to close the list.</li>
      <li><b>USE</b> does the same as tapping the station you are standing at. To shake or stir, <b>press and hold</b> on Tools or on the tin.</li>
      <li><b>Serve:</b> tap the guest the drink is for, anywhere along the bar. You walk over by yourself if you need to. <b>GUEST</b> does the same for whoever is in front of you.</li>
      <li><b>RUN</b> sprints while you hold it. <b>Book</b> opens the recipes and <b>Pause</b> stops the clock.</li></ul></div>` : ''}
    <div class="cols">
      <div class="card">
        <h3>Build the drink</h3>
        <ol>
          <li>You work at a <b>well</b>: garnish, tools, ice, soda, and the bottles along the front, <b>mixers on the left, liquor on the right</b>. ${TouchUI.on ? 'Tap' : 'Click'} the part you want while you stand there. Your <b>Glasses</b> and <b>POS</b> are behind you, and the <b>Sink</b> and <b>Washer</b> are between the wells.</li>
          <li>Drinks are built on the <b>rail</b>, the steel mat along the top of the well. <b>Shaken or stirred?</b> Pick the <b>shaker tin</b> or <b>mixing glass</b> from Tools. <b>Built in the glass?</b> Turn around and pick the glass. Either one goes on your rail.</li>
          <li>Add <b>ice</b> and each <b>ingredient</b>. They go into whatever is on the rail, and the right measure pours itself. Get the <b>combination</b> right: a missing or extra ingredient ruins it.</li>
          <li><b>Hold</b> on Tools, or on the tin itself, until it <b>frosts over and sparkles</b>, then stop! Keep going and it is over-diluted. Then pick a glass, and the drink is <b>strained</b> into it on the rail.</li>
          <li><b>Garnish</b> the glass, then <b>${TouchUI.on ? 'tap' : 'click'} the guest it is for</b>. You take it off the rail and hand it over, and walk there first if they are further along. ${TouchUI.on ? 'Tapping' : 'Clicking'} a guest also checks an ID, cuts them off or clears their empty glass: the sign on them says which.${TouchUI.on ? '' : ' On the keys, <b>Q</b> does it for the guest in front of you.'}</li>
          <li><b>Ring it in at your own POS.</b> No ring, no sale — if the guest leaves first, it's a free drink and a complaint.</li>
        </ol>
      </div>
      <div class="card">
        <h3>Score big</h3>
        <ul>
          <li>Every shift is <b>5 minutes</b>. <b>Score = sales + tips</b> — rung in at the POS.</li>
          <li><b>Speed pays:</b> serve a guest fast and they tip up to 5× more than one left waiting.</li>
          <li>Wrong drink? It is sent back: no sale, no tip.</li>
          <li><b>ID?</b> guests: ${TouchUI.on ? 'tap' : 'click'} them to check ID <b>before you pick up their drink</b>. Serve a <b>minor</b> and <b>the cops rush in</b> — you're stuck in a brawl for 3 seconds and lose <b>$${PENALTY.minor}</b>.</li>
          <li>Serving an <b>intoxicated</b> guest brings the cops too, and costs <b>$${PENALTY.drunk}</b>. ${TouchUI.on ? 'Tap' : 'Click'} them to cut them off instead.</li>
          <li>Beat your <b>personal best</b> for each bar and difficulty — or beat your friends in a Sales Battle.</li>
        </ul>
      </div>
      <div class="card">
        <h3>The barback</h3>
        <ul>
          <li>Ice, bottles, juice and garnish <b>run out</b>. Glasses come back <b>dirty</b>.</li>
          <li>Barbacks grab supplies from the <b>Stockroom</b> and deliver them to the station, and bus dirty glasses to the <b>Glass Washer</b>.</li>
          <li>Guests set their <b>empty glasses back on the bar</b>. Bus them to the washer, or you run out of clean ones.</li>
          <li>Everyone can <b>sprint</b> (Shift) on a stamina bar, and barbacks sprint fastest. But a sprinting barback who crashes into a bartender knocks them to the floor, dropping (and smashing) whatever they held.</li>
          <li>No human barback? An AI barback works the shift.</li>
        </ul>
      </div>
      <div class="card">
        <h3>Multiplayer</h3>
        <ul>
          <li>1–4 players on one screen (keyboard + gamepads). Online: use Steam <b>Remote Play Together</b>.</li>
          <li><b>Co-op:</b> one crew, one shared score — chase your crew's best.</li>
          <li><b>Sales Battle:</b> every bartender for themselves — highest score (sales + tips) when the 5 minutes are up wins.</li>
        </ul>
        <h3>Controls</h3>
        <p class="small">${PLAYER_CONTROLS.map(esc).join('<br>')}<br>Tab / Gamepad Y: recipe book · Esc / Start: pause</p>
      </div>
    </div>
    <div class="row"><button id="b-back" class="primary">Back</button></div>
  </div>`);
  on('b-back', showTitle);
}

// ——— Recipe book ————————————————————————————————————————————————
function recipeCard(id) {
  const r = RECIPES[id], sp = specLines(id);
  return `<div class="recipe">
    <div class="rname">${esc(r.name)} <span>$${r.price}</span></div>
    <div class="rmeta">${esc(sp.glass)} · ${esc(sp.ice)} · <b>${esc(sp.method)}</b></div>
    <ul>${sp.ings.map((i, k) => `<li>${esc(i)} <span class="spec">${esc(sp.specs[k])}</span></li>`).join('')}</ul>
    <div class="rmeta">Garnish: ${esc(sp.garnish)}${r.optional ? ` <i>(optional: ${r.optional.map(g => GARNISHES[g].name).join(', ')})</i>` : ''}</div>
  </div>`;
}

function bookHTML(venueId) {
  const venues = venueId ? VENUES.filter(v => v.id === venueId) : VENUES;
  return venues.map(v => `<h2>${esc(v.name)} <small>${esc(v.culture)}</small></h2>
    <div class="recipes">${v.menu.map(recipeCard).join('')}</div>`).join('');
}

function menuBookHTML(S) {
  const own = S.menu.filter(id => S.venue.menu.includes(id));
  const off = S.menu.filter(id => !S.venue.menu.includes(id));
  return `<h2>${esc(S.venue.name)} <small>${esc(S.diff.name)} · ${S.menu.length} drinks</small></h2>
    <div class="recipes">${own.map(recipeCard).join('')}</div>
    ${off.length ? `<h2>Off-menu requests <small>guests may ask for these too</small></h2><div class="recipes">${off.map(recipeCard).join('')}</div>` : ''}`;
}

function showBook(venueId, back) {
  show(`<div class="screen"><h1>Recipe book</h1>${bookHTML(venueId)}<div class="row"><button id="b-back" class="primary">Back</button></div></div>`);
  on('b-back', back);
}

// In-shift recipe book overlay (game keeps running — just like real service).
function toggleShiftBook(S) {
  const el = document.getElementById('book');
  if (el.classList.contains('open')) { el.classList.remove('open'); el.innerHTML = ''; return; }
  el.innerHTML = `<div class="bookhead">The bar is still running! <button id="book-x" class="bookx">Close</button></div>${menuBookHTML(S)}`;
  el.classList.add('open');
  document.getElementById('book-x').addEventListener('click', closeShiftBook);
}
function closeShiftBook() { const el = document.getElementById('book'); el.classList.remove('open'); el.innerHTML = ''; }

// ——— Crew / shift setup ——————————————————————————————————————————
function crewRows(crew) {
  return crew.map((c, i) => `
    <div class="crew-row crew-p${i}">
      <i data-face="${i}"></i>${who('P' + (i + 1), PLAYER_COLORS[i])}
      <select data-p="${i}" class="role">
        ${i === 0 ? '' : `<option value="off" ${c.role === 'off' ? 'selected' : ''}>Not playing</option>`}
        <option value="bartender" ${c.role === 'bartender' ? 'selected' : ''}>Bartender</option>
        <option value="barback" ${c.role === 'barback' ? 'selected' : ''}>Barback</option>
      </select>
      <button class="mini" data-look="${i}">Edit look</button>
      <span class="small">${esc(PLAYER_CONTROLS[i])}</span>
    </div>`).join('');
}

function readCrew() {
  const crew = [];
  document.querySelectorAll('select.role').forEach(sel => { crew[+sel.dataset.p] = { role: sel.value }; });
  return crew;
}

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
  show(`
  <div class="screen">
    <h1>${career ? `Day ${d.day + 1} — ${DAYS[d.day % 7]} Shift` : mode === 'training' ? 'Training' : 'Quick play'}</h1>
    <h3>Pick a bar</h3>
    <div class="venues">${venues.map(v => `
      <label class="venue ${v.id === venueSel ? 'sel' : ''}">
        <input type="radio" name="venue" value="${v.id}" ${v.id === venueSel ? 'checked' : ''}>${wall(v)}
        <b>${esc(v.name)}</b><span>${esc(v.culture)} · ${esc(v.city)}</span><em>${esc(v.blurb)}</em>
      </label>`).join('')}</div>
    <h3>Difficulty <span class="small">how many cocktails guests can order</span></h3>
    <div class="diffs">${DIFFICULTIES.map(df => {
      const open = diffOpen(df);
      return `<label class="diff ${df.id === diffSel ? 'sel' : ''} ${open ? '' : 'locked'}">
        <input type="radio" name="diff" value="${df.id}" ${df.id === diffSel ? 'checked' : ''} ${open ? '' : 'disabled'}>
        ${pips(df.id)}
        <strong>${esc(df.name)}</strong><em>${esc(df.desc)}</em>
        <span class="small">${open ? `Tips ×${df.tipMult}` : `Unlocks after ${df.careerShifts} shifts`}</span>
      </label>`;
    }).join('')}</div>
    <h3 class="crew-h">Crew <span class="small">1 to 4 players on this screen, gamepads found: <b id="padn">${Input.padCount()}</b></span></h3>
    ${crewRows(crew)}
    <div class="opts">
      ${career ? '' : `<label class="setup-mode">Mode: <select id="team">
        <option value="coop" ${st.team === 'coop' ? 'selected' : ''}>Co-op — one crew</option>
        <option value="versus" ${st.team === 'versus' ? 'selected' : ''}>Sales Battle — most sales wins</option></select></label>`}
      <label><input type="checkbox" id="ai" ${(career ? d.aiBarback : st.ai) ? 'checked' : ''}> AI barback when no player is barbacking</label>
    </div>
    <p class="small" id="warn"></p>
    <div class="row">
      <button id="b-back">Back</button>
      <button id="b-go" class="primary">Start shift</button>
    </div>
  </div>`);
  document.querySelectorAll('[data-face]').forEach(el => el.replaceWith(faceThumb(Looks.get(+el.dataset.face))));
  document.querySelectorAll('input[name=venue]').forEach(r => r.addEventListener('change', () => {
    document.querySelectorAll('.venue').forEach(l => l.classList.toggle('sel', l.querySelector('input').checked));
  }));
  document.querySelectorAll('input[name=diff]').forEach(r => r.addEventListener('change', () => {
    document.querySelectorAll('.diff').forEach(l => l.classList.toggle('sel', l.querySelector('input').checked));
  }));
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
    const warn = document.getElementById('warn');
    if (!active.some(c => c.role === 'bartender')) { warn.textContent = 'You need at least one bartender.'; return; }
    // Active players must be contiguous from P1 so controls map cleanly.
    const firstOff = crewNow.findIndex(c => c.role === 'off');
    if (firstOff !== -1 && crewNow.slice(firstOff).some(c => c.role !== 'off')) { warn.textContent = 'Fill player slots in order (P1, P2, P3…).'; return; }
    const ai = document.getElementById('ai').checked;
    const teamEl = document.getElementById('team');
    const team = teamEl ? teamEl.value : 'coop';
    if (team === 'versus' && active.filter(c => c.role === 'bartender').length < 2) { warn.textContent = 'Sales Battle needs at least 2 bartenders.'; return; }
    const difficulty = +document.querySelector('input[name=diff]:checked').value;
    if (career) { d.venue = venue; d.crew = crewNow; d.aiBarback = ai; d.difficulty = difficulty; Career.save(); }
    else Object.assign(st, { venue, crew: crewNow, team, ai, difficulty });
    startShift({
      venueId: venue, mode, team, roles: active.map(c => c.role), aiBarback: ai, difficulty,
      upgrades: career ? d.upgrades : {}, dayIndex: career ? d.day : 4,
    });
  });
}

// ——— Career hub ————————————————————————————————————————————————————
function showHub(tab = 'work') {
  Game.state = 'menu';
  const d = Career.data || Career.load();
  if (!d) return showTitle();
  const daysToRent = ECONOMY.rentEvery - (d.day % ECONOMY.rentEvery);
  const rep = d.served ? Math.round(d.scoreSum / d.served) : 0;
  const tabs = { work: 'Work a shift', shop: 'Gear shop', certs: 'Bar certifications', book: 'Recipe book' };
  let body = '';
  if (tab === 'work') {
    const v = VENUES.find(x => x.id === d.venue) || VENUES[0];
    body = `<div class="card">
      <p>Today is <b>${DAYS[d.day % 7]}</b> (crowd: ${DAY_BUSY[d.day % 7] >= 1.3 ? '<b class="hot">slammed</b>' : DAY_BUSY[d.day % 7] >= 1 ? 'busy' : 'slow'}).
      Your next shift: <b>${esc(v.name)}</b> — $${v.wage}/hr + tips.</p>
      <p class="small">After every shift you pay ${money(ECONOMY.dailyLiving)} living costs. Rent of ${money(ECONOMY.rent)} is due every ${ECONOMY.rentEvery} days — can't pay it and you're evicted.</p>
      <div class="row"><button id="b-shift" class="primary">Set up shift</button></div></div>`;
  } else if (tab === 'shop') {
    body = `<div class="grid">${UPGRADES.map(u => {
      const owned = d.upgrades[u.id];
      return `<div class="card shop"><b>${esc(u.name)}</b><p>${esc(u.desc)}</p>
        <button data-buy="${u.id}" ${owned || d.cash < u.cost ? 'disabled' : ''}>${owned ? 'Owned' : 'Buy ' + money(u.cost)}</button></div>`;
    }).join('')}</div>`;
  } else if (tab === 'certs') {
    body = `<div class="grid">${VENUES.map(v => {
      const has = d.unlocked.includes(v.id);
      const can = d.cash >= v.unlock && d.shifts >= v.minShifts;
      return `<div class="card shop">${wall(v)}<b style="margin-top:8px">${esc(v.name)}</b>
        <p>${esc(v.culture)} · ${esc(v.city)}<br><span class="small">${esc(v.blurb)}</span></p>
        <p class="small">Pay $${v.wage}/hr · tips ~${Math.round(v.tipRate * 100)}%</p>
        ${has ? '<button disabled>Certified</button>' :
          `<button data-cert="${v.id}" ${can ? '' : 'disabled'}>Certify ${money(v.unlock)}${d.shifts < v.minShifts ? ` · needs ${v.minShifts} shifts` : ''}</button>`}</div>`;
    }).join('')}</div>`;
  } else if (tab === 'book') {
    body = bookHTML(null);
  }
  show(`
  <div class="screen">
    <div class="hub-top">
      <div><div class="big">Day ${d.day + 1}</div><div class="small">${DAYS[d.day % 7]}</div></div>
      <div><div class="big ${d.cash < 50 ? 'bad' : ''}">${money(d.cash)}</div><div class="small">cash</div></div>
      <div><div class="big">${daysToRent}d</div><div class="small">until rent (${money(ECONOMY.rent)})</div></div>
      <div><div class="big">${d.bestShift ? money(d.bestShift) : '—'}</div><div class="small">best shift score</div></div>
      <div><div class="big">${rep ? rep + '%' : '—'}</div><div class="small">avg drink score · ${d.shifts} shifts</div></div>
    </div>
    <div class="tabs">${Object.entries(tabs).map(([k, n]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div>
    ${body}
    <div class="row"><button id="b-quit">Save and quit to title</button></div>
  </div>`);
  document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { Sfx.blip(); showHub(b.dataset.tab); }));
  document.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => {
    const u = UPGRADES.find(x => x.id === b.dataset.buy);
    if (d.cash < u.cost) return;
    d.cash -= u.cost; d.upgrades[u.id] = true; Career.save(); Sfx.cash(); showHub('shop');
  }));
  document.querySelectorAll('[data-cert]').forEach(b => b.addEventListener('click', () => {
    const v = VENUES.find(x => x.id === b.dataset.cert);
    d.cash -= v.unlock; d.unlocked.push(v.id); d.venue = v.id; Career.save(); Sfx.cash(); showHub('certs');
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
    careerBlock = over ? '' : `<div class="card"><h3>Pay</h3><table>${lines.map(([a, b, c]) =>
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
  show(`
  <div class="screen">
    <h1 class="${over ? 'bad' : newBest || R.versus ? 'good' : ''}">${esc(title)}</h1>
    <p class="tag">${esc(sub)}</p>
    <div class="hub-top">
      <div><div class="big">${money(R.score)}</div><div class="small">score${newBest ? ', new best' : ''}</div></div>
      <div><div class="big">${R.served}</div><div class="small">drinks · ${R.perfect} perfect</div></div>
      <div><div class="big">${R.served ? (ECONOMY.shiftSeconds / R.served).toFixed(1) + 's' : '—'}</div><div class="small">per drink</div></div>
      <div><div class="big">${money(R.sales)}</div><div class="small">sales</div></div>
      <div><div class="big good">${money(R.tips)}</div><div class="small">tips</div></div>
      <div><div class="big ${R.unrungLost ? 'bad' : ''}">${money(R.lostSales)}</div><div class="small">lost — ${R.unrungLost} never rung in</div></div>
      <div><div class="big">${R.knockdowns}</div><div class="small">knockdowns · ${R.broken} glasses broken</div></div>
    </div>
    <div class="card"><h3>${R.versus ? 'Sales Battle standings' : 'Crew'}</h3>
      <div class="scroll"><table><tr><th>Player</th><th>Role</th><th>Score</th><th>Sales</th><th>Tips</th><th>Penalties</th><th>Drinks</th><th>Accuracy</th><th>Restock/Bussed</th><th>Down/Crashes</th></tr>${pRows}</table></div></div>
    ${careerBlock}
    <div class="cols">
      <div class="card"><h3>Drink mistakes — study these</h3>${mistakes}</div>
      <div class="card"><h3>Guest incidents</h3>${incidents}</div>
    </div>
    <div class="row">
      ${R.mode === 'career' ? (over ? '<button id="b-title" class="primary">Back to title</button>' : '<button id="b-hub" class="primary">Continue</button>')
        : '<button id="b-again" class="primary">Play again</button><button id="b-title">Title</button>'}
    </div>
  </div>`);
  on('b-hub', () => showHub());
  on('b-title', showTitle);
  on('b-again', () => startShift(Game.lastCfg));
}

function showPause() {
  const el = document.getElementById('pause');
  el.innerHTML = `<div class="screen small-screen"><h1>Paused</h1>
    <div class="menu"><button id="p-resume" class="primary">Resume</button><button id="p-book">Recipe book</button><button id="p-sound">Sound: ${Sfx.isMuted() ? 'off' : 'on'}</button>${TouchUI.canFullscreen ? '<button id="p-full">Full screen</button>' : ''}<button id="p-quit">Quit shift (no pay)</button></div></div>`;
  el.classList.add('open');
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
  let look = Looks.get(slot), tab = 'outfits', turn = 0, expr = 'neutral';
  const $ = id => document.getElementById(id);
  const wear = l => { look = l; Looks.set(slot, look); };
  show(`
  <div class="screen creator">
    <div class="cc-head"><h1>Dress your bartenders</h1><div class="tabs" id="cc-slots"></div><button class="mini" id="cc-random">Surprise me</button></div>
    <div class="cc">
      <div class="cc-left">
        <canvas id="cc-canvas" width="720" height="840"></canvas>
        <div class="chips"><button class="mini" id="cc-turn">Turn</button><button class="mini" id="cc-expr" aria-label="Change expression">Mood</button><button class="mini primary" id="cc-done">Done</button></div>
      </div>
      <div class="cc-right"><div class="tabs" id="cc-tabs"></div><div id="cc-opts"></div></div>
    </div>
  </div>`);
  const slots = () => {
    $('cc-slots').innerHTML = [0, 1, 2, 3].map(i => `<button class="mini ${i === slot ? 'on' : ''}" data-slot="${i}" aria-pressed="${i === slot}">P${i + 1}</button>`).join('');
    $('cc-slots').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { Sfx.blip(); slot = +b.dataset.slot; look = Looks.get(slot); slots(); options(); }));
  };
  // The small pictures use the person's own skin and hair, so they are redrawn when those change.
  const options = () => {
    $('cc-tabs').innerHTML = CREATOR_TABS.map(([id, name]) => `<button class="mini ${id === tab ? 'on' : ''}" data-tab="${id}" aria-pressed="${id === tab}">${name}</button>`).join('');
    $('cc-tabs').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { Sfx.blip(); tab = b.dataset.tab; options(); }));
    const el = $('cc-opts');
    if (tab === 'outfits') {
      el.innerHTML = `<h3>Start from a whole look</h3><div class="opts-row">${PRESETS.map(p => `<button class="thumb person" data-preset="${p.id}"><i></i><em>${esc(p.name)}</em></button>`).join('')}</div>
        <p class="small">Then swap any piece under Hair and face, Clothes and Extras.</p>`;
      el.querySelectorAll('[data-preset]').forEach(b => {
        const p = PRESETS.find(q => q.id === b.dataset.preset);
        b.classList.toggle('sel', Object.keys(p.look).every(g => p.look[g] === look[g]));
        b.querySelector('i').replaceWith(personThumb(p.look));
        b.addEventListener('click', () => { Sfx.blip(); wear(Object.assign({}, p.look)); el.querySelectorAll('.sel').forEach(q => q.classList.remove('sel')); b.classList.add('sel'); });
      });
      return;
    }
    el.innerHTML = CREATOR_TABS.find(t => t[0] === tab)[2].map(([g, label]) => `<h3>${label}</h3><div class="opts-row" data-group="${g}">${LOOK_OPTIONS[g].map(o => {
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
  on('cc-random', () => { wear(Object.assign(randomLook(), Math.random() < 0.35 ? { apron: pick(LOOK_OPTIONS.apron).id } : {})); options(); });
  on('cc-done', () => { Looks._cache = null; back(); });
  const cv = $('cc-canvas'), x = cv.getContext('2d'), t0 = performance.now();
  const tick = now => {
    if (!document.body.contains(cv)) return;
    const t = (now - t0) / 1000, [view, flip] = TURNS[turn];
    x.setTransform(2, 0, 0, 2, 0, 0);
    x.fillStyle = '#fbe3bb'; x.fillRect(0, 0, 360, 420);
    x.fillStyle = '#f7d59c'; x.beginPath(); x.arc(180, 206, 158, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#e9bf83'; x.fillRect(0, 358, 360, 62);
    drawPerson(x, { x: 180, y: 392, s: 3.55, view, flip, look, pose: view === 'front' ? 'hip' : 'idle', outfit: 'bartender', expr, seed: slot }, t);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
