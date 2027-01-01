'use strict';

// Kingdoms of Life — the screens of evolution and survival (spec/evolution.md, spec/world.md › The catastrophe;
// docs/game-ui.md), phone first (873 × 393):
//   - `evolve` ({ tier, back }): a Nest's Evolution. The decision first: the two variants of the developed form side by
//     side, each with what it changes (the condition it tolerates and where that lets it live now and after the
//     catastrophe, or its combat change), its DNA and its Open button (a refusal names the figure and the way out);
//     above them what both variants lose (red) and gain (green) against the base form: the conditions it tolerated, the
//     biomes it lived in, its shots, its abilities (`changes`); what only one of them loses is in its own card;
//     the mutation of the week marked; notes 2 · evolution: the developed form's Attack, Defence, Health and Speed first
//     in those lines, before → after ("Defence 4 → 8"), and under the losses the trade in one line ("The trade: …",
//     data/units.js EVO_TRADE). Below: a table of the base form against both variants (rule 9; a variant's number with
//     its difference, a loss red, its signs gained green and lost struck out in red), one fact line
//     about the real animal, and the lesson "living creatures do not change, new generations do". A developed form
//     of a later era shows its grey line instead;
//   - `survival` ({}): the HUD's counter "Will survive: X of K" opened — each settlement, whether its garrison lives
//     through the catastrophe and, when not, what it needs and the way to it; the biomes that stay;
//   - EvoUI.weekPopup(out): the window of a new week (a queued pop-up, one at a time): the mutation of the week with
//     its way to the Nest, the hunters coming out, the neutrals grown, the breathing of the week.
// Used by ui/colony.js (the Nest rows' Evolution button), ui/hud.js (the survival chip), game.js (the week's start).

const EvoUI = (() => {
  const unitPic = (u, size) => Cards.pic((c, s) => Art.unit(u, c, s / 2, s / 2, s * 0.9), size);

  // the biomes a creature of a variant can live in now / after the catastrophe that the base form cannot
  function newPlaces(base, dev, v) {
    const now = [], after = [];
    for (const b of mapBiomes()) {
      if (BIOMES[b].impassable) continue;
      if (canLive(dev, v, BIOMES[b].cond) && !canLive(base, null, BIOMES[b].cond)) now.push(b);
      const ca = condAfter(b);
      if (ca !== null && canLive(dev, v, ca) && !canLive(base, null, ca)) after.push(b);
    }
    return { now, after };
  }

  // What a variant's developed form loses and gains against the base form: conditions (a realm too), biomes of this map
  // it can no longer live in (now; after the catastrophe), its shots, the traits that do something. The conditions it
  // gains are on the variant's own card, all of them together (changeText), as its name shows all its signs
  function changes(base, dev, v) {
    const B = UNITS[base], D = UNITS[dev], bt = tolOf(base), dt = tolOf(dev, v), out = { lose: [], gain: [] };
    // (notes 2 · evolution: the owner read the step as a loss — "Attack and Defence do not grow" — so the numbers of the
    // developed form come first, before → after: a gain green, a loss red. Its own numbers, without the combat
    // adaptation, whose change its card says by name: so both variants have the same lines and "Both" holds them)
    const nb = numbers(base, null), nd = numbers(dev, null);
    for (const [k, name] of [['att', 'Attack'], ['def', 'Defence'], ['hp', 'Health'], ['speed', 'Speed']]) {
      if (nd[k] !== nb[k]) out[nd[k] > nb[k] ? 'gain' : 'lose'].push(tr(name) + ' ' + nb[k] + ' → ' + nd[k]);
    }
    const lost = shownConds(bt.filter((c) => !dt.includes(c)));
    if (lost.length) out.lose.push(tr('No longer tolerates: {list}.', { list: condList(lost) }));
    const now = [], after = [];
    for (const b of mapBiomes()) {
      if (BIOMES[b].impassable) continue;
      if (canLive(base, null, BIOMES[b].cond) && !canLive(dev, v, BIOMES[b].cond)) now.push(b);
      else if (!G.after) { const ca = condAfter(b); if (ca !== null && canLive(base, null, ca) && !canLive(dev, v, ca)) after.push(b); }
    }
    if (now.length) out.lose.push(tr('Can no longer live in: {list}.', { list: now.map(Txt.biome).join(', ') }));
    if (after.length) out.lose.push(tr('Will not survive the {cat} in: {list}.', { cat: catLow(tr(chapterData().cat.name)), list: after.map(Txt.biome).join(', ') }));
    const shot = !!B.shots !== !!D.shots;
    if (shot) out[B.shots ? 'lose' : 'gain'].push(B.shots ? tr('No longer shoots.') : tr('Shoots: {n} shots', { n: D.shots }));
    const line = (t) => { const T = TRAIT_TEXT[t] || ABILITY_TEXT[t]; return T && !(T.chapter && T.chapter !== G.chapter) ? tr(T.text, T.params()) : ''; };
    // `immobile` is the one trait that is a loss when it comes and a gain when it goes (the table's Speed then says it)
    for (const t of B.traits) if (!D.traits.includes(t) && t !== 'immobile' && line(t)) out.lose.push(line(t));
    for (const t of D.traits) if (!B.traits.includes(t) && line(t)) out[t === 'immobile' ? 'lose' : 'gain'].push(line(t));
    return out;
  }
  const condList = (l) => l.map((c) => CONDITIONS[c].icon + ' ' + tr(CONDITIONS[c].name).toLowerCase()).join(', ');
  const changeRow = (cls, name, list) => list.length ? '<p class="evoChg ' + cls + '"><b>' + name + '</b> ' + list.map((t) => '<span>' + t + (/\.$/.test(t) ? '' : '.') + '</span>').join(' ') + '</p>' : '';

  // what a variant brings: everything new it tolerates (the developed form's own conditions too: owner's notes 2, "either
  // all the new skills or none"), where that lets it live, and a combat variant's change with its name
  function changeText(tier, kind) {
    const base = baseUnitOf(G.kingdom, tier), dev = devUnitOf(G.kingdom, tier), A = ADAPTATIONS[UNITS[dev].variants[kind]];
    const bt = tolOf(base), got = shownConds(tolOf(dev, kind).filter((c) => !bt.includes(c))), p = newPlaces(base, dev, kind);
    let t = kind === 'combat' ? '<b class="ad">' + esc(tr(A.name)) + ':</b> ' + esc(tr(A.text)) + ' ' : '';
    if (got.length) t += tr('Now tolerates: {list}.', { list: condList(got) });
    if (p.now.length) t += ' ' + tr('Can live in: {list}.', { list: p.now.map(Txt.biome).join(', ') });
    if (p.after.length && !G.after) t += ' ' + tr('Survives the {cat} in: {list}.', { cat: catLow(tr(chapterData().cat.name)), list: p.after.map(Txt.biome).join(', ') });
    return t;
  }

  // the numbers of a form and variant for the table
  function numbers(u, v) {
    const U = UNITS[u], A = v === 'combat' && U.variants ? ADAPTATIONS[U.variants.combat] : null;
    return { att: U.att, def: U.def + (A && A.def || 0), hp: U.hp, speed: Math.max(U.speed ? 1 : 0, U.speed + (A && A.speed || 0)), tol: v ? tolOf(u, v) : U.tol, cost: unitPrice(u) };
  }

  // one variant's card: its name, what it changes, its price and its button (or why not)
  function variantCard(tier, kind) {
    const base = baseUnitOf(G.kingdom, tier), dev = devUnitOf(G.kingdom, tier);
    const open = (G.evo[tier] || {})[kind], r = open ? null : canEvolve(tier, kind), c = evoCost(tier, kind);
    let html = '<div class="evoCard' + (open ? ' open' : '') + (c.mutation && !open ? ' mut' : '') + '">';
    html += '<div class="evoName"><b>' + Txt.stack({ u: dev, v: kind }) + '</b><small>' + Txt.variantFor(kind) + '</small></div>';
    if (c.mutation && !open) html += '<small class="mutTag">🎲 ' + tr('Mutation of the week: half the DNA!') + '</small>';
    // (the button comes right under the name: with every new skill in the text below, it stays on a phone's screen)
    const own = changes(base, dev, kind).lose.filter((t) => !changes(base, dev, kind === 'env' ? 'combat' : 'env').lose.includes(t));
    const what = '<span class="what">' + changeText(tier, kind) + '</span>' + changeRow('lose', tr('Loses:'), own);
    // the first DNA on spines leaves the settlers without the cold (session 8b, tools/mistakes-check.js combatFirst)
    // (the same Nest: the environment variant would then cost more; another Nest: only when the DNA left is too little for it)
    // (session 11h: in chapter 2 the goal line's variant of this Nest glows, and the other one says the goal's need, not a
    // settlement elsewhere — the playtest: a child tapped Spines while the line asked for Cold Tolerance)
    const tt = G.chapter === 2 && typeof Mentor !== 'undefined' ? Mentor.tutTarget() : null, goal = tt && tt.evo && tt.evo.tier === tier ? tt.evo.kind : null;
    let need = kind === 'combat' && !open && !goal ? envNeeded() : null;
    if (need && need.tier !== tier && (G.stock.dna || 0) - c.dna >= evoCost(need.tier, 'env').dna) need = null;
    // (owner's notes 2: "your settlers need {unit} first" beside a green button read as a ban — it is advice: said so, and
    // the button of the variant that can wait is a plain one)
    const wait = need || (goal && goal !== kind && !open && !(G.evo[tier] || {})[goal]);
    if (need) html += '<span class="tip">' + tr('Tip: open {unit} first: your settlers need it.', { unit: Txt.stack({ u: need.u, v: 'env' }) }) + '</span>';
    else if (wait) html += '<span class="tip">' + tr('Tip: open {unit} first: your land settlers need it.', { unit: Txt.stack({ u: dev, v: goal }) }) + '</span>';
    if (open) html += '<span class="ok">✓ ' + tr('Open: the Nest raises them.') + '</span>';
    else if (r.ok) html += '<button class="btn' + (wait ? '' : ' primary') + (goal === kind ? ' goalGlow' : '') + '" data-act="evolve" data-kind="' + kind + '">' + tr('Open for {cost}', { cost: Txt.atoms(r.cost) }) +
      (c.mutation ? ' <s class="grey">' + c.full + '</s>' : '') + '</button>' + (wait ? '<small class="grey">' + tr('You can open this one now too.') + '</small>' : '');
    else html += '<span class="grey">' + Txt.why(r) + '</span>' + (r.go ? ColonyUI.goBtn(r.go) : '');
    return html + what + '</div>';
  }

  UI.views.evolve = (data) => {
    const tier = data.tier, base = baseUnitOf(G.kingdom, tier), dev = devUnitOf(G.kingdom, tier), D = UNITS[dev];
    const head = '<div class="cardHead">' + unitPic(base, 44) + '<span class="farrow">→</span>' + unitPic(dev, 44) + '<div><h2>' +
      tr('{b}: evolution', { b: Txt.building('nest' + tier) }) + '</h2><p class="sub">' + Txt.unit(base) + ' → ' + Txt.unit(dev) +
      ' · ' + tr('you have {n}', { n: Txt.atoms({ dna: G.stock.dna || 0 }) }) + '</p></div></div>';
    let html = head;
    const later = evoLater(tier);
    if (later) {
      html += '<p class="grey">' + Txt.why(canEvolve(tier, 'env')) + '</p><p class="fact">' + tr(D.fact) + '</p>';
      return { html, cls: 'wide evoWin', onOpen: Cards.drawPics };
    }
    const opened = evoOpened(tier);
    html += '<p class="lead">' + (opened.length ? tr('The Nest raises {unit} now. The second variant costs more.', { unit: Txt.unit(dev) })
      : tr('Choose a variant: the Nest will then raise: {dev} (before: {base}).', { base: Txt.unit(base), dev: Txt.unit(dev) })) + '</p>';
    // what both variants lose and gain, said before the choice
    const ce = changes(base, dev, 'env'), cc = changes(base, dev, 'combat'), both = ce.lose.filter((t) => cc.lose.includes(t));
    // (notes 2 · evolution: a loss says what it buys — the trade of the developed form, data/units.js EVO_TRADE — in
    // one short line under the losses: adaptation is a trade, not a ladder)
    const trade = EVO_TRADE[dev] && (ce.lose.length || cc.lose.length) ? '<span class="trade"><b>' + tr('The trade:') + '</b> ' + esc(tr(EVO_TRADE[dev])) + '</span>' : '';
    // (the gains first: the owner read the window's red line first and took the step for a loss)
    html += changeRow('gain', tr('Both gain:'), ce.gain.filter((t) => cc.gain.includes(t))) +
      (both.length ? changeRow('lose', tr('Both lose:'), both).replace(/<\/p>$/, trade + '</p>') : trade ? '<p class="evoChg lose">' + trade + '</p>' : '');
    html += '<div class="evoPick">' + variantCard(tier, 'env') + variantCard(tier, 'combat') + '</div>';
    html += Mentor.inline('firstEvolve');
    // the base form against both variants (docs/game-ui.md rule 9)
    const cols = [{ u: base, v: null, t: Txt.unit(base) }, { u: dev, v: 'env', t: Txt.stack({ u: dev, v: 'env' }) }, { u: dev, v: 'combat', t: Txt.stack({ u: dev, v: 'combat' }) }];
    const nums = cols.map((c) => numbers(c.u, c.v));
    // a cell is green when better than the base form, red when worse (`d`: the difference; the price is worse when
    // higher, and stays orange: a dearer form is not a weaker one); notes 2 · evolution: a number of a variant carries its
    // difference (before → after: "8 +4", "3 −4")
    const row = (name, f, d, diff) => '<tr><td>' + name + '</td>' + nums.map((n, i) => { const x = i ? d(n, nums[0]) : 0; return '<td class="num' + (x > 0 ? ' ok' : x < 0 ? (diff === 'price' ? ' warn' : ' lose') : '') + '">' + f(n, i) + (i && diff === true && x ? ' <small>' + (x > 0 ? '+' : '−') + Math.abs(x) + '</small>' : '') + '</td>'; }).join('') + '</tr>';
    const by = (k) => (n, b) => n[k] - b[k];
    const tolD = (n, b) => shownConds(b.tol).some((c) => !n.tol.includes(c)) ? -1 : shownConds(n.tol).length - shownConds(b.tol).length;
    // (a variant's signs: those it keeps, those it gains in green, those it loses struck out in red)
    const bt = shownConds(nums[0].tol);
    const tolCell = (n, i) => {
      if (!i) return Txt.cond(n.tol);
      const keep = shownConds(n.tol).filter((c) => bt.includes(c)), got = shownConds(n.tol).filter((c) => !bt.includes(c)), lost = bt.filter((c) => !n.tol.includes(c));
      return [keep.length ? Txt.cond(keep) : '', got.length ? '<span class="ok">+' + Txt.cond(got) + '</span>' : '', lost.length ? '<s class="lose">−<span>' + Txt.cond(lost) + '</span></s>' : ''].filter(Boolean).join(' ') || '—';
    };
    html += '<table class="tbl evoTbl"><thead><tr><th></th>' + cols.map((c, i) => '<th>' + c.t + (i ? '' : ' <small class="grey">' + tr('now') + '</small>') + '</th>').join('') + '</tr></thead><tbody>' +
      row(tr('Attack'), (n) => n.att, by('att'), true) + row(tr('Defence'), (n) => n.def, by('def'), true) + row(tr('Health'), (n) => n.hp, by('hp'), true) + row(tr('Speed'), (n) => n.speed, by('speed'), true) +
      row(tr('Tolerates'), tolCell, tolD) + row(tr('Price'), (n) => Txt.atoms(n.cost), (n, b) => Object.values(b.cost).reduce((a, x) => a + x, 0) - Object.values(n.cost).reduce((a, x) => a + x, 0), 'price') + '</tbody></table>';
    html += '<p class="fact">' + tr(D.fact) + '</p>';
    html += '<p class="grey">' + tr('Creatures already alive stay as they are: only the new ones that hatch change. Evolution works in populations, generation after generation.') + '</p>';
    const actions = {
      evolve: (b) => {
        const r = evolve(tier, b.dataset.kind);
        if (!r.ok) UI.toast(Txt.why(r), 'warn');
        Save.save(); HUD.update(); UI.refresh();
      },
      go: (b) => ColonyUI.go(JSON.parse(b.dataset.go), { name: 'evolve', data })
    };
    return { html, cls: 'wide evoWin', actions, onOpen: Cards.drawPics };
  };

  // ── the survival counter: each settlement through the catastrophe ──
  UI.views.survival = () => {
    const sc = survivalCount(), cat = chapterData().cat, left = daysLeft(), catName = catLow(tr(cat.name));
    // session 11e: the land rule — the counter says how many are on land, the lead says which biomes are
    let html = '<h2>' + (sc.needLand ? tr('Will survive: {n} of {k} biomes · on land: {l}', { n: sc.will, k: sc.needed, l: sc.land }) : tr('Will survive: {n} of {k} biomes', { n: sc.will, k: sc.needed })) + '</h2>';
    html += '<p class="lead">' + tr('After the {cat} (in {n} days) life must remain in {k} biomes: start settlements there with creatures that can live in them.', { cat: catName, n: left, k: sc.needed }) +
      (sc.needLand ? ' ' + tr('At least {l} of them on land: {list}.', { l: sc.needLand, list: biomesAfter().filter(landBiome).map(Txt.biome).join(', ') }) : '') + '</p>';
    if (typeof LightUI !== 'undefined') html += LightUI.survLead();
    const acts = {
      col: (b) => UI.open('colony', { col: colonyById(b.dataset.id) }),
      go: (b) => ColonyUI.go(JSON.parse(b.dataset.go), { name: 'survival' }),
      threat: () => UI.open('threat'),
      await: () => UI.open('awaitCat')
    };
    // the capital: in chapter 1 its biome vanishes, and it dies with it (sim/chapter.js) — said plainly, well ahead
    const cap = capital(), capB = biomeAt(cap.x, cap.y);
    // session 11g2: no colony on land two weeks before the end of chapter 2 while too few biomes keep life — its way out
    if (Mentor.landLate()) html += '<div class="decide best warn"><span class="lead warn">' + tr('No colony on land yet: life stays in too few biomes. The land biomes that stay: {list}.', { list: biomesAfter().filter(landBiome).map(Txt.biome).join(', ') }) + '</span>' + ColonyUI.goBtn(Mentor.landGo()) + '</div>';
    if (!G.after && threatOf(capB) === 'red' && !deadWords(capB)) html += '<div class="row"><div class="rowMain"><b>' + tr('Capital') + ' · ' + Txt.biome(capB) + '</b><small><span class="warn">' + tr('vanishes: the capital dies with it') + '</span></small></div></div>';
    if (sc.list.length) {
      html += '<div class="survList">';
      for (const e of sc.list) {
        const col = colonyById(e.colony);
        let what;
        if (e.ok) what = '<span class="ok">✓ ' + tr('{n} creatures live through it', { n: e.n }) + '</span>';
        else if (e.cond === null) what = '<span class="warn">' + tr('vanishes: nobody survives here') + '</span>';
        // session 14c: the dark at the end — who needs fresh food, and the way to creatures that live in the dark (ui/light.js)
        else if (typeof LightUI !== 'undefined' && LightUI.survLine(e)) what = LightUI.survLine(e);
        else {
          const w = wayToLive(e.cond);
          what = '<span class="warn">' + tr('needs {c}: only {n} of the {m} needed tolerate it', { c: Txt.cond(e.cond), n: e.n, m: SETTLE_MIN }) + '</span>' +
            (w ? ColonyUI.goBtn(w.kind === 'evolve' ? { kind: 'evolve', tier: w.tier } : { kind: 'colony', id: col.id }, w.kind === 'evolve' ? tr('Evolution') : tr('Open')) : '');
        }
        html += '<div class="row"><div class="rowMain"><b>' + (e.capital ? tr('Capital') + ' · ' : '') + Txt.biome(e.biome) + (sc.needLand && landBiome(e.biome) ? ' ' + Txt.realmIcon('land') : '') + '</b><small>' + what + '</small></div>' +
          '<button class="btn small" data-act="col" data-id="' + e.colony + '">' + tr('Open') + '</button></div>';
      }
      html += '</div>';
    } else html += '<p class="warn">' + tr('No settlements yet.') + '</p>';
    // session 12e: the list counts for the end; before a pulse its second part says what that pulse takes ("At pulse 1
    // you lose: 12 Proterogyrinus in the capital"), with the way to the creatures the home needs then
    const np = !G.after && nextPulse();
    if (np && !np.last) {
      const t = Cards.pulseLossText(np.i + 1), home = capitalSafe(np.i + 1) && pulseLoss(np.i + 1).some((e) => e.capital);
      if (t) html += '<div class="decide best warn"><span class="lead warn">' + t + '</span>' + (home ? ColonyUI.goBtn(Mentor.airGo(condStage(capB, np.i + 1))) : '') + '</div>';
    }
    // session 13e (chapter 4, decision 10, Risk 4): from day 3 the home that the end takes ("At the end: your capital
    // (lava)"), with the way to a second home: a town in a biome that stays (Mentor.homeGo), until one stands
    const dw = !G.after && threatOf(capB) === 'red' && deadWords(capB);
    if (dw && G.day >= 3) {
      const g = Mentor.homeGo();
      html += '<div class="decide best warn"><span class="lead warn">' + tr('At the end: your capital ({why}).', { why: tr(dw.short) }) + ' ' +
        (g ? tr('Raise a town far from the {biome}, in a biome that stays.', { biome: Txt.biome(capB) }) : tr('Your town in a biome that stays is your new home.')) + '</span>' + (g ? ColonyUI.goBtn(g) : '') + '</div>';
    }
    html += '<h3>' + tr('Biomes that stay after the {cat}', { cat: catName }) + '</h3><p>' +
      biomesAfter().map((b) => Txt.biome(b) + (condAfter(b).length ? '&nbsp;' + Txt.cond(condAfter(b)) : '')).join(' · ') + '</p>';
    html += '<div class="decide"><button class="btn" data-act="threat">' + tr('Threat map') + '</button>' +
      (G.result ? '' : '<button class="btn" data-act="await">⏩ ' + tr('Await the {cat}', { cat: catName }) + '</button>') + '</div>';
    return { html, cls: 'wide', actions: acts };
  };

  // ── a new week: one window (queued) ──
  function weekPopup(out) {
    if (!out || out.week < 2) return;
    let html = '<h3>' + tr('Week {n}', { n: out.week }) + '</h3>';
    const m = out.mutation;
    const acts = {};
    let btns = '';
    // session 13c: the weather of the monsoon first (ui/water.js): the week, the colonies whose Water drops
    const wx = typeof WaterUI !== 'undefined' ? WaterUI.weekHtml(out) : null;
    if (wx) { html += wx.html; btns += wx.btns; Object.assign(acts, wx.acts); }
    // session 12c: a fire week first — what burnt, what will burn and the ways out (ui/air.js)
    if (out.fire && typeof AirUI !== 'undefined') { const fw = AirUI.fireHtml(out.fire, acts); html += fw.html; btns += fw.btns; }
    if (m) {
      html += '<p><b>🎲 ' + tr('Mutation in the {b}: a gene for {a}.', { b: Txt.building('nest' + m.tier), a: (m.kind === 'env' ? CONDITIONS[ADAPTATIONS[m.adaptation].tol].icon : '⚔') + ' ' + esc(tr(ADAPTATIONS[m.adaptation].name)) }) + '</b> ' +
        tr('This week {unit} costs {n} instead of {full}.', { unit: Txt.stack({ u: m.u, v: m.kind }), n: Txt.atoms({ dna: m.dna }), full: m.full }) + '</p>';
      btns += '<button class="btn" data-act="evo">🧬 ' + tr('Evolution') + '</button>';
      acts.evo = () => UI.open('evolve', { tier: m.tier });
    }
    // (session 13h: on land hunters walk: "swim" was chapter 1's word)
    if (out.week === HUNTER_START_WEEK && G.neutrals.some((n) => n.hunter)) html += '<p class="warn">' + (twoRealms() ? tr('Hunters came out! Each night they move towards your sources and settlements: their way is drawn on the map.') : tr('Hunters came out! Each night they swim towards your sources and settlements: their way is drawn on the map.')) + '</p>' + Mentor.inline('firstHunter');
    html += '<p>' + tr('Neutrals grew stronger.') + (out.breath && out.breath.breath < 0 ? ' ' + tr('Breathing took {n} % of the planet\'s oxygen this week.', { n: fmtDec(-out.breath.breath, 2) }) : '') + '</p>';
    if (m) { const ml = Mentor.inline('firstMutation'); html += ml || '<p class="fact">' + tr('In nature nobody chooses genes: they change by chance, and the environment decides who survives.') + '</p>'; }
    // the mentor's quest and question of the week (ui/quests.js, session 9d)
    if (typeof QuestUI !== 'undefined') { const qw = QuestUI.weekHtml(out, acts); html += qw.html; btns += qw.btns; }
    UI.queue({ html, btns, actions: acts });
  }

  return { weekPopup, changeText, changes };
})();
