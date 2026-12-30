'use strict';

// Hill Courier — the portraits of the people who write and talk, as SVG in the style of ui/glyphs.js: a round picture with a
// face made of a few parts. Everybody of STORY.people has one. Used by UI.say, the letters and the failure card.

const Faces = (() => {
  const O = '#2b2740';
  const S = 'stroke="' + O + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
  const p = (d, fill) => '<path d="' + d + '" fill="' + (fill || 'none') + '" ' + S + '/>';
  const head = (skin, y = 34) => '<ellipse cx="32" cy="' + y + '" rx="15" ry="16" fill="' + skin + '" ' + S + '/>';
  const eyes = (y = 32, gap = 6) => '<circle cx="' + (32 - gap) + '" cy="' + y + '" r="2.200" fill="' + O + '"/><circle cx="' + (32 + gap) + '" cy="' + y + '" r="2.200" fill="' + O + '"/>';
  const smile = (y = 40, w = 5) => p('M' + (32 - w) + ' ' + y + 'c' + w * 0.5 + ' ' + w * 0.9 + ' ' + w * 1.5 + ' ' + w * 0.9 + ' ' + w * 2 + ' 0');
  const nose = '<path d="M31 34c-2 3 0 5 3 4" fill="none" ' + S + '/>';
  const body = (color) => p('M10 66c0-12 9-16 22-16s22 4 22 16z', color);
  const cheeks = '<circle cx="22" cy="39" r="3" fill="#f59a86" opacity=".6"/><circle cx="42" cy="39" r="3" fill="#f59a86" opacity=".6"/>';

  const F = {
    otto: body('#3f6fc4') + head('#f3c9a2') + p('M17 27c0-14 30-14 30 0l3 1c0 3-36 3-36 0z', '#3f6fc4') + p('M27 18h10v5H27z', '#ffd35a') + eyes(32) + nose +
      p('M32 40c-5-3-11-1-13 4 5 2 10 1 13-2 3 3 8 4 13 2-2-5-8-7-13-4z', '#fff'),
    greta: body('#e07b39') + p('M16 34c-3-20 35-20 32 0l3 9c-10 4-28 4-38 0z', '#b5452c') + head('#f6d0ac') + p('M17 28c4-8 26-8 30 0-10-3-20-3-30 0z', '#e8553f') + eyes(33) + cheeks + smile(40, 6) + p('M41 44l6-2', '#4a4560'),
    skydrop: p('M8 22h48', null) + '<ellipse cx="11" cy="20" rx="9" ry="3" fill="#c9c4da" ' + S + '/><ellipse cx="53" cy="20" rx="9" ry="3" fill="#c9c4da" ' + S + '/>' +
      '<rect x="15" y="22" width="34" height="27" rx="11" fill="#fff" ' + S + '/><rect x="20" y="28" width="24" height="13" rx="6" fill="#2b2740"/><path d="M25 35c1-3 4-3 5 0M34 35c1-3 4-3 5 0" fill="none" stroke="#6fe0ff" stroke-width="2.400" stroke-linecap="round"/>' + p('M24 49v6M40 49v6'),
    berta: body('#f58bbf') + head('#f6d0ac') + p('M18 24c-8-4-3-15 5-12 3-7 15-7 18 0 8-3 13 8 5 12l-1 5H19z', '#fff') + eyes(34) + cheeks + smile(41, 6),
    pip: body('#4fae4a') + head('#eebf95') + p('M22 22V6h20v16M15 23h34', '#2f3a34') + eyes(33) + '<circle cx="38" cy="33" r="5.500" fill="none" ' + S + '/>' + nose + p('M24 43c5 3 11 3 16 0'),
    twins: body('#c08a3e') + '<g transform="translate(-13 4) scale(.92)">' + head('#f3c9a2') + p('M18 28c-2-14 30-14 28 0-6-5-22-5-28 0z', '#8a5c30') + eyes(33, 5) + smile(40, 5) + '</g><g transform="translate(18 4) scale(.92)">' + head('#f3c9a2') + p('M18 28c-2-14 30-14 28 0-6-5-22-5-28 0z', '#e0a23c') + eyes(33, 5) + smile(40, 5) + '</g>',
    agatha: body('#8e63c9') + p('M25 16a7 7 0 1 1 14 0z', '#e6e3f0') + p('M16 34c-4-24 36-24 32 0z', '#e6e3f0') + head('#f6d6bd', 36) + p('M17 32c5-9 25-9 30 0-9-4-21-4-30 0z', '#e6e3f0') + '<circle cx="25" cy="36" r="5" fill="#fff" ' + S + '/><circle cx="39" cy="36" r="5" fill="#fff" ' + S + '/>' + '<circle cx="25" cy="36" r="1.800" fill="' + O + '"/><circle cx="39" cy="36" r="1.800" fill="' + O + '"/>' + smile(45, 4),
    bruno: body('#8a6b4d') + head('#d9a47a') + p('M17 36c0 22 30 22 30 0-3 6-8 5-10 3-3-2-7-2-10 0-2 2-7 3-10-3z', '#6b4a2f') + eyes(31) + p('M16 27c0-12 32-12 32 0z', '#4fae4a') + p('M22 27.500h20')
  };
  // ---------- hair, hats and what lies on a face: the people of the other regions are put together from them ----------
  const long = (c) => p('M16 32c-4-24 36-24 32 0l3 16c-12 5-26 5-38 0z', c), fringe = (c) => p('M17 28c5-10 25-10 30 0-9-4-21-4-30 0z', c), short = (c) => p('M17 29c-3-15 33-15 30 0-6-6-24-6-30 0z', c);
  const curls = (c) => [[17, 27], [20, 18], [28, 13], [37, 13], [44, 18], [47, 27]].map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="6.500" fill="' + c + '" ' + S + '/>').join('');
  const brim = (c, w = 21) => p('M' + (32 - w) + ' 25c8 4 ' + (2 * w - 16) + ' 4 ' + 2 * w + ' 0-5-3-9-3-11-3H' + (43 - w) + 'c-2 0-6 0-11 3z', c), dome = (c) => p('M18 25c0-20 28-20 28 0z', c);
  const beard = (c) => p('M17 37c0 22 30 22 30 0-4 5-8 4-10 3-3-2-7-2-10 0-2 1-6 2-10-3z', c), tash = (c) => p('M32 40c-4-2-9-1-11 3 4 2 9 1 11-1 2 2 7 3 11 1-2-4-7-5-11-3z', c);
  const specs = () => '<circle cx="25" cy="33" r="5.500" fill="rgba(255,255,255,.6)" ' + S + '/><circle cx="39" cy="33" r="5.500" fill="rgba(255,255,255,.6)" ' + S + '/>', o = () => '<circle cx="32" cy="42" r="3" fill="#8c2f3a" ' + S + '/>';
  const braids = (c) => p('M17 30c-6 5-7 14-4 21 4 0 6-3 6-8zM47 30c6 5 7 14 4 21-4 0-6-3-6-8z', c), cook = () => p('M20 25c-9-3-4-15 4-12 2-7 14-7 16 0 8-3 13 9 4 12z', '#fff');
  Object.assign(F, {
    pola: body('#e8b23c') + long('#6b3f2a') + head('#f3c9a2') + fringe('#6b3f2a') + eyes(33) + cheeks + smile(41, 6) + p('M14 27c4-19 32-19 36 0-9-5-27-5-36 0z', '#4aa3a0'),
    ugo: body('#6d86a8') + head('#eebf95') + eyes(31) + nose + tash('#5a3a28') + p('M17 26c0-14 30-14 30 0z', '#c0563a') + p('M44 26h10', '#c0563a'),
    hilda: body('#fff') + head('#f6c9a8') + cook() + eyes(33) + cheeks + smile(41, 7) + p('M44 34c3 2 3 6 1 9', '#d98b3e'),
    ole: body('#8a9a5a') + head('#f1c49b') + short('#e0b04c') + p('M22 32c2 2 5 2 7 0M35 32c2 2 5 2 7 0') + smile(41, 4) + dome('#c9b98a') + brim('#c9b98a', 23) + p('M44 44l10-6', '#7fae5a'),
    rosa: body('#e2a03c') + long('#3a2a3c') + head('#d9a47a') + eyes(33) + smile(41, 6) + dome('#ffcf3d') + brim('#ffcf3d', 17) + '<circle cx="32" cy="16" r="4.500" fill="#fffbe0" ' + S + '/>',
    omar: body('#f4e6c8') + head('#b87a4c') + eyes(32) + beard('#2f2432') + smile(41, 4) + p('M15 27c-2-22 36-22 34 0-8-6-26-6-34 0z', '#fff') + p('M17 25c9-5 21-5 30 0', '#e2503f'),
    ella: body('#6b7fd0') + long('#e8893c') + head('#f8d8b8') + fringe('#e8893c') + eyes(33) + cheeks + smile(41, 6) + p('M22 16c4-3 16-3 20 0', '#6b7fd0'),
    nino: body('#5bb0e0') + head('#e6b088', 36) + short('#2f2432') + eyes(35, 6) + cheeks + smile(42, 7) + p('M24 18 32 2l8 16c-5 2-11 2-16 0z', '#ff8fb8') + '<circle cx="32" cy="3" r="3" fill="#ffcf3d" ' + S + '/>',
    hanna: body('#5a4a4a') + head('#c98e66') + short('#2b2740') + eyes(33) + smile(41, 6) + p('M16 26c4-5 28-5 32 0l-1 4c-9-4-21-4-30 0z', '#d0453a') + '<path d="M22 40l5 2M44 38l-4 3" ' + S + '/>',
    lars: body('#fff') + head('#f3c9a2') + cook() + eyes(32) + nose + tash('#c98a3e'),
    frida: body('#7cc0e0') + long('#f3dc92') + head('#f8d8b8') + fringe('#f3dc92') + eyes(33) + specs() + smile(43, 4) + p('M15 25c2-18 32-18 34 0-10-4-24-4-34 0z', '#fff') + '<circle cx="32" cy="8" r="4.500" fill="#7cc0e0" ' + S + '/>',
    nils: body('#4f7fa0') + head('#eebf95') + eyes(32) + nose + beard('#b9b2c4') + smile(42, 3) + p('M17 27c-1-20 31-20 30 0z', '#e2843c') + p('M15 27h34', '#e2843c'),
    dora: body('#3f8a4a') + long('#8a4a2c') + head('#e6b088') + eyes(33) + cheeks + smile(41, 5) + dome('#5a7a3a') + brim('#5a7a3a', 21) + p('M42 20c3-6 7-8 10-8-1 4-4 8-8 9z', '#fff'),
    karla: body('#d0503f') + braids('#f0c04a') + head('#f6d0ac') + fringe('#f0c04a') + eyes(34) + cheeks + smile(42, 7) + '<rect x="18" y="19" width="28" height="9" rx="4.500" fill="#6fd0f0" ' + S + '/>',
    zita: body('#5b4a8a') + curls('#a7a0b8') + head('#f1c9a8') + eyes(33) + specs() + smile(43, 5) + p('M40 12c5-7 9-5 9 0 3-4 8-3 7 2-5-1-10 2-16-2z', '#3a2f52'),
    bubble: body('#fff') + head('#f3b99a', 35) + eyes(33) + cheeks + tash('#7a4a2c') + p('M16 27c0-17 32-17 32 0-9-3-23-3-32 0z', '#3fb0b8') + '<circle cx="51" cy="14" r="4" fill="#d8f6ff" ' + S + '/><circle cx="44" cy="7" r="2.500" fill="#d8f6ff" ' + S + '/>',
    bimbam: body('#e8553f') + '<g transform="translate(-13 4) scale(.92)">' + head('#f3c9a2') + p('M18 26 21 13l5 6 5-9 5 9 6-6 3 13c-8-5-19-5-27 0z', '#3a2f3c') + eyes(33, 5) + smile(40, 5) + '</g><g transform="translate(18 4) scale(.92)">' + head('#f3c9a2') + p('M18 26 21 13l5 6 5-9 5 9 6-6 3 13c-8-5-19-5-27 0z', '#e8553f') + eyes(33, 5) + o() + '</g>',
    tessa: body('#4a3a52') + long('#2b2740') + head('#d9a47a') + fringe('#2b2740') + p('M23 33c2 2 4 2 6 0M36 32h6') + smile(42, 4) + p('M15 26c2-19 32-19 34 0-10-4-24-4-34 0z', '#b5583a') + '<circle cx="50" cy="48" r="6" fill="#ffd94a" ' + S + '/>',
    lotta: body('#6aa84f') + p('M38 12c10-6 16 0 12 8z', '#c0702c') + head('#f6d6bd') + p('M17 29c0-20 30-20 30 0-7-8-22-8-30 0z', '#c0702c') + eyes(33) + specs() + smile(43, 5),
    igor: body('#ff8f2c') + p('M24 50v16M40 50v16', '#ffe36a') + head('#e6b088') + eyes(32) + nose + beard('#8a5a3c') + smile(42, 4) + dome('#fff') + brim('#fff', 17),
    gerda: body('#7b6aa8') + p('M25 15a7 7 0 1 1 14 0z', '#8a5c30') + head('#f1c9a8') + fringe('#8a5c30') + eyes(33) + cheeks + smile(41, 5) + p('M13 34c0-28 38-28 38 0', null) + '<rect x="9" y="31" width="8" height="12" rx="4" fill="#e2503f" ' + S + '/><rect x="47" y="31" width="8" height="12" rx="4" fill="#e2503f" ' + S + '/>',
    selma: body('#e9a93a') + long('#e6e3f0') + head('#f3c9a2') + p('M23 33c2-3 5-3 7 0M35 33c2-3 5-3 7 0') + cheeks + smile(40, 6) + p('M14 27c3-20 33-20 36 0-10-5-26-5-36 0z', '#ffcf3d') + p('M11 27c10-6 32-6 42 0', null),
    stella: p('M10 66c0-14 9-16 22-16s22 2 22 16z', '#e6e3f0') + '<circle cx="32" cy="32" r="21" fill="#cfe9ff" ' + S + '/>' + head('#b9a2e0', 35) + p('M24 21c-2-6-5-8-8-8M40 21c2-6 5-8 8-8') + eyes(34, 7) + smile(42, 5) + p('M18 20c4-6 9-8 14-8', null)
  });
  function svg(who, size = 48) {
    const color = (STORY.people[who] || {}).color || '#999';
    return '<svg class="face" viewBox="0 0 64 64" width="' + size + '" height="' + size + '" aria-hidden="true"><defs><clipPath id="fc-' + who + '"><circle cx="32" cy="32" r="30"/></clipPath></defs>' +
      '<circle cx="32" cy="32" r="30" fill="' + color + '" opacity=".35"/><g clip-path="url(#fc-' + who + ')">' + (F[who] || '') + '</g><circle cx="32" cy="32" r="30" fill="none" ' + S + '/></svg>';
  }
  return { svg };
})();
