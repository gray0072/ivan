'use strict';

// Kingdoms of Life — drawing the adventure map (spec/tech.md › Prototype graphics, › Performance): a schematic
// top-down sea — biome colours with a subtle pattern, the borders between biomes, the fog of war with soft edges,
// the colonies (a settlement hides its site), the objects, the selected Leader's path (green today, grey later, orange
// through a biome some of its stacks cannot live in, with its cost), the neutrals with a rough count and a strength
// word, the hunters with a red "Hunter" tag and their way for tomorrow as a red dashed arrow (sim/hunters.js
// hunterPlan), the Leaders as flags with a gentle step animation, the tutorial's next place (a yellow ring and an
// arrow, Render.mark); after the catastrophe a vanished biome is drawn as dry land with ice, a biome that became cold
// with frost, the dead capital grey. The ground is cached in an
// offscreen canvas (GROUND_CACHE_PX a tile) and the fog in a small one (FOG_CACHE_PX a tile, drawn smoothed); a frame
// is drawn only when something changed (Render.dirty()), never at rest. The device pixel ratio is at most MAX_DPR. On
// a phone the caches are released while the page is hidden and the canvas is tested (and replaced if dead) when it
// comes back (docs/mobile.md). While Render.scene is set (a battle, render/battle.js) the frame draws that scene instead
// of the map. Used by game.js; reads G, Camera and the art/ drawings.

const Render = (() => {
  let cv = null, ctx = null, dpr = 1;
  let ground = null, fog = null, fogKey = '';
  let pending = 0;               // the requestAnimationFrame id, 0 when none
  let path = null, pathKey = '';
  const anim = {};               // leader id → { fx, fy, t0 } while a step is animated
  let onFrame = null;            // game.js: called each frame (the step animation's driver)
  let flash = null;              // { x, y, t0 }: the ring of a tapped tile
  let scene = null;              // a battle (render/battle.js): { draw(ctx, now) → more } replaces the map while set
  let mark = null;               // the tutorial's next place { x, y } (ui/mentor.js), or null

  const FOG = '#0a1422';
  const BIOME_LINE = 'rgba(10,25,40,0.35)';

  function init(canvas) { cv = canvas; ctx = cv.getContext('2d'); resize(); }

  function resize() {
    if (!cv) return;
    dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const w = window.innerWidth, h = window.innerHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    Camera.setSize(w, h);
    dirty();
  }

  // ── the cached ground layer ──
  function buildGround() {
    const P = GROUND_CACHE_PX, W = G.map.w, H = G.map.h;
    ground = document.createElement('canvas');
    ground.width = W * P; ground.height = H * P;
    const g = ground.getContext('2d');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      drawTile(g, x, y, P);
      const id = biomeAt(x, y);
      if (G.after && !BIOMES[id].impassable && threatOf(id) === 'yellow') frost(g, x, y, P);
    }
    // the borders between biomes
    g.strokeStyle = BIOME_LINE; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const b = biomeAt(x, y);
      if (x + 1 < W && biomeAt(x + 1, y) !== b) { g.moveTo((x + 1) * P, y * P); g.lineTo((x + 1) * P, (y + 1) * P); }
      if (y + 1 < H && biomeAt(x, y + 1) !== b) { g.moveTo(x * P, (y + 1) * P); g.lineTo((x + 1) * P, (y + 1) * P); }
    }
    g.stroke();
  }

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const r = clamp(Math.round(((n >> 16) & 255) * f), 0, 255), gg = clamp(Math.round(((n >> 8) & 255) * f), 0, 255), b = clamp(Math.round((n & 255) * f), 0, 255);
    return 'rgb(' + r + ',' + gg + ',' + b + ')';
  }

  function drawTile(g, x, y, P) {
    const id = biomeAt(x, y), B = BIOMES[id], h = hash2(x, y, 7);
    const ox = x * P, oy = y * P;
    if (G.after && !B.impassable) { const ca = condAfter(id); if (ca === null) return drawDry(g, x, y, P, id); }
    g.fillStyle = shade(B.color, 0.94 + h * 0.1);
    g.fillRect(ox, oy, P, P);
    // a faint tile grid helps to aim a tap
    g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 1;
    g.strokeRect(ox + 0.5, oy + 0.5, P - 1, P - 1);
    const r = (k) => hash2(x, y, k);
    if (B.pattern === 'ripple') {
      g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        const cx = ox + P * (0.2 + 0.6 * r(10 + i)), cy = oy + P * (0.25 + 0.5 * r(20 + i));
        g.beginPath(); g.arc(cx, cy, P * 0.12, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
      }
    } else if (B.pattern === 'coral') {
      for (let i = 0; i < 3; i++) {
        const cx = ox + P * (0.15 + 0.7 * r(30 + i)), cy = oy + P * (0.2 + 0.6 * r(40 + i));
        g.fillStyle = ['rgba(240,120,110,0.55)', 'rgba(255,200,120,0.6)', 'rgba(250,240,220,0.5)'][i];
        g.beginPath(); g.arc(cx, cy, P * (0.06 + 0.05 * r(50 + i)), 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(cx + P * 0.07, cy - P * 0.05, P * 0.04, 0, Math.PI * 2); g.fill();
      }
    } else if (B.pattern === 'dots') {
      g.fillStyle = id === 'depths' ? 'rgba(255,255,255,0.10)' : 'rgba(40,30,15,0.28)';
      for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(ox + P * r(60 + i), oy + P * r(70 + i), P * 0.03, 0, Math.PI * 2); g.fill(); }
    } else if (B.pattern === 'chimney') {
      const cx = ox + P * (0.3 + 0.4 * r(80)), cy = oy + P * (0.55 + 0.2 * r(81));
      g.fillStyle = 'rgba(20,15,20,0.85)';
      g.beginPath(); g.moveTo(cx - P * 0.12, cy + P * 0.16); g.lineTo(cx - P * 0.04, cy - P * 0.14); g.lineTo(cx + P * 0.04, cy - P * 0.14); g.lineTo(cx + P * 0.12, cy + P * 0.16); g.closePath(); g.fill();
      g.fillStyle = 'rgba(180,170,190,0.35)';
      g.beginPath(); g.arc(cx + P * 0.02, cy - P * 0.24, P * 0.08, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(cx + P * 0.08, cy - P * 0.34, P * 0.06, 0, Math.PI * 2); g.fill();
    } else if (B.pattern === 'rock') {
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.beginPath(); g.arc(ox + P * (0.3 + 0.4 * r(90)), oy + P * (0.3 + 0.4 * r(91)), P * 0.22, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.beginPath(); g.arc(ox + P * (0.25 + 0.5 * r(92)), oy + P * (0.2 + 0.3 * r(93)), P * 0.12, 0, Math.PI * 2); g.fill();
    }
  }

  // after the catastrophe: a vanished biome is dry land (the sea retreated) with ice in its hollows
  function drawDry(g, x, y, P, id) {
    const ox = x * P, oy = y * P, r = (k) => hash2(x, y, k);
    g.fillStyle = shade(id === 'reef' ? '#cfc4ae' : '#c2ad84', 0.92 + r(1) * 0.12);
    g.fillRect(ox, oy, P, P);
    g.strokeStyle = 'rgba(80,60,30,0.35)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(ox + P * r(2), oy + P * 0.2); g.lineTo(ox + P * (0.3 + 0.4 * r(3)), oy + P * 0.55); g.lineTo(ox + P * r(4), oy + P * 0.9); g.stroke();
    if (r(5) < 0.35) { g.fillStyle = 'rgba(240,250,255,0.85)'; g.beginPath(); g.ellipse(ox + P * (0.3 + 0.4 * r(6)), oy + P * (0.3 + 0.4 * r(7)), P * 0.2, P * 0.12, r(8) * 3, 0, Math.PI * 2); g.fill(); }
  }
  // after the catastrophe: a biome that became cold gets frost
  function frost(g, x, y, P) {
    const ox = x * P, oy = y * P, r = (k) => hash2(x, y, k);
    g.fillStyle = 'rgba(230,245,255,0.28)'; g.fillRect(ox, oy, P, P);
    g.fillStyle = 'rgba(255,255,255,0.6)';
    for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(ox + P * r(110 + i), oy + P * r(120 + i), P * 0.035, 0, Math.PI * 2); g.fill(); }
  }

  // ── the fog layer: unseen tiles, smoothed ──
  function buildFog() {
    const P = FOG_CACHE_PX, W = G.map.w, H = G.map.h;
    if (!fog) fog = document.createElement('canvas');
    fog.width = (W + 2) * P; fog.height = (H + 2) * P;
    // a sharp mask first (a frame of fog around the map, then every unseen tile), then blurred as a whole: blurring
    // each tile alone would leave the seams between them half transparent
    const mask = document.createElement('canvas');
    mask.width = fog.width; mask.height = fog.height;
    const m = mask.getContext('2d');
    m.fillStyle = FOG;
    m.fillRect(0, 0, mask.width, P); m.fillRect(0, mask.height - P, mask.width, P);
    m.fillRect(0, 0, P, mask.height); m.fillRect(mask.width - P, 0, P, mask.height);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!G.map.seen[idx(x, y)]) m.fillRect((x + 1) * P, (y + 1) * P, P, P);
    const f = fog.getContext('2d');
    f.clearRect(0, 0, fog.width, fog.height);
    f.filter = 'blur(' + Math.max(1, Math.round(P * 0.4)) + 'px)';
    // twice: the blur thins a lone unseen tile; a second pass makes it dark again and keeps the edge soft
    f.drawImage(mask, 0, 0);
    f.drawImage(mask, 0, 0);
    f.filter = 'none';
    fogKey = G.map.seen.join('');
  }

  function dirty() { if (!pending && cv) pending = requestAnimationFrame(frame); }

  function frame(now) {
    pending = 0;
    if (!cv || !G) return;
    if (scene) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      let busy = scene.draw(ctx, now);
      if (onFrame && onFrame(now)) busy = true;
      if (busy) dirty();
      return;
    }
    let more = Camera.update(now);
    if (onFrame && onFrame(now)) more = true;
    for (const id in anim) if (now - anim[id].t0 < STEP_MS) more = true; else delete anim[id];
    if (flash && now - flash.t0 < 450) more = true; else flash = null;
    draw(now);
    if (more) dirty();
  }

  // the drawn position of a Leader (between two tiles during a step)
  function leaderPos(l, now) {
    const a = anim[l.id];
    if (!a) return { x: l.x, y: l.y, t: 1 };
    const t = clamp((now - a.t0) / STEP_MS, 0, 1), e = smoothstep(t);
    return { x: lerp(a.fx, l.x, e), y: lerp(a.fy, l.y, e), t };
  }

  function currentPlanPath() {
    const l = selLeader();
    const key = l && l.plan ? [l.id, l.x, l.y, l.mp, l.plan.x, l.plan.y, G.day, G.map.seen.length, G.neutrals.length, G.objects.length].join(',') : '';
    if (key !== pathKey) { pathKey = key; path = key ? currentPath(l) : null; }
    return path;
  }

  // the page's panels over the map (the HUD chips, the menu button, the bottom tools, the tutorial bar): the labels
  // drawn on the map keep clear of them (read once a frame)
  let avoid = [];
  function panelRects() {
    if (typeof document === 'undefined') return [];
    const out = [];
    for (const el of document.querySelectorAll('#hud .chip, #tools, #tutBar')) {
      if (el.hidden || el.closest('[hidden]')) continue;
      const r = el.getBoundingClientRect();
      if (r.width && r.height) out.push(r);
    }
    return out;
  }
  const hitPanel = (x, y, w, h) => avoid.some((r) => x + w / 2 > r.left - 4 && x - w / 2 < r.right + 4 && y + h / 2 > r.top - 4 && y - h / 2 < r.bottom + 4);
  // where a label of size w×h goes: at p, else at alt (the other side of its tile), else moved off the panel it
  // falls on (below a panel at the top of the screen, above one at the bottom) and kept inside the screen
  function placeLabel(p, w, h, alt) {
    if (!hitPanel(p.x, p.y, w, h)) return p;
    if (alt && !hitPanel(alt.x, alt.y, w, h)) return alt;
    const q = { x: p.x, y: p.y };
    for (let i = 0; i < 4; i++) {
      const r = avoid.find((a) => q.x + w / 2 > a.left - 4 && q.x - w / 2 < a.right + 4 && q.y + h / 2 > a.top - 4 && q.y - h / 2 < a.bottom + 4);
      if (!r) break;
      if (r.top + r.bottom < Camera.H) q.y = r.bottom + 4 + h / 2; else q.y = r.top - 4 - h / 2;
    }
    q.x = Math.min(Math.max(q.x, w / 2 + 2), Camera.W - w / 2 - 2);
    return q;
  }

  function draw(now) {
    avoid = panelRects();
    if (!ground) buildGround();
    if (!fog || fogKey.length !== G.map.seen.length || fogKey !== G.map.seen.join('')) buildFog();
    const T = Camera.tilePx();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = FOG;
    ctx.fillRect(0, 0, Camera.W, Camera.H);
    // the ground: the visible part of the cache
    const o = Camera.toScreen(0, 0);
    ctx.imageSmoothingEnabled = true;
    const s = GROUND_CACHE_PX / T;
    const sx = Math.max(0, -o.x * s), sy = Math.max(0, -o.y * s);
    const sw = Math.min(ground.width - sx, Camera.W * s), sh = Math.min(ground.height - sy, Camera.H * s);
    if (sw > 0 && sh > 0) ctx.drawImage(ground, sx, sy, sw, sh, o.x + sx / s, o.y + sy / s, sw / s, sh / s);

    const x0 = Math.max(0, Camera.toTile(0, 0).x - 1), y0 = Math.max(0, Camera.toTile(0, 0).y - 1);
    const x1 = Math.min(G.map.w - 1, Camera.toTile(Camera.W, Camera.H).x + 1), y1 = Math.min(G.map.h - 1, Camera.toTile(Camera.W, Camera.H).y + 1);
    const vis = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && G.map.seen[idx(x, y)];
    const centre = (x, y) => Camera.toScreen(x + 0.5, y + 0.5);

    // a Leader at home stands beside the dome: the colony moves left, the Leader right (SHARE_SHIFT of a tile)
    for (const c of G.colonies) if (vis(c.x, c.y)) {
      const l = leaderAt(c.x, c.y), p = centre(c.x, c.y), dx = l && leaderPos(l, now).t >= 1 ? -T * SHARE_SHIFT : 0;
      Art.colony(c, ctx, p.x + dx, p.y, T, c.dead ? '#8d8a84' : KINGDOMS[G.kingdom].color);
    }
    for (const ob of G.objects) if (vis(ob.x, ob.y) && !(ob.t === 'site' && colonyAt(ob.x, ob.y))) { const p = centre(ob.x, ob.y); Art.object(ob, ctx, p.x, p.y, T); }
    drawPath(currentPlanPath(), T);
    for (const n of G.neutrals) if (n.hunter && n.active && !n.guards && vis(n.x, n.y)) drawHunterWay(n, T);
    for (const n of G.neutrals) if (vis(n.x, n.y)) drawNeutral(n, T);
    G.leaders.forEach((l, i) => {
      const p0 = leaderPos(l, now), p = centre(p0.x, p0.y);
      if (p0.t >= 1 && colonyAt(l.x, l.y)) p.x += T * SHARE_SHIFT;
      if (i === G.sel) {
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(2, T * 0.05);
        ctx.beginPath(); ctx.ellipse(p.x, p.y + T * 0.26, T * 0.36, T * 0.14, 0, 0, Math.PI * 2); ctx.stroke();
      }
      Art.leader(G.kingdom, ctx, p.x, p.y, T, { wave: p0.t < 1 ? p0.t : 0 });
    });
    // the fog over everything, drawn smoothed from its small cache
    const f0 = Camera.toScreen(-1, -1), fs = T / FOG_CACHE_PX;
    ctx.drawImage(fog, f0.x, f0.y, fog.width * fs, fog.height * fs);
    // the labels keep clear of the panels over the map (placeLabel)
    for (const n of G.neutrals) if (vis(n.x, n.y)) drawNeutralLabel(n, T);
    for (const n of G.neutrals) if (n.hunter && vis(n.x, n.y)) drawHunterTag(n, T);
    if (mark) drawMark(mark, T);
    if (flash) {
      const p = Camera.toScreen(flash.x, flash.y), k = (now - flash.t0) / 450;
      ctx.strokeStyle = 'rgba(255,255,255,' + (1 - k) + ')'; ctx.lineWidth = 3;
      ctx.strokeRect(p.x + 2, p.y + 2, T - 4, T - 4);
    }
  }

  // the path: dots, green for today and grey for later; at its end a ring with the cost
  function drawPath(p, T) {
    if (!p) return;
    const l = selLeader();
    let prev = Camera.toScreen(l.x + 0.5, l.y + 0.5);
    ctx.lineCap = 'round';
    p.steps.forEach((st, i) => {
      const c = Camera.toScreen(st.x + 0.5, st.y + 0.5);
      const notol = !armyCanLive(l.army, condAt(st.x, st.y));
      const col = st.today ? (notol ? '#ffb74d' : '#6cf07a') : (notol ? '#d8b48a' : '#c3ccd6');
      ctx.strokeStyle = 'rgba(10,20,30,0.55)'; ctx.lineWidth = Math.max(5, T * 0.13);
      ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(c.x, c.y); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(2.5, T * 0.07);
      ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(c.x, c.y); ctx.stroke();
      if (i === p.steps.length - 1) {
        ctx.fillStyle = col; ctx.strokeStyle = 'rgba(10,20,30,0.85)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(7, T * 0.16), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        const label = fmtDec(p.total) + (p.days > 1 ? ' · ' + tr('{n} day|{n} days', { n: p.days }) : '');
        bubble(label, c.x, c.y - Math.max(16, T * 0.42), st.today ? '#1f6f2a' : '#3b4652');
      }
      prev = c;
    });
  }

  function bubble(text, x0, y0, bg) {
    ctx.font = '700 14px "Segoe UI", Arial, sans-serif';
    const w = ctx.measureText(text).width + 14, h = 22, { x, y } = placeLabel({ x: x0, y: y0 }, w, h);
    ctx.fillStyle = bg; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.5;
    roundRect(x - w / 2, y - h / 2, w, h, 11); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 1);
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function drawNeutral(n, T) {
    const p = Camera.toScreen(n.x + 0.5, n.y + 0.42);
    if (n.hunter) {
      ctx.strokeStyle = n.active ? '#ff5252' : 'rgba(255,82,82,0.6)'; ctx.lineWidth = Math.max(2, T * 0.05);
      ctx.setLineDash([T * 0.1, T * 0.07]);
      ctx.beginPath(); ctx.arc(p.x, p.y, T * 0.44, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    Art.unit(n.army[0].u, ctx, p.x, p.y, T * (n.boss ? 0.95 : 0.8), { flip: true });
  }

  // a hunter's way for tomorrow: a red dashed line through its steps with an arrowhead (cached by the state it reads)
  let wayKey = '', ways = {};
  function hunterWay(n) {
    const key = [G.day, G.neutrals.map((x) => x.id + x.x + ',' + x.y).join(';'), G.leaders.map((l) => l.x + ',' + l.y).join(';'), G.colonies.length,
      G.objects.filter((o) => o.owner === 'player').length].join('|');
    if (key !== wayKey) { wayKey = key; ways = {}; }
    if (!(n.id in ways)) ways[n.id] = hunterPlan(n);
    return ways[n.id];
  }
  function drawHunterWay(n, T) {
    const p = hunterWay(n);
    if (!p || !p.steps.length) return;
    const pts = [Camera.toScreen(n.x + 0.5, n.y + 0.5), ...p.steps.map((s) => Camera.toScreen(s.x + 0.5, s.y + 0.5))];
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(40,0,0,0.55)'; ctx.lineWidth = Math.max(5, T * 0.12);
    ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke();
    ctx.strokeStyle = '#ff5252'; ctx.lineWidth = Math.max(2.5, T * 0.06); ctx.setLineDash([T * 0.14, T * 0.1]);
    ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke();
    ctx.setLineDash([]);
    const a = pts[pts.length - 2], b = pts[pts.length - 1], an = Math.atan2(b.y - a.y, b.x - a.x), h = Math.max(9, T * 0.24);
    ctx.fillStyle = '#ff5252'; ctx.strokeStyle = 'rgba(40,0,0,0.8)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(b.x + Math.cos(an) * h * 0.5, b.y + Math.sin(an) * h * 0.5);
    ctx.lineTo(b.x + Math.cos(an + 2.5) * h, b.y + Math.sin(an + 2.5) * h); ctx.lineTo(b.x + Math.cos(an - 2.5) * h, b.y + Math.sin(an - 2.5) * h);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // the red tag over a hunter: "Hunter" (asleep until its week: dimmed)
  function drawHunterTag(n, T) {
    const text = tr('Hunter');
    ctx.font = '700 11px "Segoe UI", Arial, sans-serif';
    const w = ctx.measureText(text).width + 12, h = 16;
    const p = placeLabel(Camera.toScreen(n.x + 0.5, n.y - 0.02), w, h, Camera.toScreen(n.x + 0.5, n.y + 1.05));
    ctx.globalAlpha = n.active ? 1 : 0.7;
    ctx.fillStyle = '#c62828'; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1;
    roundRect(p.x - w / 2, p.y - h / 2, w, h, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, p.x, p.y + 1);
    ctx.globalAlpha = 1;
  }

  // the label under a neutral: its rough count and how strong it is against the selected Leader (above it when a
  // panel would cover it: placeLabel)
  function drawNeutralLabel(n, T) {
    let p = Camera.toScreen(n.x + 0.5, n.y + 0.92);
    const st = strengthOf(n, selLeader());
    const cnt = '≈' + aboutCount(armyCount(n.army));
    const word = tr(st.word);
    ctx.font = '700 13px "Segoe UI", Arial, sans-serif';
    const w1 = ctx.measureText(cnt).width;
    ctx.font = '600 11px "Segoe UI", Arial, sans-serif';
    const w2 = T >= 44 ? ctx.measureText(word).width : 0;
    const w = w1 + (w2 ? w2 + 8 : 0) + 12, h = 19;
    p = placeLabel(p, w, h, Camera.toScreen(n.x + 0.5, n.y + 0.08));
    const bg = st.tone === 'weak' ? '#1e6b34' : st.tone === 'equal' ? '#8a6d12' : '#9c2a2a';
    ctx.fillStyle = bg; ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.2;
    roundRect(p.x - w / 2, p.y - h / 2, w, h, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.font = '700 13px "Segoe UI", Arial, sans-serif';
    ctx.fillText(cnt, p.x - w / 2 + 6, p.y + 1);
    if (w2) { ctx.font = '600 11px "Segoe UI", Arial, sans-serif'; ctx.fillText(word, p.x - w / 2 + 6 + w1 + 8, p.y + 1); }
  }

  // the tutorial's next place (ui/mentor.js): a yellow ring round the tile and an arrow pointing down at it
  function drawMark(m, T) {
    const c = Camera.toScreen(m.x + 0.5, m.y + 0.5), r = T * 0.58;
    ctx.strokeStyle = 'rgba(10,20,30,0.7)'; ctx.lineWidth = Math.max(5, T * 0.12);
    ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = Math.max(3, T * 0.07);
    ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.stroke();
    const ay = c.y - r - 4, h = Math.max(18, T * 0.45), w = h * 0.7;
    ctx.fillStyle = '#ffd54a'; ctx.strokeStyle = 'rgba(10,20,30,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(c.x, ay); ctx.lineTo(c.x - w / 2, ay - h * 0.55); ctx.lineTo(c.x - w * 0.2, ay - h * 0.55); ctx.lineTo(c.x - w * 0.2, ay - h);
    ctx.lineTo(c.x + w * 0.2, ay - h); ctx.lineTo(c.x + w * 0.2, ay - h * 0.55); ctx.lineTo(c.x + w / 2, ay - h * 0.55); ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  // a step of a Leader starts: it is drawn gliding from (fx, fy) to its tile
  function step(leader, fx, fy) { anim[leader.id] = { fx, fy, t0: performance.now() }; dirty(); }
  function stepping() { return Object.keys(anim).length > 0; }
  function tapRing(x, y) { flash = { x, y, t0: performance.now() }; dirty(); }

  // the map changed (a new game, a load): the caches are rebuilt at the next frame
  function reset() { ground = null; fog = null; fogKey = ''; pathKey = null; dirty(); }
  function invalidatePath() { pathKey = null; dirty(); }

  // the page is hidden: on a phone give the cache memory back
  function release() {
    if (pending) { cancelAnimationFrame(pending); pending = 0; }
    if (isCoarsePointer) { if (ground) { ground.width = ground.height = 0; ground = null; } if (fog) { fog.width = fog.height = 0; fog = null; } }
  }
  // the page is back: test the canvas (a lost context stays grey) and replace a dead one
  function restore() {
    let dead = !ctx || (ctx.isContextLost && ctx.isContextLost());
    if (!dead) {
      try { ctx.fillStyle = '#123456'; ctx.fillRect(0, 0, 1, 1); const d = ctx.getImageData(0, 0, 1, 1).data; dead = d[3] === 0; } catch (e) { dead = false; }
    }
    if (dead) {
      const nc = document.createElement('canvas');
      nc.id = cv.id; cv.replaceWith(nc); cv = nc; ctx = cv.getContext('2d');
      Input.attach(cv);
    }
    resize();
    reset();
  }

  return {
    init, resize, dirty, reset, release, restore, step, stepping, tapRing, invalidatePath,
    set onFrame(f) { onFrame = f; }, get canvas() { return cv; },
    set scene(s) { scene = s; dirty(); }, get scene() { return scene; },
    set mark(m) { if (JSON.stringify(m) !== JSON.stringify(mark)) { mark = m; dirty(); } }, get mark() { return mark; }
  };
})();
