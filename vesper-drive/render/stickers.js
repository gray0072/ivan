'use strict';

// Vesper Drive — the number, the name plate and the stickers on the paint of a car. All of them are drawn on one sheet; the program of the paint looks
// for every point of the car whether it lies under one of the areas (Livery.areas) and takes its colour from the sheet. So they cost no call and no triangle
// and follow every shape, also with other bumpers and bonnets. A car without them has the plain program.
//   Stickers.wear(look, shape) → { paint, part, dispose() } uniforms for the two materials, or null · Stickers.inject(program, uniforms, lambert) · Stickers.PARTS
//   Stickers.draw(ctx, id, colour, x, y, size) one sticker on any canvas · Stickers.number(ctx, text, colour, x, y, height, width) · Stickers.svg(id, colour, size)

const Stickers = (() => {
  const paths = {}, INK = '#0d1730', FONT = '"Segoe UI", system-ui, sans-serif';
  const role = (r, c) => (r === 'c' ? c : r === 'w' ? '#ffffff' : INK), light = (hex) => { const n = parseInt(hex.slice(1), 16); return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 > 140; };
  // cut out with a white edge, like a real one, and a thin shadow of it for white cars
  function draw(c, id, colour, x, y, size) {
    const S = STICKERS[id]; if (!S) return; const P = paths[id] || (paths[id] = S.d.map((q) => new Path2D(q[1])));
    c.save(); c.translate(x - size / 2, y - size / 2); c.scale(size / 116, size / 116); c.translate(8, 8); c.lineJoin = c.lineCap = 'round';
    for (const [col, add] of [['rgba(13,23,48,.30)', 14], ['#ffffff', 10]]) { c.strokeStyle = c.fillStyle = col; S.d.forEach((q, i) => { c.lineWidth = add + (q[2] || 0); c.stroke(P[i]); if (!q[2]) c.fill(P[i]); }); }
    S.d.forEach((q, i) => { c.fillStyle = c.strokeStyle = role(q[0], colour); if (q[2]) { c.lineWidth = q[2]; c.stroke(P[i]); } else c.fill(P[i]); }); c.restore();
  }
  // digits lean a little forward and have an edge that shows on every paint
  function number(c, text, colour, x, y, h, w) {
    c.save(); c.translate(x, y); c.transform(1, 0, -0.12, 1, 0, 0); c.font = '900 ' + h * 1.32 + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const m = c.measureText(text).width, k = Math.min(1.1, w * 0.86 / m); c.scale(k, 1);
    c.lineJoin = 'round'; c.lineWidth = h * 0.13; c.strokeStyle = light(colour) ? INK : '#ffffff'; c.strokeText(text, 0, h * 0.47); c.fillStyle = colour; c.fillText(text, 0, h * 0.47); c.restore();
  }
  // the name on a plate: dark letters on white between two teal bars
  function plate(c, text, x, y, w, h) {
    c.save(); c.translate(x, y); c.fillStyle = '#f3f5f8'; c.fillRect(0, 0, w, h); c.fillStyle = '#23a48e'; c.fillRect(0, 0, w * 0.05, h); c.fillRect(w * 0.95, 0, w * 0.05, h); c.strokeStyle = INK; c.lineWidth = h * 0.05; c.strokeRect(h * 0.025, h * 0.025, w - h * 0.05, h * 0.95);
    c.font = '800 ' + h * 0.78 + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; const m = c.measureText(text).width; c.translate(w / 2, h * 0.53); c.scale(Math.min(1, w * 0.84 / m), 1); c.fillStyle = INK; c.fillText(text, 0, 0); c.restore();
  }
  const svg = (id, colour, size = 40) => '<svg class="stk" width="' + size + '" height="' + size + '" viewBox="-8 -8 116 116" aria-hidden="true">' + [['#ffffff', 10]].map(([col, add]) => STICKERS[id].d.map((q) => '<path d="' + q[1] + '" fill="' + (q[2] ? 'none' : col) + '" stroke="' + col + '" stroke-width="' + (add + (q[2] || 0)) + '" stroke-linejoin="round" stroke-linecap="round"/>').join('')).join('') +
    STICKERS[id].d.map((q) => '<path d="' + q[1] + '" ' + (q[2] ? 'fill="none" stroke="' + role(q[0], colour || STICKERS[id].colour) + '" stroke-width="' + q[2] + '" stroke-linecap="round" stroke-linejoin="round"' : 'fill="' + role(q[0], colour || STICKERS[id].colour) + '"') + '/>').join('') + '</svg>';

  // ---------- on the car ----------
  // the areas as seen by somebody who reads them: n the way they look, u to the right, v up, o their middle, [near, far] along n
  function lie(car, S) {
    const A = CAR_AREAS[car] || CAR_AREAS.pip, d = A.door, b = A.bonnet, r = A.roof, q = A.rear, y = (d[2] + d[3]) / 2, z = (d[0] + d[1]) / 2, W = S.W / 2;
    return {
      door: [{ n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0], o: [0, y, z], win: [W - 0.24, W + 0.10] }, { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0], o: [0, y, z], win: [W - 0.24, W + 0.10] }],
      bonnet: [{ n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1], o: [0, 0, (b[1] + b[2]) / 2], win: [0.4, 1.36] }],
      roof: [{ n: [0, 1, 0], u: [-1, 0, 0], v: [0, 0, 1], o: [0, 0, (r[1] + r[2]) / 2], win: [S.H - 0.24, S.H + 0.05] }],
      rear: [A.deck ? { n: [0, 1, 0], u: [-1, 0, 0], v: [0, 0, 1], o: [0, 0, (q[1] + q[2]) / 2], win: [A.deck - 0.2, A.deck + 0.035] } : { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0], o: [0, (q[1] + q[2]) / 2, 0], win: [-S.zR - 0.4, -S.zR + 0.08] }]
    };
  }
  // the plates of render/car-parts.js, each with its size
  function plates(car, S) {
    const P = CAR_PLATES[car] || CAR_PLATES.pip, one = ([w, h, y], n, end) => ({ n: [0, 0, n], u: [n, 0, 0], v: [0, 1, 0], o: [0, y, 0], w, h, win: [end - 0.25, end + 0.12] });
    return [one(P.front, 1, S.zF), ...(P.rear ? [one(P.rear, -1, -S.zR)] : [])];
  }
  const PAINT = 5, PARTS = 3;
  const rows = (n) => ({ uLn: { value: Array.from({ length: n }, () => new THREE.Vector4()) }, uLa: { value: Array.from({ length: n }, () => new THREE.Vector4()) }, uLb: { value: Array.from({ length: n }, () => new THREE.Vector4()) }, uLr: { value: Array.from({ length: n }, () => new THREE.Vector4()) }, uLw: { value: Array.from({ length: n }, () => new THREE.Vector2()) }, uLiv: { value: null } });
  const along = (a, o) => a[0] * o[0] + a[1] * o[1] + a[2] * o[2];
  // one area into row i: from car space to 0…1 over the box, and the place of the box on the sheet
  function set(U, i, L, box, r) {
    const [x0, y0, w, h] = box; U.uLn.value[i].set(L.n[0], L.n[1], L.n[2], 1); U.uLw.value[i].set(L.win[0], L.win[1]); U.uLr.value[i].set(r[0], r[1], r[2], r[3]);
    U.uLa.value[i].set(L.u[0] / w, L.u[1] / w, L.u[2] / w, (-along(L.u, L.o) - x0) / w); U.uLb.value[i].set(L.v[0] / h, L.v[1] / h, L.v[2] / h, (-along(L.v, L.o) - y0) / h);
  }
  function wear(look, S) {
    if (!Livery.has(look)) return null;
    const lies = lie(S.id, S), jobs = [], edge = 0.03, list = Livery.layout(S.id, look);
    for (const { area, items } of list) { const x0 = Math.min(...items.map((i) => i.x - i.w / 2)) - edge, x1 = Math.max(...items.map((i) => i.x + i.w / 2)) + edge, y0 = Math.min(...items.map((i) => i.y - i.h / 2)) - edge, y1 = Math.max(...items.map((i) => i.y + i.h / 2)) + edge; jobs.push({ area, items, box: [x0, y0, x1 - x0, y1 - y0] }); }
    if (look.plate) for (const L of plates(S.id, S)) jobs.push({ plate: L, box: [-L.w / 2, -L.h / 2, L.w, L.h], big: 1.6 });
    // the sheet: shelves from the top, as large as they fit
    const N = LIVERY.atlas[Materials.level] || 1024, pad = 4; let k = Math.min(N, 1400), deep = 0; jobs.sort((a, b) => b.box[3] * (b.big || 1) - a.box[3] * (a.big || 1));
    for (;; k *= 0.93) { let x = pad, y = pad, row = 0, ok = true; for (const j of jobs) { const w = Math.ceil(j.box[2] * k * (j.big || 1)), h = Math.ceil(j.box[3] * k * (j.big || 1)); if (w + pad * 2 > N) { ok = false; break; } if (x + w + pad > N) { x = pad; y += row + pad * 2; row = 0; } j.at = [x, y, w, h]; x += w + pad * 2; row = Math.max(row, h); } deep = y + row + pad; if (ok && deep <= N / 2) break; }
    const H = N / 2, sheet = Materials.canvas(N, H, (c) => { for (const j of jobs) { const [x, y, w, h] = j.at; if (j.plate) { plate(c, look.plate, x, y, w, h); continue; } const s = w / j.box[2], X = (v) => x + (v - j.box[0]) * s, Y = (v) => y + h - (v - j.box[1]) * s; for (const i of j.items) if (i.num !== undefined) number(c, i.num, i.c, X(i.x), Y(i.y), i.h * s, i.w * s); else draw(c, i.id, i.c, X(i.x), Y(i.y), i.h * s); } });
    const t = new THREE.CanvasTexture(sheet); t.premultiplyAlpha = true; t.encoding = THREE.LinearEncoding; t.anisotropy = Materials.cfg().aniso; const paint = rows(PAINT), part = rows(PARTS); paint.uLiv.value = part.uLiv.value = t; let a = 0, b = 0;
    for (const j of jobs) { const [x, y, w, h] = j.at, r = [x / N, 1 - (y + h) / H, w / N, h / H]; if (j.plate) { set(part, b++, j.plate, j.box, r); continue; } for (const L of lies[j.area]) set(paint, a++, L, j.box, r); if (j.area === 'roof' && S.cabin.roofMat) set(part, b++, lies.roof[0], j.box, r); }
    return { paint, part, sheet, dispose() { t.dispose(); } };
  }
  // the program: after the paint with its patterns, before the light. The parts have put their lamps in the place of the emissive line, so there the next one is used
  function inject(s, U, lambert) {
    const place = ['#include <emissivemap_fragment>', '#include <lights_' + (lambert ? 'lambert' : 'physical') + '_fragment>'].find((l) => s.fragmentShader.includes(l)); if (!place) { console.error('stickers: no place in the program'); return; }
    const n = U.uLn.value.length; Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp; varying vec3 vLn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp = position; vLn = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp; varying vec3 vLn; uniform sampler2D uLiv; uniform vec4 uLn[' + n + '], uLa[' + n + '], uLb[' + n + '], uLr[' + n + ']; uniform vec2 uLw[' + n + '];\n' +
      'vec4 livery(vec3 dx, vec3 dy) { vec3 n = normalize(vLn); vec4 c = vec4(0.0); for (int i = 0; i < ' + n + '; i++) { if (dot(n, uLn[i].xyz) < ' + LIVERY.facing.toFixed(2) + ' || uLn[i].w < 0.5) continue; float w = dot(vLp, uLn[i].xyz); if (w < uLw[i].x || w > uLw[i].y) continue; vec2 q = vec2(dot(vec4(vLp, 1.0), uLa[i]), dot(vec4(vLp, 1.0), uLb[i])); if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) continue;' +
      ' c = texture2DGradEXT(uLiv, uLr[i].xy + q * uLr[i].zw, vec2(dot(dx, uLa[i].xyz), dot(dx, uLb[i].xyz)) * uLr[i].zw, vec2(dot(dy, uLa[i].xyz), dot(dy, uLb[i].xyz)) * uLr[i].zw); } return c; }')
      .replace(place, '{ vec4 lv = livery(dFdx(vLp), dFdy(vLp)); if (lv.a > 0.002) { diffuseColor.rgb = mix(diffuseColor.rgb, pow(lv.rgb / lv.a, vec3(2.2)), lv.a);' + (lambert ? '' : ' metalnessFactor *= 1.0 - lv.a; roughnessFactor = mix(roughnessFactor, 0.42, lv.a);') + ' } }\n' + place);
  }
  return { draw, number, plate, svg, wear, inject, lie, plates, PARTS };
})();
