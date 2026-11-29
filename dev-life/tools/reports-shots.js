'use strict';

// Dev Life — tools/reports-shots.js: screenshots of the reports (session 5 · track C) on a phone held upright
// (390×844) and a desktop (1440×900): the birthday report (its cake blown) and its Details book, the 🎯 tab, the
// yearly photos drawn by render/photo.js (the dorm with Max, the family home with the partner, the baby and the cat, a
// talk at the conference, a run in the park), the Memoir of a whole life (the cover, a chapter, the people and the
// work, the last page), the Life Gallery with its cards, Compare and Records, and Save picture (the PNG made by
// canvas.toBlob, written next to the shots as picture.png). The lives come from tools/life-bot.js run in Node when
// this file loads (before Chrome starts, ~30 s): "Do nothing" seed 5 to its 33rd birthday (the report, the tab) and
// to its 50th (the Memoir), "Learner" seed 3 to its 50th (the second life of the Gallery). It fails (exit 1) when a
// step throws, a screen is empty, the picture is not a PNG or the page logs an error. A steps file for the repo's
// tools/cdp.js (one Chrome at a time: a second run waits for the lock):
//
//   node --experimental-websocket tools/cdp.js dev-life/tools/reports-shots.js <out-dir> --limit 240
//   REPORTS_SHOTS=desk,phone   … the sizes (both by default)
//   REPORTS_DOCS=1             … also writes the picks of DOCS, small, into dev-life/docs/ui/ (reports-<size>-<screen>.png)
// The files land in <out-dir> as <size>-<screen>.png (phone-birthday.png, desk-memoir-cover.png …) and picture.png.

const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const { life } = require('./life-bot');

const SIZES = [['phone', 'phone', 390, 844], ['desk', 'desktop', 1440, 900]];
const DOCS = ['desk-birthday', 'desk-details', 'phone-birthday', 'desk-goals', 'desk-photos', 'desk-memoir-chapter', 'phone-memoir-cover', 'desk-gallery',
  'desk-compare', 'phone-records'];
const DOCS_DIR = path.join(root, 'docs', 'ui');
const DOCS_SCALE = { phone: 0.8, desk: 0.6 };
// the out dir as tools/cdp.js takes it: the first argument after the steps file that is not an option
const OUT = (() => {
  const a = process.argv.slice(2), plain = [];
  for (let i = 0; i < a.length; i++) { if (a[i].indexOf('--') === 0) { i++; continue; } plain.push(a[i]); }
  return plain[1] ? path.resolve(plain[1]) : path.join(require('os').tmpdir(), 'cdp-out');
})();

// the lives, in Node: the state, the past years' box and the Gallery entry
function grab(pid, seed, years) {
  const t = Date.now();
  const a = life(pid, { seed, years, difficulty: 'medium' }, Date.now() + 150000);
  if (a.failed) throw new Error(pid + ' ' + seed + ': ' + a.failed);
  const out = { state: a.ctx.run('JSON.stringify(S)'), log: a.ctx.run('JSON.stringify(Store.json(KEYS.log))'), entry: a.ctx.run('JSON.stringify(Gallery.entry())') };
  console.log('  life ' + pid + ' seed ' + seed + ' to ' + years + ' years: ' + ((Date.now() - t) / 1000).toFixed(1) + ' s');
  return out;
}
console.log('reports-shots: running the lives in Node …');
const MID = grab('nothing', 5, 15), END = grab('nothing', 5, 32), OTHER = grab('learner', 3, 32);

// the photos drawn on their own (a fixture's family for the home)
const PHOTOS = [
  { kind: 'year', year: 2011, age: 19, event: 'start', place: 'dorm', who: ['max'], home: 'dorm', season: 'summer', title: null, kg: 69, glasses: false },
  { kind: 'year', year: 2025, age: 32, event: 'kid', place: 'own-flat-3', who: ['partner', 'kid:mia', 'pet'], home: 'own-flat-3', season: 'summer', title: 'lead', kg: 76, glasses: true },
  { kind: 'dream', year: 2027, age: 34, event: 'dream', place: 'conference', who: [], home: 'own-flat-3', season: 'autumn', title: 'lead', kg: 75, glasses: true, id: 'talk' },
  { kind: 'year', year: 2033, age: 40, event: 'family', place: 'park', who: ['partner', 'kid:mia'], home: 'house-garden', season: 'spring', title: 'architect', kg: 78, glasses: true }
];

module.exports = async ({ page, phone, desktop, ev, shot, sleep, log, send }) => {
  const want = (process.env.REPORTS_SHOTS || '').split(',').filter(Boolean);
  let failed = false;
  for (const [size, kind, w, h] of SIZES) {
    if (want.length && want.indexOf(size) < 0) continue;
    const touch = kind === 'phone';
    await (touch ? phone : desktop)(w, h);
    await page('dev-life', 1200);
    const boot = await ev(`window.__errs = []; if (!window.__errHook) { window.__errHook = true; const ce = console.error;
      console.error = (...a) => { window.__errs.push(a.map(String).join(' ')); ce.apply(console, a); };
      window.addEventListener('error', (e) => window.__errs.push(String(e.message))); }
      I18N.set('en'); PauseMenu.set('bubbles', false); Store.remove(KEYS.gallery); 'ok'`);
    if (boot !== 'ok') { log(size + ': boot ' + boot); failed = true; continue; }

    const take = async (screen, js, wait, check) => {
      if (js) {
        const r = await ev(js);
        if (typeof r === 'string' && r.indexOf('EXC') === 0) { log(size + ' ' + screen + ': ' + r); failed = true; }
      }
      await ev(`(() => { const b = document.getElementById('banner'); if (b) b.hidden = true; Cards.clear(); return 'ok'; })()`);
      await sleep(wait || 500);
      if (check) {
        const n = await ev(check);
        if (!n || (typeof n === 'string' && n.indexOf('EXC') === 0)) { log(size + ' ' + screen + ': empty (' + check + ' → ' + n + ')'); failed = true; }
      }
      const name = size + '-' + screen;
      await shot(name);
      if (process.env.REPORTS_DOCS && DOCS.indexOf(name) >= 0) {
        const r2 = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: DOCS_SCALE[size] / (touch ? 2 : 1) } });
        fs.mkdirSync(DOCS_DIR, { recursive: true });
        fs.writeFileSync(path.join(DOCS_DIR, 'reports-' + name + '.png'), Buffer.from(r2.result.data, 'base64'));
      }
    };
    const body = `document.querySelector('#screen .scrBody')`;

    // the 33rd birthday of a calm life: the report (the candles blown), its Details
    await ev(`Game.continueLife(${MID.state}); Store.setJson(KEYS.log, ${MID.log}); Game.pause(); Cards.clear(); 'ok'`);
    await take('birthday', `Birthday.open() ? 'ok' : 'EXC: no report'`, 900, `document.querySelectorAll('#screen .rpLine').length`);
    await take('birthday-blown', `document.querySelector('.rpCakeBtn').click(); 'ok'`, 700);
    if (touch) await take('birthday-2', `${body}.scrollTop = 700; 'ok'`, 300);
    await take('details', `Birthday.details() ? 'ok' : 'EXC: no details'`, 700, `document.querySelectorAll('#screen .rpChart svg').length`);
    await take('details-2', `${body}.scrollTop = ${touch ? 900 : 640}; 'ok'`, 300);
    if (touch) await take('details-3', `${body}.scrollTop = 1900; 'ok'`, 300);
    await ev(`Birthday.close(); 'ok'`);

    // the 🎯 tab of the same life
    await take('goals', `Tabs.open('goals') ? 'ok' : 'EXC: no tab'`, 900, `document.querySelectorAll('#sheet .rpDream').length`);
    await take('goals-2', `document.querySelector('#sheet .sheetBody').scrollTop = 900; 'ok'`, 400);
    await take('goals-album', `document.querySelector('#sheet .sheetBody').scrollTop = 99999; 'ok'`, 600, `document.querySelectorAll('#sheet canvas[data-ph]').length`);
    await ev(`Tabs.close(); 'ok'`);

    // the photos on their own, over the fixture family-2025 (Sam, Mia, Byte)
    await ev(fs.readFileSync(path.join(root, 'tools/fixtures/family-2025.js'), 'utf8'));
    await take('photos', `Game.continueLife(FIXTURES['family-2025']()); Game.pause(); Cards.clear();
      const P = ${JSON.stringify(PHOTOS)};
      const el = GoalsTab.kit.screen('rpPhotosTest', 'Photos', '<div class="rpAlbum">' + P.map((p, i) => GoalsTab.kit.photo(i)).join('') + '</div>', () => {});
      requestAnimationFrame(() => GoalsTab.kit.paintPhotos(el, P, { captions: (p) => GoalsTab.kit.caption(p) }));
      if (typeof Sounds !== 'undefined') Sounds.play('shutter'); 'ok'`, 1200, `document.querySelectorAll('#screen canvas[data-ph]').length === 4`);
    await ev(`GoalsTab.kit.closeScreen(); 'ok'`);

    // the Gallery: two whole lives; the Memoir of the first
    const ids = await ev(`Store.remove(KEYS.gallery); const a = ${END.entry}, b = ${OTHER.entry};
      const r1 = Gallery.add(a), r2 = Gallery.add(b); [r1.ok && r1.id, r2.ok && r2.id]`);
    if (!Array.isArray(ids) || !ids[0] || !ids[1]) { log(size + ': Gallery.add failed ' + JSON.stringify(ids)); failed = true; continue; }
    await take('memoir-cover', `Memoir.open(Gallery.get(${JSON.stringify(ids[0])})) ? 'ok' : 'EXC: no memoir'`, 900, `document.querySelectorAll('#screen .mCover').length`);
    await take('memoir-chapter', `Memoir.page(1); 'ok'`, 900, `document.querySelectorAll('#screen .mChapter').length`);
    await take('memoir-chapter-5', `Memoir.page(5); 'ok'`, 900, `document.querySelectorAll('#screen .mChapter').length`);
    await take('memoir-people', `Memoir.page(Memoir.pages - 2); 'ok'`, 900);
    await take('memoir-last', `Memoir.page(Memoir.pages - 1); 'ok'`, 700, `document.querySelectorAll('#screen .mEnd').length`);
    // a swipe turns back a page (a phone)
    if (touch) {
      const at = await ev(`(() => { const b = document.querySelector('.mBook'); const r = b.getBoundingClientRect(); const y = r.top + r.height / 2;
        b.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.left + 40, clientY: y, pointerType: 'touch', bubbles: true }));
        b.dispatchEvent(new PointerEvent('pointerup', { clientX: r.left + 260, clientY: y + 6, pointerType: 'touch', bubbles: true }));
        return Memoir.at; })()`);
      if (at !== (await ev(`Memoir.pages - 2`))) { log(size + ': the swipe did not turn the page (' + at + ')'); failed = true; }
    }
    await ev(`Memoir.close(); 'ok'`);
    await take('gallery', `GalleryUI.open() ? 'ok' : 'EXC: no gallery'`, 900, `document.querySelectorAll('#screen .gCard').length === 2`);
    await take('compare', `GalleryUI.compare(${JSON.stringify(ids[0])}, ${JSON.stringify(ids[1])}) ? 'ok' : 'EXC'`, 800, `document.querySelectorAll('#screen .gCmpRow').length`);
    if (touch) await take('compare-2', `${body}.scrollTop = 700; 'ok'`, 300);
    await take('records', `GalleryUI.records() ? 'ok' : 'EXC'`, 600, `document.querySelectorAll('#screen .gRec').length`);

    // Save picture: a PNG blob from canvas.toBlob (written once, from the desktop run)
    const pic = await ev(`GalleryUI.picture(Gallery.get(${JSON.stringify(ids[0])})).then((b) => new Promise((res) => {
      const fr = new FileReader(); fr.onload = () => res({ type: b.type, size: b.size, data: String(fr.result).split(',')[1] }); fr.readAsDataURL(b); }))`);
    if (!pic || pic.type !== 'image/png' || !(pic.size > 20000)) { log(size + ': Save picture gave ' + JSON.stringify(pic && { type: pic.type, size: pic.size })); failed = true; }
    else {
      log(size + ': Save picture → ' + pic.type + ', ' + Math.round(pic.size / 1024) + ' KB');
      if (!touch) {
        fs.mkdirSync(OUT, { recursive: true });
        fs.writeFileSync(path.join(OUT, 'picture.png'), Buffer.from(pic.data, 'base64'));
        if (process.env.REPORTS_DOCS) {
          const small = await ev(`GalleryUI.picture(Gallery.get(${JSON.stringify(ids[0])})).then((b) => createImageBitmap(b)).then((im) => {
            const c = document.createElement('canvas'); c.width = 432; c.height = 540; c.getContext('2d').drawImage(im, 0, 0, 432, 540); return c.toDataURL('image/png').split(',')[1]; })`);
          fs.writeFileSync(path.join(DOCS_DIR, 'reports-picture.png'), Buffer.from(small, 'base64'));
        }
      }
    }
    await ev(`GalleryUI.close(); 'ok'`);

    // Russian, for a look at the texts' length
    await take('birthday-ru', `I18N.set('ru'); Game.continueLife(${MID.state}); Store.setJson(KEYS.log, ${MID.log}); Game.pause(); Cards.clear(); Birthday.open() ? 'ok' : 'EXC'`, 900);
    await ev(`Birthday.close(); I18N.set('en'); 'ok'`);

    const errs = await ev(`window.__errs`);
    if (errs && errs.length) { log(size + ': page errors:\n  ' + errs.join('\n  ')); failed = true; }
  }
  log(failed ? 'reports-shots: FAILED' : 'reports-shots: all screens drawn');
  if (failed) process.exitCode = 1;
};
