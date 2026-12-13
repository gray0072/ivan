'use strict';

// Sky Hub — the map's surroundings (round 5 · group 4, SPEC.md › Map): beyond the map's edge the territory goes on as
// a blurred landscape — the map mirrored across its edge (forest stays forest, a coast stays sea, mountains go on), as flat
// colours of the ground now (the season's snow included) with a little grain, SURROUND_TILES tiles wide, fading into a
// haze of the country's horizon colour. It is one small image (SURROUND_SCALE device px per world px: blurred on purpose,
// and a megapixel or two), baked once per game, per step of snow and when the map's edge changes, and drawn first under
// everything; the night tint of render/map.js covers it like the rest. It is a margin, not a place: it fades out completely at
// its outer edge and the haze beyond it is the same colour, so a screen that reaches past it (zoomed out, round 6 · group 1) shows
// no edge; render/iso.js keeps the screen inside the map plus this margin as far as the zoom allows. Released with Iso.release, emptied with the other caches (Iso.onFlush).
// Used by render/map.js (every frame), game.js (reset on a new or loaded game).

const Surround = (() => {
  let img = null, bakedKey = '', box = null;
  let dirty = true;
  const mixed = {};

  function hex(c) { return [1, 3, 5].map((o) => parseInt(c.slice(o, o + 2), 16)); }
  function mix(a, b, t) {
    const k = a + b + t.toFixed(3);
    if (mixed[k]) return mixed[k];
    const pa = hex(a), pb = hex(b);
    return (mixed[k] = '#' + pa.map((v, j) => Math.round(v + (pb[j] - v) * t).toString(16).padStart(2, '0')).join(''));
  }
  // the haze the landscape fades into (and the colour behind it): the horizon of the country's sky, a little of its grass, whitened by snow
  function haze() {
    const pal = game ? Ground.palette() : null;
    if (!pal) return '#1b2d3c';
    const h = mix(pal.sky ? pal.sky[1] : '#dfe9f0', pal.grass, SURROUND_HAZE_MIX);
    return Ground.snow ? mix(h, pal.snowGround || '#eef2f6', 0.55 * Ground.snow) : h;
  }
  const reflect = (v, n) => (v < 0 ? Math.min(n - 1, -1 - v) : v >= n ? Math.max(0, 2 * n - 1 - v) : v);
  const scale = () => Iso.maxScale(isCoarsePointer ? SURROUND_SCALE_PHONE : SURROUND_SCALE);

  // the world rectangle of the map and its margin
  function bounds() {
    const M = SURROUND_TILES, W = game.W, H = game.H, P = Iso.P;
    return { X0: P(-M, H + M)[0], X1: P(W + M, -M)[0], Y0: P(-M, -M)[1], Y1: P(W + M, H + M)[1] };
  }

  function bake() {
    const M = SURROUND_TILES, W = game.W, H = game.H, s = scale(), B = bounds();
    const w = Math.ceil((B.X1 - B.X0) * s), h = Math.ceil((B.Y1 - B.Y0) * s);
    Iso.release(img); img = null;
    let cv = Iso.newCanvas(w, h);
    if (!cv) { Iso.flushCaches('no canvas'); cv = Iso.newCanvas(w, h); }
    if (!cv) return;
    const g = cv.g, hz = haze(), groups = new Map();
    for (let y = -M; y < H + M; y++) for (let x = -M; x < W + M; x++) {
      const dist = Math.max(-x, x - (W - 1), -y, y - (H - 1));
      // (the map's own tiles too, flat, as the base under render/ground.js: no seam shows the background there)
      const rx = reflect(x, W), ry = reflect(y, H);
      let col = Ground.tileColour(rx, ry);
      const t = game.terrain[ry * W + rx];
      if (t !== T_WATER) {                                       // a little grain: the canopy, the fields' patches (three steps, so few colours)
        const j = Math.floor(hash2(x, y, 41) * 3) - 1;
        if (j) col = mix(col, j < 0 ? '#101810' : '#ffffff', t === T_FOREST ? 0.16 : 0.07);
      }
      const f = dist <= 0 ? 0 : clamp((dist / M - SURROUND_FADE_FROM) / (1 - SURROUND_FADE_FROM), 0, 1);
      const level = Math.round(f * f * (3 - 2 * f) * SURROUND_FADE_MAX * 10) / 10;
      if (level > 0) col = mix(col, hz, level);
      let p = groups.get(col);
      if (!p) groups.set(col, p = new Path2D());
      Iso.diamond(p, x, y, 0, 0.03);
    }
    g.setTransform(s, 0, 0, s, -B.X0 * s, -B.Y0 * s);
    for (const [fill, p] of groups) { g.fillStyle = fill; g.fill(p); }
    img = cv.img; box = B;
    bakedKey = key(); dirty = false;
  }
  const key = () => game.country + game.site + game.seed + ':' + game.W + 'x' + game.H + ':' + Ground.snow + ':' + scale();

  // draws the surroundings on the main canvas (its world transform set)
  function draw(c) {
    if (!game) return;
    if (!img || !Iso.usable(img) || dirty || bakedKey !== key()) { if (!img || !Iso.overBudget()) bake(); }
    if (!img || !Iso.usable(img)) return;
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(img, box.X0, box.Y0, box.X1 - box.X0, box.Y1 - box.Y0);
  }
  function reset() { Iso.release(img); img = null; dirty = true; }

  // the map's edge changed (a forest cleared, land reclaimed): bake again
  GameEvents.on('mapChanged', (e) => {
    if (!game) return;
    const M = SURROUND_TILES;
    if (e.x0 < M || e.y0 < M || e.x1 >= game.W - M || e.y1 >= game.H - M) dirty = true;
  });
  Iso.onFlush(() => { Iso.release(img); img = null; dirty = true; });

  return { draw, reset, haze, get ready() { return !!img; } };
})();
