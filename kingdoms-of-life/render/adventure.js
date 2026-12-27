'use strict';

// Kingdoms of Life — drawing the adventure map (spec/tech.md › Prototype graphics, › Performance): a schematic
// top-down sea — biome colours with a subtle pattern, the borders between biomes, the fog of war with soft edges,
// the colonies (a settlement hides its site), the objects, the selected Leader's path (green today, grey later, orange
// through a biome some of its stacks cannot live in, with its cost), the neutrals with a rough count and a strength
// word, the hunters with a red "Hunter" tag and their way for tomorrow as a red dashed arrow (sim/hunters.js
// hunterPlan), the Leaders as creatures of the kingdom carrying its flag, turned the way they step, walking while a
// step is drawn (session 15d, art/leaders.js), the tutorial's next place (a yellow ring and an
// arrow, Render.mark), session 11b: the realm border a refused path stops at (a red dashed step and a red ring with a
// cross, Render.block); after the catastrophe a vanished biome is drawn as dry land with ice, a biome that became cold
// with frost, the dead capital grey; Render.catShow plays the catastrophe on the map before its window (session 9c);
// the Danger / Life map layer (session 10c, render/layers.js: Layers.drawUnder after the ground, drawOver before the fog);
// session 15a: the path of a Leader at home starts at its flag beside the dome; each frame places the chip over a tapped
// thing (ui/maptap.js MapTap.place).
// The ground is cached in an
// offscreen canvas (GROUND_CACHE_PX a tile) and the fog in a small one (FOG_CACHE_PX a tile, drawn smoothed); a frame
// is drawn only when something changed (Render.dirty()), never at rest. The device pixel ratio is at most MAX_DPR. On
// a phone the caches are released while the page is hidden and the canvas is tested (and replaced if dead) when it
// comes back (docs/mobile.md). While Render.scene is set (a battle, render/battle.js) the frame draws that scene instead
// of the map. Used by game.js; reads G, Camera and the art/ drawings.

const Render = (() => {
  let cv = null, ctx = null, dpr = 1;
  let ground = null, fog = null, fogKey = '', groundWeather = null;
  let pending = 0;               // the requestAnimationFrame id, 0 when none
  let path = null, pathKey = '';
  const anim = {};               // leader id → { fx, fy, t0 } while a step is animated
  const face = {};               // session 15d: leader id → 1 (right) or −1 (left), the way its last step went
  let onFrame = null;            // game.js: called each frame (the step animation's driver)
  let flash = null;              // { x, y, t0 }: the ring of a tapped tile
  let scene = null;              // a battle (render/battle.js): { draw(ctx, now) → more } replaces the map while set
  let mark = null;               // the tutorial's next place { x, y } (ui/mentor.js), or null
  let block = null;              // session 11b: the realm border a refused path stops at { l, x, y } (game.js), or null
  let show = null;               // the catastrophe on the map (session 9c, catShow): the ground changes tile by tile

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
      changed(g, x, y, P, biomeAt(x, y));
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
    // session 16e (chapter 6, spec › 9.5): a sea that a later pulse `dries` (the Shallow Shelf) has a dotted sandy coast
    // inside its edge until then: "land after the sea falls"
    const k = pulsesDone(), drySoon = new Set();
    catPulses().forEach((p, i) => { if (i >= k && !G.after) for (const b of p.dries || []) drySoon.add(b); });
    if (drySoon.size) {
      g.strokeStyle = 'rgba(240,220,160,0.85)'; g.lineWidth = Math.max(2, P * 0.06); g.setLineDash([P * 0.14, P * 0.12]);
      g.beginPath();
      const ins = P * 0.16;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const b = biomeAt(x, y);
        if (!drySoon.has(b)) continue;
        const other = (tx, ty) => inMap(tx, ty) && biomeAt(tx, ty) !== b;
        if (other(x - 1, y)) { g.moveTo(x * P + ins, y * P); g.lineTo(x * P + ins, (y + 1) * P); }
        if (other(x + 1, y)) { g.moveTo((x + 1) * P - ins, y * P); g.lineTo((x + 1) * P - ins, (y + 1) * P); }
        if (other(x, y - 1)) { g.moveTo(x * P, y * P + ins); g.lineTo((x + 1) * P, y * P + ins); }
        if (other(x, y + 1)) { g.moveTo(x * P, (y + 1) * P - ins); g.lineTo((x + 1) * P, (y + 1) * P - ins); }
      }
      g.stroke(); g.setLineDash([]);
    }
  }

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const r = clamp(Math.round(((n >> 16) & 255) * f), 0, 255), gg = clamp(Math.round(((n >> 8) & 255) * f), 0, 255), b = clamp(Math.round((n & 255) * f), 0, 255);
    return 'rgb(' + r + ',' + gg + ',' + b + ')';
  }

  function drawTile(g, x, y, P) {
    const id = biomeAt(x, y), B = BIOMES[id];
    // after the catastrophe (session 11e: or a pulse of it) a dead biome: dry land with ice, or dead water where it stays passable
    const k = pulsesDone();
    // (session 13e: a dead biome of land, chapter 4's rift, is cooled lava with glowing cracks)
    // (session 16e: chapter 6's dead biomes are under an ice sheet, `cat.deadLook: 'ice'`)
    if (k && !B.impassable && condStage(id, k) === null) return chapterData().cat.deadLook === 'ice' ? drawIceSheet(g, x, y, P) : !chapterData().cat.deadPassable ? drawDry(g, x, y, P, id) : B.cond.includes('water') ? drawDeadWater(g, x, y, P) : drawLava(g, x, y, P);
    // (session 16a: a sea that a pulse `dries` — chapter 6's Shallow Shelf after the sea falls — is bare land with ice in
    // its hollows; the show of the sea going down is session 16e's)
    if (k && catPulses().slice(0, k).some((p) => (p.dries || []).includes(id))) return drawDry(g, x, y, P, id);
    paintTile(g, id, x, y, P);
  }
  // the living look of a biome's tile (its colour and pattern), without the catastrophe's changes; session 16i: also
  // drawn by the finale's thaw (ui/finale.js, Render.tileArt) on a map of its own
  function paintTile(g, id, x, y, P) {
    const B = BIOMES[id], h = hash2(x, y, 7), ox = x * P, oy = y * P;
    // (session 13c: a wadi is blue water in a wet week of the monsoon, pale sand in a dry one)
    const wet = B.byWeek && typeof weatherNow === 'function' ? weatherNow() : null;
    g.fillStyle = shade(wet === 'wet' ? WADI_WET : wet === 'dry' ? WADI_DRY : B.color, 0.94 + h * 0.1);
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
      g.fillStyle = id === 'depths' || id === 'deepOcean' || id === 'panthalassa' || id === 'deep5' ? 'rgba(255,255,255,0.10)' : 'rgba(40,30,15,0.28)';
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
    } else drawLand(g, B.pattern, ox, oy, P, r);
  }

  // session 11a, the schematic patterns of chapter 2's biomes: the coast's sand with a wave line, the swamp's reeds,
  // the river's flow lines, the forest's tree tops, the upland's stones, the ford's stepping stones
  function drawLand(g, pattern, ox, oy, P, r) {
    if (pattern === 'sand') {
      g.fillStyle = 'rgba(120,90,40,0.25)';
      for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(ox + P * r(130 + i), oy + P * r(140 + i), P * 0.025, 0, Math.PI * 2); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2;
      const y = oy + P * (0.3 + 0.4 * r(150));
      g.beginPath(); g.moveTo(ox + P * 0.15, y); g.quadraticCurveTo(ox + P * 0.35, y - P * 0.1, ox + P * 0.5, y); g.quadraticCurveTo(ox + P * 0.65, y + P * 0.1, ox + P * 0.85, y); g.stroke();
    } else if (pattern === 'reeds') {
      g.strokeStyle = 'rgba(200,230,150,0.55)'; g.lineWidth = 2; g.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const x = ox + P * (0.2 + 0.6 * r(160 + i)), y = oy + P * (0.55 + 0.3 * r(170 + i));
        g.beginPath(); g.moveTo(x, y); g.lineTo(x - P * 0.05, y - P * 0.3); g.moveTo(x, y); g.lineTo(x + P * 0.06, y - P * 0.26); g.stroke();
      }
      g.fillStyle = 'rgba(30,50,30,0.25)'; g.beginPath(); g.ellipse(ox + P * (0.3 + 0.4 * r(180)), oy + P * (0.3 + 0.3 * r(181)), P * 0.16, P * 0.07, 0, 0, Math.PI * 2); g.fill();
    } else if (pattern === 'flow') {
      g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 2; g.lineCap = 'round';
      for (let i = 0; i < 2; i++) {
        const y = oy + P * (0.3 + 0.4 * i + 0.1 * r(190 + i)), x = ox + P * (0.15 + 0.2 * r(195 + i));
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + P * 0.45, y); g.stroke();
      }
    } else if (pattern === 'trees') {
      for (let i = 0; i < 3; i++) {
        const x = ox + P * (0.2 + 0.6 * r(200 + i)), y = oy + P * (0.25 + 0.55 * r(210 + i)), s = P * (0.1 + 0.05 * r(220 + i));
        g.fillStyle = 'rgba(20,45,20,0.5)'; g.beginPath(); g.arc(x + s * 0.3, y + s * 0.3, s, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(120,190,90,0.6)'; g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill();
      }
    } else if (pattern === 'stones') {
      for (let i = 0; i < 3; i++) {
        const x = ox + P * (0.2 + 0.6 * r(230 + i)), y = oy + P * (0.2 + 0.6 * r(240 + i)), s = P * (0.05 + 0.04 * r(250 + i));
        g.fillStyle = 'rgba(90,70,45,0.45)'; g.beginPath(); g.ellipse(x, y, s * 1.4, s, r(260 + i) * 3, 0, Math.PI * 2); g.fill();
      }
      g.strokeStyle = 'rgba(255,240,200,0.25)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(ox + P * r(270), oy + P * 0.8); g.lineTo(ox + P * (0.3 + 0.4 * r(271)), oy + P * 0.65); g.stroke();
    } else if (pattern === 'ford') {
      g.fillStyle = 'rgba(200,185,140,0.85)';
      for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(ox + P * (0.2 + 0.2 * i), oy + P * (0.35 + 0.3 * (i % 2)), P * 0.09, P * 0.07, 0, 0, Math.PI * 2); g.fill(); }
    } else drawLand3(g, pattern, ox, oy, P, r);
  }

  // session 12a, the schematic patterns of chapter 3's biomes: the Coal Swamp's pools and scale-tree trunks, the
  // Sea-lily Meadow's stalks, the Southern Forest's Glossopteris crowns with frost, the ice sheet's cracks
  function drawLand3(g, pattern, ox, oy, P, r) {
    if (pattern === 'scaleTrees') {
      g.fillStyle = 'rgba(60,110,120,0.45)';
      g.beginPath(); g.ellipse(ox + P * (0.3 + 0.4 * r(300)), oy + P * (0.7 + 0.15 * r(301)), P * 0.2, P * 0.08, 0, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 2; i++) {
        const x = ox + P * (0.25 + 0.5 * r(310 + i)), y = oy + P * (0.2 + 0.3 * r(320 + i)), h = P * (0.32 + 0.1 * r(330 + i));
        g.strokeStyle = 'rgba(40,30,20,0.6)'; g.lineWidth = Math.max(2, P * 0.07); g.lineCap = 'round';
        g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y); g.stroke();
        g.fillStyle = 'rgba(140,190,90,0.6)'; g.beginPath(); g.ellipse(x, y, P * 0.12, P * 0.06, 0, 0, Math.PI * 2); g.fill();
      }
    } else if (pattern === 'stalks') {
      g.strokeStyle = 'rgba(255,240,230,0.55)'; g.lineWidth = 1.5; g.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const x = ox + P * (0.2 + 0.6 * r(340 + i)), y = oy + P * (0.75 + 0.15 * r(350 + i)), t = oy + P * (0.25 + 0.2 * r(360 + i));
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + P * 0.06, (y + t) / 2, x, t); g.stroke();
        g.beginPath(); g.moveTo(x, t); g.lineTo(x - P * 0.07, t - P * 0.08); g.moveTo(x, t); g.lineTo(x + P * 0.07, t - P * 0.08); g.moveTo(x, t); g.lineTo(x, t - P * 0.1); g.stroke();
      }
    } else if (pattern === 'tongueTrees') {
      for (let i = 0; i < 3; i++) {
        const x = ox + P * (0.2 + 0.6 * r(370 + i)), y = oy + P * (0.25 + 0.5 * r(380 + i)), s = P * (0.08 + 0.04 * r(390 + i));
        g.fillStyle = 'rgba(25,50,35,0.5)'; g.beginPath(); g.ellipse(x + s * 0.3, y + s * 0.4, s * 0.8, s * 1.3, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(110,170,120,0.65)'; g.beginPath(); g.ellipse(x, y, s * 0.8, s * 1.3, 0, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = 'rgba(240,250,255,0.55)';
      for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(ox + P * r(400 + i), oy + P * r(410 + i), P * 0.025, 0, Math.PI * 2); g.fill(); }
    } else if (pattern === 'ice') {
      g.strokeStyle = 'rgba(120,160,190,0.45)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(ox + P * r(420), oy + P * 0.15); g.lineTo(ox + P * (0.3 + 0.4 * r(421)), oy + P * 0.5); g.lineTo(ox + P * r(422), oy + P * 0.85); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(ox + P * (0.3 + 0.4 * r(423)), oy + P * (0.3 + 0.4 * r(424)), P * 0.14, P * 0.07, r(425) * 3, 0, Math.PI * 2); g.fill();
    } else drawLand4(g, pattern, ox, oy, P, r);
  }

  // session 13a, the schematic patterns of chapter 4's biomes: the rift's lakes with reeds, the salt flat's white
  // cracks, the desert's dune lines, the upland's conifer cones, the polar forest's forked leaves, the Tethys' small
  // reefs, the Boreal Sea's floes; session 13c: the wadi by the week — ripples on blue water in a wet week, cracks in
  // the dry river bed in a dry one
  const WADI_WET = '#4f97c2', WADI_DRY = '#d9a46c';
  function drawLand4(g, pattern, ox, oy, P, r) {
    if (pattern === 'wadi') {
      if (typeof weatherNow === 'function' && weatherNow() === 'wet') {
        g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 2; g.lineCap = 'round';
        for (let i = 0; i < 2; i++) {
          const x = ox + P * (0.15 + 0.2 * r(640 + i)), y = oy + P * (0.3 + 0.4 * i);
          g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + P * 0.15, y - P * 0.1, x + P * 0.3, y); g.quadraticCurveTo(x + P * 0.45, y + P * 0.1, x + P * 0.6, y); g.stroke();
        }
      } else {
        g.strokeStyle = 'rgba(110,60,30,0.55)'; g.lineWidth = 1.5; g.lineCap = 'round';
        const cx = ox + P * (0.4 + 0.2 * r(650)), cy = oy + P * (0.4 + 0.2 * r(651));
        g.beginPath();
        for (let i = 0; i < 4; i++) { const a = r(652 + i) + i * 1.6; g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * P * 0.38, cy + Math.sin(a) * P * 0.38); }
        g.stroke();
      }
    } else if (pattern === 'riftLakes') {
      g.fillStyle = 'rgba(70,140,170,0.55)';
      g.beginPath(); g.ellipse(ox + P * (0.35 + 0.3 * r(500)), oy + P * (0.4 + 0.25 * r(501)), P * 0.22, P * 0.1, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(200,230,150,0.6)'; g.lineWidth = 2; g.lineCap = 'round';
      const x = ox + P * (0.15 + 0.2 * r(502)), y = oy + P * 0.85;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - P * 0.28); g.moveTo(x + P * 0.08, y); g.lineTo(x + P * 0.08, y - P * 0.22); g.stroke();
    } else if (pattern === 'saltFlat') {
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.5;
      g.beginPath();
      const cx = ox + P * (0.4 + 0.2 * r(510)), cy = oy + P * (0.4 + 0.2 * r(511));
      for (let i = 0; i < 3; i++) { const a = r(512 + i) * 2 + i * 2.1; g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * P * 0.35, cy + Math.sin(a) * P * 0.35); }
      g.stroke();
    } else if (pattern === 'dunes') {
      g.strokeStyle = 'rgba(110,50,25,0.45)'; g.lineWidth = 2; g.lineCap = 'round';
      for (let i = 0; i < 2; i++) {
        const y = oy + P * (0.3 + 0.4 * i + 0.08 * r(520 + i)), x = ox + P * (0.1 + 0.15 * r(525 + i));
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + P * 0.3, y - P * 0.14, x + P * 0.6, y); g.stroke();
      }
    } else if (pattern === 'conifers') {
      for (let i = 0; i < 3; i++) {
        const x = ox + P * (0.2 + 0.6 * r(530 + i)), y = oy + P * (0.3 + 0.5 * r(540 + i)), s = P * (0.1 + 0.04 * r(550 + i));
        g.fillStyle = 'rgba(25,55,30,0.75)';
        g.beginPath(); g.moveTo(x, y - s * 1.6); g.lineTo(x + s * 0.8, y + s * 0.6); g.lineTo(x - s * 0.8, y + s * 0.6); g.closePath(); g.fill();
      }
    } else if (pattern === 'forkLeaves') {
      g.strokeStyle = 'rgba(170,210,140,0.6)'; g.lineWidth = 2; g.lineCap = 'round';
      for (let i = 0; i < 2; i++) {
        const x = ox + P * (0.25 + 0.5 * r(560 + i)), y = oy + P * (0.65 + 0.2 * r(570 + i)), t = y - P * 0.3;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x, t); g.moveTo(x, t); g.lineTo(x - P * 0.1, t - P * 0.12); g.moveTo(x, t); g.lineTo(x + P * 0.1, t - P * 0.12); g.stroke();
      }
    } else if (pattern === 'reefs') {
      for (let i = 0; i < 2; i++) {
        const cx = ox + P * (0.2 + 0.6 * r(580 + i)), cy = oy + P * (0.25 + 0.5 * r(590 + i));
        g.fillStyle = ['rgba(240,150,120,0.6)', 'rgba(250,230,190,0.6)'][i];
        g.beginPath(); g.arc(cx, cy, P * 0.07, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(cx + P * 0.08, cy + P * 0.03, P * 0.05, 0, Math.PI * 2); g.fill();
      }
      g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 2;
      g.beginPath(); g.arc(ox + P * (0.3 + 0.4 * r(595)), oy + P * 0.8, P * 0.12, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    } else if (pattern === 'floes') {
      g.fillStyle = 'rgba(240,250,255,0.75)';
      for (let i = 0; i < 2; i++) {
        const cx = ox + P * (0.25 + 0.5 * r(600 + i)), cy = oy + P * (0.25 + 0.5 * r(610 + i)), s = P * (0.08 + 0.05 * r(620 + i));
        g.beginPath(); g.moveTo(cx - s, cy); g.lineTo(cx - s * 0.3, cy - s * 0.7); g.lineTo(cx + s, cy - s * 0.4); g.lineTo(cx + s * 0.6, cy + s * 0.6); g.closePath(); g.fill();
      }
    } else drawLand5(g, pattern, ox, oy, P, r);
  }

  // session 14a, the schematic patterns of chapter 5's biomes: the Delta's branching channels, the Polar Forest's
  // tall trees with frost, the Gondwana Plain's dry grass tufts, the Lowland's small ferns, the Chalk Sea's white
  // flecks of coccoliths, the Reef Shelf's rudist cones (the Conifer Forest, the Polar Sea and the Deep reuse
  // conifers, floes and dots)
  function drawLand5(g, pattern, ox, oy, P, r) {
    if (pattern === 'deltaChannels') {
      g.strokeStyle = 'rgba(80,150,200,0.7)'; g.lineWidth = Math.max(2, P * 0.06); g.lineCap = 'round';
      const x = ox + P * (0.3 + 0.2 * r(700)), t = oy + P * 0.1, m = oy + P * (0.45 + 0.1 * r(701));
      g.beginPath(); g.moveTo(x, t); g.lineTo(x, m); g.lineTo(x - P * 0.2, oy + P * 0.9); g.moveTo(x, m); g.lineTo(x + P * 0.25, oy + P * 0.88); g.stroke();
      g.fillStyle = 'rgba(30,60,30,0.3)'; g.beginPath(); g.arc(ox + P * (0.7 + 0.15 * r(702)), oy + P * (0.25 + 0.15 * r(703)), P * 0.07, 0, Math.PI * 2); g.fill();
    } else if (pattern === 'polarTrees') {
      for (let i = 0; i < 2; i++) {
        const x = ox + P * (0.25 + 0.5 * r(710 + i)), y = oy + P * (0.75 + 0.1 * r(715 + i)), h = P * (0.4 + 0.1 * r(718 + i));
        g.fillStyle = 'rgba(20,45,40,0.7)';
        g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + P * 0.07, y); g.lineTo(x - P * 0.07, y); g.closePath(); g.fill();
      }
      g.fillStyle = 'rgba(240,250,255,0.6)';
      for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(ox + P * r(720 + i), oy + P * r(725 + i), P * 0.025, 0, Math.PI * 2); g.fill(); }
    } else if (pattern === 'dryPlain') {
      g.strokeStyle = 'rgba(120,85,35,0.55)'; g.lineWidth = 1.5; g.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const x = ox + P * (0.2 + 0.6 * r(730 + i)), y = oy + P * (0.3 + 0.55 * r(735 + i));
        g.beginPath(); g.moveTo(x, y); g.lineTo(x - P * 0.06, y - P * 0.12); g.moveTo(x, y); g.lineTo(x, y - P * 0.14); g.moveTo(x, y); g.lineTo(x + P * 0.06, y - P * 0.12); g.stroke();
      }
    } else if (pattern === 'lowFerns') {
      g.strokeStyle = 'rgba(60,110,40,0.65)'; g.lineWidth = 1.5; g.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const x = ox + P * (0.2 + 0.6 * r(740 + i)), y = oy + P * (0.45 + 0.4 * r(745 + i)), w = P * 0.12;
        g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - P * 0.22, x + w, y); g.stroke();
        g.beginPath(); g.moveTo(x - w * 0.5, y - P * 0.07); g.lineTo(x - w * 0.5, y - P * 0.02); g.moveTo(x + w * 0.5, y - P * 0.07); g.lineTo(x + w * 0.5, y - P * 0.02); g.stroke();
      }
    } else if (pattern === 'chalkFlecks') {
      g.fillStyle = 'rgba(255,255,255,0.6)';
      for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(ox + P * r(750 + i), oy + P * r(757 + i), P * (0.02 + 0.02 * r(764 + i)), 0, Math.PI * 2); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2;
      g.beginPath(); g.arc(ox + P * (0.3 + 0.4 * r(770)), oy + P * 0.75, P * 0.12, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    } else if (pattern === 'rudists') {
      g.fillStyle = 'rgba(240,225,190,0.75)';
      for (let i = 0; i < 3; i++) {
        const x = ox + P * (0.2 + 0.6 * r(780 + i)), y = oy + P * (0.45 + 0.4 * r(785 + i)), s = P * (0.05 + 0.03 * r(790 + i));
        g.beginPath(); g.moveTo(x - s, y - s * 2); g.lineTo(x + s, y - s * 2); g.lineTo(x, y); g.closePath(); g.fill();
      }
    } else drawLand6(g, pattern, ox, oy, P, r);
  }

  // session 16a, the schematic patterns of chapter 6's biomes: the Lake Forest's round leafy crowns, the Amber Forest's
  // conifers with a drop of golden resin, the Steppe's grass tufts, the Savanna's flat-topped acacias, the Rainforest's
  // dense dark crowns, the Coastal Sea's kelp fronds (Antarctica, the Shelf, the Prairie, the Polar Sea and the Deep
  // reuse ice, ripple, dryPlain, floes and dots); their own pictures come in session 16h
  function drawLand6(g, pattern, ox, oy, P, r) {
    if (pattern === 'leafTrees') {
      for (let i = 0; i < 2; i++) {
        const x = ox + P * (0.25 + 0.5 * r(800 + i)), y = oy + P * (0.7 + 0.1 * r(805 + i)), s = P * (0.12 + 0.04 * r(808 + i));
        g.strokeStyle = 'rgba(90,60,30,0.7)'; g.lineWidth = Math.max(1.5, P * 0.04);
        g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - s * 1.3); g.stroke();
        g.fillStyle = 'rgba(40,100,40,0.7)'; g.beginPath(); g.arc(x, y - s * 1.6, s, 0, Math.PI * 2); g.fill();
      }
    } else if (pattern === 'amberTrees') {
      for (let i = 0; i < 2; i++) {
        const x = ox + P * (0.25 + 0.5 * r(810 + i)), y = oy + P * (0.78 + 0.1 * r(815 + i)), h = P * (0.38 + 0.1 * r(818 + i));
        g.fillStyle = 'rgba(30,70,45,0.75)';
        g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + P * 0.09, y); g.lineTo(x - P * 0.09, y); g.closePath(); g.fill();
      }
      g.fillStyle = 'rgba(255,179,0,0.85)';
      g.beginPath(); g.arc(ox + P * (0.3 + 0.4 * r(820)), oy + P * (0.3 + 0.3 * r(821)), P * 0.04, 0, Math.PI * 2); g.fill();
    } else if (pattern === 'grassTufts') {
      g.strokeStyle = 'rgba(110,130,40,0.6)'; g.lineWidth = 1.5; g.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const x = ox + P * (0.15 + 0.7 * r(830 + i)), y = oy + P * (0.3 + 0.6 * r(835 + i)), h = P * 0.13;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x - P * 0.05, y - h); g.moveTo(x, y); g.lineTo(x + P * 0.01, y - h * 1.1); g.moveTo(x, y); g.lineTo(x + P * 0.06, y - h * 0.9); g.stroke();
      }
    } else if (pattern === 'acacias') {
      const x = ox + P * (0.3 + 0.4 * r(840)), y = oy + P * (0.75 + 0.1 * r(841)), w = P * (0.22 + 0.06 * r(842));
      g.strokeStyle = 'rgba(90,60,30,0.75)'; g.lineWidth = Math.max(1.5, P * 0.035);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - P * 0.3); g.stroke();
      g.fillStyle = 'rgba(70,100,35,0.75)'; g.beginPath(); g.ellipse(x, y - P * 0.34, w, P * 0.06, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(140,110,40,0.5)'; g.lineWidth = 1.2;
      for (let i = 0; i < 2; i++) { const gx = ox + P * (0.15 + 0.7 * r(845 + i)), gy = oy + P * (0.85 + 0.08 * r(848 + i)); g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx, gy - P * 0.1); g.stroke(); }
    } else if (pattern === 'jungle') {
      g.fillStyle = 'rgba(15,60,25,0.7)';
      for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(ox + P * (0.15 + 0.7 * r(850 + i)), oy + P * (0.2 + 0.6 * r(855 + i)), P * (0.1 + 0.06 * r(860 + i)), 0, Math.PI * 2); g.fill(); }
      g.fillStyle = 'rgba(120,200,90,0.35)';
      g.beginPath(); g.arc(ox + P * (0.3 + 0.4 * r(865)), oy + P * (0.3 + 0.4 * r(866)), P * 0.06, 0, Math.PI * 2); g.fill();
    } else if (pattern === 'kelp') {
      g.strokeStyle = 'rgba(110,90,30,0.6)'; g.lineWidth = Math.max(1.5, P * 0.035); g.lineCap = 'round';
      for (let i = 0; i < 2; i++) {
        const x = ox + P * (0.25 + 0.5 * r(870 + i)), y = oy + P * 0.92, h = P * (0.45 + 0.2 * r(875 + i));
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + P * 0.12, y - h * 0.5, x - P * 0.02, y - h); g.stroke();
      }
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
  // session 13e (chapter 4): the rift under lava — dark grey basalt, cracks that still glow orange, a wisp of smoke
  function drawLava(g, x, y, P) {
    const ox = x * P, oy = y * P, r = (k) => hash2(x, y, k);
    g.fillStyle = shade('#3b3533', 0.85 + r(1) * 0.25);
    g.fillRect(ox, oy, P, P);
    g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1; g.strokeRect(ox + 0.5, oy + 0.5, P - 1, P - 1);
    g.strokeStyle = 'rgba(255,120,40,0.75)'; g.lineWidth = Math.max(1.5, P * 0.04); g.lineCap = 'round';
    g.beginPath(); g.moveTo(ox + P * r(2), oy); g.lineTo(ox + P * (0.3 + 0.4 * r(3)), oy + P * 0.5); g.lineTo(ox + P * r(4), oy + P);
    if (r(5) < 0.5) { g.moveTo(ox + P * (0.3 + 0.4 * r(3)), oy + P * 0.5); g.lineTo(ox + P, oy + P * (0.3 + 0.4 * r(6))); }
    g.stroke(); g.lineCap = 'butt';
    if (r(7) < 0.3) { g.fillStyle = 'rgba(200,195,190,0.22)'; g.beginPath(); g.ellipse(ox + P * (0.3 + 0.4 * r(8)), oy + P * (0.25 + 0.3 * r(9)), P * 0.2, P * 0.1, -0.5, 0, Math.PI * 2); g.fill(); }
  }
  // session 11e (chapter 2): a dead sea — dark, still water with a few bubbles of foul gas
  function drawDeadWater(g, x, y, P) {
    const ox = x * P, oy = y * P, r = (k) => hash2(x, y, k);
    g.fillStyle = shade('#3a4a44', 0.9 + r(1) * 0.15);
    g.fillRect(ox, oy, P, P);
    g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1; g.strokeRect(ox + 0.5, oy + 0.5, P - 1, P - 1);
    g.fillStyle = 'rgba(120,140,90,0.35)';
    g.beginPath(); g.ellipse(ox + P * (0.25 + 0.5 * r(2)), oy + P * (0.3 + 0.4 * r(3)), P * 0.22, P * 0.08, r(4) * 3, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(200,210,190,0.35)'; g.lineWidth = 1.5;
    for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(ox + P * (0.15 + 0.7 * r(10 + i)), oy + P * (0.2 + 0.6 * r(20 + i)), P * (0.03 + 0.03 * r(30 + i)), 0, Math.PI * 2); g.stroke(); }
  }
  // after the catastrophe (session 11e: or a pulse of it) a biome whose conditions changed: frost where it became cold
  // (chapter 1: every change); in chapter 2 murky water where it lost its oxygen (◌) and dry sand where only
  // air-breathers stay (the coast, 🐾)
  function changed(g, x, y, P, id) {
    const k = pulsesDone(), B = BIOMES[id];
    if (!k || B.impassable) return;
    const now = condStage(id, k);
    if (now === null || JSON.stringify(now) === JSON.stringify(B.cond)) return;
    let add = now.filter((c) => !B.cond.includes(c));
    // session 14e (chapter 5): the dark winter — the ground darker, frost glittering on it (drawn after the rest)
    const dk = add.includes('dark');
    if (dk) add = add.filter((c) => c !== 'dark');
    if (dk && !add.length) { darkened(g, x, y, P, B.cond.includes('water')); return; }
    // session 13e (chapter 4): the salt flat the Long Rain filled is a lake, sour at the end
    if (add.includes('water')) { flooded(g, x, y, P); if (add.includes('acid')) sour(g, x, y, P); if (dk) darkened(g, x, y, P, true); return; }
    // session 16e (chapter 6's Last Glacial Maximum): 🧊 hard frost — snow with a blue rim on land, sea ice on water
    if (add.includes('severeCold')) { hardFrost(g, x, y, P, now.includes('water')); return; }
    // (session 16e: chapter 6's grass replacing the forests, ☀ — dry straw-coloured grass)
    if (add.includes('drought') && chapterData().cat.deadLook === 'ice' && !add.includes('land')) { grassland(g, x, y, P); return; }
    if (!chapterData().cat.pulses || add.includes('cold')) frost(g, x, y, P);
    else if (add.includes('stagnant')) murk(g, x, y, P);
    else if (add.includes('land')) { parched(g, x, y, P); if (add.includes('drought')) fallen(g, x, y, P); }
    // session 12e (chapter 3): the sour Cold Sea, the dried Southern Forest
    else if (add.includes('acid')) sour(g, x, y, P);
    else if (add.includes('drought')) parched(g, x, y, P);
  }
  // session 13e: the flooded salt flat — fresh lake water over the white crust, ripples, the crust's edge at the shore
  function flooded(g, x, y, P) {
    const ox = x * P, oy = y * P, r = (k) => hash2(x, y, k);
    g.fillStyle = shade('#4f97c4', 0.93 + r(180) * 0.12); g.fillRect(ox, oy, P, P);
    g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 2;
    for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(ox + P * (0.2 + 0.6 * r(181 + i)), oy + P * (0.25 + 0.5 * r(183 + i)), P * 0.12, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
  }
  // session 12e: the dried Coal Swamp — a grey scale tree fallen across the cracked ground
  function fallen(g, x, y, P) {
    const ox = x * P, oy = y * P, r = (k) => hash2(x, y, k);
    if (r(160) < 0.45) return;
    const a = (r(161) - 0.5) * 0.8, cx = ox + P * (0.3 + 0.4 * r(162)), cy = oy + P * (0.35 + 0.3 * r(163));
    g.strokeStyle = 'rgba(150,145,135,0.85)'; g.lineWidth = Math.max(2, P * 0.07); g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx - Math.cos(a) * P * 0.26, cy - Math.sin(a) * P * 0.26); g.lineTo(cx + Math.cos(a) * P * 0.26, cy + Math.sin(a) * P * 0.26); g.stroke();
    g.lineCap = 'butt';
  }
  // session 12e: the sea turned sour (⚗): a yellow-green tint with pale shell crumbs
  function sour(g, x, y, P) {
    const ox = x * P, oy = y * P, r = (k) => hash2(x, y, k);
    g.fillStyle = 'rgba(170,190,70,0.32)'; g.fillRect(ox, oy, P, P);
    g.fillStyle = 'rgba(240,235,200,0.55)';
    for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(ox + P * r(170 + i), oy + P * r(175 + i), P * 0.025, 0, Math.PI * 2); g.fill(); }
  }
  function murk(g, x, y, P) {
    const ox = x * P, oy = y * P, r = (k) => hash2(x, y, k);
    g.fillStyle = 'rgba(90,120,60,0.38)'; g.fillRect(ox, oy, P, P);
    g.fillStyle = 'rgba(150,190,80,0.5)';
    for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(ox + P * r(130 + i), oy + P * r(140 + i), P * 0.03, 0, Math.PI * 2); g.fill(); }
  }
  function parched(g, x, y, P) {
    const ox = x * P, oy = y * P, r = (k) => hash2(x, y, k);
    g.fillStyle = 'rgba(235,215,160,0.3)'; g.fillRect(ox, oy, P, P);
    g.strokeStyle = 'rgba(110,80,40,0.35)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(ox + P * r(150), oy + P * 0.15); g.lineTo(ox + P * (0.3 + 0.4 * r(151)), oy + P * 0.5); g.lineTo(ox + P * r(152), oy + P * 0.85); g.stroke();
  }
  // session 14e (chapter 5's dark winter): no light — the tile darker, frost glinting on land, pale specks on the water
  function darkened(g, x, y, P, water) {
    const ox = x * P, oy = y * P, r = (k) => hash2(x, y, k);
    g.fillStyle = 'rgba(8,10,24,0.32)'; g.fillRect(ox, oy, P, P);
    g.fillStyle = water ? 'rgba(200,215,235,0.35)' : 'rgba(235,245,255,0.75)';
    for (let i = 0; i < (water ? 2 : 4); i++) { g.beginPath(); g.arc(ox + P * (0.1 + 0.8 * r(190 + i)), oy + P * (0.1 + 0.8 * r(195 + i)), P * (water ? 0.025 : 0.03), 0, Math.PI * 2); g.fill(); }
  }
  // session 16e (chapter 6): a biome under the ice sheet — white-blue ice, a pale ridge, blue crevasses (a wall: the
  // tile is impassable, `deadPassable: false`)
  function drawIceSheet(g, x, y, P) {
    const ox = x * P, oy = y * P, r = (k) => hash2(x, y, k);
    g.fillStyle = shade('#e6f0f8', 0.95 + r(1) * 0.06); g.fillRect(ox, oy, P, P);
    // a soft blue shadow across the tile (the ice's swell)
    const sh = g.createLinearGradient(ox, oy, ox + P, oy + P);
    sh.addColorStop(0, 'rgba(255,255,255,0.5)'); sh.addColorStop(1, 'rgba(150,185,215,0.28)');
    g.fillStyle = sh; g.fillRect(ox, oy, P, P);
    g.strokeStyle = 'rgba(90,140,190,0.55)'; g.lineWidth = Math.max(1.5, P * 0.035); g.lineCap = 'round';
    g.beginPath();
    const n = r(2) < 0.5 ? 1 : 2;
    for (let i = 0; i < n; i++) {
      const cy = oy + P * (0.25 + 0.5 * r(3 + i)), a = (r(5 + i) - 0.5) * 0.6;
      g.moveTo(ox + P * 0.12, cy - a * P * 0.3); g.lineTo(ox + P * 0.5, cy + a * P * 0.1); g.lineTo(ox + P * 0.88, cy + a * P * 0.3);
    }
    g.stroke(); g.lineCap = 'butt';
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.beginPath(); g.ellipse(ox + P * (0.3 + 0.4 * r(8)), oy + P * (0.2 + 0.2 * r(9)), P * 0.16, P * 0.05, -0.3, 0, Math.PI * 2); g.fill();
  }
  // session 16e (chapter 6): 🧊 hard frost — on land a snow cover with a blue rim and snow specks, on water sea ice (white
  // floes with blue edges between dark leads)
  function hardFrost(g, x, y, P, water) {
    const ox = x * P, oy = y * P, r = (k) => hash2(x, y, k);
    if (water) {
      for (let i = 0; i < 3; i++) {
        const cx = ox + P * (0.2 + 0.6 * r(210 + i)), cy = oy + P * (0.2 + 0.6 * r(215 + i)), s = P * (0.13 + 0.08 * r(220 + i));
        g.fillStyle = 'rgba(245,250,255,0.9)'; g.strokeStyle = 'rgba(110,160,210,0.8)'; g.lineWidth = Math.max(1, P * 0.025);
        g.beginPath(); g.moveTo(cx - s, cy - s * 0.4); g.lineTo(cx - s * 0.2, cy - s); g.lineTo(cx + s, cy - s * 0.5); g.lineTo(cx + s * 0.7, cy + s * 0.7); g.lineTo(cx - s * 0.5, cy + s * 0.8); g.closePath(); g.fill(); g.stroke();
      }
      return;
    }
    g.fillStyle = 'rgba(244,249,255,0.62)'; g.fillRect(ox, oy, P, P);
    g.strokeStyle = 'rgba(110,160,215,0.6)'; g.lineWidth = Math.max(1.5, P * 0.05);
    g.strokeRect(ox + P * 0.06, oy + P * 0.06, P * 0.88, P * 0.88);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(ox + P * (0.15 + 0.7 * r(225 + i)), oy + P * (0.15 + 0.7 * r(230 + i)), P * 0.035, 0, Math.PI * 2); g.fill(); }
  }
  // session 16e (chapter 6's Great Cooling): grass takes the place of the forest — a straw-coloured wash with dry blades
  function grassland(g, x, y, P) {
    const ox = x * P, oy = y * P, r = (k) => hash2(x, y, k);
    g.fillStyle = 'rgba(222,196,110,0.34)'; g.fillRect(ox, oy, P, P);
    g.strokeStyle = 'rgba(150,120,40,0.6)'; g.lineWidth = Math.max(1, P * 0.03); g.lineCap = 'round';
    g.beginPath();
    for (let i = 0; i < 3; i++) {
      const bx = ox + P * (0.15 + 0.7 * r(240 + i)), by = oy + P * (0.3 + 0.55 * r(245 + i)), h = P * 0.14;
      g.moveTo(bx, by); g.lineTo(bx - h * 0.4, by - h); g.moveTo(bx, by); g.lineTo(bx + h * 0.1, by - h * 1.1); g.moveTo(bx, by); g.lineTo(bx + h * 0.5, by - h * 0.8);
    }
    g.stroke(); g.lineCap = 'butt';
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
    if (show) { more = true; showCamera(now); }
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
    for (const el of document.querySelectorAll('#hud .chip, #tools, #tutBar')) {   // not the layer's legend: labels pushed out from under it would pile up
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
    // (session 13c: a new week of the monsoon redraws the wadis)
    const wk = typeof weatherNow === 'function' ? weatherNow() : null;
    if (ground && wk !== groundWeather) ground = null;
    if (!ground) { buildGround(); groundWeather = wk; }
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
    if (show) showGround(now);
    const base = show ? show.comp : ground;
    if (sw > 0 && sh > 0) ctx.drawImage(base, sx, sy, sw, sh, o.x + sx / s, o.y + sy / s, sw / s, sh / s);
    if (show) showIce(now, T);
    // session 14e: after the asteroid the sky is dark — a dusk tint over the map × the lost Light (chapter 5), to the end
    // (the impact's show fades it in itself)
    if (typeof lightOn === 'function' && lightOn() && lightNow() < 100 && !(show && show.impact && iceK(now) < IMPACT_DUSK)) drawDusk(duskAlpha());
    // the map layer (session 10c, render/layers.js): its cached tints under the objects
    if (!show) Layers.drawUnder(ctx, T);

    const x0 = Math.max(0, Camera.toTile(0, 0).x - 1), y0 = Math.max(0, Camera.toTile(0, 0).y - 1);
    const x1 = Math.min(G.map.w - 1, Camera.toTile(Camera.W, Camera.H).x + 1), y1 = Math.min(G.map.h - 1, Camera.toTile(Camera.W, Camera.H).y + 1);
    const vis = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && G.map.seen[idx(x, y)];
    const centre = (x, y) => Camera.toScreen(x + 0.5, y + 0.5);
    // session 12c: Burnt Ground and the patch a fire week will burn (sim/air.js) — always on the map, never a silent loss
    if (!show && (G.fire || G.burnt)) drawFire(T, vis);

    // session 12b: the forest grown round Flora's colonies (sim/traits.js growForest): three small trees on the tile
    if (G.forest && G.forest.length) for (const i of G.forest) { const fx = i % G.map.w, fy = (i - fx) / G.map.w; if (vis(fx, fy)) drawForest(Camera.toScreen(fx, fy), T); }
    // a Leader at home stands beside the dome: the colony moves left, the Leader right (SHARE_SHIFT of a tile)
    for (const c of G.colonies) if (vis(c.x, c.y)) {
      const l = leaderAt(c.x, c.y), p = centre(c.x, c.y), dx = l && leaderPos(l, now).t >= 1 ? -T * SHARE_SHIFT : 0;
      Art.colony(c, ctx, p.x + dx, p.y, T, c.dead ? '#8d8a84' : KINGDOMS[G.kingdom].color);
    }
    for (const ob of G.objects) if (vis(ob.x, ob.y) && !(ob.t === 'site' && colonyAt(ob.x, ob.y))) {
      const p = centre(ob.x, ob.y);
      // (session 14e: the impact's crater — a plain ring until its own drawing, session 14d, is in OBJECT_TYPES and art/)
      if (ob.t === 'crater' && !OBJECT_TYPES.crater) drawCraterStub(p.x, p.y, T); else Art.object(ob, ctx, p.x, p.y, T);
    }
    if (show) showFlags(now, T, vis, centre);
    else { drawPath(currentPlanPath(), T); drawBlock(T); }
    for (const n of G.neutrals) if (n.hunter && n.active && !n.guards && vis(n.x, n.y)) drawHunterWay(n, T);
    for (const n of G.neutrals) if (vis(n.x, n.y)) drawNeutral(n, T);
    G.leaders.forEach((l, i) => {
      const p0 = leaderPos(l, now), p = centre(p0.x, p0.y);
      if (p0.t >= 1 && colonyAt(l.x, l.y)) p.x += T * SHARE_SHIFT;
      if (i === G.sel) {
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(2, T * 0.05);
        ctx.beginPath(); ctx.ellipse(p.x, p.y + T * 0.26, T * 0.36, T * 0.14, 0, 0, Math.PI * 2); ctx.stroke();
      }
      // (session 15d, owner's note 5: a creature of the kingdom with its flag, facing the way it last stepped, its legs
      // moving only while a step is drawn)
      Art.leader(G.kingdom, ctx, p.x, p.y, T, { who: Art.leaderWho(l), face: face[l.id] || 1, walk: p0.t < 1 ? p0.t : null });
    });
    if (!show) Layers.drawOver(ctx, T);
    // the fog over everything, drawn smoothed from its small cache
    const f0 = Camera.toScreen(-1, -1), fs = T / FOG_CACHE_PX;
    if (show) ctx.globalAlpha = 0.5;   // the catastrophe shows the whole sea under a thin fog
    ctx.drawImage(fog, f0.x, f0.y, fog.width * fs, fog.height * fs);
    ctx.globalAlpha = 1;
    // the labels keep clear of the panels over the map (placeLabel)
    for (const n of G.neutrals) if (vis(n.x, n.y)) drawNeutralLabel(n, T);
    for (const n of G.neutrals) if (n.hunter && vis(n.x, n.y)) drawHunterTag(n, T);
    // session 15d: with several colonies each wears its name (session 15c's fun names) under it, when the tiles are big
    // enough to read it
    if (!show && T >= NAME_MIN_T && G.colonies.filter((c) => !c.dead).length > 1) for (const c of G.colonies) if (!c.dead && vis(c.x, c.y)) drawColonyName(c, T);
    if (mark) drawMark(mark, T);
    if (flash) {
      const p = Camera.toScreen(flash.x, flash.y), k = (now - flash.t0) / 450;
      ctx.strokeStyle = 'rgba(255,255,255,' + (1 - k) + ')'; ctx.lineWidth = 3;
      ctx.strokeRect(p.x + 2, p.y + 2, T - 4, T - 4);
    }
    // session 15a: the chip over a tapped thing follows the map (ui/maptap.js)
    if (typeof MapTap !== 'undefined') MapTap.place();
  }

  // a forest tile: three young trees (a dark green crown on a short trunk) over the ground, in the tile at o (top-left)
  function drawForest(o, T) {
    for (const [fx, fy, k] of [[0.27, 0.42, 0.95], [0.66, 0.3, 1], [0.7, 0.74, 0.85]]) {
      const x = o.x + fx * T, y = o.y + fy * T, h = T * 0.42 * k;
      ctx.fillStyle = '#5d4630'; ctx.fillRect(x - T * 0.025, y, T * 0.05, h * 0.3);
      ctx.fillStyle = '#3e9b48'; ctx.strokeStyle = 'rgba(10,30,12,0.85)'; ctx.lineWidth = Math.max(1, T * 0.022);
      for (const [t, w] of [[0, 0.36], [-0.28, 0.28]]) {
        ctx.beginPath(); ctx.moveTo(x, y + (t - 0.55) * h); ctx.lineTo(x + w * h, y + (t + 0.05) * h); ctx.lineTo(x - w * h, y + (t + 0.05) * h); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
  }

  // ── session 12c: fire weeks on the map ──
  function flame(x, y, r) {
    const g = ctx.createLinearGradient(x, y - r, x, y + r);
    g.addColorStop(0, '#ffeb3b'); g.addColorStop(0.5, '#ff9800'); g.addColorStop(1, '#e53935');
    ctx.fillStyle = g; ctx.strokeStyle = 'rgba(60,20,10,0.85)'; ctx.lineWidth = Math.max(1, r * 0.12);
    ctx.beginPath(); ctx.moveTo(x, y - r);
    ctx.bezierCurveTo(x + r * 0.9, y - r * 0.1, x + r * 0.75, y + r, x, y + r);
    ctx.bezierCurveTo(x - r * 0.75, y + r, x - r * 0.9, y - r * 0.1, x - r * 0.25, y - r * 0.35);
    ctx.quadraticCurveTo(x - r * 0.1, y - r * 0.05, x, y - r); ctx.fill(); ctx.stroke();
  }
  function drawFire(T, vis) {
    if (G.burnt) for (const k in G.burnt) {
      if (G.day >= G.burnt[k]) continue;
      const x = k % G.map.w, y = Math.floor(k / G.map.w);
      if (!vis(x, y)) continue;
      const p = Camera.toScreen(x, y);
      ctx.fillStyle = 'rgba(38,30,26,0.62)'; ctx.fillRect(p.x, p.y, T, T);
      ctx.fillStyle = '#ff7043';
      for (let i = 0; i < 3; i++) { const h = (k * 7 + i * 13) % 10 / 10, v = (k * 3 + i * 17) % 10 / 10; ctx.beginPath(); ctx.arc(p.x + T * (0.15 + h * 0.7), p.y + T * (0.15 + v * 0.7), Math.max(1, T * 0.03), 0, Math.PI * 2); ctx.fill(); }
    }
    const f = G.fire;
    if (!f) return;
    const inP = (x, y) => f.tiles.some(([a, b]) => a === x && b === y);
    ctx.fillStyle = 'rgba(255,87,34,0.3)';
    for (const [x, y] of f.tiles) { const p = Camera.toScreen(x, y); ctx.fillRect(p.x, p.y, T, T); }
    // the patch's edge, dashed
    ctx.save(); ctx.strokeStyle = '#ff5722'; ctx.lineWidth = Math.max(2, T * 0.06); ctx.setLineDash([T * 0.16, T * 0.1]);
    ctx.beginPath();
    for (const [x, y] of f.tiles) {
      const p = Camera.toScreen(x, y);
      if (!inP(x, y - 1)) { ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + T, p.y); }
      if (!inP(x, y + 1)) { ctx.moveTo(p.x, p.y + T); ctx.lineTo(p.x + T, p.y + T); }
      if (!inP(x - 1, y)) { ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y + T); }
      if (!inP(x + 1, y)) { ctx.moveTo(p.x + T, p.y); ctx.lineTo(p.x + T, p.y + T); }
    }
    ctx.stroke(); ctx.restore();
    const c = Camera.toScreen(f.x + 0.5, f.y + 0.5);
    flame(c.x, c.y, T * 0.32);
    // the days left, in a bubble under the flame
    const left = Math.max(0, f.day - G.day), txt = tr('{n} d', { n: left });
    ctx.font = '600 ' + Math.max(11, Math.round(T * 0.26)) + 'px system-ui, sans-serif';
    const w = ctx.measureText(txt).width + 10, h = Math.max(15, T * 0.34);
    ctx.fillStyle = 'rgba(120,30,10,0.9)'; roundRect(c.x - w / 2, c.y + T * 0.36, w, h, h / 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, c.x, c.y + T * 0.36 + h / 2);
  }
  // the path: dots, green for today and grey for later; at its end a ring with the cost
  function drawPath(p, T) {
    if (!p) return;
    const l = selLeader();
    let prev = Camera.toScreen(l.x + 0.5, l.y + 0.5);
    // session 15a: a Leader at home is drawn beside the dome (SHARE_SHIFT): the path starts at its flag, not between
    if (colonyAt(l.x, l.y) && leaderPos(l, performance.now()).t >= 1) prev.x += T * SHARE_SHIFT;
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

  // session 11b: where a path the realm refused stops — a red dashed step from the path's end (or the Leader) onto the
  // first tile the army cannot breathe on, and a red ring with a cross there
  function drawBlock(T) {
    const l = selLeader();
    if (!block || !l || block.l !== l.id) return;
    const p = currentPlanPath(), last = p && p.steps.length ? p.steps[p.steps.length - 1] : { x: l.x, y: l.y };
    if (Math.max(Math.abs(last.x - block.x), Math.abs(last.y - block.y)) > 1) return;
    const a = Camera.toScreen(last.x + 0.5, last.y + 0.5), b = Camera.toScreen(block.x + 0.5, block.y + 0.5), r = Math.max(9, T * 0.22);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.setLineDash([Math.max(4, T * 0.08), Math.max(4, T * 0.08)]);
    ctx.strokeStyle = 'rgba(10,20,30,0.6)'; ctx.lineWidth = Math.max(5, T * 0.12);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = '#ff5a4e'; ctx.lineWidth = Math.max(2.5, T * 0.06);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#e53935'; ctx.strokeStyle = 'rgba(10,20,30,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const d = r * 0.45;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2.5, r * 0.28);
    ctx.beginPath(); ctx.moveTo(b.x - d, b.y - d); ctx.lineTo(b.x + d, b.y + d); ctx.moveTo(b.x + d, b.y - d); ctx.lineTo(b.x - d, b.y + d); ctx.stroke();
    ctx.restore();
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
  // session 15d: a colony's name in a dark tag edged with the kingdom's colour, under its tile (above it when a panel is
  // in the way)
  const NAME_MIN_T = 34;   // px of a tile: below it the names are left out
  function drawColonyName(c, T) {
    const name = tr(colonyName(c));
    if (!name) return;
    ctx.font = '600 11px "Segoe UI", Arial, sans-serif';
    const w = ctx.measureText(name).width + 12, h = 16;
    const p = placeLabel(Camera.toScreen(c.x + 0.5, c.y + 0.98), w, h, Camera.toScreen(c.x + 0.5, c.y + 0.02));
    ctx.fillStyle = 'rgba(9,22,36,0.82)'; ctx.strokeStyle = KINGDOMS[G.kingdom].color; ctx.lineWidth = 1.2;
    roundRect(p.x - w / 2, p.y - h / 2, w, h, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    ctx.fillText(name, p.x, p.y + 1);
  }

  function drawNeutralLabel(n, T) {
    let p = Camera.toScreen(n.x + 0.5, n.y + 0.92);
    const st = strengthOf(n, selLeader());
    const cnt = '≈' + fmtStack(aboutCount(armyCount(n.army)));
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

  // session 14e: the dusk of the dark week and the dark winter (chapter 5): its strength from the Light lost (0 at Light
  // 100, DUSK_MAX at Light 0), a little more once the dark winter has come
  const DUSK_MAX = 0.46, DUSK = '12,16,34';
  function duskAlpha() { return DUSK_MAX * (1 - lightNow() / 100) + (G.after ? 0.06 : 0); }
  function drawDusk(a) {
    if (a <= 0) return;
    const p0 = Camera.toScreen(0, 0), p1 = Camera.toScreen(G.map.w, G.map.h);
    const x0 = Math.max(0, p0.x), y0 = Math.max(0, p0.y), x1 = Math.min(Camera.W, p1.x), y1 = Math.min(Camera.H, p1.y);
    if (x1 <= x0 || y1 <= y0) return;
    ctx.fillStyle = 'rgba(' + DUSK + ',' + a.toFixed(3) + ')'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  // session 14e: the crater before its drawing exists (session 14d): a dark ring with a raised pale rim
  function drawCraterStub(x, y, T) {
    const r = T * 0.36;
    ctx.fillStyle = 'rgba(40,42,48,0.75)'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(214,206,190,0.9)'; ctx.lineWidth = Math.max(2, T * 0.08); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(214,206,190,0.8)'; ctx.beginPath(); ctx.arc(x, y, r * 0.22, 0, Math.PI * 2); ctx.fill();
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

  // ── the catastrophe on the map (session 9c; ui/results.js drives it, a tap skips it) ──
  // Before the catastrophe's window: the ground as it was (G.after off while it is drawn) turns into the ground after
  // tile by tile, from the south edge of the map (the pole side) to the north, behind a white front of ice; each tile
  // that changes (a vanished biome: dry land with ice; a biome that became cold: frost) flashes white as it turns. Then
  // the settlements: those that live on glow (a gold ring), those that died fade and get a small dark mark. Only the
  // biomes' changes of the chapter (threatOf) and G.result.list are read: no rule changes. The fog is drawn thin and
  // the view follows the front up to the Leader. o: { iceMs, flagMs, flags: [{ x, y, survives, capital }], follow: { x, y } }
  // Session 11e: the show of a pulse of a catastrophe in pulses (chapter 2): o.stage — the pulse (1-based) whose change
  // is shown (default: the last one that came); o.from — { x, y }: the front spreads from there in rings (the river
  // mouth), not from the south; o.tint — the colour of the front ('ice' white, 'bloom' green algae, 'dead' dark water).
  // (session 12e: 'dry' the brown front of the drying swamp, 'volcano' the grey haze of the Great Dying; o.glow — a red
  // glow at `from`, the volcanic fissure, and a grey haze that moves west from it while the tiles turn)
  // (session 13e, chapter 4: 'rain' — grey rain sweeps from the west over the whole map, then the salt flat fills from
  // its shores inwards; o.haze 'east' — the volcanoes' haze moves east; a dying land biome, the rift, flashes the colour
  // of lava as it turns, so the lava runs north and south along the rift from the fissure)
  // (session 14e, chapter 5: 'impact' — a streak from the sky to `from`, a white flash, a ring of water running out over
  // the sea, the reef turning grey, then the dusk fading in; 'dark' — the dusk goes almost black for a moment and frost
  // glitters on the land as the lit biomes turn 🌑)
  const SHOW_TINT = { ice: '235,248,255', bloom: '150,215,90', dead: '40,58,50', dry: '176,120,60', volcano: '96,90,86', rain: '150,175,200', impact: '150,150,150', dark: '10,14,30' };
  const LAVA_TINT = '255,110,40', RAIN_SWEEP = 0.55;
  function catShow(o) {
    if (!G || !cv) return false;
    const P = GROUND_CACHE_PX, W = G.map.w, H = G.map.h;
    const keepA = G.after, keepP = G.pulse, k = o.stage || pulsesDone();
    G.after = false; G.pulse = k - 1; ground = null; buildGround(); const before = ground;
    G.after = keepA; G.pulse = keepP; ground = null; buildGround();
    const comp = document.createElement('canvas');
    comp.width = before.width; comp.height = before.height;
    comp.getContext('2d').drawImage(before, 0, 0);
    before.width = before.height = 0;
    // when each tile turns (a share of the ice's time): the south first (or the nearest to `from` first), a little ragged
    const thr = new Float32Array(W * H).fill(-1), from = o.from || null;
    const far = from ? Math.max(...[[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]].map((c) => Math.hypot(c[0] - from.x, c[1] - from.y))) : 1;
    const rain = o.tint === 'rain', lava = {};
    // (the rain fills a basin from its shores: a tile's distance to the nearest tile of another biome)
    const shore = (x, y) => { const b = biomeAt(x, y); for (let r = 1; r < 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && inMap(x + dx, y + dy) && biomeAt(x + dx, y + dy) !== b) return r; return 8; };
    let most = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const id = biomeAt(x, y), t = threatStep(id, k);
      if (BIOMES[id].impassable || t === 'green' || t === 'dead') continue;
      const d = rain ? shore(x, y) : from ? Math.hypot(x - from.x, y - from.y) / far : (H - 1 - y) / Math.max(1, H - 1);
      most = Math.max(most, d);
      thr[idx(x, y)] = d;
      if (t === 'red' && chapterData().cat.deadPassable && !BIOMES[id].cond.includes('water')) lava[idx(x, y)] = LAVA_TINT;
    }
    // a front from a point is stretched over the whole show (the changed tiles may lie near it); the rain's tiles turn
    // after the rain has swept over the map
    for (let i = 0; i < thr.length; i++) if (thr[i] >= 0) {
      const x = i % W, y = (i - x) / W;
      thr[i] = rain ? clamp(RAIN_SWEEP * 0.8 + (thr[i] - 1) / Math.max(1, most - 1) * 0.3 + hash2(x, y, 9) * 0.06, 0, 0.98)
        : clamp((from ? thr[i] / Math.max(0.05, most) : thr[i]) * 0.82 + hash2(x, y, 9) * 0.14, 0, 0.98);
    }
    show = { t0: performance.now(), iceMs: o.iceMs, flagMs: o.flagMs, flags: o.flags || [], follow: o.follow || null, from, tint: SHOW_TINT[o.tint] || SHOW_TINT.ice, glow: !!o.glow && !!from,
      rain, lava, haze: o.haze || 'west', comp, cg: comp.getContext('2d'), thr, turned: new Uint8Array(W * H), sounded: 0,
      impact: o.tint === 'impact' && !!from, dark: o.tint === 'dark' };
    // (session 14e: the impact's tiles turn after the streak and the flash, the ring of water spreading from `from`)
    if (show.impact) for (let i = 0; i < thr.length; i++) if (thr[i] >= 0) thr[i] = clamp(IMPACT_HIT + 0.08 + thr[i] * 0.5, 0, 0.98);
    if (ICE_SHOWS.includes(o.tint)) iceAgeShow(o.tint, k);
    dirty();
    return true;
  }
  // session 16e (chapter 6, the ice age; spec/chapter6.md › 10.2): three shows of a pulse.
  //   'iceSouth' (the Great Cooling): a white sheet of ice rises from the south edge over Antarctica, then the grass's
  //     straw colour runs north over the Savanna and the Prairie (the tiles turn from the south up);
  //   'seaFalls' (the sea falls 120 m): the water draws back from the Shallow Shelf — its tiles dry from their coasts
  //     outwards, sand-coloured, with ripples running off them — while the Coastal Sea gets its frost;
  //   'iceSheet' (the Last Glacial Maximum): the ice sheet slides down from the north edge over Scandinavia, snow falls
  //     over the whole map and the north turns white (🧊) behind it.
  // Each tile flashes the colour of what it becomes (ice, straw grass, sand, frost); the camera follows the front.
  const ICE_SHOWS = ['iceSouth', 'seaFalls', 'iceSheet'];
  const ICE_TINT = { dead: '240,248,255', grass: '222,190,96', sand: '204,176,124', frost: '228,240,252', hard: '250,253,255' };
  function iceAgeShow(kind, k) {
    const W = G.map.w, H = G.map.h, thr = show.thr;
    show.kind = kind;
    let top = H, bottom = -1;
    for (let i = 0; i < thr.length; i++) {
      if (thr[i] < 0) continue;
      const x = i % W, y = (i - x) / W, id = biomeAt(x, y), was = condStage(id, k - 1), now = condStage(id, k);
      const dried = !!was && !!now && was.includes('water') && !now.includes('water');
      const add = now && was ? now.filter((c) => !was.includes(c)) : [];
      show.lava[i] = now === null ? ICE_TINT.dead : dried ? ICE_TINT.sand : add.includes('severeCold') ? ICE_TINT.hard : add.includes('drought') ? ICE_TINT.grass : ICE_TINT.frost;
      if (now === null) { top = Math.min(top, y); bottom = Math.max(bottom, y); }
      const j = hash2(x, y, 9) * 0.1;
      if (kind === 'iceSouth') thr[i] = clamp(now === null ? 0.05 + (H - 1 - y) / H * 0.25 + j : 0.32 + (H - 1 - y) / H * 0.5 + j, 0, 0.98);
      else if (kind === 'iceSheet') thr[i] = clamp(now === null ? 0.05 + y / H * 0.3 + j : 0.3 + y / H * 0.55 + j, 0, 0.98);
      else if (kind === 'seaFalls') {
        // the shelf dries from its coasts (the tiles beside land before the pulse) outwards; the cold coast later
        let d = 6;
        if (dried) for (let r = 1; r < 6 && d === 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !inMap(x + dx, y + dy)) continue;
          const c = condStage(biomeAt(x + dx, y + dy), k - 1);
          if (c && !c.includes('water') && !BIOMES[biomeAt(x + dx, y + dy)].impassable) { d = r; break; }
        }
        thr[i] = clamp(dried ? 0.12 + (d - 1) * 0.12 + j : 0.55 + j * 3, 0, 0.98);
      }
    }
    // the ice sheet's reach: from the map's edge to the far side of the dying biome
    show.iceEdge = kind === 'iceSouth' ? (bottom >= 0 ? top : H) : kind === 'iceSheet' ? (bottom >= 0 ? bottom + 1 : 0) : null;
  }
  function catShowEnd() {
    if (!show) return;
    show.comp.width = show.comp.height = 0;
    show = null;
    dirty();
  }
  const iceK = (now) => clamp((now - show.t0) / show.iceMs, 0, 1.2);
  // the view follows the front of the ice north from the south edge and stops on the Leader (o.follow)
  // then, while the settlements show their fates, it moves to the middle of them
  function showCamera(now) {
    if (!show.follow) return;
    const H = G.map.h, fy = (H - 1) - (iceK(now) / 0.82) * (H - 1), f = show.follow;
    // session 11e: a front from a point (the river mouth) is watched from that point
    let x = show.from ? show.from.x : f.x, y = show.from ? show.from.y : Math.max(f.y, Math.min(H - 1, fy + 3));
    if (show.flags.length) {
      const e = smoothstep(clamp((now - show.t0 - show.iceMs) / (show.flagMs * 0.4), 0, 1));
      const xs = show.flags.map((q) => q.x).concat(f.x), ys = show.flags.map((q) => q.y).concat(f.y);
      x = lerp(x, (Math.min(...xs) + Math.max(...xs)) / 2, e);
      y = lerp(y, (Math.min(...ys) + Math.max(...ys)) / 2, e);
    }
    Camera.centerOn(x, y);
  }
  // the tiles whose time came are copied from the ground after
  function showGround(now) {
    const k = iceK(now), P = GROUND_CACHE_PX, W = G.map.w;
    for (let i = 0; i < show.thr.length; i++) {
      if (show.turned[i] || show.thr[i] < 0 || show.thr[i] > k) continue;
      const x = i % W, y = (i - x) / W;
      show.cg.drawImage(ground, x * P, y * P, P, P, x * P, y * P, P, P);
      show.turned[i] = 1;
    }
  }
  // the front of the ice: a white band moving north, a cold tint behind it, a flash on each tile as it turns
  function showIce(now, T) {
    const k = iceK(now), H = G.map.h, W = G.map.w;
    const fade = clamp(1 - ((now - show.t0 - show.iceMs) / show.flagMs), 0, 1);
    if (fade <= 0) return;
    const fy = (H - 1) - (k / 0.82) * (H - 1);
    const top = Camera.toScreen(0, fy).y, band = T * 2.5, bottom = Camera.toScreen(0, H).y;
    // session 11e: a front from a point has no band of ice, only its tiles flash in its colour
    if (!show.from && top < Camera.H && bottom > 0) {
      const g = ctx.createLinearGradient(0, top, 0, top + band);
      g.addColorStop(0, 'rgba(240,250,255,' + (0.6 * fade) + ')');
      g.addColorStop(1, 'rgba(200,230,255,' + (0.14 * fade) + ')');
      ctx.fillStyle = g;
      ctx.fillRect(0, top, Camera.W, band);
      ctx.fillStyle = 'rgba(200,230,255,' + (0.14 * fade) + ')';
      if (bottom > top + band) ctx.fillRect(0, top + band, Camera.W, bottom - top - band);
    }
    if (show.impact) showImpact(now, T, k, fade);
    else if (show.glow) showGlow(now, T, k, fade);
    if (show.rain) showRain(now, T, k, fade);
    if (show.dark) showDark(now, T, k, fade);
    if (show.kind) showIceAge(now, T, k, fade);
    for (let i = 0; i < show.thr.length; i++) {
      const d = k - show.thr[i];
      if (show.thr[i] < 0 || d < 0 || d > 0.16) continue;
      const x = i % W, y = (i - x) / W, p = Camera.toScreen(x, y);
      if (p.x > Camera.W || p.y > Camera.H || p.x + T < 0 || p.y + T < 0) continue;
      ctx.fillStyle = 'rgba(' + (show.lava[i] || show.tint) + ',' + (0.85 * (1 - d / 0.16)) + ')';
      ctx.fillRect(p.x, p.y, T, T);
    }
  }
  // session 12e: the volcanoes of the Great Dying — a red glow that pulses at the fissure (show.from) and a grey haze
  // that spreads west from it over the map while the tiles turn
  function showGlow(now, T, k, fade) {
    const f = show.from, p = Camera.toScreen(f.x + 0.5, f.y + 0.5), W = G.map.w;
    // (session 13e: chapter 4's haze moves east from the rift)
    if (show.haze === 'east') {
      const ex = Camera.toScreen(f.x + clamp(k / 0.82, 0, 1) * (W - f.x + 2), 0).x, left = Camera.toScreen(0, 0).x;
      if (ex > left) {
        const g = ctx.createLinearGradient(ex - T * 4, 0, ex, 0);
        g.addColorStop(0, 'rgba(96,90,86,' + (0.32 * fade) + ')'); g.addColorStop(1, 'rgba(96,90,86,0)');
        ctx.fillStyle = g; ctx.fillRect(ex - T * 4, 0, T * 4, Camera.H);
        if (ex - T * 4 > left) { ctx.fillStyle = 'rgba(96,90,86,' + (0.32 * fade) + ')'; ctx.fillRect(left, 0, ex - T * 4 - left, Camera.H); }
      }
    }
    const hx = show.haze === 'east' ? Infinity : Camera.toScreen(f.x - clamp(k / 0.82, 0, 1) * (f.x + 2), 0).x, right = Camera.toScreen(W, 0).x;
    if (hx < right) {
      const g = ctx.createLinearGradient(hx, 0, hx + T * 4, 0);
      g.addColorStop(0, 'rgba(96,90,86,0)'); g.addColorStop(1, 'rgba(96,90,86,' + (0.32 * fade) + ')');
      ctx.fillStyle = g; ctx.fillRect(hx, 0, T * 4, Camera.H);
      if (right > hx + T * 4) { ctx.fillStyle = 'rgba(96,90,86,' + (0.32 * fade) + ')'; ctx.fillRect(hx + T * 4, 0, right - hx - T * 4, Camera.H); }
    }
    const pulse = 0.75 + 0.25 * Math.sin((now - show.t0) / 140), r = T * (2.2 + 0.6 * pulse);
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, 'rgba(255,200,90,' + (0.95 * fade) + ')'); g.addColorStop(0.35, 'rgba(240,90,40,' + (0.7 * fade) + ')'); g.addColorStop(1, 'rgba(200,40,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  }
  // session 13e: the Long Rain — a grey curtain of slanted rain sweeps from the west edge over the whole map (in the
  // first RAIN_SWEEP of the show), then stays thin over it while the salt flat fills
  function showRain(now, T, k, fade) {
    const W = G.map.w, H = G.map.h, left = Camera.toScreen(0, 0).x, top = Camera.toScreen(0, 0).y, bottom = Camera.toScreen(0, H).y;
    const fx = Camera.toScreen(clamp(k / RAIN_SWEEP, 0, 1) * (W + 2), 0).x;
    if (fx <= left) return;
    const a = fade * (k < RAIN_SWEEP ? 1 : 0.6);
    ctx.fillStyle = 'rgba(110,125,140,' + (0.22 * a) + ')'; ctx.fillRect(left, top, fx - left, bottom - top);
    ctx.strokeStyle = 'rgba(215,228,240,' + (0.55 * a) + ')'; ctx.lineWidth = Math.max(1, T * 0.04); ctx.lineCap = 'round';
    const step = Math.max(10, T * 0.45), fall = ((now - show.t0) / 4) % step, len = T * 0.4;
    ctx.beginPath();
    for (let y = Math.max(top, 0) - step + fall; y < Math.min(bottom, Camera.H); y += step) {
      for (let x = Math.max(left, 0) + ((Math.floor(y / step) * 37) % step); x < Math.min(fx, Camera.W); x += step) { ctx.moveTo(x, y); ctx.lineTo(x - len * 0.3, y + len); }
    }
    ctx.stroke(); ctx.lineCap = 'butt';
  }
  // session 14e (chapter 5): the asteroid — in the first IMPACT_HIT of the show a bright streak falls from the top-right
  // corner to `from`; then a white flash over the whole screen and a fireball there; a ring of water (the tsunami) runs
  // out over the sea tiles while the reef turns grey; the dusk fades in to its strength after the impact (duskAlpha)
  const IMPACT_HIT = 0.22, IMPACT_DUSK = 0.82;
  function showImpact(now, T, k, fade) {
    const f = show.from, p = Camera.toScreen(f.x + 0.5, f.y + 0.5), W = G.map.w, H = G.map.h;
    // the dusk, fading in after the flash (it stays when the show ends: render's draw)
    if (k < IMPACT_DUSK) drawDusk(duskAlpha() * smoothstep(clamp((k - IMPACT_HIT) / (IMPACT_DUSK - IMPACT_HIT), 0, 1)));
    if (k < IMPACT_HIT) {
      // the streak: from the screen's top-right corner to the point, its head bright, a fading tail
      const e = k / IMPACT_HIT, sx = Camera.W + T, sy = -T, hx = lerp(sx, p.x, e), hy = lerp(sy, p.y, e);
      const tx = lerp(sx, p.x, Math.max(0, e - 0.35)), ty = lerp(sy, p.y, Math.max(0, e - 0.35));
      const g = ctx.createLinearGradient(tx, ty, hx, hy);
      g.addColorStop(0, 'rgba(255,170,80,0)'); g.addColorStop(1, 'rgba(255,240,200,0.95)');
      ctx.strokeStyle = g; ctx.lineWidth = Math.max(3, T * 0.18); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke(); ctx.lineCap = 'butt';
      const rg = ctx.createRadialGradient(hx, hy, 0, hx, hy, T * 0.6);
      rg.addColorStop(0, 'rgba(255,255,240,1)'); rg.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(hx, hy, T * 0.6, 0, Math.PI * 2); ctx.fill();
      return;
    }
    // the ring of water over the sea tiles, out from the point
    const far = Math.max(W, H), rr = (k - IMPACT_HIT) / (1 - IMPACT_HIT) * far * 0.75;
    if (rr > 0 && fade > 0) {
      for (let y = Math.max(0, Math.floor(f.y - rr - 1)); y <= Math.min(H - 1, Math.ceil(f.y + rr + 1)); y++) for (let x = Math.max(0, Math.floor(f.x - rr - 1)); x <= Math.min(W - 1, Math.ceil(f.x + rr + 1)); x++) {
        const d = Math.abs(Math.hypot(x - f.x, y - f.y) - rr);
        if (d > 1.2) continue;
        const b = biomeAt(x, y), cond = condAt(x, y) || BIOMES[b].cond;
        if (BIOMES[b].impassable || !cond.includes('water')) continue;
        const q = Camera.toScreen(x, y);
        if (q.x > Camera.W || q.y > Camera.H || q.x + T < 0 || q.y + T < 0) continue;
        ctx.fillStyle = 'rgba(225,240,255,' + (0.7 * (1 - d / 1.2) * fade) + ')'; ctx.fillRect(q.x, q.y, T, T);
      }
    }
    // the fireball at the point, dimming
    const fb = clamp(1 - (k - IMPACT_HIT) / 0.5, 0, 1) * fade, r = T * (1.6 + 2.4 * clamp((k - IMPACT_HIT) / 0.3, 0, 1));
    if (fb > 0) {
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, 'rgba(255,250,220,' + fb + ')'); g.addColorStop(0.4, 'rgba(255,150,60,' + (0.8 * fb) + ')'); g.addColorStop(1, 'rgba(120,60,40,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    }
    // the white flash over the whole screen right after the hit
    const fl = clamp(1 - (k - IMPACT_HIT) / 0.14, 0, 1);
    if (fl > 0) { ctx.fillStyle = 'rgba(255,255,250,' + (0.85 * fl) + ')'; ctx.fillRect(0, 0, Camera.W, Camera.H); }
  }
  // session 14e (chapter 5): the dark winter — the dusk deepens almost to black in the first half of the show, then eases
  // back to its strength; frost glitters on the tiles that turned (land) as they turn
  function showDark(now, T, k, fade) {
    const deep = Math.sin(clamp(k / 0.9, 0, 1) * Math.PI) * 0.5 * fade;
    if (deep > 0) drawDusk(deep);
    const W = G.map.w, tw = (now - show.t0) / 180;
    ctx.fillStyle = 'rgba(240,248,255,0.9)';
    for (let i = 0; i < show.thr.length; i++) {
      if (!show.turned[i] || show.thr[i] < 0) continue;
      const x = i % W, y = (i - x) / W;
      const cond = condAt(x, y);
      if (!cond || cond.includes('water')) continue;
      const tw1 = Math.sin(tw + hash2(x, y, 31) * 6.3);
      if (tw1 < 0.6) continue;
      const q = Camera.toScreen(x + 0.2 + 0.6 * hash2(x, y, 32), y + 0.2 + 0.6 * hash2(x, y, 33));
      if (q.x < 0 || q.y < 0 || q.x > Camera.W || q.y > Camera.H) continue;
      const rs = Math.max(1.5, T * 0.05) * (tw1 - 0.4) * fade;
      ctx.fillRect(q.x - rs, q.y - 0.5, rs * 2, 1); ctx.fillRect(q.x - 0.5, q.y - rs, 1, rs * 2);
    }
  }
  // session 16e (chapter 6, iceAgeShow): the overlays of the ice age's three shows
  function showIceAge(now, T, k, fade) {
    const W = G.map.w, H = G.map.h, left = Camera.toScreen(0, 0).x, right = Camera.toScreen(W, 0).x;
    if (show.kind === 'iceSouth' || show.kind === 'iceSheet') {
      // the ice sheet: a white sheet from the map's edge to its reach, its front glinting (in the first part of the show)
      const e = smoothstep(clamp(k / 0.4, 0, 1)), south = show.kind === 'iceSouth';
      const edge = south ? lerp(H, show.iceEdge, e) : lerp(0, show.iceEdge, e);
      const y0 = Camera.toScreen(0, south ? edge : 0).y, y1 = Camera.toScreen(0, south ? H : edge).y;
      if (y1 > y0) {
        ctx.fillStyle = 'rgba(240,248,255,' + (0.42 * fade) + ')'; ctx.fillRect(left, y0, right - left, y1 - y0);
        const fy = south ? y0 : y1, band = T * 1.2;
        const g = ctx.createLinearGradient(0, fy - band, 0, fy + band);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,' + (0.85 * fade) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(left, fy - band, right - left, band * 2);
      }
    }
    if (show.kind === 'iceSheet') {
      // snow falling over the whole map
      ctx.fillStyle = 'rgba(255,255,255,' + (0.85 * fade) + ')';
      const t = (now - show.t0) / 1000;
      for (let i = 0; i < 140; i++) {
        const sx = (hash2(i, 3, 41) * Camera.W + Math.sin(t * 1.3 + i) * T * 0.3), sy = ((hash2(i, 5, 43) + t * (0.12 + 0.1 * hash2(i, 7, 47))) % 1) * Camera.H;
        ctx.beginPath(); ctx.arc(sx, sy, Math.max(1.2, T * 0.05), 0, Math.PI * 2); ctx.fill();
      }
    }
    if (show.kind === 'seaFalls') {
      // the water going down: ripples run outwards over the shelf's tiles that have not dried yet, and every sea tile
      // grows a little paler for a moment (shallower)
      const ph = ((now - show.t0) / 600) % 1;
      ctx.strokeStyle = 'rgba(235,245,255,' + (0.7 * fade) + ')'; ctx.lineWidth = Math.max(1.5, T * 0.06);
      for (let i = 0; i < show.thr.length; i++) {
        if (show.thr[i] < 0 || show.turned[i] || show.lava[i] !== ICE_TINT.sand) continue;
        const x = i % W, y = (i - x) / W, q = Camera.toScreen(x + 0.5, y + 0.5);
        if (q.x < -T || q.y < -T || q.x > Camera.W + T || q.y > Camera.H + T) continue;
        ctx.beginPath(); ctx.arc(q.x, q.y, T * (0.15 + 0.4 * ((ph + hash2(x, y, 51)) % 1)), 0, Math.PI * 2); ctx.stroke();
      }
      const pale = Math.sin(clamp(k / 0.7, 0, 1) * Math.PI) * 0.16 * fade;
      if (pale > 0) {
        ctx.fillStyle = 'rgba(210,230,245,' + pale + ')';
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const b = biomeAt(x, y), c = condAt(x, y);
          if (BIOMES[b].impassable || !c || !c.includes('water')) continue;
          const q = Camera.toScreen(x, y);
          if (q.x > Camera.W || q.y > Camera.H || q.x + T < 0 || q.y + T < 0) continue;
          ctx.fillRect(q.x, q.y, T, T);
        }
      }
    }
  }
  // the settlements: a gold ring for those that live on, a fading dome and a dark mark for those that died
  function showFlags(now, T, vis, centre) {
    const fk = clamp((now - show.t0 - show.iceMs) / show.flagMs, 0, 1), color = KINGDOMS[G.kingdom].color;
    show.flags.forEach((f, i) => {
      const own = clamp(fk * 1.6 - i * 0.12, 0, 1);
      if (fk > 0 && own > 0 && !(show.sounded & (1 << i)) && i < 30) { show.sounded |= 1 << i; GameEvents.emit('catFlag', { survives: f.survives }); }
      const p = centre(f.x, f.y);   // drawn under the thin fog too: the show tells about every settlement
      if (p.x < -T || p.y < -T || p.x > Camera.W + T || p.y > Camera.H + T) return;
      if (f.survives) {
        if (own <= 0) return;
        const pulse = 0.5 + 0.5 * Math.sin((now - show.t0) / 160);
        const r = Math.max(18, T * (0.66 + 0.08 * pulse));
        ctx.strokeStyle = 'rgba(255,226,110,' + (0.35 * own) + ')'; ctx.lineWidth = Math.max(8, T * 0.22);
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,214,74,' + own + ')'; ctx.lineWidth = Math.max(3, T * 0.08);
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
        Art.colony({ capital: f.capital, garrison: [] }, ctx, p.x, p.y, T, color);
        return;
      }
      // died: a lost settlement is gone from G.colonies, so its dome is drawn here, fading; the dead capital is grey
      if (!f.capital) {
        ctx.globalAlpha = 1 - 0.7 * own;
        Art.colony({ capital: false, garrison: [] }, ctx, p.x, p.y, T, own > 0.5 ? '#8d8a84' : color);
        ctx.globalAlpha = 1;
      }
      if (own < 0.4) return;
      const a = clamp((own - 0.4) / 0.3, 0, 1), r = Math.max(8, T * 0.2), mx = p.x + T * 0.3, my = p.y - T * 0.28;
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(30,34,40,0.9)'; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(mx, my, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, r * 0.25); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(mx - r * 0.4, my - r * 0.4); ctx.lineTo(mx + r * 0.4, my + r * 0.4);
      ctx.moveTo(mx + r * 0.4, my - r * 0.4); ctx.lineTo(mx - r * 0.4, my + r * 0.4); ctx.stroke();
      ctx.globalAlpha = 1;
    });
  }

  // a step of a Leader starts: it is drawn gliding from (fx, fy) to its tile
  // (session 15d: it turns to the way it steps — a step straight up or down keeps the way it faced)
  function step(leader, fx, fy) { anim[leader.id] = { fx, fy, t0: performance.now() }; if (leader.x !== fx) face[leader.id] = leader.x > fx ? 1 : -1; dirty(); }
  function stepping() { return Object.keys(anim).length > 0; }
  function tapRing(x, y) { flash = { x, y, t0: performance.now() }; dirty(); }

  // the map changed (a new game, a load): the caches are rebuilt at the next frame
  function reset() { ground = null; fog = null; fogKey = ''; pathKey = null; block = null; Layers.reset(); dirty(); }
  function invalidatePath() { pathKey = null; dirty(); }

  // the page is hidden: on a phone give the cache memory back
  function release() {
    if (pending) { cancelAnimationFrame(pending); pending = 0; }
    if (isCoarsePointer) { if (ground) { ground.width = ground.height = 0; ground = null; } if (fog) { fog.width = fog.height = 0; fog = null; } Layers.release(); }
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
    init, resize, dirty, reset, release, restore, step, stepping, tapRing, invalidatePath, catShow, catShowEnd,
    get showing() { return !!show; },
    // session 16i: the tile drawings of the map, each (g, x, y, P …) at x * P, y * P, for the finale's thaw (ui/finale.js):
    // a biome's living look, 16e's ice sheet and hard frost, the bare sea floor, the frost of a colder biome
    tileArt: { paint: paintTile, iceSheet: drawIceSheet, hardFrost, dry: drawDry, frost },
    faceOf: (id) => face[id] || 1,   // session 15d: the way a Leader faces (the tools check it)
    set onFrame(f) { onFrame = f; }, get canvas() { return cv; },
    set scene(s) { scene = s; dirty(); }, get scene() { return scene; },
    set mark(m) { if (JSON.stringify(m) !== JSON.stringify(mark)) { mark = m; dirty(); } }, get mark() { return mark; },
    set block(b) { block = b; dirty(); }, get block() { return block; }
  };
})();
