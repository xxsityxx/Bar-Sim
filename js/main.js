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
  document.documentElement.style.setProperty('--u', s + 'px');      // one canvas unit, for the title screen's layout
  TouchUI.measure(s);
}
window.addEventListener('resize', fit);
window.addEventListener('orientationchange', () => setTimeout(fit, 250));
fit();

function startShift(cfg) {
  fit();            // measure the screen now: whether this is a phone decides which bar to build
  TouchUI.reset();
  hide();
  document.getElementById('room').hidden = true;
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
    Title.draw(ctx, Game.time);      // the room behind the menus, and the title screen
  }
  Menus.frame(Game.time, dt);
  requestAnimationFrame(frame);
}

// The lettering comes from Google Fonts. Pictures drawn before it arrived used the fallback, so draw them again.
if (document.fonts && document.fonts.load) Promise.all([600, 800, 900].map(w => document.fonts.load(`${w} 16px Grandstander`))).then(() => { View.refresh(); Title.refresh(); Menus.refresh(); }).catch(() => {});

// Everything the game draws is in its scripts, so it is ready as soon as they are.
const bootEl = document.getElementById('boot');
bootEl.classList.add('gone'); setTimeout(() => bootEl.remove(), 500);

showTitle();
requestAnimationFrame(frame);
