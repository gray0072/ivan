'use strict';

// Starglass — every script parses, every file index.html lists exists and every script of the game is listed; the logic loads in Node.
const fs = require('fs'), path = require('path'), vm = require('vm');
const load = require('../sim-load');
module.exports = { name: 'load', run() {
  const html = fs.readFileSync(path.join(load.root, 'index.html'), 'utf8');
  const listed = [...html.matchAll(/<script src="([^"?]+)\?v=\d+"/g)].map((m) => m[1]);
  for (const f of listed) new vm.Script(fs.readFileSync(path.join(load.root, f), 'utf8'), { filename: f });
  const walk = (d) => fs.readdirSync(path.join(load.root, d), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
  const lost = ['data', 'core', 'sim', 'art', 'render', 'ui'].flatMap(walk).filter((f) => f.endsWith('.js') && !listed.includes(f));
  if (lost.length) throw new Error('not in index.html: ' + lost.join(', '));
  load();
  return listed.length + ' scripts';
} };
