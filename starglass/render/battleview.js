'use strict';

// Starglass — the battle on the screen (spec/look.md › Battle): draws a battle B of sim/battle.js, asks the player what his
// stacks do, lets BattleAI answer for the others and plays the events act() returns. The rules are never repeated here.
//
//   BattleView.open(B, onDone, { undo }) → onDone(result) after the player closes the summary
//     the player moves the stacks of the side whose B.sides[x].side is 'you'; undo = how many actions he may take back
//   BattleView.close(), BattleView.state (for the tools)
// Every event it plays is also sent out as GameEvents 'battle' (ui/sounds.js). Mouse: hover shows, a click does. Touch: the
// first tap shows, the second one does. Right click or a long press: the card of a creature.

const BattleView = (() => {
  const PHASE_NAME = { dusk: 'Dusk', dawn: 'Dawn', noon: 'Noon', eclipse: 'Eclipse' };
  const ICON = {
    spells: 'M5 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H5zM21 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6zM17 8l.8 1.7 1.7.3-1.3 1.2.4 1.8-1.6-.9-1.6.9.4-1.8-1.3-1.2 1.7-.3z',
    ability: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.500 2.500M8.500 15.500 6 18M12 9.500a2.500 2.500 0 1 0 .01 0z',
    wait: 'M7 3h10M7 21h10M8 3c0 5 8 7 8 9s-8 4-8 9M16 3c0 5-8 7-8 9s8 4 8 9', defend: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 7v10M8 11h8',
    auto: 'M12 8a4 4 0 1 0 .01 0zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2', end: 'M5 5l7 7-7 7zM13 5l7 7-7 7z', undo: 'M9 6L4 11l5 5M4 11h10a5 5 0 0 1 0 10h-3', flee: 'M14 4h5v16h-5M4 12h11M8 8l-4 4 4 4', fight: 'M5 12l5 5L20 7'
  };
  const icon = (k) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + ICON[k] + '"/></svg>';
  const SQUASH = 0.641;             // height of a row of hexes over the width of a hex (the field is seen from above at a slant)
  const TIME = { step: 150, fly: 85, strike: 460, shoot: 420, hit: 260, fall: 620, effect: 420, pause: 130 };   // ms at speed ×1

  let V = null;                     // the open battle: everything below lives in it

  // ── opening and closing ──
  function open(B, onDone, opts = {}) {
    if (V) close();
    const root = document.getElementById('battle');
    root.hidden = false;
    root.innerHTML = '<canvas class="field"></canvas><canvas class="turns"></canvas><div class="news" aria-live="polite"></div><div class="acts"></div><div class="cast" hidden></div><div class="hint" hidden></div><div class="over"></div>';
    const q = (s) => root.querySelector(s);
    V = {
      B, onDone, root, cv: q('.field'), turns: q('.turns'), news: q('.news'), acts: q('.acts'), cast: q('.cast'), hint: q('.hint'), over: q('.over'),
      undo: opts.undo || 0, history: [], auto: false, speed: BATTLE_SPEEDS.includes(Settings.get('battleSpeed')) ? Settings.get('battleSpeed') : 1, skip: false,
      actors: {}, fx: [], tweens: [], mode: null, pick: null, hover: null, waiting: null, busy: false, t0: performance.now(), raf: 0, bg: null, off: []
    };
    for (const s of B.stacks) V.actors[s.id] = actor(s);
    listen();
    size();
    frame();
    if (B.opening) { const ev = B.opening; delete B.opening; V.first = ev; }
    main(V);
    return V;
  }
  function close() {
    if (!V) return;
    cancelAnimationFrame(V.raf);
    for (const f of V.off) f();
    for (const id in V.actors) V.actors[id].cv.width = 0;
    V.root.innerHTML = ''; V.root.hidden = true; V.closed = true; V = null;
  }
  const human = (side) => V.B.sides[side].side === 'you';
  const mySide = () => (human('att') ? 'att' : 'def');
  // a creature on the screen: where it is drawn, how many it shows, its pose and its own small canvas
  function actor(s) { const p = spot(s); return { id: s.id, x: p.x, y: p.y, n: s.n, gone: s.n <= 0, pose: 'idle', t: 0, since: 0, facing: s.side === 'att' ? 1 : -1, cv: document.createElement('canvas'), last: -1 }; }
  // the middle of a stack in hexes: x in widths, y in rows
  function mid(h) { const p = Hex.at(h); return { x: p.q + 0.5 + (p.r & 1) * 0.5, y: p.r }; }
  function spot(s, h = s.h) { const c = Battle.cells(s, h).map(mid); return { x: c.reduce((v, p) => v + p.x, 0) / c.length, y: c[0].y }; }

  // ── the picture ──
  function size() {
    const W = window.innerWidth, H = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1), small = H <= 480;
    const L = small ? 64 : 84, R = small ? 98 : 112;
    const w = Math.min((W - L - R) / (FIELD_W + 0.7), (H - (small ? 4 : 30)) / (SQUASH * (FIELD_H - 1) + 2.35)), tall = SQUASH * w * (FIELD_H - 1);
    V.W = W; V.H = H; V.dpr = dpr; V.w = w; V.small = small;
    V.x0 = L + (W - L - R - w * (FIELD_W + 0.5)) / 2; V.y0 = H - w * 0.72 - tall - Math.max(0, (H - tall - w * 2.6) * 0.38);
    V.cv.width = Math.round(W * dpr); V.cv.height = Math.round(H * dpr);
    V.bg = document.createElement('canvas'); V.bg.width = V.cv.width; V.bg.height = V.cv.height;
    const c = V.bg.getContext('2d'); c.scale(dpr, dpr);
    Battlefield.paint(c, W, H, V.B, w, V.y0, V.y0 + tall, { att: human('att'), def: human('def') });
    for (const id in V.actors) V.actors[id].last = -1;
    V.turns.width = 0;
    if (V.pick) card();
  }
  const X = (x) => V.x0 + x * V.w, Y = (y) => V.y0 + y * V.w * SQUASH;
  function hexPath(c, h, k = 1) {
    const m = mid(h), x = X(m.x), y = Y(m.y), a = V.w * 0.5 * k, b = V.w * SQUASH * 0.667 * k;
    c.beginPath(); c.moveTo(x, y - b); c.lineTo(x + a, y - b / 2); c.lineTo(x + a, y + b / 2); c.lineTo(x, y + b); c.lineTo(x - a, y + b / 2); c.lineTo(x - a, y - b / 2); c.closePath();
  }
  const bodySize = (u) => V.w * (UNITS[u].wide ? 0.94 : 0.77) * (V.small ? 0.86 : 1);   // on a phone a little smaller: six stacks stand close
  const ART = 3.1;                  // the side of a creature's small canvas in hex widths (wide ones reach over it a little: 1.15 more)
  function sprite(a, s, now) {
    const every = a.pose === 'idle' ? 90 : 0;      // a still creature is drawn again about 11 times a second, one that moves on every frame
    if (a.last >= 0 && every && now - a.last < every) return;
    const k = Math.round(V.w * ART * V.dpr), cv = a.cv;
    if (cv.width !== k) { cv.width = k; cv.height = k; }
    const c = cv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, k, k);
    c.translate(k / 2, k * 0.9);
    Art.unit(c, s.u, { pose: a.pose, t: a.pose === 'idle' || a.pose === 'move' ? (now - V.t0) / 1000 + s.slot * 0.7 : a.t, size: bodySize(s.u) * V.dpr, facing: a.facing });
    a.last = now;
  }

  function frame() {
    if (!V) return;
    V.raf = requestAnimationFrame(frame);
    const now = performance.now(), c = V.cv.getContext('2d');
    for (const t of V.tweens.slice()) { const k = V.skip ? 1 : clamp((now - t.from) / t.ms, 0, 1); t.fn(k); if (k >= 1) { V.tweens.splice(V.tweens.indexOf(t), 1); t.done(); } }
    if (!V) return;
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(V.bg, 0, 0); c.scale(V.dpr, V.dpr);
    marks(c, now);
    const list = [], plates = [], B = V.B, lit = human('def'), T = (now - V.t0) / 1000;
    for (const o of B.obstacles) { const m = mid(o.h); list.push({ y: m.y, draw() { c.save(); c.translate(X(m.x), Y(m.y)); Battlefield.obstacle(c, B, o, V.w); c.restore(); } }); }
    if (B.castle) {
      const C = V.castle || B.castle, col = BATTLE.wallColumn;
      for (let r = 0; r < FIELD_H; r++) {
        const h = Hex.i(col, r), part = Battle.wallAt(B, h), m = mid(h), full = part === 'gate' ? BATTLE.gateHits[C.level] : BATTLE.wallHits[C.level], left = (part === 'gate' ? C.gate : C.walls[part]) / full;
        const tower = left > 0 && BATTLE.turretRows[C.level].includes(r) && r !== BATTLE.gateRow;
        list.push({ y: m.y + 0.02, draw() { c.save(); c.translate(X(m.x), Y(m.y)); if (part === 'gate') Battlefield.gate(c, V.w, left, lit); else if (tower) Battlefield.turret(c, V.w * 0.92, lit, T); else Battlefield.wall(c, V.w, r, left, lit); c.restore(); } });
      }
    }
    for (const s of B.stacks) {
      const a = V.actors[s.id];
      if (a.gone) continue;
      sprite(a, s, now);
      list.push({ y: a.y + (a.pose === 'strike' ? 0.05 : 0), draw() { const k = V.w * ART; c.drawImage(a.cv, X(a.x) - k / 2, Y(a.y) + V.w * 0.12 - k * 0.9, k, k); } });
      plates.push(() => badge(c, s, a));
    }
    if (V.pick && V.pick.from !== undefined && V.pick.from !== V.pick.s.h && !V.busy) {      // where it would stand
      const s = V.pick.s, p = spot(s, V.pick.from);
      list.push({ y: p.y, draw() { c.save(); c.globalAlpha = 0.45; c.translate(X(p.x), Y(p.y) + V.w * 0.12); Art.unit(c, s.u, { t: T, size: bodySize(s.u), facing: V.actors[s.id].facing }); c.restore(); } });
    }
    list.sort((p, q) => p.y - q.y);
    for (const o of list) o.draw();
    for (const f of plates) f();       // the counts last: nobody stands in front of them
    for (const f of V.fx) f(c, now);
    chain(now);
  }
  // the count of a stack: a small lantern plate at its feet, warm for the player, grey with a red edge for the Regent
  function badge(c, s, a) {
    if (a.pose === 'fall') return;
    const mine = human(s.side), text = fmtStack(a.n), k = clamp(V.w / 80, 0.72, 1.1), x = X(a.x) + (s.side === 'att' ? 1 : -1) * V.w * 0.24, y = Y(a.y) + V.w * 0.2;
    c.font = '700 ' + Math.round(15 * k) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = Math.max(24 * k, c.measureText(text).width + 12 * k), h = 19 * k;
    c.fillStyle = mine ? '#f4d9a2' : '#394056'; c.strokeStyle = mine ? '#6b4a1e' : '#c3585c'; c.lineWidth = 1.5;
    c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 6 * k); c.fill(); c.stroke();
    c.fillStyle = mine ? '#33230d' : '#f3e9d6'; c.fillText(text, x, y + 0.5);
    const f = s.fx, dots = [[f.mark, '#ffc76b'], [f.rime || f.static, '#9fdcff'], [f.frost, '#e8f8ff'], [f.dust, '#a493e6'], [f.windUp, '#e8a05c'], [f.burn, '#ff7a3c'], [f.whisper, '#c4a8f4'], [f.ward, '#fff0c0'], [f.blot, '#20223a'], [f.seal === V.B.round, '#c8474d'], [f.defend, '#9fd3a0'], [f.late, '#ffffff'], [f.glacierShield, '#5fa8d8'], [f.overwind, '#ff9a5c'], [f.loosenBolts, '#a58a78'], [f.mirrorWound, '#8f6fe0'], [f.sleep, '#4f4a9c']].filter((d) => d[0]);
    dots.forEach((d, i) => { c.fillStyle = d[1]; c.strokeStyle = 'rgba(19,26,43,0.9)'; c.lineWidth = 1; c.beginPath(); c.arc(x - w / 2 + 5 * k + i * 9 * k, y + h / 2 + 5 * k, 3.4 * k, 0, 7); c.fill(); c.stroke(); });
  }
  // the ground under the stacks: a soft glow where the active one can go, rings under targets
  function marks(c, now) {
    const s = V.waiting && V.waiting.s, beat = 0.5 + 0.5 * Math.sin(now / 420);
    const disc = (h, col, alpha, k = 1) => { const m = mid(h), x = X(m.x), y = Y(m.y), r = V.w * 0.62 * k; c.save(); c.translate(x, y); c.scale(1, SQUASH * 1.1); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(' + col + ',' + alpha + ')'); g.addColorStop(0.7, 'rgba(' + col + ',' + alpha * 0.55 + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.restore(); };
    const ring = (st, col, alpha, w = 2.5) => { const p = spot(st); c.strokeStyle = 'rgba(' + col + ',' + alpha + ')'; c.lineWidth = w; c.beginPath(); c.ellipse(X(p.x), Y(p.y) + V.w * 0.04, V.w * (UNITS[st.u].wide ? 0.98 : 0.5), V.w * 0.33, 0, 0, 7); c.stroke(); };
    if (V.deploying) { for (const h of V.deploying.hexes) disc(h, '255,205,130', 0.3); if (V.deploying.s) ring(V.deploying.s, '255,215,140', 0.95, 3); return; }
    if (!s) { const act = Battle.active(V.B); if (act && !V.busy) ring(act, '255,225,170', 0.5); return; }
    if (!V.mode) c.drawImage(pool(V.waiting), 0, 0, V.W, V.H);
    ring(s, '255,215,140', 0.6 + 0.4 * beat, 3);
    for (const id of V.waiting.targets()) ring(Battle.byId(V.B, id), V.mode && !V.mode.foe ? '150,235,170' : '255,120,96', 0.55 + 0.3 * beat);
    if (V.pick) {
      if (V.pick.sides) for (const h of V.pick.sides) disc(h, '255,170,110', 0.22, 0.8);
      if (V.pick.from !== undefined) for (const h of Battle.cells(s, V.pick.from)) { disc(h, '255,225,160', 0.55); }
      if (V.pick.target) ring(Battle.byId(V.B, V.pick.target), '255,240,200', 1, 3.5);
    }
  }
  // where the stack can go: the hexes painted together on a tiny canvas, which the stretching blurs into one pool of light, and
  // a small spark in the middle of each hex to count them by
  function pool(w) {
    if (w.pool && w.poolW === V.W + V.w) return w.pool;
    const k = 1 / Math.max(4, V.w * 0.13), a = document.createElement('canvas'), b = document.createElement('canvas');
    a.width = Math.ceil(V.W * k); a.height = Math.ceil(V.H * k);
    let c = a.getContext('2d'); c.setTransform(a.width / V.W, 0, 0, a.height / V.H, 0, 0); c.fillStyle = 'rgb(255,214,150)';
    for (let h = 0; h < Hex.N; h++) if (w.R.d[h] > 0) { hexPath(c, h, 1.04); c.fill(); }
    b.width = Math.round(V.W * V.dpr); b.height = Math.round(V.H * V.dpr); c = b.getContext('2d'); c.imageSmoothingQuality = 'high';
    c.globalAlpha = 0.3; c.drawImage(a, 0, 0, b.width, b.height); c.globalAlpha = 0.75; c.scale(V.dpr, V.dpr); c.fillStyle = '#fff3d6';
    for (let h = 0; h < Hex.N; h++) if (w.R.d[h] > 0) { const m = mid(h); c.beginPath(); c.ellipse(X(m.x), Y(m.y), V.w * 0.032, V.w * 0.022, 0, 0, 7); c.fill(); }
    w.poolW = V.W + V.w;
    return w.pool = b;
  }
  // the order of turns: portraits on a string of lamps
  const faces = {};
  function face(u) {
    if (faces[u]) return faces[u];
    const cv = faces[u] = document.createElement('canvas'), U = UNIT_ART[u], k = 118 / Math.max(U.h + (U.fly || 0) * 0.4, U.w * 0.92); cv.width = 128; cv.height = 128;
    const c = cv.getContext('2d'); c.translate(64, 122 + (U.fly || 0) * k * 0.5); Art.unit(c, u, { size: 100 * k, t: 0.5, facing: UNITS[u].people === 'regency' ? -1 : 1, bare: true });
    return cv;
  }
  function chain(now) {
    const cv = V.turns, W = cv.clientWidth, H = cv.clientHeight, row = Math.max(44, Math.min(62, H / 9)), n = Math.floor(H / row), q = Battle.queue(V.B, n), key = q.map((x) => x.id + V.actors[x.id].n + ':' + x.round).join() + W + H + V.busy + (V.hover || '');
    if (cv.width && V.chainKey === key) return;
    V.chainKey = key; V.chain = q; V.chainRow = row;
    cv.width = W * V.dpr; cv.height = H * V.dpr;
    const c = cv.getContext('2d'); c.scale(V.dpr, V.dpr);
    c.strokeStyle = 'rgba(185,141,79,0.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.stroke();
    q.forEach((x, i) => {
      const s = Battle.byId(V.B, x.id), mine = human(s.side), y = i * row + 2, h = row - 6, first = i === 0, next = i && q[i - 1].round !== x.round;
      c.fillStyle = mine ? '#54431f' : '#2b3047'; c.strokeStyle = first ? '#ffd58a' : V.hover === x.id ? '#fff' : mine ? '#b98d4f' : '#7c8298'; c.lineWidth = first ? 2.5 : 1.2;
      c.beginPath(); c.roundRect(first ? 1.5 : 6, y, first ? W - 3 : W - 12, h, 10); c.fill(); c.stroke();
      c.drawImage(face(s.u), W / 2 - h * 0.62, y + 1, h * 1.02, h * 1.02);
      c.font = '700 12px system-ui, sans-serif'; c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.lineWidth = 3; c.strokeStyle = 'rgba(19,26,43,0.9)'; c.fillStyle = '#fff4dc';
      const nx = W - (first ? 6 : 10); c.strokeText(fmtStack(V.actors[s.id].n), nx, y + h - 5); c.fillText(fmtStack(V.actors[s.id].n), nx, y + h - 5);
      if (next) { c.fillStyle = '#ffc76b'; c.beginPath(); c.arc(10, y - 2, 8, 0, 7); c.fill(); c.fillStyle = '#33230d'; c.textAlign = 'center'; c.font = '700 11px system-ui, sans-serif'; c.fillText(x.round, 10, y + 2); }
    });
  }

  // ── time ──
  function tween(ms, fn) { return new Promise((done) => { if (!V) return done(); if (V.skip) { fn(1); return done(); } V.tweens.push({ from: performance.now(), ms: ms / V.speed, fn, done }); }); }
  const pause = (ms) => tween(ms, () => {});
  function float(a, text, col) {
    if (V.skip) return;
    const t0 = performance.now(), ms = 1150 / Math.sqrt(V.speed), lane = a.lane = ((a.lane || 0) + 1) % 3;
    const f = (c, now) => {
      const k = (now - t0) / ms;
      if (k >= 1) { V.fx.splice(V.fx.indexOf(f), 1); return; }
      c.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3; c.font = '700 ' + Math.round(clamp(V.w * 0.25, 14, 22)) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineWidth = 4; c.strokeStyle = 'rgba(19,26,43,0.85)'; c.fillStyle = col;
      const y = Y(a.y) - V.w * (1.05 + 0.5 * k + lane * 0.27), x = clamp(X(a.x), 90, V.W - 90); c.strokeText(text, x, y); c.fillText(text, x, y); c.globalAlpha = 1;
    };
    V.fx.push(f);
  }
  async function pose(a, p, ms, at, fn) {
    a.pose = p; let done = false;
    await tween(ms, (k) => { a.t = k; if (!done && k >= at) { done = true; if (fn) fn(); } });
    if (a.pose === p && p !== 'fall') { a.pose = 'idle'; a.last = -1; }
  }
  // something that flies from one stack to another: a spark for the lamps, a bead for the auditors, a stone from a turret
  function shot(from, to, col, ms = 260) { return tween(ms, (k) => { V.dart = k < 1 ? { x: lerp(from.x, to.x, k), y: lerp(from.y, to.y, k), up: Math.sin(k * Math.PI) * 0.5, col } : null; }); }
  function dart(c) { const d = V && V.dart; if (!d) return; const x = X(d.x), y = Y(d.y) - V.w * (0.75 + d.up); UnitBrush.use(c, -1); UnitBrush.glow(x, y, V.w * 0.42, d.col, 0.9); c.fillStyle = '#fff6dd'; c.beginPath(); c.arc(x, y, V.w * 0.06, 0, 7); c.fill(); }

  // ── playing what happened ──
  const nameOf = (id) => tr(UNITS[Battle.byId(V.B, id).u].name);
  // the first fights led by hand say what to do, as long as the hints are on
  const taught = () => !Settings.get('hints') || V.B.round > 2 || (typeof G !== 'undefined' && !!G && !!G.stats.you && G.stats.you.fights > 2);
  function say(text) { V.news.innerHTML = text; }
  // a cast as render/spellfx.js paints it: from the side of the caster to the stack
  function castFx(id, a, side) {
    if (V.skip) return Promise.resolve();
    let k = 0; const from = side === 'att' ? 0.4 : FIELD_W - 0.4;
    const f = (c) => SpellFx.draw(c, id, k, { x: X(a.x), y: Y(a.y), w: V.w, sx: X(from), sy: Y(FIELD_H / 2) - V.w, side: side === 'att' ? 1 : -1 });
    V.fx.push(f);
    return tween(TIME.effect * (SpellFx.TIME[id] || 1.2), (x) => { k = x; if (x >= 1 && V) V.fx.splice(V.fx.indexOf(f), 1); });
  }
  function where() { return tr('Round {n}', { n: V.B.round }) + ' · ' + tr(PHASE_NAME[V.B.phase] || 'Dusk'); }
  const EFFECT = {
    defend: ['Defends', '#a9e0aa'], static: ['−{n} speed', '#9fdcff'], rime: ['−{n} speed', '#9fdcff'], windUp: ['+{n} speed', '#ffc08a'], whisper: ['−{n} spirit', '#d0b8ff'], ward: ['Ward {n}', '#fff0c0'],
    blot: ['−1 attack', '#c3c7dc'], seal: ['No answer', '#f0888c'], alight: ['Burns', '#ffb07a'], tithe: ['−{n} glow', '#c3c7dc'], forecast: ['Acts last', '#ffffff'], mend: ['+{n}', '#a9e0aa'],
    glacierShield: ['−{n} % damage taken', '#9fdcff'], blackIce: ['Slides {n}', '#9fdcff'], loosenBolts: ['−{n} defence', '#ffc08a'], overwind: ['+{n} attack', '#ffb07a'], grapple: ['Pulled {n}', '#ffc08a'],
    mirrorWound: ['Mirrors {n} %', '#d0b8ff'], hush: ['Hushed', '#d0b8ff'], sleep: ['Falls asleep', '#d0b8ff'], asleep: ['Sleeps through its turn', '#d0b8ff'],
    dust: ['−{n} % next blow', '#c9bdf4'], frost: ['Frozen to the ground', '#9fdcff'], copy: ['A new reflection', '#e6f4ff']
  };
  async function play(events) {
    const me = V;
    V.busy = true;
    for (let i = 0; i < events.length; i++) {
      const e = events[i], a = V.actors[e.id], t = V.actors[e.target];
      GameEvents.emit('battle', e);
      const hurt = (x, y) => { x.n -= y.fell; float(x, '−' + fmtNum(y.dmg) + (y.fell ? ' · ' + tr('{n} fell|{n} fell', { n: y.fell }) : ''), '#ffd9c4'); };
      if (e.e === 'roundStart') { V.castle = null; say('<b>' + esc(where()) + '</b>'); await pause(TIME.pause * 2); }
      else if (e.e === 'moved') {
        const s = Battle.byId(V.B, e.id), pts = e.path.map((p) => spot(s, Hex.i(p.q, p.r))), home = a.facing;
        if (e.put) { const p = pts[pts.length - 1]; a.x = p.x; a.y = p.y; }
        else {
          const jump = e.fly || e.pushed || e.back, legs = jump ? [[pts[0], pts[pts.length - 1]]] : pts.slice(1).map((p, j) => [pts[j], p]);
          if (!e.pushed && !e.back) a.pose = 'move';
          for (const [p, q] of legs) {
            const d = Math.hypot(q.x - p.x, (q.y - p.y) * SQUASH);
            if (!e.pushed && !e.back && Math.abs(q.x - p.x) > 0.3) a.facing = q.x > p.x ? 1 : -1;
            await tween(jump ? Math.max(170, TIME.fly * d) : TIME.step, (k) => { a.x = lerp(p.x, q.x, k); a.y = lerp(p.y, q.y, k); });
            if (V !== me) return;
          }
          a.pose = 'idle'; a.facing = home; a.last = -1;
        }
      }
      else if (e.e === 'struck' || e.e === 'answered') {
        if (e.through) { hurt(t, e); await pose(t, 'hit', TIME.hit, 1); }
        else {
          const home = a.facing; if (Math.abs(t.x - a.x) > 0.2) a.facing = t.x > a.x ? 1 : -1;
          say(esc(tr(e.e === 'struck' ? '{who} strikes {whom}: {n}' : '{who} answers: {n}', { who: nameOf(e.id), whom: nameOf(e.target), n: fmtNum(e.dmg) })) + (e.fell ? ', <b>' + esc(tr('{n} fell|{n} fell', { n: e.fell })) + '</b>' : ''));
          let back = null;
          await pose(a, 'strike', TIME.strike, 0.5, () => { hurt(t, e); back = pose(t, 'hit', TIME.hit, 1); });
          await back; a.facing = home;
        }
      }
      else if (e.e === 'shot') {
        say(esc(tr('{who} shoots {whom}: {n}', { who: nameOf(e.id), whom: nameOf(e.target), n: fmtNum(e.dmg) })) + (e.fell ? ', <b>' + esc(tr('{n} fell|{n} fell', { n: e.fell })) + '</b>' : ''));
        let fly = null; const all = pose(a, 'shoot', TIME.shoot, 0.45, () => { fly = shot(a, t, UNITS[Battle.byId(V.B, e.id).u].people === 'regency' ? '#b9bcc4' : '#ffc76b'); });
        await all; await fly; if (V !== me) return; hurt(t, e); await pose(t, 'hit', TIME.hit, 1);
      }
      else if (e.e === 'turret') {
        const from = { x: BATTLE.wallColumn + 0.7, y: e.row - 1 };
        say(esc(tr('The turret hits {whom}: {n}', { whom: nameOf(e.target), n: fmtNum(e.dmg) }))); await shot(from, t, '#d5dae8'); if (V !== me) return; hurt(t, e); await pose(t, 'hit', TIME.hit, 1);
      }
      else if (e.e === 'siege') { say(esc(tr(e.part === 'gate' ? (e.left ? 'The beam hits the gate.' : 'The gate is broken!') : e.left ? 'The wall cracks.' : 'A part of the wall falls!'))); await shot({ x: 1, y: 4 }, { x: BATTLE.wallColumn + 0.5, y: e.part === 'gate' ? BATTLE.gateRow : BATTLE.wallParts[e.part][0] }, '#d9a566', 380); }
      else if (e.e === 'marked') float(t || a, tr('Marked'), '#ffd98f');
      else if (e.e === 'cast') { say('<b>' + esc(tr(SPELLS[e.spell].name)) + '</b>: ' + esc(nameOf(e.target))); await castFx(e.spell, t, e.side); }
      else if (e.e === 'effect') {
        if (e.what === 'kindle' || e.what === 'burn' || e.what === 'thorns' || e.what === 'icicle' || e.what === 'mirrored') { hurt(a, e); await pose(a, 'hit', TIME.hit, 1); }
        else if (e.what === 'swing') float(a, tr(e.mode === 'strike' ? 'Swings to strike' : 'Swings to guard'), '#ffd98f');
        else if (EFFECT[e.what]) { if (e.woke) a.n += e.woke; float(a, tr(EFFECT[e.what][0], { n: e.n }), EFFECT[e.what][1]); }
      }
      else if (e.e === 'spirit') { float(a, tr(e.what === 'again' ? 'High spirit: acts again!' : 'Low spirit: hesitates'), e.what === 'again' ? '#ffe6a6' : '#c3c7dc'); await pause(TIME.pause * 3); }
      else if (e.e === 'fell') { await pose(a, 'fall', TIME.fall, 1); a.gone = true; }
      if (V !== me) return;
    }
    if (V.skip) settle();
    await pause(TIME.pause);
    if (V === me) V.busy = false;
  }
  // everything as the rules say it is (after a skip, an undo)
  function settle() { for (const s of V.B.stacks) { const a = V.actors[s.id], p = spot(s); a.x = p.x; a.y = p.y; a.n = s.n; a.gone = s.n <= 0; a.pose = 'idle'; a.last = -1; a.facing = s.side === 'att' ? 1 : -1; } V.dart = null; V.fx = [dart]; V.chainKey = null; }

  // ── the flow ──
  async function main(me) {
    V.fx.push(dart);
    if (V.B.stage === 'deploy') { await deploy(); if (V !== me) return; }
    if (V.first) { await play(V.first); V && (V.first = null); }
    while (V === me && !V.B.result) {
      const s = Battle.active(V.B);
      let a;
      if (human(s.side) && !V.auto) { a = await ask(s); if (V !== me) return; if (!a) continue; if (V.undo > 0) { V.history.push(deepCopy(V.B)); if (V.history.length > 30) V.history.shift(); } }
      else a = BattleAI.choose(V.B);
      V.pick = null; V.mode = null; card(); buttons();
      const ev = Battle.act(V.B, a);
      if (ev[0] && ev[0].e === 'refused') { say(esc(tr(ev[0].why, ev[0].params))); if (!human(s.side) || V.auto) Battle.act(V.B, { t: 'defend' }); continue; }
      await play(ev);
    }
    if (V === me) summary();
  }
  // waits for the player's decision about the stack s
  function ask(s) {
    return new Promise((done) => {
      const B = V.B, R = Battle.reach(B, s), foes = Battle.alive(B, Battle.other(s.side));
      const places = {};            // target → the hexes it can be struck from
      for (const e of foes) { const l = []; for (let h = 0; h < Hex.N; h++) if (R.d[h] >= 0 && Battle.gap(s, e, h) === 1) l.push(h); if (l.length) places[e.id] = l; }
      const shoot = Battle.canShoot(B, s);
      V.waiting = {
        s, R, places, shoot, done: (a) => { V.waiting = null; V.pick = null; V.mode = null; hint(); card(); done(a); },
        targets() { return V.mode ? Battle.alive(B).filter((t) => (V.mode.t === 'spell' ? Battle.canCast(B, s.side, V.mode.id, t) : Battle.canUse(B, s, V.mode.id, t)).ok).map((t) => t.id) : foes.filter((e) => shoot || places[e.id]).map((e) => e.id); }
      };
      say('<b>' + esc(where()) + '</b> · ' + esc(tr('{who}: your move', { who: tr(UNITS[s.u].name) })) + (taught() ? '' : '<br>' + esc(tr('Choose an enemy to strike, or a light place to walk to.'))));
      buttons();
    });
  }
  function deploy() {
    return new Promise((done) => {
      const side = mySide(), mine = Battle.alive(V.B, side);
      if (!V.B.sides[side].columns) { Battle.act(V.B, { t: 'ready' }); return done(); }
      const set = (s) => { V.deploying = { s, hexes: s ? Battle.deployHexes(V.B, s) : [...new Set(mine.flatMap((x) => Battle.deployHexes(V.B, x)))], tap(h, hit) {
        if (V.deploying.s && h >= 0 && V.deploying.hexes.includes(h) && h !== V.deploying.s.h) { Battle.act(V.B, { t: 'deploy', id: V.deploying.s.id, to: Hex.at(h) }); settle(); return set(null); }
        set(hit && hit.side === side ? hit : null);
      }, go() { V.deploying = null; const ev = Battle.act(V.B, { t: 'ready' }); hint(); play(ev).then(done); } }; };
      set(null);
      say('<b>' + esc(tr('Tactics')) + '</b>');
      hint(tr('Tap a stack, then its new place.'), [['fight', tr('Begin'), () => V.deploying.go()]]);
    });
  }

  // ── what the player points at ──
  function hexAt(x, y) {
    let best = -1, d = 1e9;
    for (let h = 0; h < Hex.N; h++) { const m = mid(h), dx = (x - X(m.x)) / V.w, dy = (y - Y(m.y)) / V.w / SQUASH * 0.87, k = dx * dx + dy * dy; if (k < d) { d = k; best = h; } }
    return d < 0.42 ? best : -1;
  }
  // the stack under the point: the one that stands on the hex, else the one whose body is there
  function stackAt(x, y, h) {
    const live = Battle.alive(V.B), on = live.find((s) => h >= 0 && Battle.cells(s).includes(h));
    if (on) return on;
    const hits = live.filter((s) => { const a = V.actors[s.id], U = UNIT_ART[s.u], k = V.w * 0.77 / 100, top = Y(a.y) - (U.h + (U.fly || 0) * 0.6) * k * 0.82; return Math.abs(x - X(a.x)) < V.w * (UNITS[s.u].wide ? 0.8 : 0.3) && y > top && y < Y(a.y); });
    return hits.sort((p, q) => V.actors[q.id].y - V.actors[p.id].y)[0] || null;
  }
  // what a tap at the point would mean: { a: the action, s, target?, from?, sides? } or null
  function meaning(x, y) {
    const w = V.waiting; if (!w) return null;
    const h = hexAt(x, y), t = stackAt(x, y, h), s = w.s;
    if (V.mode) return t && w.targets().includes(t.id) ? { s, target: t.id, a: { t: V.mode.t, id: V.mode.id, target: t.id } } : null;
    // a side of the chosen target, tapped on the ground
    if (!t && V.pick && V.pick.sides && V.pick.sides.includes(h) && V.pick.touch) return strikeFrom(s, V.pick.target, h, V.pick.sides);
    if (t && t.side !== s.side) {
      if (w.shoot) return { s, target: t.id, a: { t: 'shoot', target: t.id } };
      const sides = w.places[t.id]; if (!sides) return { s, far: t.id };
      const c = V.actors[t.id], ang = Math.atan2((y + V.w * 0.25 - Y(c.y)) / SQUASH, x - X(c.x));
      let best = sides[0], most = -9;
      for (const q of sides) { const p = spot(s, q), g = Math.atan2(p.y - c.y, p.x - c.x), v = Math.cos(g - ang) - 0.002 * w.R.d[q]; if (v > most) { most = v; best = q; } }
      return strikeFrom(s, t.id, best, sides);
    }
    if (h >= 0 && w.R.d[h] > 0 && !t) return { s, from: h, a: { t: 'move', to: Hex.at(h) } };
    // a wide creature may be led to the place by its other half
    if (h >= 0 && !t && UNITS[s.u].wide) for (const m of Hex.near(h)) if (w.R.d[m] > 0 && Battle.cells(s, m).includes(h)) return { s, from: m, a: { t: 'move', to: Hex.at(m) } };
    return null;
  }
  const strikeFrom = (s, target, h, sides) => ({ s, target, from: h, sides, a: { t: 'strike', target, from: Hex.at(h) } });
  const same = (p, q) => p && q && JSON.stringify(p.a) === JSON.stringify(q.a);

  function show(p, touch) {
    if (p && touch) p.touch = true;
    if (V.pick === p || (same(V.pick, p) && !touch)) return;
    V.pick = p && p.a ? p : null; card();
  }
  function tap(x, y, touch) {
    if (V.deploying) { const h = hexAt(x, y); V.deploying.tap(h, stackAt(x, y, h)); return; }
    if (!V.waiting) return;
    const p = meaning(x, y);
    if (p && p.far) { say(esc(tr('Too far: this stack goes {n} hexes.', { n: Battle.speed(V.B, p.s) }))); show(null); return; }
    if (!p) { show(null); return; }
    // on touch a second tap on the same target or place does it; another side of the target is chosen on the ground beside it
    const again = V.pick && (same(V.pick, p) || (V.pick.target && V.pick.target === p.target && stackAt(x, y, hexAt(x, y))));
    if (!touch || again) V.waiting.done((touch && V.pick ? V.pick : p).a);
    else show(p, true);
  }

  // the forecast beside the target
  const range = (a, b) => (a === b ? fmtNum(a) : fmtNum(a) + '–' + fmtNum(b));
  function card() {
    const p = V.pick, el = V.cast;
    if (!p || !p.target) { el.hidden = true; return; }
    const B = V.B, f = Battle.forecast(B, p.a), t = Battle.byId(B, p.target);
    if (!f) { el.hidden = true; return; }
    let html = '<div class="who">' + esc(p.a.t === 'spell' ? tr(SPELLS[p.a.id].name) : p.a.t === 'ability' ? tr(ABILITIES[p.a.id].name) : tr(UNITS[p.s.u].name)) + ' · ' + esc(tr(UNITS[t.u].name)) + ' ×' + fmtStack(t.n) + '</div>';
    if (f.max !== undefined) {
      html += '<div class="hit">' + esc(tr('{n} damage', { n: range(f.min, f.max) })) + '</div><div>' + esc(f.fallMax ? tr('{n} will fall', { n: range(f.fallMin, f.fallMax) }) : tr('Nobody will fall')) + '</div>';
      if (f.also) html += '<div>' + esc(tr('Behind it: {n}', { n: range(f.also.min, f.also.max) })) + '</div>';
      if (p.a.t === 'strike') html += f.answer ? '<div class="back">' + esc(tr('Answer: {n}', { n: range(f.answer.min, f.answer.max) }) + (f.answer.fallMax ? ', ' + tr('{n} will fall', { n: range(f.answer.fallMin, f.answer.fallMax) }) : '')) + '</div>' : '<div class="none">' + esc(tr('No answer')) + '</div>';
      if (f.thorns) html += '<div class="back">' + esc(tr('Thorns: {n}', { n: range(f.thorns.min, f.thorns.max) }) + (f.thorns.fallMax ? ', ' + tr('{n} will fall', { n: range(f.thorns.fallMin, f.thorns.fallMax) }) : '')) + '</div>';
      if (f.mirror) html += '<div class="back">' + esc(tr('Mirror Wound: {n}', { n: range(f.mirror.min, f.mirror.max) }) + (f.mirror.fallMax ? ', ' + tr('{n} will fall', { n: range(f.mirror.fallMin, f.mirror.fallMax) }) : '')) + '</div>';
      if (f.mods.length) html += '<div class="mods">' + f.mods.map((m) => esc(tr(m[0])) + ' ' + (m[1] > 0 ? '+' : '−') + Math.abs(m[1]) + ' %').join(' · ') + '</div>';
    } else if (f.heal !== undefined) html += '<div class="hit">' + esc(tr('Mends {n}', { n: fmtNum(f.heal) })) + '</div><div>' + esc(f.wake ? tr('{n} will wake', { n: f.wake }) : '') + '</div>';
    else html += '<div>' + esc(spellText(p.a.id, p.s.side)) + '</div>';
    if (p.touch) html += '<div class="go">' + esc(tr('Tap again to do it')) + '</div>';
    el.innerHTML = html; el.hidden = false;
    const a = V.actors[t.id], w = el.offsetWidth, h = el.offsetHeight, right = X(a.x) < V.W * 0.55;
    if (V.small) {                 // a phone: the corner of the field where it hides the fewest stacks, never the two who fight
      let best = null;
      for (const x of [68, V.W - w - 102]) for (const y of [34, V.H - h - 6]) {
        let n = 0;
        for (const s of B.stacks) { const q = V.actors[s.id]; if (!q || q.gone) continue; const sx = X(q.x), sy = Y(q.y), r = V.w * 0.45; if (sx + r > x && sx - r < x + w && sy + r > y && sy - V.w * 1.2 < y + h) n += s === t ? 20 : s === p.s ? 10 : 1; }
        if (!best || n < best.n) best = { n, x, y };
      }
      el.style.left = best.x + 'px'; el.style.top = best.y + 'px';
      return;
    }
    // beside the target, on the side away from the one who strikes, never over the buttons or the chain
    const x = right ? X(a.x) + V.w * 0.75 : X(a.x) - V.w * 0.75 - w;
    el.style.left = clamp(x, 80, V.W - w - 112) + 'px'; el.style.top = clamp(Y(a.y) - V.w * 1.5, 36, V.H - h - 8) + 'px';
  }
  function spellText(id, side) { const S = SPELLS[id]; return tr(S.text, { n: Battle.spellPower(V.B, side, id), rounds: S.rounds }); }

  // ── buttons and panels ──
  function hint(text, btns = []) {
    V.hint.hidden = !text;
    if (!text) return;
    V.hint.innerHTML = '<span>' + esc(text) + '</span>';
    for (const [ic, label, fn] of btns) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = fn; V.hint.appendChild(b); }
  }
  function mode(m) {
    V.mode = m; V.pick = null; card();
    if (!m) { hint(); buttons(); return; }
    const S = m.t === 'spell' ? SPELLS[m.id] : ABILITIES[m.id]; m.foe = (S.on || S.target) === 'enemy';
    hint(tr(m.foe ? '{name}: choose an enemy stack' : '{name}: choose one of your stacks', { name: tr(S.name) }), [['x', tr('Cancel'), () => mode(null)]]);
    buttons();
  }
  function buttons() {
    const w = V.waiting, B = V.B, s = w && w.s, list = [];
    const add = (id, ic, label, fn, o = {}) => list.push({ id, ic, label, fn, ...o });
    const P = B.sides[mySide()];
    if (!B.result) {
      if (!V.auto && s) {
        if (P.spells.length) add('spells', 'spells', tr('Spells') + ' ' + P.glow, book, { on: V.mode && V.mode.t === 'spell' });
        for (const id of UNITS[s.u].abilities) {
          const A = ABILITIES[id]; if (!A.target && !A.modes) continue;
          const c = Battle.canUse(B, s, id);
          if (A.modes) add(id, 'ability', tr(Battle.swing(B, s) === 'strike' ? 'Swing: strike' : 'Swing: guard'), () => w.done({ t: 'ability', id, mode: Battle.swing(B, s) === 'strike' ? 'guard' : 'strike' }), { off: !c.ok && c });
          else add(id, 'ability', tr(A.name), () => mode({ t: 'ability', id }), { off: !c.ok && c, on: V.mode && V.mode.id === id });
        }
        const c = Battle.check(B, { t: 'wait' });
        add('wait', 'wait', tr('Wait'), () => w.done({ t: 'wait' }), { off: !c.ok && c }); add('defend', 'defend', tr('Defend'), () => w.done({ t: 'defend' }));
      }
      add('auto', 'auto', tr(V.auto ? 'Stop auto' : 'Auto'), auto, { on: V.auto });
      if (V.auto) add('end', 'end', tr('To the end'), () => { V.skip = true; for (const t of V.tweens) t.ms = 1; });
      if (V.undo > 0 && V.history.length && s) add('undo', 'undo', tr('Undo'), undo, { half: true });
      add('speed', null, '×' + V.speed, () => { V.speed = BATTLE_SPEEDS[(BATTLE_SPEEDS.indexOf(V.speed) + 1) % BATTLE_SPEEDS.length]; Settings.set('battleSpeed', V.speed); buttons(); }, { half: true, title: tr('Speed') });
      if (s && !V.auto) add('flee', 'flee', tr('Retreat'), flee, { half: !(V.undo > 0 && V.history.length) });
    }
    V.acts.innerHTML = '';
    for (const b of list) {
      const el = document.createElement('button'); el.type = 'button'; el.dataset.id = b.id; el.className = (b.half ? 'half ' : '') + (b.on ? 'on' : '');
      el.innerHTML = (b.ic ? icon(b.ic) : '') + (b.half && b.ic ? '' : '<span>' + esc(b.label) + '</span>'); el.title = b.title || b.label; el.setAttribute('aria-label', b.title || b.label);
      if (b.off) { el.setAttribute('aria-disabled', 'true'); el.onclick = () => say(esc(tr(b.off.why, b.off.params))); } else el.onclick = b.fn;
      V.acts.appendChild(el);
    }
  }
  function auto() { V.auto = !V.auto; if (V.auto && V.waiting) V.waiting.done(null); buttons(); }
  function undo() {
    if (!V.history.length || !V.waiting) return;
    const old = V.history.pop(), B = V.B; V.undo--;
    for (const k of Object.keys(B)) delete B[k];
    Object.assign(B, old); settle(); say(esc(tr('One step back.'))); V.waiting.done(null);
  }
  function panel(html, foot) {
    V.over.innerHTML = '<div class="veil"><div class="panel" role="dialog" aria-modal="true">' + html + '<div class="foot"></div></div></div>';
    const f = V.over.querySelector('.foot');
    for (const [label, fn, safe] of foot) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (safe) b.dataset.safe = '1'; b.onclick = fn; f.appendChild(b); }
    V.over.querySelector('.veil').addEventListener('pointerdown', (e) => { if (e.target === e.currentTarget && !V.B.result) shut(); });
    return V.over.querySelector('.panel');
  }
  function shut() { V.over.innerHTML = ''; }
  function book() {
    if (!V.waiting) return;
    const B = V.B, side = V.waiting.s.side, P = B.sides[side];
    const ids = P.spells.slice().sort((a, b) => (Battle.canCast(B, side, b).ok ? 1 : 0) - (Battle.canCast(B, side, a).ok ? 1 : 0));
    const el = panel('<h2>' + esc(tr('Spells')) + ' · ' + esc(tr('{n} glow', { n: P.glow })) + '</h2><div class="spells">' + ids.map((id) => {
      const S = SPELLS[id], c = Battle.canCast(B, side, id);
      return '<button type="button" class="school-' + S.school + '" data-spell="' + id + '"' + (c.ok ? '' : ' aria-disabled="true"') + '><span class="top"><span>' + esc(tr(S.name)) + '</span><span>' + Battle.glowCost(B, side, id) + '</span></span><small>' + esc(spellText(id, side)) + '</small>' + (c.ok ? '' : '<small class="why">' + esc(tr(c.why, c.params)) + '</small>') + '</button>';
    }).join('') + '</div>', [[tr('Close'), shut, true]]);
    el.classList.add('book');
    el.querySelectorAll('[data-spell]').forEach((b) => { b.onclick = () => { if (b.getAttribute('aria-disabled')) return; shut(); mode({ t: 'spell', id: b.dataset.spell }); }; });
  }
  function flee() { panel('<h2>' + esc(tr('Leave the field?')) + '</h2><p>' + esc(tr('The hero gets away with the artifacts. The army is lost.')) + '</p>', [[tr('Stay'), shut, true], [tr('Retreat'), () => { shut(); if (V.waiting) V.waiting.done({ t: 'retreat' }); }]]); }
  function portrait(cv, u, w, h) { const k = Math.min(2, window.devicePixelRatio || 1), U = UNIT_ART[u], z = Math.min(h * 0.92 / (U.h + (U.fly || 0)), w * 0.92 / U.w); cv.width = w * k; cv.height = h * k; const c = cv.getContext('2d'); c.scale(k, k); c.translate(w / 2, h * 0.96); Art.unit(c, u, { size: z * 100, t: 0.5 }); }
  // the card of a creature: figures first, then what it can do and what lies on it
  function about(s) {
    const B = V.B, U = UNITS[s.u], cell = (k, v) => '<dt>' + esc(tr(k)) + '</dt><dd>' + v + '</dd>';
    const able = U.abilities.map((id) => { const A = ABILITIES[id]; return '<p class="able"><b>' + esc(tr(A.name)) + '.</b> ' + esc(tr(A.text, { n: A.pct ? Math.round(A.n * 100) + ' %' : A.n, max: A.max, per: A.per, rounds: A.rounds })) + '</p>'; }).join('');
    const el = panel('<h2>' + esc(tr(U.name)) + ' ×' + fmtNum(s.n) + '</h2><div class="card"><canvas></canvas><div><dl>' + cell('Attack', Battle.attack(B, s)) + cell('Defence', Battle.defence(B, s)) + cell('Damage', U.min + '–' + U.max) + cell('Health', s.hp + ' / ' + Battle.maxHp(s)) +
      cell('Speed', Battle.speed(B, s)) + cell('Spirit', (Battle.spirit(B, s) > 0 ? '+' : '') + fmtNum(Battle.spirit(B, s))) + (U.shots ? cell('Shots', s.shots) : '') + cell('Answer', esc(tr(s.answered || s.fx.seal === B.round ? 'used' : 'ready'))) + '</dl>' + (U.fly ? '<p class="able">' + esc(tr('Flies over everything.')) + '</p>' : '') + able + '</div></div>', [[tr('Close'), shut, true]]);
    portrait(el.querySelector('canvas'), s.u, 130, 150);
  }
  function summary() {
    const R = V.B.result, side = mySide(), won = R.winner === side, foe = Battle.other(side); V.busy = false; buttons(); V.cast.hidden = true; hint();
    const list = (x) => (R.lost[x].length ? R.lost[x].map((l) => '<div class="row"><canvas data-u="' + l.u + '"></canvas><span>' + esc(tr(UNITS[l.u].name)) + '</span><b>−' + fmtNum(l.n) + '</b></div>').join('') : '<div class="row">' + esc(tr('No losses')) + '</div>');
    const title = R.fled === side ? 'You left the field' : R.why === 'long' ? (won ? 'They gave up' : 'Your army is too tired to go on') : won ? 'The field is yours' : 'The field is lost';
    const el = panel('<h2>' + esc(tr(title)) + '</h2><div class="losses"><div><h3>' + esc(tr('Your losses')) + '</h3>' + list(side) + '</div><div><h3>' + esc(tr('Their losses')) + '</h3>' + list(foe) + '</div></div>', [[tr('Continue'), () => { const f = V.onDone; close(); if (f) f(R); }, true]]);
    el.querySelectorAll('canvas[data-u]').forEach((cv) => portrait(cv, cv.dataset.u, 44, 40));
  }

  // ── input ──
  function listen() {
    const on = (el, type, fn, o) => { el.addEventListener(type, fn, o); V.off.push(() => el.removeEventListener(type, fn, o)); };
    let down = null, timer = 0;
    on(V.cv, 'pointerdown', (e) => {
      if (e.button === 2) return;
      down = { x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse', long: false };
      clearTimeout(timer);
      if (down.touch) timer = setTimeout(() => { if (!V || !down) return; const s = stackAt(down.x, down.y, hexAt(down.x, down.y)); if (s) { down.long = true; about(s); } }, 480);
    });
    on(V.cv, 'pointermove', (e) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 14) clearTimeout(timer);
      if (e.pointerType === 'mouse' && V.waiting) { const p = meaning(e.clientX, e.clientY); show(p && p.a ? p : null, false); V.cv.style.cursor = p && p.a ? 'pointer' : 'default'; }
    });
    on(V.cv, 'pointerup', (e) => { clearTimeout(timer); const d = down; down = null; if (d && !d.long && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 14) tap(e.clientX, e.clientY, d.touch); });
    on(V.cv, 'pointercancel', () => { clearTimeout(timer); down = null; });
    on(V.cv, 'pointerleave', (e) => { if (e.pointerType === 'mouse') show(null, false); });
    on(V.cv, 'contextmenu', (e) => { e.preventDefault(); const s = stackAt(e.clientX, e.clientY, hexAt(e.clientX, e.clientY)); if (s) about(s); });
    on(V.turns, 'pointermove', (e) => { const x = V.chain && V.chain[Math.floor(e.offsetY / V.chainRow)]; V.hover = x ? x.id : null; });
    on(V.turns, 'pointerleave', () => { V.hover = null; });
    on(V.turns, 'click', (e) => { const x = V.chain && V.chain[Math.floor(e.offsetY / V.chainRow)]; if (x) about(Battle.byId(V.B, x.id)); });
    on(window, 'resize', size);
    on(document, 'visibilitychange', () => { if (!V) return; cancelAnimationFrame(V.raf); if (!document.hidden) back(); });
    on(window, 'pageshow', () => { if (V && !document.hidden) { cancelAnimationFrame(V.raf); back(); } });
    on(window, 'keydown', keys);
  }
  // the page is seen again (docs/mobile.md): a phone may have taken the canvases away, so new ones come in their places
  function back() {
    const lost = (cv) => { const c = cv.getContext('2d'); return !c || (c.isContextLost && c.isContextLost()); };
    if (lost(V.cv) || lost(V.turns)) {
      for (const f of V.off) f();
      V.off = [];
      for (const k of ['cv', 'turns']) { const n = V[k].cloneNode(false); V[k].replaceWith(n); V[k] = n; }
      listen();
    }
    for (const id in V.actors) { V.actors[id].cv = document.createElement('canvas'); V.actors[id].last = -1; }
    size(); frame();
  }
  function keys(e) {
    if (!V) return;
    const safe = V.over.querySelector('[data-safe]');
    if (safe) { if (e.key === ' ' || e.key === 'Enter' || (e.key === 'Escape' && !V.B.result)) { e.preventDefault(); safe.click(); } return; }
    // the cheat of SPEC.md: the battle is won, the run sets no records
    if (e.altKey && e.code === 'KeyW') { e.preventDefault(); if (typeof G !== 'undefined' && G) G.cheated = true; for (const s of Battle.alive(V.B, Battle.other(mySide()))) { s.n = 0; V.actors[s.id].gone = true; } say('<b>' + esc(tr('Cheat: the battle is won')) + '</b>'); if (V.waiting) V.waiting.done({ t: 'defend' }); return; }
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') { if (V.mode) mode(null); else show(null); return; }
    const b = { KeyW: 'wait', KeyD: 'defend', KeyS: 'spells', KeyA: 'auto', KeyU: 'undo' }[e.code], el = b && V.acts.querySelector('[data-id="' + b + '"]');
    if (el) el.click();
  }
  return { open, close, get state() { return V; }, spot: (id) => { const a = V.actors[id]; return { x: X(a.x), y: Y(a.y) }; }, hex: (q, r) => { const m = mid(Hex.i(q, r)); return { x: X(m.x), y: Y(m.y) }; } };
})();
