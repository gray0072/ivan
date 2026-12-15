#!/usr/bin/env node
'use strict';

// Sky Hub — Space and Enter never press a button that spends money or cannot be undone (docs/game-ui.md rule 10; round 7 · A1: the grand
// programme's Buy carried the class `default`, so Space bought a level worth hundreds of millions).
//
//   node sky-hub/tools/default-check.js        (a moment; exit 1 on a failure)
//
// Screens.pressDefault (ui/screens.js) presses the focused button or else the first visible `.default` one of the open screen. This
// check reads ui/*.js and index.html: a button of a spending or irreversible action (data-prog, data-loan, data-ops, data-offer,
// data-promo, data-campaign, data-buy, data-pick, data-charge …) must not carry the class `default` — it takes `primary`, the same
// look. A dialog's own default stays Continue / Close / Back / Cancel / Start. Run it after adding a button to a screen.

const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const SPENDS = /data-(prog|loan|ops|offer|promo|campaign|buy|pick|hire|desk|upgrade|expand|svc|sell|demolish|do|go|adv)\b/;
const files = fs.readdirSync(path.join(root, 'ui')).filter((f) => f.endsWith('.js')).map((f) => 'ui/' + f).concat(['index.html']);

let fails = 0, defaults = 0;
for (const f of files) {
  fs.readFileSync(path.join(root, f), 'utf8').split('\n').forEach((line, i) => {
    // a `default` that is a class of a button on this line: class="… default …" or ' default' / 'default' in a class expression
    if (!/<button[^>]*class="[^"]*\bdefault\b|<button[^>]*class="btn[^"]*'[^']*\bdefault\b|' default'/.test(line)) return;
    defaults++;
    // the attribute that says what the button does, on the same button
    const btn = line.match(/<button[^>]*(class="[^"]*\bdefault\b[^>]*|class="btn[^>]*' default'[^>]*)>/);
    const text = btn ? btn[0] : line;
    if (SPENDS.test(text)) { fails++; console.log('FAIL ' + f + ':' + (i + 1) + ' a spending button is the keyboard default: ' + line.trim().slice(0, 140)); }
  });
}
console.log(defaults + ' default buttons looked at, ' + (fails ? fails + ' FAILED' : 'none spends money'));
process.exit(fails ? 1 : 0);
