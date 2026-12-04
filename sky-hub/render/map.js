'use strict';

// Sky Hub — one frame of the map: the board under the map, the ground (render/ground.js), the runways and the painted
// stands (render/airport.js), the dark of the night by the clock (dusk round the country's sunset and sunrise of the
// month; the night between two months is dark), the overlays that stay bright (the airport's land outlined, the land
// for sale while buying, the Noise map, the runways' safety strips and approach zones while placing something that
// cares, the ghost's tiles, a line's or a rectangle's tiles, the card's building and its zone), then every building,
// terminal, jet bridge and the scenery near the airport sorted back to front, the runway lights, and the ghost's
// drawing on top. `view` comes from ui/placing.js and game.js:
//   { tool, ghost: { tool, o, fp, check }, line: { tool, check }, selected: b, noise, hover: { x, y }, day (the menus: no night) }
// Used by game.js every frame.

const MapView = (() => {
  const c = Iso.c;
  let version = 0;                // bumped by every change of the map or the buildings: the cached overlays follow
  const cache = {};               // name → { v, data }
  let shownDark = 0;

  for (const ev of ['mapChanged', 'placed', 'completed', 'demolished', 'expandStarted', 'runwayExtendStarted', 'upgraded', 'newGame', 'loaded', 'housesBought', 'landBought']) {
    GameEvents.on(ev, () => { version++; });
  }
  function cached(name, make) {
    const e = cache[name];
    if (e && e.v === version) return e.data;
    const data = make();
    cache[name] = { v: version, data };
    return data;
  }

  // ---------- the light ----------
  // how dark it is by the clock: 0 day … 1 night
  function darkness() {
    if (!game) return 0;
    if (game.phase === 'night') return 1;
    const light = Calendar.climate().light, noon = 12.5 * 60, D = DUSK_MINUTES;
    const rise = noon - light * 30, set = noon + light * 30, t = game.clock;
    const day = smoothstep((t - rise + D) / (2 * D)) * smoothstep((set + D - t) / (2 * D));
    return 1 - day;
  }

  // ---------- cached overlays ----------
  // the edges of the airport's land
  function ownedOutline() {
    return cached('owned', () => {
      const p = new Path2D(), P = Iso.P, o = (x, y) => inMap(x, y) && game.owned[idx(x, y)];
      for (let y = 0; y < game.H; y++) for (let x = 0; x < game.W; x++) {
        if (!o(x, y)) continue;
        const seg = (a, b) => { const A = P(a[0], a[1]), B = P(b[0], b[1]); p.moveTo(A[0], A[1]); p.lineTo(B[0], B[1]); };
        if (!o(x, y - 1)) seg([x, y], [x + 1, y]);
        if (!o(x + 1, y)) seg([x + 1, y], [x + 1, y + 1]);
        if (!o(x, y + 1)) seg([x, y + 1], [x + 1, y + 1]);
        if (!o(x - 1, y)) seg([x, y], [x, y + 1]);
      }
      return p;
    });
  }
  // the land that can be bought, within 16 tiles of the airport's, and the land that never can (town, mountains)
  function landForSale() {
    return cached('sale', () => {
      const sale = new Path2D(), never = new Path2D(), R = 16, W = game.W, H = game.H;
      const dist = new Uint8Array(W * H).fill(255);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (game.owned[idx(x, y)]) dist[idx(x, y)] = 0;
      // a two-pass chamfer: the Chebyshev distance to the airport's land
      const relax = (x, y, steps) => {
        const i = idx(x, y);
        for (const [dx, dy] of steps) { const nx = x + dx, ny = y + dy; if (inMap(nx, ny)) dist[i] = Math.min(dist[i], dist[idx(nx, ny)] + 1); }
      };
      const fwd = [[-1, 0], [0, -1], [-1, -1], [1, -1]], back = [[1, 0], [0, 1], [1, 1], [-1, 1]];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) relax(x, y, fwd);
      for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) relax(x, y, back);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = idx(x, y);
        if (game.owned[i] || dist[i] > R) continue;
        const t = game.terrain[i];
        if (t === T_TOWN || t === T_MOUNTAIN || game.layer[i] === L_HIGHWAY) Iso.diamond(never, x, y);
        else Iso.diamond(sale, x, y);
      }
      return { sale, never };
    });
  }
  // the noise footprints by level, and the houses in them
  function noiseLayers() {
    return cached('noise', () => {
      updateLinks();
      const levels = [new Path2D(), new Path2D(), new Path2D(), new Path2D()], houses = new Path2D();
      for (let y = 0; y < game.H; y++) for (let x = 0; x < game.W; x++) {
        const i = idx(x, y), n = run.noise[i];
        if (!(n > 0)) continue;
        if (game.terrain[i] === T_TOWN) Iso.diamond(houses, x, y);
        else Iso.diamond(levels[Math.min(3, Math.floor(n * 4))], x, y);
      }
      return { levels, houses, count: noiseHouses() };
    });
  }
  // every runway's safety strip and approach zones
  function zoneLayers() {
    return cached('zones', () => {
      updateLinks();
      const strip = new Path2D(), approach = new Path2D();
      for (let y = 0; y < game.H; y++) for (let x = 0; x < game.W; x++) {
        const i = idx(x, y);
        if (run.strip[i]) Iso.diamond(strip, x, y);
        else if (run.approach[i]) Iso.diamond(approach, x, y);
      }
      return { strip, approach };
    });
  }

  function fillTiles(tiles, fill) {
    if (!tiles || !tiles.length) return;
    const p = new Path2D();
    for (const t of tiles) if (inMap(t[0], t[1])) Iso.diamond(p, t[0], t[1]);
    c.fillStyle = fill; c.fill(p);
  }
  function outline(x, y, w, h, colour, width) {
    const P = Iso.P;
    c.beginPath();
    c.moveTo(...P(x, y)); c.lineTo(...P(x + w, y)); c.lineTo(...P(x + w, y + h)); c.lineTo(...P(x, y + h)); c.closePath();
    c.strokeStyle = colour; c.lineWidth = width / Iso.cam.zoom; c.stroke();
  }
  // the runway's zones (strip, approach) from its tiles' lists
  function runwayZonesOverlay(z, ok) {
    fillTiles(z.approach, 'rgba(255,170,60,0.22)');
    fillTiles(z.strip, 'rgba(255,255,255,0.22)');
    fillTiles(z.tiles, ok ? 'rgba(80,220,100,0.5)' : 'rgba(240,70,60,0.5)');
  }

  // ---------- the board under the map ----------
  function drawBoard() {
    const P = Iso.P, W = game.W, H = game.H, d = 26;
    const pal = Ground.palette();
    c.fillStyle = '#5e4a36';
    c.beginPath(); c.moveTo(...P(0, H)); c.lineTo(...P(W, H)); c.lineTo(...P(W, H, -d)); c.lineTo(...P(0, H, -d)); c.closePath(); c.fill();
    c.fillStyle = '#4a3a2b';
    c.beginPath(); c.moveTo(...P(W, 0)); c.lineTo(...P(W, H)); c.lineTo(...P(W, H, -d)); c.lineTo(...P(W, 0, -d)); c.closePath(); c.fill();
    // the base under every tile, so no seam shows the background
    c.fillStyle = pal.grass;
    c.beginPath(); c.moveTo(...P(0, 0)); c.lineTo(...P(W, 0)); c.lineTo(...P(W, H)); c.lineTo(...P(0, H)); c.closePath(); c.fill();
  }

  // ---------- the objects, back to front ----------
  function behind(a, b) { return a.u1 <= b.u0 + 1e-6 || a.v1 <= b.v0 + 1e-6; }
  function order(a, b) {
    const ab = behind(a, b), ba = behind(b, a);
    if (ab && !ba) return -1;
    if (ba && !ab) return 1;
    return a.s - b.s;
  }
  function obj(list, u0, v0, u1, v1, draw) { list.push({ u0, v0, u1, v1, s: u0 + u1 + v0 + v1, draw }); }

  // ---------- a frame ----------
  function draw(view) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#1b2d3c';
    c.fillRect(0, 0, Iso.cv.width, Iso.cv.height);
    if (!game) return;
    Iso.frameStart();
    Iso.worldTransform(c);
    const R = Iso.visibleRange(3);
    drawBoard();
    Ground.draw(c);
    Iso.worldTransform(c);

    // the flat airport: runways and stands
    const dayFrac = Month.dayFraction();
    const inView = (b) => !(b.x + b.w < R.x0 - 2 || b.x > R.x1 + 2 || b.y + b.h < R.y0 - 2 || b.y > R.y1 + 2);
    for (const b of game.buildings) {
      if (!inView(b)) continue;
      if (b.type === 'runway') Airport.drawRunway(c, b, Construction.stage(b, dayFrac));
      else if (/^stand/.test(b.type)) Airport.drawStand(c, b);
    }

    // the night
    const target = view.day ? 0 : darkness();
    shownDark += (target - shownDark) * Math.min(1, 0.15);
    if (Math.abs(target - shownDark) < 0.01) shownDark = target;
    const dark = shownDark;
    if (dark > 0.01) {
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = 'rgba(18,26,44,' + (dark * NIGHT_DARK).toFixed(3) + ')';
      c.fillRect(0, 0, Iso.cv.width, Iso.cv.height);
      c.restore();
    }
    const lit = dark >= NIGHT_LIT_AT;

    // the overlays
    c.lineCap = 'round'; c.lineJoin = 'round';
    if (view.tool === 'buyLand' || view.tool === 'buyHouses') {
      const L = landForSale();
      c.fillStyle = 'rgba(255,230,120,0.16)'; c.fill(L.sale);
      c.fillStyle = 'rgba(200,40,40,0.16)'; c.fill(L.never);
    }
    if (view.noise || view.tool === 'buyHouses') {
      const N = noiseLayers(), cols = ['rgba(255,200,60,0.22)', 'rgba(255,150,40,0.3)', 'rgba(255,100,30,0.38)', 'rgba(240,50,30,0.45)'];
      N.levels.forEach((p, k) => { c.fillStyle = cols[k]; c.fill(p); });
      c.fillStyle = 'rgba(220,20,60,0.62)'; c.fill(N.houses);
    }
    const tool = view.tool ? TOOL_BY_ID[view.tool] : null;
    const caresZones = tool && (tool.type === 'runway' || tool.type === 'terminal' || (BUILDINGS[tool.type] && (BUILDINGS[tool.type].tall || BUILDINGS[tool.type].w)));
    if (caresZones) {
      const Z = zoneLayers();
      c.fillStyle = 'rgba(255,255,255,0.13)'; c.fill(Z.strip);
      if (tool.type === 'runway' || tool.type === 'terminal' || BUILDINGS[tool.type].tall) { c.fillStyle = 'rgba(255,170,60,0.16)'; c.fill(Z.approach); }
    }
    // the airport's land
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = Math.max(1.2, 2 / Iso.cam.zoom);
    c.setLineDash([6 / Math.max(0.4, Iso.cam.zoom), 4 / Math.max(0.4, Iso.cam.zoom)]);
    c.stroke(ownedOutline());
    c.setLineDash([]);

    // the card's building and its zone
    const sel = view.selected;
    if (sel && run.byId.has(sel.id)) {
      if (sel.type === 'runway') {
        const zn = cached('selNoise:' + sel.id, () => {
          const p = new Path2D();
          runwayNoise(sel.axis, sel.x, sel.y, RUNWAY_TILES[sel.len], sel.len, (x, y) => Iso.diamond(p, x, y));
          const z = runwayZones(sel.axis, sel.x, sel.y, RUNWAY_TILES[sel.len]);
          return { p, z };
        });
        c.fillStyle = 'rgba(255,130,40,0.18)'; c.fill(zn.p);
        fillTiles(zn.z.strip, 'rgba(255,255,255,0.16)');
      } else if (sel.type === 'terminal') {
        fillTiles(sideTiles(sel, sel.dir).filter(([x, y]) => game.layer[idx(x, y)] !== L_APRON), 'rgba(90,200,255,0.4)');
        fillTiles(sideTiles(sel, (sel.dir + 2) % 4).filter(([x, y]) => game.layer[idx(x, y)] !== L_ROAD), 'rgba(200,200,200,0.35)');
      }
      outline(sel.x, sel.y, sel.w, sel.h, '#ffeb3b', 2.5);
    }

    // the ghost's tiles, a line's tiles
    const g = view.ghost;
    if (g && g.check) {
      const ch = g.check;
      if (ch.zones) runwayZonesOverlay(ch.zones, ch.ok);
      else {
        fillTiles(ch.tiles, ch.ok ? 'rgba(80,220,100,0.42)' : 'rgba(240,70,60,0.48)');
        if (tool && tool.type === 'terminal' && ch.fp) {
          fillTiles(sideTiles(ch.fp, ch.fp.dir), 'rgba(90,200,255,0.45)');
          fillTiles(sideTiles(ch.fp, (ch.fp.dir + 2) % 4), 'rgba(210,210,210,0.4)');
        }
      }
    }
    if (view.line && view.line.check) {
      const ch = view.line.check, bull = view.line.tool === 'bulldoze';
      // as far as the money goes: the tiles past it shown paler
      let m = game.money, k = 0;
      for (const s of ch.steps || []) { if (m < s.cost) break; m -= s.cost; k++; }
      const steps = (ch.steps || []).map((s) => [s.x, s.y]);
      fillTiles(steps.slice(0, k), bull ? 'rgba(255,120,60,0.55)' : 'rgba(80,220,100,0.5)');
      fillTiles(steps.slice(k), 'rgba(255,220,80,0.35)');
      fillTiles(ch.skipped, 'rgba(240,70,60,0.42)');
    }
    if (view.hover && !g && !view.line) {
      const hb = !view.tool && buildingAt(view.hover.x, view.hover.y);
      if (hb && hb.type !== 'runway') outline(hb.x, hb.y, hb.w, hb.h, 'rgba(255,255,255,0.75)', 1.5);
      else outline(view.hover.x, view.hover.y, 1, 1, view.tool === 'bulldoze' ? '#ff7043' : 'rgba(255,255,255,0.7)', 1.3);
    }

    // the objects
    const list = [];
    for (const b of game.buildings) {
      if (!inView(b) || b.type === 'runway') continue;
      if (/^stand/.test(b.type)) {
        if (b.up && b.up.bridge) obj(list, b.x, b.y, b.x + b.w, b.y + b.h, () => Airport.drawBridge(c, b));
        continue;
      }
      obj(list, b.x, b.y, b.x + b.w, b.y + b.h, () => Iso.drawSprite(c, Airport.sprite(b, Construction.stage(b, dayFrac), lit), b.x, b.y));
    }
    for (const o of Ground.nearScenery(R, [])) obj(list, o.x, o.y, o.x + 1, o.y + 1, () => Ground.drawNearTile(c, o, lit));
    list.sort(order);
    for (const o of list) o.draw();

    for (const b of game.buildings) if (b.type === 'runway' && inView(b)) Airport.runwayLights(c, b, dark);

    // the ghost's drawing
    if (g && g.check && g.fp && tool && tool.type !== 'runway' && !/^stand/.test(tool.type)) {
      const fp = g.check.fp;
      const fake = { type: tool.type, kind: tool.kind, size: 0, x: fp.x, y: fp.y, w: fp.w, h: fp.h, dir: fp.dir || 0, variant: 0 };
      Iso.drawSprite(c, Airport.sprite(fake, null, lit), fp.x, fp.y, g.check.ok ? 0.78 : 0.45);
    }
  }

  return { draw, darkness, get version() { return version; }, noiseCount: () => (game ? noiseLayers().count : { tiles: 0, houses: 0 }) };
})();
