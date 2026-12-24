// Input: keyboard schemes + gamepads, mapped to up to 4 players.
'use strict';

const Input = (() => {
  const down = new Set();
  const KEY_SCHEMES = [
    { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'],
      act: ['Space', 'KeyE'], alt: ['KeyQ'], sprint: ['ShiftLeft'] },
    { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'],
      act: ['Enter', 'NumpadEnter'], alt: ['Slash', 'Period'], sprint: ['ShiftRight'] },
  ];
  const prev = [{}, {}, {}, {}];
  const prevGlobal = {};
  let soloKeyboardBoth = false; // a solo player may use either keyboard scheme

  window.addEventListener('keydown', e => {
    const typing = e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
    if (!typing && ['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    down.add(e.code);
  });
  window.addEventListener('keyup', e => down.delete(e.code));
  window.addEventListener('blur', () => down.clear());

  const any = codes => codes.some(c => down.has(c));

  function pad(i) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const p = pads && pads[i];
    return p && p.connected ? p : null;
  }
  const btn = (p, i) => !!(p && p.buttons[i] && p.buttons[i].pressed);

  function raw(i) {
    const s = { mx: 0, my: 0, up: false, down: false, left: false, right: false,
                act: false, alt: false, sprint: false, book: false, pause: false };
    const schemes = soloKeyboardBoth && i === 0 ? KEY_SCHEMES : (KEY_SCHEMES[i] ? [KEY_SCHEMES[i]] : []);
    for (const k of schemes) {
      if (any(k.up)) s.up = true;
      if (any(k.down)) s.down = true;
      if (any(k.left)) s.left = true;
      if (any(k.right)) s.right = true;
      if (any(k.act)) s.act = true;
      if (any(k.alt)) s.alt = true;
      if (any(k.sprint)) s.sprint = true;
    }
    const p = pad(i);
    let stick = false;
    if (p) {
      const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
      if (Math.hypot(ax, ay) > 0.3) { s.mx = ax; s.my = ay; stick = true; }
      if (btn(p, 12) || ay < -0.6) s.up = true;
      if (btn(p, 13) || ay > 0.6) s.down = true;
      if (btn(p, 14) || ax < -0.6) s.left = true;
      if (btn(p, 15) || ax > 0.6) s.right = true;
      if (btn(p, 0)) s.act = true;
      if (btn(p, 2)) s.alt = true;
      if (btn(p, 1) || btn(p, 5) || btn(p, 7)) s.sprint = true;
      if (btn(p, 3)) s.book = true;
      if (btn(p, 9)) s.pause = true;
    }
    // Touch controls belong to player 1 (see touch.js).
    if (i === 0 && typeof TouchUI !== 'undefined') {
      const t = TouchUI.input();
      if (t) {
        s.up = s.up || t.up; s.down = s.down || t.down; s.left = s.left || t.left; s.right = s.right || t.right;
        s.act = s.act || t.act; s.alt = s.alt || t.alt; s.sprint = s.sprint || t.sprint;
        if (t.analog) { s.mx = t.mx; s.my = t.my; stick = true; }
        s.at = t.at;
      }
      const m = MouseUI.input();      // the mouse is player 1's too
      if (m) { s.act = s.act || m.act; s.alt = s.alt || m.alt; s.left = s.left || m.left; s.at = m.at; s.pickRow = m.pickRow; }
    }
    if (!stick) {
      s.mx = (s.right ? 1 : 0) - (s.left ? 1 : 0);
      s.my = (s.down ? 1 : 0) - (s.up ? 1 : 0);
    }
    const len = Math.hypot(s.mx, s.my);
    if (len > 1) { s.mx /= len; s.my /= len; }
    return s;
  }

  // Held state plus *Pressed edge flags for this frame. Call once per player per frame.
  function player(i) {
    const s = raw(i);
    const p = prev[i];
    for (const k of ['up', 'down', 'left', 'right', 'act', 'alt', 'book', 'pause']) {
      s[k + 'Pressed'] = s[k] && !p[k];
      p[k] = s[k];
    }
    if (i === 0 && typeof TouchUI !== 'undefined') { const row = TouchUI.takePick(); if (row != null) s.pickRow = row; TouchUI.endFrame(); MouseUI.endFrame(); }   // a tapped or clicked row of a list
    return s;
  }

  function global() {
    const s = { pause: down.has('Escape'), book: down.has('Tab') };
    if (typeof TouchUI !== 'undefined' && TouchUI.on) { const t = TouchUI.takeGlobal(); if (t.pause) s.pause = true; if (t.book) s.book = true; }
    const out = { pausePressed: s.pause && !prevGlobal.pause, bookPressed: s.book && !prevGlobal.book };
    Object.assign(prevGlobal, s);
    return out;
  }

  function padCount() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let n = 0;
    for (const p of pads) if (p && p.connected) n++;
    return n;
  }

  return { player, global, padCount, setSolo: v => { soloKeyboardBoth = v; } };
})();
