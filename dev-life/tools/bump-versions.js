#!/usr/bin/env node
// Dev Life — bumps the ?v=N of every local <script src> / <link href> in index.html whose file changed.
//
// The integrator runs it after a merge, before tools/sw-build.js:
//   node dev-life/tools/bump-versions.js          — bump what changed, rewrite index.html and tools/versions.json
//   node dev-life/tools/bump-versions.js --check  — only list what would be bumped; exit 1 if anything is stale
//
// tools/versions.json keeps, per file, the hash of its content at its current version. A file whose hash
// differs (or has none recorded) gets ?v=N+1 and its new hash. The first run only records the hashes.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const INDEX = path.join(ROOT, 'index.html');
const STORE = path.join(__dirname, 'versions.json');
const check = process.argv.includes('--check');

const html = fs.readFileSync(INDEX, 'utf8');
const sha = (buf) => crypto.createHash('sha1').update(buf).digest('hex').slice(0, 12);
const hash = (file) => sha(fs.readFileSync(path.join(ROOT, file)));

// --since <commit>: with no versions.json yet, take the files' contents at that commit (the last time the
// versions were set by hand) as the recorded ones, so what changed after it is bumped now.
const sinceAt = process.argv.indexOf('--since');
const since = sinceAt > 0 ? process.argv[sinceAt + 1] : null;
let known = {};
const first = !fs.existsSync(STORE) && !since;
if (fs.existsSync(STORE)) known = JSON.parse(fs.readFileSync(STORE, 'utf8'));
else if (since) {
  const { execFileSync } = require('child_process');
  for (const m of html.matchAll(/(?:src|href)="([^":?#]+\.(?:js|css))\?v=\d+"/g)) {
    try { known[m[1]] = sha(execFileSync('git', ['show', since + ':./' + m[1]], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] })); }
    catch (e) { /* not in that commit: bumped now */ }
  }
}
const bumped = [];
const next = {};
const out = html.replace(/((?:src|href)=")([^":?#]+\.(?:js|css))\?v=(\d+)(")/g, (m, pre, file, v, post) => {
  if (!fs.existsSync(path.join(ROOT, file))) { console.error('missing file: ' + file); process.exitCode = 1; return m; }
  const h = hash(file);
  let n = +v;
  if (!first && known[file] !== h) { n += 1; bumped.push(file + ' ' + v + ' → ' + n); }
  next[file] = h;
  return pre + file + '?v=' + n + post;
});

if (check) {
  if (bumped.length) { console.log('stale versions:\n  ' + bumped.join('\n  ')); process.exit(1); }
  console.log(first ? 'no tools/versions.json yet — run without --check to record' : 'all versions current');
  process.exit(process.exitCode || 0);
}
if (out !== html) fs.writeFileSync(INDEX, out);
fs.writeFileSync(STORE, JSON.stringify(next, null, 1) + '\n');
console.log(first ? 'recorded ' + Object.keys(next).length + ' files' : bumped.length ? 'bumped:\n  ' + bumped.join('\n  ') : 'nothing changed');
