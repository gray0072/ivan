'use strict';

// Hill Courier — small drawings for the screens as SVG text: the parts, the cargo, the surfaces, the weather and the signs of
// the buttons. One style: a dark outline, flat bright colours, a 32 × 32 box. Glyph.svg(name, size) gives the markup.
// Not the machine itself: that is art/ and render/. Used by every screen in ui/.

const Glyph = (() => {
  const O = '#2b2740';                                   // the outline
  const st = (w = 2) => 'stroke="' + O + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"';
  const p = (d, fill, w) => '<path d="' + d + '" fill="' + (fill || 'none') + '" ' + st(w) + '/>';
  const c = (x, y, r, fill, w) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (fill || 'none') + '" ' + st(w) + '/>';
  const r = (x, y, w, h, rx, fill, sw) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '" fill="' + (fill || 'none') + '" ' + st(sw) + '/>';
  const line = (d, color, w = 2) => '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const wheel = (rim, extra = '') => c(16, 16, 12, '#4a4560') + c(16, 16, 6, rim) + c(16, 16, 1.6, O, 1) + extra;
  const battery = (fill, mark) => r(4, 10, 24, 17, 3, fill) + r(8, 6, 5, 4, 1, '#c9c4da') + r(19, 6, 5, 4, 1, '#c9c4da') + mark;
  const bolt = 'M17 12l-6 7.5h4.6L14 25l7-7.6h-4.8z';
  const spokes = (n, r0, r1) => { let d = ''; for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n, x = Math.cos(a), y = Math.sin(a); d += 'M' + (16 + x * r0).toFixed(1) + ' ' + (16 + y * r0).toFixed(1) + 'L' + (16 + x * r1).toFixed(1) + ' ' + (16 + y * r1).toFixed(1); } return d; };

  const G = {
    // ---------- engines ----------
    petrol: r(5, 13, 22, 13, 3, '#e8553f') + r(8, 7, 5, 6, 1, '#c9c4da') + r(14, 7, 5, 6, 1, '#c9c4da') + r(20, 7, 5, 6, 1, '#c9c4da') + c(10, 20, 2.6, '#ffd35a'),
    diesel: r(3, 11, 26, 16, 3, '#6d8a4a') + r(6, 5, 6, 6, 1, '#8f8aa5') + p('M22 11V4h4v7', '#8f8aa5') + p('M8 16h11M8 20h11', null, 2.4) + c(24, 19, 2.8, '#ffd35a'),
    electric: r(5, 9, 22, 15, 7, '#3fa7e0') + p('M27 14h3v5h-3M8 24v3M24 24v3', '#c9c4da') + p('M17 11l-5 6.4h4L15 22l5.6-6.2h-4z', '#ffe169', 1.4),
    turbo: p('M16 4a12 12 0 1 0 12 12h-6a6 6 0 1 1-6-6h14V4z', '#a86be0') + c(16, 16, 3.4, '#ffd35a') + line('M26 7h2', O, 2),
    // ---------- energies ----------
    tankS: r(9, 9, 15, 17, 3, '#e8553f') + p('M12 9V5h6v4', '#c9c4da') + p('M13 14l7 8M20 14l-7 8', null, 1.8),
    tankL: r(4, 8, 24, 19, 3, '#e8553f') + p('M8 8V4h7v4', '#c9c4da') + p('M10 13l12 9M22 13l-12 9', null, 1.8),
    batLight: r(9, 10, 14, 16, 3, '#ffd35a') + r(13, 6, 6, 4, 1, '#c9c4da') + p('M17 13l-4 5.4h3L15 23l4.4-5.4h-3z', '#fff', 1.3),
    batHeavy: r(2.5, 9, 27, 19, 3, '#5b86c9') + r(7, 5, 5, 4, 1, '#c9c4da') + r(20, 5, 5, 4, 1, '#c9c4da') + p('M8 14v8M13 14v8M18 14v8M23 14v8', null, 2.4),
    batQuick: battery('#6fcf6a', p(bolt, '#fff', 1.3)),
    batSolar: p('M7 6h18l4 13H3z', '#3f6fc4') + line('M16 6v13M10.5 6 8 19M21.5 6 24 19M5 12.500h22', '#cfe3ff', 1.4) + p('M16 19v6M10 27h12', null, 2.4),
    // ---------- running gears ----------
    plain: wheel('#e9e4f5', line(spokes(8, 9.6, 11.6), '#8d88a6', 2)),
    fast: wheel('#ffb52e', line(spokes(5, 2, 5.4), O, 1.6)) + line('M1.500 9h5M0.500 14h4M1.500 23h5', '#3fa7e0', 2.200),
    tracks: r(2, 9, 28, 15, 7.5, '#4a4560') + c(9, 16.5, 4, '#e9e4f5') + c(16, 17.5, 3, '#e9e4f5') + c(23, 16.5, 4, '#e9e4f5') + line('M7 9V7M13 9V7M19 9V7M25 9V7M7 26v-2M13 26v-2M19 26v-2M25 26v-2', O, 2.4),
    sticky: wheel('#ff8fc7', '') + p('M5 24c0 4-1 5-2.500 5M11 28c0 2-1 2.500-1 2.500M22 27.500c0 2 1 3 2 3', null, 2.4) + line('M8.500 9.500a10 10 0 0 1 6-3.400', '#ff8fc7', 2.600),
    studs: wheel('#bfe6ff') + '<path d="' + spokes(12, 12.5, 15.2) + '" ' + st(2.4) + '/>',
    // ---------- gadgets ----------
    suspension: c(16, 23, 7, '#4a4560') + c(16, 23, 2.600, '#e9e4f5', 1.500) + p('M9 4h14', null, 3) + line('M11 6l10 2.500-10 3 10 3-6 2', O, 4.400) + line('M11 6l10 2.500-10 3 10 3-6 2', '#ffb52e', 2),
    straps: r(4, 11, 24, 17, 2, '#d99a52') + p('M9 11v17M23 11v17', null, 5.500) + line('M9 11v17M23 11v17', '#3fa7e0', 2.800) + p('M4 11c6-8 18-8 24 0', null, 2.400) + r(13, 15, 6, 6, 1, '#ffd35a', 1.600),
    catcher: p('M3 14h16c0 9-3 14-8 14S3 23 3 14z', '#fff') + line('M7 15l2 11M15 15l-2 11M4.500 20h13', '#8d88a6', 1.600) + p('M1.500 14h19l9-9', null, 2.600) + c(11, 7, 4.500, '#ffcf3d') + c(22, 20, 3.500, '#ffcf3d', 1.600),
    winch: c(11, 14, 7.5, '#ffb52e') + c(11, 14, 2.6, '#fff') + p('M18 12h7v6a3.500 3.500 0 1 1-4-3.400', null, 2.4),
    wing: p('M3 13c8-5 18-5 26-2l-2 5C19 13.500 11 14 4 17z', '#e8553f') + p('M11 15v10M21 14.500V25', null, 2.6),
    booster: p('M12 5h8l3 13H9z', '#8f8aa5') + p('M10 18h12l-2.500 5L16 30l-3.500-7z', '#ffb52e') + p('M14.500 20h3L16 26z', '#fff2a8', 1),
    floats: r(3, 13, 26, 10, 5, '#ffb52e') + line('M9 13.500v9M16 13.500v9M23 13.500v9', '#fff', 2.4) + line('M2 28c3-2.500 5 0 8 0s5-2.500 8 0 5 0 9-1', '#3fa7e0', 2.200),
    magnet: p('M5 5h7v12a4 4 0 0 0 8 0V5h7v12a11 11 0 0 1-22 0z', '#e8553f') + p('M5 5h7v5H5zM20 5h7v5h-7z', '#fff'),
    spring: p('M8 27h16M8 5h16', null, 3) + line('M10 24l12-4-12-4 12-4-12-4', O, 4.600) + line('M10 24l12-4-12-4 12-4-12-4', '#6fcf6a', 2.200),
    none: line('M9 9l14 14M23 9 9 23', '#a49fb8', 3),
    paint: p('M4 9h18v8H4z', '#e8553f') + p('M22 12h5v7H15v3', null, 2.2) + r(12.5, 22, 5, 8, 1.5, '#ffd35a'),
    wrench: p('M20 4a7 7 0 0 0-6.500 9.500L4 23l5 5 9.500-9.500A7 7 0 0 0 28 12l-4.500 3-5-5z', '#c9c4da'),
    // ---------- cargo ----------
    crate: r(4, 5, 24, 23, 2, '#d99a52') + p('M4 11h24M4 22h24M9 11l14 11', null, 1.8),
    melon: c(16, 16, 12, '#4fae4a') + line('M11 6c-3 6-3 14 0 20M21 6c3 6 3 14 0 20M16 4.500v23', '#2f7a36', 2.200) + c(16, 16, 12),
    cake: p('M4 16h24v11H4z', '#ffd9a0') + p('M4 16c0-5 24-5 24 0 0 3-3 3-4 0-1 4-5 4-6 0-1 3-4 3-5 0-1 4-5 4-6 0-1 2-3 2-3 0z', '#ff8fc7') + p('M16 12V7', null, 2) + c(16, 5, 1.8, '#ffb52e', 1.4),
    aquarium: p('M6 8h20l2 19H4z', '#8fd6f2') + line('M6 13h20', '#fff', 2) + p('M11 20c2-3 6-3 8 0-2 3-6 3-8 0l-3-2.500v5z', '#ff8a3c', 1.6),
    sheep: c(10, 13, 5, '#fff') + c(17, 11, 5.500, '#fff') + c(22, 15, 5, '#fff') + c(14, 18, 6, '#fff') + '<circle cx="16" cy="15" r="6.500" fill="#fff"/>' + r(3, 12, 8, 9, 4, '#4a4560') + p('M12 23v5M20 21v7', null, 2.8),
    balloons: c(11, 10, 6.500, '#e8553f') + c(21, 11, 6.500, '#3fa7e0') + p('M11 16.500 16 28l5-10.500', null, 1.6),
    eggs: p('M8 21c-3-8 3-14 5-14s7 6 5 14z', '#fff6e0') + p('M16 21c-2-7 3-12 5-12s6 6 4 12z', '#ffe6bd') + p('M3 19h26l-3 8H6z', '#d99a52'),
    pipes: r(2, 7, 28, 6, 3, '#8f8aa5') + r(2, 13, 28, 6, 3, '#aaa5bf') + r(2, 19, 28, 6, 3, '#8f8aa5') + c(5, 10, 1.4, O, 1) + c(5, 16, 1.4, O, 1) + c(5, 22, 1.4, O, 1),
    anvil: p('M3 9h26v3c-5 1-8 3-8 7h3v6H8v-6h3c0-3-2-4-4-4.500S3 12 3 9z', '#6d6884'),
    bear: c(9, 9, 4, '#9a6238') + c(23, 9, 4, '#9a6238') + c(16, 17, 11, '#b5794a') + p('M10.500 15h3.500M18 15h3.500', null, 2) + '<ellipse cx="16" cy="21" rx="4.500" ry="3.500" fill="#f0d0a8"/>' + c(16, 19.500, 1.300, O, 1),
    fireworks: p('M12 14h8v14h-8z', '#e8553f') + p('M16 4l6 10H10z', '#ffd35a') + line('M12 19l8-3M12 25l8-3', '#fff', 2),
    lamp: p('M10 9h12l2 14H8z', '#ffe169') + p('M8 23h16v4H8zM11 9l5-5 5 5z', '#8f8aa5') + p('M16 13v7', '#ff8a3c', 3),
    bell: p('M16 4c-7 0-7 8-8 13-.5 3-3 4-3 7h22c0-3-2.500-4-3-7-1-5-1-13-8-13z', '#f0b93a') + c(16, 26.500, 2.800, '#8d6a3a') + line('M12 9c-1 2-1 5-1.500 8', '#ffe9a8', 2),
    drone: c(7, 8, 4, '#c9c4da') + c(25, 8, 4, '#c9c4da') + p('M7 8h18', null, 2.4) + r(9, 11, 14, 12, 4, '#fff') + c(16, 17, 3.500, '#3fa7e0'),
    // ---------- roads and weather ----------
    grass: p('M2 20h28v9H2z', '#a4713f') + p('M2 21c0-6 3-3 4-7 2 4 3 1 5-3 1 4 3 2 5-1 1 4 3 1 5-2 1 5 3 2 5 1 1 5 4 3 4 9-9 4-19 4-28 3z', '#74c14b'),
    dirt: p('M2 16c6-4 9 2 14-1s8-3 14 1v13H2z', '#b98550') + c(9, 23, 1.500, '#8a5c30', 1) + c(18, 21, 2, '#8a5c30', 1) + c(24, 25, 1.500, '#8a5c30', 1),
    rock: p('M2 28 9 11l6 4 5-9 10 22z', '#a49fb8') + line('M9 11l3 8M20 6l2 10', '#6d6884', 2),
    height: line('M5 4H27', '#e8463a', 4) + line('M16 11V27M11.500 15.500L16 11L20.500 15.500M11.500 22.500L16 27L20.500 22.500', '#2b2740', 2.6),
    belly: r(3, 5, 26, 7, 2, '#e8553f') + r(5, 20, 8, 8, 1, '#a5683f') + line('M21 15V28M17.500 18.500L21 15L24.500 18.500M17.500 24.500L21 28L24.500 24.500', '#2b2740', 2.4),
    wheel: c(16, 13, 9, '#4a4560') + c(16, 13, 4, '#f2dcb0') + line('M5 27H6M16 27H17M27 27H28', '#e8463a', 4.5),
    length: line('M4 7V25M28 7V25', '#e8463a', 3) + line('M8 16H24M12 11.500L7.500 16L12 20.500M20 11.500L24.500 16L20 20.500', '#2b2740', 2.6),
    bog: p('M2 20c5-3 8 2 13 0s9-3 15 0v9H2z', '#4d6b3a') + line('M8 20V9M13 20V6M23 20V8', '#8fb347', 2.4) + p('M12 3h2.500v5H12zM22 5h2.500v5H22z', '#8a5430', 1.2) + c(18, 24, 1.8, '#a9c65a', 1),
    mud: p('M2 19c5-3 8 2 13 0s9-3 15 0v10H2z', '#6b4a2f') + c(10, 12, 2.500, '#6b4a2f') + c(20, 9, 2, '#6b4a2f') + c(16, 24, 2, '#8a6442', 1),
    sand: p('M2 24c5-9 10-9 14-3 4-5 9-5 14 2v6H2z', '#ffd98a') + c(9, 25, .8, O, 1) + c(17, 26, .8, O, 1) + c(24, 24, .8, O, 1),
    dust: p('M2 23c4-7 8-7 12-3 4-6 11-6 16 2v7H2z', '#eadfc9') + c(9, 12, 2.600, '#fffaf0') + c(17, 8, 2, '#fffaf0') + c(24, 12, 2.400, '#fffaf0') + c(10, 25, .8, O, 1) + c(21, 25, .8, O, 1),
    snow: p('M2 21c4-5 8-5 11-1 4-6 11-5 17 1v8H2z', '#fff') + line('M16 3v9M12 5l8 5M20 5l-8 5', '#7cc4ec', 2),
    glaze: p('M3 27L24 5l5 3v19z', '#d8f6ff') + line('M12 24L22 13M19 25l6-7', '#5f86e6', 2) + p('M8 3l1.600 4.400L14 9l-4.400 1.600L8 15l-1.600-4.400L2 9l4.400-1.600z', '#fff', 1.400),
    slime: p('M2 12c6-6 9 1 14-1s8-5 14 0v6c-1 5-3 5-4 0-1 9-5 10-6 1-1 5-3 5-4 1-1 10-5 9-6 0-1 5-3 4-4 1-1 3-3 3-4-1z', '#bfe6bd') + c(9, 14, 1.800, '#fff', 1.2) + c(21, 13, 2.200, '#fff', 1.2) + line('M13 9.500c2 0 3-.5 4-1.300', '#fff', 1.800),
    salt: p('M2 15c5-4 8 1 14 0s9-4 14 0v14H2z', '#dc4a58') + line('M6 21c3-2 5 1 8 0M17 24c3-2 5 1 8 0', '#ffd9d2', 2) + p('M5 11l3-5 3 5-3 2zM19 9l3.500-6L26 9l-3.500 2z', '#fff', 1.400),
    ice: p('M4 12h24l-3 15H7z', '#bfe6ff') + line('M10 16l4 6M17 15l5 8', '#fff', 2.400),
    water: p('M2 15c5-4 8 1 14 0s9-4 14 0v14H2z', '#3fa7e0') + line('M6 21c3-2 5 1 8 0M17 24c3-2 5 1 8 0', '#fff', 2),
    metal: r(3, 11, 26, 11, 2, '#b9b5cb') + c(8, 16.500, 1.300, O, 1) + c(16, 16.500, 1.300, O, 1) + c(24, 16.500, 1.300, O, 1),
    lava: p('M2 17c5-4 8 1 14 0s9-4 14 0v12H2z', '#ff6a2b') + line('M6 23c3-2 5 1 8 0M17 25c3-2 5 1 8 0', '#ffe169', 2.200),
    bridge: p('M2 14h28M5 14v12M27 14v12M5 15c6 7 16 7 22 0', null, 2.600) + line('M11 14v5M16 14v6M21 14v5', '#a4713f', 2.400),
    tunnel: p('M2 28V16C2 0 30 0 30 16v12z', '#a49fb8') + p('M8 28v-8a8 8 0 0 1 16 0v8z', '#2b2740'),
    wall: p('M4 29V4h15v13h9v12z', '#a49fb8') + line('M4 11h15M11 4v7M8 11v7M4 18h24M15 18v11', '#6d6884', 1.600),
    sun: c(16, 16, 6.500, '#ffd35a') + line(spokes(8, 10, 14), '#ffb52e', 3),
    fog: line('M4 9h20M8 15h20M3 21h22M9 27h18', '#a9b6c6', 3.400),
    cold: line('M16 3v26M5 9.500l22 13M27 9.500 5 22.500M12 5l4 4 4-4M12 27l4-4 4 4', '#5fb4e6', 2.600),
    night: p('M20 4a12.500 12.500 0 1 0 8 17A11 11 0 0 1 20 4z', '#ffe169'),
    space: c(15, 17, 8, '#d9d4ea') + p('M4 22C-2 28 12 27 22 20S34 6 25 10', null, 2.400) + c(12, 15, 1.800, '#b5aecf', 1) + c(18, 20, 1.500, '#b5aecf', 1) + line('M6 4v5M3.500 6.500h5M27 24v4M25 26h4', '#ffe169', 2),      // no air
    wind: line('M3 11h16a4 4 0 1 0-4-4M3 17h22a4 4 0 1 1-4 4M3 23h10', '#7f9cc0', 2.800),
    // ---------- signs ----------
    go: p('M8 5l18 11L8 27z', '#ffcf3d'),
    gas: p('M10 4h12l3 22a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3z', '#6fcf6a') + p('M12 11h8M11.500 17h9M11 23h10', null, 2.200),
    brake: r(4, 9, 24, 15, 4, '#e8553f') + p('M10 13v7M16 13v7M22 13v7', null, 2.200),
    horn: p('M4 12h7L25 4v23L11 19H4z', '#ffd35a') + p('M8 19l2 8h4l-1.500-7', '#c9c4da') + line('M28.500 11a7 7 0 0 1 0 9', O, 2.400),
    coin: c(16, 16, 12, '#ffcf3d') + c(16, 16, 8, '#ffe07a', 1.500) + p('M13 12h6M13 16h6M16 12v9', null, 1.800),
    energy: p('M18 3 6 18h8l-2 11L25 13h-8z', '#ffd35a'),
    heat: p('M13 5a3 3 0 0 1 6 0v13a7 7 0 1 1-6 0z', '#fff') + c(16, 23.500, 3.500, '#e8553f', 1) + line('M16 12v9', '#e8553f', 3),
    weight: p('M8 11h16l5 17H3z', '#8f8aa5') + c(16, 7.500, 3.500, null, 2.400) + p('M12.500 17l-1 6M12.500 20l4-3M14 20l3 3', null, 0.010),
    balance: p('M16 5v21M9 27h14M4 11l12-3 12 3', null, 2.400) + p('M1.500 18 5 11l3.500 7a3.600 3.600 0 0 1-7 0zM23.500 18 27 11l3.500 7a3.600 3.600 0 0 1-7 0z', '#ffd35a'),
    pull: p('M2 28 28 10v18z', '#74c14b') + p('M6 17 17 8M17 8l-6.500.5M17 8l-2 6', null, 3),
    range: p('M7 28c0-8 18-6 18-14', null, 2.600) + p('M7 28a0 0 0 0 0 0 0M25 14V4l-9 3 9 3', '#e8553f') + c(7, 27, 2.600, '#ffd35a'),
    mail: r(3, 7, 26, 19, 3, '#fff6e0') + p('M4 9l12 9 12-9', null, 2.200) + c(16, 18, 3, '#e8553f', 1.500),
    star: p('M16 2.500l4.200 8.700 9.500 1.300-6.900 6.600 1.700 9.500L16 24l-8.500 4.600 1.700-9.500L2.300 12.500l9.500-1.300z', '#ffcf3d'),
    flag: p('M8 29V4', null, 2.800) + p('M8 5l17 5.500L8 17z', '#e8553f'),
    starOff: p('M16 2.500l4.200 8.700 9.500 1.300-6.900 6.600 1.700 9.500L16 24l-8.500 4.600 1.700-9.500L2.300 12.500l9.500-1.300z', 'rgba(43,39,64,.18)'),
    clock: c(16, 17, 11, '#fff') + p('M16 10v7l5 3M13 3h6', null, 2.400),
    pause: r(7, 6, 6, 20, 1.500, '#fff') + r(19, 6, 6, 20, 1.500, '#fff'),
    book: p('M16 8c-4-3-9-3-13-2v19c4-1 9-1 13 2 4-3 9-3 13-2V6c-4-1-9-1-13 2zM16 8v19', '#fff6e0'),
    map: p('M3 8l9-4 8 4 9-4v20l-9 4-8-4-9 4z', '#bfe08a') + p('M12 4v20M20 8v20', null, 1.800) + line('M6 20c5-7 12 3 19-9', '#e8553f', 2.200),
    hill: p('M2 27C8 27 10 9 17 9s8 18 13 18z', '#74c14b') + p('M17 9V3l7 2.500-7 2.500', '#e8553f', 1.600),
    save: p('M5 4h18l5 5v19H5z', '#3fa7e0') + r(10, 4, 11, 8, 1, '#fff') + r(9, 17, 14, 11, 1, '#fff'),
    undo: p('M11 6 4 13l7 7M5 13h14a7 7 0 0 1 0 14h-5', null, 3.200),
    note: p('M12 24V6l14-3v18', null, 2.600) + c(8.500, 24, 3.800, '#3fa7e0') + c(22.500, 21, 3.800, '#3fa7e0'),
    endless: line('M16 16c-3-5-5-7-8-7a7 7 0 0 0 0 14c3 0 5-2 8-7s5-7 8-7a7 7 0 0 1 0 14c-3 0-5-2-8-7z', O, 5.500) + line('M16 16c-3-5-5-7-8-7a7 7 0 0 0 0 14c3 0 5-2 8-7s5-7 8-7a7 7 0 0 1 0 14c-3 0-5-2-8-7z', '#ffd35a', 2.400),
    lock: r(6, 14, 20, 14, 3, '#c9c4da') + p('M10 14v-4a6 6 0 0 1 12 0v4', null, 2.600),
    // a small machine in the air with its nose up or down, and a pointing hand (the finger tip at 13, 3)
    noseUp: '<g transform="rotate(-28 16 18)">' + p('M4 13h11l2-5h6v5h5v6H4z', '#e8553f') + c(9, 21, 4, '#4a4560') + c(23, 21, 4, '#4a4560') + '</g>' + line('M4 9C5 5 9 3 13 4', O, 2.200),
    noseDown: '<g transform="rotate(28 16 18)">' + p('M4 13h11l2-5h6v5h5v6H4z', '#e8553f') + c(9, 21, 4, '#4a4560') + c(23, 21, 4, '#4a4560') + '</g>' + line('M20 3c4 0 7 3 8 7', O, 2.200),
    hand: p('M10 6a3 3 0 0 1 6 0v9l1-1c1-1 4-.5 4 1.500 1-1 4-.5 4 1.700 1.500-.6 3 .3 3 2V23c0 4-3 7-7 7h-4c-3 0-5-1.500-6.500-4L6 20.500c-1.500-2.600 1.500-4.500 3-2.700L10 19z', '#ffe0bd', 2.200),
    // the handles of the garage
    hLength: p('M3 16l6-6v4h14v-4l6 6-6 6v-4H9v4z', '#fff', 1.800),
    hHeight: p('M16 3l6 6h-4v14h4l-6 6-6-6h4V9h-4z', '#fff', 1.800),
    hWheel: c(16, 16, 10, '#fff') + c(16, 16, 3, O, 1) + p('M23 9l5-5M28 4h-4M28 4v4', null, 2.200)
  };

  function svg(name, size = 24, cls = '') {
    return '<svg class="gl ' + cls + '" viewBox="0 0 32 32" width="' + size + '" height="' + size + '" aria-hidden="true">' + (G[name] || G.none) + '</svg>';
  }
  // an image for a canvas, ready a moment later
  const images = {};
  function image(name) {
    if (!images[name]) {
      images[name] = new Image();
      images[name].src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="96" height="96">' + (G[name] || G.none) + '</svg>');
    }
    return images[name];
  }
  return { svg, image, has: (n) => !!G[n], names: Object.keys(G) };
})();
