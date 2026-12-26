'use strict';

// Sky Hub — one frame of the map: the board under the map, the ground (render/ground.js), the runways, the painted
// stands and the road tunnels' ends (render/airport.js: flat, under everything that stands over a tunnel), the dark of the night by the clock (dusk round the country's sunset and sunrise of the
// month; the night between two months is dark), the overlays that stay bright (the airport's land outlined, the land
// for sale while buying, the Noise map, the runways' safety strips and approach zones while placing something that
// cares, the ghost's tiles, a line's or a rectangle's tiles, the card's building and its zone), then every building,
// terminal, jet bridge and the scenery near the airport sorted back to front — with session 2's living airport from
// render/traffic.js among them (the aircraft on the ground, the vehicles, the people, the cars; a terminal in the
// roofless mode drawn from inside with its people) —, the runway lights, the aircraft in the air above everything, and
// the ghost's drawing on top. Session 2's overlays: the stands to choose for a flight (free and fitting green, the best
// brighter, the one under the finger or the dragged plane bright, taken red) and the Bottlenecks mode's red outlines.
// `view` comes from ui/placing.js, ui/mapmodes.js, ui/tray.js and game.js:
//   { tool, ghost: { tool, o, fp, check }, line: { tool, check }, selected: b, noise, hover: { x, y }, day (the menus: no night),
//     roofless, bottlenecks: Market.summary() items, choose: { f, hover }, drag: { f, at, stand, ok } }
// Session 4: the light of the hour is the real sun's (render/sky.js Sky.light by the hour, the month and the site's
// latitude: dawn and dusk, the light summer nights of the north), eased so dawn does not jump; the snow on the ground
// (Weather.cover() → render/ground.js setSnow) whitens the land and the roofs; a runway shows its snow and white crosses
// while closed; the weather of the hour (Weather.now → Sky.draw: snow, rain, fog, wind, storms with lightning, heat haze,
// ash, the aurora) falls over the map, softer while a building tool is in hand so the ghost stays clear.
// Used by game.js every frame.

const MapView = (() => {
  let c = Iso.c;                  // the map canvas's context: a new one when render/iso.js replaces a dead canvas
  Iso.onCanvas(() => { c = Iso.c; });
  let version = 0;                // bumped by every change of the map or the buildings: the cached overlays follow
  const cache = {};               // name → { v, data }
  const shown = { alpha: 0, night: 0, tint: '#0a1230' };   // the light as drawn (eased towards Sky.light)

  for (const ev of ['mapChanged', 'placed', 'completed', 'demolished', 'moved', 'expandStarted', 'runwayExtendStarted', 'upgraded', 'newGame', 'loaded', 'housesBought', 'landBought']) {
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
  // the light of the hour by the real sun (the night between two months is its midnight): { tint, alpha, night }
  function skyLight() {
    if (!game) return null;
    const hour = game.phase === 'night' ? 0.5 : Month.now() / 60;
    return Sky.light(hour, Calendar.of().m + 0.5, Weather.lat());
  }
  // how dark it is now as drawn: 0 day … 1 night (the buildings' night drawings and lamps from NIGHT_LIT_AT)
  function darkness() { return shown.night; }
  function easeLight(L) {
    const ease = (k, to) => { shown[k] += (to - shown[k]) * LIGHT_EASE; if (Math.abs(to - shown[k]) < 0.005) shown[k] = to; };
    ease('alpha', L ? L.alpha : 0);
    ease('night', L ? L.night : 0);
    if (L) shown.tint = L.tint;
  }
  // the weather of the hour over the map, in CSS px (render/sky.js); soft = a tool in hand
  function weather(soft) {
    const w = Weather.now(Month.now());
    const k = soft ? 0.45 : 1;
    if (!(w.snow + w.rain + w.fog + w.storm + w.heat + w.ash + w.aurora > 0.01) && w.wind < 0.5) return;
    const dpr = Iso.cv.width / Math.max(1, Iso.W), z = Iso.cam.zoom;
    c.save();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    Sky.draw(c, Iso.W, Iso.H, {
      t: performance.now() / 1000, hour: Month.now() / 60, night: shown.night,
      snow: w.snow * k, rain: w.rain * k, fog: w.fog * k, wind: w.wind, windDir: w.windDir, storm: w.storm * k,
      heat: Iso.low ? 0 : w.heat * k, ash: w.ash * k, aurora: w.aurora, zoom: z, camX: Iso.cam.x * z, camY: Iso.cam.y * z
    });
    c.restore();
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
  // the airport's land as filled tiles: drawn a little lighter than the rest (as in the New game's map preview)
  function ownedFill() {
    return cached('ownedFill', () => {
      const p = new Path2D();
      for (let y = 0; y < game.H; y++) for (let x = 0; x < game.W; x++) if (game.owned[idx(x, y)]) Iso.diamond(p, x, y);
      return p;
    });
  }
  // the stands' markings (Airport.standMarks): made again after a change of the map and when a terminal opens another size of its edge
  function standMarks() {
    const edges = Stands.edgeKey(), e = cache.stands;
    if (e && e.data.edges !== edges) delete cache.stands;
    return cached('stands', () => Object.assign(Airport.standMarks(game.buildings.filter((b) => /^stand/.test(b.type))), { edges }));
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
  // (round 6 · group 7) the hills the Level hills tool can take (lit green) and the mountains it never can (red)
  function hillLayers() {
    return cached('hills', () => {
      const hill = new Path2D(), mount = new Path2D();
      for (let y = 0; y < game.H; y++) for (let x = 0; x < game.W; x++) {
        const t = game.terrain[idx(x, y)];
        if (t === T_HILL) Iso.diamond(hill, x, y); else if (t === T_MOUNTAIN) Iso.diamond(mount, x, y);
      }
      return { hill, mount };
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

  // a terminal's apron reserve by what a stand may do there (sim/terminal.js standFits): open, later (crossed), a lane (grey)
  function reserveOverlay(t, alpha) {
    const open = [], later = [], lanes = [];
    for (const [x, y, pos, d] of Terminal.resTiles(t)) {
      if (!inMap(x, y)) continue;
      const cell = [{ pos, d }];
      if (Terminal.standFits(t, cell, t.size, 'C')) open.push([x, y]);
      else if (t.size === 2 && Terminal.lane(t, pos)) lanes.push([x, y]);
      else later.push([x, y]);
    }
    fillTiles(open, 'rgba(90,200,255,' + alpha + ')');
    fillTiles(lanes, 'rgba(225,225,225,' + (alpha + 0.05) + ')');
    fillTiles(later, 'rgba(255,120,20,' + (alpha + 0.1) + ')');
    // … crossed out, so it never reads as sand
    c.strokeStyle = 'rgba(255,200,120,0.9)'; c.lineWidth = 1.6 / Iso.cam.zoom; c.beginPath();
    for (const [x, y] of later) { const a1 = Iso.P(x + 0.25, y + 0.25), a2 = Iso.P(x + 0.75, y + 0.75), b1 = Iso.P(x + 0.75, y + 0.25), b2 = Iso.P(x + 0.25, y + 0.75); c.moveTo(a1[0], a1[1]); c.lineTo(a2[0], a2[1]); c.moveTo(b1[0], b1[1]); c.lineTo(b2[0], b2[1]); }
    c.stroke();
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
  // the noise a runway ghost would make (track C): its footprint by level under the ghost, the houses in it red
  function ghostNoiseOverlay(fp) {
    const key = fp.axis + fp.x + ':' + fp.y + ':' + fp.len;
    if (!ghostNoiseCache || ghostNoiseCache.key !== key || ghostNoiseCache.v !== version) {
      const levels = [new Path2D(), new Path2D(), new Path2D(), new Path2D()], houses = new Path2D();
      runwayNoise(fp.axis, fp.x, fp.y, RUNWAY_TILES[fp.len], fp.len, (x, y, n) => {
        if (game.terrain[idx(x, y)] === T_TOWN) Iso.diamond(houses, x, y);
        else Iso.diamond(levels[Math.min(3, Math.floor(n * 4))], x, y);
      });
      ghostNoiseCache = { key, v: version, levels, houses };
    }
    const cols = ['rgba(255,200,60,0.2)', 'rgba(255,150,40,0.28)', 'rgba(255,100,30,0.36)', 'rgba(240,50,30,0.44)'];
    ghostNoiseCache.levels.forEach((p, k) => { c.fillStyle = cols[k]; c.fill(p); });
    c.fillStyle = 'rgba(220,20,60,0.62)'; c.fill(ghostNoiseCache.houses);
  }
  let ghostNoiseCache = null;
  // the runway's zones (strip, approach) from its tiles' lists
  function runwayZonesOverlay(z, ok) {
    fillTiles(z.approach, 'rgba(255,170,60,0.22)');
    fillTiles(z.strip, 'rgba(255,255,255,0.22)');
    fillTiles(z.tiles, ok ? 'rgba(80,220,100,0.5)' : 'rgba(240,70,60,0.5)');
  }
  // (round 6 · group 7) what a runway plan takes with it: the land to buy in amber (outlined, so it shows without the colour) and the water beside it, blue when the plan
  // fills it (the Reclaim price is in the total) and red when it blocks the runway (a refusal: fill it first)
  function runwayPlanMarks(ch) {
    const mark = (tiles, fill, line) => {
      if (!tiles || !tiles.length) return;
      const p = new Path2D();
      for (const t of tiles) if (inMap(t[0], t[1])) Iso.diamond(p, t[0], t[1]);
      c.fillStyle = fill; c.fill(p);
      c.strokeStyle = line; c.lineWidth = 1.6 / Iso.cam.zoom; c.stroke(p);
    };
    mark(ch.buy, 'rgba(255,190,40,0.5)', 'rgba(255,214,90,0.95)');
    mark(ch.water, ch.reclaim > 0 ? 'rgba(60,150,255,0.62)' : 'rgba(240,70,60,0.62)', ch.reclaim > 0 ? 'rgba(150,200,255,0.95)' : 'rgba(255,150,140,0.95)');
  }
  // (round 6 · group 7) the card's planned lengthening: the new runway's tiles (the old ones stay as they are), its strip, and the land to buy and the water to fill
  function lengthenOverlay(ch, sel) {
    const z = ch.zones, old = new Set();
    eachTile(sel, (x, y, i) => old.add(i));
    fillTiles(z.strip, 'rgba(255,255,255,0.18)');
    fillTiles(z.tiles.filter(([x, y]) => inMap(x, y) && !old.has(idx(x, y))), ch.ok ? 'rgba(80,220,100,0.55)' : 'rgba(240,70,60,0.5)');
    runwayPlanMarks(ch);
  }


  // the stands a flight may take: free ones that fit green (the best one brighter), taken ones that fit red, the one
  // under the dragged plane bright. choose = { f, hover: stand id }
  function chooseOverlay(ch) {
    if (!ch.f || !game.day) return;
    const best = Stands.best(ch.f), pulse = 0.5 + 0.5 * Math.sin(performance.now() / 180);
    for (const st of Stands.ranked(ch.f)) {
      const b = st.b, free = Stands.free(st, ch.f);
      const fill = st.id === ch.hover ? (free ? 'rgba(120,255,140,0.75)' : 'rgba(255,90,70,0.6)')
        : free ? (best && best.id === st.id ? 'rgba(90,240,120,' + (0.45 + 0.3 * pulse).toFixed(2) + ')' : 'rgba(90,220,120,' + (0.25 + 0.2 * pulse).toFixed(2) + ')')
          : 'rgba(240,80,60,0.22)';
      const p = new Path2D();
      Iso.quad(p, [[b.x + 0.04, b.y + 0.04], [b.x + b.w - 0.04, b.y + 0.04], [b.x + b.w - 0.04, b.y + b.h - 0.04], [b.x + 0.04, b.y + b.h - 0.04]]);
      c.fillStyle = fill; c.fill(p);
      if (free) { c.strokeStyle = best && best.id === st.id ? '#b9ffc8' : 'rgba(185,255,200,0.7)'; c.lineWidth = 2 / Iso.cam.zoom; c.stroke(p); }
    }
  }
  // the places of the bottleneck line (Market.bottlenecks): the runways, the stands of a code, a terminal, the bags
  function bottleneckOverlay(list) {
    const pulse = 0.55 + 0.45 * Math.sin(performance.now() / 260);
    const mark = (b) => outline(b.x, b.y, b.w, b.h, 'rgba(255,82,82,' + pulse.toFixed(2) + ')', 3.2);
    for (const s of list) {
      if (s.res === 'runway' || s.res === 'lights') game.buildings.filter((b) => b.type === 'runway').forEach(mark);
      else if (/^stand/.test(s.res)) {
        const code = s.res.slice(-1);
        game.buildings.filter((b) => STAND_TYPES[b.type] && STAND_CODES.indexOf(STAND_TYPES[b.type]) >= STAND_CODES.indexOf(code)).forEach(mark);
      } else if (s.res === 'bags') {
        const halls = game.buildings.filter((b) => b.type === 'bagHall' || b.type === 'bagSystem');
        (halls.length ? halls : game.buildings.filter((b) => b.id === s.term)).forEach(mark);
      } else if (s.term) { const b = run.byId.get(s.term); if (b) mark(b); }
    }
  }

  // ---------- the board under the map ----------
  // (round 5 · group 4: the surroundings, render/surround.js, go on past the map's edge, so the slab's brown sides are gone)
  function drawBoard() { Surround.draw(c); }       // (it also lays the flat base under every tile, so no seam shows the background)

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
    if (game) Ground.setSnow(Weather.cover());
    c.fillStyle = game ? Surround.haze() : '#1b2d3c';
    c.fillRect(0, 0, Iso.cv.width, Iso.cv.height);
    if (!game) return;
    Iso.frameStart();
    Iso.worldTransform(c);
    const R = Iso.visibleRange(3);
    drawBoard();
    Ground.draw(c);
    Iso.worldTransform(c);
    c.fillStyle = 'rgba(255,255,255,' + OWNED_LIGHTEN + ')'; c.fill(ownedFill());

    // the flat airport: runways and stands
    const dayFrac = Month.dayFraction();
    const inView = (b) => !(b.x + b.w < R.x0 - 2 || b.x > R.x1 + 2 || b.y + b.h < R.y0 - 2 || b.y > R.y1 + 2);
    for (const b of game.buildings) {
      if (!inView(b)) continue;
      if (b.type === 'runway') { Airport.drawRunway(c, b, Construction.stage(b, dayFrac)); Airport.runwayMarks(c, b); }
      else if (b.type === 'tunnel') Airport.drawTunnel(c, b);
    }
    Airport.drawStandMarks(c, standMarks(), inView);

    // the light of the hour: the tint over the ground (the buildings have their own night drawings)
    easeLight(view.day ? null : skyLight());
    const dark = shown.night;
    if (shown.alpha > 0.005) {
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = shown.alpha; c.fillStyle = shown.tint;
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
    if (view.tool === 'levelHills') {
      const H = hillLayers();
      c.fillStyle = 'rgba(190,225,90,0.34)'; c.fill(H.hill);
      c.fillStyle = 'rgba(200,40,40,0.16)'; c.fill(H.mount);
    }
    if (view.noise || view.tool === 'buyHouses') {
      const N = noiseLayers(), cols = ['rgba(255,200,60,0.22)', 'rgba(255,150,40,0.3)', 'rgba(255,100,30,0.38)', 'rgba(240,50,30,0.45)'];
      N.levels.forEach((p, k) => { c.fillStyle = cols[k]; c.fill(p); });
      c.fillStyle = 'rgba(220,20,60,0.62)'; c.fill(N.houses);
    }
    const tool = view.tool ? TOOL_BY_ID[view.tool] : null;
    const caresZones = tool && (tool.type === 'runway' || tool.type === 'terminal' || tool.type === 'tunnel' || (BUILDINGS[tool.type] && (BUILDINGS[tool.type].tall || BUILDINGS[tool.type].w)));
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
        reserveOverlay(sel, 0.4);
        fillTiles(sideTiles(sel, (sel.dir + 2) % 4).filter(([x, y]) => game.layer[idx(x, y)] !== L_ROAD), 'rgba(200,200,200,0.35)');
      }
      if (sel.type === 'tunnel') fillTiles(tunnelUnder(sel), 'rgba(90,200,255,0.3)');      // (the road under the ground)
      outline(sel.x, sel.y, sel.w, sel.h, '#ffeb3b', 2.5);
      if (sel.type === 'runway' && view.lengthen && view.lengthen.zones) lengthenOverlay(view.lengthen, sel);
    }

    // (round 5 · group 3; 2026-12-20 the apron reserve) with the apron or a stand in hand, every terminal's reserve is lit: blue where its size lets a stand
    // stand now, amber and crossed where a stand opens only with a bigger size, grey on a large terminal's lanes (the aircraft taxi there, no stand)
    if (tool && (tool.type === 'apron' || /^stand/.test(tool.type))) for (const t of game.buildings) if (t.type === 'terminal') reserveOverlay(t, 0.3);
    // (round 6 · group 1) with a stand in hand (a new one or one being moved), the free apron it can go on is lit, not the terminals' sides
    if (tool && /^stand/.test(tool.type)) {
      updateLinks();
      const moving = view.moving && view.moving.type === tool.type ? view.moving : null;
      fillTiles(cached('standCells:' + tool.type + ':' + (moving ? moving.id : ''), () => Facing.standCells(tool.type, moving)), 'rgba(90,200,255,0.3)');
    }
    // the ghost's tiles, a line's tiles
    const g = view.ghost;
    if (g && g.check) {
      const ch = g.check;
      if (ch.zones) {
        if (ch.fp && ch.fp.len) ghostNoiseOverlay(ch.fp);
        runwayZonesOverlay(ch.zones, ch.ok);
        runwayPlanMarks(ch);
      } else {
        // a terminal that stands but will not work yet (no apron, no road) is yellow, not green
        const warn = ch.ok && ch.lacks && ch.lacks.length;
        fillTiles(ch.tiles, !ch.ok ? 'rgba(240,70,60,0.48)' : warn ? 'rgba(255,160,20,0.62)' : 'rgba(80,220,100,0.42)');
        // a stand's ghost shows its nose: the lead-in line and the stop bar towards the terminal it will face
        if (tool && /^stand/.test(tool.type) && ch.fp) Airport.drawStand(c, { type: tool.type, x: ch.fp.x, y: ch.fp.y, w: ch.fp.w, h: ch.fp.h });
        // a road tunnel's ghost: the road under the ground pale blue between its ends, and the ends themselves
        if (tool && tool.type === 'tunnel' && ch.fp && ch.fp.len >= 1) {
          if (ch.under) fillTiles(ch.under, 'rgba(90,200,255,0.3)');
          c.save(); c.globalAlpha = ch.ok ? 0.85 : 0.5; Airport.drawTunnel(c, ch.fp); c.restore();
        }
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

    // the stands to choose from (a stand task picked in the tray, or a plane being dragged), the bottlenecks
    if (view.choose) chooseOverlay(view.choose);
    if (view.bottlenecks) bottleneckOverlay(view.bottlenecks);

    // the shadows of the aircraft in the air
    Traffic.airShadows(c);

    // the objects
    const list = [];
    const inside = new Map();       // building id → its people (the roofless mode: terminals and the service buildings)
    for (const b of game.buildings) {
      if (!inView(b) || b.type === 'runway' || b.type === 'tunnel') continue;
      if (/^stand/.test(b.type)) {
        if (b.up && b.up.bridge && !Traffic.hasBridge(b.id)) obj(list, b.x, b.y, b.x + b.w, b.y + b.h, () => Airport.drawBridge(c, b));
        continue;
      }
      const stage = Construction.stage(b, dayFrac);
      if (view.roofless && Airport.hasInterior(b)) {
        obj(list, b.x, b.y, b.x + b.w, b.y + b.h, () => {
          Iso.drawSprite(c, Airport.interiorSprite(b, stage, lit), b.x, b.y);
          const people = inside.get(b.id);
          if (people) Traffic.drawInside(c, people);
        });
      } else obj(list, b.x, b.y, b.x + b.w, b.y + b.h, () => Iso.drawSprite(c, Airport.sprite(b, stage, lit), b.x, b.y));
    }
    for (const o of Ground.nearScenery(R, [])) obj(list, o.x, o.y, o.x + 1, o.y + 1, () => Ground.drawNearTile(c, o, lit));
    Traffic.objects((u0, v0, u1, v1, draw) => obj(list, u0, v0, u1, v1, draw),
      { c, roofless: !!view.roofless, inside, version, dragging: view.drag && view.drag.f ? view.drag.f.id : null });
    list.sort(order);
    for (const o of list) o.draw();

    for (const b of game.buildings) if (b.type === 'runway' && inView(b)) Airport.runwayLights(c, b, dark);

    // the aircraft in the air, on top, and the weather over everything
    Traffic.air(c);
    if (!view.day) weather(!!view.tool);
    Iso.worldTransform(c);
    // the plane being dragged to a stand
    if (view.drag && view.drag.f && view.drag.at) {
      const d = view.drag, st = d.stand;
      if (st) Traffic.ghost(c, d.f, st.u, st.v, st.hdg, d.ok ? 0.85 : 0.4);
      else Traffic.ghost(c, d.f, d.at.u, d.at.v, d.f.pos ? d.f.pos.hdg : 0, 0.6);
    }

    // the ghost's drawing
    if (g && g.check && g.fp && tool && tool.type !== 'runway' && tool.type !== 'tunnel' && !/^stand/.test(tool.type)) {
      const fp = g.check.fp;
      const fake = { type: tool.type, kind: tool.kind, size: 0, x: fp.x, y: fp.y, w: fp.w, h: fp.h, dir: fp.dir || 0, variant: 0 };
      Iso.drawSprite(c, Airport.sprite(fake, null, lit), fp.x, fp.y, g.check.ok ? 0.78 : 0.45);
    }
  }

  return { draw, darkness, get version() { return version; }, noiseCount: () => (game ? noiseLayers().count : { tiles: 0, houses: 0 }) };
})();
