'use strict';

// Vesper Drive — the nine people of the city (spec/world.md) and their portraits, drawn in SVG by code: flat shapes, the light of a
// street lamp from the right, a plain colour of the person behind. Faces.svg(id, size, mood) with mood 'calm' | 'glad' | 'cross'.
// PEOPLE holds the names and what they do. Used by ui/dialog.js and later by the Board, the race cards and the story.

const PEOPLE = {
  mira: { name: 'Mira Solberg', role: 'Viggo\'s last apprentice', color: '#ffb648' },
  noor: { name: 'Noor Adair', role: 'number 1 of the Board', color: '#c9d4ee' },
  iris: { name: 'Iris Vane', role: 'leader of the Glass Quarter', color: '#7fb4ff' },
  tomas: { name: 'Tomas Quill', role: 'leader of Old Vesper', color: '#e0a06a' },
  juno: { name: 'Juno Kask', role: 'leader of Tern Harbour', color: '#3fd0b4' },
  elio: { name: 'Elio Marsh', role: 'leader of Lantern Hills', color: '#a8c66c' },
  berta: { name: 'Berta Flint', role: 'leader of the Ironworks', color: '#f0805a' },
  sunny: { name: 'Sunny Rask', role: 'leader of the Amber Coast', color: '#ffd76a' },
  pelle: { name: 'Pelle', role: 'the voice of Dusk FM', color: '#b79bf0' }
};

const Faces = (() => {
  const INK = '#141c33';
  let uid = 0;
  const P = (d, fill, more = '') => '<path d="' + d + '" fill="' + fill + '" ' + more + '/>';
  const L = (d, c, w = 2.5) => '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const E = (x, y, rx, ry, fill, more = '') => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '" ' + more + '/>';

  // the head: w half width, top, chin; jaw 0 (round) … 1 (square)
  function head(f) {
    const w = f.w, t = 34, c = f.chin, j = 8 + f.jaw * 12;
    return P('M' + (60 - w) + ' 56C' + (60 - w) + ' ' + (t - 6) + ' ' + (60 + w) + ' ' + (t - 6) + ' ' + (60 + w) + ' 56C' + (60 + w) + ' ' + (c - 14) + ' ' + (60 + j + 4) + ' ' + c + ' 60 ' + c +
      'C' + (60 - j - 4) + ' ' + c + ' ' + (60 - w) + ' ' + (c - 14) + ' ' + (60 - w) + ' 56z', f.skin);
  }
  const shade = (f) => P('M' + (60 - f.w) + ' 54C' + (60 - f.w) + ' ' + (f.chin - 14) + ' ' + (60 - 12) + ' ' + f.chin + ' 60 ' + f.chin + 'C50 ' + (f.chin - 6) + ' 47 74 48 58z', f.dark, 'opacity=".45"');
  const ears = (f) => E(60 - f.w, 62, 4, 7, f.dark) + E(60 + f.w, 62, 4, 7, f.skin);
  const neck = (f) => P('M49 ' + (f.chin - 14) + 'h22v22H49z', f.dark);

  function eyes(f, mood) {
    const y = f.eyeY || 61, g = f.gap || 11, open = mood === 'glad' ? 0.55 : mood === 'cross' ? 0.72 : f.lid || 0.9;
    let s = '';
    for (const x of [60 - g, 60 + g]) {
      s += E(x, y, 5.4, 4.6 * open, '#f7f4ee') + E(x + 0.6, y + 0.2, 2.7, Math.min(2.9, 4.4 * open), f.iris || '#3a2c22') + E(x + 1.6, y - 1, 0.9, 0.9, '#fff');
      s += L('M' + (x - 6) + ' ' + (y - 4.2 * open + 1) + 'q6 ' + (-3.4 * open) + ' 12 0', INK, f.lash ? 2.6 : 1.8);
    }
    const b = f.brow || f.hair, up = mood === 'glad' ? -2 : 0, inn = mood === 'cross' ? 4 : 0, w = f.browW || 3, by = y - 11 + up;
    return s + L('M' + (60 - g - 7) + ' ' + (by + 1) + 'q6 -4 13 ' + inn, b, w) + L('M' + (60 + g + 7) + ' ' + (by + 1) + 'q-6 -4 -13 ' + inn, b, w);
  }
  const nose = (f) => L(f.nose || 'M61 62c3 5 4 8 0 9', f.deep, 2.2);
  function mouth(f, mood) {
    const y = f.mouthY || 80, c = f.lip || f.deep;
    if (mood === 'glad') return P('M50 ' + (y - 2) + 'q10 3 20 0q-2 10 -10 10t-10 -10z', '#5b2230') + P('M52 ' + (y - 1.2) + 'q8 2.200 16 0l-1 3q-7 1.600 -14 0z', '#fff');
    if (mood === 'cross') return L('M52 ' + (y + 2) + 'q8 -4 16 0', c, 2.8);
    return L(f.smile || 'M51 ' + y + 'q9 5 18 -1', c, 2.8);
  }
  const coat = (c, d, collar) => P('M12 124c2-22 18-28 34-31l14 9 14-9c16 3 32 9 34 31z', c) + P('M12 124c2-22 18-28 34-31l4 3c-8 8-12 18-13 28z', d) + (collar || '');

  // hair behind the head (b) and in front (h), then what is worn (x)
  const F = {
    // rolled sleeves, a pencil in the knot of copper hair, a trace of oil
    mira: { skin: '#f0c19c', dark: '#cf9873', deep: '#a86a4b', hair: '#b5552e', iris: '#3b6b4d', w: 22, chin: 96, jaw: 0.2, lash: 1,
      b: () => E(66, 25, 13, 11, '#8f3f20') + L('M50 14L84 34', '#ffd76a', 4) + L('M84 34l4 2.400', '#141c33', 4),
      h: () => P('M36 60C32 26 88 24 84 60 82 48 74 42 64 42 54 50 44 48 40 50 38 54 37 57 36 60z', '#b5552e') + L('M44 45c8 0 16-3 22-9', '#d97a48', 2.4),
      c: () => coat('#33507e', '#26406a', P('M46 93l14 9-8 10-12-15zM74 93l-14 9 8 10 12-15z', '#4a6da3')) + P('M52 100l8 6 8-6 4 24H48z', '#eaf0fb'),
      x: () => L('M75 74l6-3M77 78l4-2', '#5c4a45', 2.6) },
    // silver streak, high collar, very still
    noor: { skin: '#b98058', dark: '#935f3d', deep: '#6d412a', hair: '#1b1c2b', iris: '#2a2320', w: 21, chin: 98, jaw: 0.15, lash: 1, lid: 0.78, lip: '#8c3f3f', smile: 'M52 81q9 2.500 17 -1',
      b: () => P('M32 100C24 30 96 30 88 100z', '#12131f'),
      h: () => P('M37 66C32 26 88 26 83 66 82 50 74 42 58 40 46 44 40 52 37 66z', '#1b1c2b') + P('M58 32c10 1 20 8 24 22-6-8-14-13-26-14z', '#d5dcef'),
      c: () => coat('#e4e9f5', '#b9c3dc', P('M42 90l18 14-6 8-18-14zM78 90l-18 14 6 8 18-14z', '#fff')) + P('M54 106h12l4 18H50z', '#1b2442'),
      x: () => E(39, 73, 2.2, 2.2, '#ffd76a') + E(81, 73, 2.2, 2.2, '#ffd76a') },
    // a sharp pale bob, thin glasses, everything straight
    iris: { skin: '#f3d3c0', dark: '#d3a994', deep: '#a9746a', hair: '#dfe6f5', brow: '#8f9cba', iris: '#3f79c9', w: 20, chin: 96, jaw: 0.1, lid: 0.8, lip: '#b0506a', smile: 'M53 80h14',
      b: () => P('M34 84V48c0-26 52-26 52 0v36l-8 2H42z', '#b7c3de'),
      h: () => P('M34 80V46c2-24 50-24 52 0v34l-7-2c1-12 1-22-2-29H43c-3 7-3 17-2 29z', '#dfe6f5') + P('M40 50h40v5H40z', '#eef3ff'),
      c: () => coat('#1f3c74', '#152b57', P('M48 92l12 18 12-18 5 3-17 29-17-29z', '#7fb4ff')),
      x: () => '<g fill="rgba(127,180,255,.22)" stroke="#24345c" stroke-width="2"><path d="M41 55h16v11H45z"/><path d="M63 55h16l-4 11H63z"/></g>' + L('M57 58h6', '#24345c', 2) },
    // a flat cap, a big moustache, reading the street like a book
    tomas: { skin: '#e8b48f', dark: '#c58a66', deep: '#96593c', hair: '#6d6a72', browW: 4.4, iris: '#5b4632', w: 23, chin: 97, jaw: 0.55, mouthY: 85, lid: 0.8, nose: 'M61 60c5 7 6 11 -1 12',
      b: () => '',
      h: () => P('M36 58c-1-6 0-11 2-14h44c2 3 3 8 2 14l-4 2-2-10H42l-2 10z', '#6d6a72') + P('M30 46C32 22 76 16 88 40c1 3 0 5-3 5-18-3-36-2-52 4-3 1-4-1-3-3z', '#7a5a3c') + P('M30 46c18-8 38-9 56-3l6 3c2 4-2 5-6 4-18-4-36-3-52 2-4 1-6-3-4-6z', '#5b4129') + L('M58 24c2 6 2 12 1 17M46 28c4 4 5 9 5 15', '#8f6d4b', 1.8),
      c: () => coat('#8a4f36', '#6b3a27', P('M46 93l14 11 14-11 4 5-18 15-18-15z', '#e9d9b8')) + P('M55 106l5-3 5 3-2 18h-6z', '#3b5a4a'),
      x: () => P('M60 76c-5-3-14-2-18 5 6 2 13 2 18-2 5 4 12 4 18 2-4-7-13-8-18-5z', '#7d7a82') },
    // teal streaks, a rain hood, the grin of somebody who has just been sideways
    juno: { skin: '#8f5b3e', dark: '#6e422b', deep: '#4c2b1b', hair: '#161a2b', iris: '#2c1d14', w: 21, chin: 95, jaw: 0.25, lash: 1, lip: '#6d2f33', smile: 'M50 78q12 8 21 -3',
      b: () => P('M26 112C18 26 102 26 94 112z', '#1c8f7d') + P('M32 100C28 34 92 34 88 100z', '#0f5b52'),
      h: () => P('M37 62C33 28 87 28 83 62 80 46 70 42 62 46 54 40 42 44 37 62z', '#161a2b') + L('M43 48c-5 9-6 19-5 30M47 44c-7 10-8 20-7 30', '#3fd0b4', 3) + L('M79 50c4 8 4 17 3 26', '#161a2b', 5) + L('M56 36c-6 2-9 5-11 9', '#3fd0b4', 2.4),
      c: () => coat('#22a08c', '#178070', P('M44 92l16 12 16-12 6 5-22 18-22-18z', '#5fe3c9')) + L('M54 112v8M66 112v8', '#eaf0fb', 2.4),
      x: () => L('M71 84l4 1', '#4c2b1b', 2) + E(81, 72, 2, 2, '#eaf0fb') },
    // a mountain driver: a wool band, stubble, sleepy eyes
    elio: { skin: '#d9a273', dark: '#b67c50', deep: '#865230', hair: '#2f2620', iris: '#4a5d2c', w: 22, chin: 99, jaw: 0.7, lid: 0.62, browW: 3.8, smile: 'M52 82q10 3 17 -4',
      b: () => P('M34 70C28 26 92 26 86 70z', '#241c17'),
      h: () => P('M38 82c-1 12 10 19 22 19s23-7 22-19c-3 7-7 10-12 10-3-5-17-5-20 0-5 0-9-3-12-10z', '#6b4a34', 'opacity=".55"') + P('M34 50C36 18 84 16 86 50l-5-2c-12-6-30-6-42 0z', '#2f2620') + P('M38 40c0-8 3-12 8-14l2-7 6 4 5-6 5 6 7-4 1 7c6 2 9 7 10 14z', '#2f2620') + P('M35 42c15-7 35-7 50 0v9c-15-7-35-7-50 0z', '#a8c66c') + P('M42 41l6 8 6-9 6 8 6-8 6 9 6-8v3l-6 8-6-9-6 8-6-8-6 9-6-8z', '#eaf0fb', 'opacity=".85"'),
      c: () => coat('#4d6b3c', '#38512b', P('M42 92c8 8 28 8 36 0l4 7c-12 11-32 11-44 0z', '#c9b48a')),
      x: () => '' },
    // short iron-grey hair, welding goggles pushed up, a broad face
    berta: { skin: '#f2bfa2', dark: '#d2937a', deep: '#a5604c', hair: '#8a93a8', iris: '#4f6a86', w: 26, chin: 98, jaw: 0.95, browW: 4, lid: 0.85, mouthY: 82, smile: 'M50 82q10 4 20 0', gap: 12,
      b: () => '',
      h: () => P('M34 60C28 24 92 24 86 60l-3-9C72 44 48 44 37 51z', '#8a93a8') + L('M46 32l-3 9M56 29l-1 9M66 29l1 9M76 33l3 8', '#a9b2c6', 2.6) + P('M31 37c18-10 40-10 58 0v8c-18-9-40-9-58 0z', '#38415a') + E(48, 37, 11, 8.5, '#38415a') + E(72, 37, 11, 8.5, '#38415a') + E(48, 37, 7.5, 5.6, '#f0805a') + E(72, 37, 7.5, 5.6, '#f0805a') + L('M44 36l4-3M68 36l4-3', '#ffd9c7', 2),
      c: () => coat('#5a6480', '#444d67', P('M46 93l14 10 14-10 5 6-19 14-19-14z', '#c8502f')) + L('M36 106v14M84 106v14', '#ffb648', 4),
      x: () => E(44, 74, 5, 3.4, '#e88a72', 'opacity=".5"') + E(76, 74, 5, 3.4, '#e88a72', 'opacity=".5"') },
    // sun-bleached curls, freckles, mirror shades on a string: speed is a holiday
    sunny: { skin: '#e7a878', dark: '#c6825a', deep: '#94553a', hair: '#ffd98a', brow: '#c99242', iris: '#2f7f96', w: 21, chin: 96, jaw: 0.35, lip: '#b0514a', smile: 'M49 78q12 8 22 -1',
      b: () => [[36, 44, 12], [32, 60, 11], [36, 76, 10], [84, 44, 12], [88, 60, 11], [84, 76, 10], [46, 30, 13], [62, 25, 14], [76, 31, 12]].map(([x, y, r]) => E(x, y, r, r, '#e2b25a')).join(''),
      h: () => [[42, 40, 9], [52, 34, 10], [64, 33, 10], [75, 38, 9], [38, 50, 6], [82, 49, 6]].map(([x, y, r]) => E(x, y, r, r, '#ffd98a')).join('') + L('M48 32c3-3 7-3 9 0M64 30c4-2 7-1 9 2', '#fff0c4', 2.2),
      c: () => coat('#f4f0e2', '#d6cdb2', P('M44 92l16 16 16-16 5 4-21 28-21-28z', '#ff8f5a')) + L('M46 94c2 14 26 14 28 0', '#24345c', 2) + E(54, 108, 6, 4.4, '#24345c') + E(66, 108, 6, 4.4, '#24345c') + L('M51 107l3-2M63 107l3-2', '#7fd7ea', 1.8),
      x: () => [[46, 71], [50, 73], [44, 75], [70, 73], [74, 71], [76, 75]].map(([x, y]) => E(x, y, 1, 1, '#a9663f')).join('') },
    // a round man of the night: headphones, a soft beard, a cardigan
    pelle: { skin: '#f4cdb0', dark: '#d6a386', deep: '#a56f58', hair: '#c97b3a', iris: '#4c5f8f', w: 25, chin: 97, jaw: 0.6, lid: 0.75, mouthY: 82, gap: 11, smile: 'M52 82q8 5 16 0',
      b: () => L('M32 62C28 12 92 12 88 62', '#2b2547', 7),
      h: () => P('M35 64c-1 26 10 38 25 38s26-12 25-38c-3 9-6 13-10 13-5-6-25-6-30 0-4 0-7-4-10-13z', '#c97b3a') + P('M51 79q9-3 18 0q-1 9 -9 9t-9 -9z', '#f4cdb0') + P('M40 46c6-12 34-12 40 0-12-5-28-5-40 0z', '#c97b3a') + L('M52 38c4-4 10-5 15-3', '#e59d5e', 2.2),
      c: () => coat('#6b55a8', '#523f88', P('M48 94l12 14 12-14 5 4-17 26-17-26z', '#eaf0fb')) + L('M60 108v14', '#523f88', 2),
      x: () => '<rect x="25" y="50" width="12" height="24" rx="6" fill="#3b3363"/><rect x="83" y="50" width="12" height="24" rx="6" fill="#3b3363"/><rect x="86" y="54" width="4" height="16" rx="2" fill="#b79bf0"/>' + L('M33 72c2 14 8 16 14 17', '#2b2547', 2.6) + E(48, 89, 3.6, 3, '#2b2547') }
  };

  // everybody else of the city: a face made from the name, the same every time
  const SKIN = [['#f4cdb0', '#d6a386', '#a56f58'], ['#e8b48c', '#c58f69', '#8f5f40'], ['#c98e62', '#a36c46', '#73472c'], ['#9a6644', '#7a4c30', '#54321e'], ['#6f4730', '#553421', '#3a2215']], HAIR = ['#1d1b26', '#3b2a22', '#6b4427', '#a5622e', '#d8a552', '#8c919c', '#d9d6cf', '#7d3340'];
  const COAT = ['#33507e', '#7a3f3a', '#3f6a55', '#6a5a35', '#5b4a7c', '#2f6470', '#84553a'], LIGHT = ['#7fb4ff', '#e0a06a', '#3fd0b4', '#a8c66c', '#f0805a', '#ffd76a', '#b79bf0'];
  const made = {};
  function other(id) {
    if (made[id]) return made[id];
    const n = Utils.hashText(String(id)) % 99991, h = (k, m) => Math.floor(Utils.hash(n, k) * m), [skin, dark, deep] = SKIN[h(1, 5)], hair = HAIR[h(2, 8)], c = COAT[h(3, 7)], cut = h(4, 5), glasses = h(5, 4) === 0, beard = cut !== 1 && cut !== 4 && h(6, 3) === 0;
    return (made[id] = { skin, dark, deep, hair, w: 20 + h(7, 6), chin: 95 + h(8, 5), jaw: h(9, 9) / 10, lid: 0.75 + h(10, 3) * 0.1, gap: 10 + h(11, 3), lash: cut === 1 || cut === 4 ? 1 : 0, color: LIGHT[h(12, 7)],
      b: () => (cut === 1 ? P('M32 98C22 28 98 28 88 98z', hair) : cut === 4 ? E(60, 20, 12, 10, hair) : ''),
      h: () => [P('M36 58C32 26 88 26 84 58 80 44 70 41 58 42 46 42 40 48 36 58z', hair), P('M37 62C32 24 88 24 83 62 80 46 70 40 62 38 50 46 42 48 37 62z', hair), P('M36 54C34 30 86 30 84 54 84 44 78 38 60 38S36 44 36 54z', hair) + L('M44 36l6-8M56 34l3-9M68 34l1-9M77 38l5-6', hair, 6), P('M35 50C36 26 84 26 85 50z', c) + P('M34 49h54l4 5H34z', hair), P('M36 60C32 26 88 26 84 60 80 46 72 42 60 42S40 46 36 60z', hair)][cut],
      c: () => coat(c, 'rgba(8,12,28,.32)', P('M50 94l10 12 10-12 5 4-15 20-15-20z', '#eaf0fb')),
      x: () => (beard ? P('M' + (60 - 17) + ' 72c0 18 8 27 17 27s17-9 17-27c-4 6-8 7-17 7s-13-1-17-7z', hair, 'opacity=".9"') + L('M53 83q7 3 14 0', '#f3e8df', 2.4) : '') + (glasses ? L('M41 61a8 7 0 1 0 16 0a8 7 0 1 0 -16 0M63 61a8 7 0 1 0 16 0a8 7 0 1 0 -16 0M57 60h6', '#1b2036', 2.2) : '') });
  }
  function svg(id, size = 64, mood = 'calm') {
    const f = F[id] || other(id), col = (PEOPLE[id] || f).color, n = 'fc' + (++uid);
    return '<svg class="face" width="' + size + '" height="' + size + '" viewBox="0 0 120 120" aria-hidden="true"><defs><clipPath id="' + n + '"><path d="M10 0h110l-10 120H0z"/></clipPath></defs><g clip-path="url(#' + n + ')">' +
      '<path d="M0 0h120v120H0z" fill="#1b2a50"/><path d="M0 0h120v120H0z" fill="' + col + '" opacity=".3"/>' + P('M78 0h42v120H58z', col, 'opacity=".42"') +
      f.b() + neck(f) + f.c() + ears(f) + head(f) + shade(f) + (id === 'pelle' || id === 'elio' ? f.h() + eyes(f, mood) + nose(f) : eyes(f, mood) + nose(f) + f.h()) + mouth(f, mood) + f.x() + '</g></svg>';
  }
  return { svg, ids: Object.keys(F) };
})();
