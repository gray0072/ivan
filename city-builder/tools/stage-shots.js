'use strict';

// City Builder — screenshots of the game at its stages: the menu, an empty map, a village, a town, a city and a
// metropolis, on a desktop (English), a phone in landscape (Russian) and in portrait (Swedish), with a house's card
// and the budget open. The cities are played by the bot (tools/bot.js, the `careful` profile, medium, seed 3) and put
// into the page as a saved game, so the pictures show what a real game looks like at that title, not a cheat.
// A steps file for tools/cdp.js — run it from the repo's root and read every PNG:
//
//   node --experimental-websocket tools/cdp.js city-builder/tools/stage-shots.js <out-dir> --port 9341 --limit 240
//
// The page saves its city when it is left or hidden, so the steps set `state = 'menu'; preview = true` before every reload.
// It also prints, per shot, the smallest tap target on screen (px) and any text that is cut (scrollWidth > width).

const { saveAt } = require('./bot');

const STAGES = [['village', 7], ['town', 13], ['city', 22], ['metropolis', 36], ['late', 58]];

module.exports = async ({ page, phone, desktop, ev, shot, sleep, log }) => {
  const saves = {};
  for (const [name, months] of STAGES) saves[name] = saveAt('careful', 'medium', 3, months).save;

  // the smallest visible button and the texts that do not fit their box
  const audit = async (name) => {
    const r = await ev(`(() => {
      const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 0 && r.top < innerHeight; };
      let min = 999, who = '';
      for (const b of document.querySelectorAll('button, input[type=range]')) { if (!vis(b)) continue; const r = b.getBoundingClientRect(); const m = Math.min(r.width, r.height); if (m < min) { min = m; who = (b.id || b.className || b.textContent).toString().slice(0, 24); } }
      const cut = [];
      for (const e of document.querySelectorAll('button, .row, h2, p, .alert span, #banner, .tool .name')) { if (vis(e) && e.scrollWidth > e.clientWidth + 1) cut.push((e.textContent || '').trim().slice(0, 30)); }
      const out = [];
      for (const e of document.querySelectorAll('#info, #budget, #toolbar, #hud')) { if (!vis(e)) continue; const r = e.getBoundingClientRect(); if (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.top < -1) out.push(e.id); }
      return { min: Math.round(min), who, cut: cut.slice(0, 6), out };
    })()`);
    log(name + ': smallest target ' + r.min + ' px (' + r.who + ')' + (r.cut.length ? '; cut: ' + r.cut.join(' | ') : '') + (r.out.length ? '; off screen: ' + r.out.join(', ') : ''));
  };
  const take = async (name) => { await shot(name); await audit(name); };
  const open = async (stage, lang) => {
    await ev(`state = 'menu'; preview = true; localStorage.setItem('cityBuilder.save.v1', ${JSON.stringify(saves[stage])}); localStorage.setItem('cityBuilder.lang', '${lang}')`);
    await page('city-builder', 1800);
    await ev(`I18N.set('${lang}'); document.getElementById('continueBtn').click(); run.speed = 0`);
    await sleep(500);
  };
  const house = `city.buildings.filter((b) => b.type === 'house').sort((a, b) => b.level - a.level)[0]`;

  // ----- a desktop, English -----
  await desktop(1366, 800);
  await page('city-builder', 2000);
  await ev(`state = 'menu'; preview = true; localStorage.removeItem('cityBuilder.save.v1'); I18N.set('en')`);
  await page('city-builder', 1800);
  await ev(`I18N.set('en')`);
  await take('d-menu');
  await ev(`document.getElementById('newBtn').click(); run.speed = 0`);
  await sleep(600);
  await take('d-start');
  for (const [stage] of STAGES) {
    await open(stage, 'en');
    await take('d-' + stage);
    if (stage === 'town' || stage === 'late') {
      await ev(`Info.open(${house})`);
      await sleep(300);
      await take('d-' + stage + '-house');
      await ev(`Info.close(); Budget.open()`);
      await sleep(300);
      await take('d-' + stage + '-budget');
    }
    if (stage === 'metropolis' || stage === 'late') {
      await ev(`Budget.close(); Renderer.centerOn(22, city.highwayY, 0.42)`);
      await sleep(400);
      await take('d-' + stage + '-far');
    }
  }

  // ----- a phone in landscape, Russian -----
  await phone(844, 390);
  await ev(`state = 'menu'; preview = true; localStorage.removeItem('cityBuilder.save.v1'); localStorage.setItem('cityBuilder.lang', 'ru')`);
  await page('city-builder', 1800);
  await take('p-menu');
  await ev(`document.getElementById('newBtn').click(); run.speed = 0`);
  await sleep(600);
  await take('p-start');
  await ev(`Toolbar.pick('factory')`);
  await sleep(300);
  await take('p-start-tool');
  for (const stage of ['town', 'late']) {
    await open(stage, 'ru');
    await take('p-' + stage);
    await ev(`Info.open(${house})`);
    await sleep(300);
    await take('p-' + stage + '-house');
    await ev(`Info.close(); Budget.open()`);
    await sleep(300);
    await take('p-' + stage + '-budget');
  }

  // ----- a phone in portrait, Swedish -----
  await phone(390, 844);
  await open('city', 'sv');
  await take('v-city');
  await ev(`Info.open(city.buildings.find((b) => b.type === 'fireStation') || ${house})`);
  await sleep(300);
  await take('v-city-card');
  await ev(`Info.close(); Budget.open()`);
  await sleep(300);
  await take('v-city-budget');
};
