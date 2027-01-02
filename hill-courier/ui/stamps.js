'use strict';

// Hill Courier — what every delivery leaves behind: one small picture per number, about its letter (data/story.js). On the map it
// stands in the village once the post was there (ui/map-art.js), on the letter it is the postage stamp. SVG in units of the map: the
// foot of the picture is at 0,0, it is at most 54 wide and 52 high. Stamps.art(n) gives the drawing, Stamps.svg(n, size) the stamp.
// A new delivery needs an entry here; without one a sealed letter is shown. Things that move carry a class of styles.css (.sSmoke …).

const Stamps = (() => {
  const O = '#2b2740', S = 'stroke="' + O + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"';
  const p = (d, fill, more = '') => '<path d="' + d + '" fill="' + (fill || 'none') + '" ' + S + ' ' + more + '/>';
  const c = (x, y, r, fill) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (fill || 'none') + '" ' + S + '/>';
  const e = (x, y, rx, ry, fill) => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + (fill || 'none') + '" ' + S + '/>';
  const flat = (d, fill) => '<path d="' + d + '" fill="' + fill + '"/>';
  const at = (x, y, s, k = 1, a = 0) => '<g transform="translate(' + x + ' ' + y + ')' + (a ? ' rotate(' + a + ')' : '') + (k === 1 ? '' : ' scale(' + k + ')') + '">' + s + '</g>';
  const dot = (x, y, r = 1.6, fill = O) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"/>';
  const smoke = (x, y) => '<g class="sSmoke"><circle cx="' + x + '" cy="' + y + '" r="4" fill="#fff" opacity=".9"/><circle cx="' + (x + 4) + '" cy="' + (y - 7) + '" r="5" fill="#fff" opacity=".75"/></g>';
  const move = (cls, s) => '<g class="' + cls + '">' + s + '</g>';

  // things that come back in several pictures
  const melon = (x, y, r) => c(x, y, r, '#5fae48') + p('M' + (x - r * 0.5) + ' ' + (y - r * 0.8) + 'q' + r * 0.4 + ' ' + r * 0.8 + ' 0 ' + r * 1.6 + 'M' + (x + r * 0.5) + ' ' + (y - r * 0.8) + 'q' + -r * 0.4 + ' ' + r * 0.8 + ' 0 ' + r * 1.6, null, 'stroke-width="1.4"');
  const sheep = p('M-5-3v3M5-3v3') + p('M-11-9c-3-6 3-9 6-7 2-5 9-4 10 0 6-2 9 4 5 8 1 5-4 6-7 4-3 3-8 2-9 0-4 1-7-2-5-5z', '#fff') + e(11, -12, 4, 5, '#5a4a6a') + dot(12, -13, 1.2, '#fff');
  const chick = c(0, -8, 8, '#ffd23f') + c(5, -18, 6, '#ffd23f') + p('M10-18l6 2-6 2z', '#ff9a3c') + dot(6, -19) + p('M-3 0v-1M3 0v-1') + p('M-4-9c1 4 6 4 7 0', '#ffe58a');
  const fish = p('M-9 0c4-8 14-8 18 0-4 8-14 8-18 0zM-8 0l-7-5v10z', '#ff8a3c') + dot(4, -1.5) + p('M8 1.500h-3', null, 'stroke-width="1.6"');
  const anvil = p('M-14-16h26c2 0 4-2 6-2-1 6-6 9-12 9v4l5 5h-20l5-5v-4c-6 0-10-3-10-7z', '#6d6884');
  const crate = p('M-7 0v-13H7V0z', '#d99a55') + p('M-7-13 7 0', null, 'stroke-width="1.5"');
  const drone = '<ellipse cx="-14" cy="-13" rx="8" ry="2.500" fill="#dfe6f5" ' + S + '/><ellipse cx="14" cy="-13" rx="8" ry="2.500" fill="#dfe6f5" ' + S + '/>' + p('M-14-12l5 4M14-12 9-8') + p('M-10-10h20v14h-20z', '#fff') + p('M-7-7H7v7H-7z', '#22304f');

  const ART = {
    1: () => p('M-22 0v-22h44V0z', '#fff0d2') + p('M-26-22c0-9 5-14 9-14h34c4 0 9 5 9 14z', '#e58bb0') + flat('M-13-35h7v12h-8zM6-35h7l3 12H6z', '#fff') + p('M-16-22c1-14 33-14 32 0', null) + p('M-14 0v-13c0-6 28-6 28 0V0z', '#c98a4a') + p('M-6-13l3 5M1-14l3 5M8-13l2 4', null) + smoke(16, -42),
    2: () => p('M0-48v6') + p('M0-48l11 4-11 4z', '#e2503f') + p('M-24 0l4-22L0-42l20 20 4 22z', '#fff6e0') + flat('M-14-28 0-42l-3 42h-14zM14-28 0-42l5 42h11z', '#e2503f') + p('M-24 0l4-22L0-42l20 20 4 22z') + melon(0, -7, 8),
    3: () => p('M-24 0v-34M24 0v-34M-24-32c16 9 32 9 48 0') + [[-14, '#e2503f'], [0, '#3f8fe0'], [14, '#58b04a']].map(([x, k]) => move('sSway', p('M' + (x - 7) + '-14c0-14 14-14 14 0z', k) + c(x, -26, 2.5, '#fff') + p('M' + (x - 8) + '-14h16', null))).join(''),
    4: () => p('M-22 0c2-8 42-8 44 0z', '#8fcf6a') + at(-3, -5, anvil) + e(-2, -26, 9, 4.500, '#e0a45c') + dot(-5, -27) + dot(0, -25) + dot(3, -28) + p('M12-32l6-6M15-26l8-1M7-36l2-8', null),
    5: () => p('M-27-14c18-12 36-12 54 0v7c-18-11-36-11-54 0z', '#d99a55') + p('M-18-19v13M-6-23v12M6-23v12M18-19v13', null) + p('M-22-18v-16M22-18v-16M-22-33c14 9 30 9 44 0', null) + p('M-22-34l10-3-10-4zM22-34l-10-3 10-4z', '#ffcf3d') + p('M-20 0q5-4 10 0t10 0 10 0 10 0', null, 'style="stroke:#3f8fe0"'),
    6: () => e(0, -2, 26, 4, '#8a6a4a') + [[-17, '#e2503f'], [-2, '#ffcf3d'], [13, '#3f8fe0']].map(([x, k]) => p('M' + (x - 4) + '-28h9v15l7 5v6h-16z', k) + p('M' + (x - 4) + '-23h9')).join(''),
    7: () => [[-20, 22], [-12, 30], [-4, 38], [4, 33], [12, 25]].map(([x, h]) => p('M' + x + '-6v-' + h + 'h7v' + h + 'z', '#c9c4da') + p('M' + (x + 1.5) + '-12h4', null)).join('') + p('M-24 0v-7h48v7z', '#a4713f') + move('sNote', p('M14-41v-9l8-2v9', null) + dot(12, -40, 3) + dot(20, -42, 3)),
    8: () => p('M-20-8c4 12 36 12 40 0z', '#b98550') + p('M-20-8c8 4 32 4 40 0M-15-4l8 5M-3-3l8 5M10-4l5 3', null, 'stroke-width="1.6"') + e(-10, -13, 6, 8, '#fff6e0') + at(5, -8, move('sHop', chick)),
    9: () => p('M-25 0v-14M-9 0v-14M9 0v-14M25 0v-14M-27-10h54', null) + at(-8, -5, sheep) + at(4, -21, move('sHop', sheep)),
    10: () => p('M-24 0v-10h16V-20H8v14h16V0z', '#ffcf3d') + p('M-7-42H7c0 10-2 15-7 15s-7-5-7-15zM-7-39h-6c0 7 3 8 7 8M7-39h6c0 7-3 8-7 8M0-27v5M-5-20H5', '#ffe58a') + p('M-18-6v-1M16-3h2', null),
    11: () => p('M-19 0v-30h38V0z', '#bfe6ff') + flat('M-18-22h36v21h-36z', '#6fc4f0') + p('M-19 0v-30h38V0z') + at(0, -11, move('sSway', fish + p('M-2-7l1-9h8l1 9z', O))) + p('M-21-30h42', null),
    12: () => p('M-20 0v-32M20 0v-32') + p('M-25-30l5-12h40l5 12z', '#3fb0b8') + flat('M-14-41h8l-2 11h-8zM6-41h8l2 11H8z', '#fff') + p('M-23-10h46V0h-46z', '#d99a55') + melon(-11, -16, 6) + melon(2, -16, 6) + melon(13, -15, 5),
    13: () => p('M-10 0c-5-16-2-34 3-48h33V0z', '#d97b45') + flat('M-8-16h33v5h-34zM-5-32h30v5H-7z', '#e89a63') + p('M4-22v-10h12v10z', '#ffe58a') + p('M10-32v10M4-27h12', null, 'stroke-width="1.5"') + move('sFall', p('M-19-26v14', null) + e(-19, -30, 4, 5.5, '#dfe6f5')),
    14: () => p('M-20 0v-13h40V0z', '#fff0d2') + p('M-20-13c3 6 7 6 10 0 3 6 7 6 10 0 3 6 7 6 10 0 3 6 7 6 10 0v-5h-40z', '#f27da8') + p('M-13-18v-10h26v10z', '#ffe0ec') + p('M0-28v-8', null) + flat('M0-46c5 5 4 9 0 9s-5-4 0-9z', '#ffb52e') + p('M-24 0h48') + p('M17-30c-3-4-1-8 0-12', null) + c(18, -46, 5, '#3f8fe0'),
    15: () => p('M-24 0c-3-14 6-27 22-27S25-14 22 0z', '#a49fb8') + p('M-14-13l6 4M6-7l7-3', null, 'stroke-width="1.6"') + p('M-10-26c0-8 14-10 19-3 2-3 1-6-2-7M-10-26c-3-1-6-4-6-8l4 2 4-2c1 3 0 6-1 8z', '#ff9a3c') + p('M-14-29h1M-10-29h1', null) + p('M8-26h-16', null),
    16: () => p('M-18-20h36c0 14-5 18-18 18s-18-4-18-18z', '#e2503f') + p('M-22-20h44M-18-14h-5M18-14h5', null) + p('M-14 0l4-3M14 0l-4-3') + move('sSmoke', p('M-8-27c-4-5 4-7 0-13M1-27c-4-5 4-7 0-15M10-27c-4-5 4-7 0-13', null, 'style="stroke:#fff"')),
    17: () => flat('M-26 0c4-10 48-10 52 0z', '#fff') + p('M-26 0c4-10 48-10 52 0', null) + p('M-6-5v-38', null) + move('sSway', p('M-6-42h-13l-5 5 5 5h13z', '#e2503f') + p('M-6-37h11', null)) + p('M14-3v-24M10-27h8', null) + p('M8-6h12v8c-4 3-8 3-12 0z', '#c9c4da'),
    18: () => p('M-20 0c0-28 34-28 34 0z', '#eef7ff') + p('M-19-9h32M-15-17h24M-3-24v7M-9-17v8M4-17v8', null, 'stroke-width="1.5"') + p('M-8 0c0-13 12-13 12 0z', O) + p('M5-20v-14h5v17', '#8d8aa0') + smoke(8, -41) + e(21, -1, 6, 2.500, '#3f8fe0'),
    19: () => p('M-26 0c0-30 52-30 52 0z', '#fff') + p('M-15 0c0-17 30-17 30 0z', O) + e(0, -5, 8, 6, '#8a5c3a') + e(0, -4, 4, 3, '#e8c59a') + dot(0, -6, 1.8) + p('M-5-9h2M3-9h2', null, 'style="stroke:#fff;stroke-width:1.4"') + move('sNote', p('M14-30h7l-7 7h7M21-43h5l-5 5h5', null)),
    20: () => p('M-10 0-18-46M10 0l8-46', null, 'stroke-width="7"') + p('M-10 0-18-46', null, 'style="stroke:#e2503f;stroke-width:3.500"') + p('M10 0l8-46', null, 'style="stroke:#3f8fe0;stroke-width:3.500"') + c(0, -8, 8, '#fff') + c(0, -21, 6, '#fff') + dot(-2, -22) + dot(3, -22) + p('M1-20l8 2-8 1z', '#ff9a3c') + p('M-6-26h12M-4-26v-7h8v7', O),
    21: () => p('M12 0v-40M4 0l8-6 8 6M12-38l-7-4M12-38l7-4M12-30l7-3', null) + p('M3-30c0-8 9-6 9-6s3 8-1 14h-8z', '#8e63c9') + p('M-14-46v7', null) + '<circle cx="-14" cy="-28" r="15" fill="#ffe58a" opacity=".5"/>' + p('M-20-39h12l2 6v10h-16v-10z', '#ffcf3d') + p('M-14-33v10', null) + p('M-26 0h30', null),
    22: () => p('M-26-50h52v7c-8 6-14 0-20 3-8 4-14-2-20 0-6 3-12-3-12-3z', '#54415c') + '<g transform="translate(-9 -38) scale(1 -1)">' + move('sSway', sheep) + '</g><g transform="translate(13 -36) scale(-.85 -.85)">' + move('sSway', sheep) + '</g>',
    23: () => p('M-22-12h44c0 9-5 12-10 12h-24c-5 0-10-3-10-12z', '#fff') + p('M-19-12c5-6 9-2 12-5 4-4 8 2 11-1 5-3 9 0 15 6z', '#bfe6ff') + at(-3, -21, move('sHop', fish)) + p('M13-34h12M19-34v22', null) + p('M8-34c2-12 20-12 22 0z', '#ff8a3c') + smoke(-20, -28),
    24: () => p('M-15 0v-14M0 0v-20M15 0v-10', null) + [[-15, -14, '#e2503f'], [0, -20, '#3f8fe0'], [15, -10, '#58b04a']].map(([x, y, k]) => p('M' + (x - 4) + ' ' + y + 'v-14l4-6 4 6v14z', k)).join('') + move('sBlink', p('M-14-46v-5M-19-43l-4-3M-9-43l4-3M18-38v-6M13-35l-4-3M23-35l3-3', null, 'style="stroke:#ffcf3d;stroke-width:2.600"')),
    25: () => p('M-17 0c-6-10-4-24 17-24S23-10 17 0z', '#e2503f') + p('M17-14c8 0 6-9 11-10M-18-16c-12-2-10 13 1 11', null) + p('M-11-23h22', null, 'stroke-width="5"') + at(-1, -25, at(0, 0, anvil, 0.72)) + smoke(28, -30),
    26: () => p('M-18-12v-14h36v14z', '#fff0d2') + p('M-22-26 0-38l22 12z', '#e2503f') + p('M-4-12v-9h8v9', '#a4713f') + p('M-14-17h5v-5h-5zM9-17h5v-5H9z', '#ffe58a') + p('M0-38l-9-5M0-38l1-6M0-38l10-4', null, 'stroke-width="1.4"') + c(-12, -46, 5, '#3f8fe0') + c(1, -48, 5, '#ffcf3d') + c(13, -45, 5, '#58b04a') + p('M0-12v7', null, 'stroke-width="1.4"') + e(0, -3, 6, 3, '#e0a45c'),
    27: () => [[-17, -20, -8], [-3, -34, 5], [13, -24, 10]].map(([x, y, a]) => at(x, 0, p('M0 0v' + y, null) + p('M-9 ' + (y + 6) + ' 0 ' + (y - 9) + 'l9 15z', '#ffcf3d') + p('M0 ' + (y - 2) + 'v3', null) + dot(0, y + 4, 1.3), 1, a)).join(''),
    28: () => p('M-27-46l54 8', null) + p('M0-42v9', null) + move('sSway', p('M-15-33h30l3 8v14c0 6-3 8-6 8h-24c-3 0-6-2-6-8v-14z', '#e2503f') + p('M-12-26h10v10h-10zM3-26h10v10H3z', '#bfe6ff') + e(-7, -18, 3, 4, '#fff6e0')),
    29: () => at(0, -17, move('sHop', drone + p('M-5-3q2-3 4 0M1-3q2-3 4 0', null, 'style="stroke:#7be8ff;stroke-width:1.700"') + at(8, -11, p('M-7-2h13v5h-13z', '#ffd2a6') + p('M-2-2v5M1-2v5', null, 'stroke-width="1.2"'), 1, 25))) + at(0, 0, crate, 0.85),
    30: () => move('sBlink', flat('M0-42-34-56v26zM0-42l34-14v26z', '#ffe58a')) + p('M-9 0l3-34H6L9 0z', '#fff') + flat('M-7-22h14l1 9H-8zM-5-34H5v5H-6z', '#e2503f') + p('M-9 0l3-34H6L9 0z') + p('M-8-34H8M-5-34v-9H5v9z', '#ffcf3d') + p('M-7-43 0-51l7 8z', '#e2503f') + p('M-3 0v-7h6v7', '#a4713f'),
    31: () => p('M-24 0c4-6 44-6 48 0z', '#b9b5cd') + at(-3, -2, move('sHop', chick)) + '<circle cx="2" cy="-20" r="12" fill="#bfe6ff" fill-opacity=".45" ' + S + '/>' + p('M-6-9h16', null, 'stroke-width="3.5"') + p('M20-4v-30M20-34l-7-6M20-34l7-6', null),
    32: () => [[-16, 0], [0, 0], [16, 0], [-8, -14], [8, -14], [0, -28]].map(([x, y]) => at(x, y, crate)).join('') + at(11, -36, p('M-2 6v-12h4V6z', '#a4713f') + p('M-8-6h16v-7H-8z', '#8d8aa0'), 1, 30),
    33: () => p('M-26 0c6-8 46-8 52 0z', '#d8d5e6') + p('M-6-5v-14', null, 'stroke-width="4"') + p('M-17-19v-9c0-10 22-10 22 0v9z', '#e2503f') + p('M-17-19v-9c0-9 11-9 11 0v9z', '#b23327') + p('M5-24h7v-8h-7', '#ffcf3d') + move('sHop', p('M8-46c-8-6-3-13 0-7 3-6 8 1 0 7z', '#ff5a78'))
  };
  const sealed = () => p('M-20-4v-28h40v28z', '#fff6e0') + p('M-20-32 0-15l20-17', null) + c(0, -15, 4, '#e2503f');
  const art = (n) => (ART[n] || sealed)();

  // the paper of the stamp has teeth all round
  const teeth = (() => { let d = 'M0 0'; for (let i = 0; i < 8; i++) d += 'q4 4 8 0'; for (let i = 0; i < 8; i++) d += 'q-4 4 0 8'; for (let i = 0; i < 8; i++) d += 'q-4-4-8 0'; for (let i = 0; i < 8; i++) d += 'q4-4 0-8'; return d + 'z'; })();
  const LAND = { valley: ['#bfe6f7', '#a6d978'], forest: ['#dcebe2', '#8fbf8a'], canyon: ['#ffe6bd', '#f0a463'], snow: ['#cfe6f7', '#f3f9ff'], volcano: ['#8b6f9a', '#54415c'], summit: ['#b9c8df', '#93a4bd'], moon: ['#3a3563', '#b9b5cd'] };
  // a stamp with any picture on the land of a region; without a region the empty place for one. Also for ui/stamps-special.js
  function paper(region, pic, size = 60) {
    const k = region === null ? ['#eceaf3', '#dcd8e8'] : LAND[region] || LAND.valley;
    return '<svg class="mark" viewBox="-1 -1 66 66" width="' + size + '" height="' + size + '" aria-hidden="true"><path d="' + teeth + '" fill="#fff" stroke="#b9b2c9" stroke-width="1"/>' +
      '<rect x="5" y="5" width="54" height="54" fill="' + k[0] + '"/><path d="M5 47c14-6 38-6 54 0v12H5z" fill="' + k[1] + '"/><g transform="translate(32 55) scale(.92)">' + pic + '</g><rect x="5" y="5" width="54" height="54" fill="none" stroke="' + O + '" stroke-width="1.6"/></svg>';
  }
  const svg = (n, size) => paper((REGIONS[Math.floor((n - 1) / 5)] || REGIONS[0]).id, art(n), size);
  return { art, svg, paper, has: (n) => !!ART[n], kit: { O, p, c, e, flat, at, dot, smoke, move, melon, sheep, chick, fish, crate } };
})();
