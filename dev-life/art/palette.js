'use strict';

// Dev Life — art/palette.js: the colours of the game's look (spec/screens.md › Look and style): one palette per
// time of day, blended by the clock and stretched by the season's day length (a short winter day, a long summer
// one), plus the fixed swatches the puppets and the rooms are painted with (skin, hair, clothes, wood, fabric).
// Warm and muted — a calm "lo-fi study" mood: soft morning pinks, a honey evening, a deep blue night that the desk
// lamp warms and the monitor cools. Purely visual constants live here (AGENTS.md › Game constants). Used by
// render/scene.js and every art/ file. Owner: session 1 · track B (look frame). Contract: spec/contracts.md › Drawing.
//
//   Palette.at(hourF, season) → { sky, skyLow, wall, wallShade, floor, ink, light, lamp, glow, night, sun, sunUp,
//                                 golden, morning }   colours as '#rrggbb'; night 0..1 (1 = deep night); sun 0..1
//                                 the daylight; sunUp 0..1 how far along its arc the sun is; golden 0..1 near
//                                 sunrise / sunset; morning: before noon
//   Palette.mix(a, b, t) → '#rrggbb'          Palette.shade(c, k) → lighter (k > 0) / darker (k < 0)
//   Palette.rgba(c, alpha) → 'rgba(…)'        Palette.daylight(season) → { rise, set } (clock hours)
//   Palette.SKIN[0..4], HAIR[0..5], CLOTHES[kind], TOPS, WOOD, FABRIC, METAL — the swatches

const Palette = (() => {
  // ---------- colour arithmetic ----------
  const parsed = {};
  function rgb(c) {
    let v = parsed[c];
    if (v) return v;
    const h = c.charAt(0) === '#' ? c.slice(1) : c;
    const n = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
    v = parsed[c] = [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
    return v;
  }
  const hex2 = (x) => { const v = Math.max(0, Math.min(255, Math.round(x))); return (v < 16 ? '0' : '') + v.toString(16); };
  const hex = (r, g, b) => '#' + hex2(r) + hex2(g) + hex2(b);
  function mix(a, b, t) {
    if (!(t > 0)) return a;
    if (t >= 1) return b;
    const p = rgb(a), q = rgb(b);
    return hex(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t);
  }
  // k in -1..1: towards black or towards white
  const shade = (c, k) => (k >= 0 ? mix(c, '#ffffff', k) : mix(c, '#000000', -k));
  const rgba = (c, a) => { const p = rgb(c); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')'; };
  const smooth = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

  // ---------- the day's keyframes ----------
  // Each at a "solar hour" p: the clock remapped so sunrise is always p 6 and sunset p 18 (see phase()).
  //   sky / skyLow  the window's sky, top and horizon
  //   light         the ambient light the room is multiplied by (white = as painted)
  //   ink           outlines and the darkest shadows
  const KEYS = [
    { p: 0,    sky: '#0f1630', skyLow: '#1f2a4e', light: '#424b7b', ink: '#141826' },
    { p: 4.6,  sky: '#141c3a', skyLow: '#2a3359', light: '#465080', ink: '#141826' },
    { p: 5.5,  sky: '#2c3463', skyLow: '#8d6f8f', light: '#625f8a', ink: '#1a1c2a' },   // dawn
    { p: 6.4,  sky: '#6f86b8', skyLow: '#f2b49a', light: '#dcbcae', ink: '#2a2530' },   // sunrise: pink and peach
    { p: 7.6,  sky: '#8fb2dc', skyLow: '#f6d7b8', light: '#f6e6d2', ink: '#2e2a30' },   // morning
    { p: 10,   sky: '#86b6e6', skyLow: '#d6e8f3', light: '#fbf6ee', ink: '#2f2c30' },
    { p: 14,   sky: '#7fb0e2', skyLow: '#dcebf2', light: '#fffaf2', ink: '#2f2c30' },   // day
    { p: 16.4, sky: '#88a9d6', skyLow: '#f3dcb0', light: '#fbecd4', ink: '#30292a' },   // afternoon
    { p: 17.6, sky: '#7a86c0', skyLow: '#f5a96e', light: '#efc092', ink: '#2e2426' },   // golden hour
    { p: 18.5, sky: '#4f4f8e', skyLow: '#e0806a', light: '#b08497', ink: '#24202a' },   // sunset
    { p: 19.4, sky: '#2a2f62', skyLow: '#6a5480', light: '#58547f', ink: '#1a1b28' },   // dusk
    { p: 20.4, sky: '#161e40', skyLow: '#2d3560', light: '#474f80', ink: '#151927' },
    { p: 24,   sky: '#0f1630', skyLow: '#1f2a4e', light: '#424b7b', ink: '#141826' }
  ];
  // the room as painted (in white light), tinted a little by the season
  const ROOM = { wall: '#e9dcc6', wallShade: '#d4c3a8', floor: '#b98a5e' };
  const SEASON_TINT = { winter: '#dfe6f2', spring: '#f3f0dc', summer: '#fff4dc', autumn: '#f6e2c8' };
  // sunrise and sunset by season (a northern city, softened so a morning is still a morning)
  const DAY = { winter: { rise: 8.4, set: 15.6 }, spring: { rise: 5.8, set: 19.6 }, summer: { rise: 4.4, set: 21.6 }, autumn: { rise: 7.2, set: 18.2 } };
  const LAMP = '#ffc477', LAMP_DAY = '#ffd9a0';     // the warm lamp (night / day)
  const GLOW = '#8fc8ff', GLOW_DAY = '#cfe6ff';     // the monitor's cool glow (night / day)

  function daylight(season) { return DAY[season] || DAY.spring; }
  // the clock hour → the solar hour p (sunrise → 6, sunset → 18, midnight stays 0 / 24)
  function phase(h, season) {
    const d = daylight(season);
    const x = ((h % 24) + 24) % 24;
    if (x < d.rise) return (x / d.rise) * 6;
    if (x < d.set) return 6 + ((x - d.rise) / (d.set - d.rise)) * 12;
    return 18 + ((x - d.set) / (24 - d.set)) * 6;
  }
  function keyAt(p, field) {
    for (let i = 1; i < KEYS.length; i++) {
      const a = KEYS[i - 1], b = KEYS[i];
      if (p <= b.p) return mix(a[field], b[field], smooth((p - a.p) / (b.p - a.p)));
    }
    return KEYS[KEYS.length - 1][field];
  }

  const memo = {};
  let memoSize = 0;
  // the palette at a clock hour (0..24, fractional) and a season; cached by the game minute
  function at(hourF, season) {
    const s = DAY[season] ? season : 'spring';
    const h = ((hourF % 24) + 24) % 24;
    const key = s + Math.round(h * 60);
    if (memo[key]) return memo[key];
    const p = phase(h, s);
    const sun = smooth((p - 5.2) / 1.6) * (1 - smooth((p - 17.6) / 1.6));   // daylight 0..1
    const sunUp = Math.max(0, Math.min(1, (p - 6) / 12));
    const golden = Math.max(0, 1 - Math.min(Math.abs(p - 6.3), Math.abs(p - 17.9)) / 1.4);
    const tint = SEASON_TINT[s];
    const winter = s === 'winter';
    const r = {
      sky: winter ? mix(keyAt(p, 'sky'), '#a9b8cc', 0.35 * sun) : keyAt(p, 'sky'),
      skyLow: winter ? mix(keyAt(p, 'skyLow'), '#dfe4ea', 0.3 * sun) : keyAt(p, 'skyLow'),
      wall: mix(ROOM.wall, tint, 0.18),
      wallShade: mix(ROOM.wallShade, tint, 0.12),
      floor: ROOM.floor,
      ink: keyAt(p, 'ink'),
      light: mix(keyAt(p, 'light'), mix('#ffffff', tint, 0.6), 0.25 * sun),
      lamp: mix(LAMP_DAY, LAMP, 1 - sun),
      glow: mix(GLOW_DAY, GLOW, 1 - sun),
      night: 1 - sun, sun, sunUp, golden,
      morning: h < 12
    };
    if (++memoSize > 4000) { for (const k in memo) delete memo[k]; memoSize = 1; }
    memo[key] = r;
    return r;
  }

  // ---------- swatches ----------
  // skin tones 0..4 (light → deep), each { base, shade, blush }
  const SKIN = [
    { base: '#f6dcc6', shade: '#e3bea3', blush: '#efb3a3' },
    { base: '#eec7a4', shade: '#d6a882', blush: '#e5a38c' },
    { base: '#d9a77c', shade: '#bd8a60', blush: '#d18a70' },
    { base: '#a8714c', shade: '#8a5a3a', blush: '#a8604a' },
    { base: '#6f4a33', shade: '#583826', blush: '#7a4a38' }
  ];
  // hair colours 0..5: black, dark brown, brown, dark blond, blond, auburn
  const HAIR = ['#24201f', '#4a3226', '#6e4a32', '#9a7650', '#d6b57a', '#9c4a2c'];
  const GREY_HAIR = '#bdbab6';
  // clothes by kind: { top, top2 (a stripe, a hood's lining, a tie), bottom, shoes }
  const CLOTHES = {
    hoodie:  { top: '#5f7fa8', top2: '#4d6b91', bottom: '#3d4a63', shoes: '#e9e4da' },
    shirt:   { top: '#e8eef3', top2: '#9fb4c8', bottom: '#4a5266', shoes: '#4a3a30' },
    sweats:  { top: '#c9c3b8', top2: '#aaa398', bottom: '#7d8088', shoes: '#5c6370' },
    suit:    { top: '#2f3646', top2: '#9c4a4a', bottom: '#2f3646', shoes: '#1f1a18' },
    pyjamas: { top: '#9fb6da', top2: '#e9f0fa', bottom: '#9fb6da', shoes: '#9fb6da' },
    sport:   { top: '#e5704f', top2: '#f3f0ea', bottom: '#2f3646', shoes: '#f3f0ea' },
    coat:    { top: '#7a5a46', top2: '#c84f43', bottom: '#3d4a63', shoes: '#3a2f2a' }
  };
  // tops for variety (people other than the hero: Max's green hoodie is TOPS[1])
  const TOPS = ['#5f7fa8', '#6b9a7a', '#b5674f', '#8a72a8', '#c79a4a', '#4f8a96', '#9a5a6a'];
  const WOOD = { light: '#d6ad7e', mid: '#b48555', dark: '#8a6040', edge: '#6e4a31' };
  const FABRIC = { blanket: '#6f8fba', blanket2: '#d58a6c', sheet: '#f1ece2', pillow: '#f7f3ea', rug: '#b0564a', curtain: '#c9785a' };
  const METAL = { light: '#c8ccd2', mid: '#8e949c', dark: '#4b5058' };

  return { at, mix, shade, rgba, daylight, phase, rgb, SKIN, HAIR, GREY_HAIR, CLOTHES, TOPS, WOOD, FABRIC, METAL };
})();
