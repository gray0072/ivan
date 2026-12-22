'use strict';

// Kingdoms of Life — the gallery's screenshot.png (1280 × 720, English, docs/new-project.md): a few days into a
// game of the Arthropods on Medium — the capital with its buildings, the Leader with its army and a path planned
// towards a guarded settlement site, the neutrals' strength labels, the HUD with the countdown. A steps file for
// tools/cdp.js (docs/testing.md); it starts from a clean save of this game only (kingdomsOfLife.* keys), with the
// mentor's hints off, and writes <out-dir>/screenshot.png — copy it to kingdoms-of-life/screenshot.png after looking.
//
//   node --experimental-websocket tools/cdp.js kingdoms-of-life/tools/screenshot.js <out-dir>

const ZOOM = +(process.env.ZOOM || 1);

module.exports = async ({ page, desktop, ev: ev0, shot, sleep, log }) => {
  const ev = async (js) => { const r = await ev0(js); if (typeof r === 'string' && r.startsWith('EXC')) log('ERROR ' + r + ' in: ' + js.slice(0, 80)); return r; };
  await desktop(1280, 720);
  await page('kingdoms-of-life', 1500);
  await ev(`Object.keys(localStorage).filter((k) => k.startsWith('kingdomsOfLife.')).forEach((k) => localStorage.removeItem(k)); localStorage.setItem('kingdomsOfLife.lang', 'en');
    localStorage.setItem('kingdomsOfLife.settings.v1', JSON.stringify({ hints: false, mentor: 'ada' })); true`);
  await page('kingdoms-of-life', 2000);
  await ev(`I18N.set('en'); Play.newGame('arthropods', 'medium'); true`);
  await sleep(600);
  // the chain built in the capital, the map known, week 2 (the hunters out, their ways drawn), the Leader with a bigger
  // army near the Ancient Reef, a path planned to the guard of its settlement site
  await ev(`(() => { G.bp.known.push('glycine', 'nucleotide'); Cheats.assembleKnown(); Cheats.resources(); Cheats.buildAll(); Cheats.revealMap(); Cheats.nextWeek();
    UI.closeAll(); UI.clearToasts(); const t = document.getElementById('tutBar'); if (t) t.hidden = true;
    const n = G.neutrals.find((x) => x.id === 'gReef'), l = selLeader(); for (const st of l.army) st.n += 10; l.x = n.x - 5; l.y = n.y + 2;
    planPath(l, n.x - 1, n.y + 2); Render.invalidatePath(); Camera.zoom = ${ZOOM}; Camera.centerOn(n.x, n.y - 1, true); Render.reset(); HUD.update(); return true; })()`);
  await sleep(900);
  await ev(`UI.clearToasts(); true`); await sleep(200);   // the atlas' line of week 2 comes late
  await shot('screenshot');
  log(await ev(`JSON.stringify({ day: G.day, at: [selLeader().x, selLeader().y], army: selLeader().army.map((s) => s.u + '×' + s.n) })`));
};
