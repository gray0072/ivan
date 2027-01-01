'use strict';

// Kingdoms of Life — the final UI sweep, a steps file for tools/cdp.js (docs/testing.md; the idea of
// sky-hub/tools/shots-overlap.js). On the reference phone (873 × 393, Poco X3 Pro in landscape) and two more sizes
// (740 × 360, a small phone; 1024 × 600, a small tablet), in Russian (the longest texts) and English, it opens every
// screen: the start, the mentor's hint, the tutorial bar, a Nest card on day 1 that keeps the Algae Garden's Sugar and
// the hint when the Sugar is down to it (session 8b), the Nest card's Max stopped at a settlement's Sugar (9a), the map with its HUD, labels and toasts, the town (its
// scene, a process tile short of an atom, the split dialog of its rows, a Nest card, the Build hall, a process building, the Exchange and
// its warning on Sugar given for carbon), a Nest's
// Evolution, a settlement site with part of a stack left, a settlement, the capital with its Leader away, a site that
// vanishes in the catastrophe (session 7c), a Sunken Carcass's choice, a Tide Pool, the Jellyfish Polyps' hire box, a
// group that offers to join, a settlement's Shell Wall (session 8a), the Blueprint Book, the assembly screen (Basic, Advanced; session 10a:
// the first glucose with its ready part and "all" buttons, an Advanced H with "all"), the Leader card,
// a battle's confirm card (and a costly victory's), the battle field with an attack preview, a shooter's turn with its
// aims, a melee attack's side arrows and a side switched (session 7b), a split group with the sea cucumbers and the
// comfort line, the Shell Wall on the field (session 9b), the map layers' legends (Life under the tutorial line on day 1,
// Danger and Life mid-way; session 10c), a battle's result, the week's pop-up, the fossil map with one piece and with the
// bed marked, the bed's card with Dig (session 10d), the Radiolarian Swarm's hire box and an atlas card's "See also"
// buttons (session 10f), a warning
// toast over a window, the menu, the atlas and a card, the catastrophe, the result, the Earth screen, chapter 2 (session
// 11a: the Earth screen with it open, its start card and the question about a saved game, its map, the River's card) — and after each
// measures the boxes of the page and logs a "PROBLEM <size> <lang> <screen>: …" line for
//   - a text cut in its box (scrollWidth > clientWidth on a button, a chip, a label, a heading, a toast),
//   - a button or a chip outside the viewport (and not inside a box that scrolls to it),
//   - a touch target smaller than 40 px (a button, a chip, a [data-act]),
//   - two buttons over each other, a toast over a button of the open window or the pop-up, HUD chips over each other,
//   - a button covered by something else at its centre (a toast, another panel);
// and takes a PNG <size>-<lang>-<screen>.png. Look at the pictures: the measures do not see a canvas (the map's labels,
// the battle field) nor an ugly but tidy box.
//
//   node --experimental-websocket tools/cdp.js kingdoms-of-life/tools/overlap-shots.js <out-dir> --limit 600
//   SIZES=873x393,740x360,1024x600 (default)  LANGS=ru,en (default; the extra sizes in Russian only, EXTRA_LANGS=ru,en for both)
//   Swedish (long words): LANGS=sv EXTRA_LANGS=sv SIZES=873x393,740x360
//   SCREENS=start,map,… picks some (the names below)

const SIZES = (process.env.SIZES || '873x393,740x360,1024x600').split(',');
const LANGS = (process.env.LANGS || 'ru,en').split(',');
const EXTRA_LANGS = (process.env.EXTRA_LANGS || 'ru').split(',');
const PICK = process.env.SCREENS ? process.env.SCREENS.split(',') : null;

// notes 2 · battle screens: fight-defeat (Back green on an expected defeat), battle-way (the shortest way drawn as dots)
// session 11b screens: realm-refuse, realm-mixed, realm-leader, realm-meet, realm-nest, realm-lookout (chapter 2)
// session 11d screens: ch2-fight, ch2-forest, ch2-crush, ch2-web, ch2-shore, ch2-boss, ch2-nitrogen, ch2-atlas-card
// session 11e screens: pulse-threat1, pulse-threat1-bottom, pulse-threat2, pulse-danger, pulse-win, pulse-win-bottom,
// pulse-garden, ch2-fossil-map, pulse-catastrophe, pulse-catastrophe-bottom, pulse-result, pulse-result-chain, pulse-loss,
// pulse-loss-chain (chapter 2)
// session 11i screens: i11-advice, i11-dna, i11-keep (chapter 2 polish)
// session 11c screens: land-meadow, land-capital, land-dry, land-roots, land-asm-water, land-town, land-asm-chl,
// land-asm-lig, land-asm-ozone, land-air, land-humus (chapter 2)
// session 12a screens: earth-ch3, ch3-start, ch3-map, ch3-swamp (chapter 3's frame)
// session 13a screens: earth-ch4, ch4-start, ch4-start-bottom, ch4-map, ch4-rift, ch4-desert (chapter 4's frame)
// session 14a screens: earth-ch5, ch5-start, ch5-start-bottom, ch5-map, ch5-delta, ch5-gondwana (chapter 5's frame)
// session 16a screens: earth-ch6, ch6-start, ch6-start-bottom, ch6-map, ch6-lake, ch6-shelf (chapter 6's frame)
// session 16c screens: t16-hud, t16-temp, t16-temp-bottom, t16-stock, t16-hint, t16-hungry, t16-slot, t16-creature, t16-battle,
// t16-pulse (chapter 6's climate and warm blood)
// session 16b screens: b16-start, b16-map, b16-leader (the Mammals: six kingdom cards, both Leaders, the Leader card)
// session 16e screens: e16-hud, e16-warn-ice, e16-cool-warn, e16-cool-near, e16-cool-risk, e16-threat1, e16-threat1-bottom,
// e16-banner1, e16-pulse1, e16-pulse1-bottom, e16-sea-warn, e16-sea-near, e16-sea-risk, e16-threat2, e16-threat2-bottom,
// e16-banner2, e16-pulse2, e16-pulse2-bottom, e16-bridge-hint, e16-ice-home, e16-banner3, e16-cat, e16-cat-bottom,
// e16-result, e16-result-chain, e16-result-bottom, e16-loss, e16-loss-chain, e16-boss-card (chapter 6's catastrophe)
// session 16i screens: i16-result, i16-thaw, i16-globe, i16-path, i16-card, i16-end, i16-pick, i16-earth (the finale "Life on
// the whole Earth" after chapter 6's win, the Earth screen complete)
// session 14b screens: b14-start, b14-battle, b14-unit, b14-nest (the dinosaurs, the 🌑 chip)
// session 15b screens: s15b-settle, s15b-town, s15b-picked, s15b-dismiss, s15b-creature, s15b-signs, s15b-nest-signs,
// s15b-leader, s15b-skill, s15b-join, s15b-battle (stacks and creature cards)
// session 15d screens: s15d-map, s15d-atlas, s15d-bp, s15d-quest, s15d-lair (the look of the Leaders and of my things)
// session 15a screens: s15a-chip, s15a-beside, s15a-select, s15a-leader-meet, s15a-meet, s15a-meet-picked, s15a-meet-mols
// (the map's tap model and the meeting of Leaders)
// notes 2 · map screens: n2-move, n2-snow-card, n2-fossil (the move dialog at the most, Marine Snow beside a wild group, the fossil toast)
// session 14c screens: l14-hud, l14-light, l14-light-bottom, l14-threat, l14-pulse, l14-pulse-bottom, l14-hud-dark, l14-light-dark,
// l14-light-dark-bottom, l14-starve, l14-surv, l14-surv-bottom, l14-nest, l14-refuse, l14-join, l14-asm-sucrose, l14-asm-melanin,
// l14-asm-collagen (chapter 5's light and the dark)
// session 16f screens: f16-welcome, f16-goal, f16-goal-card, f16-goal-home, f16-goal-capital, f16-warm-night, f16-together,
// f16-quest, f16-quiz-wrong, f16-salt, f16-salt-bottom, f16-iceage, f16-laetoli, f16-family, f16-messel (chapter 6's learning)
// session 16d screens: d16-battle, d16-pack, d16-lair, d16-boss, d16-lookout, d16-dwelling, d16-asm-glycerol, d16-asm-fat,
// d16-asm-taurine (chapter 6's creatures, battle and things)
// session 16h screens: h16-nests, h16-antnest, h16-lake, h16-savanna, h16-jungle, h16-fat (chapter 6's drawings: two
// dwellings, battles on three new fields with the tall mammoth, the empty fat assembly)
// session 14d screens: d14-dwelling, d14-boss, d14-lookout, d14-raft, d14-raftno, d14-battle, d14-reef (chapter 5's creatures and things)
// session 13c screens: w13-hud, w13-cal, w13-cal-bottom, w13-waterhole, w13-leader, w13-week, w13-dry, w13-meadow,
// w13-asm-salt, w13-asm-treh (chapter 4's water)
// session 12b screens: b12-start, b12-rooted, b12-nest, b12-standoff, b12-result (Flora)
// session 13b screens: b13-start, b13-map, b13-bask, b13-unit, b13-boom, b13-nest (the Reptiles)
// session 13d screens: d13-dwelling, d13-guard, d13-boss, d13-fissure, d13-lookout, d13-battle, d13-unit (chapter 4's creatures and things)
// session 12c screens: ch3-asm-coal, ch3-asm-pinene, ch3-bog, ch3-bog-bottom, ch3-bog-paused, ch3-air, ch3-air-bottom,
// ch3-fire-warn, ch3-fire-map, ch3-burnt, ch3-charcoal (chapter 3's air and carbon)
// session 12e screens: e12-hud, e12-warn, e12-home-dry, e12-threat1, e12-threat1-bottom, e12-survival, e12-survival-bottom,
// e12-banner1, e12-pulse1, e12-pulse1-bottom, e12-hud2, e12-garden, e12-banner2, e12-cat, e12-cat-bottom, e12-result,
// e12-result-chain, e12-loss, e12-loss-bottom, e12-boss, e12-start, e12-earth (chapter 3's two pulses)
// session 13e screens: e13-hud, e13-warn, e13-pulse-warn, e13-pulse-risk, e13-threat1, e13-threat1-bottom, e13-threat2-bottom,
// e13-survival, e13-survival-bottom, e13-banner1, e13-pulse1, e13-pulse1-bottom, e13-hud2, e13-banner2, e13-banner2-flags,
// e13-cat, e13-cat-bottom, e13-result, e13-result-chain, e13-map-after, e13-loss, e13-loss-bottom, e13-boss, e13-dug,
// e13-fosmap, e13-start, e13-start-bottom (chapter 4's two pulses)
// session 14e screens: e14-hud, e14-warn-dark, e14-bridge, e14-pulse-near, e14-pulse-risk, e14-threat1, e14-threat1-bottom,
// e14-survival, e14-banner1, e14-pulse1, e14-pulse1-bottom, e14-sea-hint, e14-hud2, e14-impact-warn, e14-impact-near,
// e14-threat2, e14-threat2-bottom, e14-banner2, e14-pulse2, e14-pulse2-bottom, e14-air, e14-air-bottom, e14-crater,
// e14-banner3, e14-cat, e14-cat-bottom, e14-result, e14-result-chain, e14-result-bottom, e14-loss, e14-loss-chain,
// e14-boss-card (chapter 5's catastrophe)
// session 12d screens: d12-leader, d12-fly, d12-unit, d12-boss, d12-townhall, d12-townref, d12-town (chapter 3's creatures, the town)
// session 11f screens: f11-start, f11-welcome, f11-goal, f11-realm, f11-goal-land, f11-quest, f11-quiz-wrong, f11-twins,
// f11-water-end, f11-fossil, f11-pulse-warn (chapter 2's learning)
// session 12f screens: f12-welcome, f12-goal, f12-goal-dry, f12-flyer, f12-fight, f12-quest, f12-quiz-wrong, f12-starch,
// f12-seedegg-end, f12-dying, f12-joggins (chapter 3's learning)
// session 13f screens: f13-welcome, f13-goal, f13-goal-settle, f13-waterhole, f13-town, f13-bask, f13-quest, f13-quiz-wrong,
// f13-desert, f13-sugars, f13-log, f13-ghost, f13-asm-salt, f13-asm-vitd (chapter 4's learning)
// session 15c screens: c15-built, c15-settop, c15-settop3, c15-hall, c15-list, c15-list-gar, c15-list-troops, c15-incard-list,
// c15-stock, c15-stock-sugar (the owner's notes 4, 7, 10, 20: settlement levels, the build's celebration, the stock
// card's makers and users, the colonies list with its tabs and names)
// session 14f screens: f14-welcome, f14-light, f14-goal, f14-goal-card, f14-goal-capital, f14-capital, f14-starve, f14-quest,
// f14-quiz-wrong, f14-light-card, f14-tanis, f14-jehol, f14-sugar, f14-lived, f14-loss0 (chapter 5's learning, a loss with no biome)
// session 14g screens: g14-way, g14-warn, g14-light, g14-result, g14-result-bottom (the key moments of a chapter 5 game)
// session 16g screens: g16-fight, g16-warn, g16-threat, g16-result, g16-result-bottom (the key moments of a chapter 6 game)
// session 16h playtest screens: p16-goal-sugar, p16-goal-wait, p16-settle (the goal line's new ways in chapter 6, the site's
// card on the eve of the Great Cooling)
// balance 4-5b screens: bal2-sea-win, bal2-sea-win-bottom (the High Sea's window with the crocodiles' line)
// session 11g2 screens: g2-air-home, g2-no-land, g2-threat, g2-threat-bottom, g2-survival (chapter 2's two late warnings)
// notes 2 · evolution screens: n2evo-lunataspis, n2evo-lunataspis-bottom, n2evo-lichen, n2evo-lichen-bottom (the Evolution
// window's before → after lines, the trade and the table)
// the measures, in the page → a list of problems
const MEASURE = `(() => {
  const W = innerWidth, H = innerHeight, out = [];
  const vis = (e) => {
    if (!e || !e.isConnected) return null;
    for (let p = e; p && p !== document.body; p = p.parentElement) { if (p.hidden) return null; const cs = getComputedStyle(p); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return null; }
    const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 ? b : null;
  };
  const name = (e) => {
    const t = (e.textContent || e.getAttribute('aria-label') || e.title || '').replace(/\\s+/g, ' ').trim().slice(0, 34);
    return (e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\\s+/).join('.') : '')) + (t ? ' "' + t + '"' : '');
  };
  const hit = (a, b, m) => a.left < b.right - m && a.right > b.left + m && a.top < b.bottom - m && a.bottom > b.top + m;
  // a box that scrolls (the window's body): what is outside the viewport inside it is reached by scrolling
  const scroller = (e) => { for (let p = e.parentElement; p; p = p.parentElement) { const cs = getComputedStyle(p); if (/(auto|scroll)/.test(cs.overflowY + cs.overflowX) && (p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1)) return p; } return null; };
  // on top at its centre (not under a window's backdrop, a toast or another panel)
  const onTop = (e, b) => { const x = Math.min(W - 1, Math.max(0, b.left + b.width / 2)), y = Math.min(H - 1, Math.max(0, b.top + b.height / 2)); const t = document.elementFromPoint(x, y); return { ok: !t || e.contains(t) || t.contains(e), by: t }; };
  const buttons = [...document.querySelectorAll('button, [data-act], .chip, .toast.tap')].filter((e) => !e.closest('button') || e.closest('button') === e).map((e) => [e, vis(e)]).filter((x) => x[1]);
  const top = buttons.filter(([e, b]) => onTop(e, b).ok);
  // 1. a text cut in its box
  for (const e of document.querySelectorAll('button, .chip, .toast, .tutBar, h1, h2, h3, .lead, .kCard small, .kTrait, .cost, label, .tag, .eraMain b, .eraMain small, .rowMain')) {
    const b = vis(e); if (!b) continue;
    const cs = getComputedStyle(e);
    if (e.scrollWidth > e.clientWidth + 2 && cs.overflowX !== 'auto' && cs.overflowX !== 'scroll') out.push('cut text (' + e.scrollWidth + ' > ' + e.clientWidth + ' px): ' + name(e));
  }
  // 2. outside the viewport
  for (const [e, b] of buttons) {
    if (b.right <= W + 1 && b.bottom <= H + 1 && b.left >= -1 && b.top >= -1) continue;
    const s = scroller(e);
    if (s) { const sb = s.getBoundingClientRect(); if (b.right <= sb.right + 1 && b.left >= sb.left - 1) continue; }
    out.push('outside the screen (' + Math.round(b.left) + ',' + Math.round(b.top) + ' ' + Math.round(b.width) + '×' + Math.round(b.height) + '): ' + name(e));
  }
  // 3. touch targets (the language switcher's pill is 32 px by the repo's rule, docs/languages.md)
  for (const [e, b] of top) if (Math.min(b.width, b.height) < 40 && !e.closest('#asmMol, .langPick')) out.push('small target (' + Math.round(b.width) + '×' + Math.round(b.height) + '): ' + name(e));
  // 4. buttons over each other (on top ones), toasts over a window's buttons, HUD chips over each other
  // (session 11i: a button half scrolled out of its box counts only with its visible part — a Build hall cell scrolled
  // under the window's top strip is not under the close button)
  const seen = (e, b) => { const s = scroller(e); if (!s) return b; const r = s.getBoundingClientRect(); return { left: Math.max(b.left, r.left), right: Math.min(b.right, r.right), top: Math.max(b.top, r.top), bottom: Math.min(b.bottom, r.bottom) }; };
  for (let i = 0; i < top.length; i++) for (let j = i + 1; j < top.length; j++) {
    const [a, ab0] = top[i], [c, cb0] = top[j], ab = seen(a, ab0), cb = seen(c, cb0);
    if (a.contains(c) || c.contains(a) || a.classList.contains('toast') || c.classList.contains('toast')) continue;
    if (hit(ab, cb, 2)) out.push('buttons over each other: ' + name(a) + ' / ' + name(c));
  }
  // the layer on top: the open window, else the screen (the start, the battle, the map's HUD, tools, pop-up, tutorial bar)
  const win = document.getElementById('win'), layer = win && !win.hidden ? '#win .panel' : '#start, #battle, #hud, #tools, #pop, #tutBar';
  for (const t of document.querySelectorAll('#toast .toast')) {
    const tb = vis(t); if (!tb) continue;
    for (const [e, b] of buttons) if (!e.classList.contains('toast') && e.closest(layer) && hit(tb, b, 1)) out.push('toast over a button: ' + name(t) + ' / ' + name(e));
  }
  const chips = [...document.querySelectorAll('#hudChips .chip, #menuBtn')].map((e) => [e, vis(e)]).filter((x) => x[1]);
  for (let i = 0; i < chips.length; i++) for (let j = i + 1; j < chips.length; j++) if (hit(chips[i][1], chips[j][1], 0)) out.push('HUD chips over each other: ' + name(chips[i][0]) + ' / ' + name(chips[j][0]));
  // 5. a button of the layer on top covered at its centre (by a toast, the close button, another panel)
  for (const [e, b] of buttons) {
    if (!e.closest(layer) || b.bottom > H || b.top < 0) continue;
    const s = scroller(e); if (s) { const sb = s.getBoundingClientRect(); if (b.top + b.height / 2 > sb.bottom || b.top + b.height / 2 < sb.top) continue; }
    const o = onTop(e, b);
    if (!o.ok && o.by) out.push('covered: ' + name(e) + ' by ' + name(o.by));
  }
  return [...new Set(out)];
})()`;

module.exports = async ({ page, phone, desktop, ev: ev0, shot, sleep, log }) => {
  const ev = async (js) => { const r = await ev0(js); if (typeof r === 'string' && r.startsWith('EXC')) log('ERROR ' + r + ' in: ' + js.slice(0, 90)); return r; };
  const want = (n) => !PICK || PICK.includes(n);
  let tag = '', problems = 0;
  const snap = async (n, ms) => {
    if (!want(n)) return;
    await sleep(ms || 400);
    const list = await ev0(MEASURE);
    if (Array.isArray(list)) for (const p of list) { problems++; log('PROBLEM ' + tag + ' ' + n + ': ' + p); }
    else log('ERROR measure ' + n + ': ' + list);
    await shot(tag + '-' + n);
  };
  const scroll = (y) => ev(`(() => { const b = document.querySelector('#win .tCard') || document.querySelector('#win .body'); if (b) b.scrollTop = ${y}; return true; })()`);
  const toRow = (sel) => ev(`(() => { const r = document.querySelector('#win ${sel}'); if (r) r.scrollIntoView({ block: 'center' }); return !!r; })()`);
  const waitFor = async (js, ms) => { for (let t = 0; t < ms; t += 250) { if (await ev0(js) === true) return true; await sleep(250); } log('timeout: ' + js); return false; };
  const nextTo = (id) => `(() => { const n = G.neutrals.find((x) => x.id === '${id}'); const l = selLeader(); l.x = n.x - 1; l.y = n.y; reveal(l.x, l.y, 3); Camera.centerOn(l.x, l.y, true); Render.reset(); HUD.update(); return n.id; })()`;

  for (const sz of SIZES) {
    const [w, h] = sz.split('x').map(Number);
    const langs = sz === SIZES[0] ? LANGS : EXTRA_LANGS;
    for (const lang of langs) {
      tag = sz + '-' + lang;
      if (w <= 900) await phone(w, h); else await desktop(w, h);
      await page('kingdoms-of-life', 1200);
      await ev(`Object.keys(localStorage).filter((k) => k.startsWith('kingdomsOfLife.')).forEach((k) => localStorage.removeItem(k)); localStorage.setItem('kingdomsOfLife.lang', '${lang}');
        localStorage.setItem('kingdomsOfLife.settings.v1', JSON.stringify({ hints: true, mentor: 'otto' })); true`);
      await page('kingdoms-of-life', 1500);

      // ── the start (the Microworld chosen: its card has the longest text), a saved game (Continue too) ──
      await ev(`(() => { document.querySelector('#kingdomPick [data-k="micro"]').click(); return true; })()`);
      await snap('start');
      // ── a new game: the mentor's welcome hint, then the tutorial bar ──
      await ev(`Play.newGame('arthropods', 'medium'); true`);
      await snap('hint', 900);
      // session 10a: the first glucose — its ready part, the "all" buttons, the pulse and the two-sentence line
      await ev(`UI.closeAll(); UI.open('blueprint', { mol: 'glucose' }); true`);
      await snap('asm-first');
      await ev(`UI.closeAll(); true`);
      await snap('tutorial');
      // session 10c: the Life layer's legend on day 1, under the tutorial line
      await ev(`(() => { Layers.set('life'); HUD.update(); return true; })()`);
      await snap('layer-tut');
      await ev(`(() => { Layers.set('off'); HUD.update(); return true; })()`);
      // session 8b: day 1 before the Algae Garden — the Nest card keeps the garden's Sugar (its slider stops short, a
      // line says why), then the Sugar hired down to it: the refusal and the mentor's hint
      await ev(`(() => { UI.open('colony', { col: capital(), card: 'nest1' }); return true; })()`);
      await snap('nest-floor');
      await ev(`(() => { UI.closeAll(); const c = capital(); hire(c, 1, maxHire(c, 1)); hire(c, 2, maxHire(c, 2)); UI.open('colony', { col: c, card: 'nest2' }); return true; })()`);
      await snap('nest-floor2');
      await ev(`(() => { UI.closeAll(); G.day = 2; Mentor.check(); G.day = 1; return true; })()`);
      await snap('hint-floor', 600);
      await ev(`UI.closeAll(); true`);
      // ── the map: the HUD, labels of the neutrals and a path, toasts (a day line and the atlas' one line) ──
      await ev(`(() => { Settings.set('hints', false); UI.closeAll(); Cheats.revealMap(); G.bp.known.push('glycine', 'nucleotide'); Cheats.assembleKnown(); Render.reset();
        const l = selLeader(); planPath(l, l.x + 3, l.y - 2); Render.invalidatePath(); Play.endDay(); atlasOpen('cells'); atlasOpen('virus'); HUD.update(); return true; })()`);
      await snap('map', 700);
      await ev(`(() => { atlasOpen('microbes'); return true; })()`);
      await snap('map-toasts', 300);
      // session 10c: the map layers mid-way (the guards' zones and a hunter's ground; Life with the creatures to hire)
      await ev(`(() => { document.getElementById('toast').innerHTML = ''; Layers.set('danger'); HUD.update(); return true; })()`);
      await snap('layer-danger');
      await ev(`(() => { Layers.set('life'); Layers.setWho('hire'); HUD.update(); return true; })()`);
      await snap('layer-life');
      await ev(`(() => { Layers.set('off'); Layers.setWho('army'); HUD.update(); return true; })()`);
      // ── the capital: top, bottom; a warning toast over it ──
      await ev(`(() => { document.getElementById('toast').innerHTML = ''; Cheats.buildAll(); Cheats.resources(); G.stock.dna = 30; HUD.update(); UI.open('colony'); return true; })()`);
      await snap('colony');
      await ev(`UI.toast(Txt.why(canBuild(capital(), 'centre')) + ' ' + tr('No way there yet: explore the map to find a way.'), 'warn'); true`);
      await snap('colony-toast', 250);
      await ev(`document.getElementById('toast').innerHTML = ''; true`);
      // a process building short of an atom: its tile says which (session 7c), the nitrogen put back after
      await ev(`(() => { window._n = G.stock.N; G.stock.N = 0; HUD.update(); UI.open('colony'); return true; })()`);
      await snap('colony-short');
      await ev(`(() => { G.stock.N = window._n; HUD.update(); UI.open('colony'); return true; })()`);
      // the town's rows: a stack of the Leader picked, then a free garrison slot (the split dialog)
      await ev(`(() => { document.querySelector('#win [data-act=slot][data-side=army][data-j="0"]').click(); document.querySelector('#win [data-act=slot][data-side=garrison][data-j="0"]').click(); return true; })()`);
      await snap('colony-split');
      await ev(`UI.open('colony', { col: capital(), card: 'nest1' }); true`);
      await snap('colony-nest');
      await scroll(4000); await snap('colony-nest-bottom');
      // session 9a: Max stopped at the settlement's Sugar (its line under the slider), the Sugar put back after
      await ev(`(() => { window._s = G.stock.sugar; G.stock.sugar = 15; capital().avail[1] = 12; UI.open('colony', { col: capital(), card: 'nest1' }); document.querySelector('#win [data-act=hMax]').click(); return true; })()`);
      await snap('colony-nest-max');
      await ev(`(() => { G.stock.sugar = window._s; HUD.update(); return true; })()`);
      await ev(`UI.open('colony', { col: capital(), card: 'centre' }); true`);
      await snap('colony-hall');
      await scroll(4000); await snap('colony-hall-bottom');
      await ev(`UI.open('colony', { col: capital(), card: 'protein' }); true`);
      await snap('colony-process');
      await ev(`UI.open('colony', { col: capital(), card: 'exchange' }); true`);
      await snap('colony-exchange');
      // session 8b: Sugar for carbon — the warning, one lot a tap
      await ev(`(() => { document.querySelector('#win [data-act=pick][data-side=give][data-k=sugar]').click(); document.querySelector('#win [data-act=pick][data-side=get][data-k=C]').click(); return true; })()`);
      await snap('exchange-warn');
      await ev(`UI.open('evolve', { tier: 1 }); true`);
      await snap('evolve');
      await scroll(4000); await snap('evolve-bottom');
      // ── the Blueprint Book (every blueprint), the assembly screen in both modes ──
      await ev(`(() => { Cheats.allBlueprints(); if (!G.bp.known.includes('atp')) G.bp.known.push('atp'); UI.open('book'); return true; })()`);
      await snap('book');
      await scroll(4000); await snap('book-bottom');
      await ev(`(() => { Settings.set('science', 'basic'); UI.open('blueprint', { mol: 'vitaminA' }); Assembly.tapPiece('C'); return true; })()`);
      await snap('asm-basic');
      await ev(`(() => { Settings.set('science', 'advanced'); UI.open('blueprint', { mol: 'atp' }); Assembly.tapPiece('phosphate'); return true; })()`);
      await snap('asm-advanced');
      // session 10a: an Advanced H with its bonds and "all" takes the whole row
      await ev(`(() => { UI.open('blueprint', { mol: 'creatine' }); return true; })()`);
      await snap('asm-adv-all');
      await ev(`(() => { Settings.set('science', 'basic'); for (const id of ['vitaminA', 'creatine', 'chitin']) { grantMolecule(id); equip(selLeader(), id); } UI.open('leader', { l: selLeader() }); return true; })()`);
      await snap('leader');
      // ── a settlement in the Cold Sea ──
      await ev(`(() => { UI.closeAll(); const s = objectById('siteCold1'), g = guardOf(s); if (g) G.neutrals.splice(G.neutrals.indexOf(g), 1);
        const l = selLeader(); l.army.push(makeStack('asaphus', 14, 'env')); l.x = s.x; l.y = s.y; reveal(l.x, l.y, 3); Camera.centerOn(l.x, l.y, true); Render.reset(); UI.open('object', { obj: s }); return true; })()`);
      await snap('site');
      await ev(`(() => { const r = document.querySelector('#win .setRange[data-i="2"]'); r.value = 9; r.dispatchEvent(new Event('change')); return true; })()`);
      await snap('site-part');
      await ev(`(() => { const r = settle(selLeader(), [{ i: 2, n: 9 }]); Render.reset(); HUD.update(); UI.open('colony', { col: r.colony || G.colonies[1] }); return true; })()`);
      await snap('settlement');
      // the capital with its Leader away: no Leader's row, the Bring here button (session 7c)
      await ev(`UI.open('colony', { col: capital() }); true`);
      await snap('colony-noleader');
      // a site in a biome that vanishes in the catastrophe: the warning before Found (session 7c)
      await ev(`(() => { UI.closeAll(); const s = objectById('siteShallows'); reveal(s.x, s.y, 2); UI.open('object', { obj: s }); return true; })()`);
      await snap('site-doomed');
      // session 8a: a Sunken Carcass's choice, a Tide Pool, the Jellyfish Polyps' hire box, a weak group that offers
      // to join, the settlement's Shell Wall card
      const onObj = (id) => `(() => { UI.closeAll(); const o = objectById('${id}'), g = guardOf(o); if (g) G.neutrals.splice(G.neutrals.indexOf(g), 1); const l = selLeader();
        l.x = o.x; l.y = o.y; reveal(o.x, o.y, 2); if (o.t === 'dwelling') { visit(l, o); G.stock.protein += 40; G.stock.sugar += 40; } Camera.centerOn(o.x, o.y, true); Render.reset(); HUD.update(); UI.open('object', { obj: o }); return true; })()`;
      await ev(onObj('carcass1')); await snap('carcass');
      await ev(onObj('tide1')); await snap('tide');
      await ev(onObj('polyps1')); await snap('polyps');
      // session 10f: the Radiolarian Swarm's hire box
      await ev(onObj('swarm1')); await snap('swarm');
      await ev(`(() => { UI.closeAll(); G.stats.battles = Math.max(1, G.stats.battles); G.neutrals.find((x) => x.id === 'gLime').army = [makeStack('jellyfish', 2)]; return true; })()`);
      await ev(nextTo('gLime'));
      await ev(`UI.open('fight', { n: G.neutrals.find((n) => n.id === 'gLime') }); true`);
      await snap('join');
      await ev(`UI.open('colony', { col: G.colonies[1], card: 'wall' }); true`);
      await snap('wall');
      // ── a battle: the confirm card, the field with an attack preview, the result ──
      await ev(`(() => { UI.closeAll(); for (const s of selLeader().army) s.n = Math.max(s.n, 12); return true; })()`);
      await ev(nextTo('gReef'));
      await ev(`UI.open('fight', { n: G.neutrals.find((n) => n.id === 'gReef') }); true`);
      await snap('fight');
      // a sure victory that costs most of the army: "Victory, but costly" in orange (the counts put back after)
      await ev(`(() => { const a = selLeader().army, keep = a.map((s) => s.n); a.forEach((s) => { s.n = 8; }); UI.open('fight', { n: G.neutrals.find((n) => n.id === 'gReef') });
        a.forEach((s, i) => { s.n = keep[i]; }); return true; })()`);
      log('fight-costly: ' + await ev0(`(document.querySelector('#win .tone-costly') || {}).textContent || 'not costly'`));
      await snap('fight-costly');
      // notes 2 · battle: an expected defeat — Back green, Fight plain (the counts put back after)
      await ev(`(() => { const a = selLeader().army, keep = a.map((s) => s.n); a.forEach((s) => { s.n = 1; }); UI.open('fight', { n: G.neutrals.find((n) => n.id === 'gReef') });
        a.forEach((s, i) => { s.n = keep[i]; }); return true; })()`);
      log('fight-defeat: ' + await ev0(`(() => { const b = document.querySelector('#win .decide [data-act=close]'); return b && b.classList.contains('primary') ? 'Back green' : 'Back NOT green'; })()`));
      await snap('fight-defeat');
      await ev(`UI.closeAll(); true`);
      await ev(`(() => { selLeader().army.push(makeStack('paramecium', 6, null)); BattleUI.begin(G.neutrals.find((n) => n.id === 'gReef')); return true; })()`);
      await waitFor(`!!G.battle && stackById(G.battle, G.battle.active).side === 'p' && !BattleRender.busy()`, 8000);
      await ev(`(() => { const B = G.battle, s = stackById(B, B.active), t = B.stacks.find((x) => x.side === 'n' && x.n > 0); t.c = s.c + 1; t.r = s.r; BattleUI.refresh(); BattleUI.previewAttack(t.id); return true; })()`);
      await snap('battle', 600);
      // session 7b: a shooter's turn (the aims), a melee attack's side arrows, the side switched
      await ev(`(() => { const B = G.battle, cx = document.querySelector('#battle [data-act=cancel]'); if (cx) cx.click(); const s = stackById(B, B.active), sh = B.stacks.find((x) => x.u === 'paramecium');
        if (s !== sh) { const c = s.c, r = s.r; s.c = sh.c; s.r = sh.r; sh.c = c; sh.r = r; B.active = sh.id; } BattleUI.refresh(); return true; })()`);
      await snap('battle-shooter', 500);
      await ev(`(() => { const B = G.battle, s = stackById(B, B.active), m = B.stacks.find((x) => x.side === 'p' && x.n > 0 && !UNITS[x.u].shots), t = B.stacks.find((x) => x.side === 'n' && x.n > 0);
        B.obstacles = []; t.c = 3; t.r = 3; const c = s.c, r = s.r; s.c = m.c; s.r = m.r; m.c = c; m.r = r; B.active = m.id; BattleUI.refresh(); BattleUI.previewAttack(t.id); return true; })()`);
      await snap('battle-sides', 500);
      await ev(`(() => { const pv = BattleUI.preview; return BattleUI.pickSide(pv.sides.find((x) => x !== pv.from)); })()`);
      await snap('battle-switched', 500);
      // notes 2 · battle: a stack two hexes away behind an obstacle — the shortest way drawn as dots to the chosen hex
      await ev(`(() => { const B = G.battle, s = stackById(B, B.active), t = B.stacks.find((x) => x.side === 'n' && x.n > 0); BattleUI.preview && document.querySelector('#battle [data-act=cancel]') && document.querySelector('#battle [data-act=cancel]').click();
        B.obstacles = [hexIdx(3, 3)]; for (const x of B.stacks) if (x !== s && x !== t && x.n > 0 && hexDist(x, { c: 3, r: 3 }) < 3) { x.c = x.side === 'p' ? 0 : 8; }
        s.c = 2; s.r = 3; t.c = 4; t.r = 3; BattleUI.refresh(); BattleUI.previewAttack(t.id); return true; })()`);
      await snap('battle-way', 500);
      await ev(`(() => { BattleUI.leave(); G.battle = null; return true; })()`);
      // session 9b: a split group with the neutral shooter (the Vitamin A guard), the comfort info of a stack; the Shell Wall
      await ev(nextTo('gVitA'));
      await ev(`BattleUI.begin(G.neutrals.find((n) => n.id === 'gVitA')); true`);
      await waitFor(`!!G.battle && !BattleRender.busy()`, 8000);
      await ev(`(() => { const B = G.battle, s = B.stacks.find((x) => x.side === 'p'); B.active = s.id; BattleUI.refresh(); BattleUI.tap(BattleRender.centre(s.c, s.r).x, BattleRender.centre(s.c, s.r).y); return true; })()`);
      await snap('battle-split', 500);
      await ev(`(() => { BattleUI.leave(); const l = selLeader(); G.battle = makeBattle({ army: deepCopy(l.army), lead: leaderBattle(l), enemy: [makeStack('jellyfish', 14)], x: l.x, y: l.y, biome: 'shallows', cond: [], seed: 77, neutral: null, silent: true, wall: WALL_DEF });
        G.battle.silent = false; BattleUI.resume(); return true; })()`);
      await snap('battle-wall', 500);
      await ev(`(() => { BattleUI.leave(); G.battle = null; return true; })()`);
      await ev(nextTo('gUp'));
      await ev(`BattleUI.begin(G.neutrals.find((n) => n.id === 'gUp'), true); true`);
      await waitFor(`UI.name === 'battleResult'`, 8000);
      await snap('battle-result');
      await ev(`UI.closeAll(); true`);
      // ── the week's pop-up (the mutation, the hunters), the menu, the atlas ──
      await ev(`(() => { UI.closeAll(); for (const id of ['srcLime', 'srcUp']) objectById(id).owner = 'player'; Cheats.nextWeek(); HUD.update(); Render.reset(); return true; })()`);
      await snap('week', 600);
      // session 9d: the mentor's quest of the week and the question of the week (asked, then answered wrong)
      await ev(`(() => { UI.closeAll(); if (!G.quest) G.quest = { week: weekOf(G.day), kind: 'snow', target: null, name: null, n: 2, have: 0, done: false, reward: { sugar: 6 } };
        G.atlas.photosynthesis = 1; G.quiz = { week: weekOf(G.day), id: 'photo1', ans: null }; HUD.update(); UI.open('quest'); return true; })()`);
      await snap('quest');
      await ev(`UI.open('quiz'); true`);
      await snap('quiz');
      await ev(`(() => { const i = quizChoices('photo1').findIndex((c) => !c.right); document.querySelector('#win [data-act=ans][data-i="' + i + '"]').click(); return true; })()`);
      await snap('quiz-wrong');
      // session 10d: the fossil map with one piece and with the bed marked (the HUD chip too), the bed's card with Dig
      await ev(`(() => { UI.closeAll(); fossilStudied(objectById('fos1')); UI.closeAll(); UI.open('fossilMap'); return true; })()`);
      await snap('fossilmap');
      await ev(`(() => { UI.closeAll(); fossilStudied(objectById('fos5')); fossilStudied(objectById('fos2')); UI.closeAll(); HUD.update(); UI.open('fossilMap'); return true; })()`);
      await snap('fossilmap-bed');
      await ev(`(() => { UI.closeAll(); const l = selLeader(), b = bedObject(), x = l.x, y = l.y; l.x = b.x; l.y = b.y; UI.open('object', { obj: b }); l.x = x; l.y = y; return true; })()`);
      await snap('bed');
      await ev(`UI.closeAll(); UI.open('menu'); true`);
      await snap('menu');
      await scroll(4000); await snap('menu-bottom');
      await ev(`(() => { Cheats.atlas(); UI.open('atlas'); return true; })()`);
      await snap('atlas');
      await ev(`UI.open('atlasCard', { id: 'decomposers' }); true`);
      await snap('atlas-card');
      // session 10f: a creature card with its experiment at home and the "See also" buttons (scrolled down)
      await ev(`UI.open('atlasCard', { id: 'u:radiolarian' }); true`);
      await scroll(4000); await snap('atlas-see');
      // ── the catastrophe, the result (a loss), the Earth screen ──
      await ev(`(() => { UI.closeAll(); G.day += daysLeft() - CAT_WARN_DAYS[0]; Save.checkpoint('week'); Cheats.catastrophe(); Play.showEnd(); ResultsUI.skipCat(); return true; })()`);
      await snap('catastrophe', 800);
      await ev(`UI.open('result'); true`);
      await snap('result');
      await scroll(4000); await snap('result-bottom');
      await ev(`UI.open('earth'); true`);
      await snap('earth');
      await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
      await snap('start-saved');
      // session 11a: chapter 1 passed (the progress) → the Earth screen with chapter 2 open, its start card and the question
      // about the saved game, the map of chapter 2 (the capital on the coast) and the River's card
      await ev(`(() => { Progress.put({ v: 1, chapters: { 1: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['glucose', 'chitin'] } }, atlas: {} }); UI.open('earth'); return true; })()`);
      await snap('earth-ch2');
      // a game going on (saved): Start asks first
      await ev(`(() => { UI.closeAll(); Play.newGame('arthropods', 'medium'); Save.save(); UI.closeAll(); UI.open('chapterStart', { n: 2, back: 'earth' }); return true; })()`);
      await snap('chapter-start');
      await ev(`(() => { document.querySelector('#win [data-act=start]').click(); return true; })()`);
      await snap('chapter-start-ask');
      await ev(`(() => { document.querySelector('#win [data-act=go]').click(); return true; })()`);
      await snap('ch2-map', 900);
      await ev(`(() => { UI.open('biome', { x: 18, y: 13 }); return true; })()`);
      await snap('ch2-river');
      // session 12a: chapter 2 passed too → the Earth screen with chapter 3 open, its start card (the legacy of chapter 2),
      // the map of chapter 3 (the capital in the Coal Swamp), the whole map and the Coal Swamp's card
      await ev(`(() => { UI.closeAll(); Progress.put({ v: 1, chapters: { 1: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['glucose', 'chitin'] },
        2: { best: { medium: 3 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['water', 'cellulose', 'chlorophyll'], survivor: { u: 'ichthyostega', biome: 'forest' } } }, atlas: {} }); UI.open('earth'); return true; })()`);
      await snap('earth-ch3');
      await ev(`(() => { UI.closeAll(); UI.open('chapterStart', { n: 3, back: 'earth' }); return true; })()`);
      await snap('ch3-start');
      await ev(`(() => { UI.closeAll(); Play.newGame('sea', 'medium', 3); UI.closeAll(); UI.clearToasts(); return true; })()`);
      await snap('ch3-map', 900);
      await ev(`(() => { UI.open('biome', { x: 16, y: 12 }); return true; })()`);
      await snap('ch3-swamp');
      // session 13a: chapter 3 passed too → the Earth screen with chapter 4 open, its start card (the legacy of chapter 3,
      // the line that the chapter is still being built), the map of chapter 4 (the capital in the Rift Valley), the Rift
      // Valley's and the Red Desert's cards
      await ev(`(() => { UI.closeAll(); Progress.put({ v: 1, chapters: { 1: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['glucose', 'chitin'] },
        2: { best: { medium: 3 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['water', 'cellulose', 'chlorophyll'] },
        3: { best: { medium: 3 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['cellulose', 'lignin', 'starch'], survivor: { u: 'hylonomus', biome: 'upland3' } } }, atlas: {} }); UI.open('earth'); return true; })()`);
      await snap('earth-ch4');
      await ev(`(() => { UI.closeAll(); UI.open('chapterStart', { n: 4, back: 'earth' }); return true; })()`);
      await snap('ch4-start');
      await scroll(4000); await snap('ch4-start-bottom');
      await ev(`(() => { UI.closeAll(); Play.newGame('sea', 'medium', 4); UI.closeAll(); UI.clearToasts(); return true; })()`);
      await snap('ch4-map', 900);
      await ev(`(() => { UI.open('biome', { x: 14, y: 16 }); return true; })()`);
      await snap('ch4-rift');
      await ev(`(() => { UI.closeAll(); UI.open('biome', { x: 20, y: 10 }); return true; })()`);
      await snap('ch4-desert');
      // session 14a: chapter 4 passed too → the Earth screen with chapter 5 open, its start card (the legacy of chapter 4,
      // the line that the chapter is still being built), the map of chapter 5 (the capital in the Delta), the Delta's and
      // the Gondwana Plain's cards
      await ev(`(() => { UI.closeAll(); Progress.put({ v: 1, chapters: { 1: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['glucose', 'chitin'] },
        2: { best: { medium: 3 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['water', 'cellulose', 'chlorophyll'] },
        3: { best: { medium: 3 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['cellulose', 'lignin', 'starch'] },
        4: { best: { medium: 3 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['starch', 'wax'], survivor: { u: 'ceratodus', biome: 'boreal' } } }, atlas: {} }); UI.open('earth'); return true; })()`);
      await snap('earth-ch5');
      await ev(`(() => { UI.closeAll(); UI.open('chapterStart', { n: 5, back: 'earth' }); return true; })()`);
      await snap('ch5-start');
      await scroll(4000); await snap('ch5-start-bottom');
      await ev(`(() => { UI.closeAll(); Play.newGame('sea', 'medium', 5); UI.closeAll(); UI.clearToasts(); return true; })()`);
      await snap('ch5-map', 900);
      await ev(`(() => { UI.open('biome', { x: capital().x, y: capital().y }); return true; })()`);
      await snap('ch5-delta');
      await ev(`(() => { UI.closeAll(); UI.open('biome', { x: 16, y: 19 }); return true; })()`);
      await snap('ch5-gondwana');
      // session 16a: chapter 5 passed too → the Earth screen with chapter 6 open, its start card (the legacy of chapter 5,
      // the line that the chapter is still being built), the map of chapter 6 (the capital on the Lake Forest's coast),
      // the Lake Forest's and the Shallow Shelf's cards
      await ev(`(() => { UI.closeAll(); Progress.put({ v: 1, chapters: { 1: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['glucose', 'chitin'] },
        2: { best: { medium: 3 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['water', 'cellulose', 'chlorophyll'] },
        3: { best: { medium: 3 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['cellulose', 'lignin', 'starch'] },
        4: { best: { medium: 3 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['starch', 'wax'], survivor: { u: 'ceratodus', biome: 'boreal' } },
        5: { best: { medium: 3 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['wax', 'collagen'], survivor: { u: 'sturgeon', biome: 'delta' } } }, atlas: {} }); UI.open('earth'); return true; })()`);
      await snap('earth-ch6');
      await ev(`(() => { UI.closeAll(); UI.open('chapterStart', { n: 6, back: 'earth' }); return true; })()`);
      await snap('ch6-start');
      await scroll(4000); await snap('ch6-start-bottom');
      await ev(`(() => { UI.closeAll(); Play.newGame('sea', 'medium', 6); UI.closeAll(); UI.clearToasts(); return true; })()`);
      await snap('ch6-map', 900);
      await ev(`(() => { UI.open('biome', { x: capital().x, y: capital().y }); return true; })()`);
      await snap('ch6-lake');
      await ev(`(() => { UI.closeAll(); UI.open('biome', { x: 30, y: 3 }); return true; })()`);
      await snap('ch6-shelf');
      // session 16c: chapter 6's climate and warm blood — the HUD with the Temperature chip, its card (and bottom), the
      // stock card with the Sugar "i" open (Warm blood), the hint when tonight's Sugar will not feed them, the hungry
      // toast after End day, the Leader card with the hungry slots, a hungry creature's card, a battle with the hungry
      // stack picked, the Great Cooling's pulse window (Temperature and CO₂)
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Play.newGame('arthropods', 'medium', 6); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1;
        const l = selLeader(); l.army = [makeStack('lemming', 20), makeStack('northernBat', 8)].concat(l.army.slice(0, 2)); capital().garrison.push(makeStack('mammoth', 8)); HUD.update(); return true; })()`);
      await snap('t16-hud', 600);
      await ev(`(() => { UI.open('temp'); return true; })()`);
      await snap('t16-temp');
      await scroll(4000); await snap('t16-temp-bottom');
      await ev(`(() => { UI.closeAll(); UI.open('stock'); const b = document.querySelector('#win [data-act=flow][data-k=sugar]'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); return true; })()`);
      await snap('t16-stock');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.stock.sugar = 1; delete capital().b.garden; delete capital().b.meadow; G.hints = {}; Settings.set('hints', true); ClimateUI.hintCheck(); return true; })()`);
      await waitFor(`!!document.querySelector('#pop .mentor') && !document.getElementById('pop').hidden`, 4000);
      await snap('t16-hint');
      await ev(`(() => { UI.closeAll(); Settings.set('hints', false); G.hints.warmHungry = true; UI.clearToasts(); G.stock.sugar = 0; G.hunterAttack = null; Play.endDay(); return true; })()`);
      await snap('t16-hungry', 600);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); UI.open('leader', { l: selLeader() }); return true; })()`);
      await snap('t16-slot');
      await ev(`(() => { document.querySelector('#win .slot[data-side=army][data-j="0"]').click(); document.querySelector('#win [data-act=info]').click(); return true; })()`);
      await snap('t16-creature');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); const l = selLeader(), n = G.neutrals.filter((x) => !x.hunter && !x.boss && x.army.length).sort((a, b) => Math.hypot(a.x - l.x, a.y - l.y) - Math.hypot(b.x - l.x, b.y - l.y))[0];
        l.x = n.x - 1; l.y = n.y; reveal(l.x, l.y, 3); Camera.centerOn(l.x, l.y, true); Render.reset(); BattleUI.begin(n); return true; })()`);
      for (let k = 0; k < 40; k++) {
        const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side; })()`);
        if (who === 'p' || who === 'over') break;
        await sleep(400);
      }
      await ev(`(() => { const B = G.battle; const s = B && B.stacks.find((x) => x.side === 'p' && x.u === 'lemming'); if (s) { const q = BattleRender.centre(s.c, s.r); BattleUI.tap(q.x, q.y); } return true; })()`);
      await snap('t16-battle', 500);
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); const P = pulseDay(0); while (G.day < P - 1 && !G.result) { G.stock.sugar = Math.max(G.stock.sugar, 300); endDay(); }
        UI.closeAll(); UI.clearToasts(); G.hunterAttack = null; HUD.update(); Play.endDay(); return true; })()`);
      await waitFor(`UI.name === 'pulse' && !ResultsUI.catShowing`, 15000);
      await snap('t16-pulse');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); return true; })()`);
      // session 16b: the Mammals — chapter 6's start card with six kingdoms in one row and the Mammals picked (their trait
      // line, the line that Together and the instincts come), a Mammals game's map with both Leaders beside the capital,
      // the Leader card
      await ev(`(() => { UI.closeAll(); UI.open('chapterStart', { n: 6, back: 'earth' }); document.querySelector('#win [data-act=king][data-k=warm]').click(); return true; })()`);
      await snap('b16-start');
      await ev(`(() => { UI.closeAll(); Play.newGame('warm', 'medium', 6); UI.closeAll(); UI.clearToasts(); const c = capital();
        G.leaders.push(newLeader(c.x + 1, c.y + 1, [makeStack('lemming', 6)])); Camera.centerOn(c.x, c.y, true); Render.reset(); HUD.update(); return true; })()`);
      await snap('b16-map', 900);
      await ev(`(() => { UI.open('leader', { l: G.leaders[0] }); return true; })()`);
      await snap('b16-leader');
      await ev(`(() => { UI.closeAll(); return true; })()`);
      // session 16e: chapter 6's catastrophe — the HUD (❄), the mentor's warnings (the hard frost on day 3, the Great
      // Cooling a week and a day before, a colony on Antarctica at risk), the threat card, the Great Cooling's banner and
      // window, the sea's warnings (a week, a day, a colony on the Shelf), the threat card's step 2 (the Shelf becomes land),
      // the sea's banner and window (the land is one), the land bridge's hint, the capital short of 🧊 a week before the end,
      // the ice sheet's banner, the catastrophe, the result and its chain, a loss and its chain, the Master's card
      const e16game = `(() => { UI.closeAll(); Settings.set('hints', false); Play.newGame('warm', 'medium', 6); UI.closeAll(); UI.clearToasts(); Cheats.revealMap(); G.stats.battles = 1;
        const col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
        const find = (c, not) => { for (const v of [null, 'env']) for (const u of Object.keys(UNITS)) if (UNITS[u].kingdom !== 'wild' && !(UNITS[u].traits || []).includes('fly') && canLive(u, v, c) && !(not && canLive(u, v, not))) return [u, v]; };
        const ant = find(['land', 'cold']), sea = find(['water'], ['land']), sav = find(['land', 'drought']), deep = find(['water', 'depth']);
        capital().garrison = [makeStack('purgatorius', SETTLE_MIN + 2)];
        col('sJ', 13, 21, [makeStack('purgatorius', 10)]); col('sV', 12, 16, [makeStack(sav[0], 10, sav[1])]); col('sO', 25, 18, [makeStack(deep[0], 10, deep[1])]);
        col('sAnt', 14, 26, [makeStack(ant[0], 10, ant[1])]); col('sShelf', 30, 3, [makeStack(sea[0], 10, sea[1])]);
        const l = selLeader(); l.army = [makeStack('purgatorius', 12)]; l.x = 15; l.y = 26;
        G.neutrals = G.neutrals.filter((n) => !n.hunter); G.day = 3; G.stock.sugar = 300; Camera.centerOn(capital().x, capital().y, true); Render.reset(); HUD.update(); return true; })()`;
      const e16to = (day) => `(() => { UI.closeAll(); while (G.day < ${day} - 1 && !G.result) { G.stock.sugar = Math.max(G.stock.sugar, 300); G.hunterAttack = null; endDay(); }
        G.neutrals = G.neutrals.filter((n) => !n.hunter); G.hunterAttack = null; UI.closeAll(); UI.clearToasts(); Camera.centerOn(capital().x, capital().y, true); Render.reset(); HUD.update(); return G.day; })()`;
      const e16hint = (id, day) => `(() => { UI.closeAll(); UI.clearToasts(); ${day ? 'G.day = ' + day + '; HUD.update();' : ''} Settings.set('hints', true); for (const h of Object.keys(HINTS)) G.hints[h] = true; delete G.hints.${id}; Mentor.check(); return true; })()`;
      await ev(e16game);
      await snap('e16-hud');
      await ev(e16hint('ice6'));
      await snap('e16-warn-ice', 900);
      await ev(e16hint('coolWarn6', 'pulseDay(0) - 7'));
      await snap('e16-cool-warn', 900);
      await ev(e16hint('coolNear6', 'pulseDay(0) - 1'));
      await snap('e16-cool-near', 900);
      await ev(e16hint('coolRisk6'));
      await snap('e16-cool-risk', 900);
      await ev(`(() => { UI.closeAll(); Settings.set('hints', false); UI.open('threat'); return true; })()`);
      await snap('e16-threat1');
      await scroll(4000); await snap('e16-threat1-bottom');
      await ev(`(() => { UI.closeAll(); HUD.update(); Play.endDay(); return true; })()`);
      await snap('e16-banner1', 1100);
      await waitFor(`UI.name === 'pulse' && !ResultsUI.catShowing`, 8000);
      await snap('e16-pulse1');
      await scroll(4000); await snap('e16-pulse1-bottom');
      await ev(e16to('pulseDay(1) - 6'));
      await ev(e16hint('seaWarn6'));
      await snap('e16-sea-warn', 900);
      await ev(e16to('pulseDay(1)'));
      await ev(e16hint('seaNear6'));
      await snap('e16-sea-near', 900);
      await ev(e16hint('seaRisk6'));
      await snap('e16-sea-risk', 900);
      await ev(`(() => { UI.closeAll(); Settings.set('hints', false); UI.open('threat'); return true; })()`);
      await snap('e16-threat2');
      await scroll(4000); await snap('e16-threat2-bottom');
      await ev(`(() => { UI.closeAll(); HUD.update(); Play.endDay(); return true; })()`);
      await snap('e16-banner2', 1100);
      await waitFor(`UI.name === 'pulse' && !ResultsUI.catShowing`, 8000);
      await snap('e16-pulse2');
      await scroll(4000); await snap('e16-pulse2-bottom');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Settings.set('hints', true); for (const h of Object.keys(HINTS)) G.hints[h] = true; delete G.hints.bridge6; GameEvents.emit('pulse', { k: 2, dried: ['shelf6'] }); return true; })()`);
      await snap('e16-bridge-hint', 900);
      await ev(e16to('G.catDay - 4'));
      await ev(`(() => { capital().garrison = [makeStack('purgatorius', 3)]; return true; })()`);
      await ev(e16hint('iceHome6'));
      await snap('e16-ice-home', 900);
      await ev(`(() => { UI.closeAll(); Settings.set('hints', false); capital().garrison = [makeStack('purgatorius', SETTLE_MIN + 2)]; return true; })()`);
      await ev(e16to('G.catDay'));
      await ev(`(() => { window.__e16 = JSON.stringify(G); HUD.update(); Play.endDay(); return true; })()`);
      await snap('e16-banner3', 1500);
      await waitFor(`UI.name === 'catastrophe' && !ResultsUI.catShowing`, 10000);
      await ev(`(() => { UI.clearToasts(); return true; })()`);
      await snap('e16-cat');
      await scroll(4000); await snap('e16-cat-bottom');
      await ev(`UI.open('result'); true`);
      await snap('e16-result', 900);
      await toRow('.chain'); await snap('e16-result-chain');
      await scroll(4000); await snap('e16-result-bottom');
      // session 16i: the finale "Life on the whole Earth" after this win (every chapter starred in the progress, the finale
      // not shown yet): the result's first button, each part (the thaw mid-way, the globe filled, the path of life, the last
      // atlas card, the buttons), the six chapters to replay, the Earth screen complete
      await ev(`(() => { const p = Progress.get(); [['sea', 3], ['arthropods', 2], ['flora', 1], ['reptiles', 2], ['micro', 3], ['warm', 1]].forEach(([k, s], i) => { p.chapters[i + 1] = { best: { medium: s }, passed: true, kingdoms: [k], last: k }; });
        delete p.finale; Progress.put(p); UI.clearToasts(); UI.open('result'); return true; })()`);
      await snap('i16-result', 900);
      const fin = (sel) => ev(`(() => { const e = document.querySelector('#win ${sel}'); if (e) e.click(); return !!e; })()`);
      await fin('[data-act=finale]'); await snap('i16-thaw', 5200);
      await fin('.fnStage'); await snap('i16-globe', 5200);
      await fin('.fnStage'); await snap('i16-path', 3100);
      await fin('.fnStage'); await snap('i16-card', 900);
      await fin('.fnStage'); await snap('i16-end', 500);
      await fin('[data-act=pick]'); await snap('i16-pick');
      await fin('[data-act=earth]'); await snap('i16-earth', 600);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); return true; })()`);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); loadGame(JSON.parse(window.__e16)); G.colonies = G.colonies.filter((c) => c.capital);
        const u = Object.keys(UNITS).find((x) => UNITS[x].chapter === 6 && UNITS[x].kingdom !== 'wild' && UNITS[x].tol.includes('land') && !UNITS[x].tol.includes('severeCold'));
        capital().garrison = [makeStack(u, 30)]; endDay(); Play.showEnd(); ResultsUI.skipCat(); UI.clearToasts(); UI.open('result'); return true; })()`);
      await snap('e16-loss', 900);
      await toRow('.chain'); await snap('e16-loss-chain');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Play.newGame('warm', 'medium', 6); UI.closeAll(); UI.clearToasts(); const n = G.neutrals.find((x) => x.boss); UI.open('fight', { n }); return true; })()`);
      await snap('e16-boss-card', 700);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); return true; })()`);
      // session 16f: chapter 6's learning — the welcome (the Temperature chip), the goal line at its first step, the 🧊 card
      // step, the colony and the capital's garrison of 🧊, the warm night's hint, Together's line on the first fight card,
      // the quest of the 🧊 home, a question of chapter 6 (answered wrong), the atlas cards: salt and freezing (its bottom),
      // the Ice Age, Laetoli, our family, the Messel pit
      if (['f16-welcome', 'f16-goal', 'f16-goal-card', 'f16-goal-home', 'f16-goal-capital', 'f16-warm-night', 'f16-together', 'f16-quest', 'f16-quiz-wrong',
        'f16-salt', 'f16-salt-bottom', 'f16-iceage', 'f16-laetoli', 'f16-family', 'f16-messel'].some(want)) {
        await ev(`(() => { UI.closeAll(); Play.toStart(); Settings.set('hints', true); Settings.set('science', 'basic'); Play.newGame('warm', 'medium', 6); return true; })()`);
        await snap('f16-welcome', 900);
        await ev(`(() => { UI.closeAll(); UI.clearToasts(); for (const h of Object.keys(HINTS)) G.hints[h] = true; G.tempSeen = false; Mentor.updateTut(); return Mentor.tutStep() && Mentor.tutStep().id; })()`);
        await snap('f16-goal');
        const f16step = (id) => `(() => { UI.closeAll(); UI.clearToasts(); G.tutDone = {}; G.tutSkip = {}; for (const st of TUTORIAL_CH6) { if (st.id === '${id}') break; G.tutDone[st.id] = true; } Mentor.updateTut(); return Mentor.tutStep() && Mentor.tutStep().id; })()`;
        await ev(f16step('card6'));
        await snap('f16-goal-card');
        await ev(f16step('home6'));
        await snap('f16-goal-home');
        await ev(f16step('capital6'));
        await snap('f16-goal-capital');
        await ev(`(() => { UI.closeAll(); UI.clearToasts(); delete G.hints.warmNight6; Mentor.say('warmNight6', { n: 6 }, () => {}); return true; })()`);
        await snap('f16-warm-night', 700);
        await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.stats.battles = 0; delete G.hints.together6; const n = G.neutrals.find((x) => !x.boss && !x.hunter && x.id === 'gF'); const l = selLeader(); l.x = n.x - 1; l.y = n.y; reveal(l.x, l.y, 3);
          Camera.centerOn(l.x, l.y, true); Render.reset(); HUD.update(); UI.open('fight', { n }); return true; })()`);
        await snap('f16-together');
        await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.quest = { week: weekOf(G.day), kind: 'iceReady', target: null, name: null, n: SETTLE_MIN, have: 3, done: false, reward: { sugar: 8 } };
          G.atlas.mammalsName = 1; G.quiz = { week: weekOf(G.day), id: 'mammals6', ans: null }; HUD.update(); UI.open('quest'); return true; })()`);
        await snap('f16-quest');
        await ev(`(() => { UI.open('quiz'); const i = quizChoices('mammals6').findIndex((c) => !c.right); document.querySelector('#win [data-act=ans][data-i="' + i + '"]').click(); return true; })()`);
        await snap('f16-quiz-wrong');
        await ev(`(() => { UI.closeAll(); Settings.set('hints', false); Cheats.atlas(); UI.open('atlasCard', { id: 'saltFreeze' }); return true; })()`);
        await snap('f16-salt');
        await ev(`(() => { const e = [...document.querySelectorAll('#win h3')].pop(); if (e) e.scrollIntoView(); return !!e; })()`);
        await snap('f16-salt-bottom');
        await ev(`(() => { UI.open('atlasCard', { id: 'iceAgeCard' }); return true; })()`);
        await snap('f16-iceage');
        await ev(`(() => { UI.open('atlasCard', { id: 'fossilLaetoli' }); return true; })()`);
        await snap('f16-laetoli');
        await ev(`(() => { UI.open('atlasCard', { id: 'ourFamily' }); return true; })()`);
        await snap('f16-family');
        await ev(`(() => { UI.open('atlasCard', { id: 'messel' }); return true; })()`);
        await snap('f16-messel');
        await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
      }
      // session 14b: the dinosaurs — chapter 5's start card with the Reptiles picked, a battle of a Reptile army of chapter
      // 5 (the sauropod rising above its hex, the ground bird), an Oryctodromeus stack's card with its 🌑 chip, the Level
      // 1 Nest with the developed form open (its 🌑 chip in the numbers' line)
      await ev(`(() => { UI.closeAll(); UI.open('chapterStart', { n: 5, back: 'earth' }); const b = document.querySelector('#win [data-act=king][data-k=reptiles]'); if (b) b.click(); return true; })()`);
      await snap('b14-start');
      await ev(`(() => { UI.closeAll(); Play.newGame('reptiles', 'medium', 5); UI.closeAll(); UI.clearToasts(); const n = G.neutrals.find((x) => x.id === 'gDelta'), l = selLeader();
        l.army = [makeStack('oryctodromeus', 20), makeStack('asteriornis', 8), makeStack('ankylosaurus', 5), makeStack('giganotosaurus', 2), makeStack('argentinosaurus', 1)];
        G.stats.battles = 1; l.x = n.x - 1; l.y = n.y; reveal(l.x, l.y, 3); Camera.centerOn(l.x, l.y, true); Render.reset(); BattleUI.begin(n); return true; })()`);
      for (let k = 0; k < 40; k++) {
        const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side; })()`);
        if (who === 'p' || who === 'over') break;
        await sleep(400);
      }
      await snap('b14-battle', 600);
      await ev(`(() => { const B = G.battle; const s = B.stacks.find((x) => x.side === 'p' && x.u === 'oryctodromeus'), q = BattleRender.centre(s.c, s.r); BattleUI.tap(q.x, q.y); return true; })()`);
      await snap('b14-unit');
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); G.evo[1] = { env: true }; G.stock.sugar = 200; G.stock.protein = 200; HUD.update(); UI.open('colony', { col: capital(), card: 'nest1' }); return true; })()`);
      await snap('b14-nest');
      await ev(`(() => { UI.closeAll(); return true; })()`);
      // session 14c: chapter 5's light and the dark — the HUD with the Light chip, the Light card, the asteroid's threat
      // card, the impact's pulse window (and its bottom), the HUD and the Light card in the dark, the starving toast, the
      // survival list, a Nest card with its creature's survival line, a garden refused in the dark, a group that joins for
      // half the Sugar (sucrose), the blueprints of sucrose, melanin and collagen
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Play.newGame('flora', 'medium', 5); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1; HUD.update(); return true; })()`);
      await snap('l14-hud', 600);
      await ev(`(() => { UI.open('light'); return true; })()`);
      await snap('l14-light');
      await scroll(4000); await snap('l14-light-bottom');
      await ev(`(() => { UI.closeAll(); UI.open('threat', { step: 2 }); return true; })()`);
      await snap('l14-threat');
      await ev(`(() => { UI.closeAll(); const P = pulseDay(1); while (G.day < P - 1 && !G.result) { G.stock.sugar = Math.max(G.stock.sugar, 300); endDay(); } UI.closeAll(); UI.clearToasts(); G.hunterAttack = null; HUD.update(); Play.endDay(); return true; })()`);
      await waitFor(`UI.name === 'pulse' && !ResultsUI.catShowing`, 15000);
      await snap('l14-pulse');
      await scroll(4000); await snap('l14-pulse-bottom');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); HUD.update(); Render.reset(); return true; })()`);
      await snap('l14-hud-dark', 500);
      await ev(`(() => { UI.open('light'); return true; })()`);
      await snap('l14-light-dark');
      await scroll(4000); await snap('l14-light-dark-bottom');
      await ev(`(() => { UI.closeAll(); G.hunterAttack = null; Play.endDay(); return true; })()`);
      await waitFor(`(G.starved || []).length === 1`, 6000);
      await ev(`(() => { if (UI.name) UI.closeAll(); return true; })()`);
      await snap('l14-starve', 500);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); UI.open('survival'); return true; })()`);
      await snap('l14-surv');
      await scroll(4000); await snap('l14-surv-bottom');
      await ev(`(() => { UI.closeAll(); UI.open('colony', { col: capital(), card: 'nest1' }); return true; })()`);
      await snap('l14-nest');
      await ev(`(() => { UI.closeAll(); const k = Object.keys(BUILDINGS).find((b) => BUILDINGS[b].process && PROCESSES[BUILDINGS[b].process].light && !capital().b[b] && processFits(BUILDINGS[b].process, capital()));
        G.stock.sugar = 300; G.stock.protein = 300; UI.open('colony', { col: capital(), card: k || 'garden' }); return k; })()`);
      await snap('l14-refuse');
      await ev(`(() => { UI.closeAll(); const n = G.neutrals.find((x) => !x.hunter && !x.boss && x.army.length && UNITS[x.army[0].u].speed > 0 && !UNITS[x.army[0].u].noJoin); n.army = [makeStack(n.army[0].u, 1)];
        const l = selLeader(); l.army = [makeStack(n.army[0].u, 60)]; l.mol = ['sucrose']; l.x = n.x - 1; l.y = n.y; reveal(l.x, l.y, 3); Camera.centerOn(l.x, l.y, true); Render.reset(); HUD.update(); UI.open('fight', { n }); return n.id; })()`);
      await snap('l14-join');
      await ev(`(() => { UI.closeAll(); for (const m of ['sucrose', 'melanin', 'collagen']) if (!G.bp.known.includes(m)) G.bp.known.push(m); G.stock.C = 300; G.stock.N = 50; UI.open('blueprint', { mol: 'sucrose' }); return true; })()`);
      await snap('l14-asm-sucrose');
      await ev(`(() => { Settings.set('science', 'advanced'); UI.open('blueprint', { mol: 'melanin' }); return true; })()`);
      await snap('l14-asm-melanin');
      await ev(`(() => { Settings.set('science', 'basic'); UI.open('blueprint', { mol: 'collagen' }); return true; })()`);
      await snap('l14-asm-collagen');
      await ev(`(() => { UI.closeAll(); Settings.set('science', 'basic'); return true; })()`);
      // session 14d: chapter 5's creatures and things — a dwelling of another kingdom (the Amber Tree), the Great
      // Tyrannosaurus, the Lookout's monkey puzzle, the drift raft's card with the Leader on it (its button) and after a
      // drift this week (the refusal and End day), a battle in the Conifer Forest and one on the Reef Shelf's rudists
      await ev(`(() => { UI.closeAll(); Play.newGame('reptiles', 'medium', 5, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1; G.map.seen.fill(1);
        Camera.centerOn(22, 11, true); Render.reset(); UI.open('object', { obj: G.objects.find((o) => o.t === 'dwelling' && o.unit === 'kalligramma') }); return true; })()`);
      await snap('d14-dwelling');
      await ev(`(() => { UI.closeAll(); UI.open('neutral', { n: G.neutrals.find((n) => n.boss) }); return true; })()`);
      await snap('d14-boss');
      await ev(`(() => { UI.closeAll(); UI.open('object', { obj: G.objects.find((o) => o.t === 'lookout') }); return true; })()`);
      await snap('d14-lookout');
      await ev(`(() => { UI.closeAll(); const r = G.objects.find((o) => o.t === 'raft'), l = selLeader(); G.neutrals = G.neutrals.filter((n) => n.guards !== r.id);
        l.x = r.x; l.y = r.y; l.mp = 10; Camera.centerOn(r.x, r.y, true); Render.reset(); UI.open('object', { obj: r }); return true; })()`);
      await snap('d14-raft');
      await ev(`(() => { UI.closeAll(); selLeader().raftWeek = weekOf(G.day); UI.open('object', { obj: G.objects.find((o) => o.t === 'raft') }); return true; })()`);
      await snap('d14-raftno');
      for (const [id, army, name] of [['boss', "[makeStack('oryctodromeus', 20), makeStack('asteriornis', 8), makeStack('ankylosaurus', 5), makeStack('giganotosaurus', 2), makeStack('argentinosaurus', 1)]", 'd14-battle'],
        ['gR1', "[makeStack('sturgeon', 20), makeStack('eutrephoceras', 8), makeStack('archelon', 5), makeStack('elasmosaurus', 2), makeStack('mosasaurus', 1)]", 'd14-reef']]) {
        await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); const n = G.neutrals.find((x) => x.id === '${id}'), l = selLeader();
          l.army = ${army}; l.x = n.x + 1; l.y = n.y; Camera.centerOn(l.x, l.y, true); Render.reset(); BattleUI.begin(n); return true; })()`);
        for (let k = 0; k < 40; k++) {
          const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side; })()`);
          if (who === 'p' || who === 'over') break;
          await sleep(400);
        }
        await snap(name, 600);
      }
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); return true; })()`);
      // session 16d: chapter 6's creatures, battle and things — a Mammals battle (Together's lines, Huddle used, the
      // active stack's line), Pack Hunt on an enemy stack, the lair, the Great Smilodon, the Lookout's dawn redwood, a
      // dwelling, the three blueprints (fat in Advanced: the biggest)
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Settings.set('hints', false); Play.newGame('warm', 'medium', 6, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1; G.map.seen.fill(1);
        const n = G.neutrals.find((x) => x.id === 'gGlycerol'), l = selLeader(); l.army = [makeStack('lemming', 20), makeStack('eurohippus', 8), makeStack('wolf', 5), makeStack('steppeHorse', 4), makeStack('mammoth', 2)];
        l.level = 6; G.stock.sugar = 60; l.x = n.x - 1; l.y = n.y; Camera.centerOn(l.x, l.y, true); Render.reset(); BattleUI.begin(n); return true; })()`);
      for (let k = 0; k < 40; k++) {
        const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side; })()`);
        if (who === 'p' || who === 'over') break;
        await sleep(400);
      }
      await ev(`(() => { const B = G.battle; if (!B || B.over) return false; BattleUI.instinct('huddle'); const s = stackById(B, B.active), q = BattleRender.centre(s.c, s.r); BattleUI.tap(q.x, q.y);
        const m = B.stacks.find((x) => x.side === 'p' && x.u === 'lemming'), p = BattleRender.centre(m.c, m.r); BattleUI.tap(p.x, p.y); return true; })()`);
      await snap('d16-battle', 700);
      await ev(`(() => { const B = G.battle; if (!B || B.over) return false; const e = B.stacks.find((s) => s.side === 'n' && s.n > 0); e.packTo = B.round; Render.dirty(); const q = BattleRender.centre(e.c, e.r); BattleUI.tap(q.x, q.y); return true; })()`);
      await snap('d16-pack', 500);
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); return true; })()`);
      await ev(`(() => { UI.closeAll(); UI.open('object', { obj: G.objects.find((o) => o.t === 'lair') }); return true; })()`);
      await snap('d16-lair');
      await ev(`(() => { UI.closeAll(); UI.open('neutral', { n: G.neutrals.find((n) => n.boss) }); return true; })()`);
      await snap('d16-boss');
      await ev(`(() => { UI.closeAll(); UI.open('object', { obj: G.objects.find((o) => o.t === 'lookout') }); return true; })()`);
      await snap('d16-lookout');
      await ev(`(() => { UI.closeAll(); UI.open('object', { obj: G.objects.find((o) => o.t === 'dwelling' && o.unit === 'reindeer') }); return true; })()`);
      await snap('d16-dwelling');
      await ev(`(() => { UI.closeAll(); for (const m of ['glycerol', 'fat', 'taurine']) if (!G.bp.known.includes(m)) G.bp.known.push(m); G.stock.C = 300; G.stock.N = 50; UI.open('blueprint', { mol: 'glycerol' }); return true; })()`);
      await snap('d16-asm-glycerol');
      await ev(`(() => { Settings.set('science', 'advanced'); UI.open('blueprint', { mol: 'fat' }); return true; })()`);
      await snap('d16-asm-fat');
      await ev(`(() => { Settings.set('science', 'basic'); UI.open('blueprint', { mol: 'taurine' }); return true; })()`);
      await snap('d16-asm-taurine');
      await ev(`(() => { UI.closeAll(); Settings.set('science', 'basic'); return true; })()`);
      // session 16h: chapter 6's drawings — two dwellings' cards (the Gastornis Nests, the Amber Ant Nest), battles on the
      // Lake Forest, the Savanna and the Rainforest (the mammoth rising above its hex), the empty fat
      // assembly in Basic (its three chains apart)
      for (const [u, name] of [['gastornis', 'h16-nests'], ['amberAnt', 'h16-antnest']]) {
        await ev(`(() => { UI.closeAll(); UI.clearToasts(); UI.open('object', { obj: G.objects.find((o) => o.t === 'dwelling' && o.unit === '${u}') }); return true; })()`);
        await snap(name);
      }
      for (const [id, name] of [['gF', 'h16-lake'], ['gV1', 'h16-savanna'], ['gJ1', 'h16-jungle']]) {
        await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); const n = G.neutrals.find((x) => x.id === '${id}'), l = selLeader();
          l.army = [makeStack('lemming', 20), makeStack('northernBat', 8), makeStack('steppeHorse', 5), makeStack('wolf', 3), makeStack('mammoth', 1)];
          l.x = n.x - 1; l.y = n.y; Camera.centerOn(l.x, l.y, true); Render.reset(); BattleUI.begin(n); return true; })()`);
        for (let k = 0; k < 40; k++) {
          const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side; })()`);
          if (who === 'p' || who === 'over') break;
          await sleep(400);
        }
        await snap(name, 600);
      }
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); UI.open('blueprint', { mol: 'fat' }); return true; })()`);
      await snap('h16-fat');
      await ev(`(() => { UI.closeAll(); return true; })()`);
      // session 15b: stacks and creature cards (owner's notes 2, 3, 11, 14–16, 18, 19) — the site card's first offer (the
      // weakest 8 that can live there), a settlement's rows (the level digits, the signs every creature tolerates, the
      // strength bars) with a stack picked (Split, Info), the creature card, its signs' fold and its Dismiss asked, a
      // Nest card with the fold open, the Leader card's Instinct line, the skill pick with Instinct, a group of two kinds
      // that cannot join an army with one free slot, the battle with the sword and the bow
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Play.newGame('micro', 'medium', 1); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1;
        const s = objectById('siteCold1'), gd = guardOf(s); if (gd) G.neutrals.splice(G.neutrals.indexOf(gd), 1);
        const l = selLeader(); l.army = [makeStack('bacterium', 20), makeStack('volvox', 12, 'env'), makeStack('jellyfish', 6), makeStack('sulfurBacterium', 9)];
        l.x = s.x; l.y = s.y; reveal(l.x, l.y, 3); G.stock.sugar = 200; Camera.centerOn(l.x, l.y, true); Render.reset(); HUD.update(); UI.open('object', { obj: s }); return true; })()`);
      await toRow('.settlePick'); await snap('s15b-settle');
      await ev(`(() => { document.querySelector('#win [data-act=settle]').click(); UI.closeAll(); UI.clearToasts(); const l = selLeader(); UI.open('colony', { col: colonyAt(l.x, l.y) }); return true; })()`);
      await snap('s15b-town');
      await ev(`(() => { document.querySelector('#win .slot[data-side=army][data-j="0"]').click(); return true; })()`);
      await snap('s15b-picked');
      await ev(`(() => { document.querySelector('#win [data-act=info]').click(); return true; })()`);
      await snap('s15b-creature');
      await ev(`(() => { document.querySelector('#win details.tolHelp').open = true; return true; })()`);
      await scroll(4000); await snap('s15b-signs');
      await ev(`(() => { document.querySelector('#win [data-act=dismiss]').click(); return true; })()`);
      await scroll(4000); await snap('s15b-dismiss');
      await ev(`(() => { UI.closeAll(); G.stock.sugar = 200; G.stock.protein = 200; capital().b.nest2 = 1; UI.open('colony', { col: capital(), card: 'nest2' }); const d = document.querySelector('#win details.tolHelp'); if (d) d.open = true; return !!d; })()`);
      await toRow('details.tolHelp'); await snap('s15b-nest-signs');
      await ev(`(() => { UI.closeAll(); UI.open('leader', { l: selLeader() }); return true; })()`);
      await snap('s15b-leader');
      await ev(`(() => { UI.closeAll(); G.kingdom = 'micro'; const l = selLeader(); l.picks = [['instinct', 'anatomy']]; UI.open('skill', { l }); return true; })()`);
      await snap('s15b-skill');
      await ev(`(() => { UI.closeAll(); const l = selLeader(); l.picks = []; const n = G.neutrals.find((x) => x.id === 'gChitin');
        l.army = [makeStack('volvox', 200), makeStack('bacterium', 300), makeStack('sulfurBacterium', 200), makeStack('chlamydomonas', 100)];
        l.x = n.x - 1; l.y = n.y; reveal(l.x, l.y, 3); Camera.centerOn(l.x, l.y, true); Render.reset(); HUD.update(); UI.open('fight', { n }); return true; })()`);
      await snap('s15b-join');
      await ev(`(() => { UI.closeAll(); const n = G.neutrals.find((x) => x.id === 'gChitin'), l = selLeader(); l.army = [makeStack('volvox', 12), makeStack('bacterium', 20)]; BattleUI.begin(n); return true; })()`);
      for (let k = 0; k < 40; k++) {
        const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side; })()`);
        if (who === 'p' || who === 'over') break;
        await sleep(400);
      }
      await snap('s15b-battle', 600);
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); return true; })()`);
      // session 15d: the look of the Leaders and of my things (owner's notes 5, 6, 8, 9, 12, 17) — the map with two
      // Leaders, settlements of each size with the flag and their names (the Reptiles, chapter 5), the Atlas with a card
      // that was never listed (chapter 3's River), the new blueprint's Assemble / Later, the quest card of a done quest,
      // the beaten Master's lair
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Play.newGame('reptiles', 'medium', 5); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1;
        const cap = capital(); cap.b.centre = 3; const d = (o) => Math.abs(o.x - cap.x) + Math.abs(o.y - cap.y);
        const sites = G.objects.filter((o) => o.t === 'site').sort((a, b) => d(a) - d(b)).slice(0, 2);
        sites.forEach((s, i) => { const gd = guardOf(s); if (gd) G.neutrals.splice(G.neutrals.indexOf(gd), 1); G.colonies.push({ id: 'shot' + i, x: s.x, y: s.y, capital: false, site: s.id, b: i ? { nest1: 1 } : {}, avail: {}, garrison: [makeStack(G.leaders[0].army[0].u, 8)], builtDay: 0, day: 1 }); reveal(s.x, s.y, 3); });
        const l = G.leaders[0], l2 = newLeader(cap.x - 1, cap.y + 1, [makeStack(l.army[0].u, 5)]); G.leaders.push(l2); l.x = cap.x + 1; l.y = cap.y - 1;
        Camera.zoom = 1.3; Camera.clamp(); Camera.centerOn(cap.x + 1, cap.y, true); Render.reset(); HUD.update(); return true; })()`);
      await snap('s15d-map', 600);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Play.newGame('sea', 'medium', 3); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1; atlasOpen('b:river'); atlasOpen('u:goniatites'); UI.clearToasts(); UI.open('atlas'); return true; })()`);
      await snap('s15d-atlas');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Play.newGame('arthropods', 'medium', 1); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1; G.bp.known.push('glycine'); GameEvents.emit('blueprint', { mol: 'glycine' }); return true; })()`);
      await snap('s15d-bp');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.day = 8; const w = weekOf(G.day); G.quest = { week: w, kind: 'snow', n: 2, have: 2, done: true, reward: { sugar: 6 } }; G.atlas.photosynthesis = 1; G.quiz = { week: w, id: 'photo1', ans: null }; HUD.update(); UI.open('quest'); return true; })()`);
      await snap('s15d-quest');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); const b = G.neutrals.find((n) => n.boss); G.neutrals.splice(G.neutrals.indexOf(b), 1); bossReward(); UI.closeAll();
        const o = G.objects.find((x) => x.t === 'lair'); reveal(o.x, o.y, 2); Camera.centerOn(o.x, o.y, true); Render.reset(); UI.open('object', { obj: o }); return true; })()`);
      await snap('s15d-lair');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); return true; })()`);
      // session 15a (the owner's notes 1 and 13): the chip over a tapped blueprint with its path, the chip over a rock
      // whose guard the Leader stands beside (no path), the chip Select over the other Leader with the path to it, the
      // Leader card with Meet, the meeting window (its rows, a stack picked, its molecules)
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Play.newGame('arthropods', 'medium', 1); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1; Cheats.revealMap();
        const l = selLeader(), o = G.objects.filter((o) => o.t === 'blueprint' && !guardOf(o) && findPath(l, o.x, o.y)).sort((a, b) => findPath(l, a.x, a.y).total - findPath(l, b.x, b.y).total)[0];
        Camera.zoom = 1.3; Camera.clamp(); Camera.centerOn(o.x, o.y); Render.reset(); Play.planTo(o.x, o.y); return true; })()`);
      await snap('s15a-chip');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); const o = objectById('srcLime'), n = guardOf(o), l = selLeader();
        for (const [dx, dy] of [[1, 1], [0, 1], [1, 0], [-1, 1]]) { const x = n.x + dx, y = n.y + dy; if (walkable(l, x, y) && !objectTile(x, y)) { l.x = x; l.y = y; break; } }
        Camera.centerOn(o.x, o.y); Render.reset(); Play.planTo(o.x, o.y); return true; })()`);
      await snap('s15a-beside');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); const c = capital(); c.b.incubator = 1; G.stock.sugar = 300; G.stock.protein = 300; hireLeader(c); const m = G.leaders[1], l = selLeader(); l.x = c.x; l.y = c.y; l.mp = 12;
        const t = []; for (let y = c.y - 4; y <= c.y + 4; y++) for (let x = c.x - 4; x <= c.x + 4; x++) if (inMap(x, y) && walkable(l, x, y) && !objectTile(x, y) && !zoneAt(x, y) && Math.max(Math.abs(x - c.x), Math.abs(y - c.y)) === 3) t.push([x, y]);
        m.x = t[0][0]; m.y = t[0][1]; m.army = [makeStack('trilobite', 6)]; G.bp.known.push('chitin', 'formicAcid'); G.bp.store.chitin = 1; G.bp.store.formicAcid = 1; equip(l, 'chitin'); equip(m, 'formicAcid');
        Camera.centerOn((l.x + m.x) / 2, (l.y + m.y) / 2); Render.reset(); Play.planTo(m.x, m.y); return true; })()`);
      await snap('s15a-select');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); MapTap.clear(); const l = selLeader(), m = G.leaders[1]; l.x = m.x + (m.x > 1 ? -1 : 1); l.y = m.y; l.plan = null; Render.reset(); UI.open('leader', { l }); return !!leaderBeside(l); })()`);
      await snap('s15a-leader-meet');
      await ev(`(() => { document.querySelector('#win [data-act=meet]').click(); return UI.name; })()`);
      await snap('s15a-meet');
      await ev(`(() => { document.querySelector('#win .slot[data-side=army][data-j="0"]').click(); return true; })()`);
      await snap('s15a-meet-picked');
      await ev(`(() => { document.querySelector('#win .slot[data-side=army][data-j="0"]').click(); return true; })()`);
      await scroll(4000); await snap('s15a-meet-mols');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); MapTap.clear(); return true; })()`);
      // notes 2 · map (docs/owner-notes-2.md notes 1, 2, 4): the meeting's move dialog at the most (8 of 8), the card of
      // Marine Snow beside a wild group that is not its guard (no fight, "not its guard"), the fossil's experience toast
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); MapTap.clear(); Play.newGame('arthropods', 'medium', 1); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1; Cheats.revealMap();
        const c = capital(); c.b.incubator = 1; G.stock.sugar = 300; G.stock.protein = 300; hireLeader(c); const m = G.leaders[1], l = selLeader();
        l.army = [makeStack('trilobite', 8), makeStack('asaphus', 3)]; m.army = [makeStack('trilobite', 4)];
        const t = []; for (let y = c.y - 3; y <= c.y + 3; y++) for (let x = c.x - 3; x <= c.x + 3; x++) if (inMap(x, y) && walkable(l, x, y) && !objectTile(x, y) && !zoneAt(x, y) && Math.max(Math.abs(x - c.x), Math.abs(y - c.y)) === 2) t.push([x, y]);
        l.x = t[0][0]; l.y = t[0][1]; m.x = l.x + (walkable(l, l.x + 1, l.y) && !objectTile(l.x + 1, l.y) ? 1 : -1); m.y = l.y; l.plan = null;
        Camera.centerOn(l.x, l.y); Render.reset(); UI.open('meet', { l, m });
        document.querySelector('#win .slot[data-side=army][data-j="0"]').click(); document.querySelector('#win .slot[data-side=other][data-j="1"]').click(); return true; })()`);
      await snap('n2-move');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); MapTap.clear(); G.leaders.splice(1, 1); G.sel = 0; const l = selLeader(); l.army = [makeStack('trilobite', 20)]; l.mp = leaderMaxMp(l); l.plan = null;
        const free = (x, y) => inMap(x, y) && walkable(l, x, y) && !objectTile(x, y) && !neutralAt(x, y);
        // (the game's seed is random: the first place where the snow, the group diagonal from it and a way in from the
        // other side fit — the groups near it step aside — and the path ends on the snow without crossing the zone)
        const proto = G.neutrals.find((q) => !q.hunter && !q.boss), keep = G.neutrals.slice();
        let best = null;
        for (let y = 2; y < G.map.h - 3 && !best; y++) for (let x = 2; x < G.map.w - 3 && !best; x++) {
          if (![[0, 0], [-1, -1], [1, 1], [2, 2]].every(([dx, dy]) => free(x + dx, y + dy) && !colonyAt(x + dx, y + dy)) || Math.max(Math.abs(x - capital().x), Math.abs(y - capital().y)) <= 3) continue;
          G.neutrals = keep.filter((q) => Math.max(Math.abs(q.x - x), Math.abs(q.y - y)) > 4 || q.boss);
          G.neutrals.push(Object.assign(JSON.parse(JSON.stringify(proto)), { id: 'n2N', x: x - 1, y: y - 1, guards: null, hunter: false }));
          l.x = x + 2; l.y = y + 2;
          const p = findPath(l, x, y);
          if (p && p.steps.slice(0, -1).every((s) => !zoneAt(s.x, s.y))) best = { x, y }; else G.neutrals = keep.slice();
        }
        const { x, y } = best;
        const o = { id: 'n2Snow', t: 'snow', C: 12, N: 4, x, y }; G.objects.push(o);
        l.x = x + 2; l.y = y + 2; Camera.centerOn(x, y, true); Render.reset(); UI.open('object', { obj: o }); return true; })()`);
      await snap('n2-snow-card');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); const l = selLeader(); const f = { id: 'n2Fos', t: 'fossil', exp: 60, card: 'fossilTrilobite', x: l.x + 1, y: l.y, used: [] }; G.objects.push(f);
        l.mp = leaderMaxMp(l); planPath(l, f.x, f.y); Play.goTo(f.x, f.y); return true; })()`);
      await sleep(1200);
      await snap('n2-fossil');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); MapTap.clear(); return true; })()`);
      // session 13c: the monsoon — the HUD chip on a wet week with the wadi a river, the calendar (and its bottom), a
      // waterhole's card, the Leader card after a drink, the week's pop-up of the first dry week, the wadi dry, a desert
      // settlement's Meadow with this and next week's Water, the salt crystal in Advanced (its + and − corners, a wrong
      // charge refused), trehalose half filled
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Play.newGame('arthropods', 'medium', 4); UI.closeAll(); UI.clearToasts(); Cheats.revealMap(); G.stats.battles = 1;
        const w = objectById('wh1'); Camera.zoom = 1; Camera.centerOn(w.x + 2, w.y, true); Render.reset(); HUD.update(); return true; })()`);
      await snap('w13-hud', 600);
      await ev(`(() => { UI.open('monsoon'); return true; })()`);
      await snap('w13-cal');
      await scroll(4000); await snap('w13-cal-bottom');
      await ev(`(() => { UI.closeAll(); UI.open('object', { obj: objectById('wh1') }); return true; })()`);
      await snap('w13-waterhole');
      await ev(`(() => { UI.closeAll(); const l = selLeader(), w = objectById('wh1'); l.x = w.x; l.y = w.y; drink(l, 'hole'); UI.open('leader', { l }); return true; })()`);
      await snap('w13-leader');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Cheats.nextWeek(); HUD.update(); Render.reset(); return true; })()`);
      await snap('w13-week', 600);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); return true; })()`);
      await snap('w13-dry', 500);
      await ev(`(() => { UI.closeAll(); const s = objectById('siteDes2'), g = guardOf(s); if (g) G.neutrals.splice(G.neutrals.indexOf(g), 1);
        const l = selLeader(); l.army.push(makeStack('triassaraneus', SETTLE_MIN)); l.x = s.x; l.y = s.y; G.stock.sugar += 40; settle(l, [l.army.length - 1]);
        const c = G.colonies.find((x) => !x.capital); c.b.meadow = 2; UI.clearToasts(); UI.open('colony', { col: c, card: 'meadow' }); return true; })()`);
      await snap('w13-meadow');
      await ev(`(() => { UI.closeAll(); Settings.set('science', 'advanced'); G.bp.known.push('salt', 'trehalose'); G.stock.C = 300;
        UI.open('blueprint', { mol: 'salt' }); const L = bpLayout('salt'); const p = L.slots.map(() => null); Assembly.set('salt', p);
        L.slots.forEach((s, i) => { if (i < 3) Assembly.put(i, s.piece); }); const bad = L.slots.findIndex((s, i) => i >= 3 && s.piece === 'Cl'); Assembly.put(bad, 'Na'); UI.refresh(); return true; })()`);
      await snap('w13-asm-salt');
      await ev(`(() => { Settings.set('science', 'basic'); UI.open('blueprint', { mol: 'trehalose' }); const L = bpLayout('trehalose'); const p = asmSolve('trehalose');
        L.slots.forEach((s, i) => { if (s.kind !== 'block') p[i] = null; }); Assembly.set('trehalose', p); UI.refresh(); return true; })()`);
      await snap('w13-asm-treh');
      await ev(`(() => { UI.closeAll(); Settings.set('science', 'basic'); return true; })()`);
      await ev(`(() => { UI.closeAll(); Progress.put({ v: 1, chapters: { 1: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['glucose', 'chitin'] },
        2: { best: { medium: 3 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['water', 'cellulose', 'chlorophyll'], survivor: { u: 'ichthyostega', biome: 'forest' } } }, atlas: {} }); UI.open('earth'); return true; })()`);
      // session 12b: Flora — the start card with four kingdoms and Flora's trait line, a rooted tree's turn in battle, the
      // Level 4 Nest with its photosynthesis and the scale tree's traits, the fight card that refuses rooted against
      // rooted, the result of a standoff
      await ev(`(() => { UI.closeAll(); UI.open('chapterStart', { n: 3, back: 'earth' }); document.querySelector('#win [data-act=king][data-k=flora]').click(); return true; })()`);
      await snap('b12-start');
      await ev(`(() => { UI.closeAll(); Play.newGame('flora', 'medium', 3); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1;
        selLeader().army = [makeStack('moss', 20), makeStack('calamites', 8), makeStack('medullosa', 6), makeStack('lepidodendron', 2)]; return true; })()`);
      await ev(`(() => { const n = G.neutrals.find((x) => x.id === 'gCoal'), l = selLeader(); l.x = n.x - 1; l.y = n.y; reveal(l.x, l.y, 3); Camera.centerOn(l.x, l.y, true); Render.reset(); BattleUI.begin(n); return true; })()`);
      for (let k = 0; k < 60; k++) {
        const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side === 'n' ? 'n' : s.u; })()`);
        if (who === 'lepidodendron' || who === 'over') break;
        if (who === 'busy' || who === 'n') { await sleep(400); continue; }
        await ev(`(() => { document.querySelector('#battle [data-act=defend]').click(); return true; })()`); await sleep(300);
      }
      await snap('b12-rooted', 600);
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); const c = capital(); c.b.nest3 = 1; c.b.nest4 = 1; c.avail[4] = 3; G.stock.sugar = 200; G.stock.protein = 200; HUD.update(); UI.open('colony', { col: c, card: 'nest4' }); return true; })()`);
      await snap('b12-nest');
      await ev(`(() => { UI.closeAll(); const l = selLeader(); l.army = [makeStack('lepidodendron', 3)];
        const n = { id: 'gTree', x: l.x + 1, y: l.y + 1, army: [makeStack('glossopteris', 4)], hunter: false, active: true, guards: null, boss: false, path: [] };
        G.neutrals.push(n); reveal(l.x, l.y, 3); UI.open('fight', { n }); return true; })()`);
      await snap('b12-standoff');
      await ev(`(() => { UI.closeAll(); const l = selLeader(), n = G.neutrals.find((x) => x.id === 'gTree');
        G.battle = makeBattle(battleOpts(l, n, 5, true)); const res = quickResolve();
        UI.open('battleResult', { res }); return true; })()`);
      await snap('b12-result');
      await ev(`(() => { UI.closeAll(); G.neutrals = G.neutrals.filter((n) => n.id !== 'gTree'); return true; })()`);
      // session 13b: the Reptiles — chapter 4's start card with five kingdoms in one row and the Reptiles' trait line, the
      // map with their flag, a battle turn after Bask (the sun, the stack's card), Boom on the enemies near, the Level 3 Nest
      await ev(`(() => { UI.closeAll(); Progress.put({ v: 1, chapters: { 1: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['glucose', 'chitin'] },
        2: { best: { medium: 3 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['water', 'cellulose', 'chlorophyll'] },
        3: { best: { medium: 3 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['cellulose', 'lignin', 'starch'], survivor: { u: 'hylonomus', biome: 'upland3' } } }, atlas: {} });
        UI.open('chapterStart', { n: 4, back: 'earth' }); document.querySelector('#win [data-act=king][data-k=reptiles]').click(); return true; })()`);
      await snap('b13-start');
      await ev(`(() => { UI.closeAll(); Play.newGame('reptiles', 'medium', 4); UI.closeAll(); UI.clearToasts(); const l = selLeader(); Camera.centerOn(l.x, l.y, true); Render.reset(); HUD.update(); return true; })()`);
      await snap('b13-map', 900);
      await ev(`(() => { const l = selLeader(); l.level = 6; l.ins = 2; G.stock.sugar = 60; G.stats.battles = 1;
        l.army = [makeStack('megachirella', 20), makeStack('euparkeria', 6), makeStack('rutiodon', 3), makeStack('herrerasaurus', 1)];
        const n = G.neutrals.find((x) => x.id === 'gWax'); l.x = n.x - 1; l.y = n.y; reveal(l.x, l.y, 3); Camera.centerOn(l.x, l.y, true); Render.reset(); BattleUI.begin(n); return true; })()`);
      for (let k = 0; k < 40; k++) {
        const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side; })()`);
        if (who === 'p' || who === 'over') break;
        await sleep(400);
      }
      await ev(`(() => { const B = G.battle; BattleUI.instinct('bask'); const s = stackById(B, B.active), p = BattleRender.centre(s.c, s.r); BattleUI.tap(p.x, p.y); return !!s.bask; })()`);
      await snap('b13-bask', 600);
      await ev(`(() => { const B = G.battle; const s = stackById(B, B.active); const q = BattleRender.centre(s.c, s.r); BattleUI.tap(q.x, q.y); return true; })()`);
      await snap('b13-unit');
      await ev(`(() => { const B = G.battle; const n = B.stacks.find((x) => x.side === 'n' && x.n > 0), p = stackById(B, B.active); n.c = p.c + 1; n.r = p.r; B.insRound = 0;
        act({ t: 'instinct', id: 'boom', target: p.id }); BattleUI.refresh(); Render.dirty(); return true; })()`);
      await snap('b13-boom', 700);
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); const c = capital(); c.b.nest3 = 1; c.avail[3] = 5; G.stock.sugar = 200; G.stock.protein = 200; HUD.update(); UI.open('colony', { col: c, card: 'nest3' }); return true; })()`);
      await snap('b13-nest');
      await ev(`(() => { UI.closeAll(); return true; })()`);
      // session 13d: chapter 4's creatures and things — a dwelling of another kingdom (the Rhynchosaur Herd) and its guard,
      // the Great Postosuchus whose desert stays, the rift's volcanic fissure, the Petrified Forest's Lookout tree, a battle
      // on the Red Desert's field (dunes, red rocks) and an enemy stack's card there
      await ev(`(() => { UI.closeAll(); Play.newGame('arthropods', 'medium', 4, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1; G.map.seen.fill(1);
        Camera.centerOn(9, 7, true); Render.reset(); UI.open('object', { obj: G.objects.find((o) => o.t === 'dwelling' && o.unit === 'hyperodapedon') }); return true; })()`);
      await snap('d13-dwelling');
      await ev(`(() => { UI.closeAll(); const d = G.objects.find((o) => o.t === 'dwelling' && o.unit === 'hyperodapedon');
        UI.open('neutral', { n: guardOf(d) }); return true; })()`);
      await snap('d13-guard');
      await ev(`(() => { UI.closeAll(); UI.open('neutral', { n: G.neutrals.find((n) => n.boss) }); return true; })()`);
      await snap('d13-boss');
      await ev(`(() => { UI.closeAll(); UI.open('object', { obj: G.objects.find((o) => o.t === 'fissure') }); return true; })()`);
      await snap('d13-fissure');
      await ev(`(() => { UI.closeAll(); UI.open('object', { obj: G.objects.find((o) => o.t === 'lookout' && biomeAt(o.x, o.y) === 'upland4') || G.objects.find((o) => o.t === 'lookout') }); return true; })()`);
      await snap('d13-lookout');
      await ev(`(() => { UI.closeAll(); const n = G.neutrals.find((x) => x.id === 'gDes2'), l = selLeader();
        l.army = [makeStack('triassaraneus', 12), makeStack('gigatitan', 2), makeStack('crayfish', 4), makeStack('triamyxa', 10)];
        l.x = n.x + 1; l.y = n.y; reveal(l.x, l.y, 3); Camera.centerOn(l.x, l.y, true); Render.reset(); BattleUI.begin(n); return true; })()`);
      for (let k = 0; k < 40; k++) {
        const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side; })()`);
        if (who === 'p' || who === 'over') break;
        await sleep(400);
      }
      await snap('d13-battle', 600);
      await ev(`(() => { const B = G.battle; const s = B.stacks.find((x) => x.side === 'n' && x.n > 0), q = BattleRender.centre(s.c, s.r); BattleUI.tap(q.x, q.y); return true; })()`);
      await snap('d13-unit');
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); return true; })()`);
      // session 12c: the coal and pinene blueprints (their "all" buttons, pinene's ready ring), the capital's Peat Bog
      // (its card, its bottom, paused), the air card at 28.6 % (the meter, the fire risk; the CO₂ bar at its bottom), a
      // fire week's pop-up (30.5 % O₂, the end of week 2) and its patch on the map, the Burnt Ground with the Charcoal
      await ev(`(() => { UI.closeAll(); Settings.set('science', 'basic'); Play.newGame('arthropods', 'medium', 3); UI.closeAll(); UI.clearToasts(); Cheats.revealMap(); G.stats.battles = 1;
        G.bp.known.push('coal', 'pinene'); G.stock.sugar = 200; G.stock.C = 300; HUD.update(); UI.open('blueprint', { mol: 'coal' }); return true; })()`);
      await snap('ch3-asm-coal');
      await ev(`(() => { assemble('coal', asmSolve('coal')); UI.open('blueprint', { mol: 'pinene' }); return true; })()`);
      await snap('ch3-asm-pinene');
      await ev(`(() => { UI.closeAll(); const r = build(capital(), 'peatBog'); if (!r.ok) return 'EXC peatBog: ' + r.why; capital().buried = 72; G.buried = 72; UI.open('colony', { col: capital(), card: 'peatBog' }); return true; })()`);
      await snap('ch3-bog');
      await scroll(4000); await snap('ch3-bog-bottom');
      await ev(`(() => { setBog(capital(), true); UI.open('colony', { col: capital(), card: 'peatBog' }); return true; })()`);
      await snap('ch3-bog-paused');
      await ev(`(() => { setBog(capital(), false); UI.closeAll(); G.o2 = 28.6; G.co2 = 1.4; HUD.update(); UI.open('air'); return true; })()`);
      await snap('ch3-air');
      await scroll(4000); await snap('ch3-air-bottom');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.o2 = 30.5; G.day = 2 * DAYS_PER_WEEK; Play.endDay(); return !!G.fire; })()`);
      await snap('ch3-fire-warn', 600);
      await ev(`(() => { const b = document.querySelector('#pop [data-act=fireMap]'); if (!b) return 'EXC no fireMap'; b.click(); return true; })()`);
      await snap('ch3-fire-map', 500);
      await ev(`(() => { const f = G.fire; G.day = f.day - 1; G.o2 = 30.5; endDay(); UI.closeAll(); UI.clearToasts(); Camera.centerOn(f.x, f.y, true); Render.reset(); HUD.update(); return !!G.lastFire; })()`);
      await snap('ch3-burnt', 500);
      await ev(`(() => { UI.open('object', { obj: G.objects.find((o) => o.t === 'charcoal') }); return true; })()`);
      await snap('ch3-charcoal');
      // session 12e: chapter 3's two pulses — the HUD with the pulse counter (🌳), the mentor's warning a week before
      // pulse 1 and the one about the home's wet creatures, the threat card's step of pulse 1 and the survival list with
      // its second part, pulse 1's banner on the map (the dry front) and its window, the HUD after it (🌋), the dried
      // capital's Algae Garden, the Great Dying's banner (the volcano's glow), the catastrophe window, the result (a win
      // with its stars and the picture chain, a loss by the capital), the start card of chapter 3, the boss's cysteine
      // and the Earth screen with chapter 3 passed
      const e12game = (diff, home) => `(() => { UI.closeAll(); Settings.set('hints', false); Play.newGame('sea', '${diff}', 3); UI.closeAll(); UI.clearToasts(); Cheats.revealMap(); G.stats.battles = 1;
        const col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
        const find = (now, end) => { for (const u of Object.keys(UNITS)) for (const v of [null, 'env']) if (UNITS[u].kingdom === 'sea' && canLive(u, v, now) && canLive(u, v, end)) return [u, v]; };
        const deep = find(['water', 'depth'], ['water', 'depth', 'stagnant']), cold = find(['water', 'cold'], ['water', 'acid']);
        capital().garrison = ${home ? "[makeStack('proterogyrinus', 12), makeStack('hylonomus', 9)]" : "[makeStack('proterogyrinus', 12)]"}; capital().b.peatBog = 1;
        col('sSwamp', 25, 16, [makeStack('proterogyrinus', 10)]); col('sUp', 37, 3, [makeStack('hylonomus', 10)]);
        col('sDeep', 3, 3, [makeStack(deep[0], 10, deep[1])]); ${home ? "col('sCold', 4, 23, [makeStack(cold[0], 10, cold[1])]);" : ''}
        const l = selLeader(); l.army = [makeStack('akmonistion', 10)]; l.x = 20; l.y = 3;
        G.neutrals = G.neutrals.filter((n) => !n.hunter); G.day = pulseDay(0) - 5; Camera.centerOn(capital().x, capital().y, true); Render.reset(); HUD.update(); return true; })()`;
      await ev(e12game('medium', true));
      await snap('e12-hud');
      await ev(`(() => { Settings.set('hints', true); for (const h of Object.keys(HINTS)) G.hints[h] = true; delete G.hints.pulseWarn3; Mentor.check(); return true; })()`);
      await snap('e12-warn', 900);
      await ev(`(() => { UI.closeAll(); delete G.hints.homeDry3; Mentor.check(); return true; })()`);
      await snap('e12-home-dry', 900);
      await ev(`(() => { UI.closeAll(); Settings.set('hints', false); UI.open('threat'); return true; })()`);
      await snap('e12-threat1');
      await scroll(4000); await snap('e12-threat1-bottom');
      await ev(`(() => { UI.open('survival'); return true; })()`);
      await snap('e12-survival');
      await scroll(4000); await snap('e12-survival-bottom');
      await ev(`(() => { UI.closeAll(); G.day = pulseDay(0) - 1; HUD.update(); Play.endDay(); return true; })()`);
      await snap('e12-banner1', 900);
      await waitFor(`UI.name === 'pulse' && !ResultsUI.catShowing`, 8000);
      await snap('e12-pulse1');
      await scroll(4000); await snap('e12-pulse1-bottom');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); HUD.update(); return true; })()`);
      await snap('e12-hud2');
      await ev(`(() => { UI.open('colony', { col: capital(), card: 'garden' }); return true; })()`);
      await snap('e12-garden');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.day = pulseDay(1) - 1; HUD.update(); Play.endDay(); return true; })()`);
      await snap('e12-banner2', 1300);
      await waitFor(`UI.name === 'catastrophe' && !ResultsUI.catShowing`, 9000);
      await ev(`(() => { UI.clearToasts(); return true; })()`);
      await snap('e12-cat');
      await scroll(4000); await snap('e12-cat-bottom');
      await ev(`UI.open('result'); true`);
      await snap('e12-result', 900);
      await toRow('.chain'); await snap('e12-result-chain');
      await ev(e12game('easy', false));
      await ev(`(() => { loseSettlement(colonyById('sDeep'), 'test'); G.day = pulseDay(0) - 1; endDay(); G.day = pulseDay(1) - 1; endDay(); Play.showEnd(); ResultsUI.skipCat(); UI.clearToasts(); UI.open('result'); return true; })()`);
      await snap('e12-loss', 800);
      await scroll(4000); await snap('e12-loss-bottom');
      await ev(`(() => { UI.closeAll(); Play.newGame('sea', 'medium', 3); UI.closeAll(); UI.clearToasts(); bossReward(); return true; })()`);
      await snap('e12-boss', 700);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Play.toStart(); Progress.put({ v: 1, chapters: { 1: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea' }, 2: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea' },
        3: { best: { medium: 3 }, passed: true, kingdoms: ['sea'], last: 'sea', bed: true } }, atlas: {} }); UI.open('chapterStart', { n: 3, back: 'earth' }); return true; })()`);
      await snap('e12-start');
      await ev(`(() => { UI.closeAll(); UI.open('earth'); return true; })()`);
      await snap('e12-earth');
      await ev(`(() => { UI.closeAll(); Progress.put({ v: 1, chapters: {}, atlas: {} }); return true; })()`);
      // session 13e: chapter 4's two pulses — the HUD on a wet week with the weather chip (🌧) beside the countdown of the
      // Long Rain (🌊), the mentor's warning on day 3 (the home in the rift will not last) and a week before the rain, the
      // threat card and the survival list ("At the end: your capital (lava)"), the rain on the map and pulse 1's window,
      // the HUD after it (🔥), the volcanoes' banner (lava along the rift), the catastrophe, the result with three stars
      // and the picture chain (the fern spike), a loss with the capital's tip, the Master's vitamin D, the bed dug (no
      // card yet) and the start card of chapter 4
      const e13game = (diff, settle) => `(() => { UI.closeAll(); Settings.set('hints', false); Play.newGame('reptiles', '${diff}', 4); UI.closeAll(); UI.clearToasts(); Cheats.revealMap(); G.stats.battles = 1;
        const col = (id, x, y, gar, b) => G.colonies.push({ id, x, y, capital: false, b: b || {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
        const find = (now, end) => { for (const u of Object.keys(UNITS)) for (const v of [null, 'env']) if (UNITS[u].kingdom !== 'wild' && canLive(u, v, now) && canLive(u, v, end)) return [u, v]; };
        const polar = find(['land', 'cold'], ['land', 'cold']), bor = find(['water', 'cold'], ['water', 'cold']);
        capital().garrison = [makeStack('megachirella', 20)];
        col('sFlat', 12, 8, [makeStack('megachirella', 10)]);
        ${settle ? "col('sTown', 20, 10, [makeStack('megachirella', 12)], { townHall: 1 }); col('sPol', 25, 3, [makeStack(polar[0], 10, polar[1])]); col('sBor', 10, 2, [makeStack(bor[0], 10, bor[1])]); col('sUp', 25, 22, [makeStack('megachirella', 10)]);" : ''}
        const l = selLeader(); l.army = [makeStack('megachirella', 10)]; l.x = 15; l.y = 11;
        G.neutrals = G.neutrals.filter((n) => !n.hunter); G.day = 3; Camera.centerOn(capital().x, capital().y, true); Render.reset(); HUD.update(); return true; })()`;
      await ev(e13game('medium', false));
      await snap('e13-hud');
      await ev(`(() => { Settings.set('hints', true); for (const h of Object.keys(HINTS)) G.hints[h] = true; delete G.hints.rift4; delete G.hints.capital3; delete G.hints.capital; Mentor.check(); return true; })()`);
      await snap('e13-warn', 900);
      await ev(`(() => { UI.closeAll(); G.day = pulseDay(0) - 5; HUD.update(); delete G.hints.pulseWarn4; Mentor.check(); return true; })()`);
      await snap('e13-pulse-warn', 900);
      await ev(`(() => { UI.closeAll(); delete G.hints.pulseRisk4; Mentor.check(); return true; })()`);
      await snap('e13-pulse-risk', 900);
      await ev(`(() => { UI.closeAll(); Settings.set('hints', false); UI.open('threat'); return true; })()`);
      await snap('e13-threat1');
      await scroll(4000); await snap('e13-threat1-bottom');
      await ev(`(() => { UI.open('threat', { step: 2 }); return true; })()`);
      await scroll(4000); await snap('e13-threat2-bottom');
      await ev(`(() => { UI.open('survival'); return true; })()`);
      await snap('e13-survival');
      await scroll(4000); await snap('e13-survival-bottom');
      await ev(`(() => { UI.closeAll(); G.day = pulseDay(0) - 1; HUD.update(); Play.endDay(); return true; })()`);
      await snap('e13-banner1', 1200);
      await waitFor(`UI.name === 'pulse' && !ResultsUI.catShowing`, 8000);
      await snap('e13-pulse1');
      await scroll(4000); await snap('e13-pulse1-bottom');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); HUD.update(); Camera.centerOn(14, 10, true); Render.reset(); return true; })()`);
      await snap('e13-hud2');
      await ev(e13game('medium', true));
      await ev(`(() => { G.day = pulseDay(0) - 1; endDay(); G.bed.dug = G.day; UI.closeAll(); UI.clearToasts(); G.day = pulseDay(1) - 1; HUD.update(); Play.endDay(); return true; })()`);
      await snap('e13-banner2', 1300);
      await snap('e13-banner2-flags', 1800);
      await waitFor(`UI.name === 'catastrophe' && !ResultsUI.catShowing`, 9000);
      await ev(`(() => { UI.clearToasts(); return true; })()`);
      await snap('e13-cat');
      await scroll(4000); await snap('e13-cat-bottom');
      await ev(`UI.open('result'); true`);
      await snap('e13-result', 900);
      await toRow('.chain'); await snap('e13-result-chain');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Camera.centerOn(14, 14, true); Render.reset(); return true; })()`);
      await snap('e13-map-after', 500);
      await ev(e13game('easy', false));
      await ev(`(() => { G.day = pulseDay(0) - 1; endDay(); G.day = pulseDay(1) - 1; endDay(); Play.showEnd(); ResultsUI.skipCat(); UI.clearToasts(); UI.open('result'); return true; })()`);
      await snap('e13-loss', 800);
      await scroll(4000); await snap('e13-loss-bottom');
      await ev(`(() => { UI.closeAll(); Play.newGame('reptiles', 'medium', 4); UI.closeAll(); UI.clearToasts(); bossReward(); return true; })()`);
      await snap('e13-boss', 700);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); const l = selLeader(), b = G.bed; b.shown = true; G.objects.push({ id: 'bed', t: 'bed', x: b.x, y: b.y, card: b.card, dug: false }); l.x = b.x; l.y = b.y; l.mp = 5; dig(l); return true; })()`);
      await snap('e13-dug', 700);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); UI.open('fossilMap'); return true; })()`);
      await snap('e13-fosmap');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Play.toStart(); Progress.put({ v: 1, chapters: { 1: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea' }, 2: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea' },
        3: { best: { medium: 3 }, passed: true, kingdoms: ['sea'], last: 'sea', survivor: { u: 'hylonomus', biome: 'upland3' } } }, atlas: {} }); UI.open('chapterStart', { n: 4, back: 'earth' }); return true; })()`);
      await snap('e13-start');
      await scroll(4000); await snap('e13-start-bottom');
      await ev(`(() => { UI.closeAll(); Progress.put({ v: 1, chapters: {}, atlas: {} }); return true; })()`);
      // session 14e: chapter 5's catastrophe — the HUD (🌊), the mentor's warnings (the dark winter on day 3, the High Sea
      // a week and a day before, a colony on the Lowland at risk), the threat card and the survival list, the sea's banner
      // and pulse 1's window (the land two parts), the hint after it, the HUD (💥), the asteroid's warnings, the threat
      // card on its eve (the Master starves), the impact's banner and window (the crater), the air card in the dark, the
      // crater's card, the dark winter's banner, the catastrophe, the result (★★, the Master starved) and its chain,
      // a loss and its chain, the Master of the Era's card with its day of starving
      const e14game = (lowland) => `(() => { UI.closeAll(); Settings.set('hints', false); Play.newGame('reptiles', 'medium', 5); UI.closeAll(); UI.clearToasts(); Cheats.revealMap(); G.stats.battles = 1;
        const col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
        const find = (c) => { for (const v of [null, 'env']) for (const u of Object.keys(UNITS)) if (UNITS[u].kingdom !== 'wild' && canLive(u, v, c)) return [u, v]; };
        const conif = find(['land', 'dark']), chalk = find(['water', 'dark']), polar = find(['land', 'cold', 'dark']);
        capital().garrison = [makeStack('oryctodromeus', SETTLE_MIN + 2), makeStack('megachirella', 9)];
        col('sF', 18, 7, [makeStack(conif[0], 10, conif[1])]); col('sS', 4, 12, [makeStack(chalk[0], 10, chalk[1])]); col('sP', 16, 2, [makeStack(polar[0], 10, polar[1])]);
        ${lowland ? "col('sLow', 16, 14, [makeStack('megachirella', 10)]);" : ''}
        const l = selLeader(); l.army = [makeStack('megachirella', 10)]; l.x = 17; l.y = 15;
        G.neutrals = G.neutrals.filter((n) => !n.hunter); G.day = 3; Camera.centerOn(capital().x, capital().y, true); Render.reset(); HUD.update(); return true; })()`;
      const e14to = (day) => `(() => { UI.closeAll(); while (G.day < ${day} - 1 && !G.result) { G.stock.sugar = Math.max(G.stock.sugar, 300); G.hunterAttack = null; endDay(); }
        G.neutrals = G.neutrals.filter((n) => !n.hunter); G.hunterAttack = null; UI.closeAll(); UI.clearToasts(); Camera.centerOn(capital().x, capital().y, true); Render.reset(); HUD.update(); return G.day; })()`;
      await ev(e14game(true));
      await snap('e14-hud');
      await ev(`(() => { Settings.set('hints', true); for (const h of Object.keys(HINTS)) G.hints[h] = true; delete G.hints.dark5; Mentor.check(); return true; })()`);
      await snap('e14-warn-dark', 900);
      await ev(`(() => { UI.closeAll(); G.day = pulseDay(0) - 7; HUD.update(); delete G.hints.bridge5; Mentor.check(); return true; })()`);
      await snap('e14-bridge', 900);
      await ev(`(() => { UI.closeAll(); G.day = pulseDay(0) - 1; HUD.update(); delete G.hints.pulseNear5; Mentor.check(); return true; })()`);
      await snap('e14-pulse-near', 900);
      await ev(`(() => { UI.closeAll(); delete G.hints.pulseRisk5; Mentor.check(); return true; })()`);
      await snap('e14-pulse-risk', 900);
      await ev(`(() => { UI.closeAll(); Settings.set('hints', false); UI.open('threat'); return true; })()`);
      await snap('e14-threat1');
      await scroll(4000); await snap('e14-threat1-bottom');
      await ev(`(() => { UI.open('survival'); return true; })()`);
      await snap('e14-survival');
      await ev(`(() => { UI.closeAll(); HUD.update(); Play.endDay(); return true; })()`);
      await snap('e14-banner1', 1100);
      await waitFor(`UI.name === 'pulse' && !ResultsUI.catShowing`, 8000);
      await snap('e14-pulse1');
      await scroll(4000); await snap('e14-pulse1-bottom');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Settings.set('hints', true); delete G.hints.pulse1Sea5; GameEvents.emit('pulse', { k: 1 }); return true; })()`);
      await snap('e14-sea-hint', 900);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Settings.set('hints', false); HUD.update(); Camera.centerOn(18, 14, true); Render.reset(); return true; })()`);
      await snap('e14-hud2', 500);
      await ev(e14to('pulseDay(1) - 6'));
      await ev(`(() => { Settings.set('hints', true); delete G.hints.impactWarn5; Mentor.check(); return true; })()`);
      await snap('e14-impact-warn', 900);
      await ev(e14to('pulseDay(1)'));
      await ev(`(() => { delete G.hints.impactNear5; Mentor.check(); return true; })()`);
      await snap('e14-impact-near', 900);
      await ev(`(() => { UI.closeAll(); Settings.set('hints', false); UI.open('threat'); return true; })()`);
      await snap('e14-threat2');
      await scroll(4000); await snap('e14-threat2-bottom');
      await ev(`(() => { UI.closeAll(); HUD.update(); Play.endDay(); return true; })()`);
      await snap('e14-banner2', 700);
      await waitFor(`UI.name === 'pulse' && !ResultsUI.catShowing`, 8000);
      await snap('e14-pulse2');
      await scroll(4000); await snap('e14-pulse2-bottom');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); UI.open('air'); return true; })()`);
      await snap('e14-air');
      await scroll(4000); await snap('e14-air-bottom');
      await ev(`(() => { UI.closeAll(); const c = objectById('crater'); if (c) { Camera.centerOn(c.x, c.y, true); UI.open('object', { obj: c }); } return !!c; })()`);
      await snap('e14-crater');
      await ev(e14to('G.catDay'));
      await ev(`(() => { window.__e14 = JSON.stringify(G); HUD.update(); Play.endDay(); return true; })()`);
      await snap('e14-banner3', 1500);
      await waitFor(`UI.name === 'catastrophe' && !ResultsUI.catShowing`, 10000);
      await ev(`(() => { UI.clearToasts(); return true; })()`);
      await snap('e14-cat');
      await scroll(4000); await snap('e14-cat-bottom');
      await ev(`UI.open('result'); true`);
      await snap('e14-result', 900);
      await toRow('.chain'); await snap('e14-result-chain');
      await scroll(4000); await snap('e14-result-bottom');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); loadGame(JSON.parse(window.__e14)); G.colonies = G.colonies.filter((c) => c.capital); capital().garrison = [makeStack('megachirella', 30)];
        endDay(); Play.showEnd(); ResultsUI.skipCat(); UI.clearToasts(); UI.open('result'); return true; })()`);
      await snap('e14-loss', 900);
      await toRow('.chain'); await snap('e14-loss-chain');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Play.newGame('reptiles', 'medium', 5); UI.closeAll(); UI.clearToasts(); const n = G.neutrals.find((x) => x.boss); UI.open('fight', { n }); return true; })()`);
      await snap('e14-boss-card', 700);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); return true; })()`);
      // session 12d: the Leader card of a flying army, a flyer's turn (its reach over the enemies), a griffinfly's card,
      // the Great Inostrancevia's card, the Town Hall's card in a settlement (first refused: the capital's Colony Centre 1),
      // the town
      await ev(`(() => { UI.closeAll(); Play.newGame('arthropods', 'medium', 3, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); G.stats.battles = 1;
        const l = selLeader(); l.army = [makeStack('meganeura', 2), makeStack('stenodictya', 10)]; UI.open('leader', { l }); return true; })()`);
      await snap('d12-leader');
      await ev(`(() => { UI.closeAll(); const n = G.neutrals.find((x) => x.id === 'gCoal'), l = selLeader(); l.x = n.x - 1; l.y = n.y; reveal(l.x, l.y, 3); Camera.centerOn(l.x, l.y, true); Render.reset(); BattleUI.begin(n); return true; })()`);
      for (let k = 0; k < 60; k++) {
        const who = await ev0(`(() => { const B = G.battle; if (!B || B.over) return 'over'; const s = stackById(B, B.active); return BattleRender.busy() ? 'busy' : s.side === 'n' ? 'n' : s.u; })()`);
        if (who === 'meganeura' || who === 'stenodictya' || who === 'over') break;
        await sleep(400);
      }
      await snap('d12-fly', 600);
      await ev(`(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); UI.open('atlasCard', { id: 'u:meganeura' }); return true; })()`);
      await snap('d12-unit');
      await ev(`(() => { UI.closeAll(); UI.open('neutral', { n: G.neutrals.find((n) => n.boss) }); return true; })()`);
      await snap('d12-boss');
      await ev(`(() => { UI.closeAll(); const c = capital(); c.b.centre = 1; G.stock.sugar = 300; G.stock.C = 400; G.stock.protein = 100;
        const site = G.objects.find((o) => o.id === 'siteUp1'), l = selLeader(); G.neutrals = G.neutrals.filter((n) => n.guards !== site.id);
        l.x = site.x; l.y = site.y; l.army = [makeStack('pulmonoscorpius', 12), makeStack('meganeura', 1)]; settle(l, [0]);
        UI.open('colony', { col: colonyAt(site.x, site.y), card: 'townHall' }); return true; })()`);
      await snap('d12-townref');
      await ev(`(() => { capital().b.centre = 2; UI.refresh(); return true; })()`);
      await snap('d12-townhall');
      await ev(`(() => { UI.closeAll(); const S = G.colonies.find((c) => !c.capital); build(S, 'townHall'); G.day++; UI.open('colony', { col: S }); return true; })()`);
      await snap('d12-town');
      await ev(`(() => { UI.closeAll(); return true; })()`);
      // session 11b: the realm refusal on the map (its one line and one button, the red mark), a mixed army's refusal,
      // the Leader card of a mixed army, two Leaders side by side, a Nest card with the creature's realm, the Lookout tree
      await ev(`(() => { UI.closeAll(); Play.newGame('arthropods', 'medium', 2); UI.closeAll(); UI.clearToasts(); Play.planTo(16, 15); return true; })()`);
      await snap('realm-refuse', 600);
      await ev(`(() => { UI.clearToasts(); const c = capital(), l = selLeader(); for (let i = c.garrison.length - 1; i >= 0; i--) transfer(c, l, 'toArmy', i); Play.planTo(11, 14); return true; })()`);
      await snap('realm-mixed', 600);
      await ev(`(() => { UI.clearToasts(); UI.open('leader', { l: selLeader() }); return true; })()`);
      await snap('realm-leader');
      await ev(`(() => { UI.closeAll(); capital().b.incubator = 1; G.stock.sugar = 200; G.stock.protein = 200; hireLeader(capital()); const m = G.leaders[1]; m.x = 15; m.y = 15; m.army = [makeStack('pneumodesmus', 4)]; selLeader().x = 14; selLeader().y = 14; UI.open('leader', { l: selLeader() }); return true; })()`);
      await snap('realm-meet');
      await ev(`(() => { UI.closeAll(); UI.open('colony', { col: capital(), card: 'nest2' }); return true; })()`);
      await snap('realm-nest');
      await ev(`(() => { UI.closeAll(); UI.open('object', { obj: objectById('look1') }); return true; })()`);
      await snap('realm-lookout');
      // session 11d: the fight card of a land guard with its traits, the forest field with its trunks, the forecast of a
      // crushing bite, a stack caught in fungus threads, the fight card in the shallows, the boss card, the soil
      // bacteria's N in the stock card, a creature card of chapter 2 in the atlas
      const endB = `(() => { if (BattleUI.on) BattleUI.leave(); G.battle = null; UI.closeAll(); UI.clearToasts(); return true; })()`;
      await ev(`(() => { UI.closeAll(); Play.newGame('arthropods', 'medium', 2); UI.closeAll(); UI.clearToasts(); Cheats.revealMap(); G.stats.battles = 1; selLeader().army = [makeStack('pneumodesmus', 14), makeStack('trigonotarbid', 8)]; return true; })()`);
      await ev(`(() => { G.neutrals.find((n) => n.id === 'gLitter').army = [{ u: 'springtail', n: 40 }, { u: 'centipede', n: 12 }]; return true; })()`);
      await ev(nextTo('gLitter'));
      await ev(`UI.open('fight', { n: G.neutrals.find((n) => n.id === 'gLitter') }); true`);
      await snap('ch2-fight');
      await ev(`(() => { UI.closeAll(); BattleUI.begin(G.neutrals.find((n) => n.id === 'gLitter')); return true; })()`);
      await waitFor(`!!G.battle && stackById(G.battle, G.battle.active).side === 'p' && !BattleRender.busy()`, 20000);
      await snap('ch2-forest', 600);
      await ev(endB);
      await ev(`(() => { Play.newGame('sea', 'medium', 2); UI.closeAll(); UI.clearToasts(); Cheats.revealMap(); G.stats.battles = 1; selLeader().army = [makeStack('dunkleosteus', 6)]; G.neutrals.find((n) => n.id === 'gUp').army = [{ u: 'coccosteus', n: 6 }]; return true; })()`);
      await ev(nextTo('gUp'));
      await ev(`(() => { UI.closeAll(); BattleUI.begin(G.neutrals.find((n) => n.id === 'gUp')); return true; })()`);
      await waitFor(`!!G.battle && stackById(G.battle, G.battle.active).side === 'p' && !BattleRender.busy()`, 20000);
      await ev(`(() => { const B = G.battle, a = stackById(B, B.active), e = B.stacks.find((x) => x.side === 'n'); a.c = 3; a.r = 3; e.c = 4; e.r = 3; B.obstacles = []; BattleUI.refresh(); Render.dirty(); return BattleUI.previewAttack(e.id); })()`);
      await snap('ch2-crush', 500);
      await ev(endB);
      await ev(`(() => { Play.newGame('micro', 'medium', 2); UI.closeAll(); UI.clearToasts(); Cheats.revealMap(); G.stats.battles = 1; selLeader().army = [makeStack('rootFungus', 8)]; G.neutrals.find((n) => n.id === 'gCell').army = [{ u: 'centipede', n: 40 }]; return true; })()`);
      await ev(nextTo('gCell'));
      await ev(`(() => { UI.closeAll(); BattleUI.begin(G.neutrals.find((n) => n.id === 'gCell')); return true; })()`);
      await waitFor(`!!G.battle && stackById(G.battle, G.battle.active).side === 'p' && !BattleRender.busy()`, 20000);
      await ev(`(() => { const B = G.battle, f = B.stacks.find((x) => x.side === 'p'), e = B.stacks.find((x) => x.side === 'n'); f.c = 5; f.r = 5; e.c = 6; e.r = 5; B.obstacles = []; BattleUI.refresh(); Render.dirty(); const p = BattleRender.centre(6, 5); BattleUI.tap(p.x, p.y); return true; })()`);
      await snap('ch2-web', 500);
      await ev(endB);
      await ev(`(() => { Play.newGame('sea', 'medium', 2); UI.closeAll(); UI.clearToasts(); Cheats.revealMap(); G.stats.battles = 1; const l = selLeader(), n = G.neutrals.find((x) => x.id === 'gFord1'); l.army = [makeStack('tiktaalik', 12), makeStack('climatius', 20)];
        const p = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, 1], [1, 1], [-1, -1], [1, -1]].map((d) => ({ x: n.x + d[0], y: n.y + d[1] })).find((q) => tileRealm(q.x, q.y).includes('water') && !neutralAt(q.x, q.y));
        l.x = p.x; l.y = p.y; reveal(l.x, l.y, 3); Camera.centerOn(l.x, l.y, true); Render.reset(); HUD.update(); UI.open('fight', { n }); return true; })()`);
      await snap('ch2-shore');
      await ev(`(() => { UI.closeAll(); UI.open('neutral', { n: G.neutrals.find((n) => n.boss) }); return true; })()`);
      await snap('ch2-boss');
      await ev(`(() => { UI.closeAll(); capital().garrison = [makeStack('soilBacterium', 24)]; HUD.update(); UI.open('stock'); return true; })()`);
      await snap('ch2-nitrogen');
      await ev(`(() => { UI.closeAll(); Cheats.atlas(); UI.open('atlasCard', { id: 'u:prototaxites' }); return true; })()`);
      await snap('ch2-atlas-card');
      // session 11c: the capital's Plant Meadow and its Resources, a land colony's Meadow short of Water and its Roots, its
      // town, the Water and chlorophyll blueprints, lignin, ozone in Advanced, the air card with the CO₂ bar, Humus
      await ev(`(() => { UI.closeAll(); Play.newGame('arthropods', 'medium', 2); UI.closeAll(); UI.clearToasts(); G.bp.known.push('cellulose', 'chlorophyll'); G.bp.assembled.push('cellulose');
        G.stock.sugar = 80; G.stock.C = 300; G.stock.N = 50; build(capital(), 'meadow'); HUD.update(); UI.open('colony', { col: capital(), card: 'meadow' }); return true; })()`);
      await snap('land-meadow');
      await ev(`(() => { UI.open('colony', { col: capital() }); return true; })()`);
      await snap('land-capital');
      await ev(`(() => { UI.closeAll(); const l = selLeader(), s = objectById('siteForest1'); l.army = [makeStack('pneumodesmus', 9)]; l.x = s.x; l.y = s.y;
        const r = settle(l, [{ i: 0, n: 8 }]); if (!r.ok) return 'EXC settle: ' + r.why; r.colony.b.meadow = 2; UI.open('colony', { col: r.colony, card: 'meadow' }); return true; })()`);
      await snap('land-dry');
      await ev(`(() => { UI.open('colony', { col: G.colonies[1], card: 'roots' }); return true; })()`);
      await snap('land-roots');
      await ev(`(() => { UI.open('blueprint', { mol: 'water' }); return true; })()`);
      await snap('land-asm-water');
      await ev(`(() => { assemble('water', asmSolve('water')); build(G.colonies[1], 'roots'); UI.open('colony', { col: G.colonies[1] }); return true; })()`);
      await snap('land-town');
      await ev(`(() => { UI.open('blueprint', { mol: 'chlorophyll' }); return true; })()`);
      await snap('land-asm-chl');
      await ev(`(() => { UI.open('blueprint', { mol: 'lignin' }); return true; })()`);
      await snap('land-asm-lig');
      await ev(`(() => { Settings.set('science', 'advanced'); UI.open('blueprint', { mol: 'ozone' }); return true; })()`);
      await snap('land-asm-ozone');
      await ev(`(() => { Settings.set('science', 'basic'); UI.closeAll(); UI.open('air'); return true; })()`);
      await snap('land-air');
      await ev(`(() => { UI.closeAll(); UI.open('object', { obj: objectById('hum1') }); return true; })()`);
      await snap('land-humus');
      // session 11e: the threat card's two steps, the Danger legend with its switch, pulse 1's window, the Algae Garden at
      // half, the fossil map of chapter 2, the catastrophe window after both pulses, the result (a win, a loss by the land
      // rule) with the picture chain
      await ev(`(() => { UI.closeAll(); Play.newGame('arthropods', 'medium', 2); UI.closeAll(); UI.clearToasts(); Cheats.revealMap(); G.stats.battles = 1;
        const col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
        col('sReef', 10, 22, [makeStack('phacops', 12)]); col('sShelf', 6, 16, [makeStack('eurypterus', 8), makeStack('phacops', 10)]);
        col('sDeep', 3, 5, [makeStack('gerastos', 10, 'env')]); col('sSwamp', 27, 16, [makeStack('eurypterus', 10)]);
        G.evo[1].env = true; capital().b.garden = 2; capital().garrison = [makeStack('pneumodesmus', 10)];
        G.neutrals = G.neutrals.filter((n) => !n.hunter); Render.reset(); HUD.update(); UI.open('threat'); return true; })()`);
      await snap('pulse-threat1');
      await scroll(4000); await snap('pulse-threat1-bottom');
      await ev(`UI.open('threat', { step: 2 }); true`);
      await snap('pulse-threat2');
      await ev(`(() => { UI.closeAll(); Layers.set('danger'); LayersUI.update(); return true; })()`);
      await snap('pulse-danger');
      await ev(`(() => { Layers.set('off'); LayersUI.update(); G.day = pulseDay(0) - 1; endDay(); UI.closeAll(); UI.clearToasts(); UI.open('pulse', { k: 1 }); return true; })()`);
      await snap('pulse-win');
      await scroll(4000); await snap('pulse-win-bottom');
      await ev(`(() => { UI.open('colony', { col: capital(), card: 'garden' }); return true; })()`);
      await snap('pulse-garden');
      await ev(`(() => { for (const o of G.objects.filter((x) => x.t === 'fossil').slice(0, FOSSIL_MAP_SHOW)) fossilStudied(o); UI.closeAll(); UI.clearToasts(); UI.open('fossilMap'); return true; })()`);
      await snap('ch2-fossil-map');
      await ev(`(() => { UI.closeAll(); G.day = pulseDay(1) - 1; endDay(); Play.showEnd(); ResultsUI.skipCat(); return true; })()`);
      // the toast of the settlements lost goes with the show in the game (shots.js e11-cat); the show is skipped here
      await ev(`(() => { UI.clearToasts(); return true; })()`);
      await snap('pulse-catastrophe', 800);
      await scroll(4000); await snap('pulse-catastrophe-bottom');
      await ev(`UI.open('result'); true`);
      await snap('pulse-result', 800);
      await toRow('.chain'); await snap('pulse-result-chain');
      await ev(`(() => { UI.closeAll(); Play.newGame('arthropods', 'easy', 2); UI.closeAll(); UI.clearToasts();
        const col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
        col('sDeep', 3, 5, [makeStack('gerastos', 10, 'env')]); col('sSwamp', 27, 16, [makeStack('eurypterus', 10)]); G.evo[1].env = true;
        capital().garrison = [makeStack('phacops', 12)]; G.neutrals = G.neutrals.filter((n) => !n.hunter);
        G.day = pulseDay(0) - 1; endDay(); G.day = pulseDay(1) - 1; endDay(); Play.showEnd(); ResultsUI.skipCat(); UI.open('result'); return true; })()`);
      await snap('pulse-loss', 800);
      await toRow('.chain'); await snap('pulse-loss-chain');
      // session 11f: chapter 2's start card with what survived chapter 1, the mentor's welcome of chapter 2 and the goal line,
      // the stage hint of the first realm refusal, the goal line's land step, the quest "Found a colony on land" and a
      // question of chapter 2 (answered), the atlas cards of chlorophyll beside haem and of the water cycle (its bottom)
      await ev(`(() => { UI.closeAll(); Play.toStart(); Progress.put({ v: 1, chapters: { 1: { best: { medium: 2 }, passed: true, kingdoms: ['sea'], last: 'sea', mols: ['glucose'], survivor: { u: 'trilobite', biome: 'reef' } } }, atlas: {} });
        UI.open('chapterStart', { n: 2, back: 'earth' }); return true; })()`);
      await snap('f11-start');
      await ev(`(() => { UI.closeAll(); Settings.set('hints', true); Play.newGame('sea', 'medium', 2); return true; })()`);
      await snap('f11-welcome', 900);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Mentor.updateTut(); return true; })()`);
      await snap('f11-goal');
      await ev(`(() => { Play.planTo(16, 15); return true; })()`);
      await snap('f11-realm', 700);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.tutDone = {}; for (const st of TUTORIAL_CH2) { if (st.id === 'land') break; G.tutDone[st.id] = true; } Mentor.updateTut(); return true; })()`);
      await snap('f11-goal-land');
      await ev(`(() => { G.quest = { week: weekOf(G.day), kind: 'landColony', target: null, name: null, n: 1, have: 0, done: false, reward: { sugar: 8 } };
        G.atlas.lungsFirst = 1; G.quiz = { week: weekOf(G.day), id: 'lungs1', ans: null }; HUD.update(); UI.open('quest'); return true; })()`);
      await snap('f11-quest');
      await ev(`(() => { UI.open('quiz'); const i = quizChoices('lungs1').findIndex((c) => !c.right); document.querySelector('#win [data-act=ans][data-i="' + i + '"]').click(); return true; })()`);
      await snap('f11-quiz-wrong');
      await ev(`(() => { UI.closeAll(); Settings.set('hints', false); Cheats.atlas(); UI.open('atlasCard', { id: 'twins' }); return true; })()`);
      await snap('f11-twins');
      await ev(`(() => { UI.open('atlasCard', { id: 'waterCycle' }); return true; })()`);
      await scroll(4000); await snap('f11-water-end');
      await ev(`(() => { UI.open('atlasCard', { id: 'fossilCooksonia' }); return true; })()`);
      await snap('f11-fossil');
      // the mentor's warning a week before the first pulse
      await ev(`(() => { UI.closeAll(); Settings.set('hints', true); G.hints.capital2 = true; G.hints.welcome2 = true; G.day = pulseDay(0) - 5; HUD.update(); Mentor.check(); return true; })()`);
      await snap('f11-pulse-warn', 900);
      // session 11g2: the two late warnings of chapter 2 two weeks before the end (no air-breathers at home, no colony on
      // land), then the threat card and the survival list with their ways out
      await ev(`(() => { UI.closeAll(); Play.newGame('sea', 'medium', 2); UI.closeAll(); UI.clearToasts(); Settings.set('hints', true);
        for (const h of Object.keys(HINTS)) G.hints[h] = true; delete G.hints.airHome; G.day = pulseDay(0); pulse(1); UI.closeAll(); UI.clearToasts();
        G.day = chapterData().cat.days.medium - LATE_WARN_LEFT + 1; Render.dirty(); HUD.update(); Mentor.check(); return true; })()`);
      await snap('g2-air-home', 900);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.hints.airHome = true; delete G.hints.noLand; Mentor.check(); return true; })()`);
      await snap('g2-no-land', 900);
      await ev(`(() => { UI.closeAll(); G.hints.noLand = true; UI.open('threat'); return true; })()`);
      await snap('g2-threat');
      await scroll(4000); await snap('g2-threat-bottom');
      await ev(`(() => { UI.open('survival'); return true; })()`);
      await snap('g2-survival');
      // session 11i: the capital's advice that follows the goal line (the Incubator short of C), the goal line while the
      // DNA of the land variant is short (what helps meanwhile), a site card with one stack (one creature stays with the Leader)
      await ev(`(() => { UI.closeAll(); Settings.set('hints', false); Play.newGame('arthropods', 'medium', 2); UI.closeAll(); UI.clearToasts(); Settings.set('hints', true); G.hints.welcome2 = true; G.hints.capital2 = true; G.stock.C = 60; Mentor.updateTut(); UI.open('colony', { col: capital() }); return true; })()`);
      await snap('i11-advice');
      await ev(`(() => { UI.closeAll(); Settings.set('hints', false); Play.newGame('micro', 'medium', 2); UI.closeAll(); UI.clearToasts(); Settings.set('hints', true); G.hints.welcome2 = true; G.hints.capital2 = true;
        G.tutDone = {}; for (const st of TUTORIAL_CH2) { if (st.id === 'air') break; G.tutDone[st.id] = true; } G.stock.dna = 1; G.evo = {}; build(capital(), 'genes'); capital().builtDay = 0; HUD.update(); Mentor.updateTut(); UI.open('colony', { col: capital() }); return Mentor.tutTarget() && Mentor.tutTarget().step; })()`);
      await snap('i11-dna');
      await ev(`(() => { UI.closeAll(); Settings.set('hints', false); const l = selLeader(), s = objectById('siteForest1'); l.army = [makeStack('lichen', 9, 'env')]; G.evo[2] = { env: true }; G.neutrals = G.neutrals.filter((n) => n !== guardOf(s)); l.x = s.x; l.y = s.y; reveal(l.x, l.y, 3); Camera.centerOn(l.x, l.y, true); Render.reset(); HUD.update(); UI.open('object', { obj: s }); return true; })()`);
      await snap('i11-keep');
      // session 12f: chapter 3's learning — the mentor's welcome of chapter 3, the goal line at its first step and at the
      // creatures of dry land, the hint of the first flyer, Flora's first fight card, the quest "Put creatures of dry land
      // into the capital's garrison", a question of chapter 3 (answered wrong), the atlas cards: starch beside cellulose,
      // the seed beside the egg (its bottom: with an adult), the Great Dying, the Joggins cliffs
      await ev(`(() => { UI.closeAll(); Settings.set('hints', true); Play.newGame('flora', 'medium', 3); return true; })()`);
      await snap('f12-welcome', 900);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); for (const h of Object.keys(HINTS)) G.hints[h] = true; Mentor.updateTut(); return true; })()`);
      await snap('f12-goal');
      await ev(`(() => { G.tutDone = {}; for (const st of TUTORIAL_CH3) { if (st.id === 'dryHome') break; G.tutDone[st.id] = true; } Mentor.updateTut(); return Mentor.tutStep() && Mentor.tutStep().id; })()`);
      await snap('f12-goal-dry');
      await ev(`(() => { delete G.hints.firstFlyer; Mentor.say('firstFlyer', { unit: Txt.unit('meganeura') }, () => {}); return true; })()`);
      await snap('f12-flyer', 700);
      await ev(`(() => { UI.closeAll(); G.stats.battles = 0; delete G.hints.floraBattle; const n = G.neutrals.find((x) => !x.boss); UI.open('fight', { n }); return true; })()`);
      await snap('f12-fight');
      await ev(`(() => { UI.closeAll(); G.quest = { week: weekOf(G.day), kind: 'dryHome', target: null, name: null, n: 8, have: 3, done: false, reward: { sugar: 8 } };
        G.atlas.coalForest = 1; G.quiz = { week: weekOf(G.day), id: 'coal3', ans: null }; HUD.update(); UI.open('quest'); return true; })()`);
      await snap('f12-quest');
      await ev(`(() => { UI.open('quiz'); const i = quizChoices('coal3').findIndex((c) => !c.right); document.querySelector('#win [data-act=ans][data-i="' + i + '"]').click(); return true; })()`);
      await snap('f12-quiz-wrong');
      await ev(`(() => { UI.closeAll(); Settings.set('hints', false); Cheats.atlas(); UI.open('atlasCard', { id: 'starchCellulose' }); return true; })()`);
      await snap('f12-starch');
      await ev(`(() => { UI.open('atlasCard', { id: 'seedEgg' }); return true; })()`);
      await scroll(4000); await snap('f12-seedegg-end');
      await ev(`(() => { UI.open('atlasCard', { id: 'greatDying' }); return true; })()`);
      await snap('f12-dying');
      await ev(`(() => { UI.open('atlasCard', { id: 'joggins' }); return true; })()`);
      await snap('f12-joggins');
      // session 13f: chapter 4's learning — the welcome with the calendar, the goal line at its first step and at the
      // colony that stays, the first waterhole, the town's hint, the Reptiles' first fight card (Bask), the quest of the
      // drink, a question of chapter 4 (answered wrong), the atlas cards: the red desert, the three sugars, the petrified
      // log, Ghost Ranch; the salt crystal's header (NaCl, a small piece of the crystal) and vitamin D laid out again
      await ev(`(() => { UI.closeAll(); Settings.set('hints', true); Play.newGame('reptiles', 'medium', 4); return true; })()`);
      await snap('f13-welcome', 900);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); for (const h of Object.keys(HINTS)) G.hints[h] = true; Mentor.updateTut(); return Mentor.tutStep() && Mentor.tutStep().id; })()`);
      await snap('f13-goal');
      await ev(`(() => { G.tutDone = {}; for (const st of TUTORIAL_CH4) { if (st.id === 'settle4') break; G.tutDone[st.id] = true; } Mentor.updateTut(); return Mentor.tutStep() && Mentor.tutStep().id; })()`);
      await snap('f13-goal-settle');
      await ev(`(() => { delete G.hints.waterhole1; Mentor.say('waterhole1', { n: waterholeDays() }, () => {}); return true; })()`);
      await snap('f13-waterhole', 700);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); delete G.hints.town4; Mentor.say('town4', {}, () => {}); return true; })()`);
      await snap('f13-town', 700);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.stats.battles = 0; delete G.hints.bask1; const l = selLeader(); const n = G.neutrals.find((x) => !x.boss && !x.hunter && Math.max(Math.abs(x.x - l.x), Math.abs(x.y - l.y)) < 8);
        const t = DIRS8.map(([dx, dy]) => ({ x: n.x + dx, y: n.y + dy })).find((p) => inMap(p.x, p.y) && passable(p.x, p.y) && !notBreathing(l.army, p.x, p.y).length && !neutralAt(p.x, p.y) && !objectTile(p.x, p.y)); l.x = t.x; l.y = t.y; reveal(l.x, l.y, 3); Camera.centerOn(l.x, l.y, true); Render.reset(); HUD.update(); UI.open('fight', { n }); return true; })()`);
      await snap('f13-bask');
      await ev(`(() => { UI.closeAll(); G.quest = { week: weekOf(G.day), kind: 'drink', target: null, name: null, n: 2, have: 1, done: false, reward: { exp: 60 } };
        G.atlas.pangaeaDesert = 1; G.quiz = { week: weekOf(G.day), id: 'desert4', ans: null }; HUD.update(); UI.open('quest'); return true; })()`);
      await snap('f13-quest');
      await ev(`(() => { UI.open('quiz'); const i = quizChoices('desert4').findIndex((c) => !c.right); document.querySelector('#win [data-act=ans][data-i="' + i + '"]').click(); return true; })()`);
      await snap('f13-quiz-wrong');
      await ev(`(() => { UI.closeAll(); Settings.set('hints', false); Cheats.atlas(); UI.open('atlasCard', { id: 'pangaeaDesert' }); return true; })()`);
      await snap('f13-desert');
      await ev(`(() => { UI.open('atlasCard', { id: 'threeSugars' }); return true; })()`);
      await snap('f13-sugars');
      await ev(`(() => { UI.open('atlasCard', { id: 'fossilLog' }); return true; })()`);
      await snap('f13-log');
      await ev(`(() => { UI.open('atlasCard', { id: 'ghostRanch' }); return true; })()`);
      await snap('f13-ghost');
      await ev(`(() => { UI.closeAll(); Settings.set('science', 'advanced'); G.bp.known.push('salt', 'vitaminD'); G.stock.C = 300;
        UI.open('blueprint', { mol: 'salt' }); const L = bpLayout('salt'); const p = L.slots.map(() => null); Assembly.set('salt', p);
        L.slots.forEach((s, i) => { if (i < 3) Assembly.put(i, s.piece); }); UI.refresh(); return true; })()`);
      await snap('f13-asm-salt');
      await ev(`(() => { Settings.set('science', 'basic'); UI.open('blueprint', { mol: 'vitaminD' }); Assembly.set('vitaminD', asmSolve('vitaminD')); UI.refresh(); return true; })()`);
      await snap('f13-asm-vitd');
      // session 14f: chapter 5's learning — the welcome (the Light chip), the Light card, the goal line at its first step,
      // the 🌑 card step and the capital's garrison, the hints of the capital and of hunger, the quest of the dark home, a
      // question of chapter 5 (answered wrong), the atlas cards: plants need light, spring in Tanis, Jehol, the sugar in your
      // bowl, who lived; a loss of chapter 1 with no biome (not "Almost!")
      await ev(`(() => { UI.closeAll(); Play.toStart(); Settings.set('hints', true); Settings.set('science', 'basic'); Play.newGame('reptiles', 'medium', 5); return true; })()`);
      await snap('f14-welcome', 900);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); UI.open('light'); return true; })()`);
      await snap('f14-light');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); for (const h of Object.keys(HINTS)) G.hints[h] = true; G.lightSeen = false; Mentor.updateTut(); return Mentor.tutStep() && Mentor.tutStep().id; })()`);
      await snap('f14-goal');
      const f14step = (id) => `(() => { UI.closeAll(); UI.clearToasts(); G.tutDone = {}; for (const st of TUTORIAL_CH5) { if (st.id === '${id}') break; G.tutDone[st.id] = true; } Mentor.updateTut(); return Mentor.tutStep() && Mentor.tutStep().id; })()`;
      await ev(f14step('card5'));
      await snap('f14-goal-card');
      await ev(f14step('capital5'));
      await snap('f14-goal-capital');
      await ev(`(() => { delete G.hints.capital5; Mentor.say('capital5', { have: 3, n: SETTLE_MIN }, () => {}); return true; })()`);
      await snap('f14-capital', 700);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); delete G.hints.starve5; Mentor.say('starve5', {}, () => {}); return true; })()`);
      await snap('f14-starve', 700);
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.quest = { week: weekOf(G.day), kind: 'darkHome', target: null, name: null, n: SETTLE_MIN, have: 3, done: false, reward: { sugar: 8 } };
        G.atlas.whoLived = 1; G.quiz = { week: weekOf(G.day), id: 'lived5', ans: null }; HUD.update(); UI.open('quest'); return true; })()`);
      await snap('f14-quest');
      await ev(`(() => { UI.open('quiz'); const i = quizChoices('lived5').findIndex((c) => !c.right); document.querySelector('#win [data-act=ans][data-i="' + i + '"]').click(); return true; })()`);
      await snap('f14-quiz-wrong');
      await ev(`(() => { UI.closeAll(); Settings.set('hints', false); Cheats.atlas(); UI.open('atlasCard', { id: 'lightNeeded' }); return true; })()`);
      await snap('f14-light-card');
      await ev(`(() => { UI.open('atlasCard', { id: 'fossilTanis' }); return true; })()`);
      await snap('f14-tanis');
      await ev(`(() => { UI.open('atlasCard', { id: 'jehol' }); return true; })()`);
      await snap('f14-jehol');
      await ev(`(() => { UI.open('atlasCard', { id: 'sugarsOfSugar' }); return true; })()`);
      await snap('f14-sugar');
      await ev(`(() => { UI.open('atlasCard', { id: 'whoLived' }); return true; })()`);
      await snap('f14-lived');
      await ev(`(() => { UI.closeAll(); UI.clearToasts(); Play.toStart(); Play.newGame('sea', 'medium', 1); UI.closeAll(); UI.clearToasts(); G.colonies = G.colonies.filter((c) => c.capital);
        capital().garrison = []; G.catDay = G.day; catastrophe(); Play.showEnd(); ResultsUI.skipCat(); UI.clearToasts(); UI.open('result'); return !!G.result; })()`);
      await snap('f14-loss0', 900);
      await ev(`(() => { UI.closeAll(); Play.toStart(); Progress.put({ v: 1, chapters: {}, atlas: {} }); return true; })()`);
      // session 14g: the key moments of a chapter 5 Medium game (tools/shots.js g14 plays them by taps) — the fight card of a
      // guard met on the way, the asteroid's warning a week before it and its Light card, the result of a game that saw
      // the dark too late (who starved and why), with its bottom
      if (['g14-way', 'g14-warn', 'g14-light', 'g14-result', 'g14-result-bottom'].some(want)) {
        await ev(`(() => { UI.closeAll(); Settings.set('hints', false); Play.newGame('reptiles', 'medium', 5, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); G.map.seen.fill(1); G.stats.battles = 0;
          const l = selLeader(), n = G.neutrals.find((x) => x.id === 'gDung'); l.army = [makeStack('heterodontosaurus', 14), makeStack('archaeopteryx', 6)]; l.x = n.x - 1; l.y = n.y;
          Camera.centerOn(n.x, n.y, true); Render.reset(); HUD.update(); UI.open('fight', { n }); return true; })()`);
        await snap('g14-way');
        await ev(`(() => { UI.closeAll(); UI.clearToasts(); Settings.set('hints', true); G.day = pulseDay(1) - 7; delete G.hints.impactWarn5; Mentor.say('impactWarn5', { n: 7 }, () => UI.open('light')); return true; })()`);
        await snap('g14-warn', 700);
        await ev(`(() => { UI.closeAll(); UI.clearToasts(); Settings.set('hints', false); UI.open('light'); return true; })()`);
        await snap('g14-light');
        await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.day = G.catDay; G.neutrals = G.neutrals.filter((n) => !n.hunter);
          const col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
          capital().garrison = [makeStack('heterodontosaurus', 12), makeStack('stegosaurus', 4)];
          col('gF', 20, 8, [makeStack('heterodontosaurus', 10), makeStack('archaeopteryx', 4)]); col('gP', 15, 3, [makeStack('oryctodromeus', 10, 'env')]);
          catastrophe(); Play.showEnd(); ResultsUI.skipCat(); UI.clearToasts(); UI.open('result'); return !!G.result; })()`);
        await snap('g14-result', 900);
        await scroll(4000); await snap('g14-result-bottom');
        await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
      }
      // session 16g: the key moments of a chapter 6 Medium game of the Mammals (tools/shots.js g16 plays them by taps) — the
      // fight card of the Herd Dung's giant deer, the warning a week before the Great Cooling and its threat card, the result
      // of a game that held only the north (the ice sheet took the Amber Forest), with its bottom
      if (['g16-fight', 'g16-warn', 'g16-threat', 'g16-result', 'g16-result-bottom'].some(want)) {
        await ev(`(() => { UI.closeAll(); Settings.set('hints', false); Play.newGame('warm', 'medium', 6, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); G.map.seen.fill(1); G.stats.battles = 1;
          const l = selLeader(), n = G.neutrals.find((x) => x.id === 'gDung'); l.army = [makeStack('lemming', 20, 'env'), makeStack('purgatorius', 16), makeStack('eurohippus', 8), makeStack('icaronycteris', 8)]; l.x = n.x - 1; l.y = n.y;
          Camera.centerOn(n.x, n.y, true); Render.reset(); HUD.update(); UI.open('fight', { n }); return true; })()`);
        await snap('g16-fight');
        await ev(`(() => { UI.closeAll(); UI.clearToasts(); Settings.set('hints', true); G.day = pulseDay(0) - 7; delete G.hints.coolWarn6; Mentor.say('coolWarn6', { n: 7 }, () => UI.open('threat', { step: 1 })); return true; })()`);
        await snap('g16-warn', 700);
        await ev(`(() => { UI.closeAll(); UI.clearToasts(); Settings.set('hints', false); UI.open('threat', { step: 1 }); return true; })()`);
        await snap('g16-threat');
        await ev(`(() => { UI.closeAll(); UI.clearToasts(); G.day = G.catDay; G.neutrals = G.neutrals.filter((n) => !n.hunter);
          const col = (id, x, y, gar) => G.colonies.push({ id, x, y, capital: false, b: {}, avail: {}, garrison: gar, builtDay: 0, day: 1 });
          capital().garrison = [makeStack('lemming', 8, 'env'), makeStack('eurohippus', 4)];
          col('gN', 7, 4, [makeStack('lemming', 12, 'env')]); col('gM', 20, 8, [makeStack('steppeHorse', 10, 'env')]);
          catastrophe(); Play.showEnd(); ResultsUI.skipCat(); UI.clearToasts(); UI.open('result'); return !!G.result; })()`);
        await snap('g16-result', 900);
        await scroll(4000); await snap('g16-result-bottom');
        await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
      }
      // session 15c (the owner's notes 4, 7, 10, 20): a building just raised (its "★ Level 2!" line), a settlement's
      // garden at its top and its hall, chapter 3's settlement with the Town Hall's way, the colonies list's three tabs
      // (a window of its own, and the card inside the town), the stock card with Carbon's and Sugar's lines opened
      if (['c15-built', 'c15-settop', 'c15-settop3', 'c15-hall', 'c15-list', 'c15-list-gar', 'c15-list-troops', 'c15-incard-list', 'c15-stock', 'c15-stock-sugar'].some(want)) {
        await ev(`(() => { UI.closeAll(); Settings.set('hints', false); Play.newGame('arthropods', 'medium'); UI.closeAll(); UI.clearToasts(); G.bp.known.push('glycine', 'nucleotide'); Cheats.assembleKnown();
          G.stock.sugar = 200; G.stock.C = 900; G.stock.N = 100; G.stock.P = 40; objectById('srcUp').owner = 'player';
          const col = capital(); build(col, 'garden'); endDay(); build(col, 'protein'); endDay(); build(col, 'centre'); endDay(); HUD.update();
          UI.open('colony', { col, card: 'garden' }); document.querySelector('#win [data-act=build][data-key=garden]').click(); return true; })()`);
        await snap('c15-built');
        await ev(`(() => { UI.closeAll(); UI.clearToasts(); const s = objectById('siteCold1'), g = guardOf(s); if (g) G.neutrals.splice(G.neutrals.indexOf(g), 1); const l = selLeader(); l.army.push(makeStack('asaphus', 14, 'env')); l.x = s.x; l.y = s.y; reveal(l.x, l.y, 3);
          settle(l, [l.army.length - 1]); endDay(); build(G.colonies[1], 'garden'); UI.open('colony', { col: G.colonies[1], card: 'garden' }); return true; })()`);
        await snap('c15-settop');
        await ev(`(() => { UI.open('colony', { col: G.colonies[1], card: 'centre' }); return true; })()`);
        await snap('c15-hall');
        await ev(`(() => { UI.closeAll(); Play.openTown(); return true; })()`);
        await snap('c15-list');
        await ev(`(() => { document.querySelector('#win [data-act=ltab][data-t=gar]').click(); return true; })()`);
        await snap('c15-list-gar');
        await ev(`(() => { document.querySelector('#win [data-act=ltab][data-t=troops]').click(); return true; })()`);
        await snap('c15-list-troops');
        await ev(`(() => { document.querySelector('#win [data-act=ltab][data-t=eco]').click(); UI.open('colony', { col: capital(), card: 'list' }); return true; })()`);
        await snap('c15-incard-list');
        await ev(`(() => { UI.open('stock'); document.querySelector('#win [data-act=flow][data-k=C]').click(); return true; })()`);
        await snap('c15-stock');
        await ev(`(() => { document.querySelector('#win [data-act=flow][data-k=sugar]').click(); document.querySelector('#win [data-row=flow-sugar]').scrollIntoView({ block: 'center' }); return true; })()`);
        await snap('c15-stock-sugar');
        await ev(`(() => { UI.closeAll(); Play.newGame('sea', 'medium', 3, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); Cheats.resources(); const s = objectById('siteUp1');
          const c = { id: 'setX', x: s.x, y: s.y, capital: false, site: s.id, b: { nest1: 1 }, avail: {}, garrison: [makeStack('ceratodus', 10)], builtDay: 0 };
          G.colonies.push(c); const k = ['meadow', 'garden'].find((x) => canBuild(c, x).ok); if (k) c.b[k] = 1; HUD.update();
          UI.open('colony', { col: c, card: 'centre' }); return k; })()`);
        await snap('c15-settop3');
        await ev(`(() => { UI.closeAll(); Play.toStart(); return true; })()`);
      }
      // session 14h (the chapter 5 playtest): the fight card's two rows with their strength bars (the owner's note 16); a
      // warning toast that moved off the thing tapped first (the Peat at the bottom left, where the toasts stand) and its
      // chip; the toast of a walk that stopped because a wild group came into view
      if (['h14-fight', 'h14-toast', 'h14-stop'].some(want)) {
        await ev(`(() => { UI.closeAll(); Settings.set('hints', false); Play.newGame('reptiles', 'medium', 5, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); G.map.seen.fill(1);
          const l = selLeader(), n = G.neutrals.find((x) => x.id === 'gDung'); l.army = [makeStack('heterodontosaurus', 14), makeStack('archaeopteryx', 6), makeStack('stegosaurus', 3)]; l.x = n.x - 1; l.y = n.y;
          Camera.centerOn(n.x, n.y, true); Render.reset(); HUD.update(); UI.open('fight', { n }); return true; })()`);
        await snap('h14-fight');
        await ev(`(() => { UI.closeAll(); Play.toStart(); Play.newGame('sea', 'medium', 3, { seed: 4 }); UI.closeAll(); UI.clearToasts();
          const o = G.objects.find((o) => o.id === 'srcPeat'); Camera.centerOn(o.x + 4, o.y - 2); Render.dirty(); return true; })()`);
        await sleep(300);
        await ev(`(() => { const o = G.objects.find((o) => o.id === 'srcPeat'), p = Camera.toScreen(o.x + 0.5, o.y + 0.5); Play.tap(p.x, p.y); return true; })()`);
        await snap('h14-toast');
        await ev(`(() => { UI.closeAll(); UI.clearToasts(); MapTap.clear(); const l = selLeader(); UI.toast(tr('{name} stopped: {unit} came into view. Tap the end of the path to go on.', { name: tr(l.name), unit: Txt.unit(G.neutrals[0].army[0].u) }), '', null, 'walkSeen'); return true; })()`);
        await snap('h14-stop');
        await ev(`(() => { UI.closeAll(); UI.clearToasts(); Play.toStart(); return true; })()`);
      }
      // session 16h (the chapter 6 playtest): the goal line at a site whose card refuses for Sugar (warm blood ate it); the
      // goal line that waits for the week's settlers and meanwhile fills the capital's 🧊 garrison; the site's card on the
      // eve of the Great Cooling, its first offer the lemmings ☀ that live there after it
      if (['p16-goal-sugar', 'p16-goal-wait', 'p16-settle'].some(want)) {
        const p16game = `(() => { UI.closeAll(); Settings.set('hints', true); Play.newGame('warm', 'medium', 6, { fixedMap: true }); UI.closeAll(); UI.clearToasts(); G.map.seen.fill(1); G.stats.battles = 1;
          for (const h of Object.keys(HINTS)) G.hints[h] = true; G.tempSeen = true; G.iceSeen = true; G.tutDone = { temp6: true, mud6: true, pump6: true, genes: true, card6: true };
          G.neutrals = G.neutrals.filter((n) => !n.hunter); return true; })()`;
        await ev(p16game);
        await ev(`(() => { const l = selLeader(); l.army = [makeStack('purgatorius', 20), makeStack('lemming', 14, 'env')]; const p = Mentor.homePlan(), s = p.site, g = guardOf(s) || siteZone(s);
          if (g) G.neutrals.splice(G.neutrals.indexOf(g), 1); G.neutrals = G.neutrals.filter((n) => Math.max(Math.abs(n.x - s.x), Math.abs(n.y - s.y)) > 1);
          l.x = s.x; l.y = s.y; G.stock.sugar = 5; Camera.centerOn(s.x, s.y, true); Render.reset(); HUD.update(); Mentor.updateTut(); return true; })()`);
        await snap('p16-goal-sugar');
        await ev(p16game);
        await ev(`(() => { const l = selLeader(), c = capital(); l.army = [makeStack('purgatorius', 12)]; l.x = c.x; l.y = c.y; c.avail = {}; c.builtDay = G.day; G.stock.dna = 0;
          for (const n of G.neutrals) if (n.guards && !n.boss) n.army[0].n *= 10; Camera.centerOn(c.x, c.y, true); Render.reset(); HUD.update(); Mentor.updateTut(); return true; })()`);
        await snap('p16-goal-wait');
        await ev(p16game);
        await ev(`(() => { Settings.set('hints', false); const l = selLeader(), s = objectById('siteV1'), g = guardOf(s) || siteZone(s); if (g) G.neutrals.splice(G.neutrals.indexOf(g), 1);
          G.day = pulseDay(0) - 1; l.army = [makeStack('purgatorius', 30), makeStack('lemming', 14, 'env')]; l.x = s.x; l.y = s.y; G.stock.sugar = 40;
          Camera.centerOn(s.x, s.y, true); Render.reset(); HUD.update(); UI.open('object', { obj: s }); return true; })()`);
        await snap('p16-settle');
        await ev(`(() => { UI.closeAll(); UI.clearToasts(); Settings.set('hints', false); Play.toStart(); return true; })()`);
      }
      // balance 4-5b: the High Sea's window when no colony stands on the Lowland — the crocodiles (gLowSea) came with the
      // sea, and a line says they guard the Lowland now (tools/shots.js bal2 plays it by taps)
      if (['bal2-sea-win', 'bal2-sea-win-bottom'].some(want)) {
        await ev(`(() => { UI.closeAll(); Settings.set('hints', false); Play.newGame('reptiles', 'medium', 5); UI.closeAll(); UI.clearToasts(); Cheats.revealMap(); G.stats.battles = 1;
          const l = selLeader(); l.army = [makeStack('megachirella', 10)]; l.x = capital().x; l.y = capital().y; G.neutrals = G.neutrals.filter((n) => !n.hunter); G.day = pulseDay(0) - 5;
          while (G.day < pulseDay(0) - 1 && !G.result) { G.stock.sugar = Math.max(G.stock.sugar, 300); G.hunterAttack = null; endDay(); }
          G.neutrals = G.neutrals.filter((n) => !n.hunter); G.hunterAttack = null; UI.closeAll(); UI.clearToasts(); HUD.update(); Play.endDay(); return true; })()`);
        await waitFor(`UI.name === 'pulse' && !ResultsUI.catShowing`, 10000);
        await snap('bal2-sea-win');
        await scroll(4000); await snap('bal2-sea-win-bottom');
        await ev(`(() => { UI.closeAll(); UI.clearToasts(); Play.toStart(); return true; })()`);
      }
      // notes 2 · evolution: the Evolution window of a level 2 step (chapter 1's Lunataspis: Speed for a heavier shell) and of
      // a step with a trade of realm (chapter 2's Lichen leaves the water): the before → after lines, the trade, the table
      // (tools/shots.js n2evo opens them by real taps)
      for (const [k, ch, t, nm] of [['arthropods', 1, 2, 'lunataspis'], ['micro', 2, 2, 'lichen']]) {
        if (![`n2evo-${nm}`, `n2evo-${nm}-bottom`].some(want)) continue;
        await ev(`(() => { UI.closeAll(); Settings.set('hints', false); Play.newGame('${k}', 'medium', ${ch}); UI.closeAll(); UI.clearToasts(); capital().b.nest${t} = 1; G.stock.dna = 20; HUD.update(); UI.open('evolve', { tier: ${t} }); return true; })()`);
        await snap(`n2evo-${nm}`);
        await scroll(4000); await snap(`n2evo-${nm}-bottom`);
        await ev(`(() => { UI.closeAll(); UI.clearToasts(); Play.toStart(); return true; })()`);
      }
    }
  }
  log('overlap-shots: ' + problems + ' PROBLEM line(s)');
};
