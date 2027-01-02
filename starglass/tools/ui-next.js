'use strict';

// Starglass — from a won mission to the next one, by real taps on a phone: "Next" opens the card of the next mission and stays there even
// when a new version waits, the title offers the next mission and not the won one, a running game is still offered (docs: spec/code.md):
//   node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/ui-next.js <out-dir> --port 9348 --limit 240
// The last line is "NEXT OK" or "NEXT: n faults". LANGS=ru only this language, LANGS=none only the waiting version, ROOT=<folder> of another copy of the game.
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'ui-tour.js'), 'utf8'), from = src.indexOf('const AUDIT = `') + 15;
const AUDIT = new Function('return `' + src.slice(from, src.indexOf('})()`;', from)) + '})()`')();

module.exports = async ({ phone, page, ev, shot, sleep, log, tap }) => {
  let n = 0; const fault = (s) => { n++; log('  FAULT ' + s); };
  const until = async (js) => { for (let i = 0; i < 300; i++) { if (await ev(js) === true) return; await sleep(200); } fault('never: ' + js); };
  const press = async (sel) => { const p = await ev(`(() => { const e = document.querySelector('${sel}'); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`); if (!p) return fault('no ' + sel); await tap(p.x, p.y); await sleep(400); };
  const want = async (js, what) => { const v = await ev(js); if (v !== true) fault(what + ': ' + await ev('UI.name')); };
  const look = async (name) => { for (const b of [].concat(await ev(AUDIT))) fault(name + ': ' + b); await shot(name); };
  const ready = () => until("document.readyState === 'complete' && typeof Play === 'object' && typeof UI === 'object' && UI.name === 'title'");
  const offer = `((b) => b ? b.dataset.do : '')(document.querySelector('.front .btn.main'))`;
  await phone(873, 393); await page('starglass', 300); await ready();
  await ev('localStorage.clear(); Settings.load(); UI.refresh(); window.idle = null; 1'); await want(offer + " === 'fresh'", 'a new player is offered a new game');
  for (const lang of (process.env.LANGS || 'ru,sv,en').split(',').filter((l) => l !== 'none')) {
    await ev(`localStorage.clear(); I18N.set('${lang}'); Play.start({ mission: 'm1', difficulty: 'easy' }); 1`); await until('Play.on');
    // a running game is offered
    await ev('Save.write("own1"); Play.leave(); 1'); await want(offer + " === 'last'", lang + ' a running game is offered'); await press('.front [data-do="last"]'); await until('Play.on');
    await ev(`(() => { const h = Play.hero(); Heroes.gainXp(h, 9000); while (h.offers.length && Heroes.pickLevel(h, { ability: h.offers[0].abilities[0], skill: h.offers[0].skills[0] }).ok); h.spells = Object.keys(SPELLS).slice(0, 8); h.bag.push(...Object.keys(ARTIFACTS).slice(0, 3)); G.day = 26; G.over = 'won'; Play.ending(); return 1; })()`); await until("UI.name === 'over'");
    await press('[data-result="next"]'); await want("UI.name === 'briefing' && UI.args.mission === 'm2' && !Play.on", lang + ' Next leads to the card of mission 2'); await look(lang + '-card');
    await press('.win.brief [data-do="pack"]'); await want("UI.name === 'pack'", lang + ' the satchel opens from the card'); await press('.win [data-safe]');
    await press('.win.brief .foot [data-do="close"]'); await want("UI.name === 'campaign'", lang + ' Back leads to the campaign'); await press('.win.campaign .x');
    await want(`UI.name === 'title' && ${offer} === 'next'`, lang + ' the title offers the next mission'); await look(lang + '-title');
    // the same with the saves of an older version, which know neither seed nor won
    await ev(`(() => { const i = Store.getJSON(STORE_KEYS.games, {}); for (const k in i) { delete i[k].seed; delete i[k].won; } Store.setJSON(STORE_KEYS.games, i); UI.refresh(); return 1; })()`); await want(offer + " === 'next'", lang + ' an older save of a won mission');
    await press('.front [data-do="next"]'); await want("UI.name === 'briefing'", lang + ' the title leads to the card'); await press('[data-do="begin"]'); await until("Play.on && G.mission === 'm2'");
    await ev('Play.leave(); 1'); await want(offer + " === 'last' && Campaign.running().mission === 'm2'", lang + ' mission 2 is offered now');
    // mission 1 once more: a running game again, although the mission is won
    await ev(`Play.start({ mission: 'm1', difficulty: 'easy' }); Play.leave(); 1`); await want(offer + " === 'last' && Campaign.running().mission === 'm1'", lang + ' a won mission played again is offered');
  }
  // a new version waits (over http: a page of file:// looks for none): it must not take the card away, and comes on the title
  const root = process.env.ROOT || path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
  let fresh = false;
  const server = require('http').createServer((q, a) => {
    const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(path.resolve(root)) || f.endsWith('sw.js') || !fs.existsSync(f)) { a.writeHead(404); a.end(); return; }
    const b = fs.readFileSync(f); a.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); a.end(fresh && f.endsWith('index.html') ? String(b).replace('game.js?v=', 'game.js?v=9') : b);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  await page('http://127.0.0.1:' + server.address().port + '/', 300); await ready();
  await ev(`window.same = 1; Play.start({ mission: 'm1', difficulty: 'easy' }); 1`); fresh = true; await ev(`document.dispatchEvent(new Event('visibilitychange')); 1`); await sleep(2500);
  await want('window.same === 1', 'a new version breaks into a game');
  await ev(`G.day = 26; G.over = 'won'; Play.ending(); 1`); await until("UI.name === 'over'"); await press('[data-result="next"]'); await sleep(5000);
  await want("window.same === 1 && UI.name === 'briefing'", 'a waiting version takes the card away');
  await ev('UI.close(); UI.close(); 1'); await sleep(4000); await ready(); await want('window.same === undefined', 'the new version does not come on the title');
  server.closeAllConnections(); server.close();
  log(n ? 'NEXT: ' + n + ' faults' : 'NEXT OK');
};
