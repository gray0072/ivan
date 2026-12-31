'use strict';

// Vesper Drive — the small drawings of the buttons, the HUD and the minimap: one stroke style on a 24 × 24 field, in the colour of
// the text. Glyph.svg(name, size) is HTML; Glyph.draw(ctx, name, x, y, size, color) puts one on a canvas. Used by every file of ui/.

const Glyph = (() => {
  // s: strokes, f: filled shapes
  const G = {
    pause: { f: 'M7 4.500h3.600v15H7zM13.400 4.500H17v15h-3.600z' },
    play: { f: 'M7 4l13 8-13 8z' },
    gear: { s: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5' },
    camera: { s: 'M3.500 8h4l2-2.500h5L16.500 8h4v11h-17zM12 10.200a3.200 3.200 0 1 0 .01 0' },
    map: { s: 'M3.500 6.500l5.500-2 6 2 5.500-2v13l-5.500 2-6-2-5.500 2zM9 4.500v13M15 6.500v13' },
    rewind: { s: 'M5 5v5h5M5.500 9.500A7.500 7.500 0 1 1 4.500 14' },
    horn: { s: 'M4 10v4h3.500l5 4V6l-5 4zM16 9.500c1.300 1.500 1.300 3.500 0 5M18.500 7c2.700 3 2.700 7 0 10' },
    mute: { s: 'M4 10v4h3.500l5 4V6l-5 4zM16.500 9.500l5 5M21.500 9.500l-5 5' },
    note: { s: 'M9 17.500V6l10-2v11.500M9 17.500a2.500 2.500 0 1 1-2.500-2.500A2.500 2.500 0 0 1 9 17.500zM19 15.500a2.500 2.500 0 1 1-2.500-2.500 2.500 2.500 0 0 1 2.500 2.500z' },
    brake: { s: 'M7.500 4h9l2 15.500h-13zM8.500 8.500h7M8 12h8M7.500 15.500h9' },
    hand: { s: 'M12 5.800a6.200 6.200 0 1 0 .01 0M10.500 15.200V9h2.200a1.900 1.900 0 0 1 0 3.800h-2.200M4.200 5.500a10 10 0 0 0 0 13M19.800 5.500a10 10 0 0 1 0 13' },
    nitro: { f: 'M13.500 2.500L5 13.500h5.500L9 21.500l9-12h-6z' },
    gas: { s: 'M12 20V9M7 13l5-5 5 5M6 4h12' },
    door: { s: 'M6 20V4h12v16M3.500 20h17M14.500 12v1.500' },
    home: { s: 'M4 11l8-6.500L20 11M6 9.500V20h12V9.500M9.500 20v-6h5v6' },
    wrench: { s: 'M14 6.500a4 4 0 0 1 5.500-2.200L16.800 7l.7 1.800 1.800.6 2-2.600a4 4 0 0 1-5.600 4.500L7.500 19.500a2 2 0 0 1-3-3l8.200-8.200A4 4 0 0 1 14 6.500z' },
    paint: { s: 'M4 5h13v5H4zM17 7.500h3V13h-8v3M10.500 16h3v4.500h-3z' },
    flag: { s: 'M6 21V4M6 4.500h12l-3 4 3 4H6' },
    eye: { s: 'M2.500 12c5-7.500 14-7.500 19 0-5 7.500-14 7.500-19 0zM12 9.200a2.800 2.800 0 1 0 .01 0' },
    fuel: { s: 'M5 20V5h8v15M3.500 20h11M5 10h8M13 12h2.500v4.500a1.500 1.500 0 0 0 3 0V9L16 6.500' },
    star: { f: 'M12 3l2.700 5.900 6.300.7-4.700 4.300 1.300 6.300L12 17l-5.600 3.200 1.300-6.300L3 9.600l6.300-.7z' },
    sun: { s: 'M12 8a4 4 0 1 0 .01 0M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400' },
    moon: { s: 'M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z' },
    dusk: { s: 'M3 17h18M7 17a5 5 0 0 1 10 0M12 5v3.500M5 9l2 2M19 9l-2 2M7 20.500h10' },
    tide: { s: 'M3 9c2-2.500 4-2.500 6 0s4 2.500 6 0 4-2.500 6 0M3 15.500c2-2.500 4-2.500 6 0s4 2.500 6 0 4-2.500 6 0' },
    close: { s: 'M6 6l12 12M18 6L6 18' },
    back: { s: 'M20 12H5M11 5.500L4.500 12l6.500 6.500' },
    way: { s: 'M12 20V5M5 11.500l7-7 7 7' },
    next: { s: 'M4 12h15M13 5.500l6.500 6.500-6.500 6.500' },
    check: { s: 'M4.500 12.500L10 18 19.500 6.500' },
    keys: { s: 'M3 7h18v11H3zM6.500 10.500h.01M10.200 10.500h.01M13.800 10.500h.01M17.500 10.500h.01M8 14.500h8' },
    pad: { s: 'M7.500 7h9c4 0 5.500 11 2.500 11-2 0-2.500-3-4.500-3h-5c-2 0-2.500 3-4.500 3C2 18 3.500 7 7.500 7zM8.500 9.500v3M7 11h3M15.500 10h.01M17 12h.01' },
    turn: { s: 'M4 9V5h7M4.500 5.500A9 9 0 0 1 20 11M8 12.500h12.500v7H8zM17.500 16h.01' },
    left: { s: 'M15 5l-7 7 7 7' },
    right: { s: 'M9 5l7 7-7 7' },
    up: { s: 'M5 14l7-7 7 7M5 19.500l7-7 7 7' },
    down: { s: 'M5 10l7 7 7-7' },
    plus: { s: 'M12 5v14M5 12h14' },
    minus: { s: 'M5 12h14' },
    here: { s: 'M12 7a5 5 0 1 0 .01 0M12 2.500V7M12 17v4.500M2.500 12H7M17 12h4.500' },
    pen: { s: 'M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500' },
    box: { s: 'M4 8l8-4 8 4v8.500l-8 4-8-4zM4 8l8 4 8-4M12 12v8.500' },
    swap: { s: 'M4 8.500h14M14 4.500l4 4-4 4M20 15.500H6M10 11.500l-4 4 4 4' },
    loop: { s: 'M7.500 6h9a5.500 5.500 0 0 1 0 12h-9a5.500 5.500 0 0 1 0-12zM8 12h8' },
    slide: { s: 'M4 19C6 11 12 7 20 6M4 12c1.500-3.500 4-5.500 7-6.500M9.500 20c1.500-5 5-8 10.500-9' },
    clock: { s: 'M12 4a8 8 0 1 0 .01 0M12 7.500V12l3.500 2' },
    swords: { s: 'M5 5l11 11M19 5L8 16M13.500 18.500l5-5M10.500 18.500l-5-5M4.500 19.500l2.500-2.500M19.500 19.500L17 17' },
    board: { s: 'M5 20V11h4v9M10 20V5h4v15M15 20v-6h4v6M3 20h18' },
    crown: { f: 'M4 18h16l1-11-5 4-4-6-4 6-5-4z' },
    bulb: { s: 'M9 17c0-2.500-3-4-3-7.500a6 6 0 0 1 12 0C18 13 15 14.500 15 17zM9.500 20.500h5' },
    lock: { s: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3' }
  };
  function svg(name, size = 22) {
    const g = G[name] || G.star;
    return '<svg class="gl" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true">' +
      (g.f ? '<path fill="currentColor" d="' + g.f + '"/>' : '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="' + g.s + '"/>') + '</svg>';
  }
  const paths = {};
  function draw(ctx, name, x, y, size, color) {
    const g = G[name] || G.star, p = paths[name] || (paths[name] = new Path2D(g.f || g.s)), k = size / 24;
    ctx.save();
    ctx.translate(x - size / 2, y - size / 2); ctx.scale(k, k);
    if (g.f) { ctx.fillStyle = color; ctx.fill(p); } else { ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(p); }
    ctx.restore();
  }
  // our harbour pennants: five plain signals of the city, used as the mark of the game and as the edge of its cards
  const PENNANTS = [
    '<path d="M0 0h20v20H0z" fill="#ffb648"/><path d="M0 0h20L0 20z" fill="#0d1730"/>',
    '<path d="M0 0h20v20H0z" fill="#3fd0b4"/><path d="M0 7h20v6H0z" fill="#eaf0fb"/>',
    '<path d="M0 0h20v20H0z" fill="#eaf0fb"/><path d="M10 3l7 7-7 7-7-7z" fill="#0d1730"/>',
    '<path d="M0 0h20v20H0z" fill="#22345f"/><path d="M0 0l10 10L0 20z" fill="#ffb648"/>',
    '<path d="M0 0h20v20H0z" fill="#ffb648"/><path d="M12 0h8v20h-8z" fill="#3fd0b4"/>'
  ];
  const pennant = (i, size = 14) => '<svg class="pn" width="' + size + '" height="' + size + '" viewBox="0 0 20 20" aria-hidden="true">' + PENNANTS[((i % 5) + 5) % 5] + '</svg>';
  const pennants = (size = 14) => '<span class="pennants">' + PENNANTS.map((p, i) => pennant(i, size)).join('') + '</span>';
  return { svg, draw, pennant, pennants, names: Object.keys(G) };
})();
