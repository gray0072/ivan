'use strict';

// Sky Hub — round 7 · Ж+З's phone overlaps, a steps file for tools/cdp.js: at 844 × 390, 740 × 360 (phones) and 1024 × 600 (a short window) in
// Russian, a game at rank 4 with two asks and the offer — the map with the hint, the terminal's card open (the asks fold to their chip at the bottom
// left, body.asksCover), a banner, and the asks unfolded under the hint. After each it measures the boxes and logs "OVERLAP …" for an ask plate or
// its chip over the card or the build bar's chip, or the hint and an ask over each other, and whether the hint's button is on top. Look at every picture.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-overlap.js <out-dir> --limit 300
//   SIZES=844x390,740x360,1024x600 (default), LANG2=ru (default)

const SETUP = (lang) => `(() => {
  I18N.set('${lang}'); Store.clearGame(); setSound(false);
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  preview = false; showGame(); startPlaying(); Month.setSpeed(0);
  MinimalAirport.build();
  game.money += 400 * MIO;
  Construction.finishAll();
  Month.skip();
  Actions.answerOffer('accept');
  game.cheated = true; game.rank = 4;
  for (let k = 0; k < 2; k++) Month.skip();
  NightReport.hide(); Hud.clearBanner();
  return 'rank ' + game.rank + ' asks ' + Asks.list().length;
})()`;
// the boxes that matter and the overlaps among them ('' when clear)
const MEASURE = `(() => {
  const box = (e) => { if (!e || e.hidden) return null; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return null; const b = e.getBoundingClientRect(); return b.width && b.height ? b : null; };
  const hit = (a, b) => a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const q = (s) => box(document.querySelector(s));
  const asks = [...document.querySelectorAll('#askLine .ask, #askLine .askFold, #laterChip')].filter((e) => !document.getElementById('askLine').hidden && getComputedStyle(document.getElementById('askLine')).visibility !== 'hidden').map((e) => [e, box(e)]).filter((x) => x[1]);
  const card = q('#card'), chip = q('#barShow'), hint = q('#hint'), out = [];
  for (const [e, b] of asks) {
    const n = e.className || e.id;
    if (hit(b, card)) out.push('OVERLAP ' + n + ' / card');
    if (hit(b, chip)) out.push('OVERLAP ' + n + ' / build bar chip');
    if (hit(b, hint)) out.push('OVERLAP ' + n + ' / hint');
  }
  const go = document.querySelector('#hint [data-hact="go"]');
  if (hint && go) { const g = go.getBoundingClientRect(), t = document.elementFromPoint(g.left + g.width / 2, g.top + g.height / 2); if (!t || !t.closest('#hint')) out.push('OVERLAP the hint\\'s button is covered by ' + (t && (t.id || t.className))); }
  return (document.body.classList.contains('asksCover') ? '[asks folded] ' : '') + (out.join(', ') || 'clear');
})()`;

module.exports = async (api) => {
  const { page, phone, desktop, ev, shot, sleep, log } = api;
  const sizes = (process.env.SIZES || '844x390,740x360,1024x600').split(',');
  for (const sz of sizes) {
    const [w, h] = sz.split('x').map(Number);
    if (w < 1000) await phone(w, h); else await desktop(w, h);
    await page('sky-hub', 2500);
    await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
    await sleep(400);
    log(sz + ' setup: ' + await ev(SETUP(process.env.LANG2 || 'ru')));
    await sleep(800);
    log(sz + ' map + hint: ' + await ev(MEASURE));
    await shot(sz + '-a-plain');
    await ev(`Cards.open(Terminal.list()[0]); 1`);
    await sleep(800);
    log(sz + ' card: ' + await ev(MEASURE));
    await shot(sz + '-b-card');
    await ev(`Cards.close(); 1`);
    await sleep(600);
    await ev(`Hud.banner(tr('Not enough money: {money} short', { money: fmtMoney(5e8) })); 1`);
    await sleep(500);
    log(sz + ' banner: ' + await ev(MEASURE));
    await shot(sz + '-c-banner');
    await ev(`Hud.clearBanner(); document.getElementById('askLine').classList.add('open'); 1`);
    await sleep(900);
    log(sz + ' asks unfolded: ' + await ev(MEASURE));
    await shot(sz + '-d-open');
  }
};
