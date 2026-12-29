'use strict';

// School Defence — every screen of the game as a picture, a steps file for tools/cdp.js. The states come from
// tools/fixtures.js. English at all four sizes, Russian and Swedish at the two phone sizes.
//   node --experimental-websocket tools/cdp.js school-defence/tools/ui-shots.js <out-dir> --limit 1500
// Only some of them: SHOTS=start,battle-wave SIZES=873x393 LANGS=en,ru before the command.

const fs = require('fs'), path = require('path');
const SIZES = [[873, 393, 1], [740, 360, 1], [1024, 600, 0], [1366, 768, 0]];

module.exports = async ({ send, page, phone, desktop, ev, shot, sleep, log }) => {
  await send('Page.addScriptToEvaluateOnNewDocument', { source: fs.readFileSync(path.join(__dirname, 'fixtures.js'), 'utf8') });
  const list = (k) => (process.env[k] ? process.env[k].split(',') : null);
  const sizes = list('SIZES'), langs = list('LANGS'), only = list('SHOTS');
  let n = 0;
  for (const [w, h, isPhone] of SIZES) {
    if (sizes && !sizes.includes(w + 'x' + h)) continue;
    await (isPhone || w === 1024 ? phone(w, h) : desktop(w, h));
    await page('school-defence', 900);
    const names = await ev('typeof Fixtures === "undefined" ? "none" : Fixtures.names()');
    if (!Array.isArray(names)) { log('the page did not start: ' + names); return; }
    for (const lang of ['en', 'ru', 'sv']) {
      if ((langs && !langs.includes(lang)) || (lang !== 'en' && !isPhone)) continue;
      await ev(`I18N.set('${lang}', false)`);
      for (const name of names) {
        if (only && !only.includes(name)) continue;
        const r = await ev(`Fixtures.open('${name}')`);
        if (typeof r === 'string' && r.startsWith('EXC')) log(name + ' ' + lang + ' ' + w + ': ' + r);
        await sleep(name.startsWith('won') ? 1100 : 380);
        await shot([name, lang, w].join('-'));
        n++;
      }
    }
  }
  log(n + ' pictures');
};
