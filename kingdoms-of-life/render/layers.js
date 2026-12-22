'use strict';

// Kingdoms of Life — the map layers (session 10c, spec/adventure.md › Map layers): two overlays over the ground that
// answer the chapter's two questions on the map itself instead of in a list.
//   - Danger: each neutral's zone (its tile and the eight around it) in the colour of its strength word against the
//     selected Leader (STRENGTH_WORDS tones: green weaker, yellow equal, red stronger, the same as the labels), an
//     awake hunter's way for tomorrow (red tiles) and its range (a dashed red line: inside it, it goes for the player's
//     settlements and sources, HUNTER_RANGE steps), and before the catastrophe the biomes that vanish (red hatching)
//     or change (yellow hatching, with the new condition's icon) — threatOf; session 11e: in a catastrophe in pulses
//     (chapter 2) those of one pulse (setStep; the next one by default, threatStep).
//   - Life: for the selected Leader's army, or the creatures the capital can hire now (`who`), each tile is green
//     (every stack can live here), yellow (some can) or red (none: the travel penalty), with the icons of the
//     conditions they cannot stand (❄ ⬇ ◌, drawn by the Icons engine); the biomes that stay after the catastrophe and
//     have no surviving settlement yet get a gold dashed border and a gold star on their free sites — the survival goal
//     ("Will survive: X of K") read on the map.
// The tints are drawn into one offscreen canvas (LAYER_PX a tile) rebuilt only when what it shows changes (its key:
// the mode, the day, the selected Leader and its army, the neutrals, the colonies, the owned objects, the seen tiles);
// a frame only copies its visible part, like the ground, then draws the few badges. Only seen tiles are tinted. The
// mode lives in this module (not in the save); ui/layers.js has the button, the legend and the key T. No DOM besides
// the offscreen canvas. Used by render/adventure.js (Layers.drawUnder / drawOver), ui/layers.js and the tools.

const Layers = (() => {
  const LAYER_PX = 32;                     // px of a tile in the cached layer (drawn smoothed)
  const TONE = { weak: '62,196,109', equal: '242,194,48', strong: '255,74,61' };
  const WORD_ALPHA = [0.26, 0.34, 0.4, 0.46, 0.58];   // by the index of the strength word (very weak … very strong)
  const LIFE = ['255,74,61', '242,194,48', '62,196,109'];   // red, yellow, green
  const LIFE_ALPHA = [0.72, 0.7, 0.62];
  const VEIL = 'rgba(40,46,52,0.5)';       // the life layer greys the ground first, so its colours read over every biome
  const GOLD = '#ffd54a';
  let mode = 'off', who = 'army', stepSel = 0;   // stepSel (session 11e): the pulse the Danger layer shows (0: the next one)
  let cv = null, key = '', info = null;
  let onChange = null;

  const modes = ['off', 'danger', 'life'];
  function set(m) { if (!modes.includes(m)) m = 'off'; if (m !== mode) { mode = m; key = ''; fire(); } }
  function cycle() { set(modes[(modes.indexOf(mode) + 1) % modes.length]); return mode; }
  function setWho(w) { if (w !== who) { who = w === 'hire' ? 'hire' : 'army'; key = ''; fire(); } }
  // session 11e: a catastrophe in pulses (chapter 2): the Danger layer shows one pulse (1-based), the next one by default
  function step() { const done = pulsesDone(), n = catPulses().length; return clamp(stepSel > done ? stepSel : done + 1, 1, n); }
  function setStep(k) { if (k !== stepSel) { stepSel = k; key = ''; fire(); } }
  function fire() { if (typeof Render !== 'undefined') Render.dirty(); if (onChange) onChange(mode); }

  // the creatures the life layer is about → [{ u, v }]: the Leader's stacks, or the capital's Nests' creatures
  function lifeSet() {
    if (who === 'army') { const l = selLeader(); return l ? l.army.filter((s) => s.n > 0).map((s) => ({ u: s.u, v: s.v || null })) : []; }
    const cap = G.colonies.find((c) => c.capital && !c.dead);
    const out = [];
    if (cap) for (let t = 1; t <= 5; t++) if (cap.b['nest' + t]) for (const x of nestUnits(t)) out.push({ u: x.u, v: x.v || null });
    return out;
  }
  // the biomes that stay after the catastrophe and have no settlement that would survive it (the survival goal)
  function needLife() {
    if (G.after) return [];
    const have = survivingBiomes();
    return biomesAfter().filter((b) => !have.includes(b));
  }

  // what decides the layer's look; the layer is rebuilt only when it changes
  function stateKey() {
    const l = selLeader();
    const base = [mode, who, G.day, G.after ? 1 : 0, pulsesDone(), step(), G.sel, l ? l.x + ',' + l.y + ':' + JSON.stringify([l.army, l.att, l.def, l.ins, l.mol, l.skills]) : '',
      G.map.seen.join('')];
    if (mode === 'danger') {
      base.push(G.neutrals.map((n) => n.id + ':' + n.x + ',' + n.y + ':' + armyCount(n.army) + (n.active ? 'a' : '') + (n.guards ? 'g' : '')).join(';'));
      base.push(G.colonies.map((c) => c.x + ',' + c.y).join(';'), G.objects.filter((o) => o.owner === 'player').map((o) => o.id).join(','));
      base.push(G.leaders.map((x) => x.x + ',' + x.y).join(';'));
    } else {
      base.push(JSON.stringify(G.colonies.map((c) => [c.x, c.y, c.garrison, c.b])), JSON.stringify(G.evo), G.leaders.map((x) => x.x + ',' + x.y).join(';'),
        G.objects.filter((o) => o.t === 'site').map((o) => o.x + ',' + o.y).join(';'), G.neutrals.map((n) => n.x + ',' + n.y).join(';'));
    }
    return base.join('|');
  }

  // ── building the cached layer ──
  let patterns = {};
  function hatch(g, rgb) {
    if (patterns[rgb]) return patterns[rgb];
    const p = document.createElement('canvas'), s = 10;
    p.width = p.height = s;
    const c = p.getContext('2d');
    c.strokeStyle = 'rgba(' + rgb + ',0.75)'; c.lineWidth = 3; c.lineCap = 'square';
    c.beginPath(); c.moveTo(-2, s + 2); c.lineTo(s + 2, -2); c.moveTo(-2, 2); c.lineTo(2, -2); c.moveTo(s - 2, s + 2); c.lineTo(s + 2, s - 2); c.stroke();
    return (patterns[rgb] = g.createPattern(p, 'repeat'));
  }

  // the edges of a set of tiles (a mask) as line segments, for a border
  function edges(g, mask, P, inset) {
    const d = inset === undefined ? 1.5 : inset;
    const W = G.map.w, H = G.map.h;
    g.beginPath();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!mask[idx(x, y)]) continue;
      const out = (tx, ty) => !inMap(tx, ty) || !mask[idx(tx, ty)];
      if (out(x, y - 1)) { g.moveTo(x * P, y * P + d); g.lineTo((x + 1) * P, y * P + d); }
      if (out(x, y + 1)) { g.moveTo(x * P, (y + 1) * P - d); g.lineTo((x + 1) * P, (y + 1) * P - d); }
      if (out(x - 1, y)) { g.moveTo(x * P + d, y * P); g.lineTo(x * P + d, (y + 1) * P); }
      if (out(x + 1, y)) { g.moveTo((x + 1) * P - d, y * P); g.lineTo((x + 1) * P - d, (y + 1) * P); }
    }
    g.stroke();
  }

  // the tiles within HUNTER_RANGE steps of a hunter (8 directions over water, as it swims), as a mask
  function rangeMask(n, mask) {
    const w = G.map.w, start = idx(n.x, n.y), dist = new Map([[start, 0]]), q = [start];
    mask[start] = 1;
    while (q.length) {
      const cur = q.shift(), d = dist.get(cur);
      if (d >= HUNTER_RANGE) continue;
      const cx = cur % w, cy = (cur - cx) / w;
      for (const [dx, dy] of DIRS8) {
        const nx = cx + dx, ny = cy + dy;
        if (!passable(nx, ny)) continue;
        const ni = idx(nx, ny);
        if (dist.has(ni)) continue;
        if (dx && dy && (!passable(cx + dx, cy) || !passable(cx, cy + dy))) continue;
        dist.set(ni, d + 1); mask[ni] = 1; q.push(ni);
      }
    }
  }

  // a free tile of a group of tiles near its middle (a badge's place): no object, neutral, colony or Leader on it
  function freeTile(tiles) {
    const W = G.map.w;
    let sx = 0, sy = 0;
    for (const i of tiles) { sx += i % W; sy += (i - (i % W)) / W; }
    const cx = sx / tiles.length, cy = sy / tiles.length;
    let best = -1, bd = Infinity;
    for (const i of tiles) {
      const x = i % W, y = (i - x) / W;
      if (objectAt(x, y) || neutralAt(x, y) || colonyAt(x, y) || leaderAt(x, y)) continue;
      const d = (x - cx) * (x - cx) + (y - cy) * (y - cy);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  // the badges of the tiles that carry icons: on a sparse staggered grid (one in BADGE_STEP × 3 tiles) and at least
  // one in each group of joined seen tiles of one biome with the same icons, never on an occupied tile
  // → [{ x, y, icons }]
  const BADGE_STEP = 5;
  const onGrid = (x, y) => y % 3 === 1 && (x + (y % 6 === 4 ? 2 : 0)) % BADGE_STEP === 2;
  function badges(icons) {
    const W = G.map.w, done = new Uint8Array(W * G.map.h), out = [];
    for (let s = 0; s < icons.length; s++) {
      if (done[s] || !icons[s]) continue;
      const tiles = [], q = [s], b = G.map.b[s], k = icons[s];
      done[s] = 1;
      while (q.length) {
        const i = q.pop(); tiles.push(i);
        const x = i % W, y = (i - x) / W;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (!inMap(nx, ny)) continue;
          const ni = idx(nx, ny);
          if (!done[ni] && icons[ni] === k && G.map.b[ni] === b) { done[ni] = 1; q.push(ni); }
        }
      }
      const put = tiles.filter((i) => onGrid(i % W, (i - (i % W)) / W) && freeTile([i]) >= 0);
      if (!put.length) { const one = freeTile(tiles); if (one >= 0) put.push(one); }
      for (const i of put) { const x = i % W; out.push({ x, y: (i - x) / W, icons: k.split(',') }); }
    }
    return out;
  }

  function build() {
    const P = LAYER_PX, W = G.map.w, H = G.map.h;
    if (!cv) cv = document.createElement('canvas');
    if (cv.width !== W * P || cv.height !== H * P) { cv.width = W * P; cv.height = H * P; }
    const g = cv.getContext('2d');
    g.clearRect(0, 0, cv.width, cv.height);
    const seen = (i) => G.map.seen[i] === 1;
    const icons = new Array(W * H).fill('');
    info = { mode, badges: [], stars: [], rows: {} };
    if (mode === 'danger') {
      // the catastrophe: red hatching where the biome vanishes, yellow where it changes (with the new condition's icon)
      // (session 11e: of the pulse shown — `step` — in a catastrophe in pulses; the legend has the switch)
      if (!G.after) {
        const k = step(), multi = catPulses().length > 1;
        info.step = multi ? k : 0;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const i = idx(x, y), b = biomeAt(x, y);
          if (!seen(i) || BIOMES[b].impassable) continue;
          const t = multi ? threatStep(b, k, true) : threatOf(b);
          if (t === 'green' || t === 'dead') continue;
          const rgb = t === 'red' ? TONE.strong : TONE.equal;
          g.fillStyle = 'rgba(' + rgb + ',0.13)'; g.fillRect(x * P, y * P, P, P);
          g.fillStyle = hatch(g, rgb); g.fillRect(x * P, y * P, P, P);
          info.rows[t === 'red' ? 'vanish' : 'change'] = true;
          if (t === 'yellow') { const was = condStage(b, multi ? pulsesDone() : 0) || []; icons[i] = (multi ? condStage(b, k) : condAfter(b)).filter((c) => !was.includes(c)).join(','); }
        }
      }
      // the neutrals' zones: weaker first, so the stronger zone is on top where two meet
      const l = selLeader();
      const zs = G.neutrals.filter((n) => isSeen(n.x, n.y)).map((n) => {
        const st = strengthOf(n, l);
        return { n, st, k: Math.max(0, STRENGTH_WORDS.findIndex((w) => w.word === st.word)) };
      }).sort((a, b) => a.k - b.k);
      for (const z of zs) {
        const rgb = TONE[z.st.tone] || TONE.strong;
        info.rows[z.st.tone] = true;
        g.fillStyle = 'rgba(' + rgb + ',' + WORD_ALPHA[z.k] + ')';
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const x = z.n.x + dx, y = z.n.y + dy;
          if (passable(x, y) && seen(idx(x, y))) g.fillRect(x * P, y * P, P, P);
        }
        g.strokeStyle = 'rgba(' + rgb + ',0.95)'; g.lineWidth = 2.5;
        g.strokeRect((z.n.x - 1) * P + 2, (z.n.y - 1) * P + 2, 3 * P - 4, 3 * P - 4);
      }
      // the hunters: tomorrow's way (red tiles) and their range (a dashed red border)
      const range = new Uint8Array(W * H);
      for (const n of activeHunters()) {
        if (!isSeen(n.x, n.y)) continue;
        info.rows.range = true;
        rangeMask(n, range);
        const p = hunterPlan(n);
        if (!p) continue;
        g.fillStyle = 'rgba(' + TONE.strong + ',0.55)';
        for (const s of p.steps) { g.fillRect(s.x * P, s.y * P, P, P); info.rows.way = true; }
      }
      if (info.rows.range) {
        for (let i = 0; i < W * H; i++) if (!seen(i)) range[i] = 0;
        g.strokeStyle = 'rgba(255,90,80,0.95)'; g.lineWidth = 3; g.setLineDash([7, 6]);
        edges(g, range, P);
        g.setLineDash([]);
      }
    } else if (mode === 'life') {
      const set = lifeSet();
      info.count = set.length;
      const need = needLife();
      info.need = need;
      const goal = new Uint8Array(W * H), tones = new Int8Array(W * H).fill(-1);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = idx(x, y), b = biomeAt(x, y);
        if (!seen(i) || !passable(x, y)) continue;
        if (need.includes(b)) goal[i] = 1;
        if (!set.length) continue;
        const cond = condAt(x, y) || [];
        const k = set.filter((s) => canLive(s.u, s.v, cond)).length;
        const tone = k === set.length ? 2 : k ? 1 : 0;
        tones[i] = tone;
        g.fillStyle = VEIL; g.fillRect(x * P, y * P, P, P);
        g.fillStyle = 'rgba(' + LIFE[tone] + ',' + LIFE_ALPHA[tone] + ')';
        g.fillRect(x * P, y * P, P, P);
        info.rows[['none', 'some', 'all'][tone]] = true;
        if (tone < 2) {
          const miss = cond.filter((c) => set.some((s) => !tolOf(s.u, s.v).includes(c)));
          icons[i] = miss.join(',');
          for (const c of miss) info.rows['c:' + c] = true;
        }
      }
      // a line round each colour's area, so the colours read over every biome's own colour
      for (let t = 0; t < 3; t++) {
        g.strokeStyle = 'rgba(' + LIFE[t] + ',0.95)'; g.lineWidth = 2.5;
        edges(g, tones.map((v) => (v === t ? 1 : 0)), P, 1.5);
      }
      if (need.length) {
        g.lineWidth = 5; g.strokeStyle = 'rgba(30,20,0,0.75)'; edges(g, goal, P, 6);
        g.strokeStyle = GOLD; g.lineWidth = 3; g.setLineDash([9, 6]);
        edges(g, goal, P, 6);
        g.setLineDash([]);
        for (const o of G.objects) if (o.t === 'site' && !colonyAt(o.x, o.y) && isSeen(o.x, o.y) && need.includes(biomeAt(o.x, o.y))) info.stars.push({ x: o.x, y: o.y });
      }
    }
    info.badges = badges(icons);
  }

  // ── drawing ──
  let iconsReady = false;
  function preload() {
    if (iconsReady || typeof Icons === 'undefined') return;
    iconsReady = true;
    const glyphs = Object.values(CONDITIONS).map((c) => c.icon).concat('★');
    for (const gl of glyphs) Icons.image(gl, '#fff', () => fire()), Icons.image(gl, '#4a3500');
  }
  // the tints: under the objects and units (render/adventure.js calls it after the ground)
  function drawUnder(ctx, T) {
    if (mode === 'off' || !G) return;
    preload();
    const k = stateKey();
    if (k !== key || !cv) { key = k; build(); }
    const o = Camera.toScreen(0, 0), s = LAYER_PX / T;
    const sx = Math.max(0, -o.x * s), sy = Math.max(0, -o.y * s);
    const sw = Math.min(cv.width - sx, Camera.W * s), sh = Math.min(cv.height - sy, Camera.H * s);
    if (sw > 0 && sh > 0) ctx.drawImage(cv, sx, sy, sw, sh, o.x + sx / s, o.y + sy / s, sw / s, sh / s);
  }
  // the badges and the goal's stars: over the objects, under the fog (only what is on the screen)
  function drawOver(ctx, T) {
    if (mode === 'off' || !info || typeof Icons === 'undefined') return;
    const on = (x, y) => { const p = Camera.toScreen(x + 0.5, y + 0.5); return p.x > -T && p.y > -T && p.x < Camera.W + T && p.y < Camera.H + T ? p : null; };
    const sz = clamp(T * 0.3, 12, 20);
    for (const b of info.badges) {
      const p = on(b.x, b.y);
      if (!p) continue;
      const w = b.icons.length * (sz + 2) + 6, h = sz + 6;
      ctx.fillStyle = 'rgba(9,22,36,0.82)'; ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1;
      pill(ctx, p.x - w / 2, p.y - h / 2, w, h); ctx.fill(); ctx.stroke();
      b.icons.forEach((c, j) => Icons.draw(ctx, CONDITIONS[c] ? CONDITIONS[c].icon : c, p.x - w / 2 + 3 + (sz + 2) * j + (sz + 2) / 2, p.y, sz, '#fff'));
    }
    for (const st of info.stars) {
      const p = on(st.x, st.y);
      if (!p) continue;
      const r = Math.max(10, T * 0.2), cx = p.x + T * 0.3, cy = p.y - T * 0.3;
      ctx.fillStyle = GOLD; ctx.strokeStyle = 'rgba(40,28,0,0.9)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      Icons.draw(ctx, '★', cx, cy, r * 1.4, '#4a3500');
    }
  }
  function pill(ctx, x, y, w, h) {
    const r = h / 2;
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // the legend's facts (ui/layers.js): which rows matter now (built if needed)
  function facts() {
    if (mode === 'off' || !G) return null;
    const k = stateKey();
    if (k !== key || !info) { key = k; build(); }
    return info;
  }
  // a new map or a hidden page: the cache is rebuilt / given back
  function reset() { key = ''; }
  function release() { if (cv) { cv.width = cv.height = 0; cv = null; } key = ''; patterns = {}; }

  return {
    set, cycle, setWho, setStep, step, drawUnder, drawOver, facts, reset, release, lifeSet, needLife,
    get mode() { return mode; }, get who() { return who; },
    set onChange(f) { onChange = f; }
  };
})();
