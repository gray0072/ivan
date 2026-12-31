'use strict';

// Vesper Drive — the title screen: the bay of Vesper at dusk drawn in SVG by code, the name, Continue / New game, the difficulty, the
// language and the sound. The start buttons take a phone into fullscreen (core/input.js).

(() => {
  // the skyline: towers of the Glass Quarter, the roofs and the dome of the old town, cranes, the bridge, their light on the water
  const picture = (() => {
    const r = Utils.rng(1971), W = 1600, H = 900, SEA = 640;
    let s = '';
    const rect = (x, y, w, h, c, o) => '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + 'h' + w.toFixed(0) + 'v' + h.toFixed(0) + 'h' + (-w).toFixed(0) + 'z" fill="' + c + '"' + (o ? ' opacity="' + o + '"' : '') + '/>';
    const windows = (x, y, w, h, gx, gy, share, colors) => {
      const byColor = {};
      for (let j = y + gy; j < y + h - gy; j += gy) for (let i = x + gx * 0.8; i < x + w - gx * 0.7; i += gx) if (r() < share) { const c = colors[Math.floor(r() * colors.length)]; byColor[c] = (byColor[c] || '') + 'M' + i.toFixed(1) + ' ' + j.toFixed(1) + 'h' + (gx * 0.45).toFixed(1) + 'v' + (gy * 0.42).toFixed(1) + 'h' + (-gx * 0.45).toFixed(1) + 'z'; }
      return Object.keys(byColor).map((c) => '<path d="' + byColor[c] + '" fill="' + c + '"/>').join('');
    };
    // hills far behind, with the lights of the villas
    s += '<path d="M0 640V470c140-60 260-120 420-96 150 22 220-50 380-34 170 18 250 90 420 70 150-18 240-60 380-20v250z" fill="#3b3a74"/>';
    for (let i = 0; i < 60; i++) { const x = r() * W; s += '<circle cx="' + x.toFixed(0) + '" cy="' + (470 + r() * 120).toFixed(0) + '" r="1.800" fill="#ffd9a0" opacity="' + (0.3 + r() * 0.6).toFixed(2) + '"/>'; }
    // the towers, right of the middle
    const towers = [[880, 300, 70], [958, 214, 62], [1028, 330, 84], [1120, 168, 58], [1186, 262, 76], [1270, 356, 90], [1368, 292, 64], [1440, 400, 110], [820, 420, 56]];
    towers.forEach(([x, y, w], i) => {
      const cut = i % 3;
      s += '<path d="M' + x + ' ' + SEA + 'V' + (y + (cut === 1 ? 34 : 0)) + (cut === 1 ? 'L' + (x + w) + ' ' + y : cut === 2 ? 'h' + w * 0.6 + 'v26h' + w * 0.4 : 'h' + w) + 'V' + SEA + 'z" fill="' + ['#1a2754', '#16224a', '#1e2d60'][i % 3] + '"/>';
      s += windows(x, y + 40, w, SEA - y - 50, 11, 15, 0.34, ['#7fd7ea', '#cfe6ff', '#ffcf8a', '#3fd0b4']);
      if (cut === 0) s += '<path d="M' + (x + w / 2) + ' ' + y + 'v-34" stroke="#1a2754" stroke-width="4"/><circle cx="' + (x + w / 2) + '" cy="' + (y - 36) + '" r="3.500" fill="#ff6b5e"/>';
    });
    // the old town to the left: gables and the dome
    for (let x = 20; x < 800;) {
      const w = 44 + r() * 46, h = 70 + r() * 74, y = SEA - h;
      s += '<path d="M' + x.toFixed(0) + ' ' + SEA + 'V' + y.toFixed(0) + 'l' + (w / 2).toFixed(0) + ' ' + (-18 - r() * 22).toFixed(0) + ' ' + (w / 2).toFixed(0) + ' ' + (18 + r() * 10).toFixed(0) + 'V' + SEA + 'z" fill="' + (r() < 0.5 ? '#141e42' : '#182450') + '"/>' + windows(x, y + 6, w, h - 12, 13, 19, 0.5, ['#ffcf8a', '#ffb648', '#ffe3b4']);
      x += w + r() * 8;
    }
    s += '<path d="M430 640V500h16c0-70 108-70 108 0h16v140z" fill="#111a3b"/><path d="M500 448v-46M490 414h20" stroke="#111a3b" stroke-width="5"/>' + windows(436, 516, 128, 100, 21, 40, 0.8, ['#ffcf8a']);
    // two cranes of the harbour
    for (const [x, k] of [[120, 1], [262, 0.8]]) s += '<g transform="translate(' + x + ' 640) scale(' + k + ')" fill="none" stroke="#0f1838" stroke-width="9"><path d="M-26 0L-8-230M26 0L8-230M-20-90h40M-60-230h230M0-230v-46L160-230M0-276L-58-230"/><path d="M128-230v78" stroke-width="3"/></g>';
    // the bridge with its lamps
    s += '<path d="M560 604C760 560 1010 560 1240 604" fill="none" stroke="#0c1431" stroke-width="13"/><path d="M700 640V452M1100 640V452" stroke="#0c1431" stroke-width="12"/><path d="M560 600Q650 560 700 456 900 650 1100 456 1150 560 1240 600" fill="none" stroke="#0c1431" stroke-width="4"/>';
    for (let i = 0; i <= 14; i++) { const t = i / 14, x = 560 + 680 * t, y = 604 - 132 * t * (1 - t) - 12; s += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="3.200" fill="#ffd28a"/>'; }
    // the water with long lights
    s += '<path d="M0 640h1600v260H0z" fill="url(#vdSea)"/>';
    for (let i = 0; i < 150; i++) { const x = r() * W, y = 646 + Math.pow(r(), 1.5) * 240, w = 10 + (y - 640) * 0.35 * (0.5 + r()); s += '<path d="M' + (x - w / 2).toFixed(0) + ' ' + y.toFixed(0) + 'h' + w.toFixed(0) + '" stroke="' + (x > 800 ? ['#7fd7ea', '#3fd0b4', '#cfe6ff'][i % 3] : ['#ffb648', '#ffcf8a', '#ff9a6b'][i % 3]) + '" stroke-width="' + (1.4 + (y - 640) / 110).toFixed(1) + '" opacity="' + (0.16 + r() * 0.4).toFixed(2) + '" stroke-linecap="round"/>'; }
    return '<svg class="bay" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>' +
      '<linearGradient id="vdSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1536"/><stop offset=".26" stop-color="#36397e"/><stop offset=".42" stop-color="#9a5189"/><stop offset=".54" stop-color="#ff9a6b"/></linearGradient>' +
      '<linearGradient id="vdSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a4478"/><stop offset=".3" stop-color="#222b5e"/><stop offset="1" stop-color="#0a1129"/></linearGradient></defs>' +
      '<path d="M0 0h1600v900H0z" fill="url(#vdSky)"/><circle cx="742" cy="404" r="118" fill="#ffb648" opacity=".22"/><circle cx="742" cy="404" r="62" fill="#ffd998"/>' + s +
      '<g class="carA"><path d="M0 0h13" stroke="#fff4d6" stroke-width="3.500" stroke-linecap="round"/></g><g class="carB"><path d="M0 0h13" stroke="#ff6b5e" stroke-width="3.500" stroke-linecap="round"/></g></svg>';
  })();

  function html() {
    const has = Save.hasGame(), d = Save.data;
    return picture + '<div class="shade"></div><div class="titleTop">' + I18N.picker() + '<span class="grow"></span>' + UI.sounds() + RadioUI.button() + '</div>' +
      '<div class="titleMain"><div class="logo"><h1><span>Vesper</span> <span>Drive</span></h1>' + Glyph.pennants(20) + '</div><p class="tag">' + tr('One city. A hundred drivers. One night a year.') + '</p>' +
      '<div class="menu">' + (has ? UI.btn('go', tr('Continue') + ' <small>' + esc(tr('Day {n}', { n: d.day })) + ' · ' + UI.clock(d.hour) + '</small>', { cls: 'go huge', def: true, glyph: 'play' }) + UI.btn('fresh', tr('New game'), { cls: 'big', spend: true })
        : UI.btn('fresh', tr('New game'), { cls: 'go huge', def: true, glyph: 'play' })) + UI.btn('settings', tr('Settings'), { cls: 'big', glyph: 'gear' }) + '</div>' +
      '<div class="level"><span class="cap">' + tr('Difficulty') + '</span>' + UI.difficulty() + '<p class="note">' + UI.DIFF_NOTES()[d.difficulty] + '</p></div></div>';
  }
  UI.define('title', {
    html,
    acts: {
      go() { enterFullscreen(); Flow.play(false); },
      fresh() {
        const go = () => { enterFullscreen(); Flow.play(true); };
        if (Save.hasGame()) UI.confirm(tr('Start again? The game of day {n} will be lost.', { n: Save.data.day }), tr('Start again'), go); else go();
      },
      radio() { RadioUI.turn(); UI.refresh(true); },
      settings() { Flow.settings(); }
    }
  });
})();
