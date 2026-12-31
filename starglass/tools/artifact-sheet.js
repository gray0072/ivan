'use strict';

// Starglass — a steps file for tools/cdp.js: the drawings of art/artifacts.js, to judge them.
//   node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/artifact-sheet.js <out-dir> --port <yours>
// large-*.png: 24 pieces at 130 px with their names, on the glass of a window · small.png: all at 40 px, the same as shapes, and on the snow as the map
// shows them · lamps.png: the great lamps and the people of the shelf. The last lines: ms for a drawing, and the two pieces that look most alike at 40 px.
module.exports = async ({ desktop, page, ev, shot, log }) => {
  await desktop(1280, 720);
  await page('starglass', 700);
  log(await ev(`(() => {
    I18N.set(${JSON.stringify(process.env.LANG2 || 'en')});
    const cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;z-index:99'; cv.width = 1280; cv.height = 720; document.body.appendChild(cv);
    const c = cv.getContext('2d'), ids = window.ids = Object.keys(ARTIFACTS), put = (x, y, f) => { c.save(); c.translate(x, y); f(); c.restore(); }, page = (col) => { c.fillStyle = col; c.fillRect(0, 0, 1280, 720); };
    window.large = (from) => { page('#1b2243'); ids.slice(from, from + 24).forEach((id, i) => { const x = 80 + (i % 8) * 160, y = 95 + Math.floor(i / 8) * 236; put(x, y, () => Art.artifact(c, id, { size: 130 })); c.fillStyle = '#f3e9d6'; c.font = '13px system-ui'; c.textAlign = 'center'; const w = tr(ARTIFACTS[id].name).split(' '), m = Math.ceil(w.length / 2); c.fillText(w.slice(0, m).join(' '), x, y + 92); c.fillText(w.slice(m).join(' '), x, y + 108); }); };
    window.small = () => { page('#1b2243'); c.fillStyle = '#c4cbe6'; c.fillRect(0, 470, 1280, 250); ids.forEach((id, i) => { const x = 40 + (i % 23) * 53, y = 40 + Math.floor(i / 23) * 56; put(x, y, () => Art.artifact(c, id, { size: 40 })); put(x, y + 130, () => Art.artifact(c, id, { size: 48 })); const o = document.createElement('canvas'); o.width = o.height = 48; const q = o.getContext('2d'); q.translate(24, 24); Art.artifact(q, id, { size: 40, bare: true }); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = 'rgba(159,198,220,.4)'; q.fillRect(0, 0, 48, 48); c.drawImage(o, x - 24, y + 236); put(x, 530 + Math.floor(i / 23) * 90, () => Art.object(c, 'artifact', { artifact: id })); }); };
    window.lamps = () => { page('#1b2243'); const box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;z-index:100'; document.body.appendChild(box); const put2 = (key, x, y, dark) => { box.insertAdjacentHTML('beforeend', '<div style="position:absolute;left:' + x + 'px;top:' + y + 'px">' + UiGear.canvas(key, 110, 110, dark) + '</div>'); }; CAMPAIGN.forEach((m, i) => { put2('l:' + m, 8 + i * 127, 20); put2('l:' + m, 8 + i * 127, 150, true); }); SHELF_PEOPLE.forEach((p, i) => { put2('p:' + p.id, 8 + (i % 10) * 127, 300 + Math.floor(i / 10) * 200); }); SHELF_PEOPLE.slice(0, 10).forEach((p, i) => put2('p:' + p.id, 8 + i * 127, 610, true)); UiParts.paint(box); };
    const t0 = performance.now(); for (const id of ids) put(0, 0, () => Art.artifact(c, id, { size: 130 })); const ms = (performance.now() - t0) / ids.length;
    // the two most alike at 40 px, colours and shape together
    const pix = ids.map((id) => { const o = document.createElement('canvas'); o.width = o.height = 40; const q = o.getContext('2d', { willReadFrequently: true }); q.fillStyle = '#1b2243'; q.fillRect(0, 0, 40, 40); q.translate(20, 20); Art.artifact(q, id, { size: 40, bare: true }); return q.getImageData(0, 0, 40, 40).data; }), near = [];
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { let d = 0; for (let k = 0; k < 6400; k += 4) d += Math.abs(pix[i][k] - pix[j][k]) + Math.abs(pix[i][k + 1] - pix[j][k + 1]) + Math.abs(pix[i][k + 2] - pix[j][k + 2]); near.push([+(d / 4800).toFixed(1), ids[i], ids[j]]); }
    near.sort((a, b) => a[0] - b[0]);
    return ids.length + ' pieces, ' + ms.toFixed(1) + ' ms each at 130 px; most alike: ' + JSON.stringify(near.slice(0, 5));
  })()`));
  for (const [i, n] of [[0, 'large-1'], [24, 'large-2'], [48, 'large-3']]) if (i < await ev('ids.length')) { log(await ev('large(' + i + ')') || n); await shot(n); }
  log(await ev('small()') || 'small'); await shot('small');
  log(await ev('lamps()') || 'lamps'); await shot('lamps');
};
