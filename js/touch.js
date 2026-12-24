// Bar-Sim — touch play, for phones and tablets (one player).
//   · Drag anywhere on the bar to walk: a floating joystick appears under your thumb.
//   · Standing at a well, tap any part of it to use it on the spot; hold a finger on Tools to shake or stir.
//   · Tap the floor to walk there. Tap a station further off (a glass rack, the POS...) to walk there and use it. Tap any guest
//     to serve them the drink you made (the bartender walks over if they have to), clear their glass, check ID or cut them off.
//   · USE (hold to shake or stir), GUEST and RUN buttons sit under the right thumb. Book and Pause sit at the top right.
//   · In a drink list, tap a row to pick it. Tap anywhere else to close the list.
// Only switched on for touch screens (or with ?touch=1 in the address, to try it with a mouse). Everything funnels into the
// same input fields the keyboard and gamepad use, so the game itself does not know the difference.
'use strict';

const TouchUI = (() => {
  const forced = /[?&]touch=1/.test(location.search);
  const coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  // on: the controls are showing. phone: a small screen, which gets the shorter bar. unit: canvas units per real pixel.
  // k and hudK: how much bigger text and boxes, and the scoreboard, are drawn on the canvas, which the screen then shrinks.
  // gutter: canvas units kept clear on the right of a phone screen, where the buttons sit.
  // low: use lighter graphics. portrait: held sideways it is a different game, so it asks to be turned.
  const T = { on: false, k: 1, hudK: 1, unit: 1, phone: false, gutter: 0, low: coarse || forced };
  const GUTTER_PX = 104, PHONE_PX = 600;
  const stick = { x: 0, y: 0 };
  const held = { act: false, alt: false, sprint: false };
  const once = { book: false, pause: false, left: false, act: false, alt: false, pickRow: null, at: null };
  let target = null, lastPos = null, stuckSince = 0;
  let field = null;     // the finger that is on the playing field
  let canvas = null, base = null, knob = null;
  const STICK_R = 54, DRAG_PX = 12, TAP_MS = 380;

  const me = () => (typeof Game !== 'undefined' && Game.S ? Game.S.players.find(p => !p.ai && p.idx === 0) : null);

  function toCanvas(cx, cy) {
    const r = canvas.getBoundingClientRect();
    return { x: (cx - r.left) / r.width * W, y: (cy - r.top) / r.height * H };
  }

  // ——— The on-screen controls ———————————————————————————————————
  function build() {
    const root = document.createElement('div');
    root.id = 'touch';
    root.innerHTML = `
      <div class="tc-base"><div class="tc-knob"></div></div>
      <button type="button" class="tc-btn tc-act" data-b="act" aria-label="Use">USE<small>hold to shake</small></button>
      <button type="button" class="tc-btn tc-alt" data-b="alt" aria-label="Guest">GUEST</button>
      <button type="button" class="tc-btn tc-run" data-b="sprint" aria-label="Run">RUN</button>
      <button type="button" class="tc-mini tc-book" data-b="book" aria-label="Recipe book">Book</button>
      <button type="button" class="tc-mini tc-pause" data-b="pause" aria-label="Pause">Pause</button>`;
    document.getElementById('stage').appendChild(root);
    const rot = document.createElement('div');
    rot.id = 'rotate';
    rot.innerHTML = '<div><b>Turn your phone sideways</b><span>Bar-Sim is played in landscape.</span></div>';
    document.body.appendChild(rot);
    base = root.querySelector('.tc-base'); knob = root.querySelector('.tc-knob');
    root.querySelectorAll('[data-b]').forEach(btn => {
      const b = btn.dataset.b;
      const down = e => {
        e.preventDefault();
        try { btn.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
        btn.classList.add('down');
        if (b === 'book' || b === 'pause') once[b] = true; else { held[b] = true; if (b === 'alt') once.alt = true; }
      };
      const up = () => { btn.classList.remove('down'); if (b in held) held[b] = false; };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('lostpointercapture', up);
      btn.addEventListener('contextmenu', e => e.preventDefault());
    });
  }

  function showStick(x, y) { base.style.left = x + 'px'; base.style.top = y + 'px'; base.classList.add('on'); knob.style.transform = 'translate(-50%, -50%)'; }
  function moveKnob(dx, dy) { knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`; }
  function hideStick() { base.classList.remove('on'); }

  const onList = q => { const h = window.UIHits && UIHits.panel; return !!h && q.x >= h.x && q.x <= h.x + h.w && q.y >= h.y && q.y <= h.y + h.h; };

  // ——— The playing field: drag to walk, tap to go ——————————————————————
  function attachField() {
    canvas.addEventListener('pointerdown', e => {
      if (!T.on || field) return;
      field = { id: e.pointerId, sx: e.clientX, sy: e.clientY, t0: performance.now(), drag: false, mix: false };
      const p = me(), q = toCanvas(e.clientX, e.clientY), s = p && !p.held && !(p.panel && onList(q)) && Game.state === 'shift' && !Game.paused && View.stationAt(q.x, q.y, Game.S);
      const v = s && (s.type === 'mix' || s.type === 'rail') && canReach(Game.S, p, s) ? railTool(Game.S, p, s.well) : null;
      if (v && total(v) > 0 && !v.method) { field.mix = held.act = true; once.at = s.id; target = null; }   // hold to shake or stir
      try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
    });
    canvas.addEventListener('pointermove', e => {
      if (!field || e.pointerId !== field.id || field.mix) return;
      const dx = e.clientX - field.sx, dy = e.clientY - field.sy, len = Math.hypot(dx, dy);
      if (!field.drag && len > DRAG_PX) { field.drag = true; target = null; showStick(field.sx, field.sy); }
      if (field.drag) {
        const m = Math.min(1, len / STICK_R);
        stick.x = len ? dx / len * m : 0; stick.y = len ? dy / len * m : 0;
        moveKnob(stick.x * STICK_R, stick.y * STICK_R);
      }
    });
    const end = e => {
      if (!field || e.pointerId !== field.id) return;
      const f = field; field = null;
      if (f.mix) { held.act = false; return; }
      stick.x = stick.y = 0; hideStick();
      if (!f.drag && e.type === 'pointerup' && performance.now() - f.t0 < TAP_MS) tap(e.clientX, e.clientY);
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('contextmenu', e => e.preventDefault());
  }

  function tap(cx, cy) {
    if (typeof Game === 'undefined' || Game.state !== 'shift' || !Game.S || Game.paused) return;
    const p = me(); if (!p) return;
    const q = toCanvas(cx, cy);
    if (p.panel) {
      if (onList(q)) {
        const h = UIHits.panel;
        const i = h.cells.findIndex(c => q.x >= c.x && q.x <= c.x + c.w && q.y >= c.y && q.y <= c.y + c.h);
        if (i >= 0) once.pickRow = i;
        else if (q.y < h.cells[0].y) once.left = true;   // the title row, with its ✕
        return;
      }
      once.left = true;   // a tap outside the list closes it, and then counts as an ordinary tap (below)
    }
    if (q.y < 46 * T.hudK + 2) return;   // the scoreboard
    const hit = View.pick(q.x, q.y, Game.S);
    if (!hit) return;
    target = hit;
    if (hit.station && canReach(Game.S, p, hit.station)) { once.left = false; arrive(); }      // no need to walk
  }

  // They are there: use what was tapped.
  function arrive() {
    if (target.use) once[target.use] = true;
    if (target.station) once.at = target.station.id;
    target = null;
  }

  // ——— What the game reads every frame ———————————————————————————————
  // Returns the controls as one player's input, or null when touch is off.
  function input() {
    if (!T.on) return null;
    const s = { mx: 0, my: 0, up: false, down: false, left: false, right: false, act: false, alt: false, sprint: false, analog: false };
    const p = me();
    const stickOn = Math.hypot(stick.x, stick.y) > 0.18;
    if (stickOn) {
      s.mx = stick.x; s.my = stick.y; s.analog = true;
      if (stick.y < -0.6) s.up = true;
      if (stick.y > 0.6) s.down = true;
      if (stick.x < -0.6) s.left = true;
      if (stick.x > 0.6) s.right = true;
    } else if (target && p) {
      if (p.stun > 0 || p.arrest) target = null;
      else {
        const dx = target.x - p.x, dy = target.y - p.y, d = Math.hypot(dx, dy), now = performance.now();
        if (d <= 10) arrive();
        else {
          s.mx = dx / d; s.my = dy / d; s.analog = true;
          // Blocked (by another person, or a wall)? Give up after a moment, using the station if we got close.
          if (lastPos && Math.hypot(p.x - lastPos.x, p.y - lastPos.y) < 0.4) {
            if (!stuckSince) stuckSince = now;
            if (now - stuckSince > 600) { if (d < 60) arrive(); else target = null; }
          } else stuckSince = 0;
          lastPos = { x: p.x, y: p.y };
        }
      }
    } else { lastPos = null; stuckSince = 0; }
    s.act = held.act || once.act; s.alt = held.alt || once.alt; s.sprint = held.sprint;
    if (once.left) s.left = true;
    s.at = once.at;
    if (p && p.panel && !once.left) target = null;   // a list opened (we arrived), so the walk is over
    return s;
  }
  const takePick = () => { const r = once.pickRow; once.pickRow = null; return r; };
  // One-shot presses meant for the whole game (Book, Pause); cleared as they are read.
  function takeGlobal() { const r = { pause: once.pause, book: once.book }; once.pause = once.book = false; return r; }
  // Called once per frame after player 1's input was read: one-frame presses are used up.
  function endFrame() { once.act = once.alt = once.left = false; once.at = null; }
  function reset() { stick.x = stick.y = 0; held.act = held.alt = held.sprint = false; once.book = once.pause = once.left = once.act = once.alt = false; once.pickRow = once.at = null; target = null; }

  // ——— Switching on ———————————————————————————————————————————
  function enable() {
    if (T.on) return;
    T.on = true; T.low = true;
    document.body.classList.add('touch');
    if (!base) { canvas = document.getElementById('game'); build(); attachField(); }
    window.dispatchEvent(new Event('resize'));   // main.js fits the canvas again, and calls measure()
  }
  const isPhone = () => T.on && Math.min(window.innerWidth, window.innerHeight) < PHONE_PX;
  // Called by main.js whenever the canvas changes size. scale: real pixels per canvas unit. Sizes are chosen so that the smallest
  // text (10) comes out at about 10.5 real pixels, whatever the screen.
  function measure(scale) {
    if (!T.on) return;
    const within = (v, a, b) => Math.max(a, Math.min(b, v));
    T.phone = isPhone(); T.unit = 1 / scale;
    T.k = within(1.05 / scale, 1, 2.4); T.hudK = within(0.82 / scale, 1, 1.9);
    T.gutter = T.phone ? GUTTER_PX / scale : 0;
    document.body.classList.toggle('phone', T.phone);
    // The Book and Pause buttons sit just under the scoreboard, which is drawn 46 units tall.
    document.documentElement.style.setProperty('--hud-h', Math.round(46 * T.hudK * scale + 6) + 'px');
  }

  // Fullscreen where the browser offers it (not on iPhone Safari), and landscape if it will let us.
  const canFull = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  function fullscreen() {
    const d = document, el = d.documentElement;
    if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
    const go = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!go) return;
    Promise.resolve(go.call(el)).then(() => { try { return screen.orientation.lock('landscape'); } catch (e) { return null; } }).catch(() => { });
  }

  if (coarse || forced) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enable); else enable();
  } else {
    // A laptop with a touch screen: switch the controls on the first time a finger is used.
    window.addEventListener('touchstart', function once1() { window.removeEventListener('touchstart', once1); enable(); }, { passive: true });
  }

  return {
    get on() { return T.on; }, get k() { return T.k; }, get hudK() { return T.hudK; }, get unit() { return T.unit; }, get phone() { return T.phone; }, get gutter() { return T.gutter; },
    measure, isPhone, get low() { return T.low; },
    input, takePick, takeGlobal, endFrame, reset, fullscreen, canFullscreen: canFull,
    debug: () => ({ target, dragging: !!field, stick: { x: stick.x, y: stick.y }, held: { ...held }, once: { ...once } }),
  };
})();
