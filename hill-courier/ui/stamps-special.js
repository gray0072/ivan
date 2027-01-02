'use strict';

// Hill Courier — the stamps of the special deliveries (data/special.js): every customer sends a stamp of one's own, and the album keeps them (ui/special.js). The same kind
// of drawing as ui/stamps.js: the foot of the picture is at 0,0, it is at most 54 wide and 52 high. SpecialStamps.svg(who, size) is the stamp,
// .blank(who, size) the empty place for it. A new customer needs an entry here.

const SpecialStamps = (() => {
  const { O, p, c, e, flat, at, dot, smoke, move, melon, sheep, chick, fish, crate } = Stamps.kit;
  const line = (d, w = 1.6, k = '') => p(d, null, 'style="stroke-width:' + w + (k ? ';stroke:' + k : '') + '"');
  const bell = (fill = '#ffcf3d') => p('M-12 0c5-4 3-20 12-20s7 16 12 20z', fill) + c(0, 2, 2.6, '#a4713f') + line('M-7-4c3-3 2-9 4-11', 2, '#fff3c0') + p('M-2-20c0-4 4-4 4 0');
  const eyes = (x, y) => dot(x - 3, y, 1.4) + dot(x + 3, y, 1.4);
  const tub = p('M-25-22h50c0 12-5 17-12 17h-26c-7 0-12-5-12-17z', '#fff') + p('M-28-22h56') + line('M-14-5l-4 5M14-5l4 5', 3);

  const ART = {
    loaf: () => p('M-25 0c-5-9-3-21 6-22 4-7 34-7 38 0 9 1 11 13 6 22z', '#d9964a') + line('M-12-21l6 9M0-24l6 9M12-21l5 8', 2.4, '#ffe3b0') + eyes(-9, -6) + line('M-11-3q2 2 4 0') + smoke(-4, -32) + smoke(11, -34),
    melon: () => p('M-26-27a26 27 0 0 0 52 0z', '#5fae48') + flat('M-20-26a20 21 0 0 0 40 0z', '#fff') + flat('M-18-26a18 18 0 0 0 36 0z', '#f2584a') + p('M-20-26h40') + [[-9, -20], [0, -22], [9, -20], [-4, -14], [5, -14]].map(([x, y]) => dot(x, y, 1.5)).join('') + p('M-7-33l-3-13 6 5 4-8 4 8 6-5-3 13z', '#ffcf3d'),
    spring: () => p('M-22 0h44v-5h-44z', '#3f8fe0') + line('M-15-5l30-5-30-5 30-5-30-5 30-5', 2.6) + move('sHop', p('M-13-44v8h11c1-4-4-4-5-8zM2-44v8h11c1-4-4-4-5-8z', '#e2503f') + line('M-13-36h11M2-36h11', 3, '#fff') + line('M-11-46v-4M4-46v-4', 2)),
    bells: () => p('M-26-46h52') + line('M-26 0v-46M26 0v-46', 3) + move('sSway', at(-10, -14, p('M0-22v-8') + bell(), 1, 8)) + move('sSway', at(13, -22, p('M0-20v-5') + bell('#ff9a3c'), 0.66, -10)) + move('sNote', line('M-3-3v-7l6-1v6', 1.8)),
    bridge: () => p('M-27 0v-15c17-13 37-13 54 0V0h-9c0-14-36-14-36 0z', '#b9b5cd') + line('M-22-10h6M14-12h7M-4-20h7M-23-4h4') + [[-12, '#e2503f'], [0, '#ffcf3d'], [12, '#3f8fe0']].map(([x, k]) => at(x, x ? -21 : -24, p('M-2 0v-10h4V0z', k) + move('sBlink', flat('M0-19c4 5 2 7 0 7s-4-2 0-7z', '#ffb52e')))).join(''),
    umbrella: () => p('M-26-24c2-28 50-28 52 0-4-5-9-5-13 0-4-5-9-5-13 0-4-5-9-5-13 0-4-5-9-5-13 0z', '#8e63c9') + p('M0-46v-4M0-24v19c0 5-7 5-7 0') + p('M-21 0c-1-7 1-9 3-9 0-4 5-4 5 0 2-4 6-3 5 0 2 1 3 5 2 9z', '#7cc25a') + dot(-15, -10, 1.1) + dot(-10, -10, 1.1) + move('sHop', line('M14-2v-5M21-8v-5M12-14v-4', 2.4, '#3f8fe0')),
    tuba: () => at(0, 0, tub) + p('M8-22v-14c0-5-6-5-6 0v3M14-22v-18') + p('M5-40c4 1 14 1 18-4-2 9-4 9-9 9s-7-1-9-5z', '#ffcf3d') + p('M-8-22c0-12-13-12-13 0z', '#ffd2a6') + eyes(-14, -26) + move('sNote', line('M-10-36v-8l7-2v8', 2)),
    pancakes: () => e(0, -3, 26, 4, '#fff') + [[-7, 0], [-13, 1], [-19, -1], [-25, 0]].map(([y, x]) => p('M' + (x - 19) + ' ' + y + 'c0-5 38-5 38 0s-38 5-38 0z', '#eab25f')).join('') + flat('M-13-27c0 3 4 3 5 9 2 3 5 1 5-3h11c0 9 6 8 6 2 0-4 3-6 3-9z', '#a4612f') + at(0, -29, move('sHop', chick), 0.8),
    sleeper: () => p('M-27 0v-26M27 0v-15', null) + p('M-27-7h54v-9h-38l-16-4z', '#3f8fe0') + p('M-24-17c0-6 12-6 14 0z', '#fff') + at(-13, -19, sheep, 0.85) + p('M-4-16c6-5 22-5 31 0v8H-4z', '#e2503f') + move('sNote', line('M6-27h6l-6 7h6', 2) + line('M15-42h9l-9 9h9', 2.2)),
    boss: () => p('M-27 0v-15h54V0z', '#a4713f') + p('M-27-15h54v-4h-54z', '#c98a4a') + at(0, -33, fish, 1.35) + p('M-4-25l4 3 4-3v6l-4-3-4 3z', '#3f8fe0') + p('M-2-45l-1-7 4 3 3-4 3 5 4-2-2 7z', '#ffcf3d') + p('M14-19v-7h9v7', '#fff'),
    camel: () => line('M-16 0v-15M-9 0v-13M10 0v-13M16 0v-15', 3) + p('M-22-15c-1-9 3-13 7-10 1-10 10-10 11 0 3-9 11-9 12 0 4 1 6 5 7 9 4 0 3-16 3-20 0-5 10-5 11 0l1 4h-7c0 10-3 22-12 22h-28c-3 0-5-2-5-5z', '#e3ab63') + dot(23, -37, 1.3) + p('M13-41h14M15-41c0-7 9-7 9 0z', '#8e63c9'),
    teapot: () => line('M-10 0l20-3-20-4 20-3-20-4', 2.4) + move('sHop', p('M-16-16c-6-16 4-21 16-21s22 5 16 21z', '#6fc4f0') + p('M15-22c9 0 6-11 12-13M-17-31c-11-2-9 12 1 11') + p('M-8-37h16M0-37v-5') + c(0, -44, 2.6, '#e2503f') + flat('M-10-28c3-3 6-3 10 0s7 3 10 0v4c-3 3-6 3-10 0s-7-3-10 0z', '#fff')),
    tooth: () => p('M-17-37c-5 12 1 17 3 25 1 8 1 12 5 12s3-13 9-13 5 13 9 13 4-4 5-12c2-8 8-13 3-25-4-9-12-5-17-3-5-2-13-6-17 3z', '#fff') + eyes(0, -28) + line('M-5-22q5 5 10 0') + p('M-27 0h54') + [[-24, 0], [19, 0]].map(([x]) => dot(x, -2, 2) + dot(x + 4, -3, 2)).join('') + move('sBlink', line('M22-44v8M18-40h8', 2, '#ffcf3d')),
    horseshoe: () => p('M-9 0h-10c-9-20-6-46 19-46S28-20 19 0H9c8-16 7-35-9-35S-17-16-9 0z', '#8d8aa0') + [[-17, -12], [-18, -25], [-10, -37], [10, -37], [18, -25], [17, -12]].map(([x, y]) => dot(x, y, 1.9)).join('') + move('sBlink', p('M0-26l3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z', '#ffcf3d')),
    ladle: () => p('M-20-26h40c0 17-3 26-10 26h-20c-7 0-10-9-10-26z', '#6d6884') + p('M-24-26h48M-20-17h-5M20-17h5') + flat('M-17-25h34c-4 4-30 4-34 0z', '#ffb52e') + p('M7-27l12-23') + line('M17-50c3-2 6 0 5 3', 2.4) + move('sSmoke', line('M-10-32c-4-5 4-7 0-13M0-33c-4-5 4-7 0-13', 2, '#fff')) + eyes(0, -14) + line('M-4-9h8'),
    balloon: () => move('sHop', p('M0-52c-21 0-19 26-2 30h4c17-4 19-30-2-30z', '#e2503f') + line('M-7-46c-4 2-6 6-5 10', 2.6, '#ffb3a6') + line('M-2-22l-4 9M2-22l4 9') + p('M-7-13H7v8H-7z', '#d99a55')) + flat('M-27 0c-1-8 7-10 10-6 2-6 11-6 13 0 4-3 9 0 8 6z', '#fff') + line('M-27 0c-1-8 7-10 10-6 2-6 11-6 13 0 4-3 9 0 8 6z', 2),
    rod: () => p('M-26 0c6-34 20-46 44-49') + line('M18-49v20', 1.4) + move('sSway', p('M10-29c0-7 16-7 16 0v16H10z', '#e2503f') + line('M14-26h8', 2.4, '#fff') + p('M26-25h3v-7h-3', '#ffcf3d')) + flat('M-8 0c5-6 9-6 13 0s9-6 13 0 6-4 10 0z', '#3f8fe0') + line('M-8-1c5-5 9-5 13 0s9-5 13 0 6-4 9 0', 2),
    fir: () => p('M-4 0v-8h8v8z', '#a4713f') + p('M-22-7 0-28 22-7zM-17-20 0-38l17 18zM-11-34 0-51l11 17z', '#3f9a5a') + p('M-15-19c9 6 21 6 30 0l1 5c-9 6-23 6-32 0z', '#e2503f') + p('M7-12l9 2-1 10-9-2z', '#e2503f') + line('M7-7l8 2') + flat('M-4-44 0-51l4 7-4 2z', '#fff') + eyes(0, -29),
    skis: () => line('M-19 0 11-47c2-4 7-3 7 1', 5.4) + line('M-19 0 11-47c2-4 7-3 7 1', 2.4, '#e2503f') + line('M19 0-11-47c-2-4-7-3-7 1', 5.4) + line('M19 0-11-47c-2-4-7-3-7 1', 2.4, '#3f8fe0') + p('M-9-25c0-8 18-8 18 0v7H-9z', '#ffcf3d') + p('M-9-18H9') + c(0, -33, 3, '#fff') + line('M-25-2h9M16-2h9', 2, '#fff'),
    bat: () => p('M-27-50h54') + move('sSway', line('M-4-50v6M4-50v6') + p('M-5-44c-16 0-20 8-20 18 4-4 7-4 9 0 3-3 6-2 8 2h16c2-4 5-5 8-2 2-4 5-4 9 0 0-10-4-18-20-18z', '#5a4a7a') + p('M-7-27c0-9 14-9 14 0s-14 9-14 0z', '#8b76b5') + p('M-6-21l-2 7 6-4zM6-21l2 7-6-4z', '#8b76b5') + eyes(0, -27)) + p('M-13-3l13 3 13-3v-9L0-9l-13-3z', '#fff') + line('M0-9v9M-9-7l5 1M4-6l5-1'),
    bath: () => at(-3, -28, move('sHop', fish), 1.3) + p('M-20-38c0-9 11-9 13-4') + at(0, 0, tub) + [[-16, -24, 5], [-7, -26, 4], [9, -25, 5], [18, -23, 4]].map(([x, y, r]) => c(x, y, r, '#fff')).join('') + c(20, -40, 3.5, '#eef7ff') + c(14, -48, 2.4, '#eef7ff'),
    rocket: () => line('M0 0v-22', 2.6) + move('sHop', p('M-7-16v-20c0-9 5-13 7-15 2 2 7 6 7 15v20z', '#e2503f') + p('M-7-36H7') + p('M-7-24l-6 9h6zM7-24l6 9H7z', '#3f8fe0') + line('M-7-30H7', 3, '#fff')) + move('sBlink', line('M-20-40v-8M-24-44h8M19-26v-8M15-30h8M-20-18l-5-5M21-46l4-4', 2.4, '#ffcf3d')) + p('M-16 0h32'),
    volcano: () => p('M-27 0c10-6 11-20 17-24h20c6 4 7 18 17 24z', '#8a5a5f') + flat('M-10-24c2 7 4 3 6 8s4 2 6-2 5 2 8-6z', '#ff8a3c') + at(0, -25, bell()) + line('M-17-34l-5-4M17-34l5-4M-15-43l-3-4M15-43l3-4', 2, '#ffcf3d'),
    school: () => p('M-22 0v-24h44V0z', '#fff0d2') + p('M-26-22-8-37H8l18 15z', '#e2503f') + p('M-9-35v-6h18v6M-9-41 0-52l9 11z', '#ffcf3d') + at(0, -35.5, bell(), 0.34) + p('M-4 0v-12h8V0z', '#a4713f') + p('M-17-9v-8h7v8zM10-9v-8h7v8z', '#bfe6ff') + line('M-27 0h54'),
    sign: () => line('M-13 0c-1-14 3-22 1-34', 4) + move('sSway', p('M-26-50l29 4-2 16-29-4z', '#ffcf3d') + line('M-13-44v7M-13-34v.1', 3)) + p('M8 0v-26M8-13h16M24 0v-13', null, 'style="stroke-width:3.4"') + p('M8-14h16v4H8z', '#d99a55') + line('M8-24h4M-26-2l7-2', 2),
    cabin: () => p('M-27 0 27-13V0z', '#eef3fb') + p('M-22-4v-17h22v12z', '#a4713f') + p('M-27-19l16-13 15 13z', '#e2503f') + p('M-16-9v-7h7v7z', '#ffe58a') + p('M3-52 8-50 24-26') + line('M3-52 24-26', 4) + move('sFall', e(16, -42, 4, 5, '#fff6e0')) + smoke(-16, -38),
    moth: () => p('M-11 0h16l-4-5h-8z', '#8d8aa0') + p('M-11-5c-9-10-8-22 8-22s17 12 8 22z', '#fff3c0') + move('sBlink', flat('M-3-22c7 7 5 13 0 13s-7-6 0-13z', '#ffb52e')) + p('M-3-27v-5') + at(17, -36, move('sHop', p('M0 0c-10-11-15-3-10 3 2 3 7 3 10-1 3 4 8 4 10 1 5-6 0-14-10-3z', '#c9a8e0') + p('M0-3v9M0-3l-3-5M0-3l3-5')), 0.85),
    socks: () => p('M-27-46c18 6 36 6 54 0') + [[-19, '#e2503f', 0], [-2, '#3f8fe0', 2], [14, '#58b04a', 0]].map(([x, k, y]) => at(x, -42 + y, move('sSway', p('M-4 0h9v20c0 4 8 3 8 8s-5 5-9 5-8-2-8-7z', k) + line('M-4 6h9', 3, '#fff')))).join('') + line('M-15 0h9M8-2h12', 2, '#fff')
  };
  const sealed = () => p('M-20-4v-28h40v28z', '#fff6e0') + p('M-20-32 0-15l20-17', null) + c(0, -15, 4, '#e2503f');
  const art = (who) => (ART[(SPECIAL.customers[who] || {}).stamp] || sealed)();
  const region = (who) => (SPECIAL.customers[who] || {}).region;

  return { art, svg: (who, size) => Stamps.paper(region(who), art(who), size), blank: (who, size) => Stamps.paper(null, '<g class="ghostArt">' + art(who) + '</g>', size), has: (who) => !!ART[(SPECIAL.customers[who] || {}).stamp] };
})();
