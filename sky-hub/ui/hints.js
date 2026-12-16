'use strict';

// Sky Hub — the first-game hints (session 5): a small card under the HUD's right side, in the style of the news lines,
// that never stops the game and never covers the tray or the build bar (on a phone it sits beside the tray, below the
// banner when one shows). Two kinds:
//   · the build guide — from what the airport still lacks (Market.works and the warnings of sim/placement.js), the
//     next step to the smallest airport that works, in the order the game asks: a terminal, the apron against its front, stands, a
//     runway, the taxiway joining the stands to it, the terminal's road to the highway, a tower, a fire station, then "wait a few nights". It
//     makes the tool glow in the build bar (BuildBar.hint) and its button picks it; it stays until the step is done
//     (✖ skips that step for good), and it adds the loan when the money cannot pay the tool;
//   · the firsts — the first offer, the first tray task, the first night report after a played day, the first new
//     rank, the first time the tray overflows (teams, or Q before rank 2), the first time the money goes below zero
//     (a loan), round 6 · group 2: the first system failure and the first queue that stays long with every desk open: each shown once, for HINT_MS, with a button to the screen it is about;
//     round 7 · Л: the first integrated failure that stops the others while no backup servers are bought (its button opens their row).
// Round 7 · group B (docs/game-ui.md rules 12 and 14): the stage hints come in every game — what was seen is kept in the game's save
// (`game.ui.hintsSeen`; an older save takes the device's old `hintsSeen` of skyHub.settings.v1 once), and a hint counts as seen only after it
// was on screen HINT_SEEN_MS (or its ✖ or its button was pressed); one cut short by a screen goes back to the front of the queue. One window
// at a time: a hint waits, hidden and with its time stopped, while a building's card, the night report, a confirm bar, a question, the meters'
// pop-up, the map modes' menu, the later list or an ask's detail is open, and a new one does not open meanwhile; the hint and the owner's asks
// never cover each other (body.hintOver puts the asks out of sight while the hint lies over them). `hints: false` in the settings turns them
// all off (the First-game hints switch on the start screen and in the pause; switching them on again shows them all again, and so does the
// hint's own "No more hints" switch them off). game.js calls Hints.update every frame and Hints.start when a game starts or continues.

const Hints = (() => {
  const box = document.getElementById('hint');
  let cur = null;           // on screen: { id, icon, text, act, go, tool, event, until }
  let html = '';
  let askOff = false;        // (round 9 · 28) "No more hints" pressed: the card asks before every hint goes
  let checkAt = 0, gapUntil = 0, startAt = 0, lastFrame = 0;
  const queue = [];         // the firsts waiting to show (ids)

  // ---------- the setting ----------
  const on = () => Settings.get('hints') !== false;
  // (round 7 · group B) what this game has seen: game.ui.hintsSeen (null in a save from before: the device's list, once)
  function seenMap() {
    if (!game) return {};
    if (!game.ui) game.ui = { hintsSeen: null, tucked: [] };
    if (!game.ui.hintsSeen) game.ui.hintsSeen = Object.assign({}, Settings.get('hintsSeen') || {});
    return game.ui.hintsSeen;
  }
  const seen = (id) => !!seenMap()[id];
  function mark(id) { if (game) seenMap()[id] = 1; }
  function setOn(v) {
    Settings.set('hints', !!v);
    if (v) { Settings.set('hintsSeen', {}); if (game) { seenMap(); game.ui.hintsSeen = {}; } }
    queue.length = 0;
    hide();
    sync();
  }
  function sync() {
    document.querySelectorAll('[data-hints]').forEach((b) => b.classList.toggle('on', (b.dataset.hints === 'on') === on()));
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-hints]');
    if (b) { setOn(b.dataset.hints === 'on'); Sfx.click(); }
  });

  // ---------- the firsts ----------
  const phone = () => isCoarsePointer || window.innerHeight < 520 || window.innerWidth < 760;
  const trayFull = () => game.day && game.phase === 'day' && game.day.tasks.length > (phone() ? TRAY_SHOW_PHONE : TRAY_SHOW);
  const FIRSTS = {
    offer: {
      still: () => !!(game.offer && AIRLINES[game.offer.airline]),
      make: () => ({ icon: '✉️', text: tr('An airline wants to fly here: open its offer at the bottom and accept it. Its first flights come today if there is time, else tomorrow.'), act: tr('Open'), go: () => openScreen('airlines') })
    },
    task: {
      still: () => !!(game.day && game.phase === 'day' && game.day.tasks.length),
      make: () => ({ icon: '⏳', text: tr('Your first task is in the tray on the left: tap it before its ring runs out. For a landing plane the green stands light up: tap one, or drag the plane onto one.') })
    },
    night: {
      still: () => true,
      make: () => ({ icon: '🌙', text: tr('The night report in the corner: the month\'s money and what changed. The rest of the month passes at night.') })
    },
    rank: {
      still: () => true,
      make: () => ({ icon: '📈', text: tr('A new rank: bigger buildings and services are open. Development shows what each one opens and what pays back.'), act: tr('Development'), go: () => openScreen('development') })
    },
    // (round 5 · group 2) the first "send the fuel truck" task with no fuel farm: where the truck comes from, and what a farm of your own does
    fuel: {
      still: () => !game.buildings.some((b) => b.type === 'fuel' && !b.build) && !!game.day && game.phase === 'day',
      make: () => ({ icon: '⛽', text: tr("There is no fuel farm yet, so the supplier's truck fuels the planes and the fuel fee is not yours. A fuel farm (the Ground services tab) comes with a truck of your own: then every refuelling pays you."),
        act: tr('Show me'), go: () => { BuildBar.show(); BuildBar.pick('fuel', true); } })
    },
    // … and when all the airport's trucks were busy often enough: the supplier's truck took the fee, another truck of your own earns it
    trucks: {
      still: () => { const i = Turnaround.fuelInfo(); return !!i.farm && i.canBuy && i.lostPerDay >= FUEL_HINT_MIN; },
      make: () => {
        const i = Turnaround.fuelInfo();
        return { icon: '⛽', text: tr('All your fuel trucks were busy: the supplier\'s truck fuelled about {n} flights a day, and its fee, up to {money} a month, was not yours. A truck costs {price}.', { n: Math.round(i.lostPerDay), money: fmtMoney(i.earn), price: fmtMoney(i.price) }),
          act: tr('Fuel farm'), go: () => { if (i.farm) { BuildBar.pick(null); Cards.open(i.farm); } } };
      }
    },
    // session 4 · A2: rank 2 opens the people: the owner asks for the first team, and the second terminal wants a loan
    team: {
      still: () => game.rank >= LEVEL_RANK[1] && !(game.people && People.teams().length) && !!Systems.busiest(),
      // (round 7 · group B) it names the busiest service and its button lands on that service's Hire (it opened the empty Departments tab before)
      make: () => { const b = Systems.busiest(); return { icon: '👷', text: tr('Teams are open: hire one for {service} and its tasks leave your tray. A loan (🪙 Money) pays for the second terminal.', { service: b ? tr(DOMAINS[b.dom].name) : '' }), act: tr('Hire a team'), go: () => OpsCenter.openHire() }; }
    },
    overflow: {
      still: trayFull,
      make: () => (game.rank >= LEVEL_RANK[1]
        ? { icon: '👷', text: tr('The tray is overflowing: hire a team for the busiest service and its tasks leave your tray.'), act: tr('Hire a team'), go: () => OpsCenter.openHire() }
        : { icon: '👷', text: tr('The tray is overflowing: Q does the oldest task. From rank {n} teams can take tasks off your tray.', { n: LEVEL_RANK[1] }) })
    },
    // (round 6 · group 2) the first system failure: what it is, what it costs, what helps (the badge and the Ops centre say it again)
    failure: {
      still: () => !!game.day && game.phase === 'day' && Systems.list().some((k) => Systems.down(k)),
      make: () => ({ icon: '🔧', text: tr('A system broke down. Its staff do the work by hand as far as their drill goes and the rest of its tasks come to your tray; it is mended by itself in a while. A drill day (👷 Services) makes the next breakdown cost less.'),
        act: tr('Services'), go: () => { const d = Systems.list().find((k) => Systems.down(k)); openScreen('services', d ? { dom: d } : null); } })
    },
    // (round 6 · group 8) the first failure after rank 3 with no technical service: what it does and where it is
    service: {
      still: () => !!game.day && game.phase === 'day' && TechService.open() && TechService.level() === 0 && Systems.list().some((k) => Systems.down(k)),
      make: () => { const c = TechService.check(1), f = TechService.forecast(0), g = TechService.forecast(1); return { icon: '🛠️', text: tr('Systems break down often at higher ranks (about {a} times a year with yours). A technical service (👷 Services) cuts that to about {b} and mends them sooner, and its engineers can mend a failure at once for a fee. The first level costs {price}.', { a: Math.round(f.fails), b: Math.round(g.fails), price: fmtMoney(c.price) }),
        act: tr('Services'), go: () => openScreen('services', { dom: 'service' }) }; }
    },
    // (round 7 · Л) the first integrated failure that stops the others with it, while no backup servers are bought: what they would do and where they are
    backup: {
      still: () => !!game.day && game.phase === 'day' && Redundancy.offered() && Systems.list().some((k) => Systems.down(k) && Systems.down(k).why === 'linked'),
      make: () => { const n = Systems.list().filter((k) => Systems.down(k)).length; return { icon: '💾', text: tr('One integrated system failed and stopped {n} services at once. Backup servers (👷 Services, {price}) take over when a system fails: breakdowns are rarer and a failure stops only its own service.', { n, price: fmtMoney(Redundancy.price()) }),
        act: tr('Backup servers'), go: () => openScreen('services', { dom: 'backup' }) }; }
    },
    // … and the first queue that stays long with every desk open (the red badge shows it; before this it was a pop-up every hour)
    queue: {
      still: () => !!game.day && game.phase === 'day' && Passengers.longQueues().length > 0,
      make: () => {
        const q = Passengers.longQueues()[0];
        return { icon: '⏳', text: tr('A queue stays long and every desk of it is open: it needs more counters, lanes or booths, or a bigger terminal. The red badge at the top left shows where.'),
          act: q ? tr('Open the terminal') : null, go: q ? () => Cards.open(q.b) : null };
      }
    },
    debt: {
      still: () => game.money < 0,
      make: () => (Loans.room() > 0
        ? { icon: '🪙', text: tr('The money is below zero: take a loan (🪙 Money) to pay the wages, and drop what does not pay. Months in the red bring the owner\'s letters.'), act: tr('Money'), go: () => openScreen('finance', { focus: 'loan' }) }
        : { icon: '🪙', text: tr('The money is below zero and the loan is at its limit: sell or cut what does not pay (🪙 Money shows the lines). Months in the red bring the owner\'s letters.'), act: tr('Money'), go: () => openScreen('finance', { focus: 'loan' }) })
    }
  };
  // track C: the first time in a game the money cannot pay what the player tries to build (a refusal, or a tool picked
  // that costs more than the money): the loan, right then — shown once a game, not remembered in hintsSeen
  let poorAt = null, poorTold = false;
  FIRSTS.poor = {
    still: () => !!poorAt && game.money <= poorAt.money && !game.loan,
    make: () => ({ icon: '🪙', text: tr('{lack}. The bank lends it: open 🪙 Money and take a loan (at {p} % a year), then build on.', { lack: Lacks.money(poorAt.money + poorAt.short, poorAt.money).text, p: Math.round(LOAN_RATE * 100) }) + (phone() ? '' : ' ' + tr(LOAN_LATER)),
      act: tr('Money'), go: () => openScreen('finance', { focus: 'loan' }) })
  };
  // … and the first refusal of a building by the runway's strip or approach zone: move the runway (its card's Move is free)
  let stripTold = false;
  FIRSTS.strip = {
    still: () => game.buildings.some((b) => b.type === 'runway'),
    make: () => ({ icon: '🛬', text: tr('Move the runway towards the edge of your plot: tap it, then Move on its card (free; at night, or when no aircraft are about). The buildings go beside the strip, not under it.'),
      act: tr('Show the runway'), go: () => { const b = game.buildings.find((x) => x.type === 'runway'); if (b) { BuildBar.pick(null); Cards.open(b); } } })
  };
  // the ground rules, once, as soon as the first runway stands: five short lines (the same as How to play)
  // (round 5 · H5) it stays HINT_RULES_MS, or until the next building or line is ordered; on a phone two short lines
  FIRSTS.rules = {
    ms: HINT_RULES_MS,
    still: () => game.buildings.some((b) => b.type === 'runway'),
    make: () => ({ icon: '🧭', text: phone()
      ? [tr('Keep clear: {n} tiles beside the runway and {a} beyond its ends.', { n: RUNWAY_STRIP, a: APPROACH_LEN }), tr('Build on your own land.')].join('\n')
      : [tr('Wind: along the main wind; across it a runway closes on windy days.'), tr('Approach zone: nothing tall (tower, terminal) in the {n} tiles beyond each end.', { n: APPROACH_LEN }),
        tr('Safety strip: {n} tiles on each side stay empty.', { n: RUNWAY_STRIP }), tr('Noise: houses under the approach cost Neighbours points (N shows them).'), tr('Land: build only on your own, lighter land; Buy land adds more.')].join('\n') })
  };
  // the next thing the player orders ends the rules' hint: the build guide's next step takes its place
  const ordered = () => { if (cur && cur.id === 'rules') { hide(); } };
  GameEvents.on('placed', ordered);
  GameEvents.on('lineBuilt', ordered);
  GameEvents.on('moved', ordered);
  const PER_GAME = { poor: 1, strip: 1 };    // shown once a game, not remembered in hintsSeen
  function showAtOnce(id) {
    queue.length = 0;
    cur = null;       // it shows at once, over the guide
    want(id);
    checkAt = 0; gapUntil = 0;
  }
  function poor(short) {
    if (!game || poorTold || !on() || !(short > 0) || game.loan || !(Loans.room() > 0)) return;
    poorTold = true;
    poorAt = { money: game.money, short };
    showAtOnce('poor');
  }
  function strip() {
    if (!game || stripTold || !on() || !FIRSTS.strip.still()) return;
    stripTold = true;
    showAtOnce('strip');
  }
  const FIRST_ORDER = ['poor', 'strip', 'task', 'fuel', 'offer', 'debt', 'failure', 'backup', 'service', 'queue', 'overflow', 'rules', 'team', 'rank', 'trucks', 'night'];   // round 7 · group B: the first team before the rank's general hint
  function want(id) { if (on() && (!seen(id) || PER_GAME[id]) && queue.indexOf(id) < 0 && (!cur || cur.id !== id)) queue.push(id); }
  GameEvents.on('night', (e) => { if (e.report && e.report.day && e.report.day.flights) want('night'); });
  GameEvents.on('rank', (e) => { if (e.rank > e.from) { want('rank'); if (e.rank === LEVEL_RANK[1]) want('team'); } });

  // ---------- the build guide ----------
  function step(id, icon, text, tool) {
    let t = text;
    const T = tool && TOOL_BY_ID[tool];
    if (T && BuildBar.toolPrice(T) > game.money) t += ' ' + tr('Short of money? 🪙 Money gives a loan.');
    return { id: 'build.' + id, icon, text: t, tool, act: T ? tr('Show me') : null, go: T ? () => { BuildBar.show(); BuildBar.pick(tool, true); } : null };
  }
  function guide() {
    if (game.rank > 1 || Object.keys(game.airlines || {}).length || Market.works().ok) return null;
    const B = game.buildings;
    // (round 5 · group 3) the order the game asks for: the terminal, the apron against its front, the stands, the runway, the taxiway,
    // then the road, the tower, the fire station — whatever order the player really built in, the guide asks for the first thing missing
    const terms = B.filter((b) => b.type === 'terminal');
    if (!terms.length) return step('terminal', '🏢', tr('First a terminal: pick the domestic terminal and set it in the middle of your plot, its front towards the long edge where the runway will go. ↻ or T turns it.'), 'terminalDom');
    const noApron = tr('No apron on the plane side'), noRoad = tr('No road'), farRoad = tr('The road does not reach the highway'), unlinked = tr('Not connected to a runway');
    const tw = terms.map((t) => needsWarnings('terminal', t, t.dir, t));
    if (tw.every((w) => w.indexOf(noApron) >= 0)) {
      return game.layer.indexOf(L_APRON) < 0
        ? step('apron', '🏗️', tr('Now the apron, beside the terminal: drag a rectangle against its front, on the blue strip.'), 'apron')
        : step('airside', '🏗️', tr('The terminal\'s plane side must touch the apron: pour the apron up to it.'), 'apron');
    }
    const stands = B.filter((b) => STAND_TYPES[b.type]);
    if (!stands.length) return step('stands', '🛩️', tr('Put stands on the apron: each one parks a plane. Three are a good start.'), 'standC');
    if (!B.some((b) => b.type === 'runway')) return step('runway', '🛬', tr('Now the runway: pick the {len} runway and put it at the edge of your plot, along its long side, inside the outline, past the apron. The ghost shows the noise it would make over houses.', { len: tr('{n} m', { n: fmtNum(RUNWAY_LENGTHS[0]) }) }), 'runway1800');
    if (game.layer.indexOf(L_TAXIWAY) < 0) return step('taxiway', '🛣️', tr('Now a taxiway from the runway to the apron: drag it from the side of the runway to where the planes will park.'), 'taxiway');
    if (stands.every((b) => needsWarnings(b.type, b, b.dir, b).indexOf(unlinked) >= 0) || tw.every((w) => w.indexOf(unlinked) >= 0)) {
      return step('link', '🛣️', tr('The apron is not joined to the runway: draw a taxiway between them.'), 'taxiway');
    }
    if (tw.every((w) => w.indexOf(noRoad) >= 0 || w.indexOf(farRoad) >= 0)) {
      return tw.some((w) => w.indexOf(farRoad) >= 0)
        ? step('road2', '🚗', tr('The road does not reach the highway yet: draw it on to the highway.'), 'road')
        : step('road', '🚗', tr('Draw a road from the terminal\'s other side to the highway.'), 'road');
    }
    if (!B.some((b) => b.type === 'towerS' || b.type === 'towerL')) return step('tower', '🗼', tr('Build a control tower: no flights without one. Keep it out of the runway\'s approach.'), 'towerS');
    if (!B.some((b) => b.type === 'fire')) return step('fire', '🚒', tr('Build a fire station: no flights without firefighters.'), 'fire');
    if (game.offer) return null;      // round 3 · U7: no "speed up" while an airline's offer waits for its answer
    return step('wait', '🌙', tr('Everything is placed. Big buildings take a few nights: speed up time (4) and the months fly by.'), null);
  }

  // ---------- on screen ----------
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  function show(h) {
    if (!cur || cur.id !== h.id) askOff = false;
    cur = h;
    const s = askOff
      ? '<span class="hIcon">' + h.icon + '</span><div class="hMain"><p>' + esc(tr('Turn every hint off? Hints in the pause menu turns them on again.')) + '</p><div class="hActs">' +
        '<button class="btn small" data-hact="offNo">' + esc(tr('Keep the hints')) + '</button><button class="hOff" data-hact="offYes">' + esc(tr('Turn them off')) + '</button></div></div>'
      : '<span class="hIcon">' + h.icon + '</span><div class="hMain"><p>' + esc(h.text) + '</p><div class="hActs">' +
      (h.act ? '<button class="btn small" data-hact="go">' + esc(h.act) + '</button>' : '') +
      '<button class="hOff" data-hact="off">' + esc(tr('No more hints')) + '</button></div></div>' +
      '<button class="x" data-hact="x" aria-label="' + esc(tr('Close')) + '">✖</button>';
    if (s !== html) { html = s; box.innerHTML = s; }
    box.classList.toggle('guide', !h.event);
    box.hidden = false;
    BuildBar.hint(h.tool || null);
  }
  function hide() {
    if (cur) gapUntil = performance.now() + HINT_GAP_MS;
    cur = null;
    box.hidden = true;
    BuildBar.hint(null);
    document.body.classList.remove('hintOver');
    document.querySelectorAll('.underHint').forEach((e) => e.classList.remove('underHint'));
  }
  // (round 7 · group B, rule 12) another window is open over the map: a hint waits for it to close
  const open = (id) => { const e = document.getElementById(id); return !!e && !e.hidden; };
  function busy() {
    return !!Cards.building || open('nightCard') || open('confirmBar') || open('askBox') || open('hudPop') || open('modeMenu') || open('laterPanel') ||
      (typeof AskLine !== 'undefined' && AskLine.detailOpen) ||
      (phone() && typeof BuildInfoUI !== 'undefined' && BuildInfoUI.open);   // (round 7 · Д+Е) a phone: the build tool's panel, unfolded, is the one text block
  }
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-hact]');
    if (!b || !cur) return;
    const h = cur;
    if (b.dataset.hact === 'go' && h.go) { if (h.event) { if (!PER_GAME[h.id]) mark(h.id); hide(); } h.go(); }
    else if (b.dataset.hact === 'x') { if (!PER_GAME[h.id]) mark(h.id); hide(); Sfx.click(); }
    else if (b.dataset.hact === 'off') { askOff = true; show(h); Sfx.click(); }
    else if (b.dataset.hact === 'offNo') { askOff = false; show(h); Sfx.click(); }
    else if (b.dataset.hact === 'offYes') { askOff = false; setOn(false); Hud.banner(tr('Hints are off: Hints in the pause menu turns them on again')); Sfx.click(); }
  });
  // under the banner while one shows over the same place (a phone in portrait), else under the HUD
  function place() {
    const hud = document.getElementById('hud').getBoundingClientRect(), bn = document.getElementById('banner');
    let top = Math.round(hud.bottom) + 8;
    if (bn.style.opacity === '1') {
      const r = bn.getBoundingClientRect(), h = box.getBoundingClientRect();
      // … unless that pushes it onto the goals or the build bar (a short screen): then the banner, for its few seconds, covers its top
      const pushed = Math.round(r.bottom) + 6, nt = document.getElementById('notices').getBoundingClientRect(), bt = document.getElementById('buildbar').getBoundingClientRect().top;
      const floor = Math.min(nt.height > 0 && nt.right > h.left ? nt.top : 1e5, bt || 1e5);
      if (r.right > h.left && r.left < h.right && r.bottom + 6 > top && pushed + h.height < floor - 4) top = pushed;
    }
    const v = top + 'px';
    if (box.style.top !== v) box.style.top = v;
    // the night report (bottom right, tall with an owner's letter) wins the corner: the hint waits, unseen, until it closes
    const nc = document.getElementById('nightCard'), n = nc.hidden ? null : nc.getBoundingClientRect(), hh = box.getBoundingClientRect();
    // (round 5 · H4) a phone shows one block of text at a time: the ghost's tip (and the ghost being placed) first, then the
    // banner, then the hint — which waits, unseen, and its time does not run meanwhile (update)
    const small = phone() && (Placing.busy || document.getElementById('tip').style.display === 'block' || parseFloat(getComputedStyle(bn).opacity) > 0.02);
    const veil = small || busy() || (!!n && n.left < hh.right && n.right > hh.left && top + hh.height + 4 > n.top);
    box.classList.toggle('veiled', veil);
    // (round 7 · group B) the owner's asks under the hint step out of sight while it shows (visibility only: they keep their place, so this is measured the same every frame)
    const over = !veil && ['askLine', 'laterChip'].some((id) => {
      const e = document.getElementById(id);
      if (!e || e.hidden) return false;
      const r = e.getBoundingClientRect(), b = box.getBoundingClientRect();
      return r.width > 0 && r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top;
    });
    document.body.classList.toggle('hintOver', over);
    // (final pass: the offer plate lay over the hint's bottom on a phone) the offer and the people notices under the hint wait out of sight too, each on its own
    for (const id of ['offerNotice', 'peopleNotice']) {
      const e = document.getElementById(id);
      if (!e) continue;
      const r = e.getBoundingClientRect(), b = box.getBoundingClientRect();
      e.classList.toggle('underHint', !veil && !e.hidden && r.width > 0 && r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top);
    }
  }

  // ---------- every frame ----------
  function update(playing) {
    if (!playing || !game || !on()) {
      lastFrame = 0; document.body.classList.remove('hinting'); document.body.classList.remove('hintOver');
      document.querySelectorAll('.underHint').forEach((e) => e.classList.remove('underHint'));
      // (round 7 · group B) a screen opened over a stage hint that was not read yet: it goes back to the front of the queue and comes again after
      if (cur && cur.event && game && on() && !cur.marked && queue.indexOf(cur.id) < 0) queue.unshift(cur.id);
      if (cur || !box.hidden) { cur = null; box.hidden = true; BuildBar.hint(null); }
      return;
    }
    const now = performance.now();
    box.classList.toggle('under', !!Cards.building);
    if (!box.hidden) place();
    // body.hinting: a short landscape screen (styles.css) puts the goals away while a hint takes their place
    document.body.classList.toggle('hinting', !box.hidden && !Cards.building && !box.classList.contains('veiled'));
    // the rules' hint goes at the next action: a building or a line ordered (ordered), or another tool picked
    if (cur && cur.id === 'rules' && BuildBar.tool !== cur.toolAt) { hide(); return; }
    // a first that waits behind the tip, the banner or the night card is not on screen: its time does not run
    if (cur && cur.event && box.classList.contains('veiled') && lastFrame) cur.until += now - lastFrame;
    // (round 7 · group B) … and it counts as seen once it was on screen HINT_SEEN_MS
    else if (cur && cur.event && !box.hidden && lastFrame && !cur.marked) {
      cur.shown = (cur.shown || 0) + now - lastFrame;
      if (cur.shown >= HINT_SEEN_MS) { cur.marked = true; if (!PER_GAME[cur.id]) mark(cur.id); }
    }
    lastFrame = now;
    if (now - checkAt < HINT_CHECK_MS || now < startAt) return;
    checkAt = now;
    // the firsts the game is in now
    if (FIRSTS.offer.still()) want('offer');
    if (FIRSTS.task.still()) want('task');
    if (trayFull()) want('overflow');
    // (round 5 · group 2) a refuelling task waits in the tray and the airport has no fuel farm; later, the trucks it has were too few too often
    if (game.phase === 'day' && game.day && FIRSTS.fuel.still() && game.day.tasks.some((k) => k.kind === 'turn')) want('fuel');
    if (FIRSTS.trucks.still()) want('trucks');
    if (game.money < 0) want('debt');
    if (game.phase === 'day' && game.day && FIRSTS.failure.still()) want('failure');
    if (game.phase === 'day' && game.day && FIRSTS.backup.still()) want('backup');
    if (game.phase === 'day' && game.day && FIRSTS.service.still()) want('service');
    if (game.phase === 'day' && game.day && FIRSTS.queue.still()) want('queue');
    if (FIRSTS.rules.still() && game.rank === 1 && !game.stats.firstFlight) want('rules');
    // a first on screen stays its time (or until it no longer applies: the offer answered)
    if (cur && cur.event) {
      // round 3 · U7: the offer's hint stays until the offer is answered (it was gone after HINT_MS, with the offer still waiting)
      if (cur.id === 'offer' && FIRSTS.offer.still()) return;
      if (now < cur.until && (FIRSTS[cur.id].still() || now < cur.until - (FIRSTS[cur.id].ms || HINT_MS) + 3000)) return;
      hide();
      return;
    }
    if (now < gapUntil) return;
    // (round 7 · group B, rule 12) nothing new opens over another window: the queue waits
    if (queue.length && (busy() || (phone() && Placing.busy))) return;
    // what needs the hands now first
    queue.sort((a, b) => FIRST_ORDER.indexOf(a) - FIRST_ORDER.indexOf(b));
    while (queue.length) {
      const id = queue.shift();
      if ((seen(id) && !PER_GAME[id]) || !FIRSTS[id].still()) continue;
      show(Object.assign({ id, event: true, shown: 0, marked: false, toolAt: BuildBar.tool, until: now + (FIRSTS[id].ms || HINT_MS) }, FIRSTS[id].make()));
      place();
      return;
    }
    const g = guide();
    if (g && !seen(g.id)) {
      const was = cur && cur.id;
      show(g);
      if (was !== g.id) place();
    } else if (cur) hide();
  }
  // a game starts or goes on: the first hint after a moment
  function start() { startAt = performance.now() + HINT_FIRST_MS; queue.length = 0; if (cur) hide(); gapUntil = 0; poorTold = false; poorAt = null; stripTold = false; }

  // the language changed: a first on screen is written again (the guide is at its next look)
  function refresh() { if (cur && cur.event) show(Object.assign({}, cur, FIRSTS[cur.id].make())); }

  return { update, start, refresh, sync, setOn, poor, strip, get on() { return on(); }, get current() { return cur; } };
})();
