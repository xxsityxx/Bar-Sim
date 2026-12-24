// Bar-Sim — boot + main loop.
'use strict';

const Game = { state: 'menu', S: null, paused: false, lastCfg: null, setup: null, time: 0 };

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// PX: real canvas pixels per canvas unit; everything is drawn in units. If frames keep coming in late, the picture is drawn a
// little softer (QUALITY) so the game stays smooth. If that does not help (a phone saving battery runs at half speed whatever we
// draw), the sharp picture comes back and stays.
let PX = 1, quality = 0;
const QUALITY = [1, 0.8, 0.65], speed = { sum: 0, n: 0, before: 0, done: false };
function watchSpeed(ms) {
  if (speed.done || ms > 250) return;      // 250+: the tab was away, not slow
  speed.sum += ms;
  if (++speed.n < 120) return;
  const avg = speed.sum / speed.n; speed.sum = speed.n = 0;
  if (speed.before && avg > speed.before * 0.9) { quality--; speed.done = true; fit(); return; }
  speed.before = 0;
  if (avg > 22 && quality < QUALITY.length - 1) { speed.before = avg; quality++; fit(); }
}

// Fits the canvas to the screen. It is 16:9 with black bars, except on a phone, where it widens to use the whole screen.
function fit() {
  const st = document.getElementById('stage'), sw = st.clientWidth, sh = st.clientHeight;
  const wide = TouchUI.isPhone() ? clamp(Math.round(H * sw / sh), 1280, 1900) : 1280;
  W = wide;
  const s = Math.min(sw / W, sh / H);
  // Draw at the screen's own sharpness, up to a limit (a phone has far more pixels than the picture needs).
  PX = Math.max(0.75, Math.min((window.devicePixelRatio || 1) * s, TouchUI.on ? 1.4 : 2) * QUALITY[quality]);
  const pw = Math.round(W * PX), ph = Math.round(H * PX);
  if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
  for (const c of [canvas, document.getElementById('bg')]) { c.style.width = W * s + 'px'; c.style.height = H * s + 'px'; }
  TouchUI.measure(s);
}
window.addEventListener('resize', fit);
window.addEventListener('orientationchange', () => setTimeout(fit, 250));
fit();

function startShift(cfg) {
  fit();            // measure the screen now: whether this is a phone decides which bar to build
  TouchUI.reset();
  hide();
  closeShiftBook();
  Game.lastCfg = cfg;
  Game.S = createShift(Object.assign({}, cfg, { compact: TouchUI.phone }));   // a phone gets the shorter bar
  Game.state = 'shift';
  Game.paused = false;
  Input.setSolo(cfg.roles.length === 1);
  banner(Game.S, Game.S.venue.name, cfg.team === 'versus' && cfg.roles.filter(r => r === 'bartender').length > 1
    ? 'Sales Battle: most sales wins' : `${Game.S.venue.culture}, doors open`, Game.S.venue.pal.accent, 2.5);
}

// When Bar-Sim is shown inside another page (Bar-Shift), tell it whether a shift is running, so it can give the game the whole
// screen on a phone held sideways. Only sent when the answer changes, and only to a page on the same site.
let hostSaid = null;
function tellHost(playing) {
  if (playing === hostSaid || window.parent === window) return;
  hostSaid = playing;
  try { window.parent.postMessage({ type: 'barsim-playing', on: playing }, location.origin); } catch (e) { /* not embedded */ }
}

// Stop the clock when the player looks away: another tab or app, or a phone turned upright.
function autoPause() {
  if (Game.state === 'shift' && Game.S && !Game.paused) { Game.paused = true; showPause(); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });
window.addEventListener('blur', autoPause);

let last = performance.now();
function frame(now) {
  const gap = now - last, dt = Math.max(0, Math.min(0.05, gap / 1000));
  last = now;
  ctx.setTransform(PX, 0, 0, PX, 0, 0);
  Game.time += dt;
  // The touch controls only show during a shift, and a shift needs the phone sideways.
  const cl = document.body.classList;
  cl.toggle('in-shift', Game.state === 'shift');
  tellHost(Game.state === 'shift');
  cl.toggle('paused', Game.paused);
  cl.toggle('book-open', document.getElementById('book').classList.contains('open'));
  if (TouchUI.on && window.innerHeight > window.innerWidth) autoPause();
  const on = Game.state === 'shift' && Game.S, level = Game.paused ? 0.4 : 1;
  Sfx.ambience(on ? level : 0);
  if (on) Sfx.music(on.venue.music || SHIFT_MUSIC, on, level); else Sfx.music(MENU_THEME, 'menus');
  if (Game.state === 'shift' && Game.S) {
    const S = Game.S;
    const humans = S.players.filter(p => !p.ai).length;
    const inputs = [];
    let pausePressed = false, bookPressed = false;
    for (let i = 0; i < humans; i++) {
      inputs[i] = Input.player(i);
      if (inputs[i].pausePressed) pausePressed = true;
      if (inputs[i].bookPressed) bookPressed = true;
    }
    const g = Input.global();
    if (g.pausePressed) pausePressed = true;
    if (g.bookPressed) bookPressed = true;
    if (pausePressed) {
      if (document.getElementById('book').classList.contains('open')) closeShiftBook();
      else if (Game.paused) resume(); else { Game.paused = true; showPause(); }
    }
    if (bookPressed && !Game.paused) toggleShiftBook(S);
    if (!Game.paused) {
      const done = updateShift(S, inputs, dt);
      if (done) {
        closeShiftBook();
        Game.state = 'menu';
        const R = shiftResults(S);
        Game.S = null;
        showReport(R);
      }
    }
    if (Game.S) { if (!Game.paused) watchSpeed(gap); View.frame(ctx, Game.S, Game.time); }
  } else {
    drawAttract(ctx, Game.time);
  }
  requestAnimationFrame(frame);
}

// The room behind the menus, with the crew from the character sheet lined up at the bar. Each picture is drawn once and kept.
const Backdrop = { key: '', room: null, crew: [] };
function drawAttract(ctx, t) {
  const B = Backdrop, home = document.getElementById('ui').classList.contains('home'), key = `${W}|${PX}|${home}`;
  if (B.key !== key) {
    B.key = key;
    const sheet = (w, h, fn) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * PX); c.height = Math.ceil(h * PX); const g = c.getContext('2d'); g.scale(PX, PX); fn(g); return c; };
    B.room = sheet(W, H, g => View.room(g, VENUES[3], W, H));
    // On the title screen the menu stands on the left, so the crew stands on the right.
    const small = TouchUI.phone, order = [0, 4, 1, 6, 3, 2, 7, 5], x0 = W * (small ? 0.6 : 0.47), n = small ? 4 : 5, step = (W - x0 - 40) / n;
    B.crew = !home ? [] : order.slice(0, small ? 7 : 8).map((k, i) => {
      const back = i >= n, s = small ? (back ? 3.1 : 3.6) : (back ? 2.7 : 3.05), x = back ? x0 + step * (i - n + 1) : x0 + step * (i + 0.5), y = back ? (small ? 540 : 524) : 700;
      return { x, y, s, i, back, img: sheet(130 * s, 125 * s, g => drawPerson(g, { x: 65 * s, y: 118 * s, s, view: 'front', look: PRESETS[k].look, pose: i % 3 === 1 ? 'hip' : 'idle', expr: i % 2 ? 'neutral' : 'happy', outfit: 'bartender' }, 0)) };
    }).sort((a, b) => b.back - a.back);
  }
  ctx.drawImage(B.room, 0, 0, W, H);
  for (const c of B.crew) {      // breathing: a slow, very small stretch from the feet up
    const k = 1 + Math.sin(t * 1.7 + c.i * 1.3) * 0.008, w = 130 * c.s, h = 125 * c.s;
    ctx.drawImage(c.img, c.x - w / 2, c.y - 118 * c.s * k, w, h * k);
  }
}

// The lettering comes from Google Fonts. Pictures drawn before it arrived used the fallback, so draw them again.
if (document.fonts && document.fonts.load) Promise.all([600, 800, 900].map(w => document.fonts.load(`${w} 16px Grandstander`))).then(() => { View.refresh(); Backdrop.key = ''; }).catch(() => {});

// Everything the game draws is in its scripts, so it is ready as soon as they are.
const bootEl = document.getElementById('boot');
bootEl.classList.add('gone'); setTimeout(() => bootEl.remove(), 500);

showTitle();
requestAnimationFrame(frame);
