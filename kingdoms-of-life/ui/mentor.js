'use strict';

// Kingdoms of Life — the mentor and the tutorial (spec/learning.md › Mentors, › Tutorial in chapter 1; docs/game-ui.md
// rules 5, 12, 14). The game's mentor is G.mentor (picked at random for each new game unless one is chosen in the
// menu: Settings `mentor`). Its hints (data/hints.js) come at the stages of the game:
//   - Mentor.say(id, params, go): a queued pop-up of its own (one window at a time) with the mentor's portrait and an
//     optional button that leads to the place of the act;
//   - Mentor.inline(id, params): a line with the portrait at the top of the window it belongs to (the battle's confirm
//     card, the week's pop-up, a Nest's Evolution, a settlement site, the result), never a second window.
// A hint shows in every new game and counts as seen (G.hints[id]) only after HINT_READ_MS on screen; a hint dismissed
// sooner comes again at the next check. All hints are switched off in the menu (Settings `hints`).
// Mentor.check() (after every day, at the start) gives the hints of time: the welcome on day 1, the capital's warning
// on day 3 (its biome vanishes), the survival check halfway to the catastrophe, the warnings 7 days and 1 day before.
// The tutorial: the next step not done yet (data/hints.js TUTORIAL, from glucose to the first settlement, then the
// count of biomes; session 9a) is a line under the HUD (#tutBar) that leads to its place, and its target is marked — a
// glowing button (the Blueprint Book, the Capital, End day) or a ring with an arrow on the map (render/adventure.js
// Render.mark). Its × skips the step (G.tutSkip). Used by game.js, ui/hud.js and the views.

const Mentor = (() => {
  const $ = (id) => document.getElementById(id);
  const on = () => Settings.get('hints') !== false;
  function id() { return (G && MENTORS[G.mentor] && G.mentor) || (MENTORS[Settings.get('mentor')] ? Settings.get('mentor') : MENTOR_IDS[0]); }
  function M() { return MENTORS[id()]; }
  // session 11f: a mentor's line of this chapter (data/mentors.js `lines[chapter]`), else its chapter 1 line
  function line(key) { const L = (M().lines || {})[G ? G.chapter : 1]; return (L && L[key]) || M()[key]; }
  // a random mentor for a new game, or the one chosen in the menu
  function pick() { const s = Settings.get('mentor'); return MENTORS[s] ? s : MENTOR_IDS[Math.floor(Math.random() * MENTOR_IDS.length)]; }

  // a portrait: a canvas drawn by faces() once it is in the page (ui/windows.js calls it for every window and pop-up)
  const face = (size, mid) => '<canvas class="pic face" data-mentor="' + (mid || id()) + '" width="' + size + '" height="' + size + '"></canvas>';
  function faces(root) {
    (root || document).querySelectorAll('canvas[data-mentor]').forEach((cv) => {
      const css = +cv.getAttribute('width'), d = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      cv.style.width = css + 'px'; cv.style.height = css + 'px'; cv.width = css * d; cv.height = css * d;
      const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
      Art.mentor(cv.dataset.mentor, c, css / 2, css / 2, css - 2);
    });
  }
  // the portrait, the mentor's name and the text
  function bubble(html, size) {
    return '<div class="mentor">' + face(size || 48) + '<div class="mText"><b>' + esc(tr(M().name)) + '</b>' + html + '</div></div>';
  }

  // the params every hint may use, from the data (docs/game-ui.md rule 7)
  function params(extra) {
    const cat = chapterData().cat, cap = capital(), sc = survivalCount();
    return Object.assign({ cat: catLow(tr(cat.name)), biome: Txt.biome(biomeAt(cap.x, cap.y)), n: daysLeft(), will: sc.will, k: sc.needed }, extra || {});
  }
  function text(hid, extra) { return tr(HINTS[hid].text, params(extra)); }

  // ── a hint of its own: a queued pop-up ──
  const pending = new Set();
  function say(hid, extra, go) {
    if (!G || !on() || G.hints[hid] || pending.has(hid)) return false;
    const H = HINTS[hid];
    let shownAt = 0;
    pending.add(hid);
    const greet = hid === 'welcome' || hid === 'welcome2' || hid === 'welcome3' || hid === 'welcome4' || hid === 'welcome5' || hid === 'welcome6' ? '<p>' + esc(tr(line('greeting'))) + '</p>' : '';
    UI.queue({
      id: 'hint:' + hid,
      html: bubble(greet + '<p>' + text(hid, extra) + '</p>'),
      btns: go && H.btn ? '<button class="btn go" data-act="go">' + tr(H.btn) + ' →</button>' : '',
      // (session 11h: a hint whose button was tapped was read: it does not come back the next day)
      actions: { go: () => { if (G) G.hints[hid] = true; go(); } },
      onShow: () => { shownAt = performance.now(); },
      onHide: (keep) => {
        if (keep) return;
        pending.delete(hid);
        if (G && performance.now() - shownAt >= HINT_READ_MS) { G.hints[hid] = true; Save.save(); }
      }
    });
    return true;
  }

  // ── a hint inside a window: seen after HINT_READ_MS while it is on screen ──
  const watched = {};
  let timer = 0;
  function inline(hid, extra) {
    if (!G || !on() || G.hints[hid]) return '';
    if (!(hid in watched)) watched[hid] = 0;
    if (!timer) timer = setInterval(tick, 250);
    return '<div class="mentorLine" data-hint="' + hid + '">' + bubble('<p>' + text(hid, extra) + '</p>', 40) + '</div>';
  }
  function tick() {
    for (const hid in watched) {
      const el = document.querySelector('[data-hint="' + hid + '"]');
      if (!el || !el.offsetParent) continue;
      watched[hid] += 250;
      if (watched[hid] >= HINT_READ_MS && G) { G.hints[hid] = true; delete watched[hid]; }
    }
    if (!Object.keys(watched).length) { clearInterval(timer); timer = 0; }
  }
  // the mentor's own line about the catastrophe (the catastrophe screen; not a stage hint, shown while hints are on)
  function catLine() { return on() ? '<div class="mentorLine">' + bubble('<p>' + esc(tr(line('catLine'))) + '</p>', 40) + '</div>' : ''; }

  // ── the hints of time: after every day and at the start ──
  function check() {
    if (!G || G.result || G.battle || !on()) return;
    const cap = capital(), ch = chapterData(), left = daysLeft(), sc = survivalCount();
    if (G.day === 1 && !G.bp.assembled.includes('glucose')) say('welcome', {}, () => UI.open('blueprint', { mol: 'glucose' }));
    // (session 13e: not in a chapter whose dying biome has its own words — chapter 4's rift has its own hint, rift4)
    if (G.day >= 3 && threatOf(biomeAt(cap.x, cap.y)) === 'red' && !deadWords(biomeAt(cap.x, cap.y)) && left > CAT_WARN_DAYS[0]) say('capital', {}, () => UI.open('threat'));
    // session 11f, chapter 2: the welcome (two worlds, two armies) and, from day 3, the main thing about the home
    if (G.chapter === 2 && G.day === 1) say('welcome2', {}, () => ColonyUI.go({ kind: 'build', key: 'incubator' }));
    // session 12f, chapter 3: the welcome (the rich air, the swamp that will dry), with the air card
    if (G.chapter === 3 && G.day === 1) say('welcome3', {}, () => UI.open('air'));
    // session 13f, chapter 4: the welcome (one dry continent, the monsoon) with the calendar, the first dry week, the first
    // waterhole the Leaders see
    if (G.chapter === 4 && G.day === 1) say('welcome4', {}, () => UI.open('monsoon'));
    if (G.chapter === 4 && typeof weatherNow === 'function' && weatherNow() === 'dry') say('dryWeek', {}, () => UI.open('monsoon'));
    // (session 13h: not on day 1 next to the welcome — one pop-up at a time; the playtest saw both come together)
    const wh = G.chapter === 4 && (G.day > 1 || G.hints.welcome4) ? G.objects.find((o) => o.t === 'waterhole' && isSeen(o.x, o.y)) : null;
    if (wh) say('waterhole1', { n: waterholeDays() }, () => { UI.closeAll(); Camera.centerOn(wh.x, wh.y, true); Render.dirty(); });
    if (G.chapter === 2 && G.day >= 3 && left > CAT_WARN_DAYS[0]) say('capital2', {}, () => UI.open('threat'));
    // session 12e, chapter 3 (a capital that stands until the end, spec/chapter3.md › 10.1): from day 3 the main thing
    // about the home, then 7 days and 1 day before the first pulse, what it takes from the colonies, and after it
    // (session 13e: chapter 3 only — capital3 "The swamp will dry …" was said on day 3 of chapter 4 too)
    const p3 = G.chapter === 3 && capitalSafe(1) && typeof nextPulse === 'function' ? nextPulse() : null;
    if (p3 && p3.i === 0 && !p3.last) {
      const capB = biomeAt(cap.x, cap.y), dry = condStage(capB, 1);
      if (G.day >= 3 && p3.left > CAT_WARN_DAYS[0]) say('capital3', {}, () => ColonyUI.go(airGo(dry)));
      if (p3.left > CAT_WARN_DAYS[1] && p3.left <= CAT_WARN_DAYS[0]) say('pulseWarn3', { n: p3.left }, () => UI.open('threat'));
      if (p3.left > 0 && p3.left <= CAT_WARN_DAYS[1]) say('pulseNear3', {}, () => UI.open('threat'));
      if (p3.left > 0 && p3.left <= CAT_WARN_DAYS[0]) {
        const loss = pulseLoss(1), home = loss.find((e) => e.capital), bad = loss.find((e) => !e.capital);
        if (home) say('homeDry3', { have: home.die.reduce((a, s) => a + s.n, 0) }, () => ColonyUI.go(airGo(dry)));
        const col = bad && colonyById(bad.colony);
        if (col) say('pulseRisk3', { biome: Txt.biome(bad.biome) }, () => UI.open('colony', { col }));
      }
    }
    // session 13e, chapter 4 (spec/chapter4.md › 10.1, decision 10, Risk 4): from day 3 the home that will not last (the
    // way: a town in a biome that stays, homeGo), then 7 days and 1 day before the Long Rain and a colony it takes
    if (G.chapter === 4) {
      const capB = biomeAt(cap.x, cap.y), p4 = nextPulse();
      if (G.day >= 3 && deadWords(capB) && left > CAT_WARN_DAYS[0]) say('rift4', {}, () => { const g = homeGo(); if (g) ColonyUI.go(g); else UI.open('threat'); });
      if (p4 && p4.i === 0 && !p4.last) {
        if (p4.left > CAT_WARN_DAYS[1] && p4.left <= CAT_WARN_DAYS[0]) say('pulseWarn4', { n: p4.left }, () => UI.open('threat'));
        if (p4.left > 0 && p4.left <= CAT_WARN_DAYS[1]) say('pulseNear4', {}, () => UI.open('threat'));
        const bad = p4.left > 0 && p4.left <= CAT_WARN_DAYS[0] ? pulseLoss(1).find((e) => !e.capital && e.lost) : null, col = bad && colonyById(bad.colony);
        if (col) say('pulseRisk4', { biome: Txt.biome(bad.biome) }, () => UI.open('colony', { col }));
      }
    }
    // session 14e, chapter 5 (spec/chapter5.md › 10.1, 12.3, decision 8): from day 3 the dark winter of the end (the way:
    // the survival list), then 7 days and 1 day before the High Sea and a colony it takes, and the same before the
    // asteroid (the Light falls; the Reef Shelf dies where it falls)
    if (G.chapter === 5) {
      const p5 = nextPulse();
      // session 14f: the welcome (all food starts with light) with the Light card; in week 5 a home short of creatures that
      // live in the dark (the capital counts at the end), with the way to them
      if (G.day === 1) say('welcome5', {}, () => UI.open('light'));
      const have5 = darkCount(cap.garrison);
      if (weekOf(G.day) >= 5 && left > CAT_WARN_DAYS[0] && have5 < SETTLE_MIN && !colonyFate(cap, catPulses().length).survives) {
        say('capital5', { have: have5, n: SETTLE_MIN }, () => { const t = target(TUTORIAL_CH5.find((x) => x.id === 'capital5')); if (t && t.go) t.go(); else UI.open('survival'); });
      }
      if (G.day >= 3 && left > CAT_WARN_DAYS[0] && darkChapter()) say('dark5', {}, () => UI.open('survival'));
      if (p5 && !p5.last) {
        const k5 = p5.i + 1, bad = p5.left > 0 && p5.left <= CAT_WARN_DAYS[0] ? pulseLoss(k5).find((e) => !e.capital && e.lost) : null, col = bad && colonyById(bad.colony);
        if (p5.i === 0) {
          if (p5.left > CAT_WARN_DAYS[1] && p5.left <= CAT_WARN_DAYS[0]) say('bridge5', { n: p5.left }, () => UI.open('threat'));
          if (p5.left > 0 && p5.left <= CAT_WARN_DAYS[1]) say('pulseNear5', {}, () => UI.open('threat'));
          if (col) say('pulseRisk5', { biome: Txt.biome(bad.biome) }, () => UI.open('colony', { col }));
        } else {
          if (p5.left > CAT_WARN_DAYS[1] && p5.left <= CAT_WARN_DAYS[0]) say('impactWarn5', { n: p5.left }, () => UI.open('light'));
          if (p5.left > 0 && p5.left <= CAT_WARN_DAYS[1]) say('impactNear5', {}, () => UI.open('threat', { step: k5 }));
          if (col) say('impactRisk5', { biome: Txt.biome(bad.biome) }, () => UI.open('colony', { col }));
        }
      }
    }
    // session 16e, chapter 6 (spec/chapter6.md › 10.1, 5.3, decision 7): from day 3 the hard frost of the end (the way:
    // the survival list); 7 days and 1 day before the Great Cooling and before the sea falls, and a colony each takes;
    // a week before the end a capital with fewer than SETTLE_MIN creatures that stand 🧊 (the way: its garrison)
    if (G.chapter === 6) {
      const p6 = nextPulse();
      // session 16f: the welcome (the Earth will cool) with the Temperature card
      if (G.day === 1) say('welcome6', {}, () => UI.open('temp'));
      if (G.day >= 3 && left > CAT_WARN_DAYS[0]) say('ice6', {}, () => UI.open('survival'));
      if (p6 && !p6.last) {
        const k6 = p6.i + 1, bad = p6.left > 0 && p6.left <= CAT_WARN_DAYS[0] ? pulseLoss(k6).find((e) => !e.capital && e.lost) : null, col = bad && colonyById(bad.colony);
        const ids = p6.i === 0 ? ['coolWarn6', 'coolNear6', 'coolRisk6'] : ['seaWarn6', 'seaNear6', 'seaRisk6'];
        if (p6.left > CAT_WARN_DAYS[1] && p6.left <= CAT_WARN_DAYS[0]) say(ids[0], { n: p6.left }, () => UI.open('threat', { step: k6 }));
        if (p6.left > 0 && p6.left <= CAT_WARN_DAYS[1]) say(ids[1], {}, () => UI.open('threat', { step: k6 }));
        if (col) say(ids[2], { biome: Txt.biome(bad.biome) }, () => UI.open('colony', { col }));
      }
      const fate = left > 0 && left <= CAT_WARN_DAYS[0] && capitalCounts() ? colonyFate(cap, catPulses().length) : null;
      if (fate && !fate.survives) say('iceHome6', { n: left, need: SETTLE_MIN, have: fate.n }, () => UI.open('colony', { col: cap }));
    }
    // session 11f: a week before the first pulse of chapter 2, and a colony it kills
    const np = G.chapter === 2 && typeof nextPulse === 'function' ? nextPulse() : null;
    if (np && np.i === 0 && !np.last && np.left > 0 && np.left <= CAT_WARN_DAYS[0]) {
      say('pulseWarn', { n: np.left }, () => UI.open('threat'));
      const bad = fatesAt(1).find((e) => !e.capital && !e.survives), col = bad && G.colonies.find((c) => c.id === bad.colony);
      if (col) say('pulseRisk', { biome: Txt.biome(bad.biome) }, () => UI.open('colony', { col }));
    }
    // session 11g2: two weeks before the end of chapter 2 (LATE_WARN_LEFT), the two mistakes that lost it with no word before: too few
    // air-breathers in the capital's garrison, and no colony on land while too few biomes would keep life
    if (G.chapter === 2 && capitalCounts() && left <= LATE_WARN_LEFT && left > CAT_WARN_DAYS[0]) {
      if (!colonyFate(cap, catPulses().length).survives) say('airHome', { have: homeAir(), n: SETTLE_MIN }, () => ColonyUI.go(airGo()));
      const lp = landPlan();
      if (!landCol() && sc.will < sc.needed && lp) say('noLand', { land: Txt.biome(lp.biome) }, () => ColonyUI.go(landGo()));
    }
    const mid = ch.cat.days[G.difficulty] * (1 - CAT_MID_SHARE);
    if (left <= mid && left > CAT_WARN_DAYS[0] && sc.will < sc.needed) say('midCheck', {}, () => UI.open('survival'));
    if (left <= CAT_WARN_DAYS[0] && left > CAT_WARN_DAYS[1]) say('catWarn7', {}, () => UI.open('survival'));
    if (left <= CAT_WARN_DAYS[1]) say('catWarn1', {}, () => UI.open('survival'));
    mistakes(cap);
  }
  // the mistakes that cost a chapter (session 8b, tools/mistakes-check.js), each said once when it is seen:
  //   - a building blueprint picked up, its atoms there, still not assembled two days later;
  //   - the Colony Centre still at level 1 in week 2 (the carbon of every building);
  //   - the Sugar down to twice the Algae Garden's price with no garden yet (sim/colony.js sugarFloor keeps the price itself).
  function mistakes(cap) {
    for (const mol of G.bp.known) {
      const M = MOLECULES[mol];
      if (M.kind !== 'building' || G.bp.assembled.includes(mol) || !canAssemble(mol).ok) continue;
      if (!G.bpSeen) G.bpSeen = {};   // (a save from before session 8b)
      if (!G.bpSeen[mol]) G.bpSeen[mol] = G.day;
      if (G.day - G.bpSeen[mol] >= 2 && mol !== 'glucose') { say('assembleBp', { mol: Txt.mol(mol), b: Txt.building(M.opens) }, () => UI.open('blueprint', { mol })); break; }
    }
    const cr = canBuild(cap, 'centre');
    if (G.day >= 2 * DAYS_PER_WEEK && (cap.b.centre || 1) < 2 && cr.ok) say('centre', {}, () => ColonyUI.go({ kind: 'build', key: 'centre' }));
    const fl = sugarFloor();
    if (fl && G.stock.sugar <= 2 * fl && G.day > 1) say('sugarFloor', { n: fmtNum(G.stock.sugar) }, () => ColonyUI.go({ kind: 'build', key: 'garden' }));
  }
  // a night with a building short of atoms: the first time, the mentor says where atoms come from
  function shortage(s0) {
    if (!s0) return;
    say('firstShortage', { b: Txt.building(s0.key), atoms: s0.atoms.map((a) => Txt.atom(a)).join(' ') }, s0.way && s0.way.go ? () => ColonyUI.go(s0.way.go) : null);
  }

  // ── the tutorial: the next step and its place ──
  // (session 9a: the line goes on past the Protein Factory to the first settlement, read from the real state, not the
  // day; a step can be skipped with its ×; once a settlement stands, one last line counts the biomes to settle)
  const srcLime = () => objectById('srcLime');
  const ownedN = () => G.objects.some((o) => o.t === 'source' && o.owner === 'player' && SOURCE_KINDS[o.kind] && SOURCE_KINDS[o.kind].atom === 'N');
  const settled = () => G.colonies.some((c) => !c.capital);
  // the first settlement's plan: the free site nearest to the capital in a biome that stays and has no life yet, and
  // the lowest Nest of the capital whose creature can live there now and after the catastrophe → { site, tier, u, v,
  // biome, army, garrison } (how many of them the Leader and the capital's garrison have) or null
  const settlers = () => {
    const cap = capital(), have = survivingBiomes();
    const sites = G.objects.filter((o) => o.t === 'site' && !colonyAt(o.x, o.y))
      .sort((p, q) => Math.max(Math.abs(p.x - cap.x), Math.abs(p.y - cap.y)) - Math.max(Math.abs(q.x - cap.x), Math.abs(q.y - cap.y)));
    for (const site of sites) {
      const b = biomeAt(site.x, site.y);
      if (condAfter(b) === null || have.includes(b)) continue;
      for (let t = 1; t <= 5; t++) {
        if (!cap.b['nest' + t]) continue;
        const hit = nestUnits(t).find((x) => canLive(x.u, x.v, BIOMES[b].cond) && canLive(x.u, x.v, condAfter(b)));
        if (!hit) continue;
        const cnt = (army) => army.filter((x) => x.u === hit.u && (x.v || null) === (hit.v || null)).reduce((n, x) => n + x.n, 0);
        return { site, biome: b, tier: t, u: hit.u, v: hit.v, army: cnt(selLeader().army), garrison: cnt(cap.garrison) };
      }
    }
    return null;
  };
  // ── session 11f: chapter 2's goal line (data/hints.js TUTORIAL_CH2) ──
  // a land colony: a colony (not the capital) on a tile with the 🐾 land condition; a biome on land now or after the end
  const onLand = (c) => (condAt(c.x, c.y) || []).includes('land');
  const landCol = () => G.colonies.find((c) => !c.capital && onLand(c)) || null;
  const landBiome = (b) => (BIOMES[b].cond || []).includes('land') || (condAfter(b) || []).includes('land');
  const breathesAir = (s) => s.n > 0 && canLive(s, ['land']);
  // a stack that can walk on land (breathes air): the land army may take it along even if it cannot live at the site
  const landWalker = (s) => s.n <= 0 || canLive(s, ['land']);
  const countOf = (list, f) => list.filter(f).reduce((a, s) => a + s.n, 0);
  const airCount = () => G.leaders.reduce((a, l) => a + countOf(l.army, breathesAir), 0) + G.colonies.reduce((a, c) => a + countOf(c.garrison, breathesAir), 0);
  const homeAir = () => countOf(capital().garrison, breathesAir);
  // the first land colony's plan: the free site on a land tile nearest to the capital in a biome that stays, and the way
  // to a creature that can live there now and after the end (sim/habitat.js wayToLive: hire, or open a variant) →
  // { site, biome, cond, tier, kind, u, v, army, garrison } (how many creatures that can live there the Leader and the
  // capital's garrison have) or null
  const landPlan = () => {
    const cap = capital();
    const capB = biomeAt(cap.x, cap.y);
    const sites = G.objects.filter((o) => o.t === 'site' && !colonyAt(o.x, o.y) && onLand(o) && condAfter(biomeAt(o.x, o.y)) !== null && (G.chapter !== 3 || biomeAt(o.x, o.y) !== capB))
      .sort((p, q) => Math.max(Math.abs(p.x - cap.x), Math.abs(p.y - cap.y)) - Math.max(Math.abs(q.x - cap.x), Math.abs(q.y - cap.y)));
    for (const site of sites) {
      const b = biomeAt(site.x, site.y), cond = [...new Set(BIOMES[b].cond.concat(condAfter(b)))], w = wayToLive(cond);
      if (!w) continue;
      const fit = (s) => s.n > 0 && canLive(s, cond);
      // (session 12h: in chapter 3 the capital keeps its SETTLE_MIN creatures of dry land — the goal line's step before;
      // the second home's settlers are the ones beyond them, so the step never empties the home it has just filled)
      const keep = G.chapter === 3 ? Math.min(SETTLE_MIN, countOf(cap.garrison, (s) => fit(s) && dryLives(s))) : 0;
      return { site, biome: b, cond, tier: w.tier, kind: w.kind, u: w.u, v: w.v, army: countOf(selLeader().army, fit), garrison: Math.max(0, countOf(cap.garrison, fit) - keep), fit };
    }
    return null;
  };
  // the Nest that gives the creatures a plan needs: build it, open its variant, or hire them → a target (`hire` text)
  // (session 11i: `n` how many of them the step still wants — the town's advice hires that many, ui/colony.js)
  function nestWay(p, text, to, n) {
    const cap = capital(), key = 'nest' + p.tier;
    if (!cap.b[key]) {
      const r = canBuild(cap, key);
      if (!r.ok && cap.builtDay === G.day) return { text: tr('One building a day: press End day'), dom: '#endDay', go: () => Play.endDay() };
      return { text, dom: '#townBtn', go: () => ColonyUI.go({ kind: 'build', key }), act: { build: key } };
    }
    if (p.kind === 'evolve') {
      const r = canEvolve(p.tier, p.v), unit = Txt.stack({ u: p.u, v: p.v }), evo = { tier: p.tier, kind: p.v };
      const go = () => UI.open('evolve', { tier: p.tier, back: { name: 'colony', data: { col: cap } } });
      // (DNA still short: the line says how much the Gene Vault has made, and — session 11i — what helps meanwhile)
      if (!r.ok && r.missing && r.missing.dna && r.cost) return Object.assign({ evo, wait: 'dna' }, dnaMeanwhile(unit, Math.floor(G.stock.dna), r.cost.dna, go));
      return { text: tr('Open {unit} in the Evolution', { unit }), dom: '#townBtn', go, act: { evolve: p.tier, kind: p.v }, evo };
    }
    // (session 14h, Flora's playtest: "Hire 9 settlers" stood 6 days over an empty Nest: the line says the day of the hatch)
    if (!(cap.avail[p.tier] > 0)) text = text + ' — ' + tr('new ones hatch on day {d}', { d: weekOf(G.day) * DAYS_PER_WEEK + 1 });
    return { text, dom: '#townBtn', go: () => ColonyUI.go({ kind: 'build', key }), act: { hire: p.tier, v: p.v, to, n } };
  }
  // session 11i (the 11h playtest: after a variant the goal line did not ask for, a child waited about 6 days for DNA
  // with nothing to do): while the DNA of the goal's variant is short, the line names the one thing that brings it
  // sooner — raise the Gene Vault when it can be built now; the question of the week or the quest of the week when
  // they give DNA; the source of the atom the Gene Vault is short of tonight — else how many days the Gene Vault needs
  // (no rule changes: an opened variant stays open, as in chapter 1) → { text, go, dom | tile, act }
  function dnaMeanwhile(unit, have, n, evoGo) {
    const cap = capital(), head = tr('{unit}: {have} of {n} DNA.', { unit, have, n }) + ' ';
    const r = cap.b.genes ? canBuild(cap, 'genes') : null;
    if (r && r.ok) return { text: head + tr('Raise the Gene Vault: more DNA every night.'), dom: '#townBtn', go: () => ColonyUI.go({ kind: 'build', key: 'genes' }), act: { build: 'genes' } };
    const wk = (x) => x && x.week === weekOf(G.day);
    // (session 12f: in chapter 3 a Gene Vault short of an atom tonight is named first: the swamp dries on a fixed day,
    // and the question of the week gives one DNA a week)
    const short = () => {
      const { inc } = dailyIncome(), after = Object.assign({}, G.stock);
      for (const a in inc) after[a] = (after[a] || 0) + inc[a];
      const e = planProcesses(after).list.find((x) => x.col === cap && x.key === 'genes');
      const way = e && e.short.length ? wayToAtom(e.short[0], cap) : null;
      return way && way.go && way.go.kind === 'tile' ? { text: head + Txt.why(way), tile: { x: way.go.x, y: way.go.y }, go: () => ColonyUI.go(way.go) } : null;
    };
    if (G.chapter === 3) { const sh = short(); if (sh) return sh; }
    if (wk(G.quiz) && G.quiz.ans === null && QUIZ_REWARD.dna) return { text: head + tr('Answer the question of the week: +{n} DNA.', { n: QUIZ_REWARD.dna }), go: () => UI.open('quiz', {}) };
    if (wk(G.quest) && !G.quest.done && G.quest.reward && G.quest.reward.dna) return { text: head + tr('Do the quest of the week: +{n} DNA.', { n: G.quest.reward.dna }), go: () => UI.open('quest') };
    const { inc } = dailyIncome(), after = Object.assign({}, G.stock);
    for (const a in inc) after[a] = (after[a] || 0) + inc[a];
    const e = planProcesses(after).list.find((x) => x.col === cap && x.key === 'genes');
    if (e && e.short.length) {
      const way = wayToAtom(e.short[0], cap);
      if (way.go && way.go.kind === 'tile') return { text: head + Txt.why(way), tile: { x: way.go.x, y: way.go.y }, go: () => ColonyUI.go(way.go) };
    }
    const per = e && e.made > 0 ? e.made : 0;
    if (!per) return { text: tr('Open {unit} in the Evolution: {have} of {n} DNA', { unit, have, n }), go: evoGo };
    const days = Math.ceil((n - have) / per);
    return { text: tr('Open {unit} in the Evolution: {have} of {n} DNA, in {d}', { unit, have, n, d: tr('{n} day|{n} days', { n: days }) }), go: evoGo };
  }
  // the air-breathers for the capital's garrison: the lowest Nest built whose creatures breathe air, else the plan's way
  function homeWay(text) {
    const cap = capital();
    for (let t = 1; t <= 5; t++) if (cap.b['nest' + t]) { const x = nestUnits(t).find((y) => breathesAir({ u: y.u, v: y.v, n: 1 })); if (x) return nestWay({ tier: t, kind: 'hire', u: x.u, v: x.v }, text, 'garrison', SETTLE_MIN - homeAir()); }
    const w = wayToLive(['land']);
    return w ? nestWay(w, text, 'garrison', SETTLE_MIN - homeAir()) : { text, go: () => UI.open('survival') };
  }
  // session 11g2: the ways out of the two late warnings of chapter 2, as a Go (ui/colony.js ColonyUI.go; the threat card and
  // the survival list show them as buttons too): the Nest whose creatures breathe air (hire them into the garrison), or
  // the Evolution that opens them; the Leader whose army walks on land sent to the nearest land site, or the Incubator
  // (session 12e: `cond` — the conditions the home's creatures need, chapter 3's dried swamp 🐾 ☀; else air: 🐾)
  // session 13e: the way to a second home of a chapter whose capital is lost at the end (chapter 4's rift): the Town Hall
  // of a settlement in a biome that stays, else the nearest seen site in such a biome; null once a town stands there
  function homeGo() {
    const stays = (o) => condAfter(biomeAt(o.x, o.y)) !== null;
    if (towns().some(stays)) return null;
    const set = G.colonies.find((c) => !c.capital && !c.dead && stays(c));
    if (set) return { kind: 'colony', id: set.id, card: 'townHall' };
    const cap = capital(), d = (o) => Math.max(Math.abs(o.x - cap.x), Math.abs(o.y - cap.y));
    const site = G.objects.filter((o) => o.t === 'site' && stays(o) && isSeen(o.x, o.y) && !colonyAt(o.x, o.y)).sort((a, b) => d(a) - d(b))[0];
    return site ? { kind: 'tile', x: site.x, y: site.y } : null;
  }
  function airGo(cond) {
    const cap = capital(), c = cond || ['land'];
    for (let t = 1; t <= 5; t++) if (cap.b['nest' + t]) { const x = nestUnits(t).find((y) => canLive(y.u, y.v, c)); if (x) return { kind: 'build', key: 'nest' + t, unit: x.u }; }
    const w = c.includes('drought') ? dryWay(c) : wayToLive(c);
    if (w && w.kind === 'evolve' && cap.b['nest' + w.tier]) return { kind: 'evolve', tier: w.tier, unit: w.u };
    return w ? { kind: 'build', key: 'nest' + w.tier } : { kind: 'colony', id: cap.id };
  }
  // ── session 12f: chapter 3's goal line (data/hints.js TUTORIAL_CH3) ──
  // the conditions of the capital's tile after pulse 1 (the dried swamp, 🐾 ☀) and the creatures that live in them
  const dryCond = () => { const c = capital(); return condStage(biomeAt(c.x, c.y), 1) || ['land', 'drought']; };
  const dryLives = (s) => s.n > 0 && canLive(s, dryCond());
  const homeDry = () => countOf(capital().garrison, dryLives);
  const dryCount = () => G.leaders.reduce((a, l) => a + countOf(l.army, dryLives), 0) + G.colonies.reduce((a, c) => a + countOf(c.garrison, dryLives), 0);
  // the way to creatures that live in `cond` (chapter 3's dry land): a Nest's creature that lives there; else the lowest
  // level whose developed form lives there by its own nature — the egg (Hylonomus), the seed (Medullosa), the scorpion,
  // the lichen — opened by a variant; else any way (sim/habitat.js wayToLive: a Water Saving variant)
  function dryWay(cond) {
    for (let t = 1; t <= 5; t++) {
      if (!baseUnitOf(G.kingdom, t)) continue;
      const hit = nestUnits(t).find((x) => canLive(x.u, x.v, cond));
      if (hit) return { tier: t, kind: 'hire', u: hit.u, v: hit.v };
    }
    for (let t = 1; t <= 5; t++) {
      const dev = devUnitOf(G.kingdom, t);
      if (!dev || (UNITS[dev].later && UNITS[dev].later > G.chapter) || !cond.every((c) => UNITS[dev].tol.includes(c))) continue;
      const k = EVO_KINDS.find((x) => !(G.evo[t] || {})[x]);
      if (k) return { tier: t, kind: 'evolve', u: dev, v: k };
    }
    return wayToLive(cond);
  }
  // the colonies (not the capital) whose final water turns sour and whose creatures die of it at the end
  function acidRisk() {
    const last = catPulses().length;
    return G.colonies.filter((c) => !c.capital && !c.dead && (condAfter(biomeAt(c.x, c.y)) || []).includes('acid') && !colonyFate(c, last).survives);
  }
  const townCol = () => G.colonies.find((c) => !c.capital && !c.dead && c.b.townHall) || null;
  // ── session 14f: chapter 5's goal line (data/hints.js TUTORIAL_CH5) ──
  // the first colony (not the capital) that lives through the dark winter; the capital's garrison that does (the capital
  // counts at the end: SETTLE_MIN creatures that live in 🌑); a creature of the kingdom's line that lives in the dark
  const homeCol5 = () => G.colonies.find((c) => !c.capital && !c.dead && colonyFate(c, catPulses().length).survives) || null;
  const capitalDark = () => colonyFate(capital(), catPulses().length).survives;
  // ── session 16f: chapter 6's goal line (data/hints.js TUTORIAL_CH6), chapter 5's with 🧊 for 🌑: the first colony (not
  // the capital) that lives through the ice age; the capital's garrison that does (SETTLE_MIN creatures that stand 🧊); a
  // creature of the kingdom's line that stands 🧊 (every kingdom has one at level 1 or 2: the data rule of › 6.1)
  const homeCol6 = homeCol5, capitalIce = capitalDark;
  const iceUnit6 = () => { const p = homePlan(); if (p && UNITS[p.u].tol.includes('severeCold')) return p.u; const L = (KINGDOMS[G.kingdom].lines[6] || []).flat(); return L.find((u) => UNITS[u].tol.includes('severeCold')) || L[0]; };
  const darkUnit5 = () => { const p = homePlan(); if (p) return p.u; const L = (KINGDOMS[G.kingdom].lines[5] || []).flat(); return L.find((u) => UNITS[u].tol.includes('dark')) || L[0]; };
  // ── session 13f: chapter 4's goal line (data/hints.js TUTORIAL_CH4) ──
  // a biome that stays (not covered at the end: the rift's lava), the first colony in one, and its town
  const stays = (o) => condAfter(biomeAt(o.x, o.y)) !== null;
  const homeCol4 = () => G.colonies.find((c) => !c.capital && !c.dead && stays(c)) || null;
  const homeTown4 = () => towns().find(stays) || null;
  // every condition a tile's biome has from now to the end (the salt flat is dry land, then a lake, then a sour lake)
  // (session 16h: from now — after chapter 6's sea fell the Shallow Shelf is land, and its sites are planned as land)
  const condAll = (b) => { const k0 = pulsesDone(), c = new Set(condStage(b, k0) || BIOMES[b].cond); for (let k = k0 + 1; k <= catPulses().length; k++) for (const x of condStage(b, k) || []) c.add(x); return [...c]; };
  // the plan of the home that stays: the free site in a biome that stays whose creatures come cheapest (the lowest Nest,
  // a hire before a variant), the nearest of them; the realm its Leader walks in, and how many creatures that live there
  // in every stage the selected Leader and the capital's garrison have → { site, biome, cond, tier, kind, u, v, realm,
  // army, garrison, fit } or null
  // (session 13h: `skip` — biomes left out: the goal line's last step plans the next biome that has no life yet)
  function homePlan(skip) {
    const cap = capital(), d = (o) => Math.max(Math.abs(o.x - cap.x), Math.abs(o.y - cap.y));
    let best = null;
    for (const site of G.objects) {
      if (site.t !== 'site' || colonyAt(site.x, site.y) || !stays(site)) continue;
      const b = biomeAt(site.x, site.y), cond = condAll(b);
      if (skip && skip.includes(b)) continue;
      // (session 14f, chapter 5: a biome of the home side — reached without the raft after the High Sea — that is not the
      // capital's own: the capital counts for its biome already)
      const side = chapterData().homeSide;
      if (side && (!side.includes(b) || b === biomeAt(cap.x, cap.y))) continue;
      // (session 16h, chapter 6: the capital counts for its biome already — the Lake Forest's site adds no biome)
      if (G.chapter === 6 && b === biomeAt(cap.x, cap.y)) continue;
      const w = wayToLive(cond);
      if (!w) continue;
      // (session 13h: a site in another wild group's zone — two battles to found it — after the others of its tier)
      const zone = G.neutrals.some((n) => !n.hunter && n.guards !== site.id && Math.abs(n.x - site.x) <= 1 && Math.abs(n.y - site.y) <= 1);
      // (session 16h, the chapter 6 playtest: the Mammals' line chose the Rainforest behind two megatheria, which their
      // Purgatorius never beat — the guard grew to 9 by week 7 — and waited at "more settlers hatch" for 4 weeks while
      // the Steppe's musk oxen, beaten 3 times of 3, stood 4 tiles further: a site whose guard beats the army more often
      // than not comes after the others of its tier)
      const g = G.chapter === 6 ? guardOf(site) || siteZone(site) : null, e = g && selLeader().army.some((x) => x.n > 0) ? battleEstimate(selLeader(), g) : null;
      const strong = e && e.wins * 2 < e.runs;
      const score = w.tier * 100 + (w.kind === 'evolve' ? 50 : 0) + d(site) + (zone ? 40 : 0) + (strong ? 60 : 0);
      if (!best || score < best.score) best = { site, b, cond, w, score };
    }
    if (!best) return null;
    const fit = (x) => x.n > 0 && canLive(x, best.cond), w = best.w;
    // (session 13h: the Leader whose army has the most settlers — the playtest's Nest hired them into the second Leader,
    // hatched beside the capital, while the line counted only the selected one's: "Get 9 settlers" for 5 days with 33)
    let leader = selLeader(), army = countOf(leader.army, fit);
    for (const x of G.leaders) { const n = countOf(x.army, fit); if (n > army) { leader = x; army = n; } }
    return { site: best.site, biome: best.b, cond: best.cond, tier: w.tier, kind: w.kind, u: w.u, v: w.v, realm: best.cond.includes('land') ? 'land' : 'water',
      army, leader, garrison: countOf(cap.garrison, fit) - capKeep(cap, fit), fit };
  }
  // session 16h (the chapter 6 playtest: Flora's line took the capital's 8 peat mosses ☀ that stand 🧊 into the army as
  // settlers for the Steppe, then asked for 8 creatures that stand 🧊 at home again): where the capital counts at the end
  // (chapters 5 and 6), the settlers that also live there at the end stay in its garrison as far as it needs them —
  // → how many of the garrison's creatures that pass `fit` stay
  function capKeep(col, fit) {
    if (!col.capital || !capitalCounts()) return 0;
    const cond = condAfter(biomeAt(col.x, col.y));
    if (!cond) return 0;
    const other = countOf(col.garrison, (x) => x.n > 0 && !fit(x) && canLive(x, cond));
    return Math.min(Math.max(0, SETTLE_MIN - other), countOf(col.garrison, (x) => x.n > 0 && fit(x) && canLive(x, cond)));
  }
  // a stack that may walk with the plan's Leader: it can live in the plan's realm (the others wait in the capital)
  const walker4 = (p) => (x) => x.n <= 0 || canLive(x, [p.realm]);
  // session 13h: the settlers swapped at home in one tap — the Leader's stacks that cannot walk in the plan's realm go to
  // the garrison, the garrison's stacks that live in the plan's biome join the army → { out, apply } or null (no room)
  function swapPlan(p, l, col) {
    const walks = walker4(p), out = l.army.filter((x) => x.n > 0 && !walks(x));
    // (session 16h: the capital keeps the creatures it counts with at the end, capKeep)
    const cond = col.capital && capitalCounts() ? condAfter(biomeAt(col.x, col.y)) : null;
    let keep = capKeep(col, p.fit);
    const into = [], garr = [];
    for (const x of col.garrison) {
      if (!(x.n > 0 && p.fit(x))) { garr.push(deepCopy(x)); continue; }
      const k = keep > 0 && cond && canLive(x, cond) ? Math.min(keep, x.n) : 0;
      keep -= k;
      if (k) garr.push(Object.assign(deepCopy(x), { n: k }));
      if (x.n > k) into.push(Object.assign(deepCopy(x), { n: x.n - k }));
    }
    const army = deepCopy(l.army.filter((x) => !out.includes(x)));
    for (const x of into) if (!addStack(army, deepCopy(x))) return null;
    for (const x of out) if (!addStack(garr, deepCopy(x))) return null;
    if (!armyCount(army)) return null;
    return { out: out.length, apply: () => {
      l.army.splice(0, l.army.length, ...army);
      col.garrison.splice(0, col.garrison.length, ...garr);
      GameEvents.emit('transferred', { colony: col, leader: l, dir: 'toArmy', n: armyCount(into) });
    } };
  }
  // session 14h: the Leader at home gives `need` creatures that pass `ok` to the capital's garrison (onto a stack of the
  // same kind, else a free slot), keeping at least one creature
  function give5(l, cap, need, ok) {
    for (let i = l.army.length - 1; i >= 0 && need > 0; i--) {
      const s = l.army[i];
      if (!s || !ok(s)) continue;
      const n = Math.min(need, armyCount(l.army) > s.n ? s.n : s.n - 1);
      if (n < 1) continue;
      const j = cap.garrison.findIndex((x) => x.u === s.u && (x.v || null) === (s.v || null));
      if (moveTroops(cap, l, { side: 'army', i }, { side: 'garrison', j: j < 0 ? null : j }, n).ok) need -= n;
    }
  }
  // the tile to walk to on the way to (tx, ty) when the seen map has no way there yet (the Sea's way to the Deep runs
  // north through the rift, away from the goal at first): the shortest way over every passable tile the army can
  // breathe on, fog or not, and the farthest tile of it the Leader can reach now → { x, y }; or, when the next tile
  // of it lies in a neutral's zone, that neutral → { guard }; or null
  function wayPoint(l, tx, ty) {
    const w = G.map.w, prev = new Int32Array(w * G.map.h).fill(-2), q = [l.y * w + l.x];
    prev[q[0]] = -1;
    let end = -1;
    for (let i = 0; i < q.length && end < 0; i++) {
      const c = q[i], cx = c % w, cy = (c - cx) / w;
      for (const [dx, dy] of DIRS8) {
        const x = cx + dx, y = cy + dy, k = y * w + x;
        if (!inMap(x, y) || prev[k] !== -2 || !passable(x, y) || notBreathing(l.army, x, y).length) continue;
        prev[k] = c;
        if (Math.max(Math.abs(x - tx), Math.abs(y - ty)) <= 1) { end = k; break; }
        q.push(k);
      }
    }
    const way = [];
    for (let k = end; k >= 0 && prev[k] !== -1; k = prev[k]) way.push({ x: k % w, y: Math.floor(k / w) });
    // (session 13h: an object on the way is a way point too — the playtest's Sea Dwellers had a site and a Marine Snow
    // between them and the way south, and no way point at all)
    for (const t of way) if (!zoneAt(t.x, t.y) && findPath(l, t.x, t.y)) return t;
    for (let i = way.length - 1; i >= 0; i--) { const z = zoneAt(way[i].x, way[i].y); if (z) return { guard: z }; }
    return null;
  }
  // the nearest waterhole the Leader can reach (or walk towards)
  function waterhole4(l) {
    const d = (o) => Math.max(Math.abs(o.x - l.x), Math.abs(o.y - l.y));
    return G.objects.filter((o) => o.t === 'waterhole').sort((a, b) => d(a) - d(b))[0] || null;
  }
  function landGo() {
    const p = landPlan();
    if (G.leaders.length < 2 && LEADERS_MAX > 1) return { kind: 'build', key: 'incubator', realm: 'land' };
    const walks = (x) => x.army.every(landWalker), ll = G.leaders.find((x) => armyCount(x.army) > 0 && walks(x)) || G.leaders.find(walks);
    if (p && ll) return { kind: 'pick', l: ll.id, name: ll.name, tx: p.site.x, ty: p.site.y };
    return p ? { kind: 'tile', x: p.site.x, y: p.site.y } : { kind: 'survival' };
  }
  // the land warning is due (the threat card and the survival list show its line from then on)
  const landLate = () => G.chapter === 2 && !landCol() && !!landPlan() && daysLeft() <= LATE_WARN_LEFT && survivalCount().will < survivalCount().needed;
  const envOpen = () => Object.keys(G.evo || {}).some((t) => G.evo[t] && G.evo[t].env);
  const DONE = {
    glucose: () => G.bp.assembled.includes('glucose'),
    garden: () => !!capital().b.garden,
    lime: () => !srcLime() || srcLime().owner === 'player',
    glycine: () => G.bp.known.includes('glycine'),
    asmGlycine: () => G.bp.assembled.includes('glycine'),
    protein: () => !!capital().b.protein,
    nitrogen: () => ownedN() || settled() || (G.chapter === 2 && !!landCol()) || (G.chapter === 3 && homeDry() >= SETTLE_MIN),
    dnaBp: () => G.bp.known.includes('nucleotide') || settled(),
    asmDna: () => G.bp.assembled.includes('nucleotide') || settled(),
    genes: () => !!capital().b.genes || settled(),
    evolve: () => !envNeeded() || envOpen() || settled(),
    hire: () => { const s = settlers(); return !s || s.army + s.garrison >= SETTLE_MIN || settled(); },
    settle: () => settled(),
    more: () => { const sc = survivalCount(); return sc.will >= sc.needed; },
    // session 11b: chapter 2 (data/hints.js TUTORIAL_CH2)
    incubator: () => !!capital().b.incubator || G.leaders.length >= 2,
    leader2: () => G.leaders.length >= 2,
    // session 11f: on to the first colony on land (each step before it is done once that colony stands)
    silt: () => !objectById('srcSilt') || objectById('srcSilt').owner === 'player' || !!landCol(),
    air: () => airCount() > 0 || !!landCol(),
    cellulose: () => G.bp.known.includes('cellulose') || !!landCol(),
    landHire: () => { const p = landPlan(); return !!landCol() || !p || p.army + p.garrison >= SETTLE_MIN + 1; },
    land: () => !!landCol(),
    water: () => G.bp.assembled.includes('water'),
    meadow: () => !!(landCol() && landCol().b.meadow),
    roots: () => !!(landCol() && landCol().b.roots),
    home: () => homeAir() >= SETTLE_MIN,
    more2: () => { const sc = survivalCount(); return sc.will >= sc.needed && survivingBiomes().some(landBiome); },
    // session 12f: chapter 3 (each step before the home's creatures of dry land is done once they stand there)
    peat: () => !objectById('srcPeat') || objectById('srcPeat').owner === 'player' || homeDry() >= SETTLE_MIN,
    coal: () => G.bp.known.includes('coal') || homeDry() >= SETTLE_MIN,
    dry: () => dryCount() > 0 || homeDry() >= SETTLE_MIN,
    dryHome: () => homeDry() >= SETTLE_MIN,
    second: () => !!landCol() || !landPlan(),
    townHall: () => !!townCol() || !landCol(),
    acid: () => !acidRisk().length,
    more3: () => { const sc = survivalCount(); return sc.will >= sc.needed; },
    // session 13f: chapter 4 (each step before the colony that stays is done once it stands; the drink is not asked of
    // a Leader whose way is by water)
    calendar: () => !!G.calSeen || !!homeTown4(),
    reeds: () => !objectById('srcReeds') || objectById('srcReeds').owner === 'player' || !!homeCol4(),
    mud: () => !objectById('srcMud') || objectById('srcMud').owner === 'player' || !!homeCol4(),
    home4: () => { if (homeCol4()) return true; const p = homePlan(); return !p || p.army + p.garrison >= SETTLE_MIN + 1; },
    // (session 13h: nor of an army whose every stack tolerates ☀ — the playtest's Reptiles were sent 3 days off their way
    // to a drink that changes nothing for them)
    drink: () => (G.stats.drinks || 0) > 0 || !!homeCol4() || !homePlan() || homePlan().realm === 'water' ||
      (!!selLeader() && selLeader().army.every((s) => s.n <= 0 || canLive(s, ['drought']))),
    settle4: () => !!homeCol4() || !homePlan(),
    town4: () => !!homeTown4() || !homeCol4(),
    // session 14f: chapter 5 (each step before the colony that lives through the dark is done once it stands)
    light5: () => !!G.lightSeen || !!homeCol5(),
    mud5: () => !objectById('srcMud') || objectById('srcMud').owner === 'player' || !!homeCol5(),
    // (not asked of armies that cannot breathe on its tile: the blueprint lies in the Conifer Forest, on land)
    chloro5: () => { const bp = objectById('bpChloro'); return G.bp.known.includes('chlorophyll') || !bp || !!homeCol5() || G.leaders.every((x) => notBreathing(x.army, bp.x, bp.y).length > 0) ||
      // (session 14h, Flora's second playtest: the blueprint lay in the zone of the Lowland's guard, about 25, and the line
      // sent a weak army into it and on, 20 days, with no army left: a guard the army loses to more often than not puts
      // the blueprint after the colony — it is a bonus, the settlers are not)
      (() => { const g = guardOf(bp) || siteZone(bp), l = selLeader(); if (!g) return false; if (!l.army.some((x) => x.n > 0)) return true; const e = battleEstimate(l, g); return e.wins * 2 < e.runs; })(); },
    card5: () => !!G.darkSeen || !!homeCol5(),
    home5: () => { if (homeCol5()) return true; const p = homePlan(); return !p || p.army + p.garrison >= SETTLE_MIN + 1; },
    settle5: () => !!homeCol5() || !homePlan(),
    capital5: () => capitalDark(),
    // session 16f: chapter 6 (each step before the colony that lives through the ice age is done once it stands)
    temp6: () => !!G.tempSeen || !!homeCol6(),
    // (not asked of armies that cannot breathe on its tile — the water armies of four kingdoms start in the harbour: their
    // land creatures wait in the garrison, and the home step swaps them in)
    mud6: () => { const m = objectById('srcMud'); return !m || m.owner === 'player' || !!homeCol6() || G.leaders.every((x) => notBreathing(x.army, m.x, m.y).length > 0); },
    // (a kingdom with no land creature at levels 1–2 — the Sea Dwellers — takes its nitrogen from the Whale Pump in the sea)
    pump6: () => { const u = objectById('srcUp'), land12 = (KINGDOMS[G.kingdom].lines[6] || []).slice(0, 2).flat().some((x) => canLive({ u: x }, ['land'])); if (land12 || !u || u.owner === 'player' || ownedN()) return true; const g = guardOf(u), l = G.leaders[0], est = g && l && G.day > 3 * DAYS_PER_WEEK && battleEstimate(l, g); return !!est && est.wins * 2 < est.runs; },
    card6: () => !!G.iceSeen || !!homeCol6(),
    home6: () => { if (homeCol6()) return true; const p = homePlan(); return !p || p.army + p.garrison >= SETTLE_MIN + 1; },
    settle6: () => !!homeCol6() || !homePlan(),
    capital6: () => capitalIce()
  };
  function tutStep() {
    if (!G || !on() || G.result || G.battle || G.after || G.chapter > 6) return null;
    const skip = G.tutSkip || {}, done = G.tutDone || (G.tutDone = {});
    // a step once done stays done (a source a hunter took back does not bring the line back to it); once a settlement
    // stands only the count of biomes is left
    const list = G.chapter === 6 ? TUTORIAL_CH6 : G.chapter === 5 ? TUTORIAL_CH5 : G.chapter === 4 ? TUTORIAL_CH4 : G.chapter === 3 ? TUTORIAL_CH3 : G.chapter === 2 ? TUTORIAL_CH2 : settled() ? TUTORIAL.filter((st) => st.id === 'more') : TUTORIAL;
    for (const st of list) {
      if (skip[st.id] || done[st.id]) continue;
      // (the count of biomes and the Cold Sea's acid are checked anew: a later colony may need it)
      if (DONE[st.id]()) { if (!['more', 'more2', 'more3', 'acid', 'dryHome', 'capital5', 'capital6'].includes(st.id)) done[st.id] = true; continue; }
      return st;
    }
    return null;
  }
  function skip() {
    const st = tutStep();
    if (!st) return;
    (G.tutSkip = G.tutSkip || {})[st.id] = true;
    Save.save(); updateTut(); Render.dirty();
  }
  const tileOf = (o) => (o ? { x: o.x, y: o.y } : null);
  // the ford each Leader stood on last (session 11f: the goal line does not send it back over it)
  const crossed = new WeakMap();
  // where a step points and what its line does → { text, dom | tile, go }; a step that builds or hires glows the
  // Capital button and opens the town on the building's card (never a path to the capital)
  function target(st) {
    const l = selLeader(), cap = capital();
    const endDay = { text: tr('No move points left: press End day'), dom: '#endDay', go: () => Play.endDay() };
    const walk = (obj, text) => {
      if (!obj) return { text: text || tr(st.text), go: () => UI.open('threat') };
      if (l.mp < 1) return endDay;
      // session 11f: the realm refuses the way (a mixed army, a fish and a forest): the line offers the refusal's way out
      // that acts at once (leave or take creatures in a colony, give them to the Leader beside, send the other Leader)
      // (session 14h: or the wild group whose zone covers it, which a step onto it fights: sim/map.js siteZone)
      const to = guardOf(obj) || (obj.t && obj.t !== 'raft' && !G.colonies.includes(obj) ? siteZone(obj) : null) || obj;
      // (session 14h, the chapter 5 playtest: the second Leader, hatched at home, stood on the capital to the end, and the
      // first one, sent home with the creatures of the dark, could not step in — one Leader a tile: the other steps out
      // to a free tile beside first)
      const o = G.colonies.includes(obj) ? leaderAt(obj.x, obj.y) : null;
      if (o && o !== l && o.mp >= 1) {
        const free = DIRS8.map(([dx, dy]) => ({ x: obj.x + dx, y: obj.y + dy })).find((t) => inMap(t.x, t.y) && passable(t.x, t.y) && !leaderAt(t.x, t.y) && !neutralAt(t.x, t.y) && findPath(o, t.x, t.y));
        if (free) return { text: tr('{name} stands in the colony: move it to the tile beside, so {other} can come in', { name: esc(tr(o.name)), other: esc(tr(l.name)) }), aside: { l: o.id, x: free.x, y: free.y }, go: () => { UI.closeAll(); G.sel = G.leaders.indexOf(o); HUD.update(); Play.goTo(free.x, free.y); } };
      }
      // (session 13f: chapter 4 — no way on the seen map in the army's realm: the Leader walks to the way point that
      // leads there, or beats the guard whose zone closes it; never "take other creatures" while that way exists)
      if (G.chapter >= 4 && !findPath(l, to.x, to.y)) {
        const wp = wayPoint(l, to.x, to.y);
        // (a guard the Leader stands next to already: its card, where the battle is chosen)
        // (session 13h: a guard the seen map has no way to yet — the playtest's Sea Dwellers were sent 8 days to a guard
        // whose card said "No way there yet" — the Leader explores towards that guard first)
        const tw = wp && wp.guard && !findPath(l, wp.guard.x, wp.guard.y) ? pathToward(l, wp.guard.x, wp.guard.y) : null;
        if (tw) return { text: tr('Explore the way to the {biome}', { biome: Txt.biome(biomeAt(to.x, to.y)) }), tile: { x: tw.x, y: tw.y }, go: () => Play.goTo(tw.x, tw.y) };
        if (wp && wp.guard) return Object.assign({ text: tr('Beat the guard that blocks the way'), go: () => UI.open('neutral', { n: wp.guard }) }, findPath(l, wp.guard.x, wp.guard.y) ? { tile: tileOf(wp.guard) } : {});
        if (wp) return { text: text || tr(st.text), tile: wp, go: () => Play.goTo(wp.x, wp.y) };
      }
      const rb = twoRealms() && !findPath(l, to.x, to.y) ? realmBlock(l, to.x, to.y) : null;
      if (rb && rb.go && ['leave', 'take', 'give', 'pick'].includes(rb.go.kind)) return { text: ColonyUI.goLabel(rb.go), go: () => ColonyUI.go(rb.go), fix: rb.go };
      // (a land army and a place behind the river: round by the ford, whose guard the Leader beats on the way)
      // (never back over the ford this Leader has just crossed: then guards' zones close the way, see below)
      if (rb && rb.go && rb.go.kind === 'tile' && rb.go.ford && !(rb.go.x === l.x && rb.go.y === l.y) && crossed.get(l) !== rb.go.x + ',' + rb.go.y) return { text: tr('Cross the river at a ford'), tile: { x: rb.go.x, y: rb.go.y }, go: () => ColonyUI.go(rb.go) };
      // (session 11f: guards' zones close every way there, even towards it: the line points at the guard that blocks it —
      // the reachable neutral nearest to the goal and nearer to it than the Leader)
      if (G.chapter === 2 && !findPath(l, to.x, to.y) && !pathToward(l, to.x, to.y)) {
        const d = (a) => Math.max(Math.abs(a.x - to.x), Math.abs(a.y - to.y)), me = d(l);
        const g = G.neutrals.filter((n) => !n.hunter && !n.boss && d(n) < me && findPath(l, n.x, n.y)).sort((a, b) => d(a) - d(b))[0];
        if (g) return { text: tr('Beat the guard that blocks the way'), tile: tileOf(g), go: () => UI.open('neutral', { n: g }) };
      }
      // (session 11h: "Go home" points at a colony, which has no object card: the Leader walks there and its town opens)
      if (G.colonies.includes(obj)) return { text: text || tr(st.text), tile: tileOf(to), go: () => Play.goTo(obj.x, obj.y) };
      return { text: text || tr(st.text), tile: tileOf(to), go: () => { UI.open('object', { obj }); } };
    };
    const asm = (mol) => ({ text: tr(st.text), dom: '#bpBtn', go: () => (canAssemble(mol).ok ? UI.open('blueprint', { mol }) : UI.open('book')) });
    const town = (text, go) => ({ text, dom: '#townBtn', go });
    const build = (key) => {
      const r = canBuild(cap, key);
      if (!r.ok && cap.builtDay === G.day) return { text: tr('One building a day: press End day'), dom: '#endDay', go: () => Play.endDay() };
      // (session 14h, the chapter 5 playtest: "Build the Leader Incubator" opened the town for 15 days while the night's
      // processes ate the day's C — the line names the way to the atoms it is short of, and leads there)
      if (!r.ok && r.missing && r.go && r.go.kind !== 'endDay' && !(r.go.kind === 'build' && r.go.key === key)) {
        const w = r.missing.C && !r.missing.sugar ? wayToAtom('C', cap) : null;
        return { text: tr(st.text) + ' — ' + (w && w.go ? Txt.why(w) : Txt.why(r)), go: () => ColonyUI.go(w && w.go ? w.go : r.go) };
      }
      // (session 16h, the chapter 6 playtest: "Build the Leader Incubator" opened the town for 6 days while the Mammals'
      // warm blood ate most of the day's Sugar — the shortage comes back by itself: the line says it; the card has End day)
      if (!r.ok && r.missing && r.go && r.go.kind === 'endDay') return town(tr(st.text) + ' — ' + Txt.why(r), () => ColonyUI.go({ kind: 'build', key }));
      return town(tr(st.text), () => ColonyUI.go({ kind: 'build', key }));
    };
    // (session 13h: "one Leader for the sea, one for the land" is not true of the Reptiles, whose first creatures all walk)
    const landOnly = G.chapter === 4 && (KINGDOMS[G.kingdom].lines[4] || []).slice(0, 3).every((t) => canLive({ u: t[0] }, ['land']));
    if (landOnly && (st.id === 'incubator' || st.id === 'leader2')) st = Object.assign({}, st, { text: st.id === 'incubator' ? 'Build the Leader Incubator: two Leaders settle two biomes at once' : 'Hatch the second Leader: two Leaders settle two biomes at once' });
    if (st.id === 'incubator') return build('incubator');
    // session 14f: chapter 5's line
    // session 16f: chapter 6's line
    if (G.chapter === 6) { const t6 = target6(st, l, cap, walk, asm, town, build); if (t6) return t6; }
    if (G.chapter === 5) { const t5 = target5(st, l, cap, walk, asm, town, build); if (t5) return t5; }
    // session 13f: chapter 4's line
    if (G.chapter === 4) { const t4 = target4(st, l, cap, walk, asm, town, build); if (t4) return t4; }
    // session 12f: chapter 3's line
    if (G.chapter === 3) { const t3 = target3(st, l, cap, walk, asm, town, build); if (t3) return t3; }
    // session 11f: chapter 2's line after the second Leader
    if (G.chapter === 2) { const t2 = target2(st, l, cap, walk, asm, town, build); if (t2) return t2; }
    if (st.id === 'leader2') {
      // (session 16h: the same for the hatch, short of Sugar or Protein)
      const r = canHireLeader(cap);
      if (!r.ok && r.missing && r.go && r.go.kind === 'endDay') return town(tr(st.text) + ' — ' + Txt.why(r), () => ColonyUI.go({ kind: 'build', key: 'incubator' }));
      return town(tr(st.text), () => ColonyUI.go({ kind: 'build', key: 'incubator' }));
    }
    if (st.id === 'glucose') return asm('glucose');
    if (st.id === 'garden') return build('garden');
    if (st.id === 'lime') return walk(srcLime());
    if (st.id === 'glycine') return walk(objectById('bpGlycine'));
    if (st.id === 'asmGlycine') return asm('glycine');
    if (st.id === 'protein') return build('protein');
    if (st.id === 'nitrogen') return walk(objectById('srcUp') || objectById('srcNitro'));
    if (st.id === 'dnaBp') return walk(objectById('bpDna'));
    if (st.id === 'asmDna') return asm('nucleotide');
    if (st.id === 'genes') return build('genes');
    if (st.id === 'evolve') {
      const need = envNeeded();
      return town(tr(st.text, { unit: Txt.stack({ u: need.u, v: 'env' }) }), () => UI.open('evolve', { tier: need.tier, back: { name: 'colony', data: { col: cap } } }));
    }
    if (st.id === 'hire') {
      const s = settlers();
      return town(tr(st.text, { n: SETTLE_MIN, unit: Txt.stack({ u: s.u, v: s.v }) }), () => ColonyUI.go({ kind: 'build', key: 'nest' + s.tier }));
    }
    if (st.id === 'settle') {
      const s = settlers(), site = s && s.site;
      // the settlers wait in the capital's garrison: the Leader takes them first
      if (s && s.army < SETTLE_MIN && s.army + s.garrison >= SETTLE_MIN) {
        if (l.x === cap.x && l.y === cap.y) return town(tr('Take the settlers into the Leader\'s army'), () => UI.open('colony', { col: cap }));
        return walk(cap, tr('Swim home: the settlers wait in the capital'));
      }
      if (site && atPlace(l, site)) return { text: tr('Start the settlement here'), tile: tileOf(site), go: () => UI.open('object', { obj: site }) };
      return walk(site, tr(st.text, { biome: Txt.biome(site ? biomeAt(site.x, site.y) : s ? s.biome : 'equator') }));
    }
    const sc = survivalCount();
    return { text: tr(st.text, { k: sc.needed, will: sc.will }), go: () => UI.open('survival') };
  }
  // session 11f: where a step of chapter 2's line points (the steps shared with chapter 1 — the Gene Vault — as there)
  function target2(st, l, cap, walk, asm, town, build) {
    const lc = landCol(), plan = landPlan();
    const openCol = (col, text) => ({ text, go: () => UI.open('colony', { col }) });
    if (st.id === 'genes') return build('genes');
    if (st.id === 'silt') return walk(objectById('srcSilt'));
    if (st.id === 'air') {
      if (!plan) return homeWay(tr(st.text, { unit: Txt.unit(baseUnitOf(G.kingdom, 1)) }));
      return nestWay(plan, tr(st.text, { unit: Txt.stack({ u: plan.u, v: plan.v }) }), undefined, SETTLE_MIN + 1 - plan.army - plan.garrison);
    }
    if (st.id === 'cellulose') return walk(objectById('bpCellulose'));
    if (st.id === 'landHire') return nestWay(plan, tr(st.text, { n: SETTLE_MIN + 1, unit: Txt.stack({ u: plan.u, v: plan.v }) }), undefined, SETTLE_MIN + 1 - plan.army - plan.garrison);
    if (st.id === 'land') {
      if (!plan) return walk(null, tr('Found a colony on land'));
      // the Leader for the land: the selected one if its army can walk on land, else another whose army can (the second
      // Leader hatched for it, with no army yet): the line sends it
      // (session 12f, chapter 3: a Leader standing in the capital swaps there — the hatched one waits beside it, as the
      // capital's tile holds one Leader)
      const walker = (x) => x.army.every(landWalker), home3 = G.chapter === 3 ? G.leaders.find((x) => x.x === cap.x && x.y === cap.y) : null;
      const ll = home3 || (walker(l) ? l : G.leaders.find(walker));
      if (ll && ll !== l) return { text: tr('Send {name}', { name: esc(tr(ll.name)) }), go: () => ColonyUI.go({ kind: 'pick', l: ll.id, tx: plan.site.x, ty: plan.site.y }), fix: { kind: 'pick', l: ll.id } };
      const site = plan.site, bad = l.army.some((s) => s.n > 0 && !landWalker(s));
      const atHome = l.x === cap.x && l.y === cap.y;
      // the settlers wait in the capital, or the army has creatures that cannot walk on land: the Leader swaps at home
      if (bad || plan.army < SETTLE_MIN + 1) {
        // (settlers lost in a battle on the way: hire more first)
        if (atHome && !bad && plan.army + plan.garrison < SETTLE_MIN + 1) return nestWay(plan, tr('Hire {n} settler for the land: {unit}|Hire {n} settlers for the land: {unit}', { n: SETTLE_MIN + 1 - plan.army - plan.garrison, unit: Txt.stack({ u: plan.u, v: plan.v }) }), undefined, SETTLE_MIN + 1 - plan.army - plan.garrison);
        // (session 11h: the town's top line offers the swap as one button — `swap`, ui/colony.js — the playtest: a child
        // did not find the garrison's "Tap a stack to move it.")
        if (atHome) return Object.assign(town(tr('Leave the water creatures in the capital and take the land settlers'), () => UI.open('colony', { col: cap })), { swap: { l: l.id, u: plan.u, v: plan.v } });
        return walk(cap, tr('Go home: the land settlers wait in the capital'));
      }
      // the site's guard is stronger than the army: more land creatures first (hired at home: they join the Leader)
      const g = guardOf(site), est = g && battleEstimate(l, g);
      if (g && est.wins < est.runs && !fleesFrom(g, l)) {
        if (atHome) return nestWay(Object.assign({}, plan, { kind: 'hire' }), tr('Hire more land creatures: the guard of the site is strong'));
        return walk(cap, tr('Go home and hire more land creatures: the guard of the site is strong'));
      }
      if (atPlace(l, site)) return { text: tr('Found the colony here'), tile: tileOf(site), go: () => UI.open('object', { obj: site }) };
      return walk(site, tr(st.text, { biome: Txt.biome(plan.biome) }));
    }
    if (st.id === 'water') return asm('water');
    if (st.id === 'meadow') {
      if (!G.bp.known.includes('cellulose')) return walk(objectById('bpCellulose'), tr('Pick up the cellulose blueprint: it opens the Plant Meadow'));
      if (!G.bp.assembled.includes('cellulose')) return { text: tr('Assemble cellulose: it opens the Plant Meadow'), dom: '#bpBtn', go: () => (canAssemble('cellulose').ok ? UI.open('blueprint', { mol: 'cellulose' }) : UI.open('book')) };
      return openCol(lc, tr(st.text));
    }
    if (st.id === 'roots') return openCol(lc, tr(st.text));
    if (st.id === 'home') {
      const text = tr(st.text, { n: SETTLE_MIN, have: homeAir() });
      if (l.x === cap.x && l.y === cap.y && countOf(l.army, breathesAir) > 0) return town(text, () => UI.open('colony', { col: cap }));
      return homeWay(text);
    }
    if (st.id === 'more2') { const sc = survivalCount(); return { text: tr(st.text, { k: sc.needed, will: sc.will }), go: () => UI.open('survival') }; }
    return null;
  }
  // session 12f: where a step of chapter 3's line points (incubator and leader2 as chapter 2's; `second` is chapter 2's land
  // step: the Leader whose army walks on land, the settlers swapped at home, the guard, the site)
  function target3(st, l, cap, walk, asm, town, build) {
    if (st.id === 'peat') return walk(objectById('srcPeat'));
    if (st.id === 'coal') return walk(objectById('bpCoal'));
    if (st.id === 'genes') return build('genes');
    const left = SETTLE_MIN - homeDry();
    if (st.id === 'dry') {
      const w = dryWay(dryCond());
      if (!w) return { text: tr(st.text, { unit: '—' }), go: () => UI.open('survival') };
      // session 12h: the variant's mark only when that variant is what makes it live there (Water Saving ☀); Hylonomus
      // lives on dry land by its egg, so "Hylonomus ❄" (Cold Tolerance, the variant opened first) read as "cold"
      const U = UNITS[w.u], vTol = w.v === 'env' && U.variants && U.variants.env ? ADAPTATIONS[U.variants.env].tol : null;
      return nestWay(w, tr(st.text, { unit: vTol && dryCond().includes(vTol) ? Txt.stack({ u: w.u, v: w.v }) : Txt.unit(w.u) }), 'garrison', left);
    }
    if (st.id === 'dryHome') {
      const text = tr(st.text, { n: SETTLE_MIN, have: homeDry() });
      // (session 12h: a Leader whose whole army is of dry land keeps one creature — the town only when it can give some)
      const give = countOf(l.army, dryLives) - (l.army.every((s) => s.n <= 0 || dryLives(s)) ? 1 : 0);
      if (l.x === cap.x && l.y === cap.y && give > 0) return town(text, () => UI.open('colony', { col: cap }));
      const w = dryWay(dryCond());
      return w ? nestWay(w, text, 'garrison', left) : { text, go: () => UI.open('survival') };
    }
    if (st.id === 'second') {
      const plan = landPlan();
      return target2({ id: 'land', text: st.text }, l, cap, walk, asm, town, build) || walk(plan && plan.site, tr(st.text, { biome: Txt.biome(plan ? plan.biome : 'upland3') }));
    }
    if (st.id === 'townHall') {
      const lc = landCol(), text = tr(st.text, { biome: Txt.biome(biomeAt(lc.x, lc.y)) }), r = canBuild(lc, 'townHall');
      // (the capital's Colony Centre too low, or one building a day: the refusal's own way out)
      if (!r.ok && r.go) return { text: text + ' — ' + Txt.why(r), go: () => ColonyUI.go(r.go) };
      return { text, go: () => ColonyUI.go({ kind: 'colony', id: lc.id, card: 'townHall' }), act: { build: 'townHall', col: lc.id } };
    }
    if (st.id === 'acid') {
      const c = acidRisk()[0], b = biomeAt(c.x, c.y), cond = [...new Set(BIOMES[b].cond.concat(condAfter(b)))], w = wayToLive(cond);
      const unit = w ? Txt.stack({ u: w.u, v: w.v }) : tr('Acid Resistance');
      const text = tr(st.text, { biome: Txt.biome(b), unit });
      if (!w) return { text, go: () => UI.open('colony', { col: c }) };
      if (w.kind === 'hire' && cap.b['nest' + w.tier]) {
        // the creatures are open: bring them to the colony
        const have = countOf(l.army, (s) => s.n > 0 && canLive(s, cond));
        if (have > 0) return walk(c, tr('Bring {unit} to your settlers in the {biome}', { unit, biome: Txt.biome(b) }));
      }
      return nestWay(w, text);
    }
    if (st.id === 'more3') { const sc = survivalCount(); return { text: tr(st.text, { k: sc.needed, will: sc.will }), go: () => UI.open('survival') }; }
    return null;
  }
  // session 14f: where a step of chapter 5's line points (genes, incubator, leader2 as before; home5 and settle5 are chapter
  // 4's home4 and settle4 with the home side's plan; more3 as chapter 4's: the next biome planned the same way)
  function target5(st, l, cap, walk, asm, town, build) {
    if (st.id === 'light5') return { text: tr(st.text), dom: '#cLight', go: () => UI.open('light') };
    if (st.id === 'mud5') return walk(objectById('srcMud'));
    if (st.id === 'chloro5') return walk(objectById('bpChloro'));
    if (st.id === 'card5') {
      const u = darkUnit5();
      return { text: tr(st.text, { unit: Txt.unit(u) }), go: () => { G.darkSeen = true; Save.save(); UI.open('atlasCard', { id: 'u:' + u }); updateTut(); } };
    }
    if (st.id === 'home5') return target4({ id: 'home4', text: st.text }, l, cap, walk, asm, town, build);
    if (st.id === 'settle5') return target4({ id: 'settle4', text: st.text }, l, cap, walk, asm, town, build);
    if (st.id === 'capital5') {
      const have = darkCount(cap.garrison), text = tr(st.text, { n: SETTLE_MIN, have }), dark = (x) => x.n > 0 && canLive(x, ['dark']);
      // the Leader at home with creatures of the dark gives them (a Leader whose whole army lives in the dark keeps one)
      const spare = (x) => countOf(x.army, dark) - (x.army.every((s) => s.n <= 0 || dark(s)) ? 1 : 0);
      // (session 14h, the chapter 5 playtest: Flora stood 5 days at this step — the town window it opened had no button
      // for it, and its Nest was empty until the week's new creatures: the creatures are given in one tap, as 13h's swap;
      // with the Nest empty a Leader that has creatures of the dark brings them home, else the Nest's step says when more hatch)
      if (l.x === cap.x && l.y === cap.y && spare(l) > 0) {
        return { text, dom: '#townBtn', go: () => { give5(l, cap, SETTLE_MIN - have, dark); Save.save(); HUD.update(); UI.open('colony', { col: cap }); } };
      }
      const w = dryWay(['dark']), empty = w && w.kind === 'hire' && cap.b['nest' + w.tier] && !(cap.avail[w.tier] > 0);
      if (!w || empty) {
        const c = [l].concat(G.leaders.filter((x) => x !== l)).find((x) => spare(x) > 0 && !(x.x === cap.x && x.y === cap.y));
        if (c === l) return walk(cap, tr('Go home with the creatures that live in the dark: the capital needs {n} more', { n: SETTLE_MIN - have }));
        if (c) return { text: tr('Send {name} home with the creatures that live in the dark', { name: esc(tr(c.name)) }), tile: tileOf(c), go: () => ColonyUI.go({ kind: 'pick', l: c.id, name: c.name, tx: cap.x, ty: cap.y }) };
      }
      return w ? nestWay(w, text, 'garrison', SETTLE_MIN - have) : { text, go: () => UI.open('survival') };
    }
    if (st.id === 'more3') return target4(st, l, cap, walk, asm, town, build);
    return null;
  }
  // session 16f: where a step of chapter 6's line points: chapter 5's with 🧊 (genes, incubator, leader2 as before; home6
  // and settle6 are chapter 4's home4 and settle4 with the home side's plan; more3 as chapter 4's)
  function target6(st, l, cap, walk, asm, town, build) {
    if (st.id === 'temp6') return { text: tr(st.text), dom: '#cTemp', go: () => UI.open('temp') };
    if (st.id === 'mud6') return walk(objectById('srcMud'));
    if (st.id === 'pump6') {
      // (the Whale Pump's orca beats a start army that lost creatures on the way: the week's new creatures join first,
      // as settle4 does with its site's guard; after three weeks the step is left — DONE.pump6)
      const u = objectById('srcUp'), g = guardOf(u), est = g && battleEstimate(l, g);
      if (est && est.wins * 2 < est.runs) {
        const tier = [1, 2].find((t) => cap.b['nest' + t] && (cap.avail[t] || 0) > 0), atHome = l.x === cap.x && l.y === cap.y;
        if (tier && atHome) return nestWay({ kind: 'hire', tier, v: evoOpened(tier)[0] }, tr('Hire more creatures: the guard of the Whale Pump is strong'));
        if (tier) return walk(cap, tr('Go home and hire more creatures: the guard of the Whale Pump is strong'));
        return { text: tr('The guard of the Whale Pump is strong: more creatures hatch on day {d}', { d: weekOf(G.day) * DAYS_PER_WEEK + 1 }), dom: '#endDay', go: () => Play.endDay() };
      }
      return walk(u);
    }
    if (st.id === 'card6') {
      const u = iceUnit6();
      return { text: tr(st.text, { unit: Txt.unit(u) }), go: () => { G.iceSeen = true; Save.save(); UI.open('atlasCard', { id: 'u:' + u }); updateTut(); } };
    }
    // (session 16h, the chapter 6 playtest: the Mammals' line stood at the colony to the end and never asked for the
    // capital's 🧊 garrison, which their base forms all give: in the last week, or while the line waits for the week's
    // new settlers, the capital comes first when it can be filled)
    if (st.id === 'home6' || st.id === 'settle6' || st.id === 'more3') {
      const c6 = TUTORIAL_CH6.find((x) => x.id === 'capital6'), late = G.catDay - G.day <= 7;
      if (late && !capitalIce()) return target6(c6, l, cap, walk, asm, town, build);
      const t = target4(st.id === 'more3' ? st : { id: st.id === 'home6' ? 'home4' : 'settle4', text: st.text }, l, cap, walk, asm, town, build);
      if (t && (t.dom === '#endDay' || t.seaWait) && !capitalIce()) {
        const t2 = target6(c6, l, cap, walk, asm, town, build);
        if (t2 && t2.dom !== '#endDay' && !/hatch on day/.test(t2.text)) {
          const what = t2.text;
          return Object.assign({}, t2, { text: t.seaWait ? tr('The sea falls on day {d}. Meanwhile: {what}', { d: pulseDay(1), what }) : tr('Settlers hatch on day {d}. Meanwhile: {what}', { d: weekOf(G.day) * DAYS_PER_WEEK + 1, what }) });
        }
      }
      return t;
    }
    if (st.id === 'capital6') {
      // (the capital's own conditions at the end — 🐾 and 🧊 —: krill stand the frost but not the land)
      const cond = condAfter(biomeAt(cap.x, cap.y)) || ['severeCold'], ice = (x) => x.n > 0 && canLive(x, cond);
      const have = countOf(cap.garrison, ice), text = tr(st.text, { n: SETTLE_MIN, have });
      // the Leader at home with creatures that stand 🧊 gives them (a Leader whose whole army stands it keeps one)
      const spare = (x) => countOf(x.army, ice) - (x.army.every((y) => y.n <= 0 || ice(y)) ? 1 : 0);
      // (session 16h, the chapter 6 playtest: the town window it opened had no button for the step, and the Nest's hires
      // went into the army of the second Leader standing at home — 34 Purgatorius that stand 🧊 — while the line asked for
      // Sugar to hire more: a Leader at home, the selected one or the other, gives them in one tap, as 14h's give5)
      const giver = [l].concat(G.leaders.filter((x) => x !== l)).find((x) => x.x === cap.x && x.y === cap.y && spare(x) > 0);
      if (giver) return { text, dom: '#townBtn', go: () => { give5(giver, cap, SETTLE_MIN - have, ice); Save.save(); HUD.update(); UI.open('colony', { col: cap }); } };
      const w = dryWay(cond);
      return w ? nestWay(w, text, 'garrison', SETTLE_MIN - have) : { text, go: () => UI.open('survival') };
    }
    if (st.id === 'more3') return target4(st, l, cap, walk, asm, town, build);
    return null;
  }
  // session 13f: where a step of chapter 4's line points (genes, incubator, leader2, acid and more3 as chapter 3's;
  // `settle4` is chapter 2's land step for the realm of the plan: the settlers swapped at home, the guard, the site)
  function target4(st, l, cap, walk, asm, town, build, plan) {
    // session 13h (the playtest: after the town the line said only "Now settle 3 biomes that stay: 1 of 3" and its list
    // had no way on): the last step plans the next biome that has no life yet as the home was planned — its settlers,
    // then its colony — with the count in front
    if (st.id === 'more3' && !plan) {
      const sc = survivalCount(), p2 = sc.will < sc.needed ? homePlan(survivingBiomes()) : null;
      if (p2) {
        const id = p2.army + p2.garrison >= SETTLE_MIN + 1 ? 'settle4' : 'home4';
        const t = target4(TUTORIAL_CH4.find((x) => x.id === id), l, cap, walk, asm, town, build, p2);
        if (t) return Object.assign({}, t, { text: tr('{will} of {k} biomes', { will: sc.will, k: sc.needed }) + ': ' + t.text });
      }
    }
    const p = plan || homePlan(), biome = Txt.biome(p ? p.biome : 'desert'), need = SETTLE_MIN + 1;
    // (session 13h: the settlers are in another Leader's army: that Leader goes, its path drawn to the site)
    if (p && p.leader !== l && (st.id === 'drink' || st.id === 'settle4')) {
      const g = { kind: 'pick', l: p.leader.id, name: p.leader.name, tx: p.site.x, ty: p.site.y };
      return { text: tr('Send {name}: the settlers for the {biome} are in its army', { name: esc(tr(p.leader.name)), biome }), tile: tileOf(p.leader), go: () => ColonyUI.go(g) };
    }
    if (st.id === 'calendar') return { text: tr(st.text), dom: '#cWx', go: () => UI.open('monsoon') };
    if (st.id === 'reeds') return walk(objectById('srcReeds'));
    if (st.id === 'mud') return walk(objectById('srcMud'));
    if (st.id === 'home4') {
      if (!p) return { text: tr(st.text, { n: need, biome, unit: '—' }), go: () => UI.open('survival') };
      const U = UNITS[p.u], vTol = p.v === 'env' && U.variants && U.variants.env ? ADAPTATIONS[U.variants.env].tol : null;
      const unit = vTol && p.cond.includes(vTol) ? Txt.stack({ u: p.u, v: p.v }) : Txt.unit(p.u);
      return nestWay(p, tr(st.text, { n: need, biome, unit }), undefined, need - p.army - p.garrison);
    }
    // the settlers wait in the capital, or the army has creatures that cannot go there: the Leader swaps at home first
    // (before the drink too: a fish does not walk to a waterhole)
    const swap = () => {
      const walks = walker4(p), atHome = l.x === cap.x && l.y === cap.y;
      const bad = l.army.some((x) => !walks(x));
      if (!bad && p.army >= need) return null;
      if (atHome && !bad && p.army + p.garrison < need) return nestWay(p, tr('Hire {n} settler for the {biome}: {unit}|Hire {n} settlers for the {biome}: {unit}', { n: need - p.army - p.garrison, biome, unit: Txt.stack({ u: p.u, v: p.v }) }), undefined, need - p.army - p.garrison);
      // (session 13h: the step acts at once — the playtest's Sea Dwellers stood 12 days at "Leave … and take the
      // settlers" in a town window with no button for it: the stacks are moved by one tap, as chapter 2's realm ways do)
      if (atHome) {
        const sw = swapPlan(p, l, cap);
        const text = sw && !sw.out ? tr('Take the settlers into the Leader\'s army') + ': ' + Txt.stack({ u: p.u, v: p.v }) : tr('Leave in the capital the creatures that cannot go to the {biome}, and take the settlers', { biome });
        if (!sw) return town(text, () => UI.open('colony', { col: cap }));
        return { text, dom: '#townBtn', go: () => { sw.apply(); Save.save(); HUD.update(); UI.open('colony', { col: cap }); } };
      }
      return walk(cap, tr('Go home: the settlers for the {biome} wait in the capital', { biome }));
    };
    if (st.id === 'drink') return (p && swap()) || walk(waterhole4(l), tr(st.text, { n: waterholeDays() }));
    if (st.id === 'settle4') {
      if (!p) return walk(null, tr(st.text, { biome }));
      const sw = swap(), site = p.site, atHome = l.x === cap.x && l.y === cap.y;
      if (sw) return sw;
      // the site's guard is stronger than the army: more settlers first (hired at home: they join the Leader)
      // (session 13h: the playtest's Nest was empty for 5 days while the line said "Hire more settlers": with none to
      // hire, a guard the army beats at least half the time is fought — its card shows the estimate —, a stronger one
      // waits for the week's new creatures, with their day)
      const g = guardOf(site) || siteZone(site), est = g && battleEstimate(l, g), more = (cap.avail[p.tier] || 0) > 0;
      // (session 16h, the chapter 6 playtest: Flora hired settlers for 22 days against a Rainforest guard it never beat —
      // every guard of its land grew faster than its plants — while its way, as the 16g bot's, was the Shallow Shelf that
      // the falling sea makes land: a guard never beaten before the sea falls points there, with the day)
      if (G.chapter === 6 && g && est.wins === 0 && pulsesDone() < 2) {
        const after = condStage('shelf6', 2) || [], shelf = G.objects.find((o) => o.t === 'site' && biomeAt(o.x, o.y) === 'shelf6' && !colonyAt(o.x, o.y) && after.includes('land') && wayToLive(condAfter('shelf6') || after));
        if (shelf) return { text: tr('The guard of the site is too strong. On day {d} the sea falls and the Shallow Shelf becomes land: settle it then', { d: pulseDay(1) }), go: () => UI.open('threat', { step: 2 }), seaWait: true };
      }
      if (g && est.wins < est.runs && !fleesFrom(g, l) && (more || est.wins * 2 < est.runs)) {
        if (!more) {
          // (session 14h, the chapter 5 playtest: the Reptiles waited 19 days at this line, three weeks of new settlers,
          // while the Leader Incubator stood unbuilt: the wait offers the second Leader, who can settle another biome)
          const d = weekOf(G.day) * DAYS_PER_WEEK + 1;
          if (G.leaders.length < LEADERS_MAX && cap.builtDay !== G.day && (cap.b.incubator ? canHireLeader(cap).ok : canBuild(cap, 'incubator').ok))
            return town(cap.b.incubator ? tr('Settlers hatch on day {d}. Meanwhile: hatch a second Leader', { d }) : tr('Settlers hatch on day {d}. Meanwhile: build the Leader Incubator', { d }), () => ColonyUI.go({ kind: 'build', key: 'incubator' }));
          // (session 14h: Flora waited 40 days here and opened the next biome's variant on the last day: the wait opens it)
          const p2 = homePlan(survivingBiomes().concat(p.biome));
          if (p2 && p2.kind === 'evolve' && cap.b['nest' + p2.tier] && canEvolve(p2.tier, p2.v).ok) {
            const t2 = nestWay(p2, '');
            return Object.assign({}, t2, { text: tr('Settlers hatch on day {d}. Meanwhile: {what}', { d, what: t2.text }) });
          }
          // (a guard the army never beats now that starves in the dark week: the line says the day the site is free)
          const sd = est.wins === 0 && typeof starveDayOf === 'function' ? starveDayOf(g) : null;
          if (sd && sd > G.day) return { text: tr('The guard of the site is too strong: it starves in the dark on day {d}, then the site is free', { d: sd }), dom: '#endDay', go: () => Play.endDay() };
          return { text: tr('The guard of the site is strong: more settlers hatch on day {d}', { d }), dom: '#endDay', go: () => Play.endDay() };
        }
        if (atHome) return nestWay(Object.assign({}, p, { kind: 'hire' }), tr('Hire more settlers: the guard of the site is strong'));
        return walk(cap, tr('Go home and hire more settlers: the guard of the site is strong'));
      }
      if (atPlace(l, site)) {
        // (session 16h, the chapter 6 playtest: "Found the colony here" while the card said "Needs 10 🍬: short of 2" —
        // warm blood had eaten the Sugar: the line says the shortage and leads to its way)
        const r = canSettle(l, minSettlers(l, site), site);
        if (!r.ok && r.missing) return { text: tr('Found the colony here') + ' — ' + Txt.why(r), tile: tileOf(site), go: () => (r.go ? ColonyUI.go(r.go) : UI.open('object', { obj: site })) };
        return { text: tr('Found the colony here'), tile: tileOf(site), go: () => UI.open('object', { obj: site }) };
      }
      // (session 13h: the next biome's colony — "it stays when the rift opens" was said of the home)
      return walk(site, plan ? tr('Found a colony in the {biome}', { biome }) : tr(st.text, { biome }));
    }
    if (st.id === 'town4') {
      const c = homeCol4(), text = tr(st.text, { biome: Txt.biome(biomeAt(c.x, c.y)) }), r = canBuild(c, 'townHall');
      // (the capital's Colony Centre too low: raised from here, as the Town Hall's card does; one building a day: End day)
      if (!r.ok && r.go && r.go.kind === 'build' && canBuild(cap, r.go.key).ok) return { text: text + ' — ' + Txt.why(r), dom: '#townBtn', go: () => ColonyUI.go(r.go), act: { build: r.go.key } };
      if (!r.ok && r.go) return { text: text + ' — ' + Txt.why(r), go: () => ColonyUI.go(r.go) };
      return { text, go: () => ColonyUI.go({ kind: 'colony', id: c.id, card: 'townHall' }), act: { build: 'townHall', col: c.id } };
    }
    if (st.id === 'acid' || st.id === 'more3') return target3(st, l, cap, walk, asm, town, build);
    return null;
  }
  let tutGo = null;
  function updateTut() {
    const bar = $('tutBar');
    if (!bar) return;
    document.querySelectorAll('.tutGlow').forEach((e) => e.classList.remove('tutGlow'));
    const st = !$('hud').hidden ? tutStep() : null;
    if (!st) { bar.hidden = true; tutGo = null; if (Render.mark) Render.mark = null; return; }
    const t = target(st), h0 = bar.hidden ? 0 : bar.offsetHeight;
    tutGo = t.go;
    bar.innerHTML = face(30) + '<span>' + t.text + '</span><span class="toGo">→</span><span class="tutSkip" title="' + esc(tr('Skip this step')) + '">×</span>';
    faces(bar);
    bar.hidden = false;
    // (session 14h: a toast placed under the HUD before the line came or grew to two lines would lie under it now)
    if (bar.offsetHeight !== h0 && UI.placeToasts) UI.placeToasts();
    // (the Town button glows only for a step that can be done there now: it glowed for days over an empty Nest or short
    // Sugar, and the owner asked why)
    const glow = t.dom && (t.dom !== '#townBtn' || townReady(t));
    if (t.dom) { const el = glow ? document.querySelector(t.dom) : null; if (el) el.classList.add('tutGlow'); Render.mark = null; } else Render.mark = t.tile || null;
  }
  function init() { const bar = $('tutBar'); if (bar) bar.addEventListener('click', (e) => { if (e.target.closest('.tutSkip')) skip(); else if (tutGo) tutGo(); }); }

  // can a step of the Town button be done now: build, open a variant, hire; any other one (move creatures) always
  function townReady(t) {
    const a = t.act;
    if (!a) return true;
    const col = colonyById(a.col) || capital();
    if (a.build) return canBuild(col, a.build).ok;
    if (a.evolve) return canEvolve(a.evolve, a.kind).ok;
    if (a.hire) return canHire(col, a.hire, 1, a.v, a.to).ok;
    return true;
  }
  // the step the Town button glows for now, or null (the colonies list's top line, ui/colony.js)
  function townStep() { const t = tutTarget(); return t && t.dom === '#townBtn' && townReady(t) ? t : null; }

  // the tutorial's line now → { step, text, dom | tile, go } or null (tools/newbie-check.js)
  function tutTarget() { const st = tutStep(); return st ? Object.assign({ step: st.id }, target(st)) : null; }
  // ── session 11f: the stage hints of chapter 2, each the first time it happens (one pop-up; data/hints.js) ──
  GameEvents.on('refused', (r) => { if (G && twoRealms() && r && r.realm && r.block && !r.guardBlock) say('firstRealm', {}, r.go ? () => ColonyUI.go(r.go) : null); });
  const mixedCheck = () => {
    if (!G || !twoRealms()) return;
    const l = G.leaders.find((x) => armyRealmKey(x.army) === 'mixed');
    if (l) say('firstMixed', {}, () => UI.open('leader', { l }));
  };
  for (const ev of ['transferred', 'rearranged', 'hired', 'joined']) GameEvents.on(ev, mixedCheck);
  GameEvents.on('moved', ({ leader }) => { if (G && twoRealms() && leader && biomeAt(leader.x, leader.y) === 'ford') { crossed.set(leader, leader.x + ',' + leader.y); say('firstFord'); } });
  GameEvents.on('settled', ({ colony }) => { if (G && twoRealms() && colony && onLand(colony)) say('landWater', {}, () => UI.open('colony', { col: colony })); });
  const amphibious = ({ unit }) => {
    if (!G || !twoRealms() || !UNITS[unit] || UNITS[unit].kingdom !== G.kingdom || unitRealmKey(unit) !== 'both') return;
    say('firstAmphibious', { unit: Txt.unit(unit) }, () => UI.open('leader', { l: selLeader() }));
  };
  for (const ev of ['hired', 'evolved']) GameEvents.on(ev, amphibious);
  GameEvents.on('pulse', (rec) => { if (G && G.chapter === 2 && rec && rec.k === 1) say('pulse1', {}, () => UI.open('threat')); });
  // ── session 12f: the stage hints of chapter 3, each the first time it happens ──
  GameEvents.on('built', ({ colony, key }) => {
    if (!G || G.chapter !== 3 || !colony) return;
    if (key === 'peatBog') say('peatChoice', {}, () => UI.open('colony', { col: colony }));
    if (key === 'townHall') say('town3', {}, () => UI.open('colony', { col: colony }));
  });
  // session 13f: chapter 4's town, and the calendar seen (the goal line's first step)
  GameEvents.on('built', ({ colony, key }) => { if (G && G.chapter === 4 && colony && key === 'townHall') say('town4', {}, () => UI.open('colony', { col: colony })); });
  GameEvents.on('uiOpen', ({ name }) => { if (G && name === 'monsoon') G.calSeen = true; });
  // session 14f: chapter 5 — the Light card seen (the goal line's first step); the first starving of the dark week
  GameEvents.on('uiOpen', ({ name }) => { if (G && name === 'light') G.lightSeen = true; });
  GameEvents.on('starve', () => { if (G && G.chapter === 5) say('starve5', {}, () => UI.open('survival')); });
  // session 16f: chapter 6 — the Temperature card seen (the goal line's first step); the first night the warm-blooded ate
  // (the way: the Sugar building of the capital, as 16c's warmHungry)
  GameEvents.on('uiOpen', ({ name }) => { if (G && name === 'temp') G.tempSeen = true; });
  GameEvents.on('warmFed', (rec) => {
    if (!G || G.chapter !== 6 || !rec || !rec.used) return;
    say('warmNight6', { n: fmtNum(rec.used) }, () => { const cap = capital(), key = cap.b.meadow ? 'meadow' : 'garden'; ColonyUI.go({ kind: 'build', key }); });
  });
  GameEvents.on('fireWarn', (w) => { if (G && G.chapter === 3 && w) say('fireWeek3', {}, () => { UI.closeAll(); Camera.centerOn(w.x, w.y, true); Render.dirty(); }); });
  const flyer = ({ unit }) => { if (G && G.chapter === 3 && UNITS[unit] && (UNITS[unit].traits || []).includes('fly')) say('firstFlyer', { unit: Txt.unit(unit) }, () => UI.open('leader', { l: selLeader() })); };
  for (const ev of ['hired', 'evolved', 'joined', 'dwellingHired']) GameEvents.on(ev, flyer);
  GameEvents.on('weekStart', (out) => {
    const f = out && out.forest && out.forest[0];
    if (G && G.chapter === 3 && f) say('forestGrows', {}, () => { UI.closeAll(); Camera.centerOn(f.x, f.y, true); Render.dirty(); });
  });
  // session 12e: after chapter 3's first pulse (the capital stands: what it needs at the end)
  // session 13e: after chapter 4's Long Rain: the new lake, and what it needs at the end
  GameEvents.on('pulse', (rec) => { if (G && G.chapter === 4 && rec && rec.k === 1) say('pulse1Rain4', {}, () => UI.open('threat')); });
  // session 14e: chapter 5's High Sea came — the Lowland is sea, the far side only by raft
  GameEvents.on('pulse', (rec) => { if (G && G.chapter === 5 && rec && rec.k === 1) say('pulse1Sea5', {}, () => UI.open('threat')); });
  // session 16e: chapter 6's sea fell — the land bridge to America and the Master of the Era there (the way: the bridge
  // on the map, the first tile that dried nearest to the Master)
  GameEvents.on('pulse', (rec) => {
    if (!G || G.chapter !== 6 || !rec || !rec.dried || !rec.dried.length) return;
    const bn = G.neutrals.find((n) => n.boss);
    if (!bn) return;
    let best = null;
    for (let y = 0; y < G.map.h; y++) for (let x = 0; x < G.map.w; x++) if (rec.dried.includes(biomeAt(x, y))) { const d = Math.abs(x - bn.x) + Math.abs(y - bn.y); if (!best || d < best.d) best = { x, y, d }; }
    say('bridge6', {}, () => { UI.closeAll(); if (best) Camera.centerOn(best.x, best.y, true); Render.dirty(); });
  });
  GameEvents.on('pulse', (rec) => { if (G && G.chapter === 3 && rec && rec.k === 1 && capitalSafe(1)) say('pulse1Dry', { n: SETTLE_MIN }, () => ColonyUI.go(airGo(condAfter(biomeAt(capital().x, capital().y))))); });

  return { id, pick, faces, face, say, inline, catLine, check, shortage, bubble, updateTut, init, tutStep, tutTarget, townStep, skip, line, landWalker,
    plan: () => (G && G.chapter === 2 ? landPlan() : settlers()), landPlan: () => landPlan(), landCol: () => landCol(), homeAir: () => homeAir(), airGo, landGo, landLate, homeGo,
    homeDry: () => homeDry(), dryWay, homePlan: () => homePlan(), walker4, homeCol4: () => homeCol4(), homeTown4: () => homeTown4(), townCol: () => townCol(), homeCol5: () => homeCol5(), capitalDark: () => capitalDark(), homeCol6: () => homeCol6(), capitalIce: () => capitalIce(), get on() { return on(); } };
})();
