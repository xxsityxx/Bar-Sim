// Bar-Sim — the mouse, on a computer (player 1).
//   · Stand at a well and click the part you want: garnish, tools, ice, mixers, liquor, the soda gun or the rail. Nobody has to shuffle along
//     the bar for it. Hold the button on Tools, or on the tin on the rail, to shake or stir.
//   · Anything else within reach works too: the glass rack, the POS, the sink and the washer.
//   · Click any guest to serve them the drink you made. The bartender walks over if they are further along. The same click checks an
//     ID, cuts them off or clears their glass when that is what they need.
//   · Click a line of a list to pick it, or away from the list to close it.
// You still walk with the keys. Once a finger has been used (touch.js) the mouse behaves like one, and this file steps aside.
'use strict';

const MouseUI = (() => {
  const canvas = document.getElementById('game');
  let pos = null, down = false, cursor = '';
  const once = { act: false, left: false, at: null, pickRow: null };

  const live = () => !TouchUI.on && Game.state === 'shift' && Game.S && !Game.paused && !document.getElementById('book').classList.contains('open');
  const me = () => Game.S.players.find(p => !p.ai && p.idx === 0) || null;
  const inBox = (q, b) => q.x >= b.x && q.x <= b.x + b.w && q.y >= b.y && q.y <= b.y + b.h;
  const rowAt = q => { const h = UIHits.panel; return h && inBox(q, h) ? h.cells.findIndex(c => inBox(q, c)) : null; };   // null: not on the list
  function place(e) { const r = canvas.getBoundingClientRect(); pos = { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }

  // The station a click would use right now, if any.
  function over(S) {
    const p = pos && live() && me();
    if (!p || p.stun > 0 || p.arrest || (p.panel && rowAt(pos) !== null)) return null;
    const s = View.stationAt(pos.x, pos.y, S);
    if (s && s.type === 'mat') return s.slot || S.customers[s.seat] ? s : null;
    return s && canReach(S, p, s) ? s : null;
  }

  window.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') place(e); });
  document.addEventListener('mouseleave', () => { pos = null; });
  window.addEventListener('pointerup', () => { down = false; });
  window.addEventListener('blur', () => { down = false; });
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button || !live()) return;
    place(e);
    const S = Game.S, p = me(); if (!p) return;
    if (p.panel) {
      const i = rowAt(pos);
      if (i !== null) { if (i >= 0) once.pickRow = i; return; }
    }
    const s = over(S);
    if (s) { once.at = s.id; if (s.type !== 'mat') once.act = down = true; }
    else if (p.panel) once.left = true;
    else if ((View.stationAt(pos.x, pos.y, S) || { type: 'mat' }).type !== 'mat' && !p.stun) say(p, 'Too far, walk over first', 1.2);
  });

  // Read once per frame by input.js, which then calls endFrame().
  function input() {
    if (!live()) { down = false; endFrame(); setCursor(''); return null; }
    const p = me(), row = p && p.panel && pos ? rowAt(pos) : null;
    if (row !== null && row >= 0) p.panel.sel = row;            // the line under the mouse is the highlighted one
    setCursor((row !== null && row >= 0) || over(Game.S) ? 'pointer' : '');
    return { act: down || once.act, left: once.left, at: once.at, pickRow: once.pickRow };
  }
  function setCursor(c) { if (c !== cursor) canvas.style.cursor = cursor = c; }
  function endFrame() { once.act = once.left = false; once.at = once.pickRow = null; }

  return { input, endFrame, over };
})();
