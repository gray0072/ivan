'use strict';

// Sky Hub — the camera's maths in Node (playtest round 6 · group 1: "zooming out stopped working at the bottom-left
// corner of the site"). It loads constants.js and render/iso.js into a vm with a stub page and, for every kind of site
// (all five map sizes) at a desktop (1280 × 720) and a phone (390 × 844 and 844 × 390), checks that
//   · at the farthest zoom the whole map's diamond fits the screen, and the camera can be put on each of the map's four
//     corners and each edge's middle there (the centre of the screen goes there and stays: a corner is never refused);
//   · a zoom-out (the wheel / a pinch: Iso.zoomAt) from any zoom with the camera on any corner always reaches the
//     farthest zoom (never "refused"), and a zoom-out followed by a zoom-in on the same point is not stuck;
//   · whatever the pan, the screen's centre stays inside the map plus its surroundings (the margin SURROUND_TILES),
//     so only the landscape and its haze are ever shown;
//   · panning to every corner at every zoom leaves the camera finite.
//
//   node sky-hub/tools/camera-check.js          (a second; prints a line per screen and site, exit code 1 on a failure)
//
// Run it after changing render/iso.js (zoomMin, clampCam, zoomAt, panBy) or ZOOM_MAX / SURROUND_TILES in constants.js.

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');

const sizes = { 'Near the capital': [120, 120], Coast: [120, 120], Island: [104, 104], 'Mountain valley': [150, 80], North: [120, 120] };
const screens = { desktop: [1280, 720], 'phone portrait': [390, 844], 'phone landscape': [844, 390] };

function load(W, H, mw, mh) {
  const el = { getContext: () => ({}), style: {}, addEventListener() {}, width: 0, height: 0 };
  const ctx = vm.createContext({
    console, Math, performance: { now: () => 0 },
    document: { getElementById: () => el, createElement: () => el, addEventListener() {}, hidden: false },
    window: { innerWidth: W, innerHeight: H, devicePixelRatio: 1, addEventListener() {} },
    isCoarsePointer: W < 900 || H < 500,
    game: { W: mw, H: mh }
  });
  for (const f of ['constants.js', 'core/utils.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
  vm.runInContext('function inMap(x, y) { return x >= 0 && y >= 0 && x < game.W && y < game.H; }', ctx);
  vm.runInContext(fs.readFileSync(path.join(root, 'render/iso.js'), 'utf8') + '\n;this.Iso = Iso; this.C = { TILE_HW, TILE_HH, ZOOM_MAX, SURROUND_TILES };', ctx, { filename: 'render/iso.js' });
  return ctx;
}

let fails = 0;
const fail = (m) => { fails++; console.log('  FAIL ' + m); };

for (const [sname, [W, H]] of Object.entries(screens)) {
  for (const [kind, [mw, mh]] of Object.entries(sizes)) {
    const ctx = load(W, H, mw, mh), Iso = ctx.Iso, { TILE_HW, TILE_HH, ZOOM_MAX, SURROUND_TILES: M } = ctx.C;
    const zmin = Iso.zoomMin();
    // the whole map's diamond (its four corners) on the screen at the farthest zoom, centred on the map
    Iso.centerOn(mw / 2, mh / 2, zmin);
    const corners = [[0, 0], [mw, 0], [mw, mh], [0, mh]];
    const onScreen = corners.every(([u, v]) => { const [sx, sy] = Iso.mapToScreen(u, v); return sx >= -1 && sy >= -1 && sx <= W + 1 && sy <= H + 1; });
    if (!onScreen) fail(sname + ' ' + kind + ': the whole map does not fit the screen at the farthest zoom ' + zmin.toFixed(3));
    // every corner and edge middle can be put under the centre of the screen at any zoom
    const spots = [...corners, [mw / 2, 0], [mw, mh / 2], [mw / 2, mh], [0, mh / 2]];
    let worst = 0;
    for (const zoom of [zmin, zmin * 1.5, 0.5, 1, 2, ZOOM_MAX]) {
      for (const [u, v] of spots) {
        Iso.centerOn(mw / 2, mh / 2, Math.max(zoom, zmin));
        Iso.centerOn(u, v);
        const m = Iso.screenToMap(W / 2, H / 2);
        const d = Math.hypot(m.u - u, m.v - v);
        worst = Math.max(worst, d);
        if (d > 0.01) fail(sname + ' ' + kind + ': the corner (' + u + ', ' + v + ') cannot be centred at zoom ' + zoom.toFixed(3) + ' (off by ' + d.toFixed(1) + ' tiles)');
        // zoom out there with the wheel (about the screen centre and about a corner of the screen) all the way
        for (const [sx, sy] of [[W / 2, H / 2], [0, H], [W, 0], [W / 3, H * 0.8]]) {
          Iso.centerOn(u, v, Math.max(zoom, zmin));
          for (let i = 0; i < 40; i++) Iso.zoomAt(0.8, sx, sy);
          if (Math.abs(Iso.cam.zoom - zmin) > 1e-9) fail(sname + ' ' + kind + ': zooming out at (' + u + ', ' + v + ') from zoom ' + zoom.toFixed(3) + ' stops at ' + Iso.cam.zoom.toFixed(3) + ', not ' + zmin.toFixed(3));
          const c = Iso.screenToMap(W / 2, H / 2);
          if (c.u < -M - 0.01 || c.v < -M - 0.01 || c.u > mw + M + 0.01 || c.v > mh + M + 0.01) fail(sname + ' ' + kind + ': the centre left the map and its margin: ' + c.u.toFixed(1) + ', ' + c.v.toFixed(1));
          for (let i = 0; i < 40; i++) Iso.zoomAt(1.25, sx, sy);
          if (Math.abs(Iso.cam.zoom - ZOOM_MAX) > 1e-9) fail(sname + ' ' + kind + ': zooming in does not reach ' + ZOOM_MAX);
        }
      }
    }
    // a long pan never gets the centre out of the margin, and never gives NaN
    Iso.centerOn(mw / 2, mh / 2, 1);
    for (const [dx, dy] of [[1e5, 1e5], [-1e5, 1e5], [1e5, -1e5], [-1e5, -1e5]]) {
      Iso.panBy(dx, dy);
      const m = Iso.screenToMap(W / 2, H / 2);
      if (!isFinite(m.u) || !isFinite(m.v) || m.u < -M - 0.01 || m.v < -M - 0.01 || m.u > mw + M + 0.01 || m.v > mh + M + 0.01) fail(sname + ' ' + kind + ': a pan leaves the margin (' + m.u + ', ' + m.v + ')');
    }
    console.log(sname.padEnd(16) + ' ' + kind.padEnd(16) + ' zoom min ' + zmin.toFixed(3) + ' (max ' + ZOOM_MAX + ')  worst corner miss ' + worst.toFixed(2) + ' tiles');
  }
}
console.log(fails ? fails + ' FAILED' : 'camera-check: all good');
process.exit(fails ? 1 : 0);
