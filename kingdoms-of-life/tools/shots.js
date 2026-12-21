'use strict';

// Kingdoms of Life — screenshots of the screens on the reference phone (873 × 393, Poco X3 Pro in landscape), in
// English and Russian: the start screen, the map at the start, the cards (an object, a neutral, a biome, the
// catastrophe, the stock, the Leader), the map after a few days of moving; the colony window (at the start, after a
// few buildings, its bottom scrolled, a refusal for want of Sugar, everything built with O₂ too low for big
// creatures, the science mode Advanced), the molecule card, the planet O₂ card and the menu; the blueprint pop-up on the
// map, the Blueprint Book (at the start, with every blueprint), the assembly screen (empty, half filled, a wrong
// piece, Basic and Advanced, finished by a real touch drag, the big molecules built from blocks) and the Leader card
// with its artifact molecules. A steps file for tools/cdp.js
// (docs/testing.md); it starts from a clean save of this game only (kingdomsOfLife.* keys). Look at every PNG.
//
//   node --experimental-websocket tools/cdp.js kingdoms-of-life/tools/shots.js <out-dir>
//   SHOTS=start-en,map-en … picks some (the names below); the run prints the page's errors.

const PICK = process.env.SHOTS ? process.env.SHOTS.split(',') : null;

module.exports = async ({ page, phone, ev: ev0, shot, sleep, log, send }) => {
  // a line that threw in the page is printed, never passed over
  const ev = async (js) => { const r = await ev0(js); if (typeof r === 'string' && r.startsWith('EXC')) log('ERROR ' + r + ' in: ' + js.slice(0, 80)); return r; };
  const want = (n) => !PICK || PICK.includes(n);
  const snap = async (n) => { if (want(n)) { await sleep(350); await shot(n); log('shot ' + n); } };
  await phone(873, 393);
  await page('kingdoms-of-life', 1500);
  await ev(`Object.keys(localStorage).filter((k) => k.startsWith('kingdomsOfLife.')).forEach((k) => localStorage.removeItem(k)); localStorage.setItem('kingdomsOfLife.lang', 'en'); true`);
  await page('kingdoms-of-life', 2000);

  for (const lang of ['en', 'ru']) {
    await ev(`I18N.set('${lang}'); Play.toStart && G && Play.toStart(); Start.show(); true`);
    await snap('start-' + lang);
    if (lang === 'en') await ev(`Play.newGame('arthropods', 'medium'); true`);
    else await ev(`Play.continueGame(); true`);
    await sleep(600);
    await snap('map-' + lang);
    await ev(`UI.open('object', { obj: objectById('bpGlycine') || G.objects.find((o) => !guardOf(o) && isSeen(o.x, o.y) && o.t !== 'site') }); true`);
    await snap('card-object-' + lang);
    await ev(`UI.open('object', { obj: G.objects.find((o) => guardOf(o) && isSeen(o.x, o.y)) || objectById('srcLime') }); true`);
    await snap('card-guarded-' + lang);
    await ev(`UI.open('neutral', { n: G.neutrals.find((n) => n.id === 'gLime') }); true`);
    await snap('card-neutral-' + lang);
    await ev(`UI.open('biome', { x: 13, y: 7 }); true`);
    await snap('card-biome-' + lang);
    await ev(`UI.open('threat'); true`);
    await snap('card-threat-' + lang);
    await ev(`UI.open('stock'); true`);
    await snap('card-stock-' + lang);
    await ev(`UI.open('leader', { l: selLeader() }); true`);
    await snap('card-leader-' + lang);
    await ev(`UI.closeAll(); true`);
    if (lang === 'en') {
      // a few days of moving: the glycine blueprint, the shallows' north, the current
      await ev(`Play.goTo(6, 13); true`); await sleep(1200);
      await snap('map-bp-popup-' + lang);
      await ev(`UI.closeAll(); Play.goTo(3, 8); true`); await sleep(2200);
      await ev(`UI.closeAll(); Play.endDay(); Play.goTo(7, 7); true`); await sleep(2200);
      await ev(`UI.closeAll(); Play.goTo(8, 6); true`); await sleep(1500);
      await ev(`UI.closeAll(); Play.endDay(); { const l = selLeader(); planPath(l, l.x - 2, l.y + 3); Render.invalidatePath(); } true`);
      await sleep(600);
      await snap('map-days-' + lang);
      log(await ev(`JSON.stringify({ day: G.day, at: [selLeader().x, selLeader().y], stock: G.stock, bp: G.bp.known })`));
    } else {
      await ev(`{ const l = selLeader(); planPath(l, l.x + 1, l.y + 4); Render.invalidatePath(); } true`);
      await snap('map-days-' + lang);
    }
  }

  // ── the colony window: each state from a new game ──
  const fresh = async (lang) => { await ev(`Play.newGame('arthropods', 'medium'); I18N.set('${lang}'); Settings.set('science', 'basic'); true`); await sleep(300); };
  // a few days of the chain: the glycine and DNA link blueprints known and assembled (the cheat of session 2), built
  // (each ev is wrapped in a block or a function: a top-level const of one ev would clash with the next one's)
  const chain = `(() => { G.bp.known.push('glycine', 'nucleotide'); Cheats.assembleKnown(); const col = G.colonies[0];
    for (let d = 0; d < 6; d++) { for (const k of ['garden', 'protein', 'genes']) if (!col.b[k] && build(col, k).ok) break; endDay(); }
    HUD.update(); return true; })()`;
  const scroll = (y) => ev(`document.querySelector('#win .body').scrollTop = ${y}; true`);
  for (const lang of ['en', 'ru']) {
    await fresh(lang);
    await ev(`UI.open('colony'); true`);
    await snap('colony-start-' + lang);
    await scroll(400); await snap('colony-start-bottom-' + lang);
    await ev(`UI.open('molecule', { k: 'sugar' }); true`);
    await snap('card-molecule-' + lang);
    await ev(chain);
    await ev(`UI.open('colony'); true`);
    await snap('colony-built-' + lang);
    await scroll(300); await snap('colony-built-mid-' + lang);
    await scroll(2000); await snap('colony-built-bottom-' + lang);
    await ev(`Settings.set('science', 'advanced'); UI.open('colony'); true`);
    await snap('colony-advanced-' + lang);
    await ev(`Settings.set('science', 'basic'); G.stock.sugar = 0; G.stock.C = 10; HUD.update(); UI.open('colony'); true`);
    await snap('colony-short-' + lang);
    await scroll(2000); await snap('colony-short-bottom-' + lang);
    await ev(`Cheats.buildAll(); G.stock.sugar = 200; G.stock.protein = 200; G.stock.C = 300; transfer(G.colonies[0], selLeader(), 'toGarrison', 1); HUD.update(); UI.open('colony'); true`);
    await snap('colony-full-' + lang);
    await scroll(330); await snap('colony-full-nests-' + lang);
    await scroll(2000); await snap('colony-full-bottom-' + lang);
    await ev(`UI.open('air'); true`);
    await snap('card-air-' + lang);
    await ev(`UI.open('menu'); true`);
    await snap('menu-' + lang);
    await ev(`UI.closeAll(); true`);
    await snap('map-hud-' + lang);
  }

  // ── session 3: the Blueprint Book, the assembly screen in both modes, the Leader's molecules ──
  // a touch drag from a tray piece to a place of the molecule, through the page's pointer events (the emulated phone)
  const drag = async (piece, i) => {
    const p = await ev0(`(() => { const b = document.querySelector('#asmSide .piece[data-piece="${piece}"]').getBoundingClientRect(); const t = Assembly.at(${i}); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2), t.x, t.y]; })()`);
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p[0], y: p[1] }] });
    for (let k = 1; k <= 8; k++) {
      await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: Math.round(p[0] + (p[2] - p[0]) * k / 8), y: Math.round(p[1] + (p[3] - p[1]) * k / 8) }] });
      await sleep(30);
    }
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(200);
  };
  const place = (mol, piece) => `bpLayout('${mol}').slots.findIndex((s) => s.piece === '${piece}')`;
  for (const lang of ['en', 'ru']) {
    await fresh(lang);
    await ev(`UI.open('book'); true`);
    await snap('book-start-' + lang);
    // from the colony's best action: the glucose blueprint, Basic
    await ev(`UI.open('colony'); document.querySelector('.decide.best [data-act="go"]').click(); true`);
    await snap('asm-empty-' + lang);
    await ev(`Assembly.tapPiece('C'); Assembly.tapPiece('C'); Assembly.tapPiece('O'); true`);
    await snap('asm-half-' + lang);
    await ev(`Assembly.put(${place('glucose', 'O')}, 'C'); true`);
    await snap('asm-wrong-' + lang);
    // Advanced: the places show their bonds
    await ev(`Settings.set('science', 'advanced'); Assembly.set('glucose', asmEmpty('glucose')); UI.refresh(); Assembly.tapPiece('O'); true`);
    await snap('asm-adv-' + lang);
    await ev(`Assembly.put(${place('glucose', 'C')}, 'O'); true`);
    await snap('asm-adv-wrong-' + lang);
    // the last carbon dragged by touch: the molecule is finished and paid
    await ev(`(() => { const p = asmSolve('glucose'); p[${place('glucose', 'C')}] = null; Assembly.set('glucose', p); UI.refresh(); return true; })()`);
    await sleep(300);
    await drag('C', await ev0(place('glucose', 'C')));
    await snap('asm-done-' + lang);
    log('after the drag: ' + await ev(`JSON.stringify({ win: UI.name, done: !!Assembly.state.done, assembled: G.bp.assembled })`));
    await ev(`UI.back(); true`);
    log('back to: ' + await ev(`UI.name`));
    // the big molecules: blocks
    await ev(`Settings.set('science', 'basic'); Cheats.allBlueprints(); G.bp.known.push('atp'); for (let k = 0; k < 3; k++) Cheats.resources(); HUD.update(); UI.open('blueprint', { mol: 'atp' }); true`);
    await snap('asm-atp-' + lang);
    await ev(`Assembly.tapPiece('phosphate'); Assembly.tapPiece('phosphate'); Assembly.put(${place('atp', 'sugar')}, 'base'); true`);
    await snap('asm-atp-wrong-' + lang);
    await ev(`Settings.set('science', 'advanced'); UI.open('blueprint', { mol: 'chitin' }); Assembly.tapPiece('sugarRing'); Assembly.tapPiece('sugarRing'); true`);
    await snap('asm-chitin-adv-' + lang);
    await ev(`Settings.set('science', 'basic'); (() => { const p = asmSolve('chitin'); p[${place('chitin', 'N')}] = null; Assembly.set('chitin', p); UI.refresh(); Assembly.tapPlace(${place('chitin', 'N')}); Assembly.tapPlace(${place('chitin', 'N')}); return true; })()`);
    await snap('asm-art-done-' + lang);
    await ev(`UI.open('blueprint', { mol: 'vitaminA' }); true`);
    await snap('asm-vita-' + lang);
    await ev(`UI.open('book'); true`);
    await snap('book-all-' + lang);
    await scroll(2000); await snap('book-all-bottom-' + lang);
    await ev(`(() => { for (const id of ['vitaminA', 'creatine', 'ammonia']) { grantMolecule(id); equip(selLeader(), id); } grantMolecule('peroxide'); return true; })()`);
    await ev(`UI.open('leader', { l: selLeader() }); true`);
    await snap('card-leader-mol-' + lang);
    await scroll(2000); await snap('card-leader-mol-bottom-' + lang);
    await ev(`UI.closeAll(); true`);
  }
};
