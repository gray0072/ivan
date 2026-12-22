'use strict';

// Kingdoms of Life — the colony window (the capital and the settlements) and the cards of the molecules of life
// (spec/adventure.md › Capital, spec/life.md; docs/game-ui.md). Phone first (873 × 393): the body scrolls inside the
// panel, the close button stays. Top down:
//   1. the one best action now with its button (rule 1): build the next process, assemble its blueprint, hire, the
//      way out of a shortage, find a blueprint, or end the day;
//   2. the flow diagram "C +50 → Algae Garden → Sugar +5 · C, N → Protein Factory → Protein +3 · …" for tonight
//      (sim/processes.js planProcesses on the stock plus the day's income), with what is short, why, and its Go; the
//      reactions below it in the science mode (Basic: words; Advanced: the equation and its atom count);
//   3. the buildings that can be built now (one a day) with their price and Build button;
//   4. the Nests with their Hire button (rule 13: "Hire all (N)", else the most the stock allows; one row per opened
//      variant of the developed form) and their Evolution button (ui/evolution.js, the view `evolve`);
//   5. the army of a Leader standing here and the garrison, a whole stack moved with one button;
//   6. the Metabolism Exchange and the Leader Incubator once built;
//   7. at the bottom, grey one-liners: what cannot be built yet, with its price and what is missing (rule 2) — only
//      what the next step opens (rule 3).
// A settlement's window (session 5a) is shorter: first whether its garrison lives through the catastrophe (and the way
// out when not), then its garrison (a Leader standing there moves stacks in and out; a settlement keeps SETTLE_MIN
// creatures that can live there), the buildings a settlement may have and its Nests (half the growth).
// A Go of a refusal runs ColonyUI.go: a tile (the path is drawn and the map shows it), a building (its row, flashed),
// a blueprint (the assembly screen, back to where it came from), the Exchange (its row), the Leader card, the Blueprint
// Book, End day, a Nest's Evolution, a colony's window. Used by game.js, ui/cards.js, ui/hud.js, ui/blueprints.js and ui/assembly.js.

const ColonyUI = (() => {
  let pick = { give: 'C', get: 'sugar' };    // the Exchange's picked goods
  let flashKey = null;

  // ── pictures: canvases drawn by art/ after the window opens ──
  let pics = [];
  function pic(draw, size) { pics.push(draw); return '<canvas class="pic" data-cpic="' + (pics.length - 1) + '" width="' + size + '" height="' + size + '"></canvas>'; }
  function drawPics(root) {
    root.querySelectorAll('canvas[data-cpic]').forEach((cv) => {
      const f = pics[+cv.dataset.cpic], css = +cv.getAttribute('width'), d = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      cv.style.width = css + 'px'; cv.style.height = css + 'px';
      cv.width = css * d; cv.height = css * d;
      const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
      if (f) f(c, css);
    });
    pics = [];
  }
  const unitPic = (u, size) => pic((c, s) => Art.unit(u, c, s / 2, s / 2, s * 0.9), size);

  // a Go button for a refusal's way out (nothing when there is none)
  function goBtn(go, label) {
    if (!go) return '';
    return '<button class="btn small go" data-act="go" data-go="' + esc(JSON.stringify(go)) + '">' + (label || goLabel(go)) + '</button>';
  }
  function goLabel(go) {
    return go.kind === 'tile' ? tr('Show on the map') : go.kind === 'build' ? tr('To the building') : go.kind === 'blueprint' ? tr('Assemble') :
      go.kind === 'exchange' ? tr('To the Exchange') : go.kind === 'endDay' ? tr('End day') : go.kind === 'leader' ? tr('Leader card') :
        go.kind === 'evolve' ? tr('Evolution') : go.kind === 'colony' ? tr('Open') : tr('Go');
  }
  const costHtml = (cost) => Txt.atoms(cost);

  // what a building gives at a level (its data text with the numbers filled in)
  function effect(col, key, lvl) {
    const B = BUILDINGS[key];
    if (key === 'centre') return tr(B.text, { c: CENTRE_C[lvl - 1] });
    if (B.process) {
      const save = col.b[key];
      col.b[key] = lvl;
      const n = processCap(col, key);
      col.b[key] = save;
      return tr(B.text, { n });
    }
    return tr(B.text);
  }
  const bName = (key, lvl) => Txt.building(key) + (BUILDINGS[key].levels.length > 1 ? ' ' + lvl : '');

  // ── the best action now ──
  function best(col, plan) {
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
        return { text: tr('Next: the {mol} blueprint opens the {b}.', { mol: Txt.mol(r.params.mol), b: Txt.building(k) }) + ' ' + Txt.why(a) + (a.way ? ' ' + Txt.why(a.way) : ''), btn: a.go ? goLabel(a.go) : null, go: a.go };
      }
      if (r.missing) return { text: tr('Next: the {b}.', { b: Txt.building(k) }) + ' ' + Txt.why(r), btn: r.go ? goLabel(r.go) : null, go: r.go };
      break;
    }
    // the mutation of the week, when the DNA is there
    const m = G.mutation;
    if (m && isMutation(m.tier, m.kind) && canEvolve(m.tier, m.kind).ok) {
      const u = devOf(m.tier), c = evoCost(m.tier, m.kind);
      return { text: tr('Mutation of the week: {unit} opens for {n} instead of {full}.', { unit: Txt.stack({ u, v: m.kind }), n: Txt.atoms({ dna: c.dna }), full: c.full }), btn: '🧬 ' + tr('Evolution'), act: 'evolve', tier: m.tier };
    }
    // hire: the highest Nest the stock pays for
    for (let t = 5; t >= 1; t--) {
      if (!col.b['nest' + t]) continue;
      const n = maxHire(col, t), h = n > 0 && canHire(col, t, n);
      if (h && h.ok) return { text: tr('Hire: {unit} × {n}.', { n, unit: Txt.unit(h.u) }), btn: hireLabel(col, t, n), act: 'hire', tier: t, n };
    }
    for (const k in BUILDINGS) {
      if (canBuild(col, k).ok) { const lvl = nextLevel(col, k); return { text: tr('Build the {b}: {what}', { b: bName(k, lvl), what: effect(col, k, lvl) }), btn: tr('Build'), act: 'build', key: k }; }
    }
    const sh = plan.list.find((e) => e.short.length);
    if (sh) {
      const a = sh.short[0], way = wayToAtom(a, col);
      const text = plan.list.filter((e) => e.short[0] === a).map(shortText).join(' ') + ' ' + Txt.why(way);
      return { text, btn: way.go ? goLabel(way.go) : null, go: way.go, atom: a };
    }
    for (const k of core) {
      const r = canBuild(col, k);
      if (!col.b[k] && r.lock === 'find' && r.go) return { text: tr('Find the {mol} blueprint: it opens the {b}.', { mol: Txt.mol(BUILDINGS[k].opens.mol), b: Txt.building(k) }), btn: goLabel(r.go), go: r.go };
    }
    return { text: tr('End the day: the colony makes its molecules overnight.'), btn: tr('End day'), act: 'endDay' };
  }

  function shortText(e) {
    const atoms = e.short.map((a) => Txt.atom(a)).join(' ');
    return e.made === 0 ? tr('{b} idle: no {atoms}.', { b: Txt.building(e.key), atoms }) :
      tr('{b} makes {n} of {cap}: short of {atoms}.', { b: Txt.building(e.key), n: e.made, cap: e.cap, atoms });
  }
  function hireLabel(col, t, n) { return n >= (col.avail[t] || 0) ? tr('Hire all ({n})', { n }) : tr('Hire {n}', { n }); }

  // ── the flow diagram: income → processes → molecules, for tonight ──
  function tonight() {
    const { inc } = dailyIncome();
    const after = Object.assign({}, G.stock);
    for (const a in inc) after[a] = (after[a] || 0) + inc[a];
    return { inc, plan: planProcesses(after) };
  }
  // skip: the atom whose shortage the best action already names (one fact, one place)
  function flow(col, skip) {
    const { inc, plan } = tonight();
    let html = '<div class="flow">';
    html += '<div class="fnode income"><small>' + tr('a day') + '</small><b>' + STOCK_ATOMS.filter((a) => inc[a]).map((a) => '+' + fmtNum(inc[a]) + '&nbsp;' + Txt.atom(a)).join(' ') + '</b></div>';
    const order = ['garden', 'protein', 'genes'];
    let shown = 0;
    for (const k of order) {
      const e = plan.list.find((x) => x.col === col && x.key === k);
      if (!e && !col.b[k]) {
        // the next process not built yet: one dashed node, then stop (rule 3)
        if (shown < order.length) {
          const r = canBuild(col, k);
          html += '<span class="farrow">→</span><div class="fnode off"><b>' + Txt.building(k) + '</b><small>' + (r.ok ? tr('can be built') : r.lock === 'assemble' || r.lock === 'find' ? tr('needs its blueprint') : tr('not built')) + '</small></div>';
        }
        break;
      }
      shown++;
      const P = PROCESSES[BUILDINGS[k].process];
      const short = e && e.short.length;
      html += '<span class="farrow">' + (shown > 1 ? '·' : '→') + '</span><div class="fnode' + (short ? ' short' : '') + '">' +
        '<small>' + Object.keys(P.from).map((a) => Txt.atom(a)).join('') + ' → ' + Txt.building(k) + ' ' + col.b[k] + '</small>' +
        '<b>' + Txt.molName(P.makes) + ' +' + (e ? e.made : 0) + '</b>' +
        (short ? '<small class="warn">' + tr('of {cap}: short of {atoms}', { cap: e.cap, atoms: e.short.map((a) => Txt.atom(a)).join(' ') }) + '</small>' : '') + '</div>';
    }
    html += '</div>';
    // the shortages with their way out: one line per atom short
    const byAtom = {};
    for (const e of plan.list.filter((x) => x.short.length)) (byAtom[e.short[0]] = byAtom[e.short[0]] || []).push(e);
    for (const a in byAtom) {
      if (a === skip) continue;
      const way = wayToAtom(a, col);
      html += '<div class="decide shortRow"><span class="warn">' + byAtom[a].map(shortText).join(' ') + ' ' + Txt.why(way) + '</span>' + goBtn(way.go) + '</div>';
    }
    // the reactions in the science mode
    const procs = plan.list.filter((x) => x.col === col).map((x) => x.proc);
    if (procs.length) {
      html += '<ul class="reactions">' + procs.map((p) => '<li><b>' + tr(PROCESSES[p].name) + ':</b> ' + Txt.reaction(p) + '</li>').join('') + '</ul>';
    }
    return html;
  }

  // ── the buildings ──
  function buildRows(col) {
    const ok = [], later = [];
    for (const key in BUILDINGS) {
      const B = BUILDINGS[key], r = canBuild(col, key), lvl = nextLevel(col, key);
      if (r.top || (col.capital && B.onlySettlement) || (!col.capital && (!B.settlement || (B.tier && B.tier > 2)))) continue;
      if (!col.capital && B.process && !processFits(B.process, col)) continue;
      if (r.ok || r.today) {
        ok.push('<div class="row" data-row="b-' + key + '"><div class="rowMain"><b>' + bName(key, lvl) + '</b><small>' + effect(col, key, lvl) + '</small></div>' +
          '<span class="price">' + costHtml(r.cost) + '</span>' +
          (r.ok ? '<button class="btn primary" data-act="build" data-key="' + key + '">' + tr('Build') + '</button>' : '<span class="grey nowrap">' + tr('tomorrow') + '</span>') + '</div>');
        continue;
      }
      // not yet: only what the next step opens (a blueprint, the next Colony Centre level, the stock)
      const near = r.missing || r.lock === 'assemble' || r.lock === 'find' || (r.lock === 'centre' && (B.opens.centre || lvl) <= (col.b.centre || 1) + 1);
      if (!near) continue;
      const cost = buildCost(col, key);
      const why = r.missing ? tr('short of {missing}', { missing: costHtml(r.missing) }) : Txt.why(r);
      const go = r.go && r.go.kind === 'build' && r.go.key === 'centre' ? null : r.go;   // the Colony Centre's own row is in the list
      later.push('<div class="row grey line" data-row="b-' + key + '"><span class="rowMain">' + bName(key, lvl) + ' — ' + costHtml(cost) + ' · ' + why + '</span>' + goBtn(go) + '</div>');
    }
    return { ok, later };
  }

  // ── the Nests ──
  // the Evolution button of a Nest (a 🎲 on it while the mutation of the week is this tier's), nothing once both
  // variants are open or the developed form belongs to a later era (its grey line is in the row)
  function evoBtn(t) {
    if (evoLater(t) || evoOpened(t).length === 2) return '';
    const mut = G.mutation && G.mutation.tier === t && isMutation(t, G.mutation.kind);
    return '<button class="btn small evo' + (mut ? ' mut' : '') + '" data-act="evolve" data-tier="' + t + '">' + (mut ? '🎲' : '🧬') + ' ' + tr('Evolution') + '</button>';
  }
  function nestRows(col) {
    let html = '';
    const lead = leadersIn(col)[0];
    for (let t = 1; t <= 5; t++) {
      if (!col.b['nest' + t]) continue;
      const have = col.avail[t] || 0, later = evoLater(t);
      nestUnits(t).forEach(({ u, v }, k) => {
        const U = UNITS[u], n = maxHire(col, t, v);
        const r = canHire(col, t, n || 1, v);
        const to = r.ok ? (r.to.leader ? tr('to {name}\'s army', { name: esc(tr(lead ? lead.name : '')) }) : tr('to the garrison')) : '';
        html += '<div class="row" data-row="nest' + t + (k ? '-' + v : '') + '">' + unitPic(u, 40) + '<div class="rowMain"><b>' + Txt.stack({ u, v }) + ' · ' + tr('level {n}', { n: t }) + '</b>' +
          '<small>' + tr('{n} in the Nest', { n: have }) + ' · ' + tr('each {cost}', { cost: costHtml(U.cost) }) + (to ? ' · ' + to : '') + '</small>' +
          (r.ok ? '' : '<small class="' + (r.o2 ? 'warn' : 'grey') + '">' + Txt.why(r) + '</small>') +
          (later && k === 0 ? '<small class="grey">' + Txt.why(canEvolve(t, 'env')) + '</small>' : '') + '</div>' +
          (k === 0 ? evoBtn(t) : '') +
          (r.ok ? '<button class="btn primary" data-act="hire" data-tier="' + t + '" data-n="' + n + '"' + (v ? ' data-v="' + v + '"' : '') + '>' + hireLabel(col, t, n) + '</button>' : goBtn(r.go)) + '</div>';
      });
    }
    return html;
  }

  // ── the army and the garrison ──
  // a stack in the army or the garrison; in a settlement a stack that cannot live there is marked with what it needs
  function stackRow(s, act, i, ok, cond) {
    const bad = cond && !canLive(s, cond);
    return '<div class="srow">' + unitPic(s.u, 32) + '<b>' + s.n + '</b><span>' + Txt.stack(s) + (bad ? ' <small class="warn">' + tr('needs {c}', { c: Txt.cond(cond.filter((c) => !tolOf(s).includes(c))) }) + '</small>' : '') + '</span>' +
      '<button class="btn small" data-act="' + act + '" data-i="' + i + '"' + (ok ? '' : ' disabled') + '>' + (act === 'toGarrison' ? '→' : '←') + '</button></div>';
  }
  function garrisonHtml(col) {
    const l = leadersIn(col)[0];
    if (!l && !col.garrison.length) return '';
    const cond = col.capital ? null : condAt(col.x, col.y);
    let html = '<h3>' + (col.capital ? tr('Army and garrison') : tr('Garrison')) + '</h3>';
    if (!l) {
      html += '<div class="garr">' + col.garrison.map((s) => '<div class="srow">' + unitPic(s.u, 32) + '<b>' + s.n + '</b><span>' + Txt.stack(s) + '</span></div>').join('') + '</div>';
      return html + '<p class="grey">' + tr('A Leader standing in the colony can take them into its army.') + '</p>';
    }
    html += '<div class="twoCols"><div><small class="grey">' + tr('Army of {name}', { name: esc(tr(l.name)) }) + '</small>' +
      l.army.map((s, i) => stackRow(s, 'toGarrison', i, canTransfer(col, l, 'toGarrison', i).ok, cond)).join('') + '</div>' +
      '<div><small class="grey">' + tr('Garrison') + '</small>' +
      (col.garrison.length ? col.garrison.map((s, i) => stackRow(s, 'toArmy', i, canTransfer(col, l, 'toArmy', i).ok, cond)).join('') : '<p class="grey">' + tr('Nobody yet.') + '</p>') + '</div></div>';
    if (!col.capital) html += '<p class="grey">' + tr('A settlement keeps at least {n} creatures that can live here.', { n: SETTLE_MIN }) + '</p>';
    return html;
  }

  // ── the Metabolism Exchange ──
  function exchangeHtml(col) {
    if (!col.b.exchange) return '';
    const name = (k) => ATOMS[k] ? Txt.atom(k) : Txt.molName(k);
    const chips = (side) => TRADE_GOODS.map((k) => '<button class="pickBtn" data-act="pick" data-side="' + side + '" data-k="' + k + '" aria-pressed="' + (pick[side] === k) + '">' + name(k) + '</button>').join('');
    let html = '<h3 data-row="exchange">' + Txt.building('exchange') + '</h3><div class="trade"><span class="grey">' + tr('Give') + '</span>' + chips('give') + '</div>' +
      '<div class="trade"><span class="grey">' + tr('Get') + '</span>' + chips('get') + '</div>';
    if (pick.give === pick.get) return html + '<p class="grey">' + tr('Pick two different goods.') + '</p>';
    const lot = tradeLot(pick.give, pick.get), max = maxLots(pick.give, pick.get);
    html += '<div class="decide">';
    if (max >= 1) {
      html += '<button class="btn" data-act="trade" data-lots="1">' + tr('Get {get} for {give}', { get: costHtml({ [pick.get]: lot.get }), give: costHtml({ [pick.give]: lot.give }) }) + '</button>';
      if (max > 1) html += '<button class="btn" data-act="trade" data-lots="' + max + '">' + tr('Get {get} for {give}', { get: costHtml({ [pick.get]: lot.get * max }), give: costHtml({ [pick.give]: lot.give * max }) }) + '</button>';
    } else html += '<span class="grey">' + Txt.why(canTrade(col, pick.give, pick.get, 1)) + '</span>';
    html += '</div><p class="fact">' + tr('Worse than your own processes: a fallback when something is short.') + '</p>';
    return html;
  }

  // ── the Leader Incubator ──
  function incubatorHtml(col) {
    if (!col.b.incubator) return '';
    const r = canHireLeader(col);
    if (!r.ok && G.leaders.length >= LEADERS_MAX) return '';
    return '<h3>' + Txt.building('incubator') + '</h3><div class="decide">' +
      (r.ok ? '<button class="btn primary" data-act="leader">' + tr('Hatch a second Leader') + '</button><span class="cost">' + costHtml(r.cost) + '</span>'
        : '<span class="grey">' + Txt.why(r) + '</span>' + goBtn(r.go)) + '</div>';
  }

  // ── a settlement: will it live through the catastrophe, its garrison, its few buildings ──
  function settlementTop(col) {
    const f = colonyFate(col), cat = tr(chapterData().cat.name).toLowerCase();
    if (G.after) return '<div class="decide best"><span class="lead">' + tr('{n} creatures live here.', { n: f.n }) + '</span></div>';
    if (f.survives) return '<div class="decide best"><span class="lead ok">✓ ' + tr('Will live through the {cat}: {n} creatures can live in {c}.', { cat, n: f.n, c: Txt.cond(f.cond) }) + '</span></div>';
    if (f.cond === null) return '<div class="decide best warn"><span class="lead warn">' + tr('The {biome} vanishes in the {cat}: nobody survives here. Settle a biome that stays too.', { biome: Txt.biome(f.biome), cat }) + '</span>' + goBtn({ kind: 'survival' }, tr('Will survive')) + '</div>';
    const w = wayToLive(f.cond);
    return '<div class="decide best warn"><span class="lead warn">' + tr('Will not live through the {cat}: the {biome} becomes {c}, and only {n} of {m} creatures here tolerate it.', { cat, biome: Txt.biome(f.biome), c: Txt.cond(f.cond), n: f.n, m: SETTLE_MIN }) + '</span>' +
      (w ? goBtn(w.kind === 'evolve' ? { kind: 'evolve', tier: w.tier } : { kind: 'build', key: 'nest' + w.tier }, w.kind === 'evolve' ? tr('Evolution') : tr('Hire {unit}', { unit: Txt.stack({ u: w.u, v: w.v }) })) : '') + '</div>';
  }

  // ── the window ──
  UI.views.colony = ({ col }) => {
    col = col || capital();
    if (!col.capital) return settlementView(col);
    const p = pic((c, s) => Art.colony(col, c, s / 2, s / 2 + 3, s * 0.95, KINGDOMS[G.kingdom].color), 44);
    const b = best(col, tonight().plan), flowHtml = flow(col, b.atom);
    let html = '<div class="cardHead">' + p + '<div><h2>' + (col.capital ? tr('Capital') : tr('Settlement')) + '</h2><p class="sub">' +
      Txt.biome(biomeAt(col.x, col.y)) + ' · ' + bName('centre', col.b.centre || 1) + '</p></div></div>';
    html += '<div class="decide best"><span class="lead">' + b.text + '</span>' +
      (b.act ? '<button class="btn primary" data-act="' + b.act + '"' + (b.key ? ' data-key="' + b.key + '"' : '') + (b.tier ? ' data-tier="' + b.tier + '" data-n="' + b.n + '"' : '') + '>' + b.btn + '</button>'
        : b.go ? goBtn(b.go, b.btn) : '') + '</div>';
    html += '<h3>' + tr('Tonight the colony makes') + '</h3>' + flowHtml;
    const rows = buildRows(col);
    if (rows.ok.length) {
      html += '<h3>' + tr('Build') + ' <span class="hint">' + (col.builtDay === G.day ? tr('built today: the next one tomorrow') : tr('one building a day')) + '</span></h3>' + rows.ok.join('');
    }
    const nests = nestRows(col);
    if (nests) html += '<h3>' + tr('Nests') + ' <span class="hint">' + tr('new creatures hatch every week') + '</span></h3>' + nests;
    html += garrisonHtml(col) + exchangeHtml(col) + incubatorHtml(col);
    if (rows.later.length) html += '<h3>' + tr('Not yet') + '</h3>' + rows.later.join('');
    if (col.capital && !G.after) html += '<p class="warn">' + tr('The capital stands in the Warm Shallows: they will vanish in the {cat}. Spread out!', { cat: tr(chapterData().cat.name).toLowerCase() }) + '</p>';
    const refresh = () => { UI.refresh(); HUD.update(); Render.dirty(); };
    const actions = {
      build: (btn) => { const r = build(col, btn.dataset.key); if (r.ok) UI.toast(tr('Built: {b}', { b: bName(btn.dataset.key, r.level) }), 'good'); else UI.toast(Txt.why(r), 'warn'); Save.save(); refresh(); },
      hire: (btn) => { const r = hire(col, +btn.dataset.tier, +btn.dataset.n, btn.dataset.v || null); if (!r.ok) UI.toast(Txt.why(r), 'warn'); Save.save(); refresh(); },
      evolve: (btn) => UI.open('evolve', { tier: +btn.dataset.tier, back: { name: 'colony', data: { col } } }),
      toGarrison: (btn) => { const r = transfer(col, leadersIn(col)[0], 'toGarrison', +btn.dataset.i); if (!r.ok) UI.toast(Txt.why(r), 'warn'); refresh(); },
      toArmy: (btn) => { const r = transfer(col, leadersIn(col)[0], 'toArmy', +btn.dataset.i); if (!r.ok) UI.toast(Txt.why(r), 'warn'); refresh(); },
      pick: (btn) => { pick[btn.dataset.side] = btn.dataset.k; UI.refresh(); },
      trade: (btn) => { const r = trade(col, pick.give, pick.get, +btn.dataset.lots); if (!r.ok) UI.toast(Txt.why(r), 'warn'); Save.save(); refresh(); },
      leader: () => { const r = hireLeader(col); if (r.ok) UI.toast(tr('{name} hatched: a second Leader.', { name: esc(tr(r.leader.name)) }), 'good'); else UI.toast(Txt.why(r), 'warn'); Save.save(); refresh(); },
      endDay: () => Play.endDay(),
      go: (btn) => go(JSON.parse(btn.dataset.go), { name: 'colony', data: { col } })
    };
    return {
      html, cls: 'wide colonyWin', actions,
      onOpen: (win) => {
        drawPics(win);
        if (flashKey) { const row = win.querySelector('[data-row="' + flashKey + '"]'); flashKey = null; if (row) { row.scrollIntoView({ block: 'center' }); row.classList.add('flash'); } }
      }
    };
  };
  UI.views.capital = UI.views.colony;

  function settlementView(col) {
    const p = pic((c, s) => Art.colony(col, c, s / 2, s / 2 + 3, s * 0.95, KINGDOMS[G.kingdom].color), 44);
    let html = '<div class="cardHead">' + p + '<div><h2>' + tr('Settlement') + '</h2><p class="sub">' + Txt.biome(biomeAt(col.x, col.y)) +
      (condAt(col.x, col.y) && condAt(col.x, col.y).length ? ' ' + Txt.cond(condAt(col.x, col.y)) : '') + ' · ' + tr('+{n} C a day', { n: SETTLE_C }) + '</p></div></div>';
    html += settlementTop(col);
    html += garrisonHtml(col);
    const rows = buildRows(col);
    if (rows.ok.length) html += '<h3>' + tr('Build') + ' <span class="hint">' + (col.builtDay === G.day ? tr('built today: the next one tomorrow') : tr('one building a day')) + '</span></h3>' + rows.ok.join('');
    const nests = nestRows(col);
    if (nests) html += '<h3>' + tr('Nests') + ' <span class="hint">' + tr('half the growth of the capital') + '</span></h3>' + nests;
    if (rows.later.length) html += '<h3>' + tr('Not yet') + '</h3>' + rows.later.join('');
    const refresh = () => { UI.refresh(); HUD.update(); Render.dirty(); };
    const back = { name: 'colony', data: { col } };
    const actions = {
      build: (btn) => { const r = build(col, btn.dataset.key); if (r.ok) UI.toast(tr('Built: {b}', { b: bName(btn.dataset.key, r.level) }), 'good'); else UI.toast(Txt.why(r), 'warn'); Save.save(); refresh(); },
      hire: (btn) => { const r = hire(col, +btn.dataset.tier, +btn.dataset.n, btn.dataset.v || null); if (!r.ok) UI.toast(Txt.why(r), 'warn'); Save.save(); refresh(); },
      evolve: (btn) => UI.open('evolve', { tier: +btn.dataset.tier, back }),
      toGarrison: (btn) => { const r = transfer(col, leadersIn(col)[0], 'toGarrison', +btn.dataset.i); if (!r.ok) UI.toast(Txt.why(r), 'warn'); Save.save(); refresh(); },
      toArmy: (btn) => { const r = transfer(col, leadersIn(col)[0], 'toArmy', +btn.dataset.i); if (!r.ok) UI.toast(Txt.why(r), 'warn'); Save.save(); refresh(); },
      go: (btn) => go(JSON.parse(btn.dataset.go), back)
    };
    return { html, cls: 'wide colonyWin setWin', actions, onOpen: (win) => drawPics(win) };
  }

  // ── a Go: where the way out of a refusal is; `back` is the window to return to from the assembly screen ──
  function go(g, back) {
    if (!g) return;
    if (g.kind === 'tile') {
      UI.closeAll();
      const l = selLeader(), t = pathToward(l, g.x, g.y);
      Camera.centerOn(g.x, g.y, true);
      if (t) planPath(l, t.x, t.y);
      Render.invalidatePath();
      UI.toast(!t ? tr('No way there yet: explore the map to find a way.') : t.toward ? tr('The path is drawn towards it, as far as the map is explored: tap its end to go.') : tr('The path is drawn: tap the place again to go.'));
    } else if (g.kind === 'evolve') UI.open('evolve', { tier: g.tier, back });
    else if (g.kind === 'colony') UI.open('colony', { col: colonyById(g.id) || capital() });
    else if (g.kind === 'survival') UI.open('survival');
    else if (g.kind === 'build' || g.kind === 'exchange') {
      flashKey = g.kind === 'exchange' ? 'exchange' : g.key.startsWith('nest') && capital().b[g.key] ? g.key : 'b-' + g.key;
      UI.open('colony', { col: capital() });
    } else if (g.kind === 'blueprint') UI.open('blueprint', { mol: g.id, back });
    else if (g.kind === 'leader') UI.open('leader', { l: selLeader() });
    else if (g.kind === 'book') UI.open('book', { back });
    else if (g.kind === 'endDay') Play.endDay();
  }

  // ── a molecule of life: where it comes from and where it goes ──
  UI.views.molecule = ({ k }) => {
    const M = STOCK_MOLECULES[k], proc = Object.keys(PROCESSES).filter((p) => PROCESSES[p].makes === k);
    let html = '<h2>' + Txt.molName(k) + ': ' + fmtNum(G.stock[k]) + '</h2>';
    html += '<p class="lead">' + { sugar: tr('Sugar is energy. Algae make it from light and carbon dioxide.'),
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

  // best(col): the colony window's best action now (tools/newbie-check.js reads it too)
  return { go, goLabel, goBtn, drawPics, best: (col) => best(col || capital(), tonight().plan) };
})();
