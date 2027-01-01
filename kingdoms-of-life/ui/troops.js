'use strict';

// Kingdoms of Life — rows of army slots and the split dialog, as in HMM3 (session 7a). A row shows ARMY_SLOTS slots:
// a stack (its creature, its count) or a free slot. A tap picks a stack (ringed); a second tap on another slot moves
// it there — onto a stack of the same kind it merges, onto another kind they swap, onto a free slot the split dialog
// opens (how many go: a slider, − / +, Half, All); a tap on the picked stack again lets it go. The Split button opens
// the dialog for the picked stack into a free slot of its own row. The rules live in sim/ (sim/army.js troopsPlan,
// rearrange; sim/colony.js moveTroops): a refusal comes back as a toast with its reason.
// `at` names the place (a colony's id on the town screen, a Leader's id on its card), so a pick never leaks from one
// window to another; `armyOf(side)` gives the array of a side ('army' | 'garrison'); `move(from, to, n)` applies a
// move and returns { ok } or a refusal. The windows draw the creature pictures with Troops.draw(root) and wire the
// slider with Troops.wire(root). Used by ui/colony.js (the garrison and the visiting Leader) and ui/cards.js (the
// Leader card on the map).
// Session 15b (owner's notes 14–16): every slot shows the creature's level (a small digit, bottom left), the signs
// of the conditions it tolerates (top right, the same rule for every creature: its own tolerance and its variant's,
// never only a variant's; ⚔ for a combat variant) and a thin bar of its strength (right edge: sim/army.js
// stackStrength against the strongest stack of the window's rows, `opts.max`). A picked stack gets Info beside Split:
// the creature card (ui/creature.js; `opts.back` brings the window back), which also holds Dismiss with its confirm
// where the window gives the stack's owner (sim/army.js dismiss: they go back to the wild). Dismiss is not a third
// button here: three word buttons do not fit the town's narrow column at 740 × 360 in Russian.

const Troops = (() => {
  // (each carries the game it was made in, g: a new game or a loaded save drops a pick left open)
  let sel = null;   // { at, side, i, g }: the picked stack
  let dlg = null;   // { at, from: { side, i }, to: { side, j }, n, max, g }: the split dialog

  const unitPic = (u, size) => '<canvas class="pic" data-unit="' + u + '" width="' + size + '" height="' + size + '"></canvas>';
  function draw(root) {
    root.querySelectorAll('canvas[data-unit]').forEach((cv) => {
      const css = +cv.getAttribute('width'), d = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      cv.style.width = css + 'px'; cv.style.height = css + 'px';
      cv.width = css * d; cv.height = css * d;
      const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
      Art.unit(cv.dataset.unit, c, css / 2, css / 2, css * 0.92);
    });
  }

  const picked = (at) => (sel && sel.at === at && sel.g === G ? sel : null);
  const dialog = (at) => (dlg && dlg.at === at && dlg.g === G ? dlg : null);
  function reset(at) { if (!at || (sel && sel.at === at)) sel = null; if (!at || (dlg && dlg.at === at)) dlg = null; }

  // session 15b: the signs a stack tolerates, ⚔ after them for a combat variant (all of them, as in its name: ui/text.js)
  const tolMark = (s) => Txt.signs(s.u, s.v).join('');
  // the strongest stack of some rows (the bar's 100 %)
  function maxStrength(...armies) { return Math.max(1e-9, ...armies.flat().filter(Boolean).map(stackStrength)); }
  // the level digit, the signs and the strength bar of a slot
  function marks(s, max) {
    const m = tolMark(s), k = Math.max(0.06, Math.min(1, stackStrength(s) / max));
    return '<span class="lv" aria-label="' + tr('Level {n}', { n: UNITS[s.u].tier }) + '">' + UNITS[s.u].tier + '</span>' + (m ? '<span class="vm">' + m + '</span>' : '') +
      '<span class="pw" title="' + tr('Strength') + '"><i style="height:' + Math.round(k * 100) + '%"></i></span>';
  }

  // a row of slots: opts { cond (a settlement's conditions: a stack that cannot live there is marked), names (the
  // creature's name under its count: the Leader card), max (session 15b: the strength of the strongest stack of the
  // window's rows; default: of this row) }
  function row(at, side, army, opts) {
    const o = opts || {}, p = picked(at), d = dialog(at), max = o.max || maxStrength(army);
    let html = '<div class="slots" data-side="' + side + '">';
    for (let j = 0; j < ARMY_SLOTS; j++) {
      const s = army[j], on = p && p.side === side && p.i === j, target = d && d.to.side === side && d.to.j === j;
      if (!s) {
        html += '<button class="slot free' + (p || target ? ' open' : '') + '" data-act="slot" data-side="' + side + '" data-j="' + j + '" aria-label="' + tr('Free slot') + '">' +
          (p || target ? '<span class="plus">+</span>' : '') + '</button>';
        continue;
      }
      const bad = o.cond && !canLive(s, o.cond);
      html += '<button class="slot' + (on ? ' on' : '') + (bad ? ' bad' : '') + '" data-act="slot" data-side="' + side + '" data-j="' + j + '" aria-pressed="' + !!on + '" title="' + esc(plain(Txt.stack(s))) + '">' +
        unitPic(s.u, 34) + (o.names ? '<span class="sn"><b>' + fmtStack(s.n) + '</b><small>' + Txt.unit(s.u) + '</small></span>' : '<b>' + fmtStack(s.n) + '</b>') + marks(s, max) +
        // session 11b: the stack's realm in a chapter with both realms
        (twoRealms() ? '<span class="rm">' + Txt.realmIcon(unitRealmKey(s.u)) + '</span>' : '') +
        // session 16c: a hungry warm stack (no Sugar last night: −Attack, ui/climate.js)
        (s.hungry && typeof ClimateUI !== 'undefined' ? ClimateUI.slotMark(s) : '') + '</button>';
    }
    return html + '</div>';
  }
  const plain = (h) => String(h).replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ');

  // the line beside the rows: what a tap does now, and the Split button; session 15b: Info (the creature card, with
  // Dismiss in it)
  function hint(at, armyOf) {
    const p = picked(at);
    if (!p) return '<span class="grey">' + tr('Tap a stack to move it.') + '</span>';
    const s = armyOf(p.side)[p.i];
    if (!s) { sel = null; return '<span class="grey">' + tr('Tap a stack to move it.') + '</span>'; }
    return '<span>' + tr('{unit} × {n}: tap where it goes.', { unit: Txt.stack(s), n: fmtNum(s.n) }) + '</span><span class="tBtns">' +
      (s.n > 1 ? '<button class="btn small" data-act="split">' + tr('Split') + '</button>' : '') +
      '<button class="btn small" data-act="info">' + tr('Info') + '</button></span>';
  }

  // the most that may move: all of it, but a Leader's last creature stays (the sim refuses it anyway)
  function maxOf(from, armyOf, keepOne) {
    const s = armyOf(from.side)[from.i];
    if (!s) return 0;
    return keepOne && keepOne(from.side) && armyCount(armyOf(from.side)) === s.n ? s.n - 1 : s.n;
  }
  function openSplit(at, from, to, armyOf, keepOne) {
    const s = armyOf(from.side)[from.i];
    let max = maxOf(from, armyOf, keepOne);
    if (to.side === from.side) max = Math.min(max, s.n - 1);
    if (max < 1) return refusal(tr('{unit} × {n}: nothing to split off.', { unit: Txt.stack(s), n: s.n }));
    // notes 2 · map (the owner's note): a move to the other row opens at the most that may go (a Leader's last creature
    // stays: maxOf); Split inside one row keeps half, as before — Half is there for the other way
    const n0 = to.side === from.side ? Math.floor(s.n / 2) : max;
    dlg = { at, from, to, n: Math.max(1, Math.min(max, n0)), max, sn: s.n, g: G };
    return null;
  }
  const refusal = (text) => ({ ok: false, text });

  // the split dialog: names: { army: 'Mandible', garrison: 'Garrison' }
  function dialogHtml(at, armyOf, names) {
    const d = dialog(at);
    if (!d) return '';
    const s = armyOf(d.from.side)[d.from.i];
    if (!s) { dlg = null; return ''; }
    const fromName = names[d.from.side], toName = d.to.side === d.from.side ? tr('New stack') : names[d.to.side];
    return '<div class="splitDlg"><div class="sHead">' + unitPic(s.u, 40) + '<h3>' + tr('Split: {unit} × {n}', { unit: Txt.stack(s), n: fmtNum(s.n) }) + '</h3></div>' +
      '<div class="sNums"><div><small>' + fromName + '</small><b data-split-a>' + (s.n - d.n) + '</b></div>' +
      '<button class="btn small" data-act="sDec" aria-label="−1">−</button>' + '<input type="range" class="splitRange" min="1" max="' + d.max + '" value="' + d.n + '" aria-label="' + tr('How many move') + '">' +
      '<button class="btn small" data-act="sInc" aria-label="+1">+</button>' + '<div><small>' + toName + '</small><b data-split-b>' + d.n + '</b></div></div>' +
      '<div class="sBtns"><button class="btn small" data-act="sHalf">' + tr('Half') + '</button>' + '<button class="btn small" data-act="sAll">' + tr('Max') + '</button>' +
      '<span class="gap"></span><button class="btn small" data-act="sCancel" data-default>' + tr('Cancel') + '</button>' +
      '<button class="btn small primary" data-act="sOk">' + tr('Move {n}', { n: '<span data-split-b>' + d.n + '</span>' }) + '</button></div></div>';
  }
  // the slider changes the numbers in place (no redraw while it is dragged)
  function wire(root) {
    const r = root.querySelector('.splitRange');
    if (!r || !dlg) return;
    r.addEventListener('input', () => {
      if (!dlg) return;
      dlg.n = +r.value;
      root.querySelectorAll('[data-split-b]').forEach((e) => { e.textContent = dlg.n; });
      const a = root.querySelector('[data-split-a]');
      if (a) a.textContent = dlg.sn - dlg.n;
    });
  }

  // the actions of a window with rows: at, armyOf, move(from, to, n) → r, after() redraws, keepOne(side) → a Leader's
  // side keeps a creature; opts (session 15b): back ({ name, data }: the window Info returns to), ownerOf(side) (the
  // Leader or the colony a stack is dismissed from; none: no Dismiss)
  function actions(at, armyOf, move, after, keepOne, opts) {
    const o = opts || {};
    const done = (r) => { if (r && !r.ok) UI.toast(r.text || Txt.why(r), 'warn'); after(); };
    const stackOfDlg = () => dlg && armyOf(dlg.from.side)[dlg.from.i];
    return {
      // the creature card of the picked stack; with its owner it offers Dismiss (ui/creature.js)
      info: () => {
        const p = picked(at), s = p && armyOf(p.side)[p.i];
        if (!s) { sel = null; return after(); }
        UI.open('creature', { u: s.u, v: s.v, n: s.n, back: o.back, s, at, owner: o.ownerOf ? o.ownerOf(p.side) : null });
      },
      slot: (b) => {
        const side = b.dataset.side, j = +b.dataset.j, A = armyOf(side);
        dlg = null;
        const p = picked(at) && armyOf(sel.side)[sel.i] ? sel : null;
        if (!p) { sel = A[j] ? { at, side, i: j, g: G } : null; return after(); }
        if (p.side === side && p.i === j) { sel = null; return after(); }
        if (!A[j]) {
          // a lone creature just moves; a stack opens the dialog: how many go
          if (armyOf(p.side)[p.i].n === 1) { sel = null; return done(move(p, { side, j: null })); }
          const r = openSplit(at, p, { side, j }, armyOf, keepOne);
          if (!dlg) sel = null;
          return done(r);
        }
        sel = null;
        return done(move(p, { side, j }));
      },
      split: () => {
        const p = picked(at);
        if (!p || !armyOf(p.side)[p.i]) { sel = null; return after(); }
        const A = armyOf(p.side);
        const r = A.length < ARMY_SLOTS ? openSplit(at, p, { side: p.side, j: null }, armyOf, keepOne)
          : refusal(tr('No free slot: all {n} are taken. Merge two stacks of the same kind first.', { n: ARMY_SLOTS }));
        return done(r);
      },
      sDec: () => { if (dlg) dlg.n = Math.max(1, dlg.n - 1); after(); },
      sInc: () => { if (dlg) dlg.n = Math.min(dlg.max, dlg.n + 1); after(); },
      sHalf: () => { const s = stackOfDlg(); if (dlg && s) dlg.n = Math.max(1, Math.min(dlg.max, Math.floor(s.n / 2))); after(); },
      sAll: () => { if (dlg) dlg.n = dlg.max; after(); },
      sCancel: () => { dlg = null; sel = null; after(); },
      sOk: () => {
        if (!dlg) return after();
        const d = dlg;
        dlg = null; sel = null;
        // into a free slot: the new stack goes at the end of its row (sim/army.js troopsPlan)
        done(move(d.from, { side: d.to.side, j: null }, d.n));
      }
    };
  }

  return { row, hint, draw, wire, actions, dialogHtml, reset, picked, dialog, unitPic, maxStrength, tolMark, marks };
})();
