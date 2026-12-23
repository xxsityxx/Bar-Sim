// Bar-Sim — boot + main loop.
'use strict';

const Game = { state: 'menu', S: null, paused: false, lastCfg: null, setup: null, time: 0 };

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Fits the canvas to the screen. It is 16:9 with black bars, except on a phone, where it widens to use the whole screen.
function fit() {
  const st = document.getElementById('stage'), sw = st.clientWidth, sh = st.clientHeight;
  const wide = TouchUI.isPhone() ? clamp(Math.round(H * sw / sh), 1280, 1900) : 1280;
  if (wide !== W || canvas.width !== wide) { W = wide; canvas.width = wide; }
  const s = Math.min(sw / W, sh / H);
  canvas.style.width = W * s + 'px';
  canvas.style.height = H * s + 'px';
  TouchUI.measure(s);
}
window.addEventListener('resize', fit);
window.addEventListener('orientationchange', () => setTimeout(fit, 250));
fit();

function startShift(cfg) {
  if (!window.renderShift) { alert('Bar-Sim needs WebGL 2, which this browser or graphics driver does not provide.'); return; }
  TouchUI.reset();
  hide();
  closeShiftBook();
  Game.lastCfg = cfg;
  Game.S = createShift(Object.assign({}, cfg, { compact: TouchUI.phone }));   // a phone gets the 2-well bar
  Game.state = 'shift';
  Game.paused = false;
  Input.setSolo(cfg.roles.length === 1);
  banner(Game.S, Game.S.venue.name, cfg.team === 'versus' && cfg.roles.filter(r => r === 'bartender').length > 1
    ? 'SALES BATTLE — most sales wins!' : `${Game.S.venue.culture} · doors open`, Game.S.venue.pal.accent, 2.5);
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
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  Game.time += dt;
  // The touch controls only show during a shift, and a shift needs the phone sideways.
  const cl = document.body.classList;
  cl.toggle('in-shift', Game.state === 'shift');
  tellHost(Game.state === 'shift');
  cl.toggle('paused', Game.paused);
  cl.toggle('book-open', document.getElementById('book').classList.contains('open'));
  if (TouchUI.on && window.innerHeight > window.innerWidth) autoPause();
  Sfx.ambience(Game.state === 'shift' ? (Game.paused ? 0.4 : 1) : 0);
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
    if (Game.S) window.renderShift(ctx, Game.S, Game.time);
  } else {
    drawAttract(ctx, Game.time);
  }
  requestAnimationFrame(frame);
}

// Animated backdrop behind menus.
function drawAttract(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1a1020'); g.addColorStop(1, '#3b1f2b');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) {
    const x = (i * 97 + t * 20 * (1 + i % 3)) % (W + 60) - 30;
    const y = H - ((i * 53 + t * 30 * (1 + i % 2)) % (H + 40));
    ctx.fillStyle = `rgba(255,${180 + (i % 4) * 15},120,${0.08 + (i % 5) * 0.03})`;
    ctx.beginPath(); ctx.arc(x, y, 3 + i % 6, 0, Math.PI * 2); ctx.fill();
  }
  const types = ['coupe', 'martini', 'rocks', 'highball', 'wine', 'flute'];
  const fills = [{ lime: 1, white_rum: 2 }, { gin: 2.5 }, { bourbon: 2 }, { campari: 1, soda: 3 }, { aperol: 2, prosecco: 3 }, { prosecco: 4 }];
  types.forEach((ty, i) => {
    const v = { kind: 'glass', type: ty, contents: fills[i], ice: ty === 'rocks' || ty === 'highball', garnish: [i % 2 ? 'lemon_twist' : 'lime_wheel'] };
    drawVessel(ctx, v, 140 + i * 200, 660 + Math.sin(t * 1.5 + i) * 6, 2.2);
  });
}

// The loading screen covers the title until the 3D models have arrived; if they cannot, or this device has no WebGL 2, it says so.
const bootEl = document.getElementById('boot'), bootMsg = document.getElementById('boot-msg'), bootRetry = document.getElementById('boot-retry');
function bootDone() { bootEl.classList.add('gone'); setTimeout(() => bootEl.remove(), 500); }
function bootFail(msg) { bootMsg.textContent = msg; bootRetry.hidden = false; }
bootRetry.addEventListener('click', () => location.reload());
if (!window.renderShift) bootFail('Bar-Sim needs WebGL 2, which this browser or graphics driver does not provide. Try a recent version of Chrome, Edge, Firefox or Safari.');
else R3D.ready.then(() => (R3D.loaded() ? bootDone() : bootFail('The game files could not be loaded. Check your connection and try again.')));

showTitle();
requestAnimationFrame(frame);
