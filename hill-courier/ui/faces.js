'use strict';

// Hill Courier — the portraits of the people who write and talk, as SVG in the style of ui/glyphs.js: a round picture with a
// face made of a few parts. Used by UI.say, the letters and the failure card.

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
  function svg(who, size = 48) {
    const color = (STORY.people[who] || {}).color || '#999';
    return '<svg class="face" viewBox="0 0 64 64" width="' + size + '" height="' + size + '" aria-hidden="true"><defs><clipPath id="fc-' + who + '"><circle cx="32" cy="32" r="30"/></clipPath></defs>' +
      '<circle cx="32" cy="32" r="30" fill="' + color + '" opacity=".35"/><g clip-path="url(#fc-' + who + ')">' + (F[who] || '') + '</g><circle cx="32" cy="32" r="30" fill="none" ' + S + '/></svg>';
  }
  return { svg };
})();
