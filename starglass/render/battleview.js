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
  const SQUASH = [0.641, 0.78];     // height of a row of hexes over the width of a hex: as much as the screen has room for (the field is seen from above at a slant)
  const TALL = 110, SOFTER = 0.62;  // a creature taller than TALL (in 1/100 of its size) grows only so much for the rest: a giant is the tallest, but hides nobody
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
      actors: {}, fx: [], tweens: [], mode: null, pick: null, hover: null, under: null, fore: null, plates: [], waiting: null, busy: false, t0: performance.now(), raf: 0, scene: null, off: []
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
    V.scene.free();
    V.root.innerHTML = ''; V.root.hidden = true; V.closed = true; V = null;
  }
  const human = (side) => V.B.sides[side].side === 'you';
  const mySide = () => (human('att') ? 'att' : 'def');
  // a creature on the screen: where it is drawn, how many it shows, its pose and its own small canvas
  function actor(s) { const p = spot(s); return { id: s.id, x: p.x, y: p.y, n: s.n, gone: s.n <= 0, pose: 'idle', t: 0, since: 0, facing: s.side === 'att' ? 1 : -1, cv: document.createElement('canvas'), last: -1, box: null, px: 0, py: 0 }; }
  // the middle of a stack in hexes: x in widths, y in rows
  function mid(h) { const p = Hex.at(h); return { x: p.q + 0.5 + (p.r & 1) * 0.5, y: p.r }; }
  function spot(s, h = s.h) { const c = Battle.cells(s, h).map(mid); return { x: c.reduce((v, p) => v + p.x, 0) / c.length, y: c[0].y }; }

  // ── the picture ──
  function size() {
    const W = window.innerWidth, H = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1), small = H <= 480;
    // the field lies between the chain of turns and the actions, wherever the cut-out of a phone pushes them (battle.css)
    const L = V.turns.offsetLeft + V.turns.offsetWidth + (small ? 4 : 10), R = W - V.acts.offsetLeft + (small ? 6 : 12);
    const w = Math.min((W - L - R) / (FIELD_W + 0.7), (H - (small ? 4 : 30)) / (SQUASH[0] * (FIELD_H - 1) + 2.35));
    const over = w * (small ? 1.2 : 1.6), below = w * (small ? 0.5 : 0.62), sq = clamp((H - over - below) / (w * (FIELD_H - 1)), SQUASH[0], SQUASH[1]), tall = sq * w * (FIELD_H - 1);
    V.W = W; V.H = H; V.L = L; V.R = R; V.dpr = dpr; V.w = w; V.sq = sq; V.small = small;
    V.x0 = L + (W - L - R - w * (FIELD_W + 0.5)) / 2; V.y0 = H - below - tall - Math.max(0, (H - tall - over - below) * 0.35);
    V.cv.width = Math.round(W * dpr); V.cv.height = Math.round(H * dpr);
    if (V.scene) V.scene.free();
    V.scene = Battlefield.scene(V.B, { W, H, dpr, w, sq, x0: V.x0, yTop: V.y0, yBottom: V.y0 + tall, lit: { att: human('att'), def: human('def') } });
    for (const id in V.actors) { V.actors[id].last = -1; V.actors[id].box = null; }
    V.laid = '';
    V.turns.width = 0;
    if (V.pick) card();
  }
  const X = (x) => V.x0 + x * V.w, Y = (y) => V.y0 + y * V.w * V.sq;
  function hexPath(c, h, k = 1) {
    const m = mid(h), x = X(m.x), y = Y(m.y), a = V.w * 0.5 * k, b = V.w * V.sq * 0.667 * k;
    c.beginPath(); c.moveTo(x, y - b); c.lineTo(x + a, y - b / 2); c.lineTo(x + a, y + b / 2); c.lineTo(x, y + b); c.lineTo(x - a, y + b / 2); c.lineTo(x - a, y - b / 2); c.closePath();
  }
  // the size of a creature: the side of 100 of its units. A tall one is drawn smaller, so that the one behind it stays in sight
  function bodySize(u) { const h = UNIT_ART[u].h; return V.w * (UNITS[u].wide ? 0.94 : 0.8) * (V.small ? 0.94 : 1) * (h > TALL ? (TALL + (h - TALL) * SOFTER) / h : 1); }
  const FOOT = 0.12;                // the feet stand so much below the middle of the hex, in widths
  // the small canvas of a creature: how far it reaches from the feet, in widths of a hex. Poses that swing or fall need more room
  function room(u, pose) {
    const U = UNIT_ART[u], k = bodySize(u) / V.w / 100, wide = pose === 'idle' || pose === 'move' ? U.w * 0.8 + 45 : Math.max(U.w * 0.8 + 45, U.h * 1.2 + 25), up = U.h + (U.fly || 0) + (pose === 'idle' || pose === 'move' ? 34 : 70);
    return { x: -wide * k, y: -up * k, w: 2 * wide * k, h: (up + (pose === 'fall' ? U.w * 0.5 + 14 : 34)) * k };
  }
  // the hand of the map over a creature: brush marks, light from the upper left, the air of the phase; then a thin rim that parts it from what is behind
  const AIR = { dusk: 'rgba(72,64,142,.15)', dawn: 'rgba(214,136,140,.1)', noon: 'rgba(255,240,206,.06)', eclipse: 'rgba(42,36,108,.24)', under: 'rgba(40,58,132,.2)' };
  let marksPic = null, scratch = null;
  function brushed() {
    if (marksPic) return marksPic;
    marksPic = document.createElement('canvas'); marksPic.width = marksPic.height = 256; const c = marksPic.getContext('2d'); c.lineCap = 'round'; Brush.start(77);
    for (let i = 0; i < 900; i++) { const x = Brush.rnd(-10, 256), y = Brush.rnd(-10, 256), a = 1.2 + Brush.rnd(-0.5, 0.5), l = Brush.rnd(6, 20); c.strokeStyle = Brush.css(Brush.rnd() < 0.5 ? Brush.WARM : Brush.NIGHT, Brush.rnd(0.03, 0.11)); c.lineWidth = Brush.rnd(3, 9); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    return marksPic;
  }
  function finish(c, w, h, mine) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop';
    const m = brushed(); c.drawImage(m, 0, 0, 256, Math.min(256, 256 * h / w), 0, 0, w, h);
    const g = c.createLinearGradient(w * 0.2, h * 0.1, w * 0.75, h); g.addColorStop(0, 'rgba(255,238,206,.16)'); g.addColorStop(0.45, 'rgba(255,238,206,0)'); g.addColorStop(1, 'rgba(34,30,82,.34)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = AIR[V.B.terrain === 'under' ? 'under' : V.B.phase] || AIR.dusk; c.fillRect(0, 0, w, h);
    if (!scratch) scratch = document.createElement('canvas'); if (scratch.width < w || scratch.height < h) { scratch.width = Math.max(w, scratch.width); scratch.height = Math.max(h, scratch.height); }
    const q = scratch.getContext('2d'); q.globalCompositeOperation = 'copy'; q.drawImage(c.canvas, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = mine ? '#ffe3ae' : '#c3cbf2'; q.fillRect(0, 0, w, h);
    const o = V.dpr * (V.small ? 1 : 1.3); c.globalCompositeOperation = 'destination-over'; c.globalAlpha = mine ? 0.5 : 0.45; for (const [x, y] of [[-o, 0], [o, 0], [0, -o], [0, o]]) c.drawImage(scratch, 0, 0, w, h, x, y, w, h);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  // a still creature is drawn again about 11 times a second, never more than a few in one frame; one that moves on every frame
  function sprite(a, s, now) {
    const still = a.pose === 'idle';
    if (a.last >= 0 && still && a.box && (now - a.last < 90 || V.drawn >= 2)) return;
    if (still) V.drawn++;
    const b = a.box = room(s.u, a.pose), w = Math.round(b.w * V.w * V.dpr), h = Math.round(b.h * V.w * V.dpr), cv = a.cv, c = cv.getContext('2d');
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } else { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); }
    c.setTransform(1, 0, 0, 1, -b.x * V.w * V.dpr, -b.y * V.w * V.dpr);
    Art.unit(c, s.u, { pose: a.pose, t: still || a.pose === 'move' ? (now - V.t0) / 1000 + s.slot * 0.7 : a.t, size: bodySize(s.u) * V.dpr, facing: a.facing, bare: true });
    finish(c, w, h, human(s.side));
    a.last = now;
  }
  const paste = (c, a) => { const b = a.box; if (b) c.drawImage(a.cv, X(a.x) + b.x * V.w, Y(a.y) + (FOOT + b.y) * V.w, b.w * V.w, b.h * V.w); };
  // soft round spots, painted once: the shade under a creature, light on the ground
  const spots = {};
  function spotPic(col) {
    if (spots[col]) return spots[col];
    const p = spots[col] = document.createElement('canvas'); p.width = p.height = 96; const c = p.getContext('2d'), g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, 'rgba(' + col + ',1)'); g.addColorStop(0.55, 'rgba(' + col + ',.62)'); g.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = g; c.fillRect(0, 0, 96, 96); return p;
  }
  function soft(c, x, y, rx, ry, col, alpha) { c.globalAlpha = alpha; c.drawImage(spotPic(col), x - rx, y - ry, rx * 2, ry * 2); c.globalAlpha = 1; }
  // where a stack stands: a pool of lamplight under the player's, a cold one with a red breath under the others, and the shade of the body
  function stand(c, s, a) {
    const U = UNIT_ART[s.u], k = bodySize(s.u) / 100, x = X(a.x), y = Y(a.y) + V.w * FOOT, f = a.pose === 'fall' ? 1 - a.t : 1, rx = Math.max(V.w * 0.56, U.w * k * 0.68), fly = U.fly ? 0.72 : 1;
    if (human(s.side)) soft(c, x, y, rx * 1.25, rx * 0.62, '255,190,104', 0.62 * f); else { soft(c, x, y, rx * 1.25, rx * 0.62, '74,34,82', 0.36 * f); soft(c, x, y, rx, rx * 0.46, '186,62,78', 0.42 * f); }
    soft(c, x + V.w * 0.04, y, U.w * k * 0.56 * fly, U.w * k * 0.17 * fly, '24,20,58', 0.62 * f);
  }

  function frame() {
    if (!V) return;
    V.raf = requestAnimationFrame(frame);
    const now = performance.now(), c = V.cv.getContext('2d');
    for (const t of V.tweens.slice()) { const k = V.skip ? 1 : clamp((now - t.from) / t.ms, 0, 1); t.fn(k); if (k >= 1) { V.tweens.splice(V.tweens.indexOf(t), 1); t.done(); } }
    if (!V) return;
    c.setTransform(1, 0, 0, 1, 0, 0); V.scene.draw(c, now); c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    const list = [], B = V.B, S = V.scene, lit = human('def'), live = B.stacks.filter((s) => !V.actors[s.id].gone), T = (now - V.t0) / 1000;
    for (const s of live) stand(c, s, V.actors[s.id]);
    marks(c, now);
    const stands = (x, y, fn) => list.push({ y, draw() { c.translate(X(x), Y(y)); fn(); c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); } });
    for (const o of B.obstacles) { const m = mid(o.h); stands(m.x, m.y, () => Battlefield.obstacle(c, S, B, o)); }
    if (B.castle) {
      const C = V.castle || B.castle, col = BATTLE.wallColumn, x = col + 0.75;      // straight, between its even and its odd hexes
      for (let r = 0; r < FIELD_H; r++) {
        const h = Hex.i(col, r), part = Battle.wallAt(B, h), full = part === 'gate' ? BATTLE.gateHits[C.level] : BATTLE.wallHits[C.level], left = (part === 'gate' ? C.gate : C.walls[part]) / full;
        const tower = left > 0 && BATTLE.turretRows[C.level].includes(r) && r !== BATTLE.gateRow;
        stands(x, r, () => { if (part === 'gate') Battlefield.gate(c, S, left, lit); else { Battlefield.wall(c, S, r, left, lit, r === BATTLE.gateRow + 1); if (tower) Battlefield.turret(c, S, lit); } });
      }
    }
    V.drawn = 0;
    for (const s of live.slice().sort((p, q) => V.actors[p.id].last - V.actors[q.id].last)) sprite(V.actors[s.id], s, now);      // the one that waited longest first
    for (const s of live) { const a = V.actors[s.id]; list.push({ y: a.y + 0.03 + (a.pose === 'strike' ? 0.05 : 0), draw() { paste(c, a); } }); }
    if (V.pick && V.pick.from !== undefined && V.pick.from !== V.pick.s.h && !V.busy) {      // where it would stand
      const s = V.pick.s, p = spot(s, V.pick.from), a = V.actors[s.id];
      list.push({ y: p.y, draw() { if (!a.box) return; c.globalAlpha = 0.5; paste(c, { cv: a.cv, box: a.box, x: p.x, y: p.y }); c.globalAlpha = 1; } });
    }
    list.sort((p, q) => p.y - q.y);
    for (const o of list) o.draw();
    // whom the player points at or asks about is seen whole, whoever stands in front
    const act = V.waiting && V.waiting.s.id, first = V.pick && V.pick.target ? V.pick.target : V.hover || V.under || act;
    if (first && V.actors[first] && !V.actors[first].gone && V.actors[first].box) paste(c, V.actors[first]);
    place(live);
    for (const s of live) badge(c, s, V.actors[s.id]);       // the counts last: nobody stands in front of them
    if (V.pick && V.fore && !V.busy) chips(c);
    for (const f of V.fx) f(c, now);
    chain(now);
    if (S.busy) S.work(V.tweens.length ? PAINT_MS_BUSY : PAINT_MS_IDLE);
  }
  // ── the counts: each lies at the feet of its own stack, moved aside where another count or another body is ──
  function textWidth(text) { const w = V.widths || (V.widths = {}); if (w[text]) return w[text]; const c = V.cv.getContext('2d'); c.font = '700 100px system-ui, sans-serif'; return w[text] = c.measureText(text).width / 100; }
  function place(live) {
    const key = live.map((s) => { const a = V.actors[s.id]; return s.id + a.x.toFixed(2) + ',' + a.y.toFixed(2) + ':' + a.n; }).join() + V.w;
    if (V.laid !== key) {
      V.laid = key; const k = clamp(V.w / 80, 0.86, 1.1), w = V.w, boxes = live.map((s) => { const a = V.actors[s.id], U = UNIT_ART[s.u], z = bodySize(s.u) / 100, lift = (U.fly || 0) * z; return { id: s.id, s, x: X(a.x), y: Y(a.y) + w * FOOT, half: U.w * z * 0.4, top: U.h * z * 0.8 + lift, lift }; });
      const done = []; V.plates = done;
      for (const b of boxes.slice().sort((p, q) => q.y - p.y || p.x - q.x)) {
        const size = 15 * k, pw = Math.max(24 * k, textWidth(fmtStack(V.actors[b.id].n)) * size + 12 * k), ph = 19 * k, out = b.s.side === 'att' ? -1 : 1; let best = null;
        for (const [dx, dy, far] of [[0, 0.17, 0], [out * 0.2, 0.17, 0.05], [-out * 0.2, 0.17, 0.07], [out * 0.4, 0.12, 0.16], [-out * 0.4, 0.12, 0.2], [out * 0.5, -0.14, 0.34], [-out * 0.5, -0.14, 0.4], [out * 0.5, -0.4, 0.5], [-out * 0.5, -0.4, 0.56], [out * 0.42, -0.72, 0.66], [-out * 0.42, -0.72, 0.72], [out * 0.4, -1, 0.8], [-out * 0.4, -1, 0.86]]) {
          const x = clamp(b.x + dx * w, V.small ? 78 : 92, V.W - (V.small ? 104 : 116)), y = Math.min(b.y + dy * w, V.H - ph / 2 - 7 * k); let cost = far;
          for (const p of done) { const ox = (pw + p.w) / 2 + 2 - Math.abs(x - p.x), oy = (ph + p.h) / 2 + 2 - Math.abs(y - p.y); if (ox > 0 && oy > 0) cost += 3 + ox * oy / (pw * ph); }
          for (const q of boxes) if (q !== b) {
            const ox = Math.min(x + pw / 2, q.x + q.half) - Math.max(x - pw / 2, q.x - q.half), oy = Math.min(y + ph / 2, q.y - q.lift) - Math.max(y - ph / 2, q.y - q.top); if (ox > 0 && oy > 0) cost += (q.y > b.y ? 1.7 : 0.6) * ox * oy / (pw * ph);
            if (Math.hypot(x - q.x, (y - q.y) * 1.3) < Math.hypot(x - b.x, (y - clamp(y, b.y - b.top * 0.9, b.y)) * 1.3) + w * 0.08) cost += 1.5;       // nearer to the feet of another than to its own body: one would read it as his
          }
          if (!best || cost < best.cost) best = { cost, dx: x - b.x, dy: y - b.y, x, y };
        }
        done.push({ id: b.id, x: best.x, y: best.y, w: pw, h: ph, dx: best.dx, dy: best.dy, size });
      }
    }
    for (const p of V.plates) { const a = V.actors[p.id], q = a.set ? 0.25 : 1; a.px += (p.dx - a.px) * q; a.py += (p.dy - a.py) * q; a.set = true; a.plate = p; }
  }
  // the count of a stack: a small lantern plate, warm for the player, grey with a red edge for the Regent
  function badge(c, s, a) {
    if (a.pose === 'fall' || !a.plate) return;
    const mine = human(s.side), text = fmtStack(a.n), k = clamp(V.w / 80, 0.86, 1.1), x = X(a.x) + a.px, y = Y(a.y) + V.w * FOOT + a.py, w = a.plate.w, h = a.plate.h;
    c.font = '700 ' + a.plate.size.toFixed(1) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = mine ? '#f4d9a2' : '#394056'; c.strokeStyle = mine ? '#6b4a1e' : '#c3585c'; c.lineWidth = 1.5;
    c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 6 * k); c.fill(); c.stroke();
    c.fillStyle = mine ? '#33230d' : '#f3e9d6'; c.fillText(text, x, y + 0.5);
    const f = s.fx, dots = [[f.mark, '#ffc76b'], [f.rime || f.static, '#9fdcff'], [f.frost, '#e8f8ff'], [f.dust, '#a493e6'], [f.windUp, '#e8a05c'], [f.burn, '#ff7a3c'], [f.whisper, '#c4a8f4'], [f.ward, '#fff0c0'], [f.blot, '#20223a'], [f.seal === V.B.round, '#c8474d'], [f.defend, '#9fd3a0'], [f.late, '#ffffff'], [f.glacierShield, '#5fa8d8'], [f.overwind, '#ff9a5c'], [f.loosenBolts, '#a58a78'], [f.mirrorWound, '#8f6fe0'], [f.sleep, '#4f4a9c']].filter((d) => d[0]);
    dots.forEach((d, i) => { c.fillStyle = d[1]; c.strokeStyle = 'rgba(19,26,43,0.9)'; c.lineWidth = 1; c.beginPath(); c.arc(x - w / 2 + 5 * k + i * 9 * k, y + h / 2 + 5 * k, 3.4 * k, 0, 7); c.fill(); c.stroke(); });
  }
  // what the blow the player points at would take: a short number beside the count of the target, another beside his own for the answer
  function chips(c) {
    const f = V.fore, p = V.pick, k = clamp(V.w / 80, 0.92, 1.1), one = (id, x, col) => {
      const a = V.actors[id]; if (!a || !a.plate || !x || x.fallMax === undefined) return;
      const text = !x.fallMax ? '0' : '−' + (x.fallMin === x.fallMax ? fmtStack(x.fallMax) : fmtStack(x.fallMin) + '…' + fmtStack(x.fallMax)), size = 15 * k, w = textWidth(text) * size + 14 * k, h = 20 * k, at = X(a.x) + a.px, on = Y(a.y) + V.w * FOOT + a.py, side = (a.plate.w + w) / 2 + 1, rise = (a.plate.h + h) / 2 + 1;
      // to the right of the count, else where it covers no other count
      const free = ([i, j]) => i + w / 2 < V.W - (V.small ? 100 : 108) && i - w / 2 > (V.small ? 66 : 80) && j + h / 2 < V.H && !V.plates.some((q) => q.id !== id && Math.abs(q.x - i) < (q.w + w) / 2 && Math.abs(q.y - j) < (q.h + h) / 2);
      const spots = [[at + side, on], [at - side, on], [at, on - rise], [at, on + rise]], [px, py] = spots.find(free) || spots[2];
      c.fillStyle = col; c.strokeStyle = '#fff0d2'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(px - w / 2, py - h / 2, w, h, 7 * k); c.fill(); c.stroke();
      c.font = '700 ' + size.toFixed(1) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff6e4'; c.fillText(text, px, py + 0.5);
    };
    one(p.target, f, '#a5323c'); if (p.a.t === 'strike' && f.answer) one(p.s.id, f.answer, '#7d4a24');
  }
  // the ground under the stacks: a soft glow where the active one can go, rings under targets
  function marks(c, now) {
    const s = V.waiting && V.waiting.s, beat = 0.5 + 0.5 * Math.sin(now / 420);
    const disc = (h, col, alpha, k = 1) => { const m = mid(h), r = V.w * 0.62 * k; soft(c, X(m.x), Y(m.y), r, r * V.sq * 1.1, col, alpha); };
    const ring = (st, col, alpha, w = 2.5) => { const p = spot(st); c.strokeStyle = 'rgba(' + col + ',' + alpha + ')'; c.lineWidth = w; c.beginPath(); c.ellipse(X(p.x), Y(p.y) + V.w * 0.08, V.w * (UNITS[st.u].wide ? 0.98 : 0.54), V.w * 0.34, 0, 0, 7); c.stroke(); };
    const asked = V.hover && Battle.byId(V.B, V.hover); if (asked && asked.n > 0) ring(asked, '255,255,255', 0.9, 3);
    if (V.deploying) { for (const h of V.deploying.hexes) disc(h, '255,205,130', 0.3); if (V.deploying.s) ring(V.deploying.s, '255,215,140', 0.95, 3); return; }
    if (!s) { const act = Battle.active(V.B); if (act && !V.busy) ring(act, '255,225,170', 0.5); return; }
    if (!V.mode) { const p = pool(V.waiting); if (p.w) c.drawImage(p, p.x, p.y, p.w, p.h); }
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
    // only the part of the screen it covers is kept: a smaller picture to lay over every frame
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let h = 0; h < Hex.N; h++) if (w.R.d[h] > 0) { const m = mid(h); x0 = Math.min(x0, X(m.x)); x1 = Math.max(x1, X(m.x)); y0 = Math.min(y0, Y(m.y)); y1 = Math.max(y1, Y(m.y)); }
    const b = document.createElement('canvas'); w.poolW = V.W + V.w; w.pool = b; if (x1 < x0) { b.w = 0; return b; }
    x0 -= V.w; y0 -= V.w; const W = x1 + V.w - x0, H = y1 + V.w - y0, k = 1 / Math.max(5, V.w * 0.2), a = document.createElement('canvas');
    a.width = Math.ceil(W * k); a.height = Math.ceil(H * k);
    let c = a.getContext('2d'); c.setTransform(a.width / W, 0, 0, a.height / H, -x0 * a.width / W, -y0 * a.height / H); c.fillStyle = 'rgb(255,214,150)';
    for (let h = 0; h < Hex.N; h++) if (w.R.d[h] > 0) { hexPath(c, h, 1.04); c.fill(); }
    const blur = document.createElement('canvas'); blur.width = Math.ceil(a.width * 0.42); blur.height = Math.ceil(a.height * 0.42); c = blur.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(a, 0, 0, blur.width, blur.height); c = a.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingQuality = 'high'; c.globalCompositeOperation = 'copy'; c.drawImage(blur, 0, 0, a.width, a.height);
    b.width = Math.round(W * V.dpr); b.height = Math.round(H * V.dpr); c = b.getContext('2d'); c.imageSmoothingQuality = 'high';
    c.globalAlpha = 0.34; c.drawImage(a, 0, 0, b.width, b.height); c.globalAlpha = 0.8; c.setTransform(V.dpr, 0, 0, V.dpr, -x0 * V.dpr, -y0 * V.dpr); c.fillStyle = '#fff3d6';
    for (let h = 0; h < Hex.N; h++) if (w.R.d[h] > 0) { const m = mid(h); c.beginPath(); c.ellipse(X(m.x), Y(m.y), V.w * 0.032, V.w * 0.024, 0, 0, 7); c.fill(); }
    b.x = x0; b.y = y0; b.w = W; b.h = H;
    return b;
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
      const y = Y(a.y) - V.w * (1.05 + 0.5 * k) - lane * Math.max(V.w * 0.3, 18), x = clamp(X(a.x), 90, V.W - 90); c.strokeText(text, x, y); c.fillText(text, x, y); c.globalAlpha = 1;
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
    dust: ['−{n} % next blow', '#c9bdf4'], frost: ['Frozen to the ground', '#9fdcff'], copy: ['A new reflection', '#e6f4ff'], crust: [ABILITIES.crust.over, '#ffc08a']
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
            const d = Math.hypot(q.x - p.x, (q.y - p.y) * V.sq);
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
    if (V.B.stage === 'deploy') { BattleAI.place(V.B, Battle.other(mySide())); settle(); await deploy(); if (V !== me) return; }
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
    for (let h = 0; h < Hex.N; h++) { const m = mid(h), dx = (x - X(m.x)) / V.w, dy = (y - Y(m.y)) / V.w / V.sq * 0.87, k = dx * dx + dy * dy; if (k < d) { d = k; best = h; } }
    return d < 0.42 ? best : -1;
  }
  // the outline of a creature as it stands, small, once for each: what the eye sees is what a tap hits
  const shapes = {};
  function shape(u) {
    const key = u + V.small; if (shapes[key]) return shapes[key];
    const b = room(u, 'idle'), w = 64, h = Math.round(64 * b.h / b.w), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d', { willReadFrequently: true });
    c.translate(-b.x * w / b.w, -b.y * w / b.w); Art.unit(c, u, { t: 0.5, size: bodySize(u) / V.w * w / b.w, facing: 1, bare: true });
    const d = c.getImageData(0, 0, w, h).data, on = new Uint8Array(w * h); for (let i = 0; i < on.length; i++) on[i] = d[i * 4 + 3] > 130 ? 1 : 0;
    return shapes[key] = { b, w, h, on };
  }
  function touches(s, x, y) { const a = V.actors[s.id], S = shape(s.u), k = S.w / S.b.w / V.w, i = Math.floor((a.facing * (x - X(a.x)) - S.b.x * V.w) * k), j = Math.floor((y - Y(a.y) - (FOOT + S.b.y) * V.w) * k); return i >= 0 && j >= 0 && i < S.w && j < S.h && !!S.on[j * S.w + i]; }
  // the stack under the point: its count, else the body one sees there (the front one first), else whoever stands on the hex, else a body a finger's edge away
  function stackAt(x, y, h) {
    const live = Battle.alive(V.B).filter((s) => !V.actors[s.id].gone), by = (l) => l.sort((p, q) => V.actors[q.id].y - V.actors[p.id].y)[0];
    const plate = live.find((s) => { const a = V.actors[s.id], p = a.plate; return p && Math.abs(x - X(a.x) - a.px) < p.w / 2 + 3 && Math.abs(y - Y(a.y) - V.w * FOOT - a.py) < p.h / 2 + 3; });
    if (plate) return plate;
    const first = V.waiting && V.under && live.find((s) => s.id === V.under); if (first && touches(first, x, y)) return first;      // it is drawn over the others now
    const seen = by(live.filter((s) => touches(s, x, y))); if (seen) return seen;
    return live.find((s) => h >= 0 && Battle.cells(s).includes(h)) || by(live.filter((s) => [[-8, 0], [8, 0], [0, -8], [0, 8]].some(([i, j]) => touches(s, x + i, y + j)))) || null;
  }
  // what a tap at the point would mean: { a: the action, s, target?, from?, sides? } or null
  function meaning(x, y, round) {
    const w = V.waiting; if (!w) return null;
    const h = hexAt(x, y), t = stackAt(x, y, h), s = w.s;
    if (V.mode) return t && w.targets().includes(t.id) ? { s, target: t.id, a: { t: V.mode.t, id: V.mode.id, target: t.id } } : null;
    // a side of the chosen target, tapped on the ground
    if (!t && V.pick && V.pick.sides && V.pick.sides.includes(h) && V.pick.touch) return strikeFrom(s, V.pick.target, h, V.pick.sides);
    if (t && t.side !== s.side) {
      if (w.shoot) return { s, target: t.id, a: { t: 'shoot', target: t.id } };
      const sides = w.places[t.id]; if (!sides) return { s, far: t.id };
      // whoever already stands beside the target strikes from there; another side only when asked for (Shift, or a tap on the ground beside it)
      if (sides.includes(s.h) && !round) return strikeFrom(s, t.id, s.h, sides);
      const c = V.actors[t.id], ang = Math.atan2((y + V.w * 0.25 - Y(c.y)) / V.sq, x - X(c.x));
      let best = sides[0], most = -9;
      for (const q of sides) { const p = spot(s, q), g = Math.atan2(p.y - c.y, p.x - c.x), v = Math.cos(g - ang) - 0.002 * w.R.d[q]; if (v > most) { most = v; best = q; } }
      return strikeFrom(s, t.id, best, sides);
    }
    // a place to go: free ground, or the spark in the middle of a hex that a friend in front half covers
    const spark = h >= 0 && w.R.d[h] > 0 && (!t || (Math.abs(x - X(mid(h).x)) < V.w * 0.26 && Math.abs(y - Y(mid(h).y)) < V.w * 0.2));
    if (spark) return { s, from: h, a: { t: 'move', to: Hex.at(h) } };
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
  function tap(x, y, touch, round) {
    if (V.deploying) { const h = hexAt(x, y); V.deploying.tap(h, stackAt(x, y, h)); return; }
    if (!V.waiting) return;
    const p = meaning(x, y, round);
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
    V.fore = null; if (!p || !p.target) { el.hidden = true; return; }
    const B = V.B, f = Battle.forecast(B, p.a), t = Battle.byId(B, p.target);
    if (!f) { el.hidden = true; return; }
    V.fore = f;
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
    else if (p.sides && p.sides.length > 1 && p.sides.includes(p.s.h)) html += '<div class="mods">' + esc(tr('Shift: from another side')) + '</div>';
    el.innerHTML = html; el.hidden = false;
    const a = V.actors[t.id], w = el.offsetWidth, h = el.offsetHeight, right = X(a.x) < V.W * 0.55;
    if (V.small) {                 // a phone: the corner of the field where it hides the fewest stacks, never the two who fight
      let best = null;
      for (const x of [V.L + 4, V.W - V.R - w - 4]) for (const y of [34, V.H - h - 6]) {
        let n = 0;
        for (const s of B.stacks) { const q = V.actors[s.id]; if (!q || q.gone) continue; const sx = X(q.x), sy = Y(q.y), r = V.w * 0.45; if (sx + r > x && sx - r < x + w && sy + r > y && sy - V.w * 1.2 < y + h) n += s === t ? 20 : s === p.s ? 10 : 1; }
        if (!best || n < best.n) best = { n, x, y };
      }
      el.style.left = best.x + 'px'; el.style.top = best.y + 'px';
      return;
    }
    // near the target, where it hides the fewest stacks, never the two who fight and the place of the blow, the buttons or the chain
    const stay = p.from !== undefined && p.from !== p.s.h ? spot(p.s, p.from) : null, bodies = B.stacks.filter((s) => !V.actors[s.id].gone).map((s) => { const q = V.actors[s.id], U = UNIT_ART[s.u], z = bodySize(s.u) / 100; return { x: q.x, y: q.y, half: U.w * z * 0.45, top: (U.h + (U.fly || 0)) * z * 0.9, k: s === t ? 9 : s === p.s ? 5 : 1 }; });
    if (stay) bodies.push({ ...bodies[0], x: stay.x, y: stay.y, half: V.w * 0.4, top: V.w * 1.2, k: 2 });
    let best = null; for (const [d, side] of [[0.85, right], [0.85, !right], [1.7, right], [1.7, !right], [2.8, right], [2.8, !right]]) for (const up of [1.5, 2.6, 0.5, -0.4, 3.6]) {
      const x = clamp(side ? X(a.x) + V.w * d : X(a.x) - V.w * d - w, V.L - 4, V.W - w - V.R), y = clamp(Y(a.y) - V.w * up, 60, V.H - h - 8); let cost = Math.hypot(x + w / 2 - X(a.x), (y + h / 2 - Y(a.y) + V.w * 0.6) * 1.2) / V.w * 0.16;
      for (const q of bodies) { const ox = Math.min(x + w, X(q.x) + q.half) - Math.max(x, X(q.x) - q.half), oy = Math.min(y + h, Y(q.y) + V.w * 0.42) - Math.max(y, Y(q.y) - q.top); if (ox > 0 && oy > 0) cost += q.k * (0.35 + ox * oy / (2 * q.half * q.top)); }
      if (!best || cost < best.cost) best = { cost, x, y };
    }
    el.style.left = best.x + 'px'; el.style.top = best.y + 'px';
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
      if (e.pointerType === 'mouse') { const s = V.busy ? null : stackAt(e.clientX, e.clientY, hexAt(e.clientX, e.clientY)); V.under = s ? s.id : null; }
      if (e.pointerType === 'mouse' && V.waiting) { const p = meaning(e.clientX, e.clientY, e.shiftKey); show(p && p.a ? p : null, false); V.cv.style.cursor = p && p.a ? 'pointer' : 'default'; }
    });
    on(V.cv, 'pointerup', (e) => { clearTimeout(timer); const d = down; down = null; if (d && !d.long && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 14) tap(e.clientX, e.clientY, d.touch, e.shiftKey); });
    on(V.cv, 'pointercancel', () => { clearTimeout(timer); down = null; });
    on(V.cv, 'pointerleave', (e) => { if (e.pointerType === 'mouse') { V.under = null; show(null, false); } });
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
    marksPic = scratch = null; for (const l of [spots, faces]) for (const k in l) delete l[k];
    V.chainKey = null; if (V.waiting) V.waiting.pool = null;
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
