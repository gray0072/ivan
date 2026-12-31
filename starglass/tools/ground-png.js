#!/usr/bin/env node
'use strict';

// Starglass — a picture of a mission's bare ground without a browser (render/paint.js): for a quick look after a change of the
// strokes, the colours or the painter. Prints the time of the build and of a chunk.
//   node starglass/tools/t.js starglass/tools/ground-png.js <out.png> [mission=m1] [x y w h in tiles] [layer] [phase]

const fs = require('fs'), path = require('path'), zlib = require('zlib');
const load = require('./sim-load');

function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type), data]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(data.length, 0); b.copy(o, 4); o.writeUInt32BE(zlib.crc32(b) >>> 0, b.length + 4); return o; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
// the logic plus the painter, in one context
// (this context, not a new one: a vm context of its own makes every global slow and the times say nothing)
function painter() {
  const vm = require('vm'), want = /^(constants|data\/(terrain|objects|objectrules|below|siege|sea|forges|light|missions|maps\/.*)|core\/utils|sim\/mapbuild)\.js$/;
  for (const f of [...load.files().filter((x) => want.test(x)), 'render/paint.js', 'render/paintbelow.js']) vm.runInThisContext(fs.readFileSync(path.join(load.root, f), 'utf8'), { filename: f });
  return { run: (code) => vm.runInThisContext(code) };
}
module.exports = { png, painter };

if (require.main === module) {
  const [out, id = 'm1', x = 0, y = 0, w, h, l = 0, phase] = process.argv.slice(2), c = painter();
  c.run(`var t0 = Date.now(), B = MapBuild.build('${id}'), t1 = Date.now(); Paint.init(); var t2 = Date.now();`);
  const W = +(w || c.run('B.w')) * 32, H = +(h || c.run('B.h')) * 32;
  if (phase) c.run(`B = { ...B, layers: B.layers.map((L) => ({ ...L, fine: MapBuild.fineIn(L, '${phase}') })) }`);      // the ground of a day of that phase
  const px = c.run(`Paint.all(Paint.region(B, ${+l}, ${x * 32}, ${y * 32}, ${W}, ${H}))`);
  fs.writeFileSync(out, png(W, H, px));
  console.log(c.run(`'build ' + (t1 - t0) + ' ms, textures ' + (t2 - t1) + ' ms, picture ' + (Date.now() - t2) + ' ms'`) + ' = ' + (W * H / 65536).toFixed(1) + ' chunks');
}
