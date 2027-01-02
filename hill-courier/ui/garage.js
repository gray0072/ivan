'use strict';

// Hill Courier — the garage, the heart of the game: the machine stands big in the middle and is shaped by pulling its handles
// (length, height, each wheel, the bed, the engine and the energy to another place), with the − / + buttons or the keyboard; the
// parts are changed in a drawer; honest gauges move with every step; the road of the delivery lies below with the place of the
// last failure. Undo, saved machines, the workshop and the test hill are one press away. The rules of what fits are Build's.

const Garage = (() => {
  // ---------- the settings that can be shaped ----------
  const PLACES = [['rear', false], ['mid', false], ['front', false], ['front', true], ['mid', true], ['rear', true]];
  const ITEMS = {
    wheelR: { name: () => tr('Rear wheels'), n: 5, glyph: 'hWheel', step: 20, dir: (dx, dy) => (dy - dx) * 0.7 },
    clearance: { name: () => tr('Height'), n: 5, glyph: 'hHeight', step: 24, dir: (dx, dy) => -dy },
    wheelF: { name: () => tr('Front wheels'), n: 5, glyph: 'hWheel', step: 20, dir: (dx, dy) => (dx + dy) * 0.7 },
    length: { name: () => tr('Length'), n: 5, glyph: 'hLength', step: 30, dir: (dx) => dx },
    bed: { name: () => tr('Bed'), n: 3, glyph: 'hHeight', step: 26, dir: (dx, dy) => -dy },
    engine: { name: () => tr('Engine'), place: true },
    energy: { name: () => tr('Energy'), place: true }
  };
  const ORDER = ['length', 'clearance', 'wheelF', 'wheelR', 'bed', 'engine', 'energy'];
  const PLACE_TEXT = (at, high) => (high
    ? { front: tr('on the hood'), mid: tr('high in the middle'), rear: tr('high at the back') }
    : { front: tr('low in front'), mid: tr('low in the middle'), rear: tr('low at the back') })[at];

  let G = null;             // { id, build, sel, undo:[], open: slot | null, drag, pulse }
  let geo = null;           // the last drawing's scale: { S, cx, roadY, pos: { item: [x, y] }, tilt }

  const parts = () => Save.data.parts;
  const legal = (b) => Build.fix(b, parts());
  const load = () => { const d = Progress.get(G.id); return d ? d.cargo : []; };
  const settings = () => ({ id: G.id, upgrades: Save.data.upgrades, difficulty: Save.data.difficulty, track: Flow.track(G.id) });
  // the estimate at once; the climb and the range measured in the sim as soon as they are known (measure() below)
  function figures() {
    const f = Gauges.of(G.build, load(), settings()), j = G.job;
    f.sureClimb = !!j && j.climb !== null; f.sureRange = !!j && j.range !== null;
    if (f.sureClimb) { f.climb = j.climb; f.why = j.why; }
    if (f.sureRange) f.range = j.range;
    return f;
  }
  // a few milliseconds of every frame while the player looks at the machine; a pulled handle and a new change come first
  function measure(dt) {
    const j = G.job;
    if (!j || j.done || G.drag) return;
    if ((G.wait -= dt) > 0) return;
    const had = [j.climb, j.range];
    j.run(5);
    if (had[0] !== j.climb || had[1] !== j.range) document.querySelector('.gauges').innerHTML = gauges();
  }
  // no air where this road lies (the Moon): the machine is shown with what it carries there, and the range says why it is short
  const airless = () => !!(Progress.get(G.id) || TRACKS[(G.id || '').replace('endless:', '')] || {}).airless;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const placeIndex = (b, what) => PLACES.findIndex(([at, high]) => b[what + 'At'] === at && b[what + 'High'] === high);
  const value = (item) => (ITEMS[item].place ? placeIndex(G.build, item) : G.build[item]);

  // the machine for a delivery: what is in work, else the last one
  function start(id) {
    const build = legal(Save.data.build || Build.default());
    G = { id, build, sel: 'length', undo: [], open: null, drag: null, pulse: 0, fresh: true };
    keep();
  }
  function keep() { Save.data.build = Object.assign({}, G.build); Save.write(); }

  function withValue(item, v) {
    const b = Object.assign({}, G.build);
    if (ITEMS[item].place) { b[item + 'At'] = PLACES[v][0]; b[item + 'High'] = PLACES[v][1]; } else b[item] = v;
    return b;
  }
  const WHY = {
    wheels: () => tr('The wheels would touch. Make them smaller first, or the machine longer.'),
    bed: () => tr('No room for the cargo would be left. Make the machine longer first.'),
    fuel: () => tr('This engine needs another kind of energy.'),
    locked: () => tr('This part is not open yet.'),
    range: () => tr('That is as far as it goes.')
  };
  // the build after setting an item, with what had to follow; or { why } when it cannot be
  function plan(item, v) {
    const b = withValue(item, v), bad = Build.check(b, parts());
    if (!bad.length) return { build: b };
    const f = legal(b), kept = ITEMS[item].place ? f[item + 'At'] === b[item + 'At'] && f[item + 'High'] === b[item + 'High'] : f[item] === b[item];
    if (!kept) return { why: bad[0].reason };
    return { build: f, note: f.length > G.build.length ? tr('Longer now, so that everything fits.') : null };
  }

  // ---------- changes ----------
  function change(build, opts = {}) {
    if (same(build, G.build)) return;
    if (!opts.noUndo) { G.undo.push(G.build); if (G.undo.length > 60) G.undo.shift(); }
    G.build = build;
    G.pulse = 1;
    keep();
    update();
  }
  // a shape that is still a riddle in the album says so once: found by trying shapes, not by luck
  const told = new Set();
  function resembles() {
    const id = Build.shapeName(G.build);
    if (!id || told.has(id) || Save.data.album.includes(id)) return;
    told.add(id); Sound.play('star', 1);
    UI.toast(tr('Somebody from the album looks like that … Deliver with it!'), 'album');
  }
  // the tip about the handles is gone after the first change
  function shaped() {
    Save.data.seen.pull = true;
    const t = document.querySelector('.tip');
    if (t && t.dataset.tip === 'shape') t.remove();
  }
  function step(item, d) {
    G.sel = item;
    const n = ITEMS[item].place ? PLACES.length : ITEMS[item].n;
    let v = value(item);
    if (ITEMS[item].place) {                                       // places go round; one that does not fit is passed over
      for (let i = 1; i < n; i++) {
        const p = plan(item, (v + d * i + n * 6) % n);
        if (p.build) { Sound.play('notch'); change(p.build); if (p.note) UI.toast(p.note); return; }
      }
    } else {
      v += d;
      if (v < 0 || v >= n) { Sound.play('refuse'); return; }
      const p = plan(item, v);
      if (p.build) { Sound.play('tick'); shaped(); change(p.build); if (p.note) UI.toast(p.note); resembles(); return; }
      UI.toast(WHY[p.why]());
    }
    Sound.play('refuse');
    update();
  }
  function setPart(slot, id) {
    let b = Object.assign({}, G.build, { [slot]: id });
    if (slot === 'engine' && PARTS.engine[id].fuel !== PARTS.energy[b.energy].fuel) {
      // the energy the player last used with such an engine, else the first that is open
      const fits = Object.keys(PARTS.energy).filter((e) => PARTS.energy[e].fuel === PARTS.engine[id].fuel && Progress.has(e));
      if (!fits.length) { UI.toast(WHY.fuel()); Sound.play('refuse'); return; }
      b.energy = fits.includes(G.lastEnergy) ? G.lastEnergy : fits[0];
    }
    if (slot === 'energy') G.lastEnergy = id;
    b = legal(b);
    Sound.play('notch');
    change(b);
    resembles();
  }

  // ---------- the drawing ----------
  // the size of the biggest machine decides the scale, so that a long one looks long
  let extreme = null;
  function biggest() {
    if (!extreme) {
      const g = Build.geometry(Object.assign(Build.default(), { length: 4, clearance: 4, wheelF: 4, wheelR: 4 }));
      extreme = { w: g.x1 - g.x0 + 0.75, h: g.height + 0.12 };
    }
    return { w: extreme.w, h: extreme.h + (G.build.gadget === 'wing' ? 0.42 : 0) };        // the wing stands above the bed
  }
  function layout(w, h) {
    const floor = 56, big = biggest(), g = Build.geometry(shown()), note = document.querySelector('.tip'), top = note ? note.offsetHeight + 10 : 0;
    let S = Math.min((w - 20) / big.w, (h - floor - 8) / big.h, 190);
    if (top && g.height * S > h - floor - top - 26) S = Math.min(S, (h - floor - top - 8) / big.h);      // the tip lies over the machine: smaller
    const cx = w / 2 - 0.05 * S, roadY = h - floor;
    const X = (x) => cx + x * S, Y = (y) => roadY - (y - g.road) * S;
    // what each handle holds on to
    const eb = g.engineBox, nb = g.energyBox;
    const hold = {
      wheelR: [X(g.axleR.x), Y(g.axleR.y)], wheelF: [X(g.axleF.x), Y(g.axleF.y)],
      clearance: [X(0), Y(g.belly)], length: [X(g.x1), Y(g.belly + 0.16)], bed: [X(g.bed.x0), Y(g.bed.y + g.bed.wall)],
      engine: [X(eb.x), Y(eb.y)], energy: [X(nb.x), Y(nb.y)]
    };
    const want = {
      wheelR: hold.wheelR.slice(), wheelF: hold.wheelF.slice(),
      clearance: [X(0), Math.max(hold.clearance[1] + 15, roadY - 13)], length: [hold.length[0] + 27, hold.length[1]],
      bed: [hold.bed[0] - 14, hold.bed[1] - 16],
      engine: eb.high ? hold.engine.slice() : [hold.engine[0], Math.min(hold.engine[1], Y(eb.at === 'front' ? g.top + 0.3 : g.top)) - 16],
      energy: nb.high ? hold.energy.slice() : [hold.energy[0], Math.min(hold.energy[1], Y(nb.at === 'front' ? g.top + 0.3 : g.top)) - 16]
    };
    const pos = {}, ids = Object.keys(want), MIN = 46;
    for (const k of ids) pos[k] = want[k].slice();
    // push the handles apart; the wheels move less than the others
    for (let it = 0; it < 60; it++) {
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
        const a = pos[ids[i]], b = pos[ids[j]];
        let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
        if (d >= MIN) continue;
        if (d < 0.5) { dx = 1; dy = -1; d = 1.4; }
        const wi = ids[i].startsWith('wheel') ? 0.15 : 1, wj = ids[j].startsWith('wheel') ? 0.15 : 1, push = (MIN - d) / d / (wi + wj);
        a[0] -= dx * push * wi; a[1] -= dy * push * wi; b[0] += dx * push * wj; b[1] += dy * push * wj;
      }
      for (const k of ids) { pos[k][0] = Math.min(w - 23, Math.max(23, pos[k][0])); pos[k][1] = Math.min(roadY - 9, Math.max(top + 23, pos[k][1])); }
    }
    return { S, cx, roadY, X, Y, g, pos, hold, w, h };
  }

  function wall(ctx, L) {
    const { w, h, S, cx, roadY } = L;
    ctx.fillStyle = '#2f628f'; ctx.fillRect(0, 0, w, roadY);
    // the blueprint on the wall: half a metre a square
    ctx.lineWidth = 1;
    for (let i = -20; i <= 20; i++) { const x = Math.round(cx + i * S / 2) + 0.5; if (x < 0 || x > w) continue; ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, roadY); ctx.stroke(); }
    for (let i = 1; i <= 16; i++) { const y = Math.round(roadY - i * S / 2) + 0.5; if (y < 0) break; ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.fillStyle = '#c98f56'; ctx.fillRect(0, roadY, w, h - roadY);
    ctx.fillStyle = '#e0a96c'; ctx.fillRect(0, roadY, w, 6);
    ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, roadY + 1); ctx.lineTo(w, roadY + 1); ctx.stroke();
    ctx.strokeStyle = 'rgba(43,39,64,.28)'; ctx.lineWidth = 2;
    for (let i = -8; i <= 8; i++) { const x = w / 2 + i * 92; ctx.beginPath(); ctx.moveTo(x, roadY + 6); ctx.lineTo(x + i * 14, h); ctx.stroke(); }
  }
  // the measures on the blueprint: the length between the axles and the free height
  function measures(ctx, L) {
    const { X, Y, g, roadY } = L;
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.fillStyle = '#fff'; ctx.lineWidth = 1.6; ctx.font = '800 12px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    if (G.sel === 'clearance') {
      const x = X(0) + 30;
      ctx.beginPath(); ctx.moveTo(x - 8, Y(g.belly)); ctx.lineTo(x + 8, Y(g.belly)); ctx.moveTo(x, Y(g.belly)); ctx.lineTo(x, roadY); ctx.stroke();
      ctx.textAlign = 'left'; ctx.fillText(tr('{n} cm', { n: Math.round(g.clearance * 100) }), x + 6, (Y(g.belly) + roadY) / 2 + 4);
    }
  }
  function balance(ctx, L) {                                  // the centre of the whole weight with the cargo, and where it presses on the road
    const { X, Y, roadY } = L, c = Gauges.loaded(shown(), load()), x = X(c.x), y = Y(c.y), r = 8;
    ctx.setLineDash([4, 4]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y + r); ctx.lineTo(x, roadY); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(x, y, r + 1.5, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#2b2740';
    for (const a of [0, Math.PI]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r - 0.5, a, a + Math.PI / 2); ctx.closePath(); ctx.fill(); }
  }
  function slotsPicture(ctx, L, item) {                       // while the engine or the energy is carried: where it can go
    const now = value(item);
    PLACES.forEach((p, i) => {
      const s = slotAt(L, item, i);
      if (!s) return;
      ctx.setLineDash([6, 4]); ctx.lineWidth = i === now ? 3.500 : 2; ctx.strokeStyle = i === now ? '#ffcf3d' : '#fff'; ctx.fillStyle = i === now ? 'rgba(255,207,61,.35)' : 'rgba(255,255,255,.16)';
      ctx.beginPath(); ctx.rect(s.x - s.w / 2, s.y - s.h / 2, s.w, s.h); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
    });
  }
  // the box a part would take at a place, drawn on the machine as it stands now; null when it cannot go there
  function slotAt(L, item, i) {
    const p = plan(item, i);
    if (!p.build) return null;
    const g = Build.geometry(p.build), b = g[item + 'Box'];
    return { x: L.X(b.x), y: L.roadY - (b.y - g.road) * L.S, w: b.w * L.S, h: b.h * L.S };
  }

  // ---------- the hand that shows how: until the player has shaped something, it pulls the length and then the height, the
  // machine follows, and everything goes back. Only the picture changes (G.show), never the build.
  const SHOW = [['length', 1], ['clearance', 1]], LAP = 2.7, REST = 1.1;
  function teach(dt) {
    if (Save.data.seen.pull || G.drag || G.open || UI.hasDialog || G.touched) { if (G.show || G.lap) { G.show = null; G.lap = 0; hand(null); draw(); } return; }
    G.lap = (G.lap || 0) + dt;
    const all = SHOW.length * LAP + REST, t = (G.lap % all) - REST, i = Math.floor(t / LAP), q = t - i * LAP;
    let show = null;
    if (t < 0) { hand(null); G.handAt = null; }
    else {
      const [item, d] = SHOW[i], p = plan(item, value(item) + d), way = q < 0.5 ? 0 : q < 1 ? (q - 0.5) * 2 : q < 1.7 ? 1 : q < 2.2 ? 1 - (q - 1.7) * 2 : 0;
      if (p.build && way > 0.5) show = p.build;
      if (p.build && geo) hand(item, way, q < 2.4);
    }
    if (show !== (G.show || null)) { if (!show || !G.show || !same(show, G.show)) { G.show = show; G.pulse = 1; draw(); } }
  }
  function hand(item, way, seen) {
    const el = document.getElementById('hand');
    if (!el) return;
    el.style.opacity = item && seen ? 1 : 0;
    if (!item) return;
    const [x, y] = G.handAt && G.handAt.item === item ? G.handAt.p : (G.handAt = { item, p: geo.pos[item].slice() }).p, k = way * ITEMS[item].step * 0.8;
    el.style.transform = 'translate(' + (x - 20 + (item === 'length' ? k : 0)).toFixed(1) + 'px,' + (y - 4 - (item === 'clearance' ? k : 0)).toFixed(1) + 'px)';
  }
  const shown = () => G.show || G.build;

  function draw() {
    const cv = document.getElementById('gCanvas');
    if (!cv) return;
    const { ctx, w, h } = fitCanvas(cv), L = geo = layout(w, h);
    wall(ctx, L);
    ctx.fillStyle = 'rgba(43,39,64,.25)'; ctx.beginPath(); ctx.ellipse(L.cx, L.roadY + 5, (L.g.x1 - L.g.x0) * L.S * 0.52, 7, 0, 0, 7); ctx.fill();
    // a short squash after each change: the machine feels it
    const k = G.pulse * G.pulse * 0.035;
    ctx.save();
    ctx.translate(L.cx, L.roadY); ctx.scale(1 + k, 1 - k); ctx.translate(-L.cx, -L.roadY);
    Machine.draw(ctx, shown(), L.cx, L.roadY, L.S, { t: 1, cargo: (Progress.get(G.id) || {}).cargo || [], shadow: false, bowl: airless() });
    ctx.restore();
    measures(ctx, L);
    if (G.drag && ITEMS[G.drag.item].place) slotsPicture(ctx, L, G.drag.item);
    balance(ctx, L);
    // the threads from the handles to what they hold
    for (const k2 of ORDER) {
      const a = L.pos[k2], b = L.hold[k2];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 15) continue;
      ctx.strokeStyle = '#2b2740'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b[0], b[1], 3, 0, 7); ctx.fill();
    }
    const box = document.getElementById('handles');
    for (const k2 of ORDER) {
      const el = box.querySelector('[data-item="' + k2 + '"]');
      let [x, y] = L.pos[k2];
      if (G.drag && G.drag.item === k2 && ITEMS[k2].place) { x = G.drag.x; y = G.drag.y; }
      el.style.transform = 'translate(' + (x - 22).toFixed(1) + 'px,' + (y - 22).toFixed(1) + 'px)';
      el.classList.toggle('sel', G.sel === k2);
      const gl = ITEMS[k2].glyph || G.build[k2];
      if (el.dataset.glyph !== gl) { el.dataset.glyph = gl; el.firstChild.innerHTML = ITEMS[k2].place ? Pic.part(gl, 27) : Glyph.svg(gl, 20); }
    }
  }

  // ---------- the panel on the right ----------
  function slots() {
    const list = [['engine', tr('Engine')], ['energy', tr('Energy')], ['gear', tr('Wheels')]];
    if (Object.keys(PARTS.gadget).some(Progress.has)) list.push(['gadget', tr('Gadget')]);
    if (Object.keys(PARTS.gear).filter(Progress.has).length > 2) list.push(['spare', tr('Spare')]);
    return list.map(([slot, name]) => {
      const id = G.build[slot], news = options(slot).some((p) => Save.data.seen['new.' + p]);
      return '<button type="button" class="slot' + (G.open === slot ? ' on' : '') + '" data-act="slot" data-arg="' + slot + '">' + (news ? '<i class="dot"></i>' : '') +
        Pic.part(id, 34) + '<small>' + esc(name) + '</small><b>' + esc(id ? tr(PART_TEXT[id].name) : tr('nothing')) + '</b></button>';
    }).join('');
  }
  const TABLE = { engine: 'engine', energy: 'energy', gear: 'gear', gadget: 'gadget', spare: 'gear' };
  const options = (slot) => Object.keys(PARTS[TABLE[slot]]).filter(Progress.has);
  function drawer() {
    const slot = G.open, now = G.build[slot], fuel = PARTS.engine[G.build.engine].fuel;
    let open = options(slot), other = 0;
    if (slot === 'energy') { other = open.filter((e) => PARTS.energy[e].fuel !== fuel).length; open = open.filter((e) => PARTS.energy[e].fuel === fuel); }
    if (slot === 'spare') open = open.filter((g) => g !== G.build.gear);
    const card = (id) => {
      const t = id ? PART_TEXT[id] : { name: 'nothing' }, news = id && Save.data.seen['new.' + id];
      return '<button type="button" class="part' + (now === id ? ' on' : '') + '" data-act="part" data-arg="' + (id || '') + '" aria-pressed="' + (now === id) + '">' + Pic.part(id, 40) +
        '<span><b>' + esc(tr(t.name)) + (news ? ' <i class="new">' + esc(tr('new')) + '</i>' : '') + '</b>' + (id ? '<em class="good">+ ' + esc(tr(t.good)) + '</em><em class="bad">− ' + esc(tr(t.bad)) + '</em>' : '') + '</span></button>';
    };
    // the next part of this kind that is still closed, as one grey line
    const locked = Object.keys(PARTS[TABLE[slot]]).filter((id) => !Progress.has(id)).map((id) => ({ id, d: Progress.opener(id) })).filter((x) => x.d).sort((a, b) => a.d.n - b.d.n)[0];
    return '<div class="drawer"><div class="drawerTop"><b>' + esc({ engine: tr('Engine'), energy: tr('Energy'), gear: tr('Wheels'), gadget: tr('Gadget'), spare: tr('Spare') }[slot]) + '</b>' + UI.btn('shut', '', { glyph: 'undo', title: tr('Back') }) + '</div>' +
      '<div class="parts">' + (slot === 'gadget' || slot === 'spare' ? card(null) : '') + open.map(card).join('') +
      (slot === 'spare' ? '<p class="grey">' + esc(tr('Change to it at a mailbox. It takes the room of one piece of cargo.')) + '</p>' : '') +
      (other ? '<p class="grey">' + esc(fuel ? tr('Batteries need an electric engine.') : tr('Tanks need an engine that burns fuel.')) + '</p>' : '') +
      (locked ? '<p class="grey">' + esc(tr('{part}: after No. {n}, "{name}"', { part: tr(PART_TEXT[locked.id].name), n: locked.d.n, name: tr(locked.d.name) })) + '</p>' : '') + '</div></div>';
  }
  const DEG = 180 / Math.PI;
  function gauges() {
    const f = figures(), x = f.balance, road = f.road, up = Math.max(5, f.sureClimb ? Math.round(f.climb * DEG) : Math.round(f.climb * DEG / 5) * 5), range = Math.max(50, Math.round(f.range / 50) * 50);
    const why = { tip: tr('then it tips'), pull: tr('then no pull'), slip: tr('then it slips'), belly: tr('then it hangs'), load: tr('then the load falls') }[f.why];
    const top = Math.max(road * 3, 750), hill = steepest(), steep = hill.deg, full = hill.wall ? 95 : 60, fails = up < steep, short = road > 0 && range < road * (G.job && G.job.skips ? Gauges.SURE : 1);      // where the drive had to be helped over a place the range is a guess: no alarm for a little
    const ground = hill.wall ? 'wall' : hill.mat, slick = hill.wall || MATS[hill.mat].mu < 0.2;
    // the gates of this road: their limits stand on the bars of the weight and of the length
    const kg = kilos(), size = Build.geometry(G.build).size, ask = gates(), by = (k) => ask.filter((q) => q.type === 'gate').map((q) => q[k]).filter(Boolean), least = (l) => (l.length ? Math.min(...l) : undefined), most = (l) => (l.length ? Math.max(...l) : undefined), limit = Barriers.limits(Flow.track(G.id) || { endless: true }), max = least(by('max').concat(limit.kg || [])), min = most(by('min')), len = least(by('len')), reach = most(by('reach'));
    const g = Build.geometry(G.build), of = (type, k) => ask.filter((q) => q.type === type).map((q) => q[k]), low = least(of('beam', 'h').concat(limit.roof || [])), gives = low === limit.roof ? Barriers.ROOF_GIVES : 0.005, high = most(of('stumps', 'h')), big = most(of('grid', 'r')), small = Math.min(g.rF, g.rR);
    const said = tr('The flag is what this road asks for.'), at = (m) => (m - 250) / 1100;
    const row = (glyph, name, text, bar, title, sure = true, cls = '') => '<div class="gauge ' + cls + (sure ? '' : ' rough') + '" title="' + esc(title || '') + '">' + Glyph.svg(glyph, 24) + '<div><p><span>' + esc(name) + '</span><b>' + esc(text) + '</b></p>' + bar + '</div></div>';
    const fill = (k, mark, cls = '') => '<div class="gbar ' + cls + '"><i style="transform:scaleX(' + Math.max(0.02, Math.min(1, k)).toFixed(3) + ')"></i>' + (mark !== undefined ? '<u style="left:' + (Math.min(1, mark) * 100).toFixed(1) + '%"></u>' : '') + '</div>';
    // [how much it matters here, the row]: a small screen has room for the first four
    const rows = [
      [max || min ? 0 : 4, row('weight', tr('Weight'), tr('{n} kg', { n: kg - f.cargo }) + (f.cargo ? ' + ' + f.cargo : ''), fill(at(f.mass + f.cargo), max || min ? at(max || min) : undefined, max && kg > max || min && kg < min ? 'warn' : ''), max || min ? said : tr('The machine and its cargo'))],
      // the length has its row where there is room, and on every screen when a gate measures it
      [len || reach ? 0 : 9, row('length', tr('Length'), tr('{n} m', { n: I18N.num(size, 1) }), fill((size - 1.8) / 3, len || reach ? ((len || reach) - 1.8) / 3 : undefined, len && size > len + 0.005 || reach && size < reach - 0.005 ? 'warn' : ''), len || reach ? said : '', true, len || reach ? 'long asked' : 'long')],
      // what a beam, stumps or a cattle grid measure
      low && [0, row('height', tr('Height'), tr('{n} m', { n: I18N.num(g.height, 1) }), fill((g.height - 0.9) / 1.3, (low - 0.9) / 1.3, g.height > low + gives ? 'warn' : ''), said)],
      high && [0, row('belly', tr('Under the belly'), tr('{n} cm', { n: Math.round(g.clearance * 100) }), fill(g.clearance / 1.1, high / 1.1, g.clearance < high - 0.005 ? 'warn' : ''), said)],
      big && [0, row('wheel', tr('Wheels'), tr('{n} cm', { n: Math.round(small * 200) }), fill(small / 0.72, big / 0.72, Barriers.verdict({ type: 'grid', r: big }, 0, g) ? 'warn' : ''), said)],
      [5, row('balance', tr('Balance'), Math.abs(x) < 0.12 ? tr('in the middle') : x > 0 ? tr('to the nose') : tr('to the back'), '<div class="gbar two"><s style="left:' + (50 + x * 48).toFixed(1) + '%"></s></div>')],
      // measured on the ground of the hardest hill of this road: ice and walls have their own picture before the name
      [fails || f.why === 'tip' ? 1 : 2, row(slick ? ground : 'pull', tr('Climbs'), tr('up to {n}°', { n: up }) + (hill.wall && !fails ? '' : ', ' + why), fill(up / full, steep ? steep / full : undefined, fails || !steep && f.why === 'tip' ? 'warn' : ''), steep ? tr('The flag is the hardest hill of this road: {what}, {n}°.', { what: tr(SURFACE_TEXT[ground]), n: steep }) : '', f.sureClimb)],
      [short ? 1 : 3, row('range', airless() && PARTS.engine[G.build.engine].fuel ? tr('Goes with its air') : tr('Goes'), f.range >= road * Gauges.FAR * 0.99 && road ? tr('over {n} m', { n: range }) : tr('about {n} m', { n: range }), fill(range / top, road ? road / top : undefined, short ? 'warn' : ''), road ? tr('The flag is the length of this road.') : '', f.sureRange)]
    ].filter(Boolean);
    let left = 4; for (const r of rows.slice().sort((a, b) => a[0] - b[0])) r[2] = left-- > 0;
    return rows.map((r) => (r[2] ? r[1] : r[1].replace('class="gauge ', 'class="gauge extra '))).join('');
  }
  // the post barriers of this road that ask for something: [{ max | min | len | reach }], the beams, stumps and cattle grids, and what the machine weighs there with its cargo
  const weighed = () => { const t = Flow.track(G.id); return gates().length > 0 || !!t && Barriers.roofs(t).length > 0 || !!t && (t.bridges || []).some((b) => b.ice && b.limitKg); };      // something on this road looks at the machine: its sign turns red
  function gates() { const t = Flow.track(G.id); return t && t.things ? t.things.filter((q) => q.type === 'gate' ? q.max || q.min || q.len || q.reach : /^(beam|stumps|grid)$/.test(q.type)) : []; }
  const kilos = () => Math.round(Build.geometry(G.build).mass + load().reduce((m, k) => m + CARGO[k].mass, 0));
  // of the road of this delivery, found once
  function steepest() { if (!G.steep) G.steep = Gauges.steepest(Flow.track(G.id)); return G.steep; }
  function stepper() {
    const it = ITEMS[G.sel], v = value(G.sel);
    const text = it.place ? PLACE_TEXT(G.build[G.sel + 'At'], G.build[G.sel + 'High']) : '';
    const dots = it.place ? '<em>' + esc(text) + '</em>' : '<span class="dots">' + Array.from({ length: it.n }, (_, i) => '<i class="' + (i === v ? 'on' : i < v ? 'was' : '') + '"></i>').join('') + '</span>';
    return UI.btn('less', it.place ? '◀' : '−', { cls: 'sq', title: it.place ? tr('Another place') : tr('Less') }) + '<div class="stepName"><b>' + esc(it.name()) + '</b>' + dots + '</div>' + UI.btn('more', it.place ? '▶' : '+', { cls: 'sq', title: it.place ? tr('Another place') : tr('More') });
  }
  function strip() {
    const cv = document.getElementById('gStrip'), t = Flow.track(G.id);
    if (!cv) return;
    const { ctx, w, h } = fitCanvas(cv), last = Flow.lastFail(G.id);
    ctx.clearRect(0, 0, w, h);
    if (!t) { const m = Progress.record(G.id.slice(8)); Strip.flags(ctx, { x: 6, y: 0, w: w - 12, h: h - 9 }, { m, best: m, car: false }); return; }        // the endless road: the record and the next flag
    const p = cv.parentElement.querySelector('p'), up = p && h > 70 ? 27 : 0;      // upright there is room for a line of words over the road
    const signs = Strip.draw(ctx, { x: 6, y: 3 + up, w: w - 12, h: h - 4 - up }, t, { fail: last ? last.x : null, steep: steepest(), load: weighed() ? { ...Build.geometry(G.build), kg: kilos() } : null });
    if (!p) return; p.classList.remove('tight'); p.style.right = 'auto';      // the words keep off the signs; when there is no such place the first two words go, the cross says them; then the title of the failure is enough
    const words = p.querySelector('bdi'); words.textContent = words.dataset.long = words.dataset.long || words.textContent;
    for (let i = 0; i < 3; i++) { p.style.left = '0'; const l = p.offsetWidth, x = Strip.room(up ? [] : signs, l, 6, w - 6, p.classList.contains('right') ? w - 30 - l : 8); p.style.left = x + 'px'; if (up ? p.offsetHeight < 30 : !signs.some((s) => s[0] < x + l && s[1] > x)) break; if (i) words.textContent = words.dataset.short; p.classList.add('tight'); }
  }

  function update() {
    const root = document.getElementById('screen');
    if (UI.name !== 'garage' || !root.querySelector('.stage')) return;
    const job = Gauges.probe(G.build, load(), settings());
    if (!G.job || G.job.key !== job.key) { G.job = job; G.wait = 0.25; }
    root.querySelector('.stepper').innerHTML = stepper();
    root.querySelector('.slots').innerHTML = slots();
    root.querySelector('.gauges').innerHTML = gauges();
    if (weighed()) strip();                                            // a gate of this road turns red or not with every step
    root.querySelector('.side').classList.toggle('open', !!G.open);
    root.querySelector('.drawerBox').innerHTML = G.open ? drawer() : '';
    root.querySelector('[data-act="undo"]').disabled = !G.undo.length;
    pile();
    draw();
  }

  // ---------- pulling ----------
  function bind(stage) {
    const at = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.stepper') || (e.pointerType === 'mouse' && e.button !== 0) || !geo) return;
      const [x, y] = at(e);
      let best = null, far = 40;
      for (const k of ORDER) { const d = Math.hypot(geo.pos[k][0] - x, geo.pos[k][1] - y); if (d < far) { far = d; best = k; } }
      if (!best) return;
      e.preventDefault();
      G.touched = true;                                            // the hand has shown enough
      if (G.show) { G.show = null; draw(); }
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ }
      G.sel = best;
      G.drag = { item: best, id: e.pointerId, x0: x, y0: y, x, y, from: value(best), before: G.build, moved: false };
      Sound.play('press');
      update();
    });
    stage.addEventListener('pointermove', (e) => {
      const d = G && G.drag;
      if (!d || d.id !== e.pointerId) return;
      [d.x, d.y] = at(e);
      if (!d.moved && Math.hypot(d.x - d.x0, d.y - d.y0) < 5) return;
      d.moved = true;
      const it = ITEMS[d.item];
      let v = value(d.item);
      if (it.place) {
        let far = 1e9;
        PLACES.forEach((p, i) => { const s = slotAt(geo, d.item, i); if (s) { const q = Math.hypot(s.x - d.x, s.y - d.y) - (i === v ? 8 : 0); if (q < far) { far = q; v = i; } } });
      } else v = Math.max(0, Math.min(it.n - 1, d.from + Math.round(it.dir(d.x - d.x0, d.y - d.y0) / it.step)));
      if (v !== value(d.item)) {
        const p = plan(d.item, v);
        if (p.build) { d.why = null; Sound.play(it.place ? 'notch' : 'tick'); change(p.build, { noUndo: true }); if (p.note) UI.toast(p.note); return; }
        if (d.why !== p.why) { d.why = p.why; Sound.play('refuse'); UI.toast(WHY[p.why]()); }
      }
      draw();
    });
    const up = (e) => {
      const d = G && G.drag;
      if (!d || d.id !== e.pointerId) return;
      G.drag = null;
      if (!same(d.before, G.build)) { G.undo.push(d.before); shaped(); resembles(); }
      update();
    };
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
  }

  function tip() {
    const news = parts().some((p) => Save.data.seen['new.' + p]);
    const text = news ? STORY.tips.parts : Save.data.seen.pull ? null : STORY.tips.shape;
    return text ? '<p class="tip" data-tip="' + (news ? 'parts' : 'shape') + '">' + esc(tr(text)) + '</p>' : '';
  }

  // A piece that stands on top of the others, above the walls of the bed, falls at the first bump. What holds it is said in the place of the note, while nothing else is said there.
  function pile() {
    const t = document.querySelector('.tip'), stands = (o) => { const b = Object.assign({}, G.build, o); return !Build.check(b, parts()).length && !Gauges.stands(b, load()); };
    if (G.drag || t && t.dataset.tip !== 'pile') return;
    const text = !Gauges.stands(G.build, load()) ? '' : [1, 2].some((n) => stands({ bed: G.build.bed + n })) ? tr('The upper piece only stands on the lower one. A deeper bed holds it.') : [1, 2, 3, 4].some((n) => stands({ length: G.build.length + n })) ? tr('The upper piece only stands on the lower one. A longer machine has room for both.') : '';
    if (!text) { if (t) t.remove(); return; }
    if (t) t.textContent = text; else document.querySelector('.stepper').insertAdjacentHTML('beforebegin', '<p class="tip" data-tip="pile">' + esc(text) + '</p>');
  }

  // the words about the last failure lie on the other half of the strip than its cross
  const atLeft = (last) => { const t = Flow.track(G.id); return !!t && last.x < t.startX + (t.finishX - t.startX) * 0.5; };

  UI.define('garage', {
    html() {
      const d = Progress.get(G.id), last = Flow.lastFail(G.id);
      return '<header class="bar">' + UI.btn('back', '', { glyph: 'map', title: tr('To the map') }) +
        '<h1>' + (d ? '<small>' + d.n + '</small> ' + esc(tr(d.name)) : esc(G.id && G.id.startsWith('endless:') ? tr('Endless road') : tr('Garage'))) + '</h1><span class="cargoRow">' + (d ? UI.cargoIcons(d.cargo, 24) : '') + '</span><span class="grow"></span>' +
        UI.btn('undo', '', { glyph: 'undo', title: tr('Undo') }) + UI.btn('builds', '', { glyph: 'save', title: tr('My machines') }) + UI.btn('shop', '', { glyph: 'wrench', title: tr('Workshop'), cls: Progress.shopNews() ? 'has' : '' }) +
        UI.btn('test', tr('Test hill'), { glyph: 'hill', title: tr('Test hill') }) + UI.btn('go', tr('Start'), { cls: 'go', def: true, glyph: 'go' }) + '</header>' +
        '<div class="shop"><div class="stage"><canvas id="gCanvas"></canvas><div id="handles">' +
        ORDER.map((k) => '<button type="button" class="handle' + (ITEMS[k].place ? ' place' : '') + '" tabindex="-1" data-item="' + k + '" title="' + esc(ITEMS[k].name()) + '" aria-label="' + esc(ITEMS[k].name()) + '"><span></span></button>').join('') +
        '</div><span id="hand">' + Glyph.svg('hand', 54) + '</span>' + tip() + '<div class="stepper"></div></div>' +
        '<aside class="side"><div class="slots"></div><div class="gauges"></div><div class="drawerBox"></div></aside></div>' +
        (d || G.id && G.id.startsWith('endless:') ? '<footer class="road' + (d ? '' : ' flags') + (d && last ? ' told' : '') + '"><canvas id="gStrip"></canvas>' + (last ? '<p' + (atLeft(last) ? ' class="right"' : '') + '>' + Glyph.svg('none', 16) + '<span>' + esc(tr('Last time')) + ':</span> <bdi data-short="' + esc(tr(failText(last.cause, d && Flow.about(d), last.own).title)) + '">' + esc(tr(failText(last.cause, d && Flow.about(d), last.own).text, last.own)) + '</bdi></p>' : '') + '</footer>' : '');
    },
    after(root) { bind(root.querySelector('.stage')); update(); strip(); },
    leave() { if (G) { G.drag = null; G.show = null; } },
    acts: {
      back() { Flow.map(); },
      undo() { undo(); },
      builds() { UI.dialog(BuildsDialog); },
      shop() { UI.dialog(WorkshopDialog); },
      test() { Flow.test(); },
      go() { Flow.start(G.id); },
      less() { step(G.sel, -1); },
      more() { step(G.sel, 1); },
      slot(s) {
        G.open = G.open === s ? null : s;
        update();
        // a "new" mark is gone once the drawer with it was open
        const card = document.querySelector('.drawer .part .new') || document.querySelector('.drawer .part.on');
        if (card) { const p = card.closest('.part'), box = p.parentNode; box.scrollTop = Math.max(0, p.offsetTop - box.offsetTop - (box.clientHeight - p.offsetHeight) / 2); }
        if (G.open) options(s).forEach((p) => { delete Save.data.seen['new.' + p]; });
        const t = document.querySelector('.tip:not([data-tip="pile"])'); if (t && !Save.data.seen.pull) t.textContent = tr(STORY.tips.shape); else if (t) t.remove();
        Save.write();
      },
      shut() { G.open = null; update(); },
      part(id) { setPart(G.open, id || null); }
    },
    key(e) {
      const i = ORDER.indexOf(G.sel);
      if (e.code === 'ArrowRight' || e.key === '+' || e.key === '=') step(G.sel, 1);
      else if (e.code === 'ArrowLeft' || e.key === '-') step(G.sel, -1);
      else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { G.sel = ORDER[(i + (e.code === 'ArrowDown' ? 1 : ORDER.length - 1)) % ORDER.length]; Sound.play('press'); update(); }
      else if (e.code === 'KeyZ') undo();
      else if (e.code === 'KeyT') Flow.test();
      else if (e.code === 'Escape') { if (G.open) { G.open = null; update(); } else Flow.map(); }
      else return false;
      return true;
    },
    // the picture is drawn again only while something moves
    frame(dt) { measure(dt); teach(dt); if (G.pulse > 0) { G.pulse = Math.max(0, G.pulse - dt * 6); draw(); } },
    resize() { update(); strip(); }
  });

  function undo() {
    if (!G.undo.length) { Sound.play('refuse'); return; }
    G.build = legal(G.undo.pop());
    G.pulse = 1;
    Sound.play('notch');
    keep(); update();
  }

  return {
    start, update,
    load(build) { change(legal(build)); },
    get build() { return G ? G.build : legal(Save.data.build || Build.default()); },
    get id() { return G ? G.id : null; },
    airless: () => !!G && airless(),
    redraw() { if (UI.name === 'garage') draw(); }
  };
})();
