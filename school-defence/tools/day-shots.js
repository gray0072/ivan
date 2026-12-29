'use strict';

// School Defence — pictures of days in the middle of their waves, played by the bot of tools/page-bot.js; a steps file for
// tools/cdp.js (about 5 s a day):
//   DAYS=15,16,21 node --experimental-websocket tools/cdp.js school-defence/tools/day-shots.js <out-dir> --limit 200
// For each day three pictures: a middle wave, the last wave (the boss, once it is in the yard) and ten seconds later.
// DAYS (15–30), PLAYER (good), DIFF (medium), SIZE (873x393), LANG (en).

const Watch = require('./page-bot.js');

module.exports = async ({ page, phone, desktop, ev, shot, sleep, log }) => {
  const [w, h] = (process.env.SIZE || '873x393').split('x').map(Number), env = process.env;
  await (w < 1100 ? phone(w, h) : desktop(w, h));
  await page('school-defence', 900);
  await ev(`I18N.set('${(env.LANG || 'en').slice(0, 2)}', false)`);
  const ok = await ev(Watch.code);
  if (ok !== 1) { log('FAIL ' + ok); return; }
  const days = env.DAYS ? env.DAYS.split(',') : Array.from({ length: 16 }, (x, i) => i + 15);
  for (const d of days) {
    const tag = 'day' + d + '-', say = async (name, js, max) => { const l = await ev(`(() => { const l = Watch.until(${JSON.stringify(js)}, ${max || 900}); Watch.run(0.5); return l; })()`); await sleep(250); await shot(tag + name); log(d + ' ' + name + ': ' + l); };
    log(d + ' ' + await ev(`Watch.go(${d}, { player: '${env.PLAYER || 'good'}', difficulty: '${env.DIFF || 'medium'}' })`));
    await say('a', 'S.wave >= Math.ceil(S.waves / 2) && S.zombies.filter((z) => z.x < 8.5 && !zombieOut(z)).length > 7');
    await say('b', 'S.wave === S.waves && (S.boss ? S.boss.x < 7.7 : S.zombies.filter((z) => z.x < 8.5 && !zombieOut(z)).length > 9)');
    await say('c', 'S.time > ' + (await ev('S ? S.time + 9 : 0')));
  }
  log(await ev('JSON.stringify(Art.fast.stats())'));
};
