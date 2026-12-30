'use strict';

// Starglass — the offline start: serves the repo over http (a service worker does not run from file://), opens the game, waits
// for the worker, stops the server and opens the game again: it must start a mission. A steps file:
//   node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/offline.js <out-dir> --port 9346
// The last line is "OFFLINE OK …" or "OFFLINE FAIL: …".
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

module.exports = async ({ send, desktop, ev, shot, sleep, log }) => {
  const open = new Set();
  const server = http.createServer((q, a) => {
    let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html';
    if (!f.startsWith(root) || !fs.existsSync(f)) { a.writeHead(404); a.end(); return; }
    a.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(a);
  });
  server.on('connection', (c) => { open.add(c); c.on('close', () => open.delete(c)); });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const url = 'http://127.0.0.1:' + server.address().port + '/starglass/';
  await desktop(1280, 720);
  await send('Page.navigate', { url }); await sleep(1500);
  let ready = false;
  for (let i = 0; i < 60 && !ready; i++) { await sleep(500); ready = await ev(`navigator.serviceWorker && navigator.serviceWorker.getRegistration().then((r) => !!(r && r.active))`) === true; }
  const kept = await ev(`caches.keys().then((k) => Promise.all(k.map((n) => caches.open(n).then((c) => c.keys()).then((l) => l.length)))).then((l) => l.reduce((a, b) => a + b, 0))`);
  await new Promise((ok) => { server.close(ok); for (const c of open) c.destroy(); });
  const gone = await new Promise((ok) => http.get(url, () => ok(false)).on('error', () => ok(true)));
  await send('Page.navigate', { url: 'about:blank' }); await sleep(300);
  await send('Page.navigate', { url }); await sleep(2500);
  const title = await ev(`typeof UI !== 'undefined' && UI.name`);
  await ev(`Play.start({ mission: CAMPAIGN[0], difficulty: 'easy' }); 1`); await sleep(2500);
  const on = await ev('!!Play.on && G.day === 1 && G.heroes.length > 0');
  await shot('offline');
  log(ready && gone && title === 'title' && on === true ? 'OFFLINE OK: ' + kept + ' files kept, the mission starts without a server' : 'OFFLINE FAIL: ' + JSON.stringify({ ready, kept, gone, title, on }));
};
