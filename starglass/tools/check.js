#!/usr/bin/env node
'use strict';

// Starglass — all checks, each tools/checks/*.js in a process of its own, up to 4 at the same time (they share the 4 CPUs
// of tools/t.js). Aim: the whole run in about a minute; a long check is split into parts that do not need each other.
//   node starglass/tools/t.js starglass/tools/check.js [name…]
// A check exports { name, run() → a short line } and throws on a failure; run may be async.

const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'checks');
if (process.argv[2] === '--one') {
  const c = require(path.join(dir, process.argv[3]));
  Promise.resolve().then(() => c.run()).then((line) => console.log('ok    ' + c.name + ': ' + (line || '')),
    (e) => { console.log('FAIL  ' + c.name + ': ' + (e && e.stack || e)); process.exitCode = 1; });
} else {
  const want = process.argv.slice(2);
  const list = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && (!want.length || want.includes(f.slice(0, -3))));
  const timed = list.filter((f) => /-speed\.js$/.test(f)), queue = list.filter((f) => !timed.includes(f));   // the timed ones alone, at the end
  let failed = 0;
  const one = (list) => new Promise((done) => {
    const f = list.shift();
    if (!f) return done();
    const t0 = Date.now(), p = spawn(process.execPath, [__filename, '--one', f]);
    let out = '';
    p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
    p.on('close', (code) => { if (code) failed++; console.log(out.trimEnd() + '  (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)'); one(list).then(done); });
  });
  Promise.all([one(queue), one(queue), one(queue), one(queue)]).then(() => one(timed)).then(() => { console.log(failed ? 'FAIL: ' + failed + ' of ' + list.length : 'ALL OK: ' + list.length + ' checks'); process.exit(failed ? 1 : 0); });
}
