'use strict';

// City Builder — the way-out card of a trouble (spec/plan-2.md § 7.2): what is wrong, what happens if nothing is done
// and when, and up to three ways out as buttons with their figures, the one to try first on top. The troubles and the
// ways come from sim/wayout.js; a button does its way there (takeWay) or, for a place the player picks, hands him the
// tool (WayOut.onTool, onPlace, onMove, given by game.js). It opens from the ⚠ chip under the HUD (ui/hud.js), and by
// itself once when a trouble starts (watch), never over something else. The time stands still while it is open, and it
// says so.

const WayOut = (() => {
  const card = document.getElementById('wayout');
  let kind = null, shown = '', key = '', ways = [];
  let held = null;                     // the speed to go back to when the card closes

  // ---------- the troubles, worked out again only when the city has changed ----------
  let listKey = '', list = [];
  const cityKey = () => [city.seed, run.rev, city.month, city.money, city.tax, city.debtMonths, city.flood ? 1 : 0, city.floodNext ? 1 : 0].join();
  function current() {
    const now = cityKey();
    if (now !== listKey) { listKey = now; list = troubles(); }
    return list;
  }
  const trouble = () => current().find((t) => t.kind === kind) || null;

  // ---------- the texts ----------
  const signed = (v) => (v > 0 ? '+' : '') + money(v);
  const points = (v) => (v > 0 ? '+' : '−') + Math.abs(v);
  const sum = (list, f) => list.reduce((s, x) => s + f(x), 0);
  // 'Stadium, Fire Station × 3'
  function names(list) {
    const n = {};
    for (const b of list) n[def(b).name] = (n[def(b).name] || 0) + 1;
    return Object.keys(n).map((k) => tr(k) + (n[k] > 1 ? ' × ' + n[k] : '')).join(', ');
  }

  // why they burned down, while it is still so
  function burnedWhy() {
    const n = ruins().filter((b) => !isProtected(b)).length;
    return n ? tr('No fire station near: {n}.', { n }) + ' ' : '';
  }

  // the chip's line
  function chip(t) {
    if (t.kind === 'debt') {
      if (t.balance >= 0) return tr('In debt: {cost}', { cost: money(-t.money) });
      return t.left === 1 ? tr('In debt! The region acts next month') : tr('In debt! The region acts in {n} months', { n: t.left });
    }
    if (t.kind === 'loss') return tr('The city loses {cost} a month', { cost: money(-t.balance) });
    if (t.kind === 'rising') return tr('A flood next month! In danger: {n}', { n: t.n });
    if (t.kind === 'burned') return tr('Burnt down: {n}', { n: t.n });
    if (t.kind === 'damaged') return t.wet ? tr('Damaged by the flood: {n}', { n: t.n }) : tr('Damaged: {n}', { n: t.n });
    if (t.kind === 'leaving') return tr('People are leaving');
    if (t.kind === 'empty') return tr('Empty homes: {n}', { n: t.n });
    return tr('Closed by the region: {n}', { n: t.n });
  }

  // what is wrong: the title, the figures, and what happens if nothing is done
  function story(t) {
    const monthly = (v) => tr('{cost} a month', { cost: signed(v) });
    const waiting = t.wait ? tr('Residents who wait for their home: {n}. Months left: {m}. After that they are gone.', { n: number(t.wait.people), m: t.wait.months }) : '';
    switch (t.kind) {
      case 'debt': return [tr('The city is in debt'), monthly(t.balance) + ' · ' + tr('{cost} in hand', { cost: money(t.money) }),
        t.balance < 0 ? (t.left === 1 ? tr('Next month the region steps in: it pays the debt, closes your dearest buildings, and fewer people come for a while.')
          : tr('In {n} months the region steps in: it pays the debt, closes your dearest buildings, and fewer people come for a while.', { n: t.left }))
          : t.back ? tr('The city earns again. Months until the debt is paid: {n}.', { n: t.back }) : tr('The debt neither grows nor shrinks.')];
      case 'loss': return [tr('The city spends more than it earns'), monthly(t.balance) + ' · ' + tr('{cost} in hand', { cost: money(t.money) }),
        (t.months === 1 ? tr('It is in debt next month.') : tr('It is in debt in {n} months.', { n: t.months })) + ' ' +
        tr('After {n} months in debt the region steps in: it closes buildings for you, and fewer people come for a while.', { n: debtAllowed() })];
      case 'rising': return [tr('A flood comes next month'), tr('Buildings the water would reach: {n}. Repairing them: {cost}.', { n: t.n, cost: money(t.cost) }),
        (t.homes ? tr('Homes among them: {n}. Their people wait for the repair, and leave if it takes too long.', { n: t.homes }) + ' ' : '') + (t.wall ? tr('A wall on the shore keeps the water out for good.') : tr('There is no room for a wall before them.'))];
      case 'burned': return [tr('Burnt down: {n}', { n: t.n }), waiting, burnedWhy() + (t.n > 1 ? tr('Rebuild them for half the price. A home comes back one level lower.') : tr('It can be rebuilt for half the price. A home comes back one level lower.'))];
      case 'damaged': return [t.wet ? tr('Damaged by the flood: {n}', { n: t.n }) : tr('Damaged: {n}', { n: t.n }), waiting, tr('What is damaged does not work until it is repaired.')];
      case 'leaving': return [tr('People are leaving'), tr('Residents not long ago: {was}. Now: {now}.', { was: number(t.was), now: number(t.now) }), tr('Fewer residents pay fewer taxes. This helps the most:')];
      case 'empty': return [tr('Empty homes: {n}', { n: t.n }), tr('Nobody has moved in for half a year.'), tr('Their streets cost money every month and nobody there pays taxes.')];
      default: return [tr('The region has helped the city'), tr('It paid the debt of {debt} and left {cost}.', { debt: money(t.debt), cost: money(t.grant) }) + ' ' + tr('Buildings it closed: {n}.', { n: t.n }),
        tr('Fewer newcomers a month: {n}. Months of that left: {m}.', { n: t.fewer, m: t.left })];
    }
  }

  // what a change of the city brings, from whatIf's figures: only what it changes
  function gains(g) {
    const out = [];
    if (g.month) out.push(tr('{cost} a month', { cost: signed(g.month) }));
    if (g.draw) out.push(tr('newcomers {n}', { n: points(g.draw) }));
    if (g.jobs) out.push(tr('jobs {n}', { n: points(g.jobs) }));
    return out;
  }
  const crowd = (w) => tr('👥 {n} / {m}: too crowded', { n: number(w.n), m: number(w.all) });
  // a way: [what the button does, its figures]
  function words(w) {
    const pay = w.cost > 0 ? [money(w.cost)] : [];
    switch (w.act) {
      case 'close': return [tr('Close: {list}', { list: names(w.list) }), [...gains(w.gain), ...(w.gain.sad ? [tr('less happy houses: {n}', { n: w.gain.sad })] : []), tr('open again: {cost}', { cost: money(w.reopen) })]];
      case 'open': return [tr('Open again: {list}', { list: names(w.list) }), [...pay, ...gains(w.gain)]];
      case 'tax': return [tr('Tax {a} % → {b} %', { a: city.tax, b: w.tax }), [...gains(w.gain), ...(w.gain.happy ? [tr('happiness {n}', { n: points(w.gain.happy) })] : [])]];
      case 'sell': {
        const what = w.what === 'homes' ? tr('Sell empty homes: {n}', { n: w.list.length }) : w.what === 'roads' ? tr('Sell roads nobody needs: {n}', { n: w.roads.length }) : tr('Sell: {list}', { list: names(w.list) });
        const lost = sum(w.list, (b) => def(b).price) - sum(w.list, (b) => -demolishCost(b));
        return [what, [tr('{cost} now', { cost: costText(w.cost) }), ...gains(w.gain), ...(lost > 0 ? [tr('lost: {cost}', { cost: money(lost) })] : [])]];
      }
      case 'rebuild': return [w.n < w.all ? tr('Rebuild {n} of {all}', { n: w.n, all: w.all }) : w.what === 'homes' ? tr('Rebuild the homes: {n}', { n: w.n }) : w.n > 1 ? tr('Rebuild all: {n}', { n: w.n }) : tr('Rebuild it'), pay];
      case 'repair': return [w.n < w.all ? tr('Repair {n} of {all}', { n: w.n, all: w.all }) : w.n > 1 ? tr('Repair all: {n}', { n: w.n }) : tr('Repair it'), pay];
      case 'credit': return [kind === 'burned' ? tr('Rebuild on credit: {n} of {all}', { n: w.n, all: w.all }) : tr('Repair on credit: {n} of {all}', { n: w.n, all: w.all }),
        [tr('debt: {cost}', { cost: money(w.debt) }), tr('their people come home: {n}', { n: number(w.people) }), ...(w.gain.month > 0 ? [tr('{cost} a month', { cost: signed(w.gain.month) })] : []), tr('months to pay it back: {n}', { n: w.back })]];
      case 'wall': return [tr('Build a wall on this shore'), [...pay, w.n ? tr('still in the water\'s reach: {n} of {all}', { n: w.n, all: w.all }) : tr('no flood gets past it')]];
      case 'place': return [tr('Build a fire station here'), [...pay, tr('buildings it would protect: {n}', { n: w.guard })]];
      case 'move': return [tr('Move: {name}', { name: tr(def(w.b).name) }), [...pay, tr('houses in its smoke: {n}', { n: w.n })]];
      case 'upgrade': return [tr('{name} → {next}', { name: tr(def(w.b).name), next: tr(nextLevelOf(w.b).name) }), [...pay, w.why === 'desks' ? tr('desks it fills in the offices: {n}', { n: number(w.n) }) : crowd(w), ...(w.short ? [] : gains(w.gain))]];
      default: if (w.why === 'wall') return [tr('Build the wall by hand'), [tr('{cost} a tile', { cost: money(w.cost) }), tr('go to the place')]];
        if (w.why === 'crowd') return [tr('One more: {name}', { name: tr(BUILDINGS[w.type].name) }), [...pay, crowd(w)]];
        return [w.type === 'road' ? tr('Draw a road') : w.type === 'park' ? tr('Build a park') : w.type === 'shop' ? tr('Build a shop') : tr('Build a factory'),
        [...pay, w.why === 'road' ? tr('homes without a road: {n}', { n: w.n }) : w.why === 'work' ? tr('residents without work: {n}', { n: w.n }) : w.why === 'bare' ? tr('homes without a park: {n}', { n: w.n }) : tr('homes without a shop: {n}', { n: w.n })]];
    }
  }

  function render() {
    const t = trouble();
    if (!t) { close(); return; }
    const now = cityKey() + I18N.lang + run.speed;
    if (now === key) return;
    key = now;
    ways = wayOut(t);
    const [title, figures, then] = story(t);
    const rows = ways.map((w, i) => {
      const [name, facts] = words(w);
      return '<button class="way' + (i === 0 && !w.short ? ' first' : '') + '" data-way="' + i + '" tabindex="-1"' + (w.short ? ' disabled' : '') + '><b>' + name + '</b><span>' + facts.join(' · ') + '</span>' +
        (w.short ? '<span class="short">' + tr('You need {cost} more.', { cost: money(w.short) }) + '</span>' : '') + '</button>';
    });
    if (!ways.length) rows.push('<p class="fine">' + tr('Nothing to do now: wait a month.') + '</p>');
    const html = '<h2><span>' + (t.kind === 'rising' ? '🌊 ' : '⚠️ ') + title + '</span><button class="x" data-act="close" tabindex="-1" aria-label="' + tr('Close') + '">✖</button></h2>' +
      '<div class="wrong">' + (figures ? '<p class="lead">' + figures.replace(/−\$/g, '−\u2060$') + '</p>' : '') + '<p>' + then + '</p>' + (run.speed ? '' : '<p class="fine">' + tr('Time stands still while you decide.') + '</p>') + '</div>' +
      '<div class="ways">' + rows.join('') + '</div>';
    if (html !== shown) card.innerHTML = shown = html;
  }

  // ---------- open, close, and by itself ----------
  function open(k) {
    kind = k;
    if (!trouble()) { kind = null; return; }
    shown = key = '';
    if (card.hidden && run.speed) { held = run.speed; run.speed = 0; }
    card.hidden = false;
    card.scrollTop = 0;
    render();
  }
  function close() {
    if (card.hidden) return;
    card.hidden = true;
    kind = null;
    if (held !== null && !run.speed) run.speed = held;
    held = null;
  }
  // a city or a language changed, or the month went on
  function refresh() {
    if (card.hidden) return;
    if (run.speed) held = null;          // the player let the time run again: closing leaves it so
    render();
  }

  // Told once per trouble: city.told[kind] = { at: the month, on: it still goes on }. Again after it ended, a year later at
  // the soonest; damage: whenever a disaster hit BIG_DAMAGE buildings. Money and people are looked at when a month
  // ends, not while the player is spending; `free`: nothing else is open or being placed.
  let due = false, rescued = false;
  GameEvents.on('month', () => { due = true; });
  GameEvents.on('rescued', () => { if (city.told) delete city.told.helped; rescued = true; });
  function watch(free) {
    if (city.flood || city.buildings.some((b) => b.fire && !isProtected(b))) return;
    const now = current(), told = city.told = city.told || {};
    for (const k in told) if (told[k].on && !now.some((t) => t.kind === k)) told[k].on = false;
    if (!free) return;
    // the region's help first: it is why the others are as they are
    for (const t of rescued ? now.filter((x) => x.kind === 'helped') : now) {
      const damage = t.kind === 'burned' || t.kind === 'damaged', old = told[t.kind];
      if (!damage && !due) continue;
      if (t.kind === 'rising' && !t.wall) continue;        // nothing to decide: its chip is enough
      if (t.kind === 'debt' && t.balance >= 0 && !t.slow) continue;
      if (t.kind === 'leaving' && now.some((x) => x.kind === 'helped')) continue;       // it has just been told what comes
      // every flood is told; the others not again within a year, unless the damage is big
      if (old && (old.on || city.month < old.at + (t.kind === 'rising' || damage && t.n >= BIG_DAMAGE ? 0 : TOLD_AGAIN))) continue;
      told[t.kind] = { at: city.month, on: true };
      rescued = false;
      open(t.kind);
      return;
    }
    due = rescued = false;
  }

  mouseOnly(card);
  card.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'close') { close(); return; }
    const w = ways[+b.dataset.way];
    if (!w || w.short) return;
    if (takeWay(w)) {
      refreshStats();
      // people come and go with the months: nothing more to see on this card now
      if (kind === 'leaving' || kind === 'empty') close(); else refresh();
      if (w.act === 'tax') Hud.showBanner(tr('The tax is now {n} %.', { n: w.tax }));
      return;
    }
    close();
    if (w.act === 'move') WayOut.onMove(w.b);
    else if (w.act === 'place') WayOut.onPlace(w);
    else WayOut.onTool(w);
  });

  return { open, close, refresh, watch, current, chip, onTool: () => {}, onPlace: () => {}, onMove: () => {}, get isOpen() { return !card.hidden; }, get kind() { return kind; } };
})();
