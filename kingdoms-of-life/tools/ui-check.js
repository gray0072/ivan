#!/usr/bin/env node
'use strict';

// Kingdoms of Life — the interface read from the code, no browser (docs/game-ui.md rules 5, 6, 10; docs/icons.md;
// AGENTS.md › Version query strings). It checks:
//   1. every UI.open('<name>' …) of ui/, sim/, data/ and game.js names a view of ui/ (UI.views.<name> = …), and
//      every view is opened from somewhere (a view nobody opens is dead code or a lost way in);
//   2. every way out `go: { kind: '…' }` of a refusal (sim/, data/, ui/, game.js) has a branch in ColonyUI.go and a
//      label in ColonyUI.goLabel (ui/colony.js), so its button leads to the place (rule 5); session 11b: also the realm
//      refusal's ways out (sim/realms.js);
//   3. the texts tools/i18n-check.js cannot see have a Russian entry: data-i18n / data-i18n-title of index.html,
//      trIn('place', '…') (the key '… [place]' or the text itself), Txt.why's refusals of ui/ (`why: '…'`);
//      (the literal texts passed to tr are tools/i18n-check.js's, the data tables' and sim/'s are tools/data-check.js's);
//   4. Space / Enter press only a safe button: every [data-default] button of ui/ is one of SAFE_DEFAULTS (close,
//      OK, continue, the result, the Earth screen, the split dialog's Cancel …) or one of the few allowed with a reason (a hunter's forced battle,
//      which closing starts anyway); Start's default is New game / Continue; game.js sends Space / Enter only to
//      UI.pressDefault / Start.pressDefault and the battle's keys never take them;
//   5. no sign drawn from a font: no CSS `content:` with a non-ASCII sign in styles.css, no canvas fillText of a
//      literal arrow, symbol or emoji in art/, render/, ui/ (the Icons engine draws them: docs/icons.md);
//   6. every local <script src> / <link href> of index.html has ?v=N, and the file exists.
//   7. session 14b: every darkWhy of the data has its words in Txt.darkWhy and the creature cards show the 🌑 chip.
//   9. session 15d: every kingdom with Leader names has its Leader creature (art/leaders.js), drawn facing its way and
//      walking only while it steps; the new blueprint's pop-up has a green Assemble and a grey Later.
//  10. session 16b: every playable kingdom (one of a chapter's `kingdoms` in data/chapters.js) has its flag's emblem drawn
//      in art/leaders.js and its creatures' colour in art/units.js (FILL); a chapter of six kingdoms gets the wider
//      window (`.six` in ui/chapter.js and its rule in styles.css). The cards' fit is measured in the browser
//      (overlap-shots `b16-start`, `ch6-start`).
//  11. session 16i: the finale "Life on the whole Earth" (ui/finale.js): its five parts (the thaw on chapter 6's map with
//      the map's tile drawings, the globe filling, the path of life, the last atlas card, the buttons), a tap on the stage
//      and Next going on (Space / Enter: Next, then the Earth screen), every button with its action and every way out
//      (the ✕ back to the Earth screen — every UI.open('finale' names its back —, the Earth screen, the Atlas and back,
//      a chapter's start card and back); the result opens it when Progress.finaleDue, the Earth screen once the campaign
//      is complete; the last atlas card with the spec's words; the script loaded after ui/results.js.
//   8. session 14d: every dwelling's look has its own picture in art/objects.js home(); the drift raft's card has its
//      button (data-act="raft") and its action, the realm refusal's way to the raft its label in ColonyUI.goLabel.
// Prints each failure ("FAIL …") and a count; exits 1 on any.
//
//   node kingdoms-of-life/tools/ui-check.js
// Run it after adding a window, a way out (go), a default button, a key or an asset link; with tools/i18n-check.js.

const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const list = (d) => fs.readdirSync(path.join(root, d)).filter((f) => f.endsWith('.js')).map((f) => d + '/' + f);
const code = list('ui').concat(list('sim'), list('data').filter((f) => !/lang-|icons\.js/.test(f)), list('data/maps'), list('core'), list('render'), list('art'), ['game.js']);
const src = Object.fromEntries(code.map((f) => [f, read(f)]));

let fails = 0, oks = 0;
const check = (ok, what) => { if (ok) oks++; else { fails++; console.log('FAIL ' + what); } };
const where = (f, s, i) => f + ':' + (s.slice(0, i).split('\n').length);

// the Russian table
const ctx = {};
vm.createContext(ctx);
vm.runInContext(read('data/lang-ru.js') + ';this.T = TEXT_RU;', ctx);
const RU = ctx.T, hasRu = (k) => Object.prototype.hasOwnProperty.call(RU, k);

// ── 1. the views ──
const views = new Set();
for (const f of list('ui')) for (const m of src[f].matchAll(/UI\.views\.(\w+)\s*=/g)) views.add(m[1]);
const opened = new Set();
for (const f of code) {
  for (const m of src[f].matchAll(/UI\.open\(\s*'(\w+)'/g)) { opened.add(m[1]); check(views.has(m[1]), where(f, src[f], m.index) + " UI.open('" + m[1] + "') names no view"); }
  // a view named through a table of names (game.js' HUD chips: { cDay: 'threat', … }[b.id]), or `back: { name: '…' }`
  for (const m of src[f].matchAll(/(?:name: |: )'(\w+)'(?=[,}\s])/g)) if (views.has(m[1])) opened.add(m[1]);
}
for (const v of views) check(opened.has(v), 'the view ' + v + ' is never opened (UI.open)');

// ── 2. the ways out ──
const colony = src['ui/colony.js'];
const goFn = colony.slice(colony.indexOf('function go(g, back)'), colony.indexOf('// ── a molecule of life'));
const labelFn = colony.slice(colony.indexOf('function goLabel'), colony.indexOf('\n  }\n', colony.indexOf('function goLabel')));
const handled = new Set([...goFn.matchAll(/g\.kind === '(\w+)'/g)].map((m) => m[1]));
const labelled = new Set([...labelFn.matchAll(/go\.kind === '(\w+)'/g)].map((m) => m[1]));
check(handled.size > 5, 'ui/colony.js: ColonyUI.go found with its branches (' + [...handled].join(' ') + ')');
const kinds = new Set();
for (const f of code) for (const m of src[f].matchAll(/go(?:Btn)?\(?\s*[:(]\s*\{\s*kind:\s*'(\w+)'/g)) {
  kinds.add(m[1]);
  check(handled.has(m[1]), where(f, src[f], m.index) + " a way out of kind '" + m[1] + "' has no branch in ColonyUI.go");
  check(labelled.has(m[1]) || m[1] === 'survival', where(f, src[f], m.index) + " a way out of kind '" + m[1] + "' has no label in ColonyUI.goLabel");
}
// session 11b: the ways out of a realm refusal (sim/realms.js realmWayOut returns them as plain objects)
if (src['sim/realms.js']) for (const m of src['sim/realms.js'].matchAll(/\{ kind: '(\w+)'/g)) {
  kinds.add(m[1]);
  check(handled.has(m[1]), where('sim/realms.js', src['sim/realms.js'], m.index) + " a realm way out of kind '" + m[1] + "' has no branch in ColonyUI.go");
  check(labelled.has(m[1]), where('sim/realms.js', src['sim/realms.js'], m.index) + " a realm way out of kind '" + m[1] + "' has no label in ColonyUI.goLabel");
}

// ── 3. the texts i18n-check cannot see ──
const html = read('index.html');
for (const m of html.matchAll(/data-i18n(?:-title)?="([^"]+)"/g)) check(hasRu(m[1]), 'index.html: data-i18n-title "' + m[1] + '" has no Russian entry');
for (const m of html.matchAll(/<(\w+)[^>]*\sdata-i18n(?:\s[^>]*)?>([^<]+)</g)) check(hasRu(m[2].trim()), 'index.html: data-i18n "' + m[2].trim() + '" has no Russian entry');
for (const f of code) {
  for (const m of src[f].matchAll(/trIn\(\s*'(\w+)',\s*'((?:\\'|[^'])+)'/g)) {
    const s = m[2].replace(/\\'/g, "'");
    check(hasRu(s + ' [' + m[1] + ']') || hasRu(s), where(f, src[f], m.index) + ' trIn ' + m[1] + ' "' + s + '" has no Russian entry');
  }
  if (!f.startsWith('ui/')) continue;
  for (const m of src[f].matchAll(/why: '((?:\\'|[^'])+)'/g)) {
    const s = m[1].replace(/\\'/g, "'");
    check(hasRu(s), where(f, src[f], m.index) + ' the refusal "' + s.slice(0, 60) + '" has no Russian entry');
  }
}

// ── 4. Space / Enter ──
// the acts a [data-default] button may have: none of them spends or cannot be undone
const SAFE_DEFAULTS = new Set(['close', 'ok', 'cont', 'result', 'earth', 'play', 'sCancel', 'cancel', 'disNo', 'finale']);   // disNo: "Dismiss?" → Cancel (session 15b); finale: the finale plays (session 16i)
// allowed with a reason: the forced battle of a hunter (closing its card starts it anyway); restarting a chapter that is
// lost and has no checkpoint (nothing is left to lose)
// a later chapter's Start (the saved games stay beside it, sim/games.js)
const ALLOWED = { fight: /forced/, restart: /No checkpoint yet/, start: /diffPick/ };
for (const f of list('ui')) {
  const s = src[f];
  for (const m of s.matchAll(/data-act="(\w+)"[^>'"]*data-default|data-default[^>'"]*data-act="(\w+)"/g)) {
    const act = m[1] || m[2];
    if (SAFE_DEFAULTS.has(act)) { oks++; continue; }
    const ctxLines = s.slice(Math.max(0, m.index - 700), m.index);
    check(ALLOWED[act] && ALLOWED[act].test(ctxLines), where(f, s, m.index) + ' Space / Enter would press "' + act + '" (rule 10: a safe default only)');
  }
}
const game = src['game.js'];
const keyFn = game.slice(game.indexOf('function key(e)'), game.indexOf('const CHEATS =', game.indexOf('function key(e)')));
// the branch of Space / Enter in game.js: only the two pressDefault calls, then return — and before the battle's keys
const spaceBranch = (keyFn.match(/if \(e\.code === 'Space'[^{]*\{([\s\S]*?)\n    \}/) || [])[1] || '';
check(spaceBranch && spaceBranch.replace(/UI\.(isOpen|pressDefault)\(\)|Start\.(visible|pressDefault\(\))|e\.preventDefault\(\)|[\s?:&;()]|if|return/g, '') === '' &&
  keyFn.indexOf("'Space'") < keyFn.indexOf('BattleUI.key'), "game.js: Space / Enter go only to UI.pressDefault / Start.pressDefault, before the battle's keys");
const bsrc = src['ui/battle.js'], battleKeys = bsrc.slice(bsrc.indexOf('function key('), bsrc.indexOf('function key(') + 1500);
check(/\(k === 'Space' \|\| k === 'Enter' \|\| k === 'NumpadEnter'\) return true;/.test(battleKeys), "ui/battle.js: in battle Space / Enter are swallowed and do nothing");
const start = src['ui/start.js'];
check(/newBtn'\)\.toggleAttribute\('data-default'/.test(start) && /contBtn'\)\.toggleAttribute\('data-default'/.test(start) && /Games\.full\(\)\) UI\.open\('games'/.test(start) && !/Save\.clear\(/.test(src['game.js'] + start + src['ui/chapter.js']),
  'ui/start.js: the default is New game or Continue, and a new game never deletes an unfinished one (no place left: the list of the saved games)');

// ── 5. no sign from a font ──
const SIGN = /[\u2190-\u21ff\u2600-\u27bf\u2b00-\u2bff\u{1f000}-\u{1faff}\u2713\u2714\u2715\u2716\u2605\u2606\u25b2-\u25c4]/u;
const css = read('styles.css');
for (const m of css.matchAll(/content:\s*(['"])(.*?)\1/g)) check(!/[^\x00-\x7f]/.test(m[2]) || /^\\/.test(m[2]), 'styles.css:' + css.slice(0, m.index).split('\n').length + ' CSS content with a sign from a font: ' + m[2]);
for (const f of code.filter((f) => /^(art|render|ui)\//.test(f))) {
  for (const m of src[f].matchAll(/(?:fillText|strokeText)\(\s*(['"`])((?:\\.|(?!\1).)*)\1/g)) check(!SIGN.test(m[2]), where(f, src[f], m.index) + ' a canvas text with a sign from a font: ' + m[2] + ' (use Icons.drawText)');
  for (const m of src[f].matchAll(/<option[^>]*>([^<]*)</g)) check(!SIGN.test(m[1]), where(f, src[f], m.index) + ' an <option> with a sign: ' + m[1]);
}

// ── 6. the asset links ──
for (const m of html.matchAll(/<(?:script[^>]*\ssrc|link[^>]*\shref)="([^"]+)"/g)) {
  const u = m[1];
  if (/^(https?:|data:|#)/.test(u) || /\.(webmanifest|png|svg|ico)(\?|$)/.test(u)) continue;
  check(/\?v=\d+$/.test(u), 'index.html: ' + u + ' has no ?v=N');
  check(fs.existsSync(path.join(root, u.replace(/\?.*$/, ''))), 'index.html: ' + u + ' does not exist');
}

// ── 7. session 14b: the 🌑 chip ──
// every reason a creature lives in the dark (`darkWhy` of data/units.js) has its words in Txt.darkWhy (ui/text.js),
// and the three creature cards (the Nest's numbers, the battle panel, the atlas) show the chip
{
  const why = new Set([...src['data/units.js'].matchAll(/darkWhy: '(\w+)'/g)].map((m) => m[1]));
  const txt = src['ui/text.js'], fn = txt.slice(txt.indexOf('darkWhy(u) {'), txt.indexOf('darkChip(u)'));
  for (const w of why) check(fn.includes("case '" + w + "':"), 'ui/text.js Txt.darkWhy: no words for darkWhy \'' + w + '\'');
  for (const f of ['ui/colony.js', 'ui/battle.js', 'ui/atlas.js']) check(/Txt\.darkChip\(/.test(src[f]), f + ': a creature card without the 🌑 chip (Txt.darkChip)');
}

// ── 8. session 14d: the dwellings' pictures, the drift raft's card ──
{
  const looks = new Set([...src['data/objects.js'].matchAll(/look: '(\w+)'/g)].map((m) => m[1]));
  const art = src['art/objects.js'];
  for (const k of looks) check(art.includes("look === '" + k + "'"), 'art/objects.js home(): no picture of its own for the dwelling look \'' + k + '\'');
  const cards = src['ui/cards.js'];
  check(cards.includes('data-act="raft"') && /\n\s+raft: \(\) => \{/.test(cards), 'ui/cards.js: the drift raft\'s card without its button or its action');
  check(/go\.raft\)?[^\n]*tr\('To the drift raft'\)/.test(src['ui/colony.js']), 'ui/colony.js ColonyUI.goLabel: no label for the way to the drift raft');
}

// ── 9. session 15d: the Leaders and the new blueprint's buttons ──
// every kingdom with Leader names has its own Leader creature in art/leaders.js (a drawing and the hand on the pole),
// render/adventure.js draws them facing the way they step with their walk only while a step is drawn; the new
// blueprint's pop-up (game.js) has a green Assemble and a grey Later as its closing button (the owner's note 8)
{
  const art = src['art/leaders.js'], hands = (art.match(/const HANDS = \{([^}]*)\}/) || [])[1] || '';
  const kc = {}; vm.createContext(kc); vm.runInContext(src['data/kingdoms.js'] + ';this.K = KINGDOMS;', kc);
  for (const k of Object.keys(kc.K).filter((k) => kc.K[k].leaderNames.length)) {
    check(new RegExp('\\n    ' + k + '\\(ctx, u, ph, two, lw\\)').test(art), 'art/leaders.js: no Leader creature for the kingdom ' + k);
    check(new RegExp('\\b' + k + ': \\[').test(hands), 'art/leaders.js HANDS: no hand on the pole for ' + k);
  }
  check(/Art\.leader\(G\.kingdom, ctx, [^\n]*face: face\[l\.id\][^\n]*walk: p0\.t < 1 \? p0\.t : null/.test(src['render/adventure.js']), 'render/adventure.js: the Leaders are not drawn facing their way, walking only while they step');
  const bp = game.slice(game.indexOf("GameEvents.on('blueprint'"), game.indexOf("GameEvents.on('visited'"));
  check(/class="btn primary" data-act="asm"/.test(bp) && /ok: \{ text: tr\('Later'\), cls: 'btn' \}/.test(bp), 'game.js: the new blueprint\'s pop-up is not a green Assemble and a grey Later');
}

// ── 10. session 16b: the six kingdoms: each playable one's emblem and creature colour; the wider window for six ──
{
  const kc = {}; vm.createContext(kc); vm.runInContext(src['data/kingdoms.js'] + ';this.K = KINGDOMS;', kc);
  const lists = [...src['data/chapters.js'].matchAll(/\n\s+kingdoms: \[([^\]]*)\]/g)].map((m) => m[1].match(/'(\w+)'/g).map((q) => q.slice(1, -1)));
  const playable = [...new Set(lists.flat())], art = src['art/leaders.js'], fill = (src['art/units.js'].match(/const FILL = \{([^}]*)\}/) || [])[1] || '';
  check(playable.length >= 6, 'data/chapters.js: fewer than six playable kingdoms (' + playable.join(', ') + ')');
  for (const k of playable) {
    const K = kc.K[k];
    if (!K) { check(false, 'data/chapters.js names the unknown kingdom ' + k); continue; }
    // (the Microworld's cell is the emblem's last branch, drawn for any other kind)
    check(art.includes("kind === '" + K.emblem + "'") || K.emblem === 'cell', 'art/leaders.js emblem(): the flag emblem \'' + K.emblem + '\' of ' + k + ' is not drawn');
    check(new RegExp('\\b' + k + ": '#").test(fill), 'art/units.js FILL: no creature colour for ' + k);
  }
  if (lists.some((l) => l.length > 5)) {
    check(/kings\.length > 5 \? ' six' : ''/.test(src['ui/chapter.js']), 'ui/chapter.js: six kingdoms without the wider window (.six)');
    check(/\.win\.chapterWin\.six \.panel \{ width: min\(700px, calc\(100vw - 40px\)\); \}/.test(css), 'styles.css: no wider chapter window for six kingdoms');
  }
}

// ── 11. session 16i: the finale ──
{
  const f = src['ui/finale.js'] || '', res = src['ui/results.js'];
  check(/UI\.views\.finale = /.test(f), 'ui/finale.js: no view finale');
  for (const n of [1, 2, 3, 4]) check(new RegExp('part === ' + n + '\\b').test(f), 'ui/finale.js: no part ' + n);
  check(/part: 5/.test(f) && /partHtml\(5, data\)/.test(f), 'ui/finale.js: no part 5 (the buttons)');
  // the parts: the thaw with 16e's ice sheet and hard frost, the globe's fill, the six pictures, the atlas card
  check(/A\.iceSheet\(/.test(f) && /A\.hardFrost\(/.test(f) && /tileArt: \{ paint: paintTile, iceSheet: drawIceSheet, hardFrost/.test(src['render/adventure.js']), 'ui/finale.js: the thaw does not draw with the map\'s tiles (Render.tileArt)');
  check(/Art\.globe\([^\n]*fill/.test(f) && /function globeFill/.test(src['art/mentors.js']), 'ui/finale.js: the globe does not fill (Art.globe fill)');
  check(/PATH_ART = \[/.test(f) && (f.match(/\n    \(c, s\) =>/g) || []).length === 6, 'ui/finale.js: the path of life is not six pictures');
  check(/AtlasUI\.picture\('wholeEarth'/.test(f) && /addAtlas\(\{ wholeEarth: 1 \}\)/.test(f), 'ui/finale.js: the last atlas card is not shown or not opened');
  // a tap on the stage and Next go on; Space / Enter press Next in parts 1–4 and the Earth screen in part 5
  check(/class="fnStage" data-act="cont"/.test(f) && /data-act="cont" data-default/.test(f) && /data-act="earth" data-default/.test(f), 'ui/finale.js: the stage tap, Next or the Earth screen is not the default');
  // every button has its action, every action a button
  const acts = new Set([...f.matchAll(/data-act="(\w+)"/g)].map((m) => m[1]));
  const body = f.slice(f.indexOf('actions: {'), f.indexOf('\n      }\n', f.indexOf('actions: {')));
  for (const a of acts) check(new RegExp('\\n\\s+' + a + ': ').test(body), "ui/finale.js: the button data-act=\"" + a + "\" has no action");
  for (const a of ['cont', 'earth', 'atlas', 'pick', 'ch']) check(acts.has(a), 'ui/finale.js: no button ' + a);
  // the ways out come back: the Atlas and a chapter's start card to part 5, the ✕ and the Earth screen to data.back
  check(/UI\.open\('atlas', \{ back: \{ name: 'finale', data: \{ part: 5/.test(f) && /UI\.open\('chapterStart', \{ n: \+b\.dataset\.n, back: \{ name: 'finale'/.test(f) && /UI\.open\(back\.name, back\.data\)/.test(f),
    'ui/finale.js: the Atlas, a chapter or the Earth screen does not lead back');
  for (const file of code) for (const m of src[file].matchAll(/UI\.open\('finale', \{([^\n]*)/g)) check(/\bback\b/.test(m[1]), where(file, src[file], m.index) + " UI.open('finale') without its back (the ✕ must lead to the Earth screen)");
  // who opens it: the result once (Progress.finaleDue / markFinale), the Earth screen once the campaign is complete
  check(/Progress\.finaleDue\(R\) \? '<button class="btn primary" data-act="finale" data-default>/.test(res) && /Progress\.markFinale\(R\)/.test(res), 'ui/results.js: the result does not open the finale when it is due');
  check(/done = Progress\.campaignDone\(\)/.test(res) && /done \? finBtn\(true\)/.test(res) && /The campaign is complete/.test(res), 'ui/results.js: the Earth screen does not show the campaign complete with the finale');
  check(/finaleDue\(res\)/.test(src['sim/save.js']) && /campaignDone\(\)/.test(src['sim/save.js']), 'sim/save.js: no Progress.finaleDue or campaignDone');
  check(/wholeEarth: \{[^\n]*title: 'Life on the whole Earth'/.test(src['data/atlas.js']) && src['data/atlas.js'].includes("fact: 'From one cell to the whole planet. All life you met is one family, and you are part of it.'"), 'data/atlas.js: the last card "Life on the whole Earth" is not the spec\'s');
  check(html.indexOf('ui/finale.js') > html.indexOf('ui/results.js') && html.indexOf('ui/finale.js') > html.indexOf('ui/atlas.js'), 'index.html: ui/finale.js not loaded after ui/results.js and ui/atlas.js');
}

console.log('ui-check: ' + oks + ' ok, ' + views.size + ' views, ways out: ' + [...kinds].sort().join(' ') + (fails ? ' — ' + fails + ' FAILED' : ''));
process.exit(fails ? 1 : 0);
