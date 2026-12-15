'use strict';

// Sky Hub — the Development screen (SPEC.md › Screens: "Development", key D or the rank in the HUD; it stops the game
// while open). From the top: the progress to the next rank (the year's passengers against its threshold, what it opens),
// "Best things to do now" (round 6 · group 5: at most ADVICE_TOP recommendations from sim/advice.js — a bottleneck, what holds
// the rank back, the owner's ask, the quickest payback — each with its price, one line of why and a button that does it or
// jumps to it; the desks are bought on the spot), the demand's bottlenecks (Market.summary(): the line and what is short),
// and then the rest folded away, closed by default: "Also pays back", "Not paying back" (at today's traffic and at double), "Other"
// (what is needed and earns nothing by itself, the services, the programmes, the tools), "Not worth it now" (already enough, no
// room, never pays back: each with its reason) and one fold for each rank still locked (its passengers a year and what it
// opens). A tap on an open building closes the screen and picks it in the build bar; a service level opens the Ops centre.
// The items, their groups and the advice are sim/advice.js (Node-testable); this file draws them. Also the payback block
// of the Finance screen (`paybackHtml`: the quickest investments open now). game.js opens it through openScreen('development', opts)
// (opts.fold: a fold to open and scroll to — the build bar's chip "🔒 +N at rank K" opens 'lock' + K).
// Round 7 · group G (docs/game-ui.md rule 3): "Rank N opens:" shows at most DEV_NEXT_CHIPS chips — what matters most first (a terminal, stands, the
// teams and systems, a runway) — and the rest folded behind "and N more ▸".

const Development = (() => {
  const panel = document.getElementById('devPanel');
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const UP_ICON = { lights: '💡', ils: '📡', bridge: '🌉' };
  const KIND_ICON = { level: '⚙️', runways: '🛬', meter: '🌿', final: '🏆', terminal: '🏢', programmes: '🏆' };

  // ---------- the rows ----------
  // an item's icon: the tool's own, an upgrade's, its kind's
  function icon(e) {
    if (e.tool && TOOL_BY_ID[e.tool]) { const t = TOOL_BY_ID[e.tool]; return Cards.ICON[t.type] || (t.type === 'runway' ? '🛬' : t.drag ? '🛣️' : '🏗️'); }
    if (e.upgrade) return UP_ICON[e.id] || '🔧';
    if (e.id === 'service') return '🛠️';      // (round 7 · group B) the technical service; 🔧 is the runways' maintenance
    return KIND_ICON[e.kind] || '';
  }
  // "Pays back in 2 y 3 mo · at double 1 y" (red when never), or "Needed, not paid back"
  function paybackText(inv) {
    if (!inv) return '';
    // before the first flight there is no traffic to count on: the figures would be about a demand of 0
    if (!(game.stats && game.stats.firstFlight)) return '';
    if (inv.need) return '<small class="muted">' + esc(tr('Needed, not paid back')) + '</small>';
    const now = inv.now, dbl = inv.double;
    const profit = (inv.profit >= 0 ? '+' : '−') + fmtMoney(Math.abs(inv.profit));
    // (round 4 · B2: a payback that rests on an airline coming — or is quicker than INVEST_MIN_MONTHS — says so)
    let h = now.pays ? esc(now.cond ? tr('Pays back in {t}, if an airline comes', { t: Invest.monthsText(now.months) }) : tr('Pays back in {t}', { t: Invest.monthsText(now.months) }))
      : '<b class="' + (now.gated && !(dbl && dbl.pays) ? 'mid' : 'bad') + '">' + esc(inv.why || tr('Never pays back')) + '</b>';
    // the second figure only when it says something new (the same months twice is noise)
    if (dbl && (now.pays || dbl.pays) && !(now.pays && dbl.pays && Invest.monthsText(dbl.months) === Invest.monthsText(now.months))) h += ' · ' + esc(tr('at double traffic {t}', { t: Invest.monthsText(dbl.months) }));
    // round 4 · B3: the figures are of a year on average, not of the month the screen is opened in; a growth also says what it adds to the wages and the upkeep
    // round 4 · second pass, G1: a building that earns through flights starts slowly (the airlines come by degrees, the staff is paid from the first day): the first year's figure
    const first = now.first !== null && now.first !== undefined && now.flights > 0 ? ' · ' + esc(tr('first year {money} a month', { money: (now.first >= 0 ? '+' : '−') + fmtMoney(Math.abs(now.first)) })) : '';
    return '<small class="pb">' + h + '</small><small class="muted">' + esc(tr('{money} a month, a year on average', { money: profit })) + first +
      (inv.more ? ' · ' + esc(tr('+{money} a month in wages and upkeep', { money: fmtMoney(inv.more) })) : '') + '</small>';
  }


  // ---------- the screen ----------
  function progressHtml() {
    const p = Ranks.progress(), cur = RANKS[p.rank - 1];
    let h = '<div class="devRank"><span class="rankN big">' + p.rank + '</span><div class="devRankMain">';
    h += '<b>' + esc(tr(cur.name)) + '</b>';
    if (p.next) {
      h += '<div class="bar big"><div style="width:' + (p.share * 100).toFixed(1) + '%"></div></div>';
      h += '<small>' + esc(tr('{pax} of {need} passengers a year to become {n} · {name}', { pax: fmtNum(p.pax), need: fmtNum(p.need), n: p.next, name: tr(p.nextName) })) + '</small>';
    } else h += '<small>' + esc(tr('The top rank: the Airport of the year. The game goes on as long as you like.')) + '</small>';
    // (session 5 · A1: the estimate at today's pace and what holds the growth back)
    // round 3 · U13: the hold-up and the next runway also at the top rank (the game goes on)
    const eta = Ranks.etaText(), hold = Ranks.holdup();
    if (eta) h += '<small class="muted">' + esc(eta) + '</small>';
    if (hold) h += '<small class="bad">🚧 ' + esc(hold) + '</small>';
    if (!p.next) {
      const rw = game.buildings.filter((b) => b.type === 'runway').length;
      if (rw >= 1 && rw < RUNWAYS_MAX && runwayCountRank(rw) <= game.rank && !hold) h += '<small class="muted">🛬 ' + esc(tr('{name} is open: build it beside the others for more flights', { name: tr(rw === 1 ? 'A second runway' : rw === 2 ? 'A third runway' : 'A fourth runway') })) + '</small>';
    }
    h += '</div></div>';
    if (p.next) {
      const { top, rest } = nextChips(Advice.entriesOf(p.next));
      const chip = (e) => '<span class="badge">' + icon(e) + ' ' + esc(e.name) + '</span>';
      h += '<div class="devNext"><span class="muted">' + esc(tr('Rank {n} opens:', { n: p.next })) + '</span> ' + top.map(chip).join('') +
        (rest.length ? '<details class="devMore" data-fold="next' + p.next + '"' + (openFolds.has('next' + p.next) ? ' open' : '') + '><summary' + (openFolds.has('next' + p.next) ? ' hidden' : '') + '>' + esc(tr('and {n} more', { n: rest.length })) + ' ▸</summary>' + rest.map(chip).join('') + '</details>' : '') + '</div>';
    }
    return h;
  }
  // (round 7 · group G) what the next rank opens, the most important first: one of each kind that matters (a terminal size, stands, the teams or systems,
  // a runway) in that order, then the others by that order; at most DEV_NEXT_CHIPS shown, the rest folded
  function chipRank(e) {
    if (e.kind === 'terminal') return 0;
    if (e.type === 'standE' || e.type === 'standF') return 1;
    if (e.kind === 'level') return 2;
    if (e.kind === 'runways' || e.type === 'runway' || e.kind === 'final') return 3;
    return 4;
  }
  function nextChips(list) {
    const sorted = list.map((e, i) => ({ e, i, r: chipRank(e) })).sort((a, b) => a.r - b.r || a.i - b.i);
    const top = [], seen = new Set();
    for (const x of sorted) if (x.r < 4 && !seen.has(x.r) && top.length < DEV_NEXT_CHIPS) { seen.add(x.r); top.push(x); }
    for (const x of sorted) if (top.length < DEV_NEXT_CHIPS && top.indexOf(x) < 0) top.push(x);
    // a single one left over is shown rather than folded behind "and 1 more"
    const rest = sorted.filter((x) => top.indexOf(x) < 0);
    if (rest.length === 1) { top.push(rest[0]); rest.length = 0; }
    return { top: top.map((x) => x.e), rest: rest.map((x) => x.e) };
  }
  function demandHtml() {
    let s = null;
    try { s = Market.summary(); } catch (e) { s = null; }
    if (!s) return '';
    let h = '<h3>' + esc(tr('Demand and bottlenecks')) + '</h3><p class="marketLine">🚧 ' + esc(s.line) + '</p>';
    // (playtest round 4 · D20) the passengers nobody flies, by kind: which terminal to build next
    const seg = Market.unservedLine();
    if (seg) h += '<p class="marketLine segLine">👥 ' + esc(seg) + '</p>';
    // (playtest round 4 · D17) why the airlines are not coming or growing
    const hold = Airlines.holdBack();
    if (hold) h += '<p class="marketLine holdBack">🚧 ' + esc(hold.text) + '</p>';
    if (s.short && s.short.length) h += '<div class="devShort">' + s.short.map((x) => '<span class="badge bad">' + esc(Market.shortLabel(x)) + '</span>').join('') + '</div>';
    return h;
  }
  // one row of a list: an open item with its price, nights and payback (or the reason it is not worth it), a locked one with its rank
  function itemHtml(r, locked) {
    const e = r.e || r, inv = locked ? null : r.inv || null, pick = !locked && (e.tool || e.kind === 'level' || e.kind === 'programmes');
    let sub = '';
    if (e.price) sub += '🪙 ' + esc(e.perTile ? tr('{money} a tile', { money: fmtMoney(e.price) }) : fmtMoney(e.price));
    if (e.nights) sub += ' · ' + esc(e.nights === 1 ? tr('1 night') : tr('{n} nights', { n: e.nights }));
    if (e.expand) sub += (sub ? ' · ' : '') + esc(tr('Expand a terminal'));
    if (e.upgrade) sub += (sub ? ' · ' : '') + esc(tr('from a card'));
    if (e.kind === 'level') sub = esc(tr('Finance › Ops centre'));
    if (e.kind === 'programmes') sub = esc(tr('Finance › Money · noise, green, staff, sponsorship, gala'));
    let why = '';
    if (!locked && r.why && r.group === 'notworth') why = '<small class="bad">' + esc(r.why) + '</small>';
    // playtest A39: a length the map has no room for (the valley, the island) says so, open or locked
    // round 4b · I1: not even a second runway or a move fits → none; fits only with a move → say so
    if (e.type === 'runway' && e.o && r.group !== 'notworth') {
      const how = Runways.reach(e.o.len);
      if (how === null) why += '<small class="bad">' + esc(tr('No room for {len} m on this map: it cannot be done here', { len: fmtNum(e.o.len) })) + '</small>';
      else if (how === 'move') why += '<small class="muted">' + esc(tr('Fits only where a runway stands now: move it first')) + '</small>';
    }
    const tag = pick ? 'button' : 'div';
    return '<' + tag + ' class="devItem' + (locked ? ' locked' : '') + (pick ? ' go' : '') + '"' +
      (pick ? (e.kind === 'level' ? ' data-ops="' + esc(e.id) + '"' : e.kind === 'programmes' ? ' data-programmes="1"' : ' data-tool="' + e.tool + '"') : '') + '>' +
      '<span class="devIcon">' + icon(e) + '</span><span class="devMain"><b>' + esc(e.name) + '</b>' +
      (sub ? '<small>' + sub + '</small>' : '') + why + (r.group === 'notworth' ? '' : paybackText(inv)) + '</span></' + tag + '>';
  }

  // ---------- best things to do now ----------
  const REC_ICON = { offer: '✈️', fix: '🔧', rank: '🚧', ask: '🏆', pays: '🪙' };
  let recs = [];                    // the recommendations on the screen (a button names its index)
  function recHtml(r, i) {
    const money = r.price > 0 ? esc(r.money === 'soon' ? tr('{price} · affordable in about {t}', { price: fmtMoney(r.price), t: Ranks.monthsText(r.months) }) : fmtMoney(r.price)) : '';
    const dead = r.act.type === 'buy' && r.money !== 'now';
    return '<div class="advCard ' + r.kind + '"><span class="advN">' + (i + 1) + '</span><div class="advMain"><b>' + REC_ICON[r.kind] + ' ' + esc(r.title) + '</b>' +
      (r.where ? '<small class="muted">' + esc(r.where) + '</small>' : '') + '<small class="advWhy">' + esc(r.why) + '</small>' + (r.sub ? '<small class="muted">' + esc(r.sub) + '</small>' : '') + (money ? '<small class="advMoney' + (r.money === 'soon' ? ' mid' : '') + '">🪙 ' + money + '</small>' : '') + '</div>' +
      '<button class="btn advGo' + (i === 0 ? ' primary' : '') + '" data-adv="' + i + '"' + (dead ? ' disabled' : '') + '><span>' + esc(r.button) + '</span>' +
      (r.act.type === 'buy' && r.price > 0 ? '<small>' + esc(fmtMoney(r.price)) + '</small>' : '') + '</button></div>';
  }
  function bestHtml(view) {
    recs = view.top;
    let h = '<h3>' + esc(tr('Best things to do now')) + '</h3>';
    if (!recs.length) h += '<p class="fine">' + esc(tr('Nothing urgent now: the airport has what it needs for its flights. The lists below show what else can be done.')) + '</p>';
    else h += '<div class="advList">' + recs.map(recHtml).join('') + '</div>';
    if (view.saving) {
      const s = view.saving;
      // round 7 · A4: when the months to save are not known the clause is dropped (it read "about —")
      const p = { name: s.title.replace(/^[^:]*:\s*/, ''), price: fmtMoney(s.price), t: Invest.monthsText(s.pays) };
      h += '<p class="fine advSave">' + esc(Number.isFinite(s.months) ? tr('Next, when the money is there: {name} ({price}, pays back in {t}); about {m} to save for.', Object.assign(p, { m: Ranks.monthsText(s.months) }))
        : tr('Next, when the money is there: {name} ({price}, pays back in {t}).', p)) + '</p>';
    }
    return h;
  }
  // do what a recommendation's button says
  function doRec(r) {
    const a = r.act;
    if (a.type === 'buy') {
      const res = Actions.buyDesks(a.term, a.what, a.count);
      if (res.ok) { Hud.banner(Lacks.bought(res, tr(a.what === 'counters' ? 'Check-in counters' : a.what === 'lanes' ? 'Security lanes' : 'Passport booths'))); Sfx.click(); } else { Hud.banner(Lacks.text(res) || res.reason); Sfx.error(); }
      render();
      return;
    }
    if (a.type === 'tool') { closeScreen(); if (!BuildBar.isOpen) BuildBar.toggle(); BuildBar.pick(a.tool, true); return; }
    if (a.type === 'card') {
      const b = run.byId.get(a.id);
      closeScreen();
      if (b) { Iso.centerOn(b.x + b.w / 2, b.y + b.h / 2, Iso.cam.zoom); BuildBar.pick(null); Cards.open(b); }
      return;
    }
    if (a.type === 'ops') { openScreen('finance', { tab: 'ops', dom: a.dom, step: a.step }); return; }     // (round 7 · group B) the row and its step
    if (a.type === 'screen') openScreen(a.name);
  }

  // ---------- the folded lists ----------
  const openFolds = new Set();       // the folds the player opened stay open when the screen is drawn again
  function fold(id, title, count, body, cls) {
    return '<details class="devFold' + (cls ? ' ' + cls : '') + '" data-fold="' + id + '"' + (openFolds.has(id) ? ' open' : '') + '><summary><span>' + esc(title) + '</span><small>' + count + '</small></summary>' + body + '</details>';
  }
  const grid = (rows, locked) => '<div class="devGrid">' + rows.map((r) => itemHtml(r, locked)).join('') + '</div>';
  function foldsHtml(g) {
    let h = '';
    const mk = (id, list) => list.map((r) => Object.assign(r, { group: id }));
    if (g.pays.length) h += fold('pays', tr('Also pays back'), g.pays.length, grid(mk('pays', g.pays)));
    if (g.notpay.length) h += fold('notpay', tr('Not paying back'), g.notpay.length, '<p class="fine">' + esc(tr('Pays back only with more traffic, or once the airport is short of what it adds.')) + '</p>' + grid(mk('notpay', g.notpay)));
    if (g.other.length) h += fold('other', tr('Other'), g.other.length, '<p class="fine">' + esc(tr('Needed but earning nothing by itself, the tools, the services and the programmes.')) + '</p>' + grid(mk('other', g.other)));
    if (g.notworth.length) h += fold('notworth', tr('Not worth it now'), g.notworth.length, grid(mk('notworth', g.notworth)));
    for (const L of g.locked) {
      const R = RANKS[L.rank - 1];
      h += fold('lock' + L.rank, tr('Locked until rank {n} · {name}', { n: L.rank, name: tr(R.name) }), L.list.length + ' · ' + tr('{pax} passengers a year', { pax: fmtNum(Ranks.need(L.rank)) }), grid(L.list.map((e) => ({ e })), true), 'locked');
    }
    return h;
  }

  function render() {
    const view = Advice.view();
    let h = '<div class="scrHead"><h1>📈 ' + esc(tr('Development')) + '</h1><button class="x" data-act="close" aria-label="' + esc(tr('Close')) + '">✖</button></div>';
    h += progressHtml();
    h += bestHtml(view);
    h += demandHtml();
    if (!(game.stats && game.stats.firstFlight)) h += '<p class="fine">' + esc(tr('The payback is shown after the first flight')) + '</p>';
    h += foldsHtml(view.groups);
    setHtml(panel, h);
  }
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'close') { closeScreen(); return; }
    if (b.dataset.adv !== undefined) { const r = recs[+b.dataset.adv]; if (r) doRec(r); return; }
    if (b.dataset.ops) { if (b.dataset.ops === 'level1') OpsCenter.openHire(); else openScreen('finance', { tab: 'ops' }); return; }
    if (b.dataset.programmes) { openScreen('finance', { tab: 'money', focus: 'prog' }); return; }
    if (b.dataset.tool) {
      const id = b.dataset.tool;
      closeScreen();
      if (!BuildBar.isOpen) BuildBar.toggle();
      BuildBar.pick(id, true);
    }
  });
  // a fold opened or closed by the player is remembered (the event does not bubble: it is caught on the way down)
  panel.addEventListener('toggle', (e) => {
    const d = e.target;
    if (!d || !d.matches || !d.matches('details[data-fold]')) return;
    if (d.classList.contains('devMore') && d.open) d.querySelector('summary').hidden = true;    // "and N more ▸" gives way to the chips it unfolds
    if (d.open) openFolds.add(d.dataset.fold); else openFolds.delete(d.dataset.fold);
  }, true);
  function open(opts) {
    const id = opts && opts.fold;
    if (id) openFolds.add(id);
    render();
    const d = id && panel.querySelector('details[data-fold="' + id + '"]');
    if (d) requestAnimationFrame(() => d.scrollIntoView({ block: 'start' }));
  }

  // ---------- the Finance screen's payback block ----------
  // the investments open now (buildings, the terminals to build or to grow), the quickest to pay back first
  function paybackRows(max) {
    const out = [], seen = new Set();
    for (const e of Advice.entries()) {
      if (e.rank > game.rank || !e.type || e.perTile || e.upgrade) continue;
      const key = e.type + ':' + JSON.stringify(e.o || {});
      if (seen.has(key)) continue;
      seen.add(key);
      const inv = Advice.invest(e);
      if (!inv || inv.need) continue;
      out.push({ e: Object.assign({ icon: icon(e) }, e), inv });
    }
    // (round 4 · B2: what rests on an airline coming goes after what the airport already has the flights for)
    out.sort((a, b) => !!a.inv.now.cond - !!b.inv.now.cond || a.inv.now.months - b.inv.now.months || b.inv.profit - a.inv.profit);
    return out.slice(0, max || PAYBACK_ROWS);
  }

  function paybackHtml() {
    if (!(game.stats && game.stats.firstFlight)) return '<p class="muted">' + esc(tr('The payback is shown after the first flight')) + '</p>';
    const rows = paybackRows();
    if (!rows.length) return '<p class="muted">' + esc(tr('Nothing to pay back yet.')) + '</p>';
    let h = '<table class="lines payTable"><tr><th></th><th>' + esc(tr('Price')) + '</th><th>' + esc(tr('A month')) + '</th><th>' + esc(tr('Pays back')) + '</th><th>' + esc(tr('At double')) + '</th></tr>';
    for (const { e, inv } of rows) {
      const m = (x) => (x && x.pays ? esc(Invest.monthsText(x.months)) + (x.cond ? '<small class="muted"> ' + esc(tr('if an airline comes')) + '</small>' : '')
        : x && x.gated ? '<span class="muted">' + esc(tr('not short now')) + '</span>' : '<b class="bad">' + esc(tr('never')) + '</b>');
      h += '<tr><td>' + e.icon + ' ' + esc(e.name) + '</td><td>' + fmtMoney(e.price) + '</td><td class="' + (inv.profit >= 0 ? 'ok' : 'bad') + '">' +
        (inv.profit >= 0 ? '+' : '−') + fmtMoney(Math.abs(inv.profit)) + '</td><td>' + m(inv.now) + '</td><td>' + m(inv.double) + '</td></tr>';
    }
    return h + '</table>';
  }

  // (round 7 · group B) the same way to a place for the owner's asks' "Show me" (ui/asks.js): { type: 'tool' | 'card' | 'ops' | 'screen', … }
  const go = (act) => doRec({ act });
  return { open, render, go, paybackHtml, paybackRows };
})();
