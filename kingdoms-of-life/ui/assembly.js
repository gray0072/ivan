'use strict';

// Kingdoms of Life — the assembly screen (spec/molecules.md › Assembly, spec/learning.md › Science mode): the view
// `blueprint` ({ mol, back }), opened from the Blueprint Book, the colony's best action, the pop-up of a blueprint
// found and the Leader card. Phone first (873 × 393 in landscape): the molecule's outline with its empty places on a
// canvas on the left, the tray of pieces on the right (atom balls C H O N P S, whole blocks: sugar, phosphate, base,
// rings), the formula filling up at the top, one line of help or of what is wrong at the bottom.
//   - Drag a piece onto a place (pointer events: mouse and touch), or tap a piece and then a place; a tap on a piece
//     already picked, or on its "all N" button beside it, fills all its places (Basic; in Advanced only H and blocks);
//     a tap on a place with nothing picked cycles its piece; a placed piece dragged off the molecule is taken away.
//     Undo and Clear (back to the ready part).
//   - Session 10a: a big molecule opens with a ready part (sim/blueprints.js asmReady: day 1's glucose with only its
//     5 –OH groups left, later the carbon skeleton), drawn like placed atoms but fixed; the line below says what is
//     left. Until "all" was used once (the setting fillKnown), the first "all" button pulses and the line says
//     "Tap a ball twice…".
//   - Basic: each place has the colour of its atom. Advanced: grey places with their number of bonds (C 4, N 3, O 2,
//     H 1, S 2); a wrong atom stays in its place, marked red, and the line below says why in one sentence
//     (sim/blueprints.js placeCheck). Blocks fit by their outline in both modes.
//   - The last right piece assembles the molecule (sim/blueprints.js assemble: the atoms are paid, an artifact goes
//     on the selected Leader or to the store); the screen then shows the whole molecule, what it does, the atoms paid
//     and the way on (the building's row in the capital, the Leader card).
//   - Session 15a: `for` (a Leader's id, the meeting window's "Assemble one for …", ui/meet.js): the artifact goes on that
//     Leader instead of the selected one.
//   - Space / Enter never spend: the view has no default button, so they go back (ui/windows.js). Closing returns to
//     where the screen was opened from (data.back).
// The placement in progress stays while the game runs (reopening the same blueprint goes on with it). A piece put in
// emits piecePlaced { mol, ok, n } (ui/sounds.js: a click, or a soft "boo-boop" for a wrong one).
// Used by ui/blueprints.js, ui/colony.js and game.js.

const Assembly = (() => {
  const SCALE_MAX = 64;            // px per bond length at most (small molecules)
  let A = null;                    // { mol, game (a new game starts afresh), placed, ready (a Set of places), level, sel, hist, bad, msg, done }
  let cv = null, geo = null, drag = null, ghost = null;
  const mode = () => (Settings.get('science') === 'advanced' ? 'advanced' : 'basic');

  function reset(id) {
    const md = mode();
    A = { mol: id, game: G, placed: asmStart(id, md), ready: new Set(asmReady(id, md)), level: asmReadyLevel(id, md), sel: null, hist: [], bad: null, msg: null, done: null };
  }
  // the placement with only the ready part (Clear)
  function startPlacement() { const p = asmEmpty(A.mol), L = bpLayout(A.mol); for (const i of A.ready) p[i] = L.slots[i].piece; return p; }
  // can "all" fill this piece now (Basic: any; Advanced: H and blocks), and how many places it fills
  function canFillAll(p, md, left) { return left >= 2 && (md === 'basic' || (p.kind !== 'atom' && p.kind !== 'ion')); }
  // the hint of "all" (until used once): the first piece it would fill, or null
  function fillHint(md, st) {
    if (Settings.get('fillKnown') || md !== 'basic') return null;
    const p = bpLayout(A.mol).pieces.find((x) => canFillAll(x, md, st.left[x.piece] || 0));
    return p ? p.piece : null;
  }
  // what is left to place: "5 O 5 H", blocks by name
  function leftList(st) {
    const atoms = {}, blocks = [];
    for (const p of bpLayout(A.mol).pieces) {
      const n = st.left[p.piece] || 0;
      if (!n) continue;
      if (p.kind === 'block') blocks.push(esc(tr(p.name))); else atoms[p.piece] = n;
    }
    return blocks.concat(Object.keys(atoms).length ? [Txt.atoms(atoms)] : []).join(', ');
  }
  // what the canvas shows: the placement, or the whole molecule once it is assembled
  function shown(state) { return state === 'work' || state === 'locked' ? A.placed : asmSolve(A.mol); }
  function stateOf() {
    if (A.done) return { state: 'complete', can: null };
    const can = canAssemble(A.mol);
    return { state: can.ok ? 'work' : can.done ? 'have' : 'locked', can };
  }
  const pieceName = (p) => (ATOMS[p] ? p : tr(bpLayout(A.mol).pieces.find((x) => x.piece === p).name));

  // ── the parts of the screen ──
  function headInfo(state) {
    const m = MOLECULES[A.mol], st = asmState(A.mol, shown(state), mode());
    const total = Object.values(st.need).reduce((s, n) => s + n, 0), have = Object.values(st.atoms).reduce((s, n) => s + n, 0);
    // (session 13f: a crystal shows its formula, NaCl — not the 8 places of the cube — and says the cube is a small piece
    // of the crystal with its ions, 4 Na⁺ and 4 Cl⁻)
    if (m.crystal) {
      const need = formulaAtoms(m.formula), ions = Object.keys(need).map((a) => need[a] + ' ' + a + (ATOMS[a].ion > 0 ? '⁺' : '⁻')).join(' + ');
      const f = Object.keys(need).map((a) => '<span class="' + ((st.atoms[a] || 0) >= need[a] ? 'full' : 'part') + '">' + a + '</span>').join('');
      return '<span class="asmF">' + f + '</span><small class="asmCount">' + tr('a small piece of the crystal: {ions}', { ions }) + ' · ' + tr('{n} of {total}', { n: have, total }) + '</small>';
    }
    return '<span class="asmF">' + Txt.formulaFill(m.formula, st.atoms) + '</span><small class="asmCount">' +
      tr('{n} of {total} atoms', { n: have, total }) + '</small>';
  }

  function trayHtml() {
    const L = bpLayout(A.mol), md = mode(), st = asmState(A.mol, A.placed, md);
    let html = '<div class="tray">';
    const hint = fillHint(md, st);
    for (const p of L.pieces) {
      const left = st.left[p.piece] || 0, all = canFillAll(p, md, left);
      const label = p.kind === 'block'
        ? '<canvas class="mini" data-blk="' + esc(p.piece) + '" width="34" height="34"></canvas><span class="pn">' + esc(tr(p.name)) + '</span>'
        : Txt.atom(p.piece);
      // (session 13c: an ion shows its charge, not bonds)
      const sub = (md === 'advanced' && p.kind === 'ion' ? '<small>' + tr(ATOMS[p.piece].ion > 0 ? 'charge +' : 'charge −') + '</small>' : md === 'advanced' && p.kind !== 'block' ? '<small>' + tr('{n} bond|{n} bonds', { n: ATOMS[p.piece].valence }) + '</small>' : '') +
        (all ? '' : '<small class="' + (left ? '' : 'ok') + '">' + (left ? '×' + left : '✓') + '</small>');
      // a block, or a piece with both its bonds and "all", takes the whole row
      const wide = p.kind === 'block' || (all && md === 'advanced');
      html += '<div class="pcell' + (wide ? ' wide' : '') + '"><button class="piece ' + p.kind + '" data-piece="' + esc(p.piece) + '" aria-pressed="' + (A.sel === p.piece) + '">' + label + '<span class="pc">' + sub + '</span></button>' +
        (all ? '<button class="fillAll' + (hint === p.piece ? ' hint' : '') + '" data-act="fill" data-v="' + esc(p.piece) + '">' + tr('all {n}', { n: left }) + '</button>' : '') + '</div>';
    }
    html += '</div><div class="asmBtns"><button class="btn small" data-act="undo"' + (A.hist.length ? '' : ' disabled') + '>↶ ' + tr('Undo') + '</button>' +
      '<button class="btn small" data-act="clear"' + (st.filled > A.ready.size ? '' : ' disabled') + '>' + tr('Clear') + '</button></div>';
    const cost = MOLECULES[A.mol].cost;
    html += '<p class="asmCost">' + (Object.keys(cost).length ? tr('Costs {atoms}: paid when it is finished.', { atoms: Txt.atoms(cost) }) : tr('Free: its atoms come from the sea.')) + '</p>';
    return html;
  }

  // what the molecule opens or gives, and the button to it
  function wayOn(id, res) {
    const m = MOLECULES[id];
    if (m.kind === 'building') {
      const B = BUILDINGS[m.opens];
      if (B.onlySettlement) return '<p>' + tr('It opens the {b}.', { b: Txt.building(m.opens) }) + ' ' + tr('The {b} grows only in a settlement at the Black Smokers.', { b: Txt.building(m.opens) }) + '</p>';
      const built = capital().b[m.opens];
      return '<p>' + tr('It opens the {b}.', { b: Txt.building(m.opens) }) + '</p><div class="decide"><button class="btn primary" data-act="toBuilding">' +
        (built ? tr('Open the capital') : tr('To the building')) + '</button></div>';
    }
    const who = G.leaders.filter((l) => l.mol.includes(id));
    let html = '<p><b class="ok">' + Txt.bonus(id) + '</b></p>';
    if (res && res.to === 'leader') html += '<p>' + tr('{name} carries it now.', { name: esc(tr(res.leader.name)) }) + '</p>';
    else if (res && res.to === 'store') html += '<p class="warn">' + tr('It waits in the store: free a slot on the Leader card.') + '</p>';
    else if (who.length) html += '<p>' + tr('Carried by {list}.', { list: who.map((l) => esc(tr(l.name))).join(', ') }) + '</p>';
    else if (G.bp.store[id]) html += '<p class="warn">' + tr('It waits in the store: put it on a Leader.') + '</p>';
    html += '<div class="decide"><button class="btn" data-act="leader">' + tr('Leader card') + '</button>' +
      (A.done && canAssemble(id).ok ? '<button class="btn" data-act="again">' + tr('Assemble one more') + '</button>' : '') + '</div>';
    return html;
  }

  function sideHtml(state, can) {
    if (state === 'work') return trayHtml();
    if (state === 'complete') {
      const cost = A.done.cost;
      return '<p class="asmDone">' + tr('Assembled!') + '</p><p>' + (Object.keys(cost).length ? tr('Paid: {atoms}.', { atoms: Txt.atoms(cost) }) : tr('Free: its atoms came from the sea.')) + '</p>' + wayOn(A.mol, A.done);
    }
    if (state === 'have') {
      return '<p class="ok">' + tr('Assembled already.') + '</p>' + (MOLECULES[A.mol].kind === 'artifact' ? '<p class="grey">' + Txt.why(can) + '</p>' : '') + wayOn(A.mol, null);
    }
    // locked: not found, or the atoms are short — with the way out
    const go = can.go ? '<div class="decide"><button class="btn go" data-act="go" data-go="' + esc(JSON.stringify(can.go)) + '">' + ColonyUI.goLabel(can.go) + '</button></div>' : '';
    return '<p class="warn">' + Txt.why(can) + (can.way ? ' ' + Txt.why(can.way) : '') + '</p>' + go;
  }

  function msgHtml(state) {
    const m = MOLECULES[A.mol];
    if (state !== 'work') return '<span class="fact">' + esc(tr(m.does)) + '</span>';
    if (A.msg) return '<span class="warn">' + A.msg + '</span>';
    const L = bpLayout(A.mol), md = mode(), st = asmState(A.mol, A.placed, md);
    const blocksOnly = L.pieces.every((p) => p.kind === 'block');
    if (A.sel) {
      const p = A.sel, n = st.left[p] || 0;
      if (pieceKind(p) === 'block') return tr('{piece} picked: tap its place, or tap it again to fill all its places.', { piece: esc(pieceName(p)) });
      if (md === 'advanced' && pieceKind(p) === 'ion') return tr('{atom} picked: its charge is {sign}. Tap a corner with {sign}.', { atom: Txt.atom(p), sign: ATOMS[p].ion > 0 ? '+' : '−' });
      if (md === 'advanced') {
        return p === 'H' ? tr('H makes 1 bond: tap H again to put H on every free bond.') :
          tr('{atom} picked: it makes {v} bonds. Tap a place with {v} bonds.', { atom: Txt.atom(p), v: ATOMS[p].valence });
      }
      if (!n) return tr('Every place of {atom} is filled.', { atom: Txt.atom(p) });
      return tr('{atom} picked: tap a place of its colour, or tap {atom} again to fill all {n}.', { atom: Txt.atom(p), n });
    }
    if (blocksOnly) return tr('A big molecule is built from ready-made blocks: drag each block to the place of its shape.');
    // the ready part first: what is left to place
    const ready = A.level === 'most' ? tr('Most of the molecule is ready: add {left}.', { left: leftList(st) }) + ' ' :
      A.level === 'skeleton' ? tr('The carbon skeleton is ready: add {left}.', { left: leftList(st) }) + ' ' : '';
    // session 13c: the salt crystal — ions in the corners of a cube, no two of a kind side by side
    if (L.slots.every((sl) => sl.kind === 'ion')) return tr(md === 'advanced' ? 'A crystal, not a molecule: each corner shows its charge. Put Na⁺ on +, Cl⁻ on −: plus and minus side by side.' : 'A crystal, not a molecule: put Na and Cl in the corners of the cube, no two of a kind side by side.');
    if (md === 'advanced') {
      const list = L.pieces.filter((p) => p.kind !== 'block').map((p) => Txt.atom(p.piece) + '&nbsp;' + ATOMS[p.piece].valence).join(', ');
      return ready + tr('Each place shows its bonds: {list}. Find the atom that fits.', { list });
    }
    if (fillHint(md, st)) return ready + '<b>' + tr('Tap a ball twice, or its “all” button: it fills every place of its kind.') + '</b>';
    if (ready) return ready + tr('Drag each ball to a place of its colour.');
    return tr('Drag each ball to a place of its colour. Tap a ball twice: it fills all its places.');
  }

  // ── the view ──
  UI.views.blueprint = (data) => {
    const id = data.mol;
    if (!MOLECULES[id]) return null;
    if (!A || A.mol !== id || A.game !== G) reset(id);
    A.for = (data.for && G.leaders.find((l) => l.id === data.for)) || null;   // session 15a: the meeting's copy for that Leader
    const { state, can } = stateOf(), md = mode();
    let html = '<div class="asm ' + md + '" data-state="' + state + '">';
    html += '<div class="asmHead"><h2>' + Txt.mol(id) + '</h2><span id="asmInfo" class="asmInfo">' + headInfo(state) + '</span>' +
      '<div class="diffPick sci mini" role="group"><button data-act="sci" data-v="basic" aria-pressed="' + (md === 'basic') + '">' + tr('Basic') + '</button>' +
      '<button data-act="sci" data-v="advanced" aria-pressed="' + (md === 'advanced') + '">' + tr('Advanced') + '</button></div></div>';
    html += '<div class="asmMain"><div class="asmStage"><canvas id="asmCv"></canvas></div><div class="asmSide" id="asmSide">' + sideHtml(state, can) + '</div></div>';
    html += '<p class="asmMsg" id="asmMsg">' + msgHtml(state) + '</p></div>';
    const actions = {
      undo: () => { if (A.hist.length) { A.placed = A.hist.pop(); A.bad = null; A.msg = null; update(); } },
      clear: () => { A.hist.push(A.placed.slice()); A.placed = startPlacement(); A.bad = null; A.msg = null; A.sel = null; update(); },
      fill: (b) => fillAll(b.dataset.v),
      // a mode switch before the first piece: the ready part of the new mode
      sci: (b) => { Settings.set('science', b.dataset.v); if (!A.hist.length && !A.done) reset(id); A.msg = null; A.bad = null; UI.refresh(); },
      toBuilding: () => ColonyUI.go({ kind: 'build', key: MOLECULES[id].opens }),
      leader: () => UI.open('leader', { l: A.for || selLeader() }),
      again: () => { reset(id); UI.refresh(); },
      go: (b) => ColonyUI.go(JSON.parse(b.dataset.go), { name: 'blueprint', data })
    };
    return { html, cls: 'asmWin', actions, onOpen: (win) => attach(win, state) };
  };
  UI.views.assemble = UI.views.blueprint;

  // a redraw of the parts that change as pieces are placed (the canvas, the tray, the formula, the line)
  function update() {
    const side = document.getElementById('asmSide');
    if (!side || !A) return;
    const { state } = stateOf();
    side.innerHTML = sideHtml(state, null);
    document.getElementById('asmInfo').innerHTML = headInfo(state);
    document.getElementById('asmMsg').innerHTML = msgHtml(state);
    paintMinis(side);
    draw();
  }

  function attach(win, state) {
    cv = win.querySelector('#asmCv');
    paintMinis(win);
    draw();
    if (state !== 'work') return;
    cv.addEventListener('pointerdown', (e) => down(e, 'canvas'));
    win.querySelector('#asmSide').addEventListener('pointerdown', (e) => { if (e.target.closest('.piece')) down(e, 'tray'); });
  }

  // the small pictures of the blocks in the tray
  function paintMinis(root) {
    const L = bpLayout(A.mol);
    root.querySelectorAll('canvas[data-blk]').forEach((c) => {
      const p = L.pieces.find((x) => x.piece === c.dataset.blk), css = 34, d = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      c.style.width = css + 'px'; c.style.height = css + 'px'; c.width = css * d; c.height = css * d;
      const ctx = c.getContext('2d'); ctx.setTransform(d, 0, 0, d, 0, 0);
      if (p) Art.ballModel(p.model, ctx, css / 2, css / 2, css);
    });
  }

  // ── drawing the molecule's outline and its places ──
  function draw(over) {
    if (!cv || !cv.isConnected || !A) return;
    const box = cv.parentElement, w = box.clientWidth, h = box.clientHeight, d = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    if (!w || !h) return;
    cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    const c = cv.getContext('2d');
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
    const L = bpLayout(A.mol), bw = L.box.x1 - L.box.x0, bh = L.box.y1 - L.box.y0;
    const s = Math.min(SCALE_MAX, (w - 16) / bw, (h - 16) / bh);
    geo = { s, ox: w / 2 - (L.box.x0 + bw / 2) * s, oy: h / 2 - (L.box.y0 + bh / 2) * s };
    const X = (x) => geo.ox + x * s, Y = (y) => geo.oy + y * s;
    const { state } = stateOf(), md = mode(), placed = shown(state);
    const lifted = drag && drag.moving && drag.from !== null ? drag.from : -1;
    const has = (i) => i !== lifted && placed[i] !== null && placed[i] !== undefined;
    // the bonds between places: bright once both ends are filled
    for (const ln of L.lines) {
      const on = has(ln.a) && has(ln.b);
      Art.bond(c, X(ln.x1), Y(ln.y1), X(ln.x2), Y(ln.y2), ln.order, Math.max(1.5, s * 0.06), on ? 'rgba(232,242,250,0.9)' : 'rgba(150,178,200,0.5)', Math.max(4, s * 0.13));
    }
    // the free bonds of a chain link: a dashed stub and three dots
    for (const e of L.ext) {
      c.setLineDash([4, 4]); c.strokeStyle = 'rgba(180,200,215,0.7)'; c.lineWidth = Math.max(1.5, s * 0.05);
      c.beginPath(); c.moveTo(X(e.x), Y(e.y)); c.lineTo(X(e.x + e.dx * 0.7), Y(e.y + e.dy * 0.7)); c.stroke(); c.setLineDash([]);
      c.fillStyle = 'rgba(180,200,215,0.8)';
      for (let k = 1; k <= 3; k++) { c.beginPath(); c.arc(X(e.x + e.dx * (0.7 + k * 0.14)), Y(e.y + e.dy * (0.7 + k * 0.14)), Math.max(1.5, s * 0.03), 0, Math.PI * 2); c.fill(); }
    }
    const picked = A.sel && md === 'basic' ? A.sel : A.sel && (A.sel === 'H' || pieceKind(A.sel) === 'block') ? A.sel : null;
    const order = [];
    L.slots.forEach((sl, i) => order.push(i));
    order.sort((a, b) => rank(L.slots[a]) - rank(L.slots[b]));
    for (const i of order) {
      const sl = L.slots[i], x = X(sl.x), y = Y(sl.y), p = has(i) ? placed[i] : null;
      const ok = p && placeCheck(A.mol, i, p, md).ok;
      if (sl.kind === 'block') drawBlock(c, sl, p, ok, X, Y, s, md);
      else {
        const r = sl.r * s;
        if (p) Art.atomBall(p, c, x, y, r);
        else emptyPlace(c, sl, x, y, r, md);
        if (p && !ok) ring(c, x, y, r + 3, '#ff5252', i === A.bad ? 4 : 2.5);
      }
      // a block is marked along its own outline: circles of blocks side by side (ATP's three phosphates) would overlap
      if (state === 'work' && picked === sl.piece && !ok) {
        if (sl.kind === 'block') outline(c, sl, X, Y, 'rgba(255,213,74,0.9)', 2.5); else ring(c, x, y, sl.r * s + 4, 'rgba(255,213,74,0.9)', 2);
      }
      if (over === i) { if (sl.kind === 'block') outline(c, sl, X, Y, '#ffd54a', 4); else ring(c, x, y, sl.r * s + 6, '#ffd54a', 3); }
    }
  }
  const rank = (sl) => (sl.kind === 'block' ? 0 : sl.kind === 'h' ? 1 : 2);

  function ring(c, x, y, r, color, lw) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.strokeStyle = color; c.lineWidth = lw; c.stroke(); }
  function outline(c, sl, X, Y, color, lw) {
    c.beginPath();
    sl.hull.forEach(([hx, hy], k) => (k ? c.lineTo(X(hx), Y(hy)) : c.moveTo(X(hx), Y(hy))));
    c.closePath(); c.strokeStyle = color; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke();
  }

  // an empty place: Basic — the colour of its atom; Advanced — grey with its number of bonds
  function emptyPlace(c, sl, x, y, r, md) {
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
    // the stage's colour first: the bond lines end at the place and never cross its number
    c.fillStyle = '#172636'; c.fill();
    if (md === 'basic') {
      const A0 = ATOMS[sl.piece];
      c.globalAlpha = 0.6; c.fillStyle = A0.color; c.fill(); c.globalAlpha = 1;
    } else { c.fillStyle = 'rgba(255,255,255,0.07)'; c.fill(); }
    c.setLineDash([3, 3]); c.strokeStyle = md === 'basic' ? 'rgba(255,255,255,0.75)' : 'rgba(190,205,218,0.8)'; c.lineWidth = 1.5; c.stroke(); c.setLineDash([]);
    // (session 13c: an ion's corner shows its charge, + or −, drawn with lines — no font glyph)
    if (md === 'advanced' && sl.kind === 'ion') {
      const a = Math.max(4, r * 0.45);
      c.strokeStyle = '#dfe8f0'; c.lineWidth = Math.max(2, r * 0.16); c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - a, y); c.lineTo(x + a, y);
      if (ATOMS[sl.piece].ion > 0) { c.moveTo(x, y - a); c.lineTo(x, y + a); }
      c.stroke();
    }
    if (md === 'advanced' && sl.kind === 'atom') {
      c.fillStyle = '#dfe8f0'; c.font = '700 ' + Math.round(Math.max(12, r * 0.95)) + 'px "Segoe UI", Arial, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(sl.bonds), x, y + 1);
    }
  }

  // a whole block: its outline (Basic in its colour) with its name, or its ball model once placed
  function drawBlock(c, sl, p, ok, X, Y, s, md) {
    c.beginPath();
    sl.hull.forEach(([hx, hy], k) => (k ? c.lineTo(X(hx), Y(hy)) : c.moveTo(X(hx), Y(hy))));
    c.closePath();
    if (p && ok) {
      c.fillStyle = 'rgba(255,255,255,0.05)'; c.fill();
      const m = sl.model;
      for (const [i, j, o] of m.bonds) Art.bond(c, X(m.atoms[i][1] + sl.at[0]), Y(m.atoms[i][2] + sl.at[1]), X(m.atoms[j][1] + sl.at[0]), Y(m.atoms[j][2] + sl.at[1]), o, Math.max(1, s * 0.05), null, Math.max(3, s * 0.1));
      for (const pass of [1, 0]) for (const [el, ax, ay] of m.atoms) {
        if ((el === 'H') !== (pass === 1)) continue;
        Art.atomBall(el, c, X(ax + sl.at[0]), Y(ay + sl.at[1]), s * (el === 'H' ? 0.2 : 0.28));
      }
      return;
    }
    c.globalAlpha = md === 'basic' ? 0.3 : 0.1; c.fillStyle = md === 'basic' ? sl.color : '#ffffff'; c.fill(); c.globalAlpha = 1;
    c.setLineDash([5, 4]); c.strokeStyle = p ? '#ff5252' : md === 'basic' ? sl.color : 'rgba(190,205,218,0.8)'; c.lineWidth = p ? 3 : 2; c.stroke(); c.setLineDash([]);
    // its name, as large as fits the outline's width
    const text = tr(p ? bpLayout(A.mol).pieces.find((x) => x.piece === p).name : sl.name);
    const xs = sl.hull.map(([hx]) => X(hx)), room = Math.max(...xs) - Math.min(...xs) - 6;
    let size = Math.round(Math.max(12, Math.min(16, s * 0.4)));
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (; size > 10; size--) { c.font = '600 ' + size + 'px "Segoe UI", Arial, sans-serif'; if (c.measureText(text).width <= room) break; }
    c.fillStyle = '#eef4fa';
    c.fillText(text, X(sl.x), Y(sl.y));
  }

  // ── pointer: drag and tap ──
  // the place at a point of the page (client px) → its index or null; `kind` limits it to places a piece can go (not ready)
  function hit(cx, cy, kind, wide) {
    if (!cv || !geo) return null;
    const rc = cv.getBoundingClientRect(), x = cx - rc.left, y = cy - rc.top, L = bpLayout(A.mol);
    let best = null, bd = Infinity;
    L.slots.forEach((sl, i) => {
      if (kind && (sl.kind !== kind || A.ready.has(i))) return;   // a drop never lands on the ready part
      const R = sl.kind === 'block' ? sl.r * geo.s : Math.max(sl.r * geo.s + 8, sl.kind === 'h' ? 16 : 22);
      const d = Math.hypot(x - (geo.ox + sl.x * geo.s), y - (geo.oy + sl.y * geo.s)) / (R * (wide ? 1.3 : 1));
      if (d < 1 && d < bd) { bd = d; best = i; }
    });
    return best;
  }

  function down(e, where) {
    if (drag || !A || A.done) return;
    let piece = null, from = null;
    if (where === 'tray') piece = e.target.closest('.piece').dataset.piece;
    else {
      from = hit(e.clientX, e.clientY, null, false);
      if (from === null) return;
      // the ready part stays: a tap on it only says so
      if (A.ready.has(from)) { e.preventDefault(); A.msg = tr('This part comes ready: add the empty places.'); update(); return; }
      piece = A.placed[from];
    }
    e.preventDefault();
    drag = { id: e.pointerId, where, piece, from, x0: e.clientX, y0: e.clientY, moving: false };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
  }
  function move(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moving) {
      if (!drag.piece || Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < TAP_SLOP) return;
      drag.moving = true;
      ghost = document.createElement('div');
      ghost.className = 'asmGhost' + (pieceKind(drag.piece) === 'block' ? ' block' : '');
      ghost.innerHTML = ATOMS[drag.piece] ? Txt.atom(drag.piece) : esc(pieceName(drag.piece));
      document.body.appendChild(ghost);
    }
    ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px';
    draw(hit(e.clientX, e.clientY, pieceKind(drag.piece), true));
  }
  function end() {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
    if (ghost) { ghost.remove(); ghost = null; }
    drag = null;
  }
  function cancel() { end(); draw(); }
  function up(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    end();
    if (!d.moving) { if (d.where === 'tray') tapPiece(d.piece); else tapPlace(d.from); return; }
    const to = hit(e.clientX, e.clientY, pieceKind(d.piece), true);
    if (to === d.from) { draw(); return; }
    A.hist.push(A.placed.slice());
    if (d.from !== null) A.placed[d.from] = null;
    if (to === null) { A.bad = null; A.msg = null; update(); return; }   // dragged off the molecule: taken away
    put(to, d.piece);
  }

  // puts a piece into a place (the history is already saved) and checks it
  function put(i, piece) {
    A.placed[i] = piece;
    const r = placeCheck(A.mol, i, piece, mode());
    if (r.ok) { A.bad = null; A.msg = null; } else { A.bad = i; A.msg = Txt.why(r); }
    GameEvents.emit('piecePlaced', { mol: A.mol, ok: r.ok, n: 1 });
    changed();
  }
  function changed() {
    if (asmState(A.mol, A.placed, mode()).done) { finish(); return; }
    update();
  }
  function finish() {
    const r = assemble(A.mol, A.placed, A.for || selLeader());
    if (!r.ok) { A.msg = Txt.why(r); update(); return; }
    A.done = r; A.sel = null; A.msg = null; A.bad = null;
    Save.save(); HUD.update(); Render.dirty();
    UI.refresh();
  }

  function tapPiece(piece) {
    if (A.sel !== piece) { A.sel = piece; A.msg = null; update(); return; }
    fillAll(piece);
  }
  // fills every free place of a piece (a second tap on it, or its "all" button)
  function fillAll(piece) {
    if (!A || A.done) return;
    const r = asmFill(A.mol, A.placed, piece, mode());
    if (!r.ok) { A.msg = Txt.why(r); GameEvents.emit('piecePlaced', { mol: A.mol, ok: false, n: 0 }); update(); return; }
    if (r.slots.length) {
      GameEvents.emit('piecePlaced', { mol: A.mol, ok: true, n: r.slots.length });
      A.hist.push(A.placed.slice());
      for (const i of r.slots) A.placed[i] = piece;
      A.bad = null; A.msg = null;
      if (!Settings.get('fillKnown')) Settings.set('fillKnown', true);
    }
    A.sel = null;
    changed();
  }
  function tapPlace(i) {
    const sl = bpLayout(A.mol).slots[i];
    if (A.ready.has(i)) { A.msg = tr('This part comes ready: add the empty places.'); update(); return; }
    A.hist.push(A.placed.slice());
    if (A.sel && pieceKind(A.sel) === sl.kind) {
      if (A.placed[i] !== A.sel) { put(i, A.sel); return; }
      A.placed[i] = null; A.bad = null; A.msg = null; update(); return;   // the same piece again: taken away
    }
    const next = asmCycle(A.mol, i, A.placed[i]);
    if (next === null) { A.placed[i] = null; A.bad = null; A.msg = null; update(); return; }
    put(i, next);
  }

  window.addEventListener('resize', () => { if (UI.name === 'blueprint' || UI.name === 'assemble') draw(); });

  // the tools and shots: the placement as it is, and a way to set it
  return {
    get state() { return A; },
    // (a ready place given another piece or emptied is no longer fixed)
    set(id, placed) {
      if (!A || A.mol !== id || A.game !== G) reset(id);
      A.placed = placed.slice(); A.msg = null; A.bad = null;
      const L = bpLayout(id);
      A.ready = new Set([...A.ready].filter((i) => placed[i] === L.slots[i].piece));
      if (!A.ready.size) A.level = 'none';
    },
    put(i, piece) { A.hist.push(A.placed.slice()); put(i, piece); },
    // the centre of place i on the page (client px) — a real touch drag in tools/shots.js
    at(i) {
      const sl = bpLayout(A.mol).slots[i];
      if (!cv || !geo || !sl) return null;
      const rc = cv.getBoundingClientRect();
      return { x: Math.round(rc.left + geo.ox + sl.x * geo.s), y: Math.round(rc.top + geo.oy + sl.y * geo.s) };
    },
    tapPiece, tapPlace, fillAll, reset
  };
})();
