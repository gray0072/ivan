'use strict';

// Kingdoms of Life — drawing a battle (spec/battle.md › Field, spec/tech.md › Prototype graphics) on the map's canvas
// while ui/battle.js shows one: the hex field filling the screen's height left of the side panel (pointy-top hexes,
// sim/hex.js), the biome's obstacles (corals on the reef, chimneys at the smokers, stones elsewhere; session 12d: chapter
// 3's stumps and pools in the Coal Swamp, sea lily stalks, conifers on the Upland, Glossopteris in the south, floes in
// the cold sea; session 13d: chapter 4's lake pools and horsetails in the rift, salt crusts, dunes and red rocks,
// fallen conifer logs, Dicroidium trees, reefs and floes; session 14d: chapter 5's reeds and swamp-cypress logs, conifers
// and ferns, polar trees, egg mounds, chalk mounds, rudists), the stacks as the creatures' silhouettes (a flyer lifted over its shadow, session 12d; art/units.js; the neutrals face left; session 14b: a sauropod's picture rises above its hex, and every badge is drawn after every picture) with a count badge and a pH dot in the colours of the
// red cabbage indicator (acidic red, neutral purple, limestone white with purple, alkaline green), the active stack in
// a yellow ring, the hexes it can reach, the chosen hex of a move, and the animations of the sim's events: a glide along the path, a strike (a nudge, a flash, the number killed rising), notes
// (wait, defend, an instinct). The sim has already changed by the time an event is drawn, so a stack is shown where and
// how many it was until its animation starts. Render.scene points here during a battle (render/adventure.js draws the
// map otherwise). How a stack fights is seen at a glance: a shooter carries a bow badge (session 15b) with its shots left (top
// right; none for melee, so the field stays readable on a small phone, the panel names it); on the player's turn the
// enemies it can shoot get an aim (a ring with four ticks, the shot's penalty "×0.5" beside it) and those a melee stack
// can reach a red ring with a sword badge; an attack being chosen draws an arrow into the target on every hex it can
// strike from, the chosen one bright, the others dim (ui/battle.js: a tap on an arrow switches the side). Used by
// ui/battle.js (layout, hit test, busy) and game.js. An animation that starts emits battleAnim (ui/sounds.js plays its
// sound then).

const BattleRender = (() => {
  let B = null;                       // the battle shown (G.battle, or the finished one under the result window)
  let ui = null;                      // ui/battle.js: () → { reach, marks, preview, pick, pickStacks } of the moment
  const queue = [];                   // animations waiting: { kind, id, …, dur }
  let cur = null;                     // the one playing, with t0
  const floats = [];                  // rising texts: { x, y, text, color, t0, dur }
  let L = { R: 30, ox: 0, oy: 0, panel: 260, W: 800, H: 400 };

  const PH_COLOR = { acidic: '#e53935', neutral: '#8e5bd6', limestone: '#f4f1ea', alkaline: '#43a047' };
  const SIDE_COLOR = { p: '#2f7d4a', n: '#9c2a2a' };

  // ── layout: the field left, the side panel (ui/battle.js) right ──
  function layout(W, H) {
    const panel = clamp(Math.round(W * 0.32), 236, 330), pad = 6;
    const f = hexFieldSize();
    const R = Math.min(60, (H - 2 * pad) / f.h, (W - panel - 3 * pad) / f.w);
    const fw = f.w * R, fh = f.h * R;
    L = { R, ox: Math.max(pad, (W - panel - fw) / 2), oy: Math.max(pad, (H - fh) / 2), panel, W, H };
    return L;
  }
  function centre(c, r) { const p = hexCentre(c, r); return { x: L.ox + p.x * L.R, y: L.oy + p.y * L.R }; }
  // the hex under a point → its index, or −1
  function hexAtPoint(x, y) {
    let best = -1, bd = Infinity;
    for (let i = 0; i < BATTLE_W * BATTLE_H; i++) {
      const h = hexOf(i), p = centre(h.c, h.r), d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return bd <= (L.R * 1.0) ** 2 ? best : -1;
  }

  function show(battle, uiState) { B = battle; ui = uiState; queue.length = 0; cur = null; floats.length = 0; Render.scene = scene; Render.dirty(); }
  function hide() { B = null; queue.length = 0; cur = null; floats.length = 0; Render.scene = null; Render.reset(); }
  function busy() { return !!cur || queue.length > 0; }
  function skip() { queue.length = 0; cur = null; }

  // ── the sim's events → animations ──
  function push(a) { if (B) { queue.push(a); Render.dirty(); } }
  GameEvents.on('battleMove', (d) => push({ kind: 'move', id: d.id, from: d.from, path: d.path, jump: d.jump, dur: d.jump ? 420 : Math.max(1, d.path.length) * BATTLE_STEP_MS * 0.55 }));
  GameEvents.on('battleHit', (d) => push({ kind: 'hit', a: d.a, t: d.t, dmg: d.dmg, kills: d.kills, before: d.before, after: d.before - d.kills, how: d.kind, immune: d.immune, mult: d.mult, dur: 440 }));
  GameEvents.on('battleNote', (d) => push({ kind: 'note', id: d.id, what: d.what, n: d.n, dur: 200 }));
  GameEvents.on('battleInstinct', (d) => push({ kind: 'instinct', id: d.id, target: d.target, dur: 450 }));

  function tick(now) {
    for (let i = 0; i < 20; i++) {
      if (!cur && queue.length) { cur = queue.shift(); cur.t0 = now; started(cur); }
      if (cur && now - cur.t0 >= cur.dur) { cur = null; continue; }
      break;
    }
  }
  // the moment an animation starts: its rising text
  function started(a) {
    GameEvents.emit('battleAnim', a);   // ui/sounds.js: the sound of what starts to play
    if (a.kind === 'hit') {
      const t = stackById(B, a.t);
      if (!t) return;
      const p = posOf(t);
      const text = a.immune ? tr('no harm') : a.kills > 0 ? '−' + a.kills : tr('wounded');
      floats.push({ x: p.x, y: p.y - L.R * 0.5, text, color: a.kills > 0 ? '#ff6b5e' : '#ffd8a8', big: a.kills > 0, t0: a.t0, dur: 1000 });
      // session 11d: a crushing bite says so over the target
      if (a.mult && a.mult.some((m) => m.k === 'crush')) floats.push({ x: p.x, y: p.y + L.R * 0.15, text: tr('crushing bite!'), color: '#ffcc80', big: false, t0: a.t0, dur: 1100 });
      // session 16d: an ambush, a raid, a thick hide
      const k16 = a.mult && a.mult.find((m) => m.k === 'ambush' || m.k === 'raid' || m.k === 'hide');
      if (k16) floats.push({ x: p.x, y: p.y + L.R * 0.15, text: { ambush: tr('ambush!'), raid: tr('raid!'), hide: tr('thick hide!') }[k16.k], color: '#ffcc80', big: false, t0: a.t0, dur: 1100 });
    } else if (a.kind === 'note') {
      const s = stackById(B, a.id);
      if (!s) return;
      const word = { wait: tr('waits'), defend: tr('defends'), regen: '+' + (a.n || 0), division: '+' + (a.n || 0), spawn: '+' + (a.n || 0), cyst: tr('in a cyst'), comfort: tr('acts again!'),
        // session 12b: Flora — resin, Seed Rain's sprouts, a falling trunk
        resin: '+' + (a.n || 0), sprout: '+' + (a.n || 0), trunk: tr('the trunk falls!'),
        // session 13b: the Reptiles — a dropped tail, a boom's −Attack
        tail: tr('dropped its tail!'), boom: tr('Attack −{n}', { n: a.n || 0 }),
        // session 16d: chapter 6 — a Titanoboa's coil, the held stack's lost turn, a whale's krill, the sea-ice algae's food,
        // the Mammals' Huddle and Pack Hunt
        squeeze: tr('held in a coil!'), held: tr('held: passes'), filter: '+' + (a.n || 0), feed: '+' + (a.n || 0),
        huddle: tr('Defence +{n}', { n: a.n || 0 }), packHunt: tr('Defence −{n}', { n: a.n || 0 }) }[a.what];
      const big = a.what === 'comfort' || a.what === 'trunk';
      if (word) { const p = posOf(s); floats.push({ x: p.x, y: p.y - L.R * 0.55, text: word, color: a.what === 'comfort' || a.what === 'resin' || a.what === 'sprout' ? '#a5f3a0' : a.what === 'trunk' ? '#ffcc80' : '#cfe3f1', big, t0: a.t0, dur: big ? 1200 : 900 }); }
    } else if (a.kind === 'instinct') {
      const s = typeof a.target === 'string' ? stackById(B, a.target) : null;
      const p = s ? posOf(s) : typeof a.target === 'number' ? centre(hexOf(a.target).c, hexOf(a.target).r) : { x: L.ox + hexFieldSize().w * L.R / 2, y: L.oy + 30 };
      floats.push({ x: p.x, y: p.y - L.R * 0.7, text: tr(INSTINCTS[a.id].name), color: '#ffe082', big: true, t0: a.t0, dur: 1100 });
    }
  }

  // where a stack is drawn now: along its move while it plays, at its old hex while its move waits
  function posOf(s) {
    if (cur && cur.kind === 'move' && cur.id === s.id) {
      const pts = [cur.from].concat(cur.path).map((i) => { const h = hexOf(i); return centre(h.c, h.r); });
      const k = clamp((performance.now() - cur.t0) / cur.dur, 0, 1) * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(k)), f = k - j;
      if (pts.length < 2) return pts[0];
      return { x: lerp(pts[j].x, pts[j + 1].x, smoothstep(f)), y: lerp(pts[j].y, pts[j + 1].y, smoothstep(f)) - (cur.jump ? Math.sin(Math.PI * k / (pts.length - 1)) * L.R * 0.6 : 0) };
    }
    const m = queue.find((a) => a.kind === 'move' && a.id === s.id);
    if (m) { const h = hexOf(m.from); return centre(h.c, h.r); }
    return centre(s.c, s.r);
  }
  // how many a stack shows: the count before its first strike still to be drawn
  function countOf(s) {
    if (cur && cur.kind === 'hit' && cur.t === s.id && performance.now() - cur.t0 < cur.dur * 0.35) return cur.before;
    const h = queue.find((a) => a.kind === 'hit' && a.t === s.id);
    return h ? h.before : s.n;
  }
  function inAnim(s) { return (cur && (cur.id === s.id || cur.t === s.id || cur.a === s.id)) || queue.some((a) => a.id === s.id || a.t === s.id); }

  // ── drawing ──
  const scene = {
    draw(ctx, now) {
      if (!B) return false;
      tick(now);
      const W = ctx.canvas.width / Math.min(window.devicePixelRatio || 1, MAX_DPR), H = ctx.canvas.height / Math.min(window.devicePixelRatio || 1, MAX_DPR);
      layout(W, H);
      const biome = BIOMES[B.biome] || BIOMES.shallows;
      ctx.fillStyle = shade(biome.color, 0.38);
      ctx.fillRect(0, 0, W, H);
      const st = ui ? ui() : {};
      if (B.shore) drawShore(ctx);
      drawField(ctx, biome, st);
      if (B.web && !busy()) drawWebs(ctx);
      if (!busy()) drawTogether(ctx);
      // session 14b: the pictures first, top rows first (a lower one stands in front), then every badge over them, so
      // a level 5 picture rising above its hex (a sauropod's neck, Art.tallOf) never covers a count
      const shown = B.stacks.filter((s) => countOf(s) > 0 || inAnim(s)).sort((a, b) => posOf(a).y - posOf(b).y);
      for (const s of shown) drawStack(ctx, s, countOf(s), st, now, 'body');
      for (const s of shown) drawStack(ctx, s, countOf(s), st, now, 'badges');
      if (!busy()) drawSides(ctx, st);
      drawFloats(ctx, now);
      return busy() || floats.length > 0;
    }
  };

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgb(' + Math.round(((n >> 16) & 255) * f) + ',' + Math.round(((n >> 8) & 255) * f) + ',' + Math.round((n & 255) * f) + ')';
  }
  function hexPath(ctx, x, y, r) {
    ctx.beginPath();
    for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); }
    ctx.closePath();
  }

  function drawField(ctx, biome, st) {
    const R = L.R, reach = st.reach || null, act = B.active && stackById(B, B.active);
    for (let i = 0; i < BATTLE_W * BATTLE_H; i++) {
      const h = hexOf(i), p = centre(h.c, h.r);
      hexPath(ctx, p.x, p.y, R * 0.97);
      let fill = 'rgba(255,255,255,0.05)';
      if (reach && reach.dist[i] > 0) fill = 'rgba(108,240,122,0.24)';
      if (st.pick && st.pick.includes(i)) fill = 'rgba(255,213,74,0.28)';
      ctx.fillStyle = fill; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1; ctx.stroke();
    }
    // the active stack's hex
    if (act && !busy()) {
      const p = centre(act.c, act.r);
      hexPath(ctx, p.x, p.y, R * 0.92);
      ctx.fillStyle = act.side === 'p' ? 'rgba(255,213,74,0.3)' : 'rgba(255,120,100,0.28)'; ctx.fill();
      ctx.strokeStyle = act.side === 'p' ? '#ffd54a' : '#ff8a65'; ctx.lineWidth = 3; ctx.stroke();
    }
    // the chosen move
    if (st.preview && st.preview.kind === 'move' && st.preview.hex >= 0) {
      const h = hexOf(st.preview.hex), p = centre(h.c, h.r);
      hexPath(ctx, p.x, p.y, R * 0.8);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.arc(p.x, p.y, R * 0.14, 0, Math.PI * 2); ctx.fill();
    }
    if (act && !busy()) drawWay(ctx, st, act);
    for (const i of B.obstacles) { const h = hexOf(i), p = centre(h.c, h.r); drawObstacle(ctx, B.biome, p.x, p.y, R, hash2(h.c, h.r, B.seed & 0xffff)); }
    if (B.wall) drawWall(ctx);
  }

  // the Shell Wall (session 8a) when a hunter raids a settlement that has one: a wall of limestone blocks behind the
  // player's column with its "+N" Defence
  function drawWall(ctx) {
    const R = L.R, x0 = Math.max(1, L.ox - R * 0.3), x1 = L.ox + R * 0.28, top = L.oy + R * 0.2, bot = L.oy + hexFieldSize().h * R - R * 0.2;
    const bh = R * 0.42, rows = Math.max(1, Math.round((bot - top) / bh)), h = (bot - top) / rows;
    ctx.save();
    ctx.strokeStyle = 'rgba(70,60,45,0.9)'; ctx.lineWidth = 1.2;
    for (let k = 0; k < rows; k++) {
      const y = top + k * h, mid = k % 2 ? x0 + (x1 - x0) * 0.4 : x0 + (x1 - x0) * 0.6;
      for (const [a, b] of [[x0, mid], [mid, x1]]) {
        ctx.fillStyle = (k + (a === x0 ? 0 : 1)) % 3 ? '#e9e1cc' : '#d6cbb0';
        roundRect(ctx, a + 0.5, y + 0.5, b - a - 1, h - 1, Math.min(3, h / 4)); ctx.fill(); ctx.stroke();
      }
    }
    // the badge in the middle: a small shield with "+N"
    const fs = Math.max(11, Math.round(R * 0.34)), t = '+' + B.wall, cy = (top + bot) / 2;
    ctx.font = '800 ' + fs + 'px "Segoe UI", Arial, sans-serif';
    const w = Math.max(ctx.measureText(t).width + fs * 0.5, fs * 1.4), hh = fs * 1.35, bx = Math.max(1, (x0 + x1) / 2 - w / 2);
    ctx.fillStyle = '#1f4f7a'; ctx.strokeStyle = '#e9e1cc'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(bx, cy - hh / 2); ctx.lineTo(bx + w, cy - hh / 2); ctx.lineTo(bx + w, cy + hh * 0.1);
    ctx.quadraticCurveTo(bx + w, cy + hh * 0.45, bx + w / 2, cy + hh * 0.62); ctx.quadraticCurveTo(bx, cy + hh * 0.45, bx, cy + hh * 0.1); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(t, bx + w / 2, cy);
    ctx.restore();
  }

  // session 11d, a battle between realms ("in the shallows"): the player's side of the field in the colours of the
  // biome it came from, the enemy's in its own, a wavy shore line between them
  function drawShore(ctx) {
    const R = L.R, f = hexFieldSize(), b = BIOMES[B.shore] || BIOMES.shallows;
    const x0 = 0, xm = L.ox + f.w * R * 0.36, top = 0, bot = L.H;
    ctx.save();
    ctx.fillStyle = shade(b.color, 0.5);
    ctx.beginPath(); ctx.moveTo(x0, top);
    for (let y = top; y <= bot; y += 8) ctx.lineTo(xm + Math.sin(y / (R * 0.55)) * R * 0.18, y);
    ctx.lineTo(x0, bot); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(235,245,255,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([10, 7]);
    ctx.beginPath();
    for (let y = top; y <= bot; y += 8) ctx.lineTo(xm + Math.sin(y / (R * 0.55)) * R * 0.18, y);
    ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
  }

  // session 11d, `web` (the root fungus): fine threads from it to every enemy next to it (that one has −WEB_SLOW Speed)
  function drawWebs(ctx) {
    const R = L.R;
    ctx.save();
    ctx.strokeStyle = 'rgba(245,240,225,0.85)'; ctx.lineWidth = Math.max(1, R * 0.035); ctx.lineCap = 'round';
    for (const s of B.stacks) {
      if (s.n <= 0 || !hasTrait(s, 'web')) continue;
      const p = centre(s.c, s.r);
      for (const h of hexAround(s.c, s.r)) {
        const o = stackAt(B, h.c, h.r);
        if (!o || o.side === s.side) continue;
        const q = centre(h.c, h.r);
        for (let k = -1; k <= 1; k++) {
          const mx = (p.x + q.x) / 2 + (q.y - p.y) * 0.12 * k, my = (p.y + q.y) / 2 - (q.x - p.x) * 0.12 * k;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(mx, my, q.x + (p.x - q.x) * 0.25, q.y + (p.y - q.y) * 0.25); ctx.stroke();
        }
        // a small net over the caught stack
        ctx.beginPath(); ctx.arc(q.x, q.y + R * 0.1, R * 0.5, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
        ctx.beginPath(); ctx.arc(q.x, q.y + R * 0.1, R * 0.32, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
      }
    }
    ctx.restore();
  }

  // session 16d, Together (the Mammals, sim/combat.js togetherOf): a short warm line between two friends side by side,
  // under the pictures, for each pair where at least one of them fights Together
  function drawTogether(ctx) {
    const R = L.R, live = B.stacks.filter((s) => s.n > 0 && s.c !== undefined);
    if (!live.some(hasTogether)) return;
    ctx.save();
    ctx.lineCap = 'round';
    for (const s of live) {
      for (const h of hexAround(s.c, s.r)) {
        const o = stackAt(B, h.c, h.r);
        if (!o || o.side !== s.side || hexIdx(o.c, o.r) < hexIdx(s.c, s.r) || !(hasTogether(s) || hasTogether(o))) continue;
        const p = centre(s.c, s.r), q = centre(o.c, o.r);
        const a = { x: p.x + (q.x - p.x) * 0.3, y: p.y + (q.y - p.y) * 0.3 + R * 0.35 }, b = { x: p.x + (q.x - p.x) * 0.7, y: p.y + (q.y - p.y) * 0.7 + R * 0.35 };
        ctx.strokeStyle = 'rgba(40,20,10,0.55)'; ctx.lineWidth = Math.max(3, R * 0.16);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.strokeStyle = '#ffb74d'; ctx.lineWidth = Math.max(2, R * 0.1);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawObstacle(ctx, biome, x, y, R, rnd) {
    // session 12d, the fields of chapter 3: scale-tree stumps and dark pools in the Coal Swamp, sea-lily stalks on their
    // meadow, rocks and young conifers on the Dry Upland, tongue-leaf trees in the Southern Forest, ice floes in the Cold
    // Sea (the Warm Shelf and the Deep Ocean keep the stones of the sea)
    // session 13d, the fields of chapter 4: lake pools and horsetail reeds in the rift, salt crusts on the salt flat,
    // dunes and red rocks in the desert, stones in a wadi, fallen conifer logs and conifers on the Upland, Dicroidium
    // trees in the Polar Forest, floes in the Boreal Sea (the Tethys has the reef's corals, the deep the sea's stones)
    // session 14d, the fields of chapter 5: reeds and swamp-cypress logs in the Delta, conifers and ferns in the Conifer
    // Forest, polar trees in their autumn gold, dry rocks and dinosaur egg mounds on the Gondwana Plain, reeds and ferns
    // on the Lowland, chalk mounds in the Chalk Sea's shallows, the rudists' reef on the Reef Shelf, floes in the Polar
    // Sea (the deep keeps the sea's stones)
    // session 16h, the fields of chapter 6: birches and lake pools in the Lake Forest, amber pines with resin and fallen
    // logs in the Amber Forest, grass tussocks and boulders left by the ice on the Steppe, flat-topped acacias and
    // termite mounds on the Savanna, buttress-root giants in the Rainforest, blocks of ice in Antarctica, rocks with
    // seaweed on the Shallow Shelf, dry tufts and rocks on the Prairie, kelp in the Coastal Sea, floes in the Polar Sea
    // (the deep keeps the sea's stones)
    if (biome === 'lakeForest') return rnd > 0.6 ? drawPool(ctx, x, y, R, rnd, false, true) : drawBirch(ctx, x, y, R, rnd);
    if (biome === 'scandia') return rnd > 0.6 ? drawLog(ctx, x, y, R, rnd) : drawAmberPine(ctx, x, y, R, rnd);
    if (biome === 'steppe') return rnd > 0.5 ? drawRock(ctx, x, y, R, rnd, true, '#9a968c') : drawTussock(ctx, x, y, R, rnd, false);
    if (biome === 'savanna') return rnd > 0.5 ? drawTermiteMound(ctx, x, y, R, rnd) : drawAcacia(ctx, x, y, R, rnd);
    if (biome === 'rainforest') return drawJungleTree(ctx, x, y, R, rnd);
    if (biome === 'antarctica') return drawIceBlock(ctx, x, y, R, rnd);
    if (biome === 'shelf6') return drawWeedRock(ctx, x, y, R, rnd);
    if (biome === 'prairie') return rnd > 0.55 ? drawRock(ctx, x, y, R, rnd, false, '#a08868') : drawTussock(ctx, x, y, R, rnd, true);
    if (biome === 'coast6') return drawKelp(ctx, x, y, R, rnd);
    if (biome === 'polar6') return drawFloe(ctx, x, y, R, rnd);
    if (biome === 'delta') return rnd > 0.5 ? drawCypressLog(ctx, x, y, R, rnd) : drawReeds(ctx, x, y, R, rnd);
    if (biome === 'conifer5') return rnd > 0.5 ? drawFerns(ctx, x, y, R, rnd) : drawConifer(ctx, x, y, R, rnd);
    if (biome === 'polar5') return drawPolarTree(ctx, x, y, R, rnd);
    if (biome === 'gondwana') return rnd > 0.5 ? drawRock(ctx, x, y, R, rnd, false, '#9a7a4e') : drawEggMound(ctx, x, y, R, rnd);
    if (biome === 'lowland') return rnd > 0.5 ? drawFerns(ctx, x, y, R, rnd) : drawReeds(ctx, x, y, R, rnd);
    if (biome === 'chalkSea') return drawChalk(ctx, x, y, R, rnd);
    if (biome === 'shelf5') return drawRudists(ctx, x, y, R, rnd);
    if (biome === 'polarSea') return drawFloe(ctx, x, y, R, rnd);
    if (biome === 'rift') return rnd > 0.5 ? drawPool(ctx, x, y, R, rnd, false) : drawHorsetails(ctx, x, y, R, rnd);
    if (biome === 'lakeBasin') return drawSalt(ctx, x, y, R, rnd);
    if (biome === 'desert') return rnd > 0.55 ? drawRock(ctx, x, y, R, rnd, false, '#a65f3e') : drawDune(ctx, x, y, R, rnd);
    if (biome === 'wadi') return drawRock(ctx, x, y, R, rnd, false, '#8d6a52');
    if (biome === 'upland4') return rnd > 0.5 ? drawLog(ctx, x, y, R, rnd) : drawConifer(ctx, x, y, R, rnd);
    if (biome === 'polar4') return drawDicroTree(ctx, x, y, R, rnd);
    if (biome === 'boreal') return drawFloe(ctx, x, y, R, rnd);
    if (biome === 'coalSwamp') return rnd > 0.6 ? drawPool(ctx, x, y, R, rnd, true) : drawStump(ctx, x, y, R, rnd);
    if (biome === 'crinoids') return drawStalk(ctx, x, y, R, rnd);
    if (biome === 'upland3') return rnd > 0.6 ? drawConifer(ctx, x, y, R, rnd) : drawRock(ctx, x, y, R, rnd, true);
    if (biome === 'southForest') return drawTongueTree(ctx, x, y, R, rnd);
    if (biome === 'coldSea') return drawFloe(ctx, x, y, R, rnd);
    if (biome === 'forest') return drawTrunk(ctx, x, y, R, rnd);
    if (biome === 'upland' || biome === 'ford' || biome === 'river') return drawRock(ctx, x, y, R, rnd, biome === 'upland');
    if (biome === 'coast' || (biome === 'swamp' && rnd > 0.45)) return drawPool(ctx, x, y, R, rnd, biome === 'swamp');
    if (biome === 'swamp') return drawReeds(ctx, x, y, R, rnd);
    if (biome === 'reef' || biome === 'greatReef' || biome === 'tethys') {
      // a coral: branches of round knobs
      const cols = ['#f0786e', '#ffc878', '#f5e6d0'];
      for (let k = 0; k < 7; k++) {
        const a = k * 0.9 + rnd * 6, d = R * (0.1 + 0.32 * ((k * 37 + rnd * 100) % 10) / 10);
        ctx.fillStyle = cols[k % 3];
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, R * (0.13 + 0.06 * (k % 2)), 0, Math.PI * 2); ctx.fill();
      }
    } else if (biome === 'smokers') {
      // a chimney with black smoke
      ctx.fillStyle = '#1c1620';
      ctx.beginPath(); ctx.moveTo(x - R * 0.32, y + R * 0.5); ctx.lineTo(x - R * 0.12, y - R * 0.35); ctx.lineTo(x + R * 0.12, y - R * 0.35); ctx.lineTo(x + R * 0.32, y + R * 0.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(40,35,45,0.85)';
      ctx.beginPath(); ctx.arc(x + R * 0.04, y - R * 0.55, R * 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + R * 0.2, y - R * 0.78, R * 0.15, 0, Math.PI * 2); ctx.fill();
    } else {
      // a stone (with a sponge on it in the shallows)
      ctx.fillStyle = '#6d6458'; ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(x, y + R * 0.08, R * 0.55, R * 0.42, rnd, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath(); ctx.ellipse(x - R * 0.15, y - R * 0.08, R * 0.22, R * 0.14, rnd, 0, Math.PI * 2); ctx.fill();
    }
  }

  // ── session 12d: the obstacles of chapter 3's fields ──
  // a scale-tree stump (Lepidodendron): a thick trunk with rows of diamond leaf scars, broken at the top, roots spread
  function drawStump(ctx, x, y, R, rnd) {
    ctx.save();
    ctx.strokeStyle = '#4a3a28'; ctx.lineWidth = Math.max(1.5, R * 0.06); ctx.lineCap = 'round';
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + d * R * 0.18, y + R * 0.4); ctx.quadraticCurveTo(x + d * R * 0.4, y + R * 0.45, x + d * R * 0.58, y + R * 0.52); ctx.stroke(); }
    ctx.fillStyle = '#7a6448'; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5;
    const w = R * 0.26, top = y - R * 0.5 - rnd * R * 0.1, bot = y + R * 0.48;
    ctx.beginPath(); ctx.moveTo(x - w * 1.2, bot); ctx.lineTo(x - w, top + R * 0.06); ctx.lineTo(x - w * 0.3, top); ctx.lineTo(x + w * 0.2, top + R * 0.1); ctx.lineTo(x + w, top + R * 0.02);
    ctx.lineTo(x + w * 1.2, bot); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(40,28,16,0.6)'; ctx.lineWidth = 1;
    for (let yy = top + R * 0.16; yy < bot - R * 0.05; yy += R * 0.16) for (const dx of [-0.4, 0.35]) {
      const cx = x + dx * w * 1.3 + ((yy / R * 6) % 2 ? w * 0.2 : 0);
      ctx.beginPath(); ctx.moveTo(cx - R * 0.06, yy); ctx.lineTo(cx, yy - R * 0.05); ctx.lineTo(cx + R * 0.06, yy); ctx.lineTo(cx, yy + R * 0.05); ctx.closePath(); ctx.stroke();
    }
    // a fern at its foot
    ctx.strokeStyle = '#4f8f3a'; ctx.lineWidth = Math.max(1.5, R * 0.05);
    for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 - 0.9 + k * 0.5; ctx.beginPath(); ctx.moveTo(x + w * 1.3, bot); ctx.quadraticCurveTo(x + w * 1.3 + Math.cos(a) * R * 0.25, bot + Math.sin(a) * R * 0.35, x + w * 1.3 + Math.cos(a) * R * 0.42, bot + Math.sin(a) * R * 0.22); ctx.stroke(); }
    ctx.restore();
  }
  // a sea lily on the Sea-lily Meadow: a jointed stalk and a crown of feathery arms
  function drawStalk(ctx, x, y, R, rnd) {
    ctx.save();
    const lean = (rnd - 0.5) * R * 0.3, top = { x: x + lean, y: y - R * 0.35 };
    ctx.strokeStyle = '#b07a6a'; ctx.lineWidth = Math.max(2, R * 0.08); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y + R * 0.5); ctx.quadraticCurveTo(x - lean * 0.3, y, top.x, top.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(80,40,30,0.6)'; ctx.lineWidth = 1;
    for (let k = 1; k < 6; k++) { const t = k / 6, px = x + (top.x - x) * t, py = y + R * 0.5 + (top.y - y - R * 0.5) * t; ctx.beginPath(); ctx.moveTo(px - R * 0.05, py); ctx.lineTo(px + R * 0.05, py); ctx.stroke(); }
    ctx.strokeStyle = '#e8b4a0'; ctx.lineWidth = Math.max(1.5, R * 0.05);
    for (let k = 0; k < 6; k++) {
      const a = -Math.PI / 2 + (k - 2.5) * 0.42, len = R * 0.42;
      ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.quadraticCurveTo(top.x + Math.cos(a) * len * 0.7, top.y + Math.sin(a) * len * 0.9, top.x + Math.cos(a) * len, top.y + Math.sin(a) * len * 0.5 + R * 0.1); ctx.stroke();
    }
    ctx.fillStyle = '#c98f7a'; ctx.beginPath(); ctx.arc(top.x, top.y, R * 0.09, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // a young conifer of the Upland (Walchia): a thin trunk with tiers of level branches
  function drawConifer(ctx, x, y, R, rnd) {
    ctx.save();
    ctx.fillStyle = '#6b4a2e'; ctx.fillRect(x - R * 0.04, y - R * 0.2, R * 0.08, R * 0.7);
    ctx.fillStyle = '#3f6b3a'; ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1;
    for (let k = 0; k < 4; k++) {
      const yy = y - R * 0.52 + k * R * 0.2, w = R * (0.14 + k * 0.1);
      ctx.beginPath(); ctx.moveTo(x - w, yy + R * 0.08); ctx.quadraticCurveTo(x, yy - R * 0.1, x + w, yy + R * 0.08); ctx.quadraticCurveTo(x, yy + R * 0.02, x - w, yy + R * 0.08); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  // a Glossopteris tree of the Southern Forest: a short trunk and a crown of tongue-shaped leaves
  function drawTongueTree(ctx, x, y, R, rnd) {
    ctx.save();
    ctx.fillStyle = '#6b4a2e'; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x - R * 0.1, y + R * 0.5); ctx.lineTo(x - R * 0.05, y - R * 0.1); ctx.lineTo(x + R * 0.05, y - R * 0.1); ctx.lineTo(x + R * 0.1, y + R * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    const greens = ['#5f9a58', '#4b8550', '#79ad62'];
    for (let k = 0; k < 7; k++) {
      const a = -Math.PI / 2 + (k - 3) * 0.48 + (rnd - 0.5) * 0.2, d = R * 0.3;
      ctx.fillStyle = greens[k % 3];
      ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * d, y - R * 0.18 + Math.sin(a) * d * 0.9, R * 0.1, R * 0.2, a + Math.PI / 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  // an ice floe drifting in the Cold Sea
  function drawFloe(ctx, x, y, R, rnd) {
    ctx.save();
    ctx.fillStyle = '#eef6fb'; ctx.strokeStyle = 'rgba(60,100,140,0.7)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let k = 0; k < 7; k++) { const a = k * Math.PI * 2 / 7 + rnd, r = R * (0.42 + 0.14 * Math.sin(k * 2.3 + rnd * 9)); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.75); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(150,195,225,0.6)';
    ctx.beginPath(); ctx.ellipse(x + R * 0.1, y + R * 0.12, R * 0.22, R * 0.1, rnd, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // session 11d, the land fields: a trunk of an early tree (Archaeopteris) with a crown of fronds, seen from the side
  function drawTrunk(ctx, x, y, R, rnd) {
    ctx.save();
    ctx.fillStyle = '#6b4a2e'; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5;
    const w = R * 0.16, top = y - R * 0.55, bot = y + R * 0.55;
    ctx.beginPath(); ctx.moveTo(x - w * 1.7, bot); ctx.quadraticCurveTo(x - w, y, x - w * 0.8, top); ctx.lineTo(x + w * 0.8, top);
    ctx.quadraticCurveTo(x + w, y, x + w * 1.7, bot); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(30,18,8,0.55)'; ctx.lineWidth = 1;
    for (let k = 0; k < 3; k++) { const yy = top + (bot - top) * (0.3 + k * 0.22); ctx.beginPath(); ctx.moveTo(x - w * 0.7, yy); ctx.lineTo(x + w * 0.5, yy - R * 0.05); ctx.stroke(); }
    // the crown: fronds of small leaves
    const greens = ['#3f8f3a', '#2f7a33', '#5aa34a'];
    for (let k = 0; k < 6; k++) {
      const a = -Math.PI / 2 + (k - 2.5) * 0.45 + (rnd - 0.5) * 0.3, len = R * (0.42 + 0.08 * (k % 2));
      ctx.strokeStyle = greens[k % 3]; ctx.lineWidth = Math.max(2, R * 0.11); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, top + R * 0.05); ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.6, top + Math.sin(a) * len * 0.8, x + Math.cos(a) * len, top + Math.sin(a) * len * 0.55 + R * 0.12); ctx.stroke();
    }
    ctx.restore();
  }
  // a rock of the upland (with lichen spots) or a river stone
  function drawRock(ctx, x, y, R, rnd, lichen, tint) {
    ctx.save();
    ctx.fillStyle = tint || (lichen ? '#8a8073' : '#6d6458'); ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x - R * 0.55, y + R * 0.4); ctx.lineTo(x - R * 0.42, y - R * 0.12); ctx.lineTo(x - R * 0.12, y - R * 0.42);
    ctx.lineTo(x + R * 0.3, y - R * 0.36); ctx.lineTo(x + R * 0.55, y + R * 0.02); ctx.lineTo(x + R * 0.48, y + R * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(30,25,20,0.55)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x - R * 0.12, y - R * 0.42); ctx.lineTo(x - R * 0.02, y); ctx.lineTo(x + R * 0.15, y + R * 0.38); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.moveTo(x - R * 0.4, y - R * 0.1); ctx.lineTo(x - R * 0.12, y - R * 0.38); ctx.lineTo(x - R * 0.05, y - R * 0.05); ctx.closePath(); ctx.fill();
    if (lichen) {
      ctx.fillStyle = '#c9d36a';
      for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + R * (0.25 - 0.18 * k + rnd * 0.1), y + R * (0.18 - 0.1 * (k % 2)), R * 0.06, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
  }
  // ── session 13d: the obstacles of chapter 4's fields ──
  // giant horsetails on a lake shore of the rift (Neocalamites): jointed green stems with rings of thin leaves
  function drawHorsetails(ctx, x, y, R, rnd) {
    ctx.save(); ctx.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
      const bx = x + (k - 1.5) * R * 0.2, h = R * (0.8 + 0.18 * ((k + Math.round(rnd * 3)) % 3)), top = y + R * 0.45 - h;
      ctx.strokeStyle = '#3f6b3a'; ctx.lineWidth = Math.max(2.5, R * 0.1);
      ctx.beginPath(); ctx.moveTo(bx, y + R * 0.45); ctx.lineTo(bx, top); ctx.stroke();
      ctx.strokeStyle = '#8fbf6a'; ctx.lineWidth = Math.max(1.2, R * 0.05);
      ctx.beginPath(); ctx.moveTo(bx, y + R * 0.45); ctx.lineTo(bx, top); ctx.stroke();
      ctx.strokeStyle = '#2b4a28'; ctx.lineWidth = 1;
      for (let yy = top + R * 0.12; yy < y + R * 0.4; yy += R * 0.18) {
        ctx.beginPath(); ctx.moveTo(bx - R * 0.05, yy); ctx.lineTo(bx + R * 0.05, yy); ctx.stroke();
        for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(bx, yy); ctx.lineTo(bx + d * R * 0.12, yy + R * 0.08); ctx.stroke(); }
      }
    }
    ctx.restore();
  }
  // a crust of white salt on the salt flat: a low mound of crystals with cracks round it
  function drawSalt(ctx, x, y, R, rnd) {
    ctx.save();
    ctx.strokeStyle = 'rgba(120,100,80,0.6)'; ctx.lineWidth = 1;
    for (let k = 0; k < 5; k++) { const a = k * 1.26 + rnd * 3; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * R * 0.3, y + Math.sin(a) * R * 0.2); ctx.lineTo(x + Math.cos(a + 0.2) * R * 0.62, y + Math.sin(a + 0.2) * R * 0.42); ctx.stroke(); }
    ctx.fillStyle = '#f4f1ea'; ctx.strokeStyle = 'rgba(90,80,70,0.7)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x - R * 0.48, y + R * 0.3);
    for (let k = 0; k <= 6; k++) { const t = k / 6, xx = x - R * 0.48 + t * R * 0.96, hh = R * (0.18 + 0.22 * Math.sin(t * Math.PI)) * (k % 2 ? 1.25 : 0.8); ctx.lineTo(xx, y + R * 0.3 - hh); }
    ctx.lineTo(x + R * 0.48, y + R * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(180,200,215,0.6)';
    ctx.beginPath(); ctx.moveTo(x - R * 0.1, y + R * 0.25); ctx.lineTo(x, y - R * 0.1); ctx.lineTo(x + R * 0.08, y + R * 0.25); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // a red sand dune: a long ridge, its sunny side light, its sharp crest, ripples in the sand
  function drawDune(ctx, x, y, R, rnd) {
    ctx.save();
    const lean = (rnd - 0.5) * R * 0.3;
    ctx.fillStyle = '#d99464'; ctx.strokeStyle = 'rgba(90,40,20,0.6)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x - R * 0.66, y + R * 0.38); ctx.quadraticCurveTo(x - R * 0.2 + lean, y - R * 0.5, x + R * 0.1 + lean, y - R * 0.32);
    ctx.quadraticCurveTo(x + R * 0.4, y - R * 0.05, x + R * 0.66, y + R * 0.38); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b8714a';
    ctx.beginPath(); ctx.moveTo(x + R * 0.1 + lean, y - R * 0.32); ctx.quadraticCurveTo(x + R * 0.4, y - R * 0.05, x + R * 0.66, y + R * 0.38); ctx.lineTo(x + R * 0.12, y + R * 0.38); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(120,60,30,0.5)'; ctx.lineWidth = 1;
    for (let k = 0; k < 3; k++) { const yy = y + R * (0.0 + k * 0.12); ctx.beginPath(); ctx.moveTo(x - R * (0.44 - k * 0.04), yy + R * 0.1); ctx.quadraticCurveTo(x - R * 0.2, yy, x + lean * 0.5, yy + R * 0.06); ctx.stroke(); }
    ctx.restore();
  }
  // a fallen conifer log of the Upland (a trunk of the Petrified Forest): a long brown log with its rings at the end
  function drawLog(ctx, x, y, R, rnd) {
    ctx.save(); ctx.translate(x, y + R * 0.1); ctx.rotate((rnd - 0.5) * 0.6);
    ctx.fillStyle = '#7a5a3c'; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.rect(-R * 0.6, -R * 0.17, R * 1.1, R * 0.34); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(40,25,10,0.5)'; ctx.lineWidth = 1;
    for (const yy of [-0.07, 0.05]) { ctx.beginPath(); ctx.moveTo(-R * 0.55, yy * R); ctx.lineTo(R * 0.45, (yy + 0.02) * R); ctx.stroke(); }
    // its stubs of branches
    ctx.strokeStyle = '#5d4630'; ctx.lineWidth = Math.max(2, R * 0.07);
    for (const xx of [-0.3, 0.1]) { ctx.beginPath(); ctx.moveTo(xx * R, -R * 0.15); ctx.lineTo((xx + 0.08) * R, -R * 0.3); ctx.stroke(); }
    // the cut end: rings in reddish stone (wood turned to quartz)
    ctx.fillStyle = '#c98a6a'; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(R * 0.5, 0, R * 0.1, R * 0.17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(110,40,40,0.7)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(R * 0.5, 0, R * 0.05, R * 0.09, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // a Dicroidium tree of the Polar Forest: a short trunk and a crown of leaves that fork in two like a Y
  function drawDicroTree(ctx, x, y, R, rnd) {
    ctx.save();
    ctx.fillStyle = '#6b4a2e'; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x - R * 0.09, y + R * 0.5); ctx.lineTo(x - R * 0.05, y - R * 0.12); ctx.lineTo(x + R * 0.05, y - R * 0.12); ctx.lineTo(x + R * 0.09, y + R * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineCap = 'round';
    const greens = ['#5f9a58', '#4b8550', '#79ad62'];
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k - 2) * 0.55 + (rnd - 0.5) * 0.2, L = R * 0.42, mx = x + Math.cos(a) * L * 0.45, my = y - R * 0.12 + Math.sin(a) * L * 0.45;
      ctx.strokeStyle = greens[k % 3]; ctx.lineWidth = Math.max(2, R * 0.08);
      ctx.beginPath(); ctx.moveTo(x, y - R * 0.12); ctx.lineTo(mx, my); ctx.stroke();
      for (const d of [-0.42, 0.42]) { ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + Math.cos(a + d) * L * 0.6, my + Math.sin(a + d) * L * 0.6); ctx.stroke(); }
    }
    ctx.restore();
  }
  // a tide pool on the coast, a dark pool in the swamp: water in a rim of sand or mud, a ripple ring
  // (session 16h: `lake` — a forest lake of the Lake Forest: a grassy rim, dark water and two water-lily pads)
  function drawPool(ctx, x, y, R, rnd, swamp, lake) {
    ctx.save();
    ctx.fillStyle = lake ? '#4f7f3f' : swamp ? '#5b5033' : '#d9c48e';
    ctx.beginPath(); ctx.ellipse(x, y + R * 0.05, R * 0.66, R * 0.46, rnd, 0, Math.PI * 2); ctx.fill();
    if (lake) { ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.2; ctx.stroke(); }
    ctx.fillStyle = lake ? '#2f6f96' : swamp ? '#2f5a4a' : '#3f9fc4';
    ctx.beginPath(); ctx.ellipse(x, y + R * 0.05, R * 0.52, R * 0.34, rnd, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(230,248,255,0.7)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(x - R * 0.08, y, R * 0.22, R * 0.12, rnd, 0, Math.PI * 2); ctx.stroke();
    if (lake) {
      ctx.fillStyle = '#6fae4a'; ctx.strokeStyle = 'rgba(20,50,20,0.7)'; ctx.lineWidth = 1;
      for (const [dx, dy, r] of [[0.2, 0.14, 0.1], [-0.24, 0.18, 0.08]]) { ctx.beginPath(); ctx.moveTo(x + dx * R, y + dy * R); ctx.arc(x + dx * R, y + dy * R, r * R, 0.4, Math.PI * 2 - 0.1); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#f4f0e8'; ctx.beginPath(); ctx.arc(x + R * 0.22, y + R * 0.12, R * 0.04, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // reeds of the swamp: a tuft of stems with brown heads
  function drawReeds(ctx, x, y, R, rnd) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      const bx = x + (k - 2.5) * R * 0.12, lean = (k - 2.5) * 0.06 + (rnd - 0.5) * 0.1, h = R * (0.7 + 0.12 * (k % 3));
      ctx.strokeStyle = '#7fa04a'; ctx.lineWidth = Math.max(1.5, R * 0.06);
      ctx.beginPath(); ctx.moveTo(bx, y + R * 0.45); ctx.lineTo(bx + lean * R * 3, y + R * 0.45 - h); ctx.stroke();
      if (k % 2) { ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = Math.max(3, R * 0.12); ctx.beginPath(); ctx.moveTo(bx + lean * R * 2.6, y + R * 0.45 - h * 0.85); ctx.lineTo(bx + lean * R * 2.9, y + R * 0.45 - h * 0.95); ctx.stroke(); }
    }
    ctx.restore();
  }

  // ── session 14d: the obstacles of chapter 5's fields ──
  // a fallen swamp-cypress log in the Delta's backwater: a dark pool, the log across it, and two cypress "knees"
  function drawCypressLog(ctx, x, y, R, rnd) {
    ctx.save();
    ctx.fillStyle = '#2f5a4a';
    ctx.beginPath(); ctx.ellipse(x, y + R * 0.12, R * 0.64, R * 0.38, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(230,248,255,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(x - R * 0.25, y + R * 0.3, R * 0.16, R * 0.06, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.translate(x, y + R * 0.05); ctx.rotate((rnd - 0.5) * 0.5);
    ctx.fillStyle = '#8a6a4a'; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-R * 0.62, -R * 0.12); ctx.lineTo(R * 0.48, -R * 0.16); ctx.lineTo(R * 0.5, R * 0.1); ctx.lineTo(-R * 0.6, R * 0.12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(60,35,15,0.55)'; ctx.lineWidth = 1;
    for (const yy of [-0.06, 0.03]) { ctx.beginPath(); ctx.moveTo(-R * 0.55, yy * R); ctx.lineTo(R * 0.42, (yy - 0.02) * R); ctx.stroke(); }
    // the torn root end
    ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = Math.max(1.5, R * 0.05); ctx.lineCap = 'round';
    for (const a of [-0.9, -0.3, 0.3, 0.9]) { ctx.beginPath(); ctx.moveTo(-R * 0.6, 0); ctx.lineTo(-R * 0.6 - Math.cos(a) * R * 0.16, Math.sin(a) * R * 0.2); ctx.stroke(); }
    ctx.restore();
    // the knees: short woody cones that stand out of the water
    ctx.save();
    ctx.fillStyle = '#7a5a3c'; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.2;
    for (const [dx, h] of [[0.36, 0.3], [0.5, 0.2]]) { ctx.beginPath(); ctx.moveTo(x + (dx - 0.07) * R, y + R * 0.38); ctx.quadraticCurveTo(x + dx * R, y + (0.38 - h * 1.6) * R, x + (dx + 0.07) * R, y + R * 0.38); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  }
  // a clump of ferns under the conifers (and on the Lowland): curved fronds with leaflets from one root
  function drawFerns(ctx, x, y, R, rnd) {
    ctx.save(); ctx.lineCap = 'round';
    const greens = ['#4f8f45', '#3d7a3a', '#6aa652'];
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k - 2) * 0.5 + (rnd - 0.5) * 0.2, L = R * (0.62 - 0.08 * Math.abs(k - 2));
      const bx = x, by = y + R * 0.45, ex = bx + Math.cos(a) * L, ey = by + Math.sin(a) * L, cx = bx + Math.cos(a) * L * 0.6 - Math.sin(a) * L * 0.0, cy = by + Math.sin(a) * L * 0.7;
      ctx.strokeStyle = greens[k % 3]; ctx.lineWidth = Math.max(1.5, R * 0.05);
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(cx, cy - R * 0.1, ex, ey + R * 0.12); ctx.stroke();
      ctx.lineWidth = Math.max(1.2, R * 0.04);
      for (let j = 1; j <= 4; j++) {
        const t = j / 5, px = bx + (ex - bx) * t, py = by + (ey + R * 0.12 - by) * t - Math.sin(t * Math.PI) * R * 0.08, w = R * 0.13 * (1 - t * 0.6);
        ctx.beginPath(); ctx.moveTo(px - w, py + w * 0.4); ctx.lineTo(px + w, py - w * 0.4); ctx.stroke();
      }
    }
    ctx.restore();
  }
  // a tree of the Polar Forest before the long night: a slim trunk and a crown of leaves turned gold (the polar trees
  // dropped their leaves for the dark winter), a little snow at its foot
  function drawPolarTree(ctx, x, y, R, rnd) {
    ctx.save();
    ctx.fillStyle = '#eef4f8';
    ctx.beginPath(); ctx.ellipse(x, y + R * 0.46, R * 0.4, R * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5d4630'; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x - R * 0.07, y + R * 0.48); ctx.lineTo(x - R * 0.04, y - R * 0.2); ctx.lineTo(x + R * 0.04, y - R * 0.2); ctx.lineTo(x + R * 0.07, y + R * 0.48); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#5d4630'; ctx.lineWidth = Math.max(1.2, R * 0.04); ctx.lineCap = 'round';
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x, y - R * 0.02); ctx.lineTo(x + d * R * 0.22, y - R * 0.22); ctx.stroke(); }
    const golds = ['#e2b23c', '#d08f2c', '#f0cc5a', '#b9852e'];
    ctx.strokeStyle = 'rgba(70,45,10,0.45)'; ctx.lineWidth = 1;
    for (let k = 0; k < 8; k++) {
      const a = k * 0.8 + rnd * 4, d = R * (0.08 + 0.2 * ((k * 3) % 5) / 4);
      ctx.fillStyle = golds[k % 4];
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * d * 1.2, y - R * 0.3 + Math.sin(a) * d, R * 0.14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  // a dinosaur nest on the Gondwana Plain (Auca Mahuevo): a low mound of sand with round eggs in a ring
  function drawEggMound(ctx, x, y, R, rnd) {
    ctx.save();
    ctx.fillStyle = '#c9a46a'; ctx.strokeStyle = 'rgba(90,60,25,0.6)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(x, y + R * 0.12, R * 0.6, R * 0.36, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#a7834e';
    ctx.beginPath(); ctx.ellipse(x, y + R * 0.08, R * 0.38, R * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2ead8'; ctx.strokeStyle = 'rgba(80,60,40,0.7)'; ctx.lineWidth = 1;
    const n = 5 + Math.round(rnd * 2);
    for (let k = 0; k < n; k++) {
      const a = k * Math.PI * 2 / n + rnd, ex = x + Math.cos(a) * R * 0.22, ey = y + R * 0.06 + Math.sin(a) * R * 0.1;
      ctx.beginPath(); ctx.arc(ex, ey, R * 0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(ex - R * 0.03, ey - R * 0.03, R * 0.03, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#f2ead8';
    }
    ctx.restore();
  }
  // a mound of white chalk ooze in the Chalk Sea's shallows, with dark flint nodules and a ripple of water round it
  function drawChalk(ctx, x, y, R, rnd) {
    ctx.save();
    ctx.strokeStyle = 'rgba(220,240,255,0.45)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(x, y + R * 0.2, R * 0.66, R * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#f4f1e6'; ctx.strokeStyle = 'rgba(90,100,110,0.7)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x - R * 0.5, y + R * 0.3); ctx.quadraticCurveTo(x - R * 0.42, y - R * 0.3, x - R * 0.05, y - R * 0.36);
    ctx.quadraticCurveTo(x + R * 0.4, y - R * 0.3, x + R * 0.5, y + R * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(150,160,170,0.6)'; ctx.lineWidth = 1;
    for (const yy of [-0.12, 0.05, 0.2]) { ctx.beginPath(); ctx.moveTo(x - R * (0.38 - Math.abs(yy)), y + yy * R); ctx.lineTo(x + R * (0.38 - Math.abs(yy)), y + (yy + 0.02) * R); ctx.stroke(); }
    ctx.fillStyle = '#4a4a52';
    for (const [dx, dy, r] of [[-0.2, -0.04, 0.07], [0.16, 0.12, 0.06], [0.05 + rnd * 0.1, -0.2, 0.05]]) { ctx.beginPath(); ctx.ellipse(x + dx * R, y + dy * R, r * R * 1.4, r * R, rnd, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  // a cluster of rudists on the Reef Shelf: clams shaped like cups and horns, standing close as a reef, lids on top
  function drawRudists(ctx, x, y, R, rnd) {
    ctx.save();
    const cols = ['#e8dcc0', '#d9c79c', '#f2e8d2'];
    const cups = [[-0.3, 0.32, 0.5], [0.0, 0.34, 0.66], [0.28, 0.3, 0.46], [-0.14, 0.42, 0.36], [0.16, 0.44, 0.34]];
    ctx.strokeStyle = 'rgba(80,60,40,0.7)'; ctx.lineWidth = 1.2;
    cups.forEach(([dx, foot, h], k) => {
      const bx = x + dx * R, by = y + foot * R, top = by - h * R * (0.9 + 0.2 * ((k + Math.round(rnd * 4)) % 3) / 2), w = R * 0.13;
      ctx.fillStyle = cols[k % 3];
      ctx.beginPath(); ctx.moveTo(bx - R * 0.03, by); ctx.lineTo(bx - w, top); ctx.lineTo(bx + w, top); ctx.lineTo(bx + R * 0.03, by); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(120,95,60,0.5)';
      for (let j = 1; j <= 2; j++) { const yy = by + (top - by) * j / 3, ww = R * 0.03 + (w - R * 0.03) * j / 3; ctx.beginPath(); ctx.moveTo(bx - ww, yy); ctx.lineTo(bx + ww, yy); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(80,60,40,0.7)';
      ctx.fillStyle = '#b79b6a'; ctx.beginPath(); ctx.ellipse(bx, top, w, R * 0.045, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
    ctx.restore();
  }

  // ── session 16h: the obstacles of chapter 6's fields ──
  // a birch of the Lake Forest: a white trunk with black marks, thin branches and a light round crown of small leaves
  function drawBirch(ctx, x, y, R, rnd) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x, y + R * 0.5, R * 0.3, R * 0.08, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f1eee6'; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.2;
    const lean = (rnd - 0.5) * R * 0.12;
    ctx.beginPath(); ctx.moveTo(x - R * 0.08, y + R * 0.5); ctx.lineTo(x - R * 0.04 + lean, y - R * 0.2); ctx.lineTo(x + R * 0.04 + lean, y - R * 0.2); ctx.lineTo(x + R * 0.08, y + R * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2a2a2a';
    for (const [t, d] of [[0.15, -1], [0.35, 1], [0.55, -1], [0.75, 1]]) { const yy = y + R * 0.5 - t * R * 0.7; ctx.fillRect(x + lean * t + (d < 0 ? -R * 0.06 : R * 0.0), yy, R * 0.06, Math.max(1, R * 0.035)); }
    ctx.strokeStyle = '#5d4630'; ctx.lineWidth = Math.max(1, R * 0.03); ctx.lineCap = 'round';
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + lean * 0.8, y - R * 0.05); ctx.lineTo(x + lean + d * R * 0.2, y - R * 0.25); ctx.stroke(); }
    const greens = ['#8cc15a', '#a9d26a', '#6fa648'];
    ctx.strokeStyle = 'rgba(30,60,20,0.5)'; ctx.lineWidth = 1;
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9 + rnd * 5, d = R * (0.08 + 0.2 * ((k * 3) % 5) / 4);
      ctx.fillStyle = greens[k % 3];
      ctx.beginPath(); ctx.arc(x + lean + Math.cos(a) * d * 1.2, y - R * 0.36 + Math.sin(a) * d * 0.9, R * 0.18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  // a pine of the Amber Forest: a brown trunk, a dark narrow crown, and golden drops of resin running down the bark
  function drawAmberPine(ctx, x, y, R, rnd) {
    ctx.save();
    ctx.fillStyle = '#7a5532'; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x - R * 0.1, y + R * 0.52); ctx.lineTo(x - R * 0.05, y - R * 0.1); ctx.lineTo(x + R * 0.05, y - R * 0.1); ctx.lineTo(x + R * 0.1, y + R * 0.52); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3f7a4a';
    for (let k = 0; k < 3; k++) {
      const top = y - R * 0.7 + k * R * 0.22, w = R * (0.24 + k * 0.1), bot = top + R * 0.4;
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + w, bot); ctx.lineTo(x - w, bot); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#f0a830'; ctx.strokeStyle = 'rgba(90,50,10,0.8)'; ctx.lineWidth = 1;
    for (const [dx, dy, r] of [[0.06, 0.12, 0.06], [-0.05, 0.3, 0.05]]) {
      ctx.beginPath(); ctx.ellipse(x + dx * R, y + dy * R, r * R * 0.75, r * R * 1.1, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,240,180,0.9)'; ctx.beginPath(); ctx.arc(x + R * 0.045, y + R * 0.1, R * 0.018, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // a tussock of grass on the Steppe (green-grey) or the dry Prairie (straw): a dense tuft of blades from one clump
  function drawTussock(ctx, x, y, R, rnd, dry) {
    ctx.save(); ctx.lineCap = 'round';
    ctx.fillStyle = dry ? '#8f7a4a' : '#6b7444'; ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(x, y + R * 0.36, R * 0.4, R * 0.14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const cols = dry ? ['#d8c27a', '#c4a85c', '#e6d394'] : ['#9aa85e', '#b7bf72', '#7f914c'];
    for (let k = 0; k < 11; k++) {
      const t = k / 10, bx = x + (t - 0.5) * R * 0.6, a = -Math.PI / 2 + (t - 0.5) * 1.6 + Math.sin(k * 7 + rnd * 9) * 0.12, L = R * (0.5 + 0.2 * Math.sin(k * 2.1 + rnd * 5) + 0.15 * (1 - Math.abs(t - 0.5) * 2));
      ctx.strokeStyle = 'rgba(40,40,20,0.55)'; ctx.lineWidth = Math.max(2.2, R * 0.08);
      ctx.beginPath(); ctx.moveTo(bx, y + R * 0.36); ctx.quadraticCurveTo(bx + Math.cos(a) * L * 0.4, y + R * 0.36 + Math.sin(a) * L * 0.7, bx + Math.cos(a) * L, y + R * 0.36 + Math.sin(a) * L * 0.85); ctx.stroke();
      ctx.strokeStyle = cols[k % 3]; ctx.lineWidth = Math.max(1.2, R * 0.045);
      ctx.beginPath(); ctx.moveTo(bx, y + R * 0.36); ctx.quadraticCurveTo(bx + Math.cos(a) * L * 0.4, y + R * 0.36 + Math.sin(a) * L * 0.7, bx + Math.cos(a) * L, y + R * 0.36 + Math.sin(a) * L * 0.85); ctx.stroke();
    }
    ctx.restore();
  }
  // an acacia of the Savanna: a thin forked trunk and a wide flat crown like an umbrella
  function drawAcacia(ctx, x, y, R, rnd) {
    ctx.save(); ctx.lineCap = 'round';
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x, y + R * 0.48, R * 0.5, R * 0.09, 0, 0, Math.PI * 2); ctx.fill();
    const top = y - R * 0.28;
    for (const [w, c] of [[Math.max(3.5, R * 0.12), 'rgba(0,0,0,0.6)'], [Math.max(2, R * 0.075), '#6b4a2e']]) {
      ctx.strokeStyle = c; ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(x, y + R * 0.48); ctx.lineTo(x, y + R * 0.05); ctx.lineTo(x - R * 0.28, top + R * 0.04); ctx.moveTo(x, y + R * 0.05); ctx.lineTo(x + R * 0.26, top + R * 0.02); ctx.moveTo(x, y - R * 0.02); ctx.lineTo(x + R * 0.02, top); ctx.stroke();
    }
    ctx.fillStyle = '#7f9a3e'; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x - R * 0.62, top + R * 0.06); ctx.quadraticCurveTo(x - R * 0.5, top - R * 0.2, x - R * 0.1, top - R * 0.24); ctx.quadraticCurveTo(x + R * 0.4, top - R * 0.24, x + R * 0.62, top + R * 0.04);
    ctx.quadraticCurveTo(x, top + R * 0.12, x - R * 0.62, top + R * 0.06); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(200,220,120,0.5)'; ctx.beginPath(); ctx.ellipse(x - R * 0.1 + rnd * R * 0.1, top - R * 0.12, R * 0.3, R * 0.05, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // a termite mound of the Savanna: a tall red-brown tower of mud with a few knobby towers round it
  function drawTermiteMound(ctx, x, y, R, rnd) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x, y + R * 0.46, R * 0.42, R * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b06a3e'; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x - R * 0.36, y + R * 0.46); ctx.quadraticCurveTo(x - R * 0.28, y + R * 0.1, x - R * 0.16, y + R * 0.0); ctx.quadraticCurveTo(x - R * 0.14, y - R * 0.5, x - R * 0.02, y - R * 0.62);
    ctx.quadraticCurveTo(x + R * 0.1, y - R * 0.5, x + R * 0.08, y - R * 0.2); ctx.quadraticCurveTo(x + R * 0.2, y - R * 0.3, x + R * 0.22, y - R * 0.12); ctx.quadraticCurveTo(x + R * 0.26, y + R * 0.1, x + R * 0.38, y + R * 0.46); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(80,35,15,0.55)'; ctx.lineWidth = 1;
    for (const [x0, y0, x1, y1] of [[-0.06, -0.45, -0.1, 0.1], [0.04, -0.2, 0.0, 0.3], [-0.22, 0.1, -0.2, 0.4]]) { ctx.beginPath(); ctx.moveTo(x + x0 * R, y + y0 * R); ctx.lineTo(x + x1 * R, y + y1 * R); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,220,180,0.2)'; ctx.beginPath(); ctx.ellipse(x - R * 0.12, y - R * 0.1, R * 0.05, R * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // a giant of the Rainforest: a trunk on wide buttress roots, a tall dense crown of dark and bright greens, a liana
  function drawJungleTree(ctx, x, y, R, rnd) {
    ctx.save();
    ctx.fillStyle = '#6b5236'; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(x - R * 0.42, y + R * 0.52); ctx.quadraticCurveTo(x - R * 0.12, y + R * 0.4, x - R * 0.08, y - R * 0.1); ctx.lineTo(x + R * 0.08, y - R * 0.1);
    ctx.quadraticCurveTo(x + R * 0.12, y + R * 0.4, x + R * 0.42, y + R * 0.52); ctx.lineTo(x + R * 0.14, y + R * 0.5); ctx.lineTo(x, y + R * 0.38); ctx.lineTo(x - R * 0.14, y + R * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    const greens = ['#1f6a3a', '#2f8a46', '#17552e', '#45a050'];
    ctx.strokeStyle = 'rgba(0,30,10,0.55)'; ctx.lineWidth = 1;
    for (let k = 0; k < 9; k++) {
      const a = k * 0.7 + rnd * 6, d = R * (0.05 + 0.26 * ((k * 4) % 7) / 6);
      ctx.fillStyle = greens[k % 4];
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * d * 1.2, y - R * 0.34 + Math.sin(a) * d * 0.7, R * (0.15 + 0.04 * (k % 2)), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // a liana hanging from the crown
    ctx.strokeStyle = '#4f7f2a'; ctx.lineWidth = Math.max(1.2, R * 0.04); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + R * 0.3, y - R * 0.2); ctx.quadraticCurveTo(x + R * 0.4, y + R * 0.05, x + R * 0.32, y + R * 0.3); ctx.stroke();
    ctx.fillStyle = '#6fbf4a';
    for (const t of [0.35, 0.7]) { ctx.beginPath(); ctx.ellipse(x + R * (0.36 + 0.02 * t), y + R * (-0.2 + 0.5 * t), R * 0.05, R * 0.025, 0.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  // blocks of ice in Antarctica: tilted white slabs with blue shadow sides and a crack, snow drifted at their foot
  function drawIceBlock(ctx, x, y, R, rnd) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(x, y + R * 0.4, R * 0.58, R * 0.14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(50,90,130,0.8)'; ctx.lineWidth = 1.4;
    const slab = (bx, h, w, lean) => {
      ctx.fillStyle = '#f4fafd';
      ctx.beginPath(); ctx.moveTo(bx - w, y + R * 0.4); ctx.lineTo(bx - w * 0.7 + lean, y + R * 0.4 - h); ctx.lineTo(bx + w * 0.4 + lean, y + R * 0.4 - h * 1.08); ctx.lineTo(bx + w * 0.5, y + R * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#9cc4e0';
      ctx.beginPath(); ctx.moveTo(bx + w * 0.4 + lean, y + R * 0.4 - h * 1.08); ctx.lineTo(bx + w, y + R * 0.4 - h * 0.8); ctx.lineTo(bx + w, y + R * 0.4); ctx.lineTo(bx + w * 0.5, y + R * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke();
    };
    slab(x - R * 0.22, R * (0.55 + rnd * 0.15), R * 0.22, R * 0.05);
    slab(x + R * 0.2, R * 0.75, R * 0.24, -R * 0.04);
    ctx.strokeStyle = 'rgba(70,120,170,0.7)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + R * 0.12, y - R * 0.3); ctx.lineTo(x + R * 0.18, y - R * 0.1); ctx.lineTo(x + R * 0.12, y + R * 0.1); ctx.stroke();
    ctx.restore();
  }
  // a rock on the Shallow Shelf: a dark stone in the clear water with brown seaweed waving from it and a ripple ring
  function drawWeedRock(ctx, x, y, R, rnd) {
    ctx.save();
    ctx.strokeStyle = 'rgba(220,245,255,0.5)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(x, y + R * 0.22, R * 0.64, R * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
      const bx = x + (k - 1.5) * R * 0.16, h = R * (0.45 + 0.12 * ((k + Math.round(rnd * 3)) % 3)), sw = (k % 2 ? 1 : -1) * R * 0.1;
      ctx.strokeStyle = 'rgba(40,30,10,0.55)'; ctx.lineWidth = Math.max(2.5, R * 0.09);
      ctx.beginPath(); ctx.moveTo(bx, y); ctx.bezierCurveTo(bx + sw, y - h * 0.4, bx - sw, y - h * 0.7, bx + sw * 0.5, y - h); ctx.stroke();
      ctx.strokeStyle = '#a0862e'; ctx.lineWidth = Math.max(1.4, R * 0.05);
      ctx.beginPath(); ctx.moveTo(bx, y); ctx.bezierCurveTo(bx + sw, y - h * 0.4, bx - sw, y - h * 0.7, bx + sw * 0.5, y - h); ctx.stroke();
    }
    ctx.fillStyle = '#5f6670'; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(x, y + R * 0.14, R * 0.46, R * 0.28, rnd * 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.ellipse(x - R * 0.14, y + R * 0.04, R * 0.18, R * 0.08, 0, 0, Math.PI * 2); ctx.fill();
    // a few barnacles
    ctx.fillStyle = '#e8e2d4';
    for (const [dx, dy] of [[0.16, 0.2], [0.24, 0.12], [-0.2, 0.26]]) { ctx.beginPath(); ctx.arc(x + dx * R, y + dy * R, R * 0.035, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  // kelp of the Coastal Sea: tall brown-olive stalks with long blades and round floats, rising from the sea floor
  function drawKelp(ctx, x, y, R, rnd) {
    ctx.save(); ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      const bx = x + (k - 1) * R * 0.24, h = R * (0.95 + 0.15 * ((k + Math.round(rnd * 2)) % 2)), sw = (k % 2 ? 1 : -1) * R * 0.12;
      const px = (t) => bx + Math.sin(t * Math.PI * 1.5 + k) * sw, py = (t) => y + R * 0.5 - t * h;
      ctx.strokeStyle = 'rgba(30,25,5,0.6)'; ctx.lineWidth = Math.max(2.5, R * 0.08);
      ctx.beginPath(); for (let t = 0; t <= 1.001; t += 0.1) (t ? ctx.lineTo : ctx.moveTo).call(ctx, px(t), py(t)); ctx.stroke();
      ctx.strokeStyle = '#7a6a28'; ctx.lineWidth = Math.max(1.4, R * 0.045);
      ctx.beginPath(); for (let t = 0; t <= 1.001; t += 0.1) (t ? ctx.lineTo : ctx.moveTo).call(ctx, px(t), py(t)); ctx.stroke();
      for (const t of [0.3, 0.55, 0.8]) {
        const d = (Math.round(t * 10) % 2 ? 1 : -1);
        ctx.fillStyle = '#9a8a34'; ctx.strokeStyle = 'rgba(30,25,5,0.6)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(px(t) + d * R * 0.1, py(t) - R * 0.03, R * 0.12, R * 0.04, d * -0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#c4a84a'; ctx.beginPath(); ctx.arc(px(t), py(t), R * 0.035, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // part: 'body' the rings, the picture and its marks; 'badges' the pH dot, the count, the shots and the target's mark
  function drawStack(ctx, s, n, st, now, part) {
    const R = L.R;
    let p = posOf(s);
    // a strike: the attacker nudges towards its target, the target flashes
    let flash = 0, fade = 1;
    if (cur && cur.kind === 'hit') {
      const k = clamp((now - cur.t0) / cur.dur, 0, 1), bump = Math.sin(Math.PI * Math.min(1, k * 1.6));
      if (cur.a === s.id) { const t = stackById(B, cur.t); if (t) { const q = posOf(t), d = Math.hypot(q.x - p.x, q.y - p.y) || 1, m = Math.min(R * 0.35, d * 0.3); p = { x: p.x + (q.x - p.x) / d * m * bump, y: p.y + (q.y - p.y) / d * m * bump }; } }
      if (cur.t === s.id) { flash = bump; if (cur.after <= 0) fade = 1 - k; }
    }
    if (n <= 0 && fade >= 1) fade = 0.35;
    ctx.save();
    ctx.globalAlpha = fade;
    const mark = st.marks && st.marks[s.id];
    if (part === 'badges') { drawBadges(ctx, s, n, p, mark); ctx.restore(); return; }
    if (mark && mark.kind === 'hit') {
      ctx.strokeStyle = '#ff5252'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, R * 0.78, 0, Math.PI * 2); ctx.stroke();
    } else if (mark) aimRing(ctx, p.x, p.y, R * 0.78);
    if (st.preview && st.preview.target === s.id) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(p.x, p.y, R * 0.86, 0, Math.PI * 2); ctx.stroke();
    }
    if (st.pickStacks && st.pickStacks.includes(s.id)) {
      ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 3; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(p.x, p.y, R * 0.8, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    // a shield under a defending or rolled-up stack, a bubble round a cyst
    if (s.defend || s.shield || s.huddle) {
      ctx.fillStyle = 'rgba(110,166,230,0.28)'; ctx.strokeStyle = 'rgba(160,200,255,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + R * 0.3, R * 0.62, R * 0.22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // session 12d: a flyer hovers a little higher over its own shadow on the ground
    const lift = s.traits && s.traits.includes('fly') && s.n > 0 ? R * 0.2 : 0;
    if (lift) {
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y + R * 0.34, R * 0.46, R * 0.13, 0, 0, Math.PI * 2); ctx.fill();
    }
    // session 14b: a picture taller than its box (the sauropods) rises above the hex, its feet where they are, and is
    // lowered only as far as the field's top edge needs
    const pic = R * 1.45, py = p.y - R * 0.05 - lift, tall = Art.tallOf(s.u);
    Art.unit(s.u, ctx, p.x, py, pic, { flip: s.side === 'n', tall: tall > 1 ? clamp((py + pic / 2 - 2) / pic, 1, tall) : false });
    if (flash > 0) {
      ctx.globalAlpha = fade * flash * 0.55; ctx.fillStyle = '#ff3b30';
      ctx.beginPath(); ctx.arc(p.x, p.y, R * 0.62, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = fade;
    }
    if (s.cyst) {
      ctx.strokeStyle = 'rgba(200,230,255,0.9)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, R * 0.7, 0, Math.PI * 2); ctx.stroke();
    }
    // session 13b, the Reptiles' instincts: a small sun over a basking stack, a dashed ring round one that will drop its
    // tail, sound waves beside an enemy scared by a boom
    if (s.n > 0 && s.bask) {
      const sx = p.x, sy = p.y - R * 0.62, sr = R * 0.13;
      ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 2;
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * sr * 1.4, sy + Math.sin(a) * sr * 1.4); ctx.lineTo(sx + Math.cos(a) * sr * 2.1, sy + Math.sin(a) * sr * 2.1); ctx.stroke(); }
      ctx.fillStyle = '#ffd54a'; ctx.strokeStyle = 'rgba(10,15,25,0.9)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    if (s.n > 0 && s.tail && s.tail === B.round) {
      ctx.strokeStyle = 'rgba(255,224,130,0.95)'; ctx.lineWidth = 2.5; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.arc(p.x, p.y, R * 0.72, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    // session 16d: claw marks on an enemy that the pack surrounds, sound arcs over a stack warned by the alarm call, a
    // coil round a held stack
    if (s.n > 0 && s.packTo) {
      ctx.strokeStyle = '#ff8a65'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(p.x + R * (0.38 + k * 0.1), p.y - R * 0.45); ctx.lineTo(p.x + R * (0.28 + k * 0.1), p.y - R * 0.15); ctx.stroke(); }
      ctx.lineCap = 'butt';
    }
    if (s.n > 0 && s.alarmTo) {
      ctx.strokeStyle = '#ffe082'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (let k = 1; k <= 2; k++) { ctx.beginPath(); ctx.arc(p.x, p.y - R * 0.55, R * 0.12 * k, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
      ctx.lineCap = 'butt';
    }
    if (s.n > 0 && s.held) {
      ctx.strokeStyle = 'rgba(150,190,90,0.95)'; ctx.lineWidth = 3;
      for (const dy of [-0.2, 0.05, 0.3]) { ctx.beginPath(); ctx.ellipse(p.x, p.y + dy * R, R * 0.55, R * 0.12, 0, 0, Math.PI * 2); ctx.stroke(); }
    }
    if (s.n > 0 && s.boomTo) {
      ctx.strokeStyle = '#f3c4ff'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.arc(p.x - R * 0.42, p.y + R * 0.05, R * 0.1 * k, Math.PI * 0.7, Math.PI * 1.3); ctx.stroke(); }
      ctx.lineCap = 'butt';
    }
    ctx.restore();
  }

  // the badges of a stack, drawn after every picture (session 14b): the pH dot (top left), the count (bottom right), a
  // shooter's shots (top right) and the mark of a target on the player's turn
  function drawBadges(ctx, s, n, p, mark) {
    const R = L.R;
    const dot = R * 0.17, dx = p.x - R * 0.55, dy = p.y - R * 0.5;
    ctx.fillStyle = PH_COLOR[s.body] || PH_COLOR.neutral;
    ctx.strokeStyle = s.body === 'limestone' ? PH_COLOR.neutral : 'rgba(10,15,25,0.9)'; ctx.lineWidth = s.body === 'limestone' ? 3 : 1.5;
    ctx.beginPath(); ctx.arc(dx, dy, dot, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const txt = fmtStack(Math.max(0, n));
    const fs = Math.max(12, Math.round(R * 0.42));
    ctx.font = '700 ' + fs + 'px "Segoe UI", Arial, sans-serif';
    const w = ctx.measureText(txt).width + fs * 0.6, h = fs * 1.25;
    const bx = p.x + R * 0.72 - w, by = p.y + R * 0.78 - h;
    ctx.fillStyle = SIDE_COLOR[s.side]; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.2;
    roundRect(ctx, bx, by, w, h, h / 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, bx + w / 2, by + h / 2 + 1);
    // a shooter's bow badge with its shots left (top right)
    if (UNITS[s.u].shots > 0) {
      const r = Math.max(7, R * 0.21), sf = Math.max(10, Math.round(R * 0.32)), st2 = String(s.shots);
      ctx.font = '700 ' + sf + 'px "Segoe UI", Arial, sans-serif';
      const tw = ctx.measureText(st2).width, pw = 2 * r + tw + r * 0.6, right = p.x + R * 0.84, cy = p.y - R * 0.52;
      ctx.fillStyle = 'rgba(12,18,28,0.92)'; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.2;
      roundRect(ctx, right - pw, cy - r, pw, 2 * r, r); ctx.fill(); ctx.stroke();
      Art.shooterMark(ctx, right - pw + r, cy, r, { off: s.shots <= 0 });
      ctx.fillStyle = s.shots > 0 ? '#fff' : '#9aa7b3'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(st2, right - pw + 2 * r + tw / 2 + r * 0.15, cy + 1);
    }
    // the mark of a target on the player's turn: a sword for a melee strike (bottom left), the shot's penalty for a shot
    // (left, under the pH dot: "×0.5")
    if (mark && mark.kind === 'hit') Art.meleeMark(ctx, p.x - R * 0.56, p.y + R * 0.5, Math.max(7, R * 0.22));
    else if (s.comfort) Art.comfortMark(ctx, p.x - R * 0.56, p.y + R * 0.5, Math.max(7, R * 0.2));
    else if (mark && mark.pen) {
      const t2 = '×' + fmtDec(mark.pen, 2).replace(/([.,]\d)0$/, '$1'), pf = Math.max(10, Math.round(R * 0.3));
      ctx.font = '800 ' + pf + 'px "Segoe UI", Arial, sans-serif';
      const pw = ctx.measureText(t2).width + pf * 0.5, ph = pf * 1.25, px = p.x - R * 0.94, py = p.y + R * 0.06 - ph / 2;
      ctx.fillStyle = '#5a3b00'; ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 1.5;
      roundRect(ctx, px, py, pw, ph, ph / 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffe082'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(t2, px + pw / 2, py + ph / 2 + 1);
    }
  }

  // the aim on an enemy a shooter can shoot: an amber ring with four ticks across it
  function aimRing(ctx, x, y, r) {
    ctx.save();
    ctx.strokeStyle = 'rgba(10,15,25,0.8)'; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
      ctx.lineWidth = 5.5; ctx.strokeStyle = 'rgba(10,15,25,0.8)';
      ctx.beginPath(); ctx.moveTo(x + c * r * 0.78, y + s * r * 0.78); ctx.lineTo(x + c * r * 1.2, y + s * r * 1.2); ctx.stroke();
      ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffb300';
      ctx.beginPath(); ctx.moveTo(x + c * r * 0.78, y + s * r * 0.78); ctx.lineTo(x + c * r * 1.2, y + s * r * 1.2); ctx.stroke();
    }
    ctx.restore();
  }

  // notes 2 · battle: the way of the chosen move or melee attack — white dots on the hexes the stack swims through
  // (sim/battle.js pathTo, the shortest way around obstacles), so the player sees it will not walk around the target;
  // none for a flyer's jump, a strike from where it stands or a shot
  function drawWay(ctx, st, act) {
    const pv = st.preview, reach = st.reach;
    if (!pv || !reach || reach.fly) return;
    const to = pv.kind === 'move' ? pv.hex : pv.kind === 'attack' ? pv.from : -1;
    if (!(to >= 0) || to === hexIdx(act.c, act.r) || !(reach.dist[to] > 0)) return;
    const way = pathTo(reach, act, to);
    const R = L.R, o = centre(act.c, act.r), pts = [o].concat(way.map((i) => { const h = hexOf(i); return centre(h.c, h.r); }));
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.strokeStyle = 'rgba(10,15,25,0.8)'; ctx.lineWidth = 1.2;
    // a dot at each step's middle and on every hex passed (not on the last one: it has its own marker)
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1], b = pts[k], dots = [{ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, r: 0.09 }];
      if (k < pts.length - 1) dots.push({ x: b.x, y: b.y, r: 0.13 });
      for (const d of dots) { ctx.beginPath(); ctx.arc(d.x, d.y, R * d.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    }
    ctx.restore();
  }

  // the sides of a melee attack being chosen: on every hex it can strike from, an arrow into the target; the chosen one
  // bright yellow on a lit hex, the others dim white (st.sides: the hexes, st.preview: { target, from })
  function drawSides(ctx, st) {
    const pv = st.preview;
    if (!pv || pv.kind !== 'attack' || !st.sides || !st.sides.length) return;
    const t = stackById(B, pv.target);
    if (!t) return;
    const R = L.R, q = centre(t.c, t.r);
    const list = st.sides.slice().sort((a, b) => (a === pv.from) - (b === pv.from));   // the chosen one last, on top
    for (const i of list) {
      const h = hexOf(i), p = centre(h.c, h.r), on = i === pv.from;
      const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, vx = -uy, vy = ux;
      ctx.save();
      if (on) {
        hexPath(ctx, p.x, p.y, R * 0.92);
        ctx.fillStyle = 'rgba(255,213,74,0.22)'; ctx.fill();
        ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 4]); ctx.stroke(); ctx.setLineDash([]);
      }
      // the arrow: from behind the centre to just across the edge into the target's hex
      const b0 = -0.3 * R, tip = 1.0 * R, neck = 0.5 * R, sw = (on ? 0.12 : 0.09) * R, hw = (on ? 0.34 : 0.26) * R;
      const P = (a, w) => [p.x + ux * a + vx * w, p.y + uy * a + vy * w];
      const pts = [P(b0, sw), P(neck, sw), P(neck, hw), P(tip, 0), P(neck, -hw), P(neck, -sw), P(b0, -sw)];
      ctx.beginPath(); pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
      ctx.globalAlpha = on ? 1 : 0.62;
      ctx.lineJoin = 'round';
      ctx.fillStyle = on ? '#ffd54a' : '#e8f1f8'; ctx.strokeStyle = 'rgba(10,15,25,0.9)'; ctx.lineWidth = on ? 2.5 : 1.8;
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  function drawFloats(ctx, now) {
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i], k = (now - f.t0) / f.dur;
      if (k >= 1) { floats.splice(i, 1); continue; }
      if (k < 0) continue;
      const fs = Math.max(13, Math.round(L.R * (f.big ? 0.55 : 0.4)));
      ctx.font = '800 ' + fs + 'px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.globalAlpha = 1 - k * k;
      // (session 16d: a word over a stack of the first column is kept inside the field's left edge)
      const x = Math.max(f.x, ctx.measureText(f.text).width / 2 + 4);
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,15,25,0.9)';
      ctx.strokeText(f.text, x, f.y - k * L.R * 0.7);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, x, f.y - k * L.R * 0.7);
      ctx.globalAlpha = 1;
    }
  }

  return { show, hide, busy, skip, layout, centre, hexAtPoint, get L() { return L; }, get battle() { return B; }, PH_COLOR };
})();
