'use strict';

// Starglass — a steps file for tools/cdp.js: pictures of all creatures at the size of a battle, to judge the art.
//   node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/unit-sheet.js <out-dir> --port <yours>
// units.png: every creature with its name; outlines.png: the same as black shapes; poses.png: every pose of each.
module.exports = async ({ desktop, page, ev, shot, log }) => {
  await desktop(1280, 720);
  await page('starglass', 700);
  log(await ev(`(() => {
    I18N.set('en');
    const cv = document.createElement('canvas'); cv.id = 'sheet'; cv.style.cssText = 'position:fixed;inset:0;z-index:99;background:#46557e'; document.body.appendChild(cv);
    window.sheet = (h, draw) => { cv.width = 1280; cv.height = h; const c = cv.getContext('2d'); draw(c); };
    window.all = Object.keys(UNITS);
    window.grid = (black) => sheet(720, (c) => {
      c.fillStyle = black ? '#e9e4da' : '#566691'; c.fillRect(0, 0, 1280, 720);
      all.forEach((id, i) => {
        if (!UNIT_ART[id]) throw new Error('no picture of ' + id); const x = 66 + (i % 10) * 128, y = 218 + Math.floor(i / 10) * 236;
        if (black) { const o = document.createElement('canvas'); o.width = 260; o.height = 260; const q = o.getContext('2d'); q.translate(130, 225); Art.unit(q, id, { size: 74, t: 0.6, facing: UNITS[id].people === 'regency' ? -1 : 1, bare: true }); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#1c2036'; q.fillRect(0, 0, 260, 260); c.drawImage(o, x - 130, y - 225); }
        else { c.save(); c.translate(x, y); Art.unit(c, id, { size: 74, t: 0.6, facing: UNITS[id].people === 'regency' ? -1 : 1 }); c.restore(); }
        c.fillStyle = black ? '#1c2036' : '#f3e9d6'; c.font = '13px system-ui'; c.textAlign = 'center'; c.fillText(UNITS[id].name, x, y + 16);
      });
    });
    window.poses = (from) => sheet(720, (c) => {
      c.fillStyle = '#566691'; c.fillRect(0, 0, 1280, 720);
      all.slice(from, from + 7).forEach((id, i) => [['move', 0.2], ['strike', 0.3], ['strike', 0.55], [UNITS[id].shots ? 'shoot' : 'idle', 0.45], ['hit', 0.5], ['fall', 0.5]].forEach(([pose, t], j) => { c.save(); c.translate(60 + i * 180 + (j % 2) * 84, 190 + Math.floor(j / 2) * 230); Art.unit(c, id, { size: 60, pose, t }); c.restore(); }));
    });
    grid(false); const t0 = performance.now(); for (let i = 0; i < 20; i++) grid(false); return 'ms for all creatures: ' + ((performance.now() - t0) / 20).toFixed(1);
  })()`));
  await shot('units');
  log(await ev('grid(true)')); await shot('outlines');
  for (const i of [0, 7, 14, 21]) { log(await ev('poses(' + i + ')')); await shot('poses-' + i); }
};
