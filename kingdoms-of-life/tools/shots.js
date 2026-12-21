'use strict';

// Kingdoms of Life — screenshots of the screens on the reference phone (873 × 393, Poco X3 Pro in landscape), in
// English and Russian: the start screen, the map at the start, the cards (an object, a neutral, a biome, the
// catastrophe, the stock, the Leader), the map after a few days of moving. A steps file for tools/cdp.js
// (docs/testing.md); it starts from a clean save of this game only (kingdomsOfLife.* keys). Look at every PNG.
//
//   node --experimental-websocket tools/cdp.js kingdoms-of-life/tools/shots.js <out-dir>
//   SHOTS=start-en,map-en … picks some (the names below); the run prints the page's errors.

const PICK = process.env.SHOTS ? process.env.SHOTS.split(',') : null;

module.exports = async ({ page, phone, ev, shot, sleep, log }) => {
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
      await ev(`UI.closeAll(); Play.goTo(3, 8); true`); await sleep(2200);
      await ev(`UI.closeAll(); Play.endDay(); Play.goTo(7, 7); true`); await sleep(2200);
      await ev(`UI.closeAll(); Play.goTo(8, 6); true`); await sleep(1500);
      await ev(`UI.closeAll(); Play.endDay(); const l = selLeader(); planPath(l, l.x - 2, l.y + 3); Render.invalidatePath(); true`);
      await sleep(600);
      await snap('map-days-' + lang);
      log(await ev(`JSON.stringify({ day: G.day, at: [selLeader().x, selLeader().y], stock: G.stock, bp: G.bp.known })`));
    } else {
      await ev(`const l = selLeader(); planPath(l, l.x + 1, l.y + 4); Render.invalidatePath(); true`);
      await snap('map-days-' + lang);
    }
  }
};
