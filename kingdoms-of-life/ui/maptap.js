'use strict';

// Kingdoms of Life — the map's one tap model (session 15a, the owner's note 13): the small button over a tapped thing.
// The first tap on a thing on the map (another Leader of the player's, a wild group or a hunter, a colony, any object:
// a source, a dwelling, a find, a blueprint, a fossil, a site, the Lookout, a waterhole, a raft, a current …) draws the
// selected Leader's path to it (game.js planTo) and shows this chip just under it, with what the thing offers besides
// walking: Info (the object's or the group's card), Open (the colony's town), Select (the other Leader). A second tap
// on the same thing goes (game.js second: the walk; next to a wild group its fight card, next to a Leader the
// meeting). A plain tile has no chip: its first tap draws the path, the second goes. The chip keeps clear of the
// panels over the map (below the tile, else beside it, else above), hides while a window is open, a battle or the
// start screen is on, and drops when the Leader walks, another Leader is selected or a new game starts. It is placed
// again after every frame of the map (render/adventure.js calls MapTap.place). Used by game.js.

const MapTap = (() => {
  let tg = null;   // { x, y, btns: [{ label, fn }], l (the selected Leader's id), g (the game) }
  let el = null;

  function box() {
    if (el || typeof document === 'undefined') return el;
    el = document.createElement('div');
    el.id = 'tapChip';
    el.hidden = true;
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]');
      if (!b || !live()) return;
      const f = tg.btns[+b.dataset.i];
      if (f) f.fn();
    });
    document.body.appendChild(el);
    return el;
  }
  // the target belongs to this game and to the Leader selected now
  const live = () => !!(tg && G && tg.g === G && G.leaders[G.sel] && tg.l === G.leaders[G.sel].id);

  // shows the chip over the tile (x, y) with its buttons [{ label, fn }]
  function show(x, y, btns) {
    tg = { x, y, btns, l: selLeader().id, g: G };
    const b = box();
    if (!b) return;
    b.innerHTML = btns.map((q, i) => '<button class="btn small" data-i="' + i + '">' + q.label + '</button>').join('');
    place();
    // session 14h: a toast on screen moves off the tapped thing and its chip (game.js UI.avoid), so the second tap is the map's
    UI.placeToasts();
  }
  function clear() { tg = null; if (el) { el.hidden = true; el.innerHTML = ''; } }
  // is the chip's target this tile (the second tap)
  function is(x, y) { return live() && tg.x === x && tg.y === y; }
  // the chip's first button (a second tap on a thing that cannot be walked to: its card, its town)
  function press(i) { if (live() && tg.btns[i || 0]) tg.btns[i || 0].fn(); }

  // the chip's place: under the tile, else to its right or left, else above it — never over a panel or off the screen
  function place() {
    const b = box();
    if (!b) return;
    const off = !live() || UI.isOpen() || (typeof BattleUI !== 'undefined' && BattleUI.on) || (typeof Start !== 'undefined' && Start.visible);
    if (off) { b.hidden = true; return; }
    b.hidden = false;
    const T = Camera.tilePx(), w = b.offsetWidth, h = b.offsetHeight, W = window.innerWidth, H = window.innerHeight;
    const o = Camera.toScreen(tg.x, tg.y), cx = o.x + T / 2, cy = o.y + T / 2;
    const panels = [...document.querySelectorAll('#hud .chip, #tools, #tutBar, #layerKey, #pop')].filter((p) => !p.hidden && !p.closest('[hidden]'))
      .map((p) => p.getBoundingClientRect()).filter((r) => r.width && r.height);
    // (nor over the selected Leader: a chip under a rock its Leader stands beside hid the Leader)
    const l = selLeader(), lp = Camera.toScreen(l.x, l.y);
    panels.push({ left: lp.x + T * 0.1, top: lp.y + T * 0.05, right: lp.x + T * 0.9, bottom: lp.y + T * 0.95 });
    // (nor over a wild group near it and its strength label under it: the guard of the tapped rock)
    for (const n of G.neutrals) {
      if (Math.max(Math.abs(n.x - tg.x), Math.abs(n.y - tg.y)) > 2 || (n.x === tg.x && n.y === tg.y)) continue;
      const q = Camera.toScreen(n.x, n.y);
      panels.push({ left: q.x - T * 0.3, top: q.y + T * 0.05, right: q.x + T * 1.3, bottom: q.y + T * 1.15 });
    }
    const fits = (x, y) => x >= 4 && y >= 4 && x + w <= W - 4 && y + h <= H - 4 &&
      !panels.some((r) => x < r.right + 4 && x + w > r.left - 4 && y < r.bottom + 4 && y + h > r.top - 4);
    const tries = [[cx - w / 2, o.y + T + 2], [o.x + T + 4, cy - h / 2], [o.x - w - 4, cy - h / 2], [cx - w / 2, o.y - h - 2]];
    let at = tries.find(([x, y]) => fits(x, y));
    if (!at) at = [Math.min(Math.max(4, tries[0][0]), W - w - 4), Math.min(Math.max(4, tries[0][1]), H - h - 4)];
    b.style.left = Math.round(at[0]) + 'px';
    b.style.top = Math.round(at[1]) + 'px';
  }
  if (typeof GameEvents !== 'undefined') { GameEvents.on('uiOpen', () => place()); GameEvents.on('uiClose', () => setTimeout(place, 0)); }

  return { show, clear, is, press, place, target: () => (live() ? tg : null) };
})();
