'use strict';

// Dev Life — tools/art-sheet.js: the sheets of art/pc-parts.js (PartsArt) and art/city.js (CityArt), to look at the
// drawings and catch page errors. A steps file for tools/cdp.js (docs/testing.md; one Chrome at a time — a run may
// wait for another track's), from the repo root:
//
//   node --experimental-websocket tools/cdp.js dev-life/tools/art-sheet.js dev-life/docs/art
//
// It opens dev-life/index.html, hides the start screen and draws into canvases of its own (game.js is not driven),
// then writes into the out-dir (default: dev-life-art in the system temp folder):
//   parts.png   every PC part kind across its eras, each in the shop's 3/4 look over the assembly's look
//   desk.png    the desk and the peripherals by era and slot, the laptops, then ids with no data (drawn by the kind
//               guessed from the id, or neutral) in the shop and desk looks
//   views.png   a few parts in all four views (shop, desk, assembly, codex), a board's and a case's assembly
//               anchors outlined in red
//   city.png    the city in 2010, 2016, 2020, 2026, 2034, 2040 by day, by night and in a season's weather, and the
//               scene (render/scene.js, the dorm-2010 fixture moved in time) cropped round the window, to see the
//               city at its real scale through the glass
// It prints the page's errors (there must be none) and each file's size; dev-life/docs/art/ holds the committed set
// (keep it under 1.5 MB). Look at every picture.

const fs = require('fs');
const path = require('path');
const os = require('os');

// the parts on the sheets: { kind, year, …kind fields } as data/parts.js will have them, or a bare id
const PARTS_SHEET = [
  ['CPU', [
    { id: 'core2duo-t5500', kind: 'cpu', year: 2006, socket: 'mpga478' }, { id: 'i5-2500k', kind: 'cpu', year: 2011, socket: 'lga1155' },
    { id: 'ryzen7-1700', kind: 'cpu', year: 2017, socket: 'am4', brand: 'AMD' }, { id: 'i7-13700k', kind: 'cpu', year: 2023, socket: 'lga1700' },
    { id: 'ryzen9-9950x', kind: 'cpu', year: 2026, socket: 'am5', brand: 'AMD' }, { id: 'ryzen9-13950x', kind: 'cpu', year: 2036, socket: 'am6', brand: 'AMD' }]],
  ['Motherboard', [
    { id: 'intel-945gm', kind: 'board', year: 2006, form: 'laptop' }, { id: 'asus-p8z68-v', kind: 'board', year: 2011, socket: 'lga1155', form: 'atx', pcie16: 2 },
    { id: 'b350m', kind: 'board', year: 2017, socket: 'am4', form: 'matx', m2: [3] }, { id: 'msi-b550-tomahawk', kind: 'board', year: 2020, socket: 'am4', form: 'atx', m2: [4, 3] },
    { id: 'b650i', kind: 'board', year: 2023, socket: 'am5', form: 'itx', m2: [4] }, { id: 'asus-proart-x1070', kind: 'board', year: 2036, socket: 'am6', form: 'atx', m2: [6, 6], pcie16: 2 }]],
  ['RAM', [
    { id: 'ddr2-667-so-1g', kind: 'ram', year: 2006, ram: 'ddr2', form: 'sodimm' }, { id: 'vengeance-ddr3-4g', kind: 'ram', year: 2011, ram: 'ddr3', tier: 'mid' },
    { id: 'ddr3-budget', kind: 'ram', year: 2013, ram: 'ddr3', tier: 'budget' }, { id: 'lpx-ddr4-8g', kind: 'ram', year: 2017, ram: 'ddr4', tier: 'mid' },
    { id: 'fury-ddr5-32g', kind: 'ram', year: 2023, ram: 'ddr5', tier: 'high' }, { id: 'kingston-ddr6-64g', kind: 'ram', year: 2036, ram: 'ddr6', tier: 'high' }]],
  ['Storage', [
    { id: 'hdd-travelstar-160', kind: 'storage', year: 2006, type: 'hdd', form: '2.5' }, { id: 'wd-blue-1t', kind: 'storage', year: 2011, type: 'hdd', form: '3.5' },
    { id: 'crucial-m4-128', kind: 'storage', year: 2011, type: 'sata-ssd', tier: 'mid' }, { id: 'samsung-960-evo', kind: 'storage', year: 2017, type: 'nvme', tier: 'mid' },
    { id: 'samsung-990-pro', kind: 'storage', year: 2023, type: 'nvme', tier: 'high' }, { id: 'samsung-1290-pro-8t', kind: 'storage', year: 2036, type: 'nvme', tier: 'high' }]],
  ['Graphics card', [
    { id: 'gma-950', kind: 'gpu', year: 2006, lengthMm: 0, vramGB: 0 }, { id: 'radeon-hd-6870', kind: 'gpu', year: 2011, lengthMm: 248 },
    { id: 'gtx-1060', kind: 'gpu', year: 2016, lengthMm: 250, tier: 'mid' }, { id: 'rtx-3070', kind: 'gpu', year: 2020, lengthMm: 285, tier: 'high' },
    { id: 'rtx-4090', kind: 'gpu', year: 2023, lengthMm: 336, tier: 'high', slots: 3.5 }, { id: 'rtx-8080', kind: 'gpu', year: 2036, lengthMm: 300, tier: 'high' }]],
  ['PSU', [
    { id: 'psu-350', kind: 'psu', year: 2006, watts: 350, modular: false }, { id: 'corsair-cx500', kind: 'psu', year: 2011, watts: 500, rating: 'bronze' },
    { id: 'corsair-rm650', kind: 'psu', year: 2014, watts: 650, rating: 'gold', modular: true }, { id: 'corsair-rm750x', kind: 'psu', year: 2020, watts: 750, rating: 'gold' },
    { id: 'psu-1000', kind: 'psu', year: 2026, watts: 1000, rating: 'platinum' }, { id: 'seasonic-prime-1000', kind: 'psu', year: 2036, watts: 1000, rating: 'titanium' }]],
  ['Case', [
    { id: 'beige-tower', kind: 'case', year: 2006 }, { id: 'fractal-define-r3', kind: 'case', year: 2011 }, { id: 'window-case', kind: 'case', year: 2015 },
    { id: 'fractal-meshify-c', kind: 'case', year: 2020 }, { id: 'mesh-matx', kind: 'case', year: 2025, form: 'matx' }, { id: 'fractal-north-xl', kind: 'case', year: 2036 }]],
  ['Cooler', [
    { id: 'intel-stock', kind: 'cooler', year: 2011, heightMm: 60 }, { id: 'cm-hyper-212-evo', kind: 'cooler', year: 2011, heightMm: 159 },
    { id: 'amd-wraith', kind: 'cooler', year: 2017, heightMm: 70 }, { id: 'noctua-nh-u12s', kind: 'cooler', year: 2020, heightMm: 158 },
    { id: 'aio-360', kind: 'cooler', year: 2023, liquid: true }, { id: 'noctua-nh-d17', kind: 'cooler', year: 2036, heightMm: 165 }]],
  ['Fans', [
    { id: 'fan-120', kind: 'fans', year: 2011 }, { id: 'rgb-fan', kind: 'fans', year: 2018, tier: 'mid' }, { id: 'noctua-a12x25', kind: 'fans', year: 2020 },
    { id: 'fan-2036', kind: 'fans', year: 2036 }]]
];
const DESK_SHEET = [
  ['Monitor', [{ id: 'monitor-22', kind: 'monitor', year: 2010, inch: 22, res: [1680, 1050] }, { id: 'dell-u2414h', kind: 'monitor', year: 2014, inch: 24 },
    { id: 'monitor-27-qhd', kind: 'monitor', year: 2020, inch: 27, res: [2560, 1440] }, { id: 'ultrawide-34', kind: 'monitor', year: 2023, inch: 34, res: [3440, 1440] },
    { id: 'dual-27-qhd', slot: 'monitor', year: 2025 }, { id: 'ar-glasses', slot: 'monitor', year: 2036 }]],
  ['Laptop', [{ id: 'old-laptop-2006', kind: 'laptop', year: 2006 }, { id: 'laptop-2012', kind: 'laptop', year: 2012 }, { id: 'mac-2016', kind: 'mac', year: 2016 },
    { id: 'laptop-2021', kind: 'laptop', year: 2021 }, { id: 'laptop-2034', kind: 'laptop', year: 2034 }]],
  ['Keyboard, mouse', [{ id: 'membrane-keyboard', slot: 'keyboard', year: 2008 }, { id: 'membrane-keyboard', slot: 'keyboard', year: 2014 }, { id: 'mechanical-keyboard', slot: 'keyboard', year: 2018 },
    { id: 'split-keyboard', slot: 'keyboard', year: 2030 }, { id: 'basic-mouse', slot: 'mouse', year: 2010 }, { id: 'gaming-mouse', slot: 'mouse', year: 2019, tier: 'high' }, { id: 'vertical-mouse', slot: 'mouse', year: 2025 }]],
  ['Sound, camera', [{ id: 'earbuds', slot: 'headphones', year: 2010, tier: 0 }, { id: 'closed-headphones', slot: 'headphones', year: 2014 }, { id: 'gaming-headset', kind: 'headset', year: 2020 },
    { id: 'nc-headphones', slot: 'headphones', year: 2025 }, { id: 'webcam-2010', kind: 'webcam', year: 2010 }, { id: 'webcam-1080', slot: 'webcam', year: 2020 }, { id: 'webcam-4k', slot: 'webcam', year: 2030 }, { id: 'usb-mic', kind: 'mic', year: 2020 }]],
  ['Power, backup, net', [{ id: 'ups-650', kind: 'ups', year: 2015 }, { id: 'external-1t', kind: 'backup', year: 2012, type: 'external' }, { id: 'nas-2bay', kind: 'backup', year: 2019, type: 'nas' },
    { id: 'cloud-backup', kind: 'backup', year: 2022, type: 'cloud' }, { id: 'router-2010', kind: 'router', year: 2010 }, { id: 'router-2019', kind: 'router', year: 2019 }, { id: 'mesh-2034', kind: 'router', year: 2034 }]],
  ['Desk, chair', [{ id: 'kitchen-table', slot: 'desk', year: 2010 }, { id: 'small-desk', slot: 'desk', year: 2010 }, { id: 'standing-desk', slot: 'desk', year: 2020 },
    { id: 'stool', slot: 'chair', year: 2010, tier: 0 }, { id: 'office-chair-basic', slot: 'chair', year: 2012, tier: 1 }, { id: 'ergonomic-chair', slot: 'chair', year: 2018, tier: 2 }, { id: 'top-ergonomic-chair', slot: 'chair', year: 2030, tier: 3 }]],
  ['Light, extras', [{ id: 'ceiling-light', slot: 'lamp', year: 2010 }, { id: 'desk-lamp', slot: 'lamp', year: 2012 }, { id: 'bias-light', slot: 'lamp', year: 2020 }, { id: 'window-place', slot: 'lamp', year: 2030 },
    { id: 'dual-arm', slot: 'arm', year: 2020 }, { id: 'plant-small', slot: 'plant', year: 2014 }, { id: 'plant-big', slot: 'plant', year: 2025 }]],
  ['Extras', [{ id: 'shelf-books', slot: 'shelf', year: 2015 }, { id: 'whiteboard', slot: 'whiteboard', year: 2018 }, { id: 'acoustic-panels', slot: 'panels', year: 2021 },
    { id: 'family-photo', slot: 'decor', year: 2025 }, { id: 'poster-space', slot: 'decor', year: 2012 }, { id: 'cat-bed', slot: 'decor', year: 2022 }, { id: 'rgb-strip', slot: 'decor', year: 2019 }]]
];
// ids with no data (the fixtures use them): drawn by the kind guessed from the id
const GUESSED = ['i5-2500k', 'asus-p8z68-v', 'vengeance-ddr3-4g', 'crucial-m4-128', 'wd-blue-1t', 'radeon-hd-6870', 'corsair-cx500', 'fractal-define-r3', 'cm-hyper-212-evo',
  'ryzen7-3700x', 'gskill-ddr4-16g', 'samsung-980-pro-1t', 'rtx-3070', 'noctua-a12x25', 'rtx-8080', 'samsung-1290-pro-8t', 'dell-u2414h', 'vertical-mouse', 'something-unknown'];
const VIEWS_SHEET = [{ id: 'i5-2500k', kind: 'cpu', year: 2011, socket: 'lga1155' }, { id: 'ryzen7-1700', kind: 'cpu', year: 2017, socket: 'am4', brand: 'AMD' },
  { id: 'msi-b550-tomahawk', kind: 'board', year: 2020, socket: 'am4', form: 'atx', m2: [4, 3] }, { id: 'fractal-meshify-c', kind: 'case', year: 2020 },
  { id: 'rtx-3070', kind: 'gpu', year: 2020, lengthMm: 285, tier: 'high' }, { id: 'gskill-ddr4-16g', kind: 'ram', year: 2020, ram: 'ddr4', tier: 'mid' },
  { id: 'noctua-nh-u12s', kind: 'cooler', year: 2020, heightMm: 158 }, { id: 'mac-2016', kind: 'mac', year: 2016 }, { id: 'monitor-27', kind: 'monitor', year: 2020, inch: 27 }];
// the city: [label, year, hour, season, weather]
const CITY_YEARS = [2010, 2016, 2020, 2026, 2034, 2040];
const CITY_EXTRA = { 2010: ['winter', 'snow', 11], 2016: ['autumn', 'rain', 19.5], 2020: ['spring', 'clear', 10], 2026: ['summer', 'clear', 20.6], 2034: ['winter', 'cloudy', 16.6], 2040: ['autumn', 'clear', 8.5] };
const WINDOW_SHOTS = [[2010, 10, 13, 15.5, 'clear'], [2020, 4, 15, 11, 'clear'], [2026, 7, 10, 21.6, 'clear'], [2034, 1, 20, 22, 'snow'], [2040, 10, 6, 7.6, 'rain']];

// the page side: the sheets are drawn into canvases of their own and returned as PNG data URLs
const LIB = `
window.__sheet = {
  canvas(w, h, bg) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = bg || '#efe8dc'; g.fillRect(0, 0, w, h); return [c, g]; },
  label(g, text, x, y, o) { g.font = (o && o.font) || '600 12px Segoe UI, Arial'; g.fillStyle = (o && o.color) || '#4a3f3a'; g.textAlign = (o && o.align) || 'left'; g.fillText(text, x, y); },
  cell(g, x, y, w, h) { g.fillStyle = '#fbf8f2'; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, 8) : g.rect(x, y, w, h); g.fill(); },
  name(p) { return typeof p === 'string' ? p : (p.id || p.kind) + (p.year ? ' · ' + p.year : ''); },
  // a PNG kept small: the colours rounded to 5 bits a channel (smooth gradients compress badly in PNG)
  png(c) {
    const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) { d[i] &= 0xF8; d[i + 1] &= 0xF8; d[i + 2] &= 0xF8; }
    g.putImageData(im, 0, 0);
    return c.toDataURL('image/png');
  }
};`;

module.exports = async ({ page, desktop, ev, sleep, log }) => {
  const out = process.argv.slice(2).find((a, i) => i > 0 && !a.startsWith('--')) || path.join(os.tmpdir(), 'dev-life-art');
  fs.mkdirSync(out, { recursive: true });
  const save = async (name, js) => {
    const url = await ev(js);
    if (typeof url !== 'string' || !url.startsWith('data:image/png')) { log('FAILED ' + name + ': ' + String(url).slice(0, 300)); return; }
    const buf = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
    fs.writeFileSync(path.join(out, name + '.png'), buf);
    log(name + '.png ' + Math.round(buf.length / 1024) + ' KB');
  };

  await desktop(1280, 800);
  await page('dev-life', 1500);
  log(await ev(`document.getElementById('start').hidden = true; I18N.set('en'); typeof PartsArt.draw + ' ' + typeof CityArt.draw`));
  await ev(LIB);

  // the parts: a row per kind, a column per era; the shop's look over the assembly's
  await save('parts', `(() => {
    const rows = ${JSON.stringify(PARTS_SHEET)};
    const CW = 176, SH = 118, AH = 74, CH = SH + AH + 30, LW = 104;
    const [c, g] = __sheet.canvas(LW + 6 * CW + 10, 40 + rows.length * (CH + 8));
    __sheet.label(g, 'PartsArt — every kind by era: the shop look (top), the assembly look (bottom)', 12, 24, { font: '600 15px Segoe UI, Arial' });
    rows.forEach(([title, parts], r) => {
      const y = 40 + r * (CH + 8);
      __sheet.label(g, title, 10, y + CH / 2);
      parts.forEach((p, i) => {
        const x = LW + i * CW;
        __sheet.cell(g, x, y, CW - 8, CH);
        PartsArt.draw(g, p, x + 4, y + 4, CW - 16, SH, { view: 'shop' });
        PartsArt.draw(g, p, x + 4, y + SH + 6, CW - 16, AH, { view: 'assembly' });
        __sheet.label(g, __sheet.name(p), x + (CW - 8) / 2, y + CH - 8, { align: 'center', font: '11px Segoe UI, Arial', color: '#7a6a60' });
      });
    });
    return __sheet.png(c);
  })()`);

  // the desk and the peripherals; then ids with no data
  await save('desk', `(() => {
    const rows = ${JSON.stringify(DESK_SHEET)}, guessed = ${JSON.stringify(GUESSED)};
    const CW = 150, CH = 136, LW = 118, cols = 8;
    const gRows = Math.ceil(guessed.length / cols);
    const [c, g] = __sheet.canvas(LW + cols * CW + 10, 40 + rows.length * (CH + 8) + 40 + gRows * (CH + 50));
    __sheet.label(g, 'PartsArt — the desk, the peripherals and the laptops by era (shop look)', 12, 24, { font: '600 15px Segoe UI, Arial' });
    rows.forEach(([title, parts], r) => {
      const y = 40 + r * (CH + 8);
      __sheet.label(g, title, 10, y + CH / 2);
      parts.forEach((p, i) => {
        const x = LW + i * CW;
        __sheet.cell(g, x, y, CW - 8, CH);
        PartsArt.draw(g, p, x + 4, y + 4, CW - 16, CH - 26, { view: 'shop' });
        __sheet.label(g, __sheet.name(p), x + (CW - 8) / 2, y + CH - 8, { align: 'center', font: '11px Segoe UI, Arial', color: '#7a6a60' });
      });
    });
    const y0 = 40 + rows.length * (CH + 8) + 10;
    __sheet.label(g, 'ids with no data: the kind guessed from the id (shop look, desk look under it)', 12, y0 + 14, { font: '600 13px Segoe UI, Arial' });
    guessed.forEach((id, i) => {
      const x = LW + (i % cols) * CW, y = y0 + 26 + Math.floor(i / cols) * (CH + 50);
      __sheet.cell(g, x, y, CW - 8, CH + 42);
      PartsArt.draw(g, id, x + 4, y + 4, CW - 16, CH - 40, { view: 'shop' });
      PartsArt.draw(g, id, x + 4, y + CH - 34, CW - 16, 50, { view: 'desk' });
      __sheet.label(g, id + ' → ' + PartsArt.kindOf(id), x + (CW - 8) / 2, y + CH + 34, { align: 'center', font: '10px Segoe UI, Arial', color: '#7a6a60' });
    });
    return __sheet.png(c);
  })()`);

  // a few parts in all four views; the assembly anchors outlined
  await save('views', `(() => {
    const parts = ${JSON.stringify(VIEWS_SHEET)}, views = ['shop', 'desk', 'assembly', 'codex'];
    const CW = 220, CH = 150, LW = 130;
    const [c, g] = __sheet.canvas(LW + views.length * CW + 10, 60 + parts.length * (CH + 8));
    __sheet.label(g, 'PartsArt — the four views (the assembly anchors in red)', 12, 24, { font: '600 15px Segoe UI, Arial' });
    views.forEach((v, i) => __sheet.label(g, v, LW + i * CW + CW / 2, 48, { align: 'center' }));
    parts.forEach((p, r) => {
      const y = 58 + r * (CH + 8);
      __sheet.label(g, __sheet.name(p), 10, y + CH / 2, { font: '11px Segoe UI, Arial' });
      views.forEach((v, i) => {
        const x = LW + i * CW;
        __sheet.cell(g, x, y, CW - 8, CH);
        PartsArt.draw(g, p, x + 4, y + 4, CW - 16, CH - 8, { view: v });
        if (v === 'assembly') {
          const a = PartsArt.anchors(p, x + 4, y + 4, CW - 16, CH - 8);
          if (a) {
            g.strokeStyle = 'rgba(220, 40, 40, 0.9)'; g.lineWidth = 1;
            const box = (q) => q && g.strokeRect(q.x, q.y, q.w, q.h);
            for (const k in a) (Array.isArray(a[k]) ? a[k] : [a[k]]).forEach(box);
          }
        }
      });
    });
    return __sheet.png(c);
  })()`);

  // the city: by year, day / night / a season's weather; then the scene cropped round the window
  await ev(fs.readFileSync(path.join(__dirname, 'fixtures', 'dorm-2010.js'), 'utf8'));
  await save('city', `(() => {
    const years = ${JSON.stringify(CITY_YEARS)}, extra = ${JSON.stringify(CITY_EXTRA)}, shots = ${JSON.stringify(WINDOW_SHOTS)};
    const TW = 264, TH = 186, LW = 60, WS = 160;
    const [c, g] = __sheet.canvas(LW + 3 * (TW + 8) + 4, 70 + years.length * (TH + 8) + 34 + WS + 30);
    __sheet.label(g, 'CityArt — the window\\'s city by era (seed 1)', 12, 24, { font: '600 15px Segoe UI, Arial' });
    ['day (13:00, summer)', 'night (22:30, autumn)', 'a season and its weather'].forEach((t, i) => __sheet.label(g, t, LW + i * (TW + 8) + TW / 2, 52, { align: 'center' }));
    years.forEach((y, r) => {
      const top = 62 + r * (TH + 8);
      __sheet.label(g, String(y), 10, top + TH / 2, { font: '600 14px Segoe UI, Arial' });
      const tiles = [[13, 'summer', 'clear'], [22.5, 'autumn', 'clear'], [extra[y][2], extra[y][0], extra[y][1]]];
      tiles.forEach(([h, season, weather], i) => {
        const x = LW + i * (TW + 8);
        CityArt.draw(g, { x, y: top, w: TW, h: TH }, { year: y, hourF: h, season, weather, seed: 1, sky: true, t: 3 });
        if (i === 2) __sheet.label(g, season + ', ' + weather + ', ' + Math.floor(h) + ':' + String(Math.round((h % 1) * 60)).padStart(2, '0'), x + 6, top + TH - 6, { font: '11px Segoe UI, Arial', color: '#ffffff' });
      });
    });
    // the scene: the dorm moved to other years, the window cropped at its real scale
    const y0 = 62 + years.length * (TH + 8) + 10;
    __sheet.label(g, 'through the dorm window (render/scene.js at 1280 × 800)', 12, y0 + 14, { font: '600 13px Segoe UI, Arial' });
    const sc = document.getElementById('scene'), d = window.devicePixelRatio || 1;
    shots.forEach(([y, m, day, h, weather], i) => {
      S = FIXTURES['dorm-2010']();
      S.hour = Cal.hourOf(y, m, day, Math.floor(h)); S.frac = h % 1;
      S.now = { act: 'study', until: S.hour + 2, place: 'home', vignette: null, detail: null };
      Scene.debug.weather = weather;
      Scene.frame(S, 0);
      let x0 = 1e9, y1 = 1e9, x1 = -1, y2 = -1;
      for (let yy = 0; yy < sc.clientHeight; yy += 4) for (let xx = 0; xx < sc.clientWidth; xx += 4) if (Scene.pick(xx, yy) === 'window') { x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y1 = Math.min(y1, yy); y2 = Math.max(y2, yy); }
      if (x1 < 0) return;
      const cx = (x0 + x1) / 2, cy = (y1 + y2) / 2, half = WS / 2;
      const dx = 12 + i * (WS + 10), dy = y0 + 24;
      g.drawImage(sc, (cx - half) * d, (cy - half) * d, WS * d, WS * d, dx, dy, WS, WS);
      __sheet.label(g, y + '-' + m + ' ' + Math.floor(h) + ':' + String(Math.round((h % 1) * 60)).padStart(2, '0') + ' ' + weather, dx + WS / 2, dy + WS + 14, { align: 'center', font: '11px Segoe UI, Arial', color: '#7a6a60' });
    });
    Scene.debug.weather = null;
    return __sheet.png(c);
  })()`);
  log('page errors above, if any; sheets in ' + out);
};
