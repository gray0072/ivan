'use strict';

// Kingdoms of Life — the town screen (the capital and the settlements, as the town screen of HMM3; session 7a) and the
// cards of the molecules of life (spec/adventure.md › Capital, › The Leader in a town; spec/life.md; docs/game-ui.md).
// Phone first: the whole screen fits 873 × 393 without scrolling. Top down:
//   1. the top strip: the colony's name and biome, the stock (atoms, Sugar, Protein, DNA, O₂), the list of colonies once
//      there are settlements;
//   2. the advice line: the one best action now with its button (rule 1) — build the next process, assemble its
//      blueprint, hire, the way out of a shortage, find a blueprint, or end the day; a settlement: will it live through
//      the catastrophe, and the way out when not;
//   3. the picture of the town in its biome (art/colony.js), three areas a child sees at once: Resources (the process
//      buildings, each with what it makes tonight; the Exchange), the Colony (the Colony Centre — the Build hall — and
//      the Leader Incubator) and Creatures (the Nests, each with how many wait to hatch). A built building has its level
//      badge, one that can be built now a green outline with a "+", one that waits for Sugar or C (or tomorrow) a grey
//      outline with its price, a locked one a dim silhouette with what opens it;
//   4. two rows of slots as in HMM3: the garrison and the visiting Leader (ui/troops.js: tap a stack, then a slot —
//      move, merge, swap; a free slot or Split opens the count dialog in place of the picture). No Leader in the town:
//      a line says how one comes in (it swims onto the town on the map) and offers the path for the selected Leader.
// A tap on a building opens its card in place of the picture and the rows (one window at a time; Back or the close
// button returns to the town; a card scrolls inside): a Nest → the recruit dialog (a slider, Max, the price, where the
// creatures go: the visiting Leader's army or the garrison) and its Evolution; a process building → what it makes
// tonight and why not more, its reaction and fact, its next level; the Colony Centre → the Build hall: every building
// of the colony in its state colour with its price, or why not yet and the way out; the Exchange → the market; the
// Incubator → hatch a second Leader.
// A Go of a refusal runs ColonyUI.go: a tile (the path is drawn and the map shows it), a building (its card), a
// blueprint (the assembly screen, back to where it came from), the Exchange (its card), the Leader card, the Blueprint
// Book, End day, a Nest's Evolution, a colony's screen, the survival list.
// Session 11c (chapter 2, land chemistry): the Plant Meadow (its level 3, the Archaeopteris Grove) and Roots among the
// Resources; a land colony shows its Water a day in the top strip, a Meadow capped by the Water says so on its tile
// ("low 💧") and its card ("makes 2 of 4: short of Water" with the way: Roots, or the water blueprint); a settlement
// whose life is safe gets that line as its advice. Used by game.js, ui/cards.js, ui/hud.js,
// ui/blueprints.js, ui/assembly.js and ui/mentor.js.

const ColonyUI = (() => {
  let pick = { give: 'C', get: 'sugar' };    // the Exchange's picked goods
  const hireN = {};                          // a Nest card's chosen count, by colony, tier and variant
  let hireTo = null;                         // where hired creatures go: null (the visiting Leader if it has room) or 'garrison'
  let maxArmed = null;                       // the Nest whose Max stopped at the settlement's Sugar: the next Max spends it (session 9a)
  let nestV = {};                            // a Nest card's picked variant, by tier
  let fresh = null;                          // session 15c: the building just built { col, key, level, t } (its celebration)
  let listTab = 'over';                      // session 15c: the colonies list's tab: 'over' (small tiles) | 'eco' | 'gar' | 'troops'

  // ── pictures: canvases drawn by art/ after the window opens ──
  let pics = [];
  function pic(draw, size, h) { pics.push(draw); return '<canvas class="pic" data-cpic="' + (pics.length - 1) + '" width="' + size + '" height="' + (h || size) + '"></canvas>'; }
  function drawPics(root) {
    root.querySelectorAll('canvas[data-cpic]').forEach((cv) => {
      const f = pics[+cv.dataset.cpic], w = +cv.getAttribute('width'), h = +cv.getAttribute('height'), d = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      cv.style.width = w + 'px'; cv.style.height = h + 'px';
      cv.width = w * d; cv.height = h * d;
      const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
      if (f) f(c, w, h);
    });
    pics = [];
  }
  const color = () => KINGDOMS[G.kingdom].color;
  const domePic = (col, size) => pic((c, s) => Art.colony(col, c, s / 2, s / 2 + 3, s * 0.95, color()), size);
  const nestUnitId = (t) => nestUnit(t, nestV[t]).u;
  const bldPic = (col, key, size, dim) => pic((c, s) => Art.building(key, c, s / 2, s / 2, s * 0.98,
    { color: color(), capital: col.capital, unit: BUILDINGS[key].tier ? nestUnitId(BUILDINGS[key].tier) : null, dim, lvl: col.b[key] || 0 }), size);

  // a Go button for a refusal's way out (nothing when there is none)
  function goBtn(go, label) {
    if (!go) return '';
    return '<button class="btn small go" data-act="go" data-go="' + esc(JSON.stringify(go)) + '">' + (label || goLabel(go)) + '</button>';
  }
  // the ways out of a refusal as buttons, the same everywhere (owner's notes 2): what makes the missing thing (build or
  // raise it, capture a source, the night), then the Exchange when it is built and trades it. r: a refusal, or
  // { go, missing } of a shortage; opts: label (the first button's words), noEnd (no End day where Hire just was)
  function goWays(r) {
    const g = r && r.go, ex = r && tradeWay(r.missing);
    if (!g || g.kind !== 'exchange') return [g, ex].filter(Boolean);
    return [g.alt, { kind: 'exchange', get: g.get }].filter(Boolean);
  }
  function goBtns(r, opts) {
    const o = opts || {};
    return goWays(r).filter((g) => !(o.noEnd && g.kind === 'endDay')).map((g, i) => goBtn(g, i ? null : o.label)).join('');
  }
  function goLabel(go) {
    // session 11b: the ways out of a realm refusal (sim/realms.js realmWayOut) say what they do
    const other = go.realm === 'land' ? 'water' : 'land';
    if (go.kind === 'leave') return other === 'water' ? tr('Leave the water creatures in the garrison') : tr('Leave the land creatures in the garrison');
    if (go.kind === 'take') return go.realm === 'land' ? tr('Take the land creatures instead') : tr('Take the water creatures instead');
    if (go.kind === 'give') return tr(other === 'water' ? 'Give the water creatures to {name}' : 'Give the land creatures to {name}', { name: esc(tr(go.name)) });
    if (go.kind === 'pick') return tr('Send {name}', { name: esc(tr(go.name)) });
    if (go.kind === 'tile' && go.ford) return tr('Go round by the ford');
    // session 14d: the way to a drift raft (chapter 5), or to the guard that stands by it
    if (go.kind === 'tile' && go.raft) return go.guard ? tr('Beat the guard of the raft') : tr('To the drift raft');
    if (go.kind === 'tile' && go.guard) return tr('Beat the guard that blocks the way');
    if (go.kind === 'tile' && go.home) return go.home === 'capital' ? tr('Leave them in the capital') : tr('Leave them in the settlement');
    if (go.kind === 'build' && go.key === 'incubator' && go.realm) return go.realm === 'land' ? tr('A second Leader for the land') : tr('A second Leader for the sea');
    if (go.kind === 'build' && go.unit) return tr('Hire {unit}', { unit: Txt.unit(go.unit) });
    if (go.kind === 'build' && go.realm) return tr('Build the {b}', { b: Txt.building(go.key) });
    if (go.kind === 'evolve' && go.unit) return tr('Evolution: {unit}', { unit: Txt.unit(go.unit) });
    // session 12d: the ways of the Town Hall's refusals
    if (go.kind === 'colony' && go.card === 'townHall') return tr('To the Town Hall');
    if (go.kind === 'colony' && go.card && colonyById(go.id) && colonyById(go.id).capital) return tr('Open the capital');
    if (go.kind === 'colony' && go.card === undefined && colonyById(go.id) && isTown(colonyById(go.id))) return tr('Open the town');
    // (session 11i: the way names the building — the playtest: "To the building" was vague)
    if (go.kind === 'build' && BUILDINGS[go.key]) return tr(capital().b[go.key] ? 'Raise the {b}' : 'Build the {b}', { b: Txt.building(go.key) });
    return go.kind === 'tile' ? tr('Show on the map') : go.kind === 'build' ? tr('To the building') : go.kind === 'blueprint' ? tr('Assemble') :
      go.kind === 'exchange' ? tr('To the Exchange') : go.kind === 'endDay' ? tr('End day') : go.kind === 'leader' ? tr('Leader card') :
        go.kind === 'evolve' ? tr('Evolution') : go.kind === 'colony' ? tr('Open') : go.kind === 'fossilMap' ? tr('Fossil map') : go.kind === 'survival' ? tr('Will survive') : go.kind === 'light' ? tr('Light') : tr('Go');
  }
  const costHtml = (cost) => Txt.atoms(cost);

  // what a building gives at a level (its data text with the numbers filled in)
  function effect(col, key, lvl) {
    const B = BUILDINGS[key];
    if (key === 'centre') return tr(B.text, { c: CENTRE_C[lvl - 1] });
    if (key === 'wall') return tr(B.text, { n: WALL_DEF });
    if (key === 'roots') return tr(B.text, { n: ROOTS_WATER[lvl - 1] });
    if (key === 'peatBog') return tr(B.text, { n: PEAT_C[lvl - 1], o: fmtDec(bogO2Week(lvl), 1) });
    if (B.process) {
      const save = col.b[key];
      col.b[key] = lvl;
      const n = processCap(col, key);
      col.b[key] = save;
      // session 11c: a level with its own text (the Archaeopteris Grove)
      const P = PROCESSES[B.process], lt = B.levelText && B.levelText[lvl];
      return tr(lt || B.text, { n, c: P.litterC ? P.litterC[lvl - 1] : 0 });
    }
    return tr(B.text);
  }
  // (session 11c: a level with its own name — the Archaeopteris Grove — is named without a number)
  const bName = (key, lvl) => (BUILDINGS[key].levelNames && BUILDINGS[key].levelNames[lvl] ? esc(tr(BUILDINGS[key].levelNames[lvl])) : Txt.building(key) + (BUILDINGS[key].levels.length > 1 && lvl ? ' ' + lvl : ''));

  // ── session 11i: in chapter 2 the capital's advice follows the goal line (ui/mentor.js Mentor.tutTarget) ──
  // (the 11h playtest: the town's top line named chapter 1's next step — "Open … for the Deep Basin" — beside the goal
  // line; a child saw two different "do this" lines.) A step done in the town (build, hatch the second Leader, hire, open
  // a variant, wait for tomorrow's building) is the advice itself, in the goal line's words, with the button that does
  // it, or why not and the way out; a step on the map or in the Blueprint Book comes when the town has nothing else to
  // do, in place of End day; while the goal line plans the land settlers, chapter 1's settler plan (envNeeded,
  // settlerFor) stays out of the advice. Chapter 1 is as before.
  // (session 12h, the chapter 3 playtest: the capital said "Hire: Horsetail × 2." while the goal line asked for 8
  // Medullosa — the Protein went to the horsetails; chapter 3's advice follows its goal line too)
  const goalStep = (col) => (G.chapter >= 2 && col.capital && typeof Mentor !== 'undefined' ? Mentor.tutTarget() : null);
  function goalAdvice(col, t) {
    const text = t.text, a = t.act || {};
    // (a step in another colony — chapter 3's Town Hall in the land colony — is the goal line's own button)
    if (a.col && a.col !== col.id) return goalOut(t);
    if (t.dom === '#endDay') return { text, btn: tr('End day'), act: 'endDay' };
    const key = a.build || (t.step === 'incubator' || t.step === 'genes' ? t.step : null);
    if (key) {
      const r = canBuild(col, key);
      if (r.ok) return { text, btn: tr('Build'), act: 'build', key };
      // (the goal's words are the goal line's own; here the short head, so the reason fits the advice's two lines)
      if (r.today) return { text: tr('Next: the {b}.', { b: Txt.building(key) }) + ' ' + tr('One building a day: press End day'), btn: tr('End day'), act: 'endDay' };
      return whyAdvice(col, tr('Next: the {b}.', { b: Txt.building(key) }), r);
    }
    if (t.step === 'leader2' && col.b.incubator) {
      const r = canHireLeader(col);
      if (r.ok) return { text, btn: tr('Hatch a second Leader'), act: 'leader' };
      return whyAdvice(col, tr('Next: the {b}.', { b: Txt.building('incubator') }), r);
    }
    if (a.evolve) return { text, btn: '🧬 ' + tr('Evolution'), act: 'evolve', tier: a.evolve };
    // (the goal's variant waits for DNA: what brings it sooner, as the goal line says it — not a hire of another Nest)
    if (t.wait === 'dna') return goalOut(t);
    if (a.hire) {
      const want = a.n > 0 ? a.n : Infinity;
      let n = Math.min(maxHire(col, a.hire, a.v), want);
      while (n > 0 && !canHire(col, a.hire, n, a.v, a.to).ok) n--;
      if (n > 0) return { text, btn: hireLabel(col, a.hire, n), act: 'hire', tier: a.hire, n, v: a.v, to: a.to };
      return whyAdvice(col, text + '.', canHire(col, a.hire, 1, a.v, a.to));
    }
    return null;
  }
  // the goal's step cannot be done now: why, and its way out (short of C: a source to capture is named; a way out that
  // is the night is the advice's own End day, armed as always)
  function whyAdvice(col, head, r) {
    const wc = r.missing && r.missing.C ? wayToAtom('C', col) : null;
    const line = head + ' ' + Txt.why(r) + (wc && wc.go && wc.go.kind === 'tile' ? ' ' + Txt.why(wc) : '');
    if (r.go && r.go.kind === 'endDay') return { text: line, btn: tr('End day'), act: 'endDay', missing: r.missing };
    return { text: line, btn: r.go ? goLabel(r.go) : null, go: r.go, missing: r.missing };
  }
  // a goal line's step that is not done in the town: its own button (the goal line's tap) → an advice
  function goalOut(t) {
    // (a realm fix that acts at once — leave, take or give creatures — says what it does; sending the other Leader
    // shows it on the map)
    if (t.fix && t.fix.kind !== 'pick') return { text: t.text, btn: goLabel(t.fix), act: 'goal' };
    return { text: t.text, btn: t.tile || t.fix ? tr('Show on the map') : t.dom === '#bpBtn' ? tr('Assemble') : tr('Open'), act: 'goal' };
  }

  // ── the best action now ──
  function best(col, plan) {
    // (owner's notes 2: the Incubator is built and the Leader can be paid for — first of all, the same day too: the line
    // said "End the day", or spent its Sugar and Protein on creatures, so the Leader waited for the next day)
    if (col.b.incubator && canHireLeader(col).ok) return { text: tr('The Leader Incubator is ready: hatch a second Leader.'), btn: tr('Hatch a second Leader'), act: 'leader' };
    const gt = goalStep(col);
    if (gt) { const a = goalAdvice(col, gt); if (a) return a; }
    // (the goal line plans the settlers up to the land colony; its last step, "settle {k} biomes", leaves it to the advice)
    const goalPlans = !!gt && gt.step !== 'more2' && gt.step !== 'more3';
    const core = ['garden', 'protein', 'genes'];
    // the chain first: the next process building, or the blueprint that opens it, or what it lacks
    for (const k of core) {
      if (col.b[k]) continue;
      const r = canBuild(col, k);
      if (r.ok) return { text: tr('Build the {b}: {what}', { b: Txt.building(k), what: effect(col, k, 1) }), btn: tr('Build'), act: 'build', key: k };
      if (r.lock === 'assemble') {
        const a = canAssemble(r.params.mol);
        if (a.ok) return { text: tr('Assemble the {mol} blueprint: it opens the {b}.', { mol: Txt.mol(r.params.mol), b: Txt.building(k) }), btn: tr('Assemble'), go: r.go };
        // its atoms are short: the figure and the way to them (docs/game-ui.md rule 4)
        return { text: tr('Next: the {mol} blueprint opens the {b}.', { mol: Txt.mol(r.params.mol), b: Txt.building(k) }) + ' ' + Txt.why(a) + (a.way ? ' ' + Txt.why(a.way) : ''), btn: a.go ? goLabel(a.go) : null, go: a.go, missing: a.missing };
      }
      if (r.missing) return { text: tr('Next: the {b}.', { b: Txt.building(k) }) + ' ' + Txt.why(r), btn: r.go ? goLabel(r.go) : null, go: r.go, missing: r.missing };
      break;
    }
    // session 8b (tools/mistakes-check.js `advice`: a child who presses this button every morning must not lose the
    // chapter by it): the settlers first — the environment variant they need, then the settlers themselves — then one
    // building of the growth plan a day (as in HMM3: build, then hire), then the rest; the Sugar a settlement needs stays.
    const need = col.capital && !goalPlans ? envNeeded() : null;
    if (need && canEvolve(need.tier, 'env').ok) {
      return { text: tr('Open {unit} in the Evolution: settlers for {list}.', { unit: Txt.stack({ u: need.u, v: 'env' }), list: need.biomes.map(Txt.biome).join(', ') }), btn: '🧬 ' + tr('Evolution'), act: 'evolve', tier: need.tier };
    }
    const sc = survivalCount(), reserve = sc.will < sc.needed ? SETTLE_SUGAR : 0;
    const hireOf = (t, v, keep) => {
      if (!col.b['nest' + t]) return null;
      const u = nestUnit(t, v).u, n = Math.min(maxHire(col, t, v), Math.floor((G.stock.sugar - keep + 1e-9) / unitPrice(u).sugar));
      const h = n > 0 && canHire(col, t, n, v);
      return h && h.ok ? Object.assign(h, { n }) : null;
    };
    // (the settlers of the next biome: the creatures that can live there now and after the catastrophe)
    const nx = col.capital ? nextGrowth(col) : null;
    const st = col.capital && !goalPlans ? settlerFor() : null, sh0 = st && hireOf(st.tier, st.v, reserve);
    if (sh0) return { text: tr('Hire settlers: {unit} × {n} can live in the {biome}.', { n: sh0.n, unit: Txt.stack({ u: sh0.u, v: sh0.v }), biome: Txt.biome(st.biome) }), btn: hireLabel(col, st.tier, sh0.n), act: 'hire', tier: st.tier, n: sh0.n, v: sh0.v };
    // the mutation of the week, when the DNA is there (a combat one only once the settlers' environment variant is open)
    const m = G.mutation;
    // (notes 2 · evolution: not a variant that cannot live in the capital or the next settlers' biome while the base
    // form can: the offer pushed a step that reads as a loss — sim/evolution.js evoLosesHome)
    if (m && isMutation(m.tier, m.kind) && canEvolve(m.tier, m.kind).ok && !(m.kind === 'combat' && need) && !evoLosesHome(m.tier, m.kind)) {
      const u = devOf(m.tier), c = evoCost(m.tier, m.kind);
      return { text: tr('Mutation of the week: {unit} opens for {n} instead of {full}.', { unit: Txt.stack({ u, v: m.kind }), n: Txt.atoms({ dna: c.dna }), full: c.full }), btn: '🧬 ' + tr('Evolution'), act: 'evolve', tier: m.tier };
    }
    // hire: the highest Nest the stock pays for, keeping the Sugar a settlement needs, and the next building's Sugar
    // when its carbon is there
    const keep = reserve + (nx && nx.r.cost && !(nx.r.missing && nx.r.missing.C) ? nx.r.cost.sugar : 0);
    for (let t = 5; t >= 1; t--) {
      const h = hireOf(t, undefined, keep);
      if (h) return { text: tr('Hire: {unit} × {n}.', { n: h.n, unit: Txt.unit(h.u) }), btn: hireLabel(col, t, h.n), act: 'hire', tier: t, n: h.n, v: h.v };
    }
    // the next building of the growth plan (the good bot's core, tools/bot.js PLAN)
    if (nx && nx.r.ok) return { text: tr('Build the {b}: {what}', { b: bName(nx.key, nx.r.level), what: effect(col, nx.key, nx.r.level) }), btn: tr('Build'), act: 'build', key: nx.key };
    // (the Leader Incubator is a choice, not advice: a second Leader comes with no army and costs the settlers' Sugar)
    for (const k in BUILDINGS) {
      if (k !== 'incubator' && canBuild(col, k).ok) { const lvl = nextLevel(col, k); return { text: tr('Build the {b}: {what}', { b: bName(k, lvl), what: effect(col, k, lvl) }), btn: tr('Build'), act: 'build', key: k }; }
    }
    const sh = plan.list.find((e) => e.short.length);
    if (sh) {
      const a = sh.short[0], way = wayToAtom(a, col);
      const text = plan.list.filter((e) => e.short[0] === a).map(shortText).join(' ') + ' ' + Txt.why(way);
      return { text, btn: way.go ? goLabel(way.go) : null, go: way.go, atom: a, missing: { [a]: 1 } };
    }
    for (const k of core) {
      const r = canBuild(col, k);
      if (!col.b[k] && r.lock === 'find' && r.go) return { text: tr('Find the {mol} blueprint: it opens the {b}.', { mol: Txt.mol(BUILDINGS[k].opens.mol), b: Txt.building(k) }), btn: goLabel(r.go), go: r.go };
    }
    if (gt && gt.go) return goalOut(gt);
    return { text: tr('End the day: the colony makes its molecules overnight.'), btn: tr('End day'), act: 'endDay' };
  }

  // the growth of the capital after the chain (garden, factory, vault), before any creature: the Colony Centre 2, the
  // second garden, the Exchange, the second factory — the core of the good bot's plan (tools/bot.js PLAN, CORE); the
  // later buildings wait for the settlers (they come after hiring below). The first step not reached yet that is not
  // locked (by a blueprint or a level of the Colony Centre) → { key, r: canBuild } or null
  const GROWTH = [['centre', 2], ['garden', 2], ['exchange', 1], ['protein', 2]];
  function nextGrowth(col) {
    for (const [key, lvl] of GROWTH) {
      if ((col.b[key] || 0) >= lvl) continue;
      const r = canBuild(col, key);
      if (r.ok || r.missing || r.today) return { key, r };
    }
    return null;
  }

  function shortText(e) {
    const atoms = e.short.map((a) => Txt.atom(a)).join(' ');
    return e.made === 0 ? tr('{b} idle: no {atoms}.', { b: Txt.building(e.key), atoms }) :
      tr('{b} makes {n} of {cap}: short of {atoms}.', { b: Txt.building(e.key), n: e.made, cap: e.cap, atoms });
  }
  function hireLabel(col, t, n) { return n >= (col.avail[t] || 0) ? tr('Hire all ({n})', { n }) : tr('Hire {n}', { n }); }

  // tonight's processes: the stock plus the day's income (sim/processes.js planProcesses)
  function tonight() {
    const { inc } = dailyIncome();
    const after = Object.assign({}, G.stock);
    for (const a in inc) after[a] = (after[a] || 0) + inc[a];
    return { inc, plan: planProcesses(after) };
  }

  // session 12d: a colony's name — the capital, a town (a settlement with a Town Hall), a settlement
  const colName = (col) => (col.capital ? tr('Capital') : isTown(col) ? tr('Town') : tr('Settlement'));
  // session 15c (the owner's note 20): its own name (sim/colony.js colonyName, data/colonynames.js)
  const ownName = (col) => esc(tr(colonyName(col)));

  // ── session 15c (the owner's note 7): a building just built or raised is celebrated, not refused ──
  // (the owner: "right after building I see that the next level cannot be built"). For FRESH_MS after Build its card
  // opens with a glowing "★ Built!" / "★ Level 2!" line and what it does now, its tile in the town glows, and the next
  // level's refusal ("One building a day", a price short) waits: only a grey line says when it comes.
  const FRESH_MS = 6000;
  const freshOf = (col, key) => (fresh && fresh.col === col.id && fresh.key === key && Date.now() - fresh.t < FRESH_MS ? fresh : null);
  function celebrate(col, key, fr) {
    const what = BUILDINGS[key].tier ? '' : effect(col, key, fr.level);
    return '<div class="decide best builtNow" data-row="builtNow"><span class="burst" aria-hidden="true"></span><span class="lead ok"><b>★ ' +
      (fr.level > 1 ? tr('Level {n}!', { n: fr.level }) : tr('Built!')) + '</b>' + (what ? ' ' + what : '') + '</span></div>';
  }

  // ── the buildings of the town and their states ──
  const AREAS = [
    { id: 'res', title: 'Resources', keys: ['garden', 'meadow', 'ventBacteria', 'protein', 'genes', 'roots', 'peatBog', 'exchange'] },
    { id: 'ctr', title: 'Centre', keys: ['centre', 'incubator', 'wall'] },
    // (session 12d: the Town Hall stands beside the Nests it opens — the Centre of a settlement has no room for a third tile)
    { id: 'crt', title: 'Creatures', keys: ['nest1', 'nest2', 'nest3', 'nest4', 'nest5', 'townHall'] }
  ];
  // can this colony ever have the building (a spot in its picture)
  function hasSpot(col, key) {
    const B = BUILDINGS[key];
    if (key === 'centre') return true;
    if (col.capital ? B.onlySettlement : !settlementBuilds(col, key)) return false;
    // session 12d: the Town Hall from chapter 3 on, in one settlement only (the town there is keeps it)
    if (B.fromChapter && (G.chapter || 1) < B.fromChapter) return false;
    if (key === 'townHall' && towns().some((c) => c !== col)) return false;
    // session 11c: a building of another chapter's chemistry has no spot (the Meadow and Roots only in chapter 2), Roots
    // only in a land colony
    if (B.opens.mol && !bookMolecules().includes(B.opens.mol)) return false;
    if (B.land && !isLandColony(col)) return false;
    // session 12c: the Peat Bog only in a colony in the Coal Swamp
    if (B.biome && biomeAt(col.x, col.y) !== B.biome) return false;
    return !B.process || processFits(B.process, col);
  }
  // → { st: 'built' | 'can' | 'wait' | 'locked', lvl, r (canBuild), up (a next level can be built now) }
  function bState(col, key) {
    const lvl = key === 'centre' && !col.capital ? 1 : col.b[key] || 0, r = canBuild(col, key);
    if (lvl) return { st: 'built', lvl, r, up: r.ok };
    if (r.ok) return { st: 'can', lvl, r };
    if (r.today || r.missing) return { st: 'wait', lvl, r };
    return { st: 'locked', lvl, r };
  }
  // a short line under a building: what it makes tonight, how many wait in a Nest, its price, or what opens it
  function bInfo(col, key, s, plan) {
    const B = BUILDINGS[key];
    if (s.st === 'built') {
      if (key === 'centre') return '+' + (col.capital ? CENTRE_C[s.lvl - 1] : SETTLE_C) + '&nbsp;' + Txt.atom('C');
      if (B.process) {
        const e = plan.list.find((x) => x.col === col && x.key === key), P = PROCESSES[B.process];
        if (!e) return '<span class="grey">' + tr('idle') + '</span>';
        // session 11c: capped by the land colony's Water
        if (e.dry && !e.short.length) return '<span class="warn">+' + e.made + '&nbsp;' + Txt.molIcon(P.makes) + ' <span class="nowrap">' + tr('low {atoms}', { atoms: '💧' }) + '</span></span>';
        // short of an atom: the tile says which (its card has the way out), never a bare "+0"
        if (e.short.length) {
          const atoms = e.short.map((a) => Txt.atom(a)).join('');
          return '<span class="warn">+' + e.made + '&nbsp;' + Txt.molIcon(P.makes) + ' <span class="nowrap">' + (e.made ? tr('low {atoms}', { atoms }) : tr('no {atoms}', { atoms })) + '</span></span>';
        }
        return '+' + e.made + '&nbsp;' + Txt.molIcon(P.makes);
      }
      if (B.tier) return tr('{n} ready', { n: fmtStack(col.avail[B.tier] || 0) });
      if (key === 'exchange') return tr('Trade');
      if (key === 'incubator') return G.leaders.length >= LEADERS_MAX ? '<span class="grey">' + tr('{n} Leaders', { n: G.leaders.length }) + '</span>' : canHireLeader(col).ok ? '<span class="ok">' + tr('A Leader') + '</span>' : tr('A Leader');
      if (key === 'wall') return tr('+{n} Defence', { n: WALL_DEF });
      if (key === 'townHall') return tr('Nests 1–3');
      if (key === 'roots') return '+' + ROOTS_WATER[s.lvl - 1] + '&nbsp;💧';
      if (key === 'peatBog') return col.peatOff ? '<span class="grey">' + tr('paused') + '</span>' : '−' + PEAT_C[s.lvl - 1] + '&nbsp;' + Txt.atom('C');
      return '';
    }
    if (s.st === 'can' || s.st === 'wait') return costHtml(s.r.cost || buildCost(col, key));
    const r = s.r;
    // session 12h (the playtest): a blueprint found but not assembled yet says so ("Peat Bog / assemble Coal"), not
    // "needs a blueprint" while the mentor says "You have the Coal blueprint"
    if (r.lock === 'assemble' && r.params && r.params.mol && MOLECULES[r.params.mol]) return tr('assemble {mol}', { mol: tr(MOLECULES[r.params.mol].name) });
    if (r.lock === 'assemble' || r.lock === 'find') return tr('needs a blueprint');
    if (r.lock === 'centre') return tr('Centre {n}', { n: (r.params && r.params.n) || B.opens.centre || 2 });
    if (r.lock === 'source') return tr('needs limestone');
    return tr('not yet');
  }
  // the signs of the conditions a Nest's creature tolerates (owner's notes 2), the last line of its tile; '' for none
  function nestTol(t) {
    const x = nestUnit(t, nestV[t]), list = shownConds(tolOf(x.u, x.v));
    return list.length ? '<span class="tbTol" title="' + esc(tr('Tolerates: {list}', { list: list.map((c) => tr(CONDITIONS[c].name)).join(', ') })) + '">' + list.map((c) => CONDITIONS[c].icon).join('<wbr>') + '</span>' : '';
  }
  function bldBtn(col, key, plan) {
    const s = bState(col, key), B = BUILDINGS[key];
    const lvlBadge = s.st === 'built' && (B.levels.length > 1 || (key === 'centre' && col.capital) || B.tier) ? '<span class="lvl">' + (B.tier || s.lvl) + '</span>' : '';
    const plus = s.st === 'can' || s.up ? '<span class="plus">+</span>' : '';
    // (a Nest's tile under "Creatures": the creature's name, its level on the badge; its card says "Trilobite Nest")
    const name = key === 'centre' && !col.capital ? colName(col) : B.tier ? Txt.unit(nestUnitId(B.tier)) : Txt.building(key);
    const long = B.tier && name.length > 9 ? ' long' : '';
    return '<button class="bld st-' + s.st + (s.up ? ' up' : '') + (freshOf(col, key) ? ' fresh' : '') + '" data-act="card" data-key="' + key + '" data-row="b-' + key + '">' +
      bldPic(col, key, 40, s.st !== 'built') + lvlBadge + plus + '<span class="tbTxt"><span class="tbName' + long + '">' + Txt.syll(name) + '</span><span class="tbInfo">' + bInfo(col, key, s, plan) + '</span>' + (B.tier ? nestTol(B.tier) : '') + '</span></button>';
  }
  function scene(col, plan) {
    let html = '<div class="scene"><canvas class="sceneBg" data-scene="' + biomeAt(col.x, col.y) + '"></canvas>';
    for (const a of AREAS) {
      const keys = a.keys.filter((k) => hasSpot(col, k));
      if (!keys.length) continue;
      html += '<div class="area a-' + a.id + '"><h4>' + tr(a.title) + '</h4><div class="blds n' + keys.length + '">' + keys.map((k) => bldBtn(col, k, plan)).join('') + '</div></div>';
    }
    return html + '</div>';
  }

  // ── session 11c: Water on land ──
  // the way out of a Meadow short of Water: Roots (or their next level), or the water blueprint that opens them
  function dryWay(col) {
    const r = canBuild(col, 'roots');
    if (r.ok || r.missing || r.today) return { go: { kind: 'build', key: 'roots' }, text: col.b.roots ? tr('Raise the Roots.') : tr('Build Roots.') };
    if (r.lock && r.go) return { go: r.go, text: Txt.why(r) };
    return { go: null, text: Txt.why(r) };
  }
  // "Plant Meadow makes 2 of 4: short of Water. Build Roots." with its button
  function dryHtml(col, e) {
    const w = dryWay(col);
    return '<div class="decide best warn"><span class="lead warn">' + tr('{b} makes {n} of {cap}: short of Water.', { b: bName(e.key, col.b[e.key]), n: e.made, cap: e.full }) + ' ' + w.text + '</span>' + (w.go ? goBtn(w.go) : '') + '</div>';
  }
  // the Roots' card: what they give, the colony's Water part by part, the Meadow it feeds
  function rootsCard(col, plan) {
    const s = bState(col, 'roots'), w = colonyWater(col);
    let html = cardHead(col, 'roots', s.lvl ? '+' + ROOTS_WATER[s.lvl - 1] + ' 💧 ' + tr('a day') : effect(col, 'roots', 1));
    const e = plan.list.find((x) => x.col === col && x.dry);
    if (e) html += '<p class="warn">' + tr('{b} makes {n} of {cap}: short of Water.', { b: bName(e.key, col.b[e.key]), n: e.made, cap: e.full }) + '</p>';
    html += buildRow(col, 'roots');
    if (w) html += '<p class="grey">' + waterParts(col, w) + '</p>';
    html += '<p class="fact">' + tr('Roots and the fungus threads around them pull water out of the ground. Roots also break rock: that is how soil begins.') + '</p>';
    return html;
  }
  // ── session 12c: the Peat Bog (sim/air.js): its choice in one line, the switch, what it buried ──
  function peatCard(col) {
    const s = bState(col, 'peatBog'), lvl = s.lvl;
    let html = cardHead(col, 'peatBog', lvl ? (col.peatOff ? tr('Paused: the carbon stays in your stock.') : tr('Tonight: buries {n} C, +{o} % oxygen a week.', { n: PEAT_C[lvl - 1], o: fmtDec(bogO2Week(lvl), 1) })) : effect(col, 'peatBog', 1));
    if (lvl) {
      html += '<p class="lead">' + tr('Keep {n} C a day for molecules, or bury it: +{o} % oxygen a week.', { n: PEAT_C[lvl - 1], o: fmtDec(bogO2Week(lvl), 1) }) + '</p>';
      html += '<div class="decide' + (col.peatOff ? ' best' : '') + '"><span class="lead">' + (col.peatOff ? tr('The bog is paused.') : tr('The bog buries carbon every night.')) + '</span>' +
        '<button class="btn' + (col.peatOff ? ' primary' : '') + '" data-act="bog" data-off="' + (col.peatOff ? 0 : 1) + '">' + (col.peatOff ? tr('Bury again') : tr('Pause')) + '</button></div>';
      html += '<p class="grey">' + tr('Buried here so far: {n} C. Oxygen now: {o} %.', { n: col.buried || 0, o: fmtDec(G.o2, 1) }) + '</p>';
    }
    html += buildRow(col, 'peatBog');
    html += '<p class="fact">' + tr('Dead plants fall into the swamp water and do not rot: they pile up as peat. The oxygen the plants made stays in the air. Pressed for millions of years, peat becomes coal.') + '</p>';
    html += '<p class="grey">' + tr('When the swamp dries, the bog becomes a Coal Seam: +{n} C a day for each of its levels.', { n: COAL_SEAM_C }) + '</p>';
    if (G.o2 >= FIRE_WARN_O2) html += '<p class="warn">🔥 ' + tr('From {n} % oxygen fires come: pause the bog to stay below it.', { n: FIRE_RISK_O2 }) + '</p>';
    return html;
  }

  // "Water 8 a day: First Forest 4, water near +4"
  // (session 13c: with the monsoon the biome's part names the week, the root-web fungus is a part, and next week's
  // Water follows — the colony card's two Water numbers, spec/chapter4.md › 7.2)
  function waterParts(col, w) {
    const parts = [w.weather ? tr('{biome} {n} ({week})', { biome: Txt.biome(biomeAt(col.x, col.y)), n: w.biome, week: WaterUI.weekWord(w.weather) }) : tr('{biome} {n}', { biome: Txt.biome(biomeAt(col.x, col.y)), n: w.biome })];
    if (w.near) parts.push(tr('water near +{n}', { n: w.near }));
    if (w.roots) parts.push(tr('Roots +{n}', { n: w.roots }));
    if (w.fungus) parts.push(tr('root fungi +{n}', { n: w.fungus }));
    let t = tr('Water {n} a day: {parts}.', { n: w.n, parts: parts.join(', ') });
    const nx = w.weather ? colonyWater(col, weekOf(G.day) + 1) : null;
    if (nx) t += ' ' + tr('Next week: {n} a day ({week}).', { n: nx.n, week: WaterUI.weekWord(nx.weather) });
    return t;
  }

  // ── the garrison and the visiting Leader ──
  function visitor(col) { return leadersIn(col)[0] || null; }
  function rowsHtml(col) {
    const l = visitor(col), at = col.id, cond = col.capital ? null : condAt(col.x, col.y);
    const armyOf = (side) => (side === 'army' ? (l ? l.army : []) : col.garrison);
    // (session 15b: the strength bars of both rows against the strongest stack of the two)
    const max = Troops.maxStrength(col.garrison, l ? l.army : []);
    let html = '<div class="tRows">';
    html += '<div class="tWho">' + domePic(col, 34) + '<span><b>' + tr('Garrison') + '</b><small>' + (col.capital ? tr('stays in the colony') : tr('keeps at least {n}', { n: SETTLE_MIN })) + '</small></span></div>';
    html += l ? Troops.row(at, 'garrison', col.garrison, { cond, max }) : '<div class="slots">' + col.garrison.map((s) => '<span class="slot ro">' + Troops.unitPic(s.u, 34) + '<b>' + fmtStack(s.n) + '</b>' + Troops.marks(s, max) + '</span>').join('') + (col.garrison.length ? '' : '<span class="grey slotNote">' + tr('Nobody yet.') + '</span>') + '</div>';
    // the hint and Split beside the rows (only with a Leader in the town: without one the line under the garrison takes its
    // place, so the rows keep their two lines and the picture its height)
    if (l) html += '<div class="tActs" data-row="troops">' + Troops.hint(at, armyOf) + '</div>';
    if (l) {
      html += '<button class="tWho lead" data-act="leaderCard">' + pic((c, s) => Art.leader(G.kingdom, c, s / 2, s / 2 + 2, s * 0.95, { who: Art.leaderWho(l) }), 34) + '<span><b>' + esc(tr(l.name)) + '</b><small>' + tr('visiting') + '</small></span></button>';
      html += Troops.row(at, 'army', l.army, { cond, max });
    } else {
      const sel = selLeader();
      html += '<div class="tWho">' + pic((c, s) => Art.leader(G.kingdom, c, s / 2, s / 2 + 2, s * 0.95), 34).replace('class="pic"', 'class="pic off"') + '<span><b>' + tr('No Leader') + '</b><small>' + tr('in the colony') + '</small></span></div>';
      html += '<div class="slots empty"><span class="grey">' + tr('A Leader comes in by swimming onto the colony on the map.') + '</span>' +
        (sel ? goBtn({ kind: 'tile', x: col.x, y: col.y }, tr('Bring {name} here', { name: esc(tr(sel.name)) })) : '') + '</div>';
    }
    return html + '</div>';
  }
  function troopActions(col) {
    const at = col.id, l = () => visitor(col);
    const armyOf = (side) => (side === 'army' ? (l() ? l().army : []) : col.garrison);
    const move = (from, to, n) => (l() ? moveTroops(col, l(), from, to, n) : { ok: false, why: 'A Leader must stand in the colony.' });
    // (session 15b: Info returns to the town; its card dismisses from the visiting Leader's army or the garrison)
    return Troops.actions(at, armyOf, move, () => { Save.save(); HUD.update(); UI.refresh(); }, (side) => side === 'army',
      { back: { name: 'colony', data: { col } }, ownerOf: (side) => (side === 'army' ? l() : col) });
  }

  // ── a building's card ──
  function cardHead(col, key, sub) {
    const s = bState(col, key);
    const name = key === 'centre' && !col.capital ? colName(col) : bName(key, s.lvl);
    // (session 11h: a building not built yet says what it does once, in its Build row, not also under its name)
    if (sub && !col.b[key] && key !== 'centre' && sub === effect(col, key, 1)) sub = '';
    const fr = freshOf(col, key);
    return '<div class="cHead' + (fr ? ' fresh' : '') + '"><button class="btn small back" data-act="town">← ' + tr('Colony') + '</button>' + bldPic(col, key, 48, s.st !== 'built') +
      '<div><h2>' + name + '</h2>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div></div>' + (fr ? celebrate(col, key, fr) : '');
  }
  // the build (or the next level) row: the price and Build, or why not and the way out
  function buildRow(col, key) {
    const B = BUILDINGS[key], r = canBuild(col, key), lvl = nextLevel(col, key);
    if (r.top) return topRow(col, r);
    const what = (col.b[key] ? tr('Level {n}', { n: lvl }) + ': ' : '') + effect(col, key, lvl);
    // session 15c: just built — the next level only as a grey line (tomorrow, or what it needs), never a red refusal
    if (!r.ok && freshOf(col, key)) return r.today ? '<p class="grey">' + tr('Level {n}: tomorrow at the earliest.', { n: lvl }) + '</p>' : '<p class="grey">' + tr('Level {n}', { n: lvl }) + ': ' + Txt.why(r) + '</p>';
    if (r.ok) return '<div class="decide best"><span class="lead">' + what + '</span><span class="cost">' + costHtml(r.cost) + '</span><button class="btn primary" data-act="build" data-key="' + key + '">' + (col.b[key] ? tr('Raise to level {n}', { n: lvl }) : tr('Build')) + '</button></div>';
    const cost = buildCost(col, key);
    return '<div class="decide"><span class="lead">' + what + (cost && B.levels.length && !r.missing ? ' · ' + costHtml(cost) : '') + '</span></div><p class="warn">' + Txt.why(r) + '</p>' + (r.go ? '<div class="decide">' + goBtns(r) + '</div>' : '');
  }

  // session 15c (the owner's note 4): the top level — a settlement's says so, and (chapter 3 on) the way to a town
  function topRow(col, r) {
    if (!r.settlementTop) return '<p class="grey">' + tr('Top level.') + '</p>';
    let html = '<p class="grey">' + tr('Top level for a settlement.') + '</p>';
    if (hasSpot(col, 'townHall')) html += '<div class="decide"><span class="grey">' + tr('A Town Hall makes it a town: then its buildings rise with the capital\'s Colony Centre.') + '</span>' + goBtn({ kind: 'colony', id: col.id, card: 'townHall' }) + '</div>';
    return html;
  }

  function processCard(col, key, plan) {
    const B = BUILDINGS[key], P = PROCESSES[B.process], lvl = col.b[key] || 0;
    const e = plan.list.find((x) => x.col === col && x.key === key);
    let html = cardHead(col, key, lvl ? tr('Tonight: +{n} {mol}', { n: e ? e.made : 0, mol: Txt.molName(P.makes) }) : effect(col, key, 1));
    if (lvl && e && e.short.length) {
      const way = wayToAtom(e.short[0], col);
      html += '<div class="decide best warn"><span class="lead warn">' + shortText(e) + ' ' + Txt.why(way) + '</span>' + goBtns({ go: way.go, missing: { [e.short[0]]: 1 } }) + '</div>';
    } else if (lvl && e && e.dry) html += dryHtml(col, e);
    html += buildRow(col, key);
    // session 11e: after a pulse that makes the water murky the Algae Garden makes less (sim/habitat.js gardenMult)
    // (session 12e: chapter 3's dried swamp stops its gardens, the share 0 of its biome: the card's realm line above says
    // it with its way out, the Plant Meadow, so only a share between 0 and 1 is said here)
    const gm = lvl && P.realm === 'water' ? gardenMult(biomeAt(col.x, col.y)) : 1;
    if (gm > 0 && gm < 1) html += '<p class="warn">' + tr('The water is murky and poor in oxygen: the Algae Gardens make half now. Plants on land carry on.') + '</p>';
    html += '<h3>' + tr(P.name) + '</h3><p>' + Txt.reaction(B.process) + '</p>';
    if (lvl) html += '<p class="grey">' + tr('Makes up to {n} a day; takes {atoms} for each.', { n: e ? (e.full || e.cap) : processCap(col, key), atoms: Txt.atoms(P.from) }) + '</p>';
    // session 11c: the Water of a land colony, part by part
    const w = P.water ? colonyWater(col) : null;
    if (w) html += '<p class="grey">' + waterParts(col, w) + '</p>';
    if (P.water) html += '<p class="fact">' + tr('Plants on land take water from the ground: each Sugar needs 1 Water. In the sea the water is free.') + '</p>';
    return html;
  }

  function nestCard(col, key) {
    const t = BUILDINGS[key].tier, built = !!col.b[key];
    const units = nestUnits(t);
    if (!units.some((x) => x.v === nestV[t])) nestV[t] = units[0].v;
    const { u, v } = nestUnit(t, nestV[t]), U = UNITS[u], have = col.avail[t] || 0;
    let html = cardHead(col, key, (v ? Txt.stack({ u, v }) + ' · ' : '') + tr('Level {n}', { n: t }) + (built ? ' · ' + tr('+{n} a week', { n: nestGrowth(col, t) }) : ''));
    if (!built) return html + buildRow(col, key) + statsLine(u, v);
    if (units.length > 1) {
      html += '<div class="trade">' + units.map((x) => '<button class="pickBtn" data-act="nestV" data-v="' + x.v + '" aria-pressed="' + (x.v === nestV[t]) + '">' + Txt.stack(x) + '</button>').join('') + '</div>';
    }
    // the slider starts where the Sugar to start a settlement stays (while life is short of K biomes; session 8b); Max
    // goes past it, and the line below says so
    // (session 12h, the playtest: a count of 0 kept from a day with no Protein stayed 0 when Protein came — "Hire 0", a
    // button that did nothing, for 5 days; the count is kept for the day only, and never while nothing can be hired)
    const max = maxHire(col, t, v), k = col.id + ':' + t + ':' + v + ':' + G.day, { keepS, safe } = hireSafe(col, t, v);
    const n = Math.max(0, Math.min(max, hireN[k] === undefined ? safe : hireN[k]));
    if (max > 0) hireN[k] = n;
    const r = canHire(col, t, Math.max(1, n), v, hireTo || undefined);
    html += '<div class="hireBox">' + Troops.unitPic(u, 56) + '<div class="hMain">';
    html += '<div class="hTop"><span>' + tr('In the Nest: {n}', { n: have }) + '</span><span>' + tr('each {cost}', { cost: costHtml(unitPrice(u)) }) + '</span></div>';
    if (max > 0) {
      html += '<div class="hRow"><button class="btn small" data-act="hDec" aria-label="−1">−</button><input type="range" class="hireRange" min="0" max="' + max + '" value="' + n + '" aria-label="' + tr('How many') + '">' +
        '<button class="btn small" data-act="hInc" aria-label="+1">+</button><button class="btn small" data-act="hMax">' + tr('Max') + '</button></div>';
      html += '<div class="hTop"><span>' + tr('Hire') + ' <b data-hire-n>' + n + '</b></span><span data-hire-cost>' + costHtml(unitCost(u, n)) + '</span></div>';
    }
    html += '</div></div>';
    // the Sugar the Algae Garden needs is kept (sim/colony.js sugarFloor): said where the slider stops short
    const fl = sugarFloor();
    if (fl && max < Math.min(have, Math.floor(G.stock.protein / unitPrice(u).protein), Math.floor(G.stock.sugar / unitPrice(u).sugar))) html += '<p class="warn">' + tr('Keep {n} Sugar for the Algae Garden: without it no new Sugar comes.', { n: fl }) + '</p>';
    // where they go: the visiting Leader's army (if it has room) or the garrison
    const l = visitor(col);
    if (l) {
      const tgt = hireTo ? { garrison: true } : hireTarget(col, u, v), toL = !!(tgt && tgt.leader);
      html += '<div class="trade"><span class="grey">' + tr('They go to') + '</span><button class="pickBtn" data-act="hireTo" data-to="army" aria-pressed="' + !!toL + '">' + tr('{name}\'s army', { name: esc(tr(l.name)) }) + '</button>' +
        '<button class="pickBtn" data-act="hireTo" data-to="garrison" aria-pressed="' + !toL + '">' + tr('the garrison') + '</button></div>';
    } else html += '<p class="grey">' + tr('They go to the garrison: no Leader in the colony.') + '</p>';
    if (max > 0 && safe < max) html += '<p class="' + (n > safe ? 'warn' : 'grey') + '">' + tr('Max keeps {n} Sugar to start a settlement; tap Max again to spend it too.', { n: keepS }) + '</p>';
    if (r.ok && max > 0) html += '<div class="decide"><button class="btn primary" data-act="hire" data-tier="' + t + '" data-n="' + n + '"' + (v ? ' data-v="' + v + '"' : '') + (n < 1 ? ' disabled' : '') + '>' + tr('Hire {n}', { n: '<span data-hire-n>' + n + '</span>' }) + '</button>' + evoBtn(t) + '</div>';
    // (session 9a: never End day where Hire just was — a double tap ended the day; End day stays on the map's tools)
    else if (!(r.floor && fl)) html += '<p class="' + (r.o2 ? 'warn' : 'grey') + '">' + Txt.why(r) + '</p><div class="decide">' + goBtns(r, { noEnd: true }) + evoBtn(t) + '</div>';
    else html += '<div class="decide">' + goBtns(r, { label: Txt.building('garden') }) + evoBtn(t) + '</div>';
    if (evoLater(t)) html += '<p class="grey">' + Txt.why(canEvolve(t, 'env')) + '</p>';
    // session 12b: Flora's Nests photosynthesise (KINGDOMS.flora.trait.nestSugar)
    const ns = KINGDOMS[G.kingdom].trait.nestSugar;
    // (session 14c: × the planet's Light, sim/light.js)
    if (ns) html += '<p class="' + (lightMult() < 1 ? 'warn' : 'ok') + '">' + tr('Photosynthesis: this Nest makes +{n} Sugar a day.', { n: Math.round(ns * lightMult()) }) + (lightMult() < 1 ? ' ' + tr('Light {n} %.', { n: lightNow() }) : '') + '</p>';
    // session 14c: the creature's survival line in the dark (ui/light.js)
    if (typeof LightUI !== 'undefined') html += LightUI.darkLine(u, v);
    html += statsLine(u, v) + Txt.traits(u).map((x) => '<p>' + x + '</p>').join('') + '<p class="fact">' + tr(U.fact) + '</p>';   // session 11d: Txt.traits
    return html;
  }
  // the most a Nest hires and still keeps the Sugar to start a settlement (while life is short of K biomes; session 8b)
  // → { keepS, safe }; Max stops there first, a second Max spends the reserve too (session 9a)
  function hireSafe(col, t, v) {
    const P = unitPrice(nestUnit(t, v).u), sc = survivalCount(), max = maxHire(col, t, v);
    // (session 12h, the playtest: the slider kept 10 Sugar "to start a settlement" back from the very creatures the goal
    // line asked to hire — the home's creatures of dry land, the land settlers — and showed a dead "Hire 0"; a Nest the
    // goal line's step hires from keeps nothing back)
    const gt = G.chapter >= 2 && col.capital && typeof Mentor !== 'undefined' ? Mentor.tutTarget() : null;
    const goalHire = !!(gt && gt.act && gt.act.hire === t && (!gt.act.v || gt.act.v === v));
    const keepS = col.capital && sc.will < sc.needed && !goalHire ? SETTLE_SUGAR : 0;
    return { keepS, safe: Math.max(0, Math.min(max, Math.floor((G.stock.sugar - keepS + 1e-9) / P.sugar))) };
  }
  // a creature's numbers in one line: Attack, Defence, Damage, Health, Speed, shots, what it tolerates
  function statsLine(u, v) {
    const n = { att: UNITS[u].att, def: UNITS[u].def, hp: UNITS[u].hp, speed: UNITS[u].speed };
    const A = v && UNITS[u].variants ? ADAPTATIONS[UNITS[u].variants[v]] : null;
    if (A) { n.def += A.def || 0; n.speed += A.speed || 0; }
    const U = UNITS[u], tol = shownConds(tolOf(u, v));
    // session 11b: in a chapter with both realms the realm comes first, as an icon and a word
    return '<p class="stats">' + (twoRealms() ? '<span><b>' + Txt.realm(unitRealmKey(u)) + '</b></span>' : '') + [[tr('Attack'), U.att], [tr('Defence'), n.def], [tr('Damage'), U.dmg[0] + '–' + U.dmg[1]], [tr('Health'), U.hp], [tr('Speed'), n.speed]]
      .map(([k, x]) => '<span>' + k + ' <b>' + x + '</b></span>').join('') +
      (U.shots ? '<span><b>' + tr('Shoots: {n} shots', { n: U.shots }) + '</b></span>' : '') +
      // (session 15b, owner's note 11: the conditions in words, and a fold with the signs of this map — ui/creature.js)
      (tol.length && typeof CreatureUI === 'undefined' ? '<span>' + tr('Tolerates') + ' <b>' + Txt.cond(tol) + '</b></span>' : '') +
      Txt.darkChip(u) + '</p>' + (typeof CreatureUI !== 'undefined' ? CreatureUI.tolHelp(u, v) : '');   // session 14b: why it lives in 🌑 Dark, in a chapter that has the dark
  }
  // the Evolution button of a Nest (a 🎲 on it while the mutation of the week is this tier's), nothing once both
  // variants are open or the developed form belongs to a later era
  function evoBtn(t) {
    if (evoLater(t) || evoOpened(t).length === 2) return '';
    const mut = G.mutation && G.mutation.tier === t && isMutation(t, G.mutation.kind);
    return '<button class="btn small evo' + (mut ? ' mut' : '') + '" data-act="evolve" data-tier="' + t + '">' + (mut ? '🎲' : '🧬') + ' ' + tr('Evolution') + '</button>';
  }

  // the Colony Centre: the Build hall — every building of the colony in its state, its own next level first
  function hallCard(col, plan) {
    const s = bState(col, 'centre');
    const sub = (col.capital ? tr('+{n} C a day', { n: CENTRE_C[s.lvl - 1] }) : tr('+{n} C a day', { n: SETTLE_C })) + ' · ' +
      (col.builtDay === G.day ? tr('built today: the next one tomorrow') : tr('one building a day'));
    let html = cardHead(col, 'centre', sub);
    if (!col.capital) html += settlementTop(col, plan) + (isTown(col) ? '' : topRow(col, { settlementTop: true }));
    else html += buildRow(col, 'centre');
    html += '<div class="hall">';
    for (const a of AREAS) {
      const keys = a.keys.filter((k) => hasSpot(col, k) && k !== 'centre');
      if (!keys.length) continue;
      html += '<h3>' + tr(a.title) + '</h3><div class="hallGrid">';
      for (const k of keys) {
        const st = bState(col, k), r = st.r;
        let line;
        if (st.st === 'built') line = st.up ? '<span class="ok">' + tr('Raise to level {n}', { n: st.lvl + 1 }) + ': ' + costHtml(r.cost) + '</span>' : '<span class="ok">✓ ' + (BUILDINGS[k].levels.length > 1 ? tr('Level {n}', { n: st.lvl }) : tr('built')) + '</span>';
        else if (st.st === 'can') line = '<span class="ok">' + tr('Build') + ': ' + costHtml(r.cost) + '</span>';
        else if (st.st === 'wait') line = r.today ? tr('tomorrow') : tr('short of {missing}', { missing: costHtml(r.missing) });
        else line = Txt.why(r);
        html += '<button class="hallCell st-' + st.st + (st.up ? ' up' : '') + '" data-act="card" data-key="' + k + '">' + bldPic(col, k, 36, st.st !== 'built') +
          '<span class="tbTxt"><b>' + bName(k, st.lvl) + '</b><small>' + line + '</small>' + (BUILDINGS[k].tier ? nestTol(BUILDINGS[k].tier) : '') + '</span></button>';
      }
      html += '</div>';
    }
    html += '</div>';
    // session 11e: only where the capital's biome vanishes (chapter 1); in chapter 2 the capital lives on with the right garrison
    if (col.capital && !G.after && threatOf(biomeAt(col.x, col.y)) === 'red') html += '<p class="warn">' + tr('The capital stands in the Warm Shallows: they will vanish in the {cat}. Spread out!', { cat: catLow(tr(chapterData().cat.name)) }) + '</p>';
    else if (col.capital && !G.after && capitalCounts()) {
      const f = colonyFate(col);
      html += '<p class="' + (f.survives ? 'ok' : 'warn') + '">' + tr('After the {cat} the capital lives on only with {n} creatures that live in {c} in its garrison: now {m}.', { cat: catLow(tr(chapterData().cat.name)), n: SETTLE_MIN, c: Txt.cond(f.cond), m: f.n }) + '</p>';
    }
    return html;
  }

  // ── the Metabolism Exchange ──
  function exchangeCard(col) {
    let html = cardHead(col, 'exchange', tr('Trades atoms and molecules at a worse rate.'));
    if (!col.b.exchange) return html + buildRow(col, 'exchange');
    const name = (k) => ATOMS[k] ? Txt.atom(k) : Txt.molName(k);
    const chips = (side) => TRADE_GOODS.map((k) => '<button class="pickBtn" data-act="pick" data-side="' + side + '" data-k="' + k + '" aria-pressed="' + (pick[side] === k) + '">' + name(k) + '</button>').join('');
    html += '<div class="trade" data-row="exchange"><span class="grey">' + tr('Give') + '</span>' + chips('give') + '</div>' +
      '<div class="trade"><span class="grey">' + tr('Get') + '</span>' + chips('get') + '</div>';
    if (pick.give === pick.get) return html + '<p class="grey">' + tr('Pick two different goods.') + '</p>';
    const lot = tradeLot(pick.give, pick.get), max = maxLots(pick.give, pick.get), tw = tradeWarn(pick.give, pick.get);
    // a trade that loses much (session 8b): said before it, and only one lot a tap
    if (tw) html += '<p class="' + (tw.soft ? 'grey' : 'warn') + '">' + Txt.why(tw) + '</p>';
    html += '<div class="decide">';
    // one lot, about TRADE_STEP of the goods (always there: off with what is short while the stock cannot pay it), all
    const ten = Math.ceil(TRADE_STEP / lot.get), t10 = canTrade(col, pick.give, pick.get, ten);
    const btn = (n, off) => '<button class="btn" data-act="trade" data-lots="' + n + '"' + (off ? ' disabled' : '') + '>' + tr('Get {get} for {give}', { get: costHtml({ [pick.get]: lot.get * n }), give: costHtml({ [pick.give]: lot.give * n }) }) + '</button>';
    if (ten > 1) html += btn(1, max < 1);
    html += btn(ten, !t10.ok);
    if (max > 1 && max !== ten && !(tw && !tw.soft)) html += btn(max);
    if (!t10.ok) html += '<span class="grey">' + Txt.why(max < 1 ? canTrade(col, pick.give, pick.get, 1) : t10) + '</span>';
    html += '</div><p class="fact">' + tr('Worse than your own processes: a fallback when something is short.') + '</p>';
    return html;
  }

  // ── the Leader Incubator ──
  function incubatorCard(col) {
    let html = cardHead(col, 'incubator', tr('Hatches a second Leader.'));
    if (!col.b.incubator) return html + buildRow(col, 'incubator') +
      // (owner's notes 2: the Leader's own price said before the Incubator takes the Sugar, so both can be paid in one day)
      '<p class="grey">' + tr('The Leader can hatch the same day, for {cost} more.', { cost: costHtml(LEADER_HIRE) }) + '</p>';
    const r = canHireLeader(col);
    html += '<div class="decide' + (r.ok ? ' best' : '') + '">' + (r.ok ? '<span class="cost">' + costHtml(r.cost) + '</span><button class="btn primary" data-act="leader">' + tr('Hatch a second Leader') + '</button>'
      : '<span class="grey">' + Txt.why(r) + '</span>' + goBtns(r)) + '</div>';
    // session 11h: once it has hatched, where the new Leader is and how it gets an army (the playtest: a child was stuck)
    const fresh = G.leaders.find((x) => x !== G.leaders[0] && !x.army.some((s) => s.n > 0));
    if (fresh && !r.ok) html += '<p class="ok">' + tr('{name} has hatched next to the capital, with no army yet. Walk it into the capital, then tap a stack of the garrison to give it creatures.', { name: esc(tr(fresh.name)) }) + '</p>';
    else if (r.ok) html += '<p class="grey">' + tr('A new Leader hatches with no army: hire creatures for it here.') + '</p>';
    return html;
  }

  // ── the Shell Wall (session 8a, the Fort of HMM3): what it does in a raid, the fact, Build ──
  function wallCard(col) {
    let html = cardHead(col, 'wall', tr('The defence of a settlement'));
    if (!col.b.wall) html += buildRow(col, 'wall');
    else html += '<p class="ok">' + tr('Built: a hunter that attacks this settlement meets creatures with +{n} Defence.', { n: WALL_DEF }) + '</p>';
    html += '<p class="fact">' + tr('Shells are calcium carbonate, CaCO₃: the same stuff as limestone and chalk. Sea animals build them from the carbon and calcium in the water.') + '</p>';
    return html;
  }

  // session 12d: the Town Hall's card — what a town is, the build row (its refusal and way out), the town's Nests once built
  function townHallCard(col) {
    let html = cardHead(col, 'townHall', tr('A second home'));
    if (!isTown(col)) html += buildRow(col, 'townHall');
    else {
      html += '<p class="ok">' + tr('Built: this settlement is a town. Its Nests 1–3 grow as fast as the capital\'s.') + '</p>';
      const next = [1, 2, 3].map((t) => 'nest' + t).find((k) => !col.b[k]);
      if (next) html += '<div class="decide best"><span class="lead">' + tr('Next: the {b} of the town.', { b: Txt.building(next) }) + '</span><button class="btn primary" data-act="card" data-key="' + next + '">' + tr('Open') + '</button></div>';
    }
    html += '<p class="grey">' + tr('Level 4 and 5 creatures and new Leaders hatch only in the capital.') + '</p>';
    // (session 13h: chapter 4's own fact — the playtest read chapter 3's swamp under a desert town)
    html += '<p class="fact">' + (G.chapter === 4 ? tr('At the end of the Triassic, lava poured out where Pangaea split apart. Life lived on far from the cracks: in the deserts, the polar forests and the cold seas. A town far from the rift is the same idea.')
      : tr('When the swamp dried, the animals that lived on in drier places were the ones that could lay eggs or seeds on dry ground. A second home far from the swamp is the same idea.')) + '</p>';
    return html;
  }

  // ── the colonies: the capital and the settlements (the town list of HMM3) ──
  // session 15c (the owner's note 20): tabs — Overview (small tiles side by side, the most colonies on a screen), Economy
  // (what each colony brings a day after its own processes), Garrisons (its creatures), Hiring (the creatures its Nests
  // have ready and how many hatch a week); each its name, kind and biome. The tab picked stays for the next opening
  function listCard(col) {
    return '<div class="cHead"><button class="btn small back" data-act="town">← ' + tr('Colony') + '</button><div><h2>' + tr('Your colonies') + '</h2></div></div>' + listBody(col);
  }
  // the goal line's step while the Town button glows for it: with several colonies the button opens this list, so the list
  // says why it glowed, with the button that leads to the step (ui/mentor.js townStep)
  function goalLine() {
    const t = typeof Mentor !== 'undefined' ? Mentor.townStep() : null;
    return t ? '<div class="decide best"><span class="lead">' + t.text + '</span><button class="btn primary goalGlow" data-act="goalGo">' + tr('Show') + '</button></div>' : '';
  }
  const goalGo = () => { const t = Mentor.townStep(); if (t && t.go) t.go(); };
  function listBody(col) {
    const tabs = [['over', 'Overview'], ['eco', 'Economy'], ['gar', 'Garrisons'], ['troops', 'Hiring']], over = listTab === 'over';
    let html = goalLine() + '<div class="trade colTabs" role="group">' + tabs.map(([k, t]) => '<button class="pickBtn" data-act="ltab" data-t="' + k + '" aria-pressed="' + (listTab === k) + '">' + tr(t) + '</button>').join('') + '</div><div class="colList' + (over ? ' tiles' : '') + '">';
    const flows = over ? null : dayFlows();
    for (const c of G.colonies) {
      const l = leadersIn(c)[0];
      html += '<button class="hallCell colRow' + (c === col ? ' st-built' : '') + '" data-act="col" data-id="' + c.id + '" data-row="col-' + c.id + '">' + domePic(c, 36) + '<span class="tbTxt"><b>' + ownName(c) + '</b><small>' +
        colName(c) + ' · ' + Txt.biome(biomeAt(c.x, c.y)) + (l ? ' · ' + esc(tr(l.name)) : '') + '</small></span>' + (over ? '' : '<span class="colInfo">' + listInfo(c, flows) + '</span>') + '</button>';
    }
    return html + '</div>' + (over ? '' : '<p class="grey">' + tr({ eco: 'A day: what the colony gets, minus what its buildings use at night.', gar: 'The creatures that guard each colony.', troops: 'Creatures waiting in the Nests now, and how many more hatch each week.' }[listTab]) + '</p>');
  }
  function listInfo(c, flows) {
    if (listTab === 'eco') {
      const net = colonyFlows(c, flows), keys = ['C', 'N', 'P', 'sugar', 'protein', 'dna'].filter((k) => net[k]);
      if (!keys.length) return '<span class="grey">' + tr('nothing yet') + '</span>';
      return keys.map((k) => '<span class="nowrap ' + (net[k] > 0 ? 'ok' : 'warn') + '">' + (ATOMS[k] ? Txt.atom(k) : Txt.molIcon(k)) + (net[k] > 0 ? '+' : '−') + fmtNum(Math.abs(net[k])) + '</span>').join(' ');
    }
    if (listTab === 'gar') {
      const st = c.garrison.filter((s) => s.n > 0);
      if (!st.length) return '<span class="grey">' + tr('Nobody yet.') + '</span>';
      return st.slice(0, 4).map((s) => '<span class="nowrap cu">' + Troops.unitPic(s.u, 26) + '<b>' + fmtStack(s.n) + '</b></span>').join('') + (st.length > 4 ? '<span class="grey">+' + (st.length - 4) + '</span>' : '');
    }
    const nests = [1, 2, 3, 4, 5].filter((t) => c.b['nest' + t]);
    if (!nests.length) return '<span class="grey">' + tr('no Nests') + '</span>';
    return nests.map((t) => '<span class="nowrap cu">' + Troops.unitPic(nestUnitId(t), 26) + '<b' + (c.avail[t] ? '' : ' class="grey"') + '>' + (c.avail[t] || 0) + '</b>&nbsp;<small>' + tr('+{n} a week', { n: nestGrowth(c, t) }) + '</small>' + nestTol(t) + '</span>').join('');
  }

  // ── a settlement: will it live through the catastrophe (its advice line) ──
  function settlementTop(col, plan) {
    const f = colonyFate(col), cat = catLow(tr(chapterData().cat.name));
    if (G.after) return '<div class="decide best"><span class="lead">' + tr('{n} creatures live here.', { n: f.n }) + '</span></div>';
    // session 11c: its life is safe and its Meadow is short of Water: that is the line
    const dry = f.survives && plan && plan.list.find((x) => x.col === col && x.dry);
    if (dry) return dryHtml(col, dry);
    if (f.survives) return '<div class="decide best"><span class="lead ok">✓ ' + tr('Will live through the {cat}: {n} creatures can live in {c}.', { cat, n: f.n, c: Txt.cond(f.cond) }) + '</span></div>';
    if (f.cond === null && chapterData().cat.deadPassable) return '<div class="decide best warn"><span class="lead warn">' + tr('The {biome} dies on day {d} ({cat}): nothing can live there after it. Settle a biome that stays too.', { biome: Txt.biome(f.biome), d: Txt.deathPulse(f.biome).day, cat: tr(Txt.deathPulse(f.biome).name) }) + '</span>' + goBtn({ kind: 'survival' }, tr('Will survive')) + '</div>';
    if (f.cond === null) return '<div class="decide best warn"><span class="lead warn">' + tr('The {biome} vanishes in the {cat}: nobody survives here. Settle a biome that stays too.', { biome: Txt.biome(f.biome), cat }) + '</span>' + goBtn({ kind: 'survival' }, tr('Will survive')) + '</div>';
    const w = wayToLive(f.cond);
    return '<div class="decide best warn"><span class="lead warn">' + tr('Will not live through the {cat}: the {biome} becomes {c}, and only {n} of the {m} needed creatures here tolerate it.', { cat, biome: Txt.biome(f.biome), c: Txt.cond(f.cond), n: f.n, m: SETTLE_MIN }) + '</span>' +
      (w ? goBtn(w.kind === 'evolve' ? { kind: 'evolve', tier: w.tier } : { kind: 'build', key: 'nest' + w.tier }, w.kind === 'evolve' ? tr('Evolution') : tr('Hire {unit}', { unit: Txt.stack({ u: w.u, v: w.v }) })) : '') + '</div>';
  }

  // the top strip: name, biome, the stock
  function topStrip(col) {
    const mols = Object.keys(STOCK_MOLECULES).filter((k) => HUD.molMatters(k));
    const stock = STOCK_ATOMS.map((a) => '<span class="st">' + Txt.atom(a) + '<b>' + fmtNum(G.stock[a]) + '</b></span>').join('') +
      mols.map((k) => '<span class="st"><span class="ico">' + Txt.molIcon(k) + '</span><b>' + fmtNum(G.stock[k]) + '</b></span>').join('') +
      '<span class="st"><b>O<sub>2</sub>&nbsp;' + fmtDec(G.o2) + '&nbsp;%</b></span>';
    // session 11c: a land colony's Water a day
    const w = colonyWater(col);
    // (session 13c: and next week's, when the monsoon changes it: "💧 6 → 2")
    const nx = w && w.weather ? colonyWater(col, weekOf(G.day) + 1) : null;
    const water = w ? '<span class="st" title="' + esc(tr('Water a day')) + '"><span class="ico">💧</span><b>' + w.n + '</b>' +
      (nx && nx.n !== w.n ? '<small class="' + (nx.n < w.n ? 'down' : 'up') + '">→' + nx.n + '</small>' : '') + '</span>' : '';
    return '<div class="tTop toastClear">' + domePic(col, 36) + '<div class="tName"><h2>' + ownName(col) + '</h2><small>' + colName(col) + ' · ' + Txt.biome(biomeAt(col.x, col.y)) +
      (!col.capital && condAt(col.x, col.y) && condAt(col.x, col.y).length ? ' ' + Txt.cond(condAt(col.x, col.y)) : '') + '</small></div>' +
      '<div class="tStock">' + stock + water + '</div>' +
      (G.colonies.length > 1 ? '<button class="btn small" data-act="list">' + tr('Colonies: {n}', { n: G.colonies.length }) + '</button>' : '') + '</div>';
  }
  // session 11h: chapter 2's goal line asks the land Leader standing in the capital to swap its army for the land
  // settlers: the town's top line says the same and does it (the water stacks to the garrison, the settlers' stacks to
  // the army; the capital's other air-breathers stay at home) → { l, u, v } or null
  function landSwap(col) {
    if (G.chapter !== 2 || !col.capital || typeof Mentor === 'undefined') return null;
    const t = Mentor.tutTarget(), sw = t && t.swap, l = sw && G.leaders.find((x) => x.id === sw.l);
    return l && l.x === col.x && l.y === col.y && col.garrison.some((s) => s.u === sw.u && s.n > 0) ? Object.assign({ leader: l }, sw) : null;
  }
  function doLandSwap(col, sw) {
    const l = sw.leader;
    for (let i = col.garrison.length - 1; i >= 0; i--) { const s = col.garrison[i]; if (s.u === sw.u && s.n > 0) transfer(col, l, 'toArmy', i); }
    for (let i = l.army.length - 1; i >= 0; i--) { const s = l.army[i]; if (s.n > 0 && !canLive(s, ['land'])) transfer(col, l, 'toGarrison', i); }
  }
  function adviceHtml(col, b, plan) {
    if (!col.capital) return settlementTop(col, plan).replace('decide best', 'decide best tAdvice toastClear');
    const sw = landSwap(col);
    if (sw) return '<div class="decide best tAdvice toastClear"><span class="lead">' + tr('{name} takes the land settlers: {unit}.', { name: esc(tr(sw.leader.name)), unit: Txt.stack({ u: sw.u, v: sw.v }) }) + '</span>' +
      '<button class="btn primary" data-act="landSwap">' + tr('Take the land settlers') + '</button></div>';
    // (session 9a: the advice's End day is a plain button that wakes up ARM_MS after the window is drawn, so a double
    // tap on the Hire or Build that stood in its place does not end the day)
    // (a shortage: the Exchange beside the advice's own way, as on every card — owner's notes 2)
    const ex = b.missing && !(b.go && b.go.kind === 'exchange') ? goBtn(tradeWay(b.missing)) : '';
    if (b.act === 'endDay') return '<div class="decide best tAdvice toastClear"><span class="lead">' + b.text + '</span>' + ex + '<button class="btn endArm" data-act="endDay" data-arm disabled>' + b.btn + '</button></div>';
    return '<div class="decide best tAdvice toastClear"><span class="lead">' + b.text + '</span>' +
      (b.act ? '<button class="btn primary" data-act="' + b.act + '"' + (b.key ? ' data-key="' + b.key + '"' : '') + (b.tier ? ' data-tier="' + b.tier + '" data-n="' + b.n + '"' : '') + (b.v ? ' data-v="' + b.v + '"' : '') + (b.to ? ' data-to="' + b.to + '"' : '') + '>' + b.btn + '</button>'
        : (b.go ? goBtn(b.go, b.btn) : '') + ex) + '</div>';
  }

  // ── the window ──
  let lastId = null;
  UI.views.colony = (data) => {
    const col = data.col || capital(), card = data.card || null;
    if (lastId !== col.id) { Troops.reset(); hireTo = null; lastId = col.id; }
    if (!card || !BUILDINGS[card] || !BUILDINGS[card].tier) maxArmed = null;
    const { plan } = tonight();
    const b = best(col, plan);
    let html = '<div class="town">' + topStrip(col);
    if (card) {
      html += '<div class="tCard">';
      if (card === 'list') html += listCard(col);
      else if (card === 'centre') html += hallCard(col, plan);
      else if (card === 'exchange') html += exchangeCard(col);
      else if (card === 'incubator') html += incubatorCard(col);
      else if (card === 'wall') html += wallCard(col);
      else if (card === 'townHall') html += townHallCard(col);
      else if (card === 'roots') html += rootsCard(col, plan);
      else if (card === 'peatBog') html += peatCard(col);
      else if (BUILDINGS[card] && BUILDINGS[card].tier) html += nestCard(col, card);
      else if (BUILDINGS[card] && BUILDINGS[card].process) html += processCard(col, card, plan);
      html += '</div>';
    } else {
      html += adviceHtml(col, b, plan);
      const dlg = Troops.dialog(col.id);
      const l = visitor(col);
      html += '<div class="tMain">' + (dlg && l ? Troops.dialogHtml(col.id, (side) => (side === 'army' ? l.army : col.garrison), { army: esc(tr(l.name)), garrison: tr('Garrison') }) : scene(col, plan)) + '</div>';
      html += rowsHtml(col);
    }
    html += '</div>';
    const refresh = () => { Save.save(); UI.refresh(); HUD.update(); Render.dirty(); };
    const here = { name: 'colony', data: { col } };
    const nestKey = () => { const t = BUILDINGS[card].tier, v = nestUnit(t, nestV[t]).v; return { t, v, k: col.id + ':' + t + ':' + v + ':' + G.day, max: maxHire(col, t, v) }; };
    const actions = Object.assign(troopActions(col), {
      card: (btn) => { Troops.reset(col.id); UI.open('colony', { col, card: btn.dataset.key, back: here }); },
      town: () => UI.open('colony', { col }),
      bog: (btn) => { const r = setBog(col, btn.dataset.off === '1'); if (r.ok) UI.toast(r.off ? tr('The Peat Bog is paused.') : tr('The Peat Bog buries carbon again.'), 'good'); refresh(); },
      landSwap: () => { const sw = landSwap(col); if (sw) doLandSwap(col, sw); refresh(); },
      list: () => UI.open('colony', { col, card: 'list', back: here }),
      col: (btn) => UI.open('colony', { col: colonyById(btn.dataset.id) || capital() }),
      leaderCard: () => { const l = visitor(col); if (l) UI.open('leader', { l, back: here }); },
      // (session 15c: a build celebrates — its card's "★ Built!" line, its tile's glow; the toast only where no card says it)
      build: (btn) => {
        const r = build(col, btn.dataset.key);
        if (r.ok) { fresh = { col: col.id, key: btn.dataset.key, level: r.level, t: Date.now() }; if (card !== btn.dataset.key) UI.toast(tr('Built: {b}', { b: bName(btn.dataset.key, r.level) }), 'good'); }
        else UI.toast(Txt.why(r), 'warn');
        refresh();
      },
      ltab: (btn) => { listTab = btn.dataset.t; UI.refresh(); }, goalGo,
      hire: (btn) => { maxArmed = null; const r = hire(col, +btn.dataset.tier, +btn.dataset.n, btn.dataset.v || null, btn.dataset.to || (card ? hireTo || undefined : undefined)); if (!r.ok) UI.toast(Txt.why(r), 'warn'); refresh(); },
      hDec: () => { maxArmed = null; const h = nestKey(); hireN[h.k] = Math.max(0, (hireN[h.k] || 0) - 1); UI.refresh(); },
      hInc: () => { maxArmed = null; const h = nestKey(); hireN[h.k] = Math.min(h.max, (hireN[h.k] || 0) + 1); UI.refresh(); },
      // Max stops at the settlement's Sugar first; only a second Max in a row spends it too (session 9a)
      hMax: () => {
        const h = nestKey(), { keepS, safe } = hireSafe(col, h.t, h.v);
        if (safe < h.max && maxArmed !== h.k) { hireN[h.k] = safe; maxArmed = h.k; }
        else {
          if (safe < h.max) UI.toast(tr('Max now spends the {n} Sugar kept to start a settlement.', { n: keepS }), 'warn');
          hireN[h.k] = h.max; maxArmed = null;
        }
        UI.refresh();
      },
      hireTo: (btn) => { hireTo = btn.dataset.to === 'garrison' ? 'garrison' : null; UI.refresh(); },
      nestV: (btn) => { nestV[BUILDINGS[card].tier] = btn.dataset.v; UI.refresh(); },
      evolve: (btn) => UI.open('evolve', { tier: +btn.dataset.tier, back: card ? { name: 'colony', data: { col, card, back: here } } : here }),
      pick: (btn) => { pick[btn.dataset.side] = btn.dataset.k; UI.refresh(); },
      trade: (btn) => { const r = trade(col, pick.give, pick.get, +btn.dataset.lots); if (!r.ok) UI.toast(Txt.why(r), 'warn'); refresh(); },
      leader: () => { const r = hireLeader(col); if (r.ok) UI.toast(tr('{name} hatched: a second Leader.', { name: esc(tr(r.leader.name)) }), 'good'); else UI.toast(Txt.why(r), 'warn'); refresh(); },
      endDay: () => Play.endDay(),
      // session 11i: the goal line's step that is not done in the town, as its tap does
      goal: () => { const t = goalStep(col); if (t && t.go) t.go(); },
      go: (btn) => go(JSON.parse(btn.dataset.go), card ? { name: 'colony', data: { col, card, back: here } } : here)
    });
    return {
      html, cls: 'townWin' + (col.capital ? '' : ' setWin') + (card ? ' carded' : ''), actions,
      onOpen: (win) => {
        drawPics(win); Troops.draw(win); Troops.wire(win);
        const arm = win.querySelectorAll('[data-arm]');
        if (arm.length) setTimeout(() => arm.forEach((b) => { b.disabled = false; }), ARM_MS);
        // the scene's backdrop fills its box
        const bg = win.querySelector('canvas.sceneBg');
        if (bg) {
          const r = bg.parentNode.getBoundingClientRect(), w = Math.max(10, Math.round(r.width)), h = Math.max(10, Math.round(r.height)), d = Math.min(window.devicePixelRatio || 1, MAX_DPR);
          bg.style.width = w + 'px'; bg.style.height = h + 'px'; bg.width = w * d; bg.height = h * d;
          const c = bg.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
          Art.townScene(c, w, h, bg.dataset.scene);
        }
        // the Nest's slider changes the count and the price in place
        const hr = win.querySelector('.hireRange');
        if (hr && card) hr.addEventListener('input', () => {
          const h = nestKey(), n = +hr.value, { u } = nestUnit(h.t, h.v);
          hireN[h.k] = n; maxArmed = null;
          win.querySelectorAll('[data-hire-n]').forEach((e) => { e.textContent = n; });
          const c = win.querySelector('[data-hire-cost]'); if (c) c.innerHTML = costHtml(unitCost(u, n));
          const btn = win.querySelector('[data-act="hire"]'); if (btn) { btn.dataset.n = n; btn.disabled = n < 1; }
        });
      }
    };
  };
  UI.views.capital = UI.views.colony;

  // session 15c (the owner's note 20): the colonies list as its own window — the Town button opens it when there are
  // several colonies (one colony: its screen at once); a row opens that colony
  UI.views.colonies = (data) => {
    const cur = (data && data.col) || null;
    const html = '<h2>' + tr('Your colonies') + '</h2>' + listBody(cur);
    return { html, cls: 'colsWin', actions: { goalGo, ltab: (b) => { listTab = b.dataset.t; UI.refresh(); }, col: (b) => UI.open('colony', { col: colonyById(b.dataset.id) || capital() }) },
      onOpen: (win) => { drawPics(win); Troops.draw(win); } };
  };

  // ── a Go: where the way out of a refusal is; `back` is the window to return to from the assembly screen ──
  function go(g, back) {
    if (!g) return;
    if (g.kind === 'tile') {
      UI.closeAll();
      const l = selLeader(), t = pathToward(l, g.x, g.y);
      // (session 11h: the same way tapped again — the goal line's "Cross the river at a ford" — walks it, as a second tap
      // on the map does; the playtest: the line only drew the path again and again)
      if (t && !t.toward && l.plan && l.plan.x === t.x && l.plan.y === t.y) { Play.goTo(t.x, t.y); return; }
      Camera.centerOn(g.x, g.y, true);
      if (t) planPath(l, t.x, t.y);
      Render.invalidatePath();
      UI.toast(!t ? tr('No way there yet: explore the map to find a way.') : t.toward ? tr('The path is drawn towards it, as far as the map is explored: tap its end to go.') : tr('The path is drawn: tap the place again to go.'));
    } else if (g.kind === 'evolve') UI.open('evolve', { tier: g.tier, back });
    // (session 12d: a way out may open a building's card there — the Town Hall of a settlement, a Nest of the capital)
    else if (g.kind === 'colony') { const c = colonyById(g.id) || capital(); UI.open('colony', g.card && BUILDINGS[g.card] ? { col: c, card: g.card, back: { name: 'colony', data: { col: c } } } : { col: c }); }
    else if (g.kind === 'survival') UI.open('survival');
    else if (g.kind === 'light') UI.open('light');   // session 14c: the Light card (ui/light.js)
    else if (g.kind === 'build' || g.kind === 'exchange') {
      const col = capital(), key = g.kind === 'exchange' ? 'exchange' : g.key;
      // session 12h: the Exchange opens on what the way asks for (Protein for a Nest short of 💪), given for the atom
      // the stock has most of
      if (g.kind === 'exchange' && TRADE_GOODS.includes(g.get)) {
        pick.get = g.get;
        if (pick.give === g.get || !ATOMS[pick.give]) pick.give = ['C', 'N', 'P'].filter((a) => a !== g.get).sort((a, b) => (G.stock[b] || 0) - (G.stock[a] || 0))[0];
      }
      UI.open('colony', { col, card: key, back: { name: 'colony', data: { col } } });
    } else if (g.kind === 'blueprint') UI.open('blueprint', { mol: g.id, back });
    else if (g.kind === 'leader') UI.open('leader', { l: selLeader() });
    else if (g.kind === 'book') UI.open('book', { back });
    else if (g.kind === 'endDay') Play.endDay();
    else if (g.kind === 'fossilMap') UI.open('fossilMap', { back });
    // session 11b: the ways out of a realm refusal: leave / take / give act at once, then the path is drawn again
    else if (g.kind === 'leave' || g.kind === 'take' || g.kind === 'give') {
      const r = realmFix(g);
      UI.closeAll();
      if (!r.ok) { UI.toast(Txt.why(r), 'warn'); const c = colonyAt(selLeader().x, selLeader().y); if (c) UI.open('colony', { col: c }); return; }
      Save.save(); HUD.update();
      if (g.tx !== undefined) Play.planTo(g.tx, g.ty);
    } else if (g.kind === 'pick') {
      UI.closeAll();
      const i = G.leaders.findIndex((l) => l.id === g.l);
      if (i >= 0) G.sel = i;
      HUD.update();
      Camera.centerOn(selLeader().x, selLeader().y, true);
      if (g.tx !== undefined) Play.planTo(g.tx, g.ty);
    }
  }

  // ── a molecule of life: where it comes from and where it goes ──
  UI.views.molecule = ({ k }) => {
    const proc = Object.keys(PROCESSES).filter((p) => PROCESSES[p].makes === k);
    let html = '<h2>' + Txt.molName(k) + ': ' + fmtNum(G.stock[k]) + '</h2>';
    html += '<p class="lead">' + { sugar: tr('Sugar is energy. Algae make it from carbon dioxide and water, using light.'),
      protein: tr('Protein is the body. Every creature is built from it.'), dna: tr('DNA is the recipe of the body. New genes cost DNA.') }[k] + '</p>';
    const { inc } = dailyIncome(), after = Object.assign({}, G.stock);
    for (const a in inc) after[a] = (after[a] || 0) + inc[a];
    const plan = planProcesses(after), made = plan.list.filter((e) => e.makes === k);
    html += '<h3>' + tr('Comes from') + '</h3><ul class="list">';
    for (const p of proc) {
      const B = Object.keys(BUILDINGS).find((b) => BUILDINGS[b].process === p);
      const e = made.find((x) => x.proc === p);
      html += '<li><b>' + Txt.building(B) + '</b> (' + tr(PROCESSES[p].name).toLowerCase() + '): ' +
        (e ? tr('+{n} tonight', { n: e.made }) : BUILDINGS[B].onlySettlement ? tr('in a settlement at the Black Smokers') : tr('not built yet')) + '<br><small class="grey">' + Txt.reaction(p) + '</small></li>';
    }
    const uses = {
      sugar: [tr('Hiring creatures: energy to grow (with Protein).'), tr('Buildings: the energy of building (with C).'), tr('The Leader\'s instincts in battle: sugar and oxygen give strength.')],
      protein: [tr('Hiring creatures: their bodies (with Sugar).')],
      dna: [tr('Evolution: new forms and adaptations of your creatures.')]
    }[k];
    html += '</ul><h3>' + tr('Goes to') + '</h3><ul class="list">' + uses.map((u) => '<li>' + u + '</li>').join('') + '</ul>';
    html += '<div class="decide"><button class="btn" data-act="colony">' + tr('Open the capital') + '</button></div>';
    return { html, actions: { colony: () => UI.open('colony', { col: capital() }) } };
  };

  // best(col): the town screen's best action now (tools/newbie-check.js reads it too)
  return { go, goLabel, goBtn, goBtns, drawPics, statsLine, best: (col) => best(col || capital(), tonight().plan) };
})();
