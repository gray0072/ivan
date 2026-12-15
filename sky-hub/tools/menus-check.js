#!/usr/bin/env node
'use strict';

// Sky Hub — the menus after round 7 · group В (the menus regrouped; docs/game-ui.md rules 5, 6, 12): the Ops centre and the
// Departments are one 👷 Services screen, the grand programmes a screen of their own, Finance is the 🪙 Money screen without
// tabs, the pause has no Finance button.
//
//   node sky-hub/tools/menus-check.js        (a moment; exit 1 on a failure)
//
// It reads the code (no browser): every openScreen('<name>' …) of ui/, sim/, data/ and game.js names a panel of ui/screens.js;
// no caller opens the old tabs (`tab: 'ops' | 'depts' | 'analytics'`, `focus: 'prog'`; game.js still maps an old call for safety);
// the Money screen has no tabs, no Ops centre, no Departments, no programmes and no payback table; index.html has the 👷 button,
// the Services and Grand programmes panels and no pause Finance button, and its keys line says F money and S services;
// game.js opens the Services screen on S; no player text says "Ops centre" or "Finance" (one name for one place: Services and Money).
// Run it after moving a button or a screen; the screens themselves are looked at with tools/shots-menus.js.

const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const list = (d) => fs.readdirSync(path.join(root, d)).filter((f) => f.endsWith('.js')).map((f) => d + '/' + f);
const code = list('ui').concat(list('sim'), list('data').filter((f) => !/lang-|icons\.js/.test(f)), ['game.js']);

let fails = 0, oks = 0;
const check = (ok, what, extra) => { if (ok) oks++; else { fails++; console.log('FAIL ' + what + (extra ? ' ' + extra : '')); } };

// the panels of ui/screens.js
const screens = read('ui/screens.js'), panels = new Set();
for (const m of screens.matchAll(/^\s{4}(\w+): document\.getElementById\('(\w+)'\)/gm)) panels.add(m[1]);
check(panels.has('services') && panels.has('programmes') && panels.has('finance'), 'ui/screens.js has the panels services, programmes and finance', [...panels].join(' '));

// every openScreen call: a known panel, and no old tab
for (const f of code) {
  read(f).split('\n').forEach((line, i) => {
    for (const m of line.matchAll(/openScreen\('(\w+)'(,[^)]*)?\)/g)) {
      check(panels.has(m[1]), f + ':' + (i + 1) + ' openScreen names a panel', m[0]);
      if (f === 'game.js' && /opts\.tab|opts\.focus/.test(line)) continue;
      check(!/tab:\s*'(ops|depts|analytics)'|focus:\s*'prog'/.test(m[2] || ''), f + ':' + (i + 1) + ' opens an old Finance tab (use services / programmes)', m[0]);
    }
  });
}

// the Money screen
const fin = read('ui/finance.js');
check(!/finTabs|data-tab=/.test(fin), 'ui/finance.js draws no tabs');
check(!/OpsCenter\.|PeopleUI\.|ProgrammesUI\.|Programmes\.|paybackRows|Development\.payback/.test(fin), 'ui/finance.js draws no Ops centre, Departments, programmes or payback table');
check(/data-fold/.test(fin) && /tr\('Charts'\)/.test(fin), 'ui/finance.js has the folds and the Charts');

// index.html
const html = read('index.html');
check(/id="servicesBtn"/.test(html), 'index.html has the 👷 Services button');
check(/id="servicesPanel"/.test(html) && /id="progPanel"/.test(html), 'index.html has the Services and Grand programmes panels');
check(!/pauseFinanceBtn/.test(html), 'the pause has no Finance button');
check(/<b>F<\/b> money/.test(html) && /<b>S<\/b> services/.test(html), 'the keys line of How to play says F money and S services');
check(/src="ui\/services\.js\?v=\d+"/.test(html), 'index.html loads ui/services.js');

// game.js: the S key, the Services button
const game = read('game.js');
check(/case 'KeyS'[^\n]*services/.test(game) || /KeyS[\s\S]{0,200}openScreen\('services'/.test(game), 'game.js opens the Services screen on S');
check(/servicesBtn/.test(game), 'game.js wires the 👷 button');

// one name for one place: the player texts say Services and Money
for (const f of code.concat(['index.html'])) {
  read(f).split('\n').forEach((line, i) => {
    for (const m of line.matchAll(/tr\('((?:[^'\\]|\\.)*)'/g)) if (/Ops centre|Finance\b|Departments\b/.test(m[1])) check(false, f + ':' + (i + 1) + ' a player text names the old place', m[1].slice(0, 80));
    for (const m of line.matchAll(/data-i18n(?:-title)?="([^"]*)"/g)) if (/Ops centre|Finance\b/.test(m[1])) check(false, f + ':' + (i + 1) + ' a player text names the old place', m[1].slice(0, 80));
  });
}
for (const m of html.matchAll(/>([^<>]*(?:Ops centre|Finance\b)[^<>]*)</g)) check(false, 'index.html names the old place', m[1].slice(0, 80));

console.log(oks + ' ok, ' + (fails ? fails + ' FAILED' : 'none failed'));
process.exit(fails ? 1 : 0);
