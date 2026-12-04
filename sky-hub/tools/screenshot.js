'use strict';

// Sky Hub — the gallery card's screenshot.png, a steps file for tools/cdp.js: the bot-director's airport at the end of
// rank 5 (tools/showcase-saves.js, the save tools/showcase-slides.js uses too) at the evening peak — the big
// international terminal with its piers, planes in their liveries at the jet bridges and taxiing, the apron vehicles,
// the hotels and the tower, the HUD with the "Done for you" strip and the tray. The stands and the turnaround are set
// back to by hand at 17:00 so the tray holds the tasks of the last minute and a half (with the bot's systems it is
// empty). English, 1280 × 720 like the other games' cards. Look at it before committing.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/screenshot.js sky-hub --limit 180    → sky-hub/screenshot.png
//   SHOT=name to write <out-dir>/name.png instead (to compare in a temp folder)

const { airport, saves } = require('./showcase-slides.js');

// the international terminal with the most aircraft turning round next to it
const BUSIEST_INTL = `(() => {
  let best = null, bn = -1;
  for (const t of Terminal.list().filter((b) => b.kind === 'intl')) {
    const c = [t.x + t.w / 2, t.y + t.h / 2];
    const n = game.day.flights.filter((f) => f.pos && f.st === 'turn' && Math.hypot(f.pos.u - c[0], f.pos.v - c[1]) < 14).length;
    if (n > bn) { bn = n; best = c; }
  }
  return best;
})()`;

module.exports = async (h) => {
  await h.desktop(1280, 720);
  await airport(h, saves.ranks[5], { at: 17 * 60 + 32, zoom: 1.3, leave: 1.5, du: 0, dv: -0.5, focus: BUSIEST_INTL,
    before: `__hands(17 * 60); game.domains.stands = 0; game.domains.turnaround = 0` });
  h.log('shot', await h.shot(process.env.SHOT || 'screenshot'));
};
