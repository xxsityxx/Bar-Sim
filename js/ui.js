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

function show(html) { const el = ui(); el.innerHTML = html; el.classList.add('open'); el.scrollTop = 0; }
function hide() { const el = ui(); el.innerHTML = ''; el.classList.remove('open'); }
function on(id, fn) { const el = document.getElementById(id); if (el) el.addEventListener('click', () => { Sfx.unlock(); Sfx.blip(); fn(); }); }

// ——— Title ———————————————————————————————————————————————————————
function showTitle() {
  Game.state = 'menu';
  const save = Career.load();
  show(`
  <div class="screen title">
    <div class="logo">BAR-<span>SIM</span></div>
    <p class="tag">Real specs. Real guests. Five minutes on the clock — how fast can you sling?</p>
    <div class="menu">
      ${save ? `<button id="b-continue" class="primary">Continue Career <small>Day ${save.day + 1} · ${money(save.cash)}</small></button>` : ''}
      <button id="b-new" class="${save ? '' : 'primary'}">New Career</button>
      <button id="b-quick">Quick Play / Multiplayer <small>Co-op or Sales Battle · any bar</small></button>
      <button id="b-train">Training Mode <small>Specs on every ticket · extra patience</small></button>
      <button id="b-looks">Customize Bartenders <small>Hair, outfits, accessories · P1–P4</small></button>
      <button id="b-book">Recipe Book</button>
      <button id="b-how">How to Play</button>
    </div>
    <p class="foot">Built on the Bar-Shift Academy curriculum · <a href="#" id="b-mute">Sound: on</a>${TouchUI.canFullscreen ? ' · <a href="#" id="b-full">Full screen</a>' : ''}</p>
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
    <h1>How to Play</h1>
    ${TouchUI.on ? `<div class="card"><h3>On a phone or tablet</h3><ul>
      <li><b>Walk:</b> drag anywhere on the bar, or just <b>tap</b> where you want to go.</li>
      <li><b>Use a station:</b> tap it (a well, the glass rack, the POS…). You walk over and its list opens. <b>Tap an item</b> to pick it; tap anywhere else to close the list.</li>
      <li><b>USE</b> does the same as tapping the station you are standing at. <b>Hold it</b> at Tools to shake or stir.</li>
      <li><b>GUEST</b> serves, clears a glass, checks ID or cuts off the guest in front of you. You can also tap the guest.</li>
      <li><b>RUN</b> sprints while you hold it. <b>Book</b> opens the recipes and <b>Pause</b> stops the clock.</li></ul></div>` : ''}
    <div class="cols">
      <div class="card">
        <h3>Build the drink</h3>
        <ol>
          <li>Each bartender has a <b>well</b> under the front bar: Juices, Ice, Soda Gun, Liquor and Tools. Behind you on the back bar are your own <b>POS</b> and the shared Glasses, Garnish, Sink and Washer.</li>
          <li>Turn around for a <b>glass</b> from a Glasses rack — or grab a <b>shaker tin</b>/<b>mixing glass</b> from Tools for shaken or stirred drinks.</li>
          <li>Add <b>ice</b>, then <b>press</b> use on each ingredient at Liquor, Juices and the Soda Gun — the right measure pours itself. Get the <b>combination</b> right: a missing or extra ingredient ruins it.</li>
          <li>Tins: <b>hold</b> at Tools until the tin <b>frosts over and sparkles</b> — then stop! Keep going and it drips: over-diluted. Take it to a Glasses rack and pick a glass to <b>strain</b> straight into it.</li>
          <li><b>Garnish</b> at the back bar, then press <b>Q</b> at the front of the lane to serve the guest across the bar. Q also clears dirty glasses, checks ID and cuts guests off — the prompt shows which.</li>
          <li><b>Ring it in at your own POS.</b> No ring, no sale — if the guest leaves first, it's a free drink and a complaint.</li>
        </ol>
      </div>
      <div class="card">
        <h3>Score big</h3>
        <ul>
          <li>Every shift is <b>5 minutes</b>. <b>Score = sales + tips</b> — rung in at the POS.</li>
          <li><b>Speed pays:</b> serve a guest fast and they tip up to 5× more than one left waiting.</li>
          <li>Wrong drink → sent back: no sale, no tip.</li>
          <li><b>ID?</b> guests: press use on their mat to check ID. Serve a <b>minor</b> and <b>the cops rush in</b> — you're stuck in a brawl for 3 seconds and lose <b>$${PENALTY.minor}</b>.</li>
          <li>Serving an <b>intoxicated</b> guest brings the cops too, and costs <b>$${PENALTY.drunk}</b>. Cut them off with <b>Q</b> instead.</li>
          <li>Beat your <b>personal best</b> for each bar and difficulty — or beat your friends in a Sales Battle.</li>
        </ul>
      </div>
      <div class="card">
        <h3>The barback</h3>
        <ul>
          <li>Ice, bottles, juice and garnish <b>run out</b>. Glasses come back <b>dirty</b>.</li>
          <li>Barbacks grab supplies from the <b>Stockroom</b> and deliver them to the station, and bus dirty glasses to the <b>Glass Washer</b>.</li>
          <li>Guests set their <b>empty glasses back on the bar</b>. Bus them to the washer — you can't serve that spot until it's clear.</li>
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
  return venues.map(v => `<h2 style="color:${v.pal.accent}">${esc(v.name)} <small>${esc(v.culture)}</small></h2>
    <div class="recipes">${v.menu.map(recipeCard).join('')}</div>`).join('');
}

function menuBookHTML(S) {
  const own = S.menu.filter(id => S.venue.menu.includes(id));
  const off = S.menu.filter(id => !S.venue.menu.includes(id));
  return `<h2 style="color:${S.venue.pal.accent}">${esc(S.venue.name)} <small>${esc(S.diff.name)} · ${S.menu.length} drinks</small></h2>
    <div class="recipes">${own.map(recipeCard).join('')}</div>
    ${off.length ? `<h2>Off-menu requests <small>guests may ask for these too</small></h2><div class="recipes">${off.map(recipeCard).join('')}</div>` : ''}`;
}

function showBook(venueId, back) {
  show(`<div class="screen"><h1>Recipe Book</h1>${bookHTML(venueId)}<div class="row"><button id="b-back" class="primary">Back</button></div></div>`);
  on('b-back', back);
}

// In-shift recipe book overlay (game keeps running — just like real service).
function toggleShiftBook(S) {
  const el = document.getElementById('book');
  if (el.classList.contains('open')) { el.classList.remove('open'); el.innerHTML = ''; return; }
  el.innerHTML = `<div class="bookhead">Recipe Book — the bar is still running! <button id="book-x" class="bookx">Close</button></div>${menuBookHTML(S)}`;
  el.classList.add('open');
  document.getElementById('book-x').addEventListener('click', closeShiftBook);
}
function closeShiftBook() { const el = document.getElementById('book'); el.classList.remove('open'); el.innerHTML = ''; }

// ——— Crew / shift setup ——————————————————————————————————————————
function crewRows(crew) {
  return crew.map((c, i) => `
    <div class="crew-row crew-p${i}" style="border-color:${PLAYER_COLORS[i]}">
      <b style="color:${PLAYER_COLORS[i]}">P${i + 1}</b>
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
    <h1>${career ? `Day ${d.day + 1} — ${DAYS[d.day % 7]} Shift` : mode === 'training' ? 'Training Mode' : 'Quick Play / Multiplayer'}</h1>
    <h3>Pick a bar</h3>
    <div class="venues">${venues.map(v => `
      <label class="venue ${v.id === venueSel ? 'sel' : ''}" style="--acc:${v.pal.accent}">
        <input type="radio" name="venue" value="${v.id}" ${v.id === venueSel ? 'checked' : ''}>
        <b>${esc(v.name)}</b><span>${esc(v.culture)} · ${esc(v.city)}</span><em>${esc(v.blurb)}</em>
      </label>`).join('')}</div>
    <h3>Difficulty <span class="small">— how many cocktails guests can order</span></h3>
    <div class="diffs">${DIFFICULTIES.map(df => {
      const open = diffOpen(df);
      return `<label class="diff ${df.id === diffSel ? 'sel' : ''} ${open ? '' : 'locked'}">
        <input type="radio" name="diff" value="${df.id}" ${df.id === diffSel ? 'checked' : ''} ${open ? '' : 'disabled'}>
        <b>${'★'.repeat(df.id)}<span class="dim">${'★'.repeat(5 - df.id)}</span></b>
        <strong>${esc(df.name)}</strong><em>${esc(df.desc)}</em>
        <span class="small">${open ? `Tips ×${df.tipMult}` : `Unlocks after ${df.careerShifts} shifts`}</span>
      </label>`;
    }).join('')}</div>
    <h3 class="crew-h">Crew <span class="small">— 1 to 4 players on this screen. Gamepads detected: <b id="padn">${Input.padCount()}</b></span></h3>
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
      <button id="b-go" class="primary">Start Shift</button>
    </div>
  </div>`);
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
  const tabs = { work: 'Work a Shift', shop: 'Gear Shop', certs: 'Bar Certifications', book: 'Recipe Book' };
  let body = '';
  if (tab === 'work') {
    const v = VENUES.find(x => x.id === d.venue) || VENUES[0];
    body = `<div class="card">
      <p>Today is <b>${DAYS[d.day % 7]}</b> (crowd: ${DAY_BUSY[d.day % 7] >= 1.3 ? '<b class="hot">slammed</b>' : DAY_BUSY[d.day % 7] >= 1 ? 'busy' : 'slow'}).
      Your next shift: <b style="color:${v.pal.accent}">${esc(v.name)}</b> — $${v.wage}/hr + tips.</p>
      <p class="small">After every shift you pay ${money(ECONOMY.dailyLiving)} living costs. Rent of ${money(ECONOMY.rent)} is due every ${ECONOMY.rentEvery} days — can't pay it and you're evicted.</p>
      <div class="row"><button id="b-shift" class="primary">Set up shift →</button></div></div>`;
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
      return `<div class="card shop" style="border-top:4px solid ${v.pal.accent}"><b>${esc(v.name)}</b>
        <p>${esc(v.culture)} · ${esc(v.city)}<br><span class="small">${esc(v.blurb)}</span></p>
        <p class="small">Pay $${v.wage}/hr · tips ~${Math.round(v.tipRate * 100)}%</p>
        ${has ? '<button disabled>Certified ✓</button>' :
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
    <div class="row"><button id="b-quit">Save & Quit to Title</button></div>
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
    if (d.cash < 0) over = { title: 'EVICTED', why: `You couldn't make rent. Money management matters as much as your Margaritas.` };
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
  const title = over ? over.title : R.versus ? `${winner.name} WINS!` : newBest ? 'NEW PERSONAL BEST!' : 'Time!';
  const sub = over ? over.why : R.versus ? `${money(pScore(winner))} — top score in the Sales Battle`
    : `${R.venue.name} · ${R.difficulty.name} (${R.menuSize} drinks)${prevBest != null && !newBest ? ` · best to beat: ${money(prevBest)}` : ''}`;
  const pRows = R.players.filter(p => !p.ai || p.stats.restocks || p.stats.bussed).map(p => `<tr>
      <td><b style="color:${p.color}">${esc(p.ai ? 'AI Barback' : p.name)}</b>${winner && winner.name === p.name ? ' 👑' : ''}${mvp && mvp.name === p.name ? ' ⭐ MVP' : ''}</td>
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
      <div><div class="big" style="color:var(--gold)">${money(R.score)}</div><div class="small">score${newBest ? ' · NEW BEST' : ''}</div></div>
      <div><div class="big">${R.served}</div><div class="small">drinks · ${R.perfect} perfect</div></div>
      <div><div class="big">${R.served ? (ECONOMY.shiftSeconds / R.served).toFixed(1) + 's' : '—'}</div><div class="small">per drink</div></div>
      <div><div class="big">${money(R.sales)}</div><div class="small">sales</div></div>
      <div><div class="big good">${money(R.tips)}</div><div class="small">tips</div></div>
      <div><div class="big ${R.unrungLost ? 'bad' : ''}">${money(R.lostSales)}</div><div class="small">lost — ${R.unrungLost} never rung in</div></div>
      <div><div class="big">${R.knockdowns}</div><div class="small">knockdowns · ${R.broken} glasses broken</div></div>
    </div>
    <div class="card"><h3>${R.versus ? 'Sales Battle standings' : 'Crew'}</h3>
      <table><tr><th>Player</th><th>Role</th><th>Score</th><th>Sales</th><th>Tips</th><th>Penalties</th><th>Drinks</th><th>Accuracy</th><th>Restock/Bussed</th><th>Down/Crashes</th></tr>${pRows}</table></div>
    ${careerBlock}
    <div class="cols">
      <div class="card"><h3>Drink mistakes — study these</h3>${mistakes}</div>
      <div class="card"><h3>Guest incidents</h3>${incidents}</div>
    </div>
    <div class="row">
      ${R.mode === 'career' ? (over ? '<button id="b-title" class="primary">Back to Title</button>' : '<button id="b-hub" class="primary">Continue</button>')
        : '<button id="b-again" class="primary">Play Again</button><button id="b-title">Title</button>'}
    </div>
  </div>`);
  on('b-hub', () => showHub());
  on('b-title', showTitle);
  on('b-again', () => startShift(Game.lastCfg));
}

function showPause() {
  const el = document.getElementById('pause');
  el.innerHTML = `<div class="screen small-screen"><h1>Paused</h1>
    <div class="menu"><button id="p-resume" class="primary">Resume</button><button id="p-book">Recipe Book</button><button id="p-sound">Sound: ${Sfx.isMuted() ? 'off' : 'on'}</button>${TouchUI.canFullscreen ? '<button id="p-full">Full screen</button>' : ''}<button id="p-quit">Quit Shift (no pay)</button></div></div>`;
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
const CREATOR_GROUPS = [
  ['skin', 'Skin Tone', 'swatch'], ['hairColor', 'Hair Color', 'swatch'], ['hairStyle', 'Hairstyle', 'thumb'],
  ['facialHair', 'Facial Hair', 'thumb'], ['face', 'Makeup & Face', 'thumb'], ['outfit', 'Shirt & Apron', 'outfit'],
  ['head', 'Headwear', 'thumb'], ['eyes', 'Eyewear', 'thumb'], ['neck', 'Neckwear', 'thumb'], ['ears', 'Earrings', 'thumb'],
];

// Small portrait of a look, used on the option buttons.
function lookThumb(look, w = 64, h = 64) {
  const c = document.createElement('canvas');
  c.width = w * 2; c.height = h * 2; c.style.width = w + 'px'; c.style.height = h + 'px';
  const x = c.getContext('2d');
  x.scale(2, 2);
  // Head-and-shoulders portrait.
  const L = Object.assign({}, look, { skinColor: optColor('skin', look.skin) });
  const outfit = LOOK_OPTIONS.outfit.find(o => o.id === look.outfit) || LOOK_OPTIONS.outfit[0];
  x.save(); x.translate(w / 2, h / 2 + 4); x.scale(1.35, 1.35);
  rr(x, -20, 14, 40, 20, 10); ink(x, outfit.shirt, 2.2);
  drawNeckwear(x, L, 'front', 16);
  drawHead(x, { look: L, expr: 'neutral' }, 'front', 0, -2, 0);
  x.restore();
  return c;
}

function showCreator(slot, back) {
  Game.state = 'menu';
  let look = Looks.get(slot);
  let view = 'spin', expr = 'happy';
  const rebuild = () => {
    show(`
    <div class="screen creator">
      <h1>Customize Bartenders</h1>
      <div class="tabs">${[0, 1, 2, 3].map(i => `<button data-slot="${i}" class="${i === slot ? 'on' : ''}" style="${i === slot ? `background:${PLAYER_COLORS[i]};border-color:${PLAYER_COLORS[i]};color:#fff` : ''}">P${i + 1}</button>`).join('')}</div>
      <div class="cc">
        <div class="cc-left">
          <canvas id="cc-canvas" width="720" height="840"></canvas>
          <div class="chips">${['spin', 'front', 'side', 'back'].map(v => `<button class="mini ${v === view ? 'on' : ''}" data-view="${v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</div>
          <div class="chips">${EXPRESSIONS.map(e => `<button class="mini ${e === expr ? 'on' : ''}" data-expr="${e}">${e[0].toUpperCase() + e.slice(1)}</button>`).join('')}</div>
        </div>
        <div class="cc-right">
          ${CREATOR_GROUPS.map(([g, label, kind]) => `<h3>${label}</h3><div class="opts-row" data-group="${g}" data-kind="${kind}">${LOOK_OPTIONS[g].map(o => {
            const sel = look[g] === o.id ? 'sel' : '';
            if (kind === 'swatch') return `<button class="swatch ${sel}" data-id="${o.id}" title="${esc(o.name)}" style="background:${o.color}"></button>`;
            if (kind === 'outfit') return `<button class="outfit ${sel}" data-id="${o.id}" title="${esc(o.name)}"><span style="background:${o.shirt}"></span><span style="background:${o.apron}"></span><em>${esc(o.name)}</em></button>`;
            return `<button class="thumb ${sel}" data-id="${o.id}" title="${esc(o.name)}"><i></i><em>${esc(o.name)}</em></button>`;
          }).join('')}</div>`).join('')}
        </div>
      </div>
      <div class="row">
        <button id="cc-random">🎲 Randomize</button>
        <button id="cc-reset">Reset</button>
        <button id="cc-done" class="primary">Done</button>
      </div>
    </div>`);
    // Portrait thumbnails show each option on the current look.
    document.querySelectorAll('.opts-row[data-kind="thumb"]').forEach(row => {
      row.querySelectorAll('button.thumb').forEach(b => b.querySelector('i').replaceWith(lookThumb(Object.assign({}, look, { [row.dataset.group]: b.dataset.id }))));
    });
    document.querySelectorAll('.opts-row button').forEach(b => b.addEventListener('click', () => {
      Sfx.blip();
      look = Object.assign({}, look, { [b.parentElement.dataset.group]: b.dataset.id });
      Looks.set(slot, look);
      const y = ui().scrollTop; rebuild(); ui().scrollTop = y;
    }));
    document.querySelectorAll('[data-slot]').forEach(b => b.addEventListener('click', () => { Sfx.blip(); slot = +b.dataset.slot; look = Looks.get(slot); rebuild(); }));
    document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => { Sfx.blip(); view = b.dataset.view; rebuild(); }));
    document.querySelectorAll('[data-expr]').forEach(b => b.addEventListener('click', () => { Sfx.blip(); expr = b.dataset.expr; rebuild(); }));
    on('cc-random', () => { look = randomLook(); Looks.set(slot, look); rebuild(); });
    on('cc-reset', () => { look = Object.assign({}, DEFAULT_LOOKS[slot]); Looks.set(slot, look); rebuild(); });
    on('cc-done', () => { Looks._cache = null; back(); });
    animatePreview();
  };
  // Live preview: idle bob, blinking, and a slow turnaround in "spin" mode.
  const animatePreview = () => {
    const cv = document.getElementById('cc-canvas');
    if (!cv) return;
    const x = cv.getContext('2d');
    const t0 = performance.now();
    const tick = now => {
      if (!document.body.contains(cv)) return;
      const t = (now - t0) / 1000;
      if (window.renderShift) { // 3D build: real turntable preview
        const angle = view === 'spin' ? t * 0.9 : { front: 0, side: Math.PI / 2, back: Math.PI }[view];
        x.setTransform(1, 0, 0, 1, 0, 0);
        R3D.renderPreview(x, look, { angle, expr, t });
        x.setTransform(2, 0, 0, 2, 0, 0);
        text(x, `P${slot + 1}`, 24, 24, { size: 18, color: PLAYER_COLORS[slot], align: 'left' });
        requestAnimationFrame(tick);
        return;
      }
      x.setTransform(2, 0, 0, 2, 0, 0);
      x.fillStyle = '#efe6d6'; x.fillRect(0, 0, 360, 420);
      x.fillStyle = '#e4d8c3'; x.beginPath(); x.ellipse(180, 380, 120, 26, 0, 0, Math.PI * 2); x.fill();
      let v = view, flip = 1;
      if (view === 'spin') { const k = Math.floor(t / 1.4) % 4; v = ['front', 'side', 'back', 'side'][k]; flip = k === 3 ? -1 : 1; }
      drawPerson(x, { x: 180, y: 380, s: 3.6, view: v, flip, look, pose: v === 'front' ? 'hip' : 'idle', outfit: 'bartender', expr, seed: slot }, t);
      text(x, `P${slot + 1}`, 24, 24, { size: 18, color: PLAYER_COLORS[slot], align: 'left' });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  rebuild();
}
