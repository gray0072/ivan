'use strict';

// Sky Hub — the services' list of the Services screen (round 7 · group В: it was the Ops centre, a tab of the Finance screen; SPEC.md › Screens:
// "Services"; › Hands, people, automation): every service of the ladder in one list (Systems.ids(): snow and de-icing only where it snows)
// — its level as a step control (0 By hand · 1 People · 2 System · 3 Integrated; a locked step says the rank that
// opens it), who does the work now and its share of the month's efficiency, its status (on strike, a strike called for
// tomorrow, a system down and until when, the drill %, the vetting of new staff, people away today, no chief yet) and
// the payback of its next system at today's traffic and at double (Systems.payback: "never" in red). A tap on a step
// opens the service's detail: what that level costs (Systems.check: the price, recruiting, severance or retraining, a
// refund, the jobs and the month's wages, IT and licence before and after), the payback, and — when the step frees
// jobs — the choice Retrain or Fire with what each costs and does to morale, the unions and the Neighbours; then the
// button that does it (Actions.setLevel). A Drill button for each system whose staff forgot the manual way, Drill all
// at the top; round 6 · group 2: a card for every system that is down (what it means now, until when, what helps); round 6 · group 8: the technical service's row at the top of the list (its ladder 0–3, the breakdowns a year and the minutes a failure lasts before → after, the price, the crew and parts a month) and the failure card's Express repair button (price and minutes saved; a refusal says what is lacking).
// Round 7 · group B (the son: "a team can be hired only at rank 3"): before rank LEVEL_RANK[1] one card ("From rank 2 you hire teams here") and the services
// with their tasks a day, no ladders; from then, while no team is hired, a callout on top names the busiest service (Systems.busiest) with its price and a
// button that opens it at step 1; step 1 of a service still by hand reads "Hire · <price>"; a locked step is a padlock with its level's name and the ranks
// are one line above the list; the technical service is hidden before SERVICE_RANK, then the LAST row, folded to one line while there is no system.
// Round 7 · group В (the menus regrouped; docs/game-ui.md rules 1, 5, 6): the Ops centre and the Departments are one list. The four tiles are one line on top;
// the rows go in the order of "needs you" (`arrange`: down now, a strike, talks or candidates waiting, tasks by hand, the lowest efficiency), each folded to
// its name, level, efficiency, ONE action (Hire / System / Integrated / Drill / Train) and its department inline (PeopleUI.inline: the chief and the
// team's mood, talks, candidates); a tap unfolds the ladder with its prices, the detail and the department's card behind "More about the team"
// (PeopleUI.card); the IT department is a row of its own, the technical service the last one.
// Round 7 · Л (the owner: "show the chance of a failure on the staff and the systems; now only the efficiency is shown"): every system's row says its
// breakdowns a year and the last one, an integrated one how many services one failure stops (`riskLine`, Systems.risk), a team its strike risk when it is
// medium or high (low too when unfolded; People.strikeRisk); the ladder's detail shows a system's breakdowns a year and, for the integrated step, how
// many services one failure will stop; a shared failure is one card (the systems it took down are in their cause's card, counted past three) with a
// link to the backup servers, which have their own row after the technical service (`backupRow`, from REDUND_RANK with two systems: without → with).
// ui/services.js shows it (`html`, `click`); the cards link here with `focus(dom, step)`, the calls to hire the first team with `openHire()`.

const OpsCenter = (() => {
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const LEVEL_NAMES = ['By hand', 'People', 'System', 'Integrated'];
  const WHY_DOWN = { breakdown: 'broken down', update: 'a failed update', power: 'a power cut', linked: 'taken down by {name}' };
  let open = null;          // the service whose detail is open
  let target = null;        // the level picked in it
  let how = 'retrain';      // the jobs a step frees: 'retrain' | 'fire'
  let msg = null;           // { text, bad, dept } the last action's result
  let svcTarget = null;     // (round 6 · group 8) the technical service's level picked in its row (null: the next one)

  // (round 7 · Ж, rule 6) a level's name on the ladder and the building's card: step 0 of a service that makes no tasks (the baggage, the car parks)
  // is not "By hand" — it goes by itself
  const levelName = (dom, k) => (k === 0 && !DOMAINS[dom].tasks.length ? tr('By itself (no tasks)') : tr(LEVEL_NAMES[k]));
  const months = (m) => (m === Infinity || !(m < 1e6) ? null : fmtMonths(m, true));      // (round 7 · Ж: the one formatter, "2 y 3 mo")
  function paybackText(p, short) {
    if (!p) return '';
    const a = months(p.now.months), b = months(p.double.months);
    const now = a && p.now.pays ? '<b class="ok">' + esc(a) + '</b>' : '<b class="bad">' + esc(tr('never')) + '</b>';
    const dbl = b && p.double.pays ? '<b class="ok">' + esc(b) + '</b>' : '<b class="bad">' + esc(tr('never')) + '</b>';
    if (short) return esc(tr('Payback')) + ' ' + now + ' · ' + esc(tr('at double traffic')) + ' ' + dbl;
    return esc(tr('{name} pays back', { name: tr(DOMAINS[p.dom].levels[p.to].name) })) + ': ' + now + ' ' + esc(tr('at today\'s traffic')) +
      ' (' + esc(p.now.saving > 0 ? tr('saves {money} a month', { money: fmtMoney(p.now.saving) }) : tr('costs {money} a month more', { money: fmtMoney(-p.now.saving) })) + ')' +
      ' · ' + dbl + ' ' + esc(tr('at double traffic')) +
      ' (' + esc(p.double.saving > 0 ? tr('saves {money} a month', { money: fmtMoney(p.double.saving) }) : tr('costs {money} a month more', { money: fmtMoney(-p.double.saving) })) + ')';
  }

  // (round 7 · Л, the owner: "show the chance of a failure on the staff and the systems; now only the efficiency is shown") the risk of a service, under its
  // name: a system's breakdowns a year (its own, Systems.risk), the last one and — for an integrated system with others and no backup — how many services one
  // failure stops; a team's strike risk (People.strikeRisk: on the folded row only when medium or high). `full`: the unfolded row's, with what it means
  function riskLine(dom, full) {
    const lv = Systems.level(dom);
    if (lv >= 2) {
      const r = Systems.risk(dom);
      if (!r) return '';
      const n = Math.round(r.fails), last = r.last ? (r.last.m === game.month ? tr('last: today {time}', { time: Calendar.clock(r.last.t) })
        : tr('last: {n} month ago|last: {n} months ago', { n: game.month - r.last.m })) : tr('last: none yet');
      let h = '<small class="risk">🔧 ' + esc(n >= 1 ? tr('Breakdowns: ≈ {n} a year', { n }) : tr('Breakdowns: less than one a year')) + ' · ' + esc(last) +
        (r.atOnce > 1 ? ' · <b class="bad">' + esc(tr('one stops {n} services at once', { n: r.atOnce })) + '</b>' : '') + '</small>';
      if (full && r.atOnce > 1) h += '<small class="risk">' + esc(tr('Its service stops ≈ {n} times a year: a failure of any integrated system stops it too.', { n: Math.round(r.stopped) })) + '</small>';
      return h;
    }
    if (lv === 1) {
      const s = People.strikeRisk(dom);
      if (!s || (!full && s.level === 'low')) return '';
      const why = s.why === 'called' ? tr('a strike is called for tomorrow') : s.why === 'morale' ? tr('morale {n}', { n: s.morale }) : s.why === 'talks' ? tr('the union\'s talks are waiting')
        : s.why === 'soon' ? (s.months ? tr('talks in {n} month|talks in {n} months', { n: s.months }) : tr('talks due now')) : '';
      return '<small class="risk ' + (s.level === 'high' ? 'bad' : s.level === 'medium' ? 'mid' : '') + '">✊ ' + esc(s.level === 'high' ? tr('Strike risk: high') : s.level === 'medium' ? tr('Strike risk: medium') : tr('Strike risk: low')) + (why ? ' · ' + esc(why) : '') + '</small>';
    }
    return '';
  }

  // the badges of a service's state now; `head`: the folded row's (round 7 · group В: the drill is its action button there, the chief is the department's
  // inline badge), else the unfolded row's extra (the drill's %)
  function status(dom, head) {
    if (!head) {
      const lv = Systems.level(dom), d = Math.round(Systems.drillOf(dom));
      // (final pass: the drill said twice in one row) below 100 % the row's action button says it already
      return lv >= 2 && d >= 100 ? '<span class="badge ok">🧯 ' + esc(tr('Drill {p} %', { p: d })) + '</span>' : '';
    }
    const lv = Systems.level(dom), out = [];
    const badge = (text, cls, act) => out.push(act ? '<button class="badge ' + cls + '" data-ops="' + act + '">' + esc(text) + '</button>' : '<span class="badge ' + cls + '">' + esc(text) + '</span>');
    if (lv >= 1 && People.striking(dom)) badge('✊ ' + tr('On strike'), 'bad');
    else if (game.people.strikeNext && game.people.strikeNext.dept === dom) badge('✊ ' + tr('Strike tomorrow'), 'mid');
    const dn = Systems.down(dom);
    if (dn) {
      const why = dn.why === 'linked' ? tr(WHY_DOWN.linked, { name: tr(DOMAINS[dn.by] ? DOMAINS[dn.by].name : '') }) : tr(WHY_DOWN[dn.why] || dn.why);
      badge('🔧 ' + tr('Down until {time}: {why}', { time: Calendar.clock(dn.until), why }), 'bad');
    }
    if (lv >= 1 && People.has(dom)) {
      const dept = People.dept(dom);
      if (!People.ready(dom)) badge('🔍 ' + tr('Vetting until {date}', { date: Calendar.label(dept.vetting, 'gen') }), 'mid');
      const away = People.away(dom);
      if (lv === 1 && away >= 0.1) {
        const july = Calendar.of(game.month).m === HOLIDAY_MONTH;
        badge((july ? '🏖️ ' : '🤒 ') + tr('{p} % away', { p: Math.round(away * 100) }), away >= 0.2 ? 'bad' : 'mid');
      }
    }
    return out.join('');
  }

  // ---------- round 7 · group В: the Services screen's rows (ui/services.js draws the screen around html()) ----------
  // The order of "needs you": a system down, a strike now, a strike called, the union's talks or the chief's candidates waiting, the tasks by hand (the most first),
  // then the lowest efficiency. Worked out when the screen opens (`arrange`) and kept while it is open, so a row does not jump away under the finger.
  let order = null;
  function need(dom) {
    const lv = Systems.level(dom);
    let s = (1 - Systems.eff(dom)) * 100;
    if (lv === 0 && DOMAINS[dom].tasks.length) s += 1000 + jobsOf(dom) * 10;
    if (People.has(dom) && (People.talk(dom) || (!People.dept(dom).chief && People.candidates(dom).length))) s += 1e5;
    if (game.people.strikeNext && game.people.strikeNext.dept === dom) s += 2e5;
    if (lv >= 1 && People.striking(dom)) s += 3e5;
    if (Systems.down(dom)) s += 1e6;
    return s;
  }
  function arrange() {
    order = Systems.ids().map((k, i) => ({ k, i, s: need(k) })).sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.k);
  }
  function rows() {
    // (round 9 · 33) a service that can have no task yet is not listed: passport control without a terminal with booths
    const ids = Systems.ids().filter((k) => k !== 'passport' || Systems.level(k) > 0 || Terminal.list().some((b) => Terminal.hasPassport(b)));
    if (!order) arrange();
    return order.filter((k) => ids.indexOf(k) >= 0).concat(ids.filter((k) => order.indexOf(k) < 0));
  }
  // the ONE action of a folded row: Hire (it hires at once: nothing to choose), System / Integrated (the row unfolds at that step: retrain or let go is
  // chosen there), Drill (the manual way of a system's staff), Train (a team's skill while systems are locked); `first`: the top row's is the primary one
  function action(dom, first) {
    const lv = Systems.level(dom), cls = 'btn small svcGo' + (first ? ' primary' : '');
    if (lv === 0) {
      if (Systems.locked(dom, 1)) return '';
      if (open === dom) return '';      // (round 9 · 33) the open row hires with its own button, under what it costs
      const c = Systems.check(dom, 1);
      // (round 7 · Ж) what the team takes off the tray, before the press
      const n = DOMAINS[dom].tasks.length ? jobsOf(dom) : 0;
      return '<button class="' + cls + '" data-ops="do:' + dom + ':1"' + (c.ok ? '' : ' disabled') + '>👷 ' + esc(tr('Hire · {money}', { money: fmtMoney(c.cost) })) + '</button>' +
        // (final pass: said twice) the row open at step 1 says it in its detail, above the big Hire button
        (n > 0 && !(open === dom && target === 1) ? '<small class="svcEff">' + esc(tr('≈ {n} task a day leaves your tray|≈ {n} tasks a day leave your tray', { n: Math.round(n) })) + '</small>' : '') +
        (c.ok ? '' : '<small class="bad">' + esc(Lacks.text(c, { price: false })) + '</small>');
    }
    const d = Math.round(Systems.drillOf(dom));
    if (lv >= 2 && d < 100) {
      const c = Systems.drillCheck(dom);
      return '<button class="' + cls + '" data-ops="drill:' + dom + '"' + (c.ok ? '' : ' disabled') + '>🧯 ' + esc(tr('Drill {money} · manual way {p} %', { money: fmtMoney(c.cost), p: d })) + '</button>' +
        (c.ok ? '' : '<small class="bad">' + esc(Lacks.text(c, { price: false })) + '</small>');
    }
    if (lv < 3 && !Systems.locked(dom, lv + 1)) {
      const c = Systems.check(dom, lv + 1);
      return '<button class="' + cls + '" data-ops="lv:' + dom + ':' + (lv + 1) + '">' + esc(lv === 1 ? tr('System · {money}', { money: fmtMoney(c.cost) }) : tr('Integrated · {money}', { money: fmtMoney(c.cost) })) + ' ▸</button>';
    }
    if (lv === 1 && People.has(dom) && People.dept(dom).skill < SKILL_MAX) {
      const c = People.trainCheck(dom);
      return '<button class="' + cls + '" data-ops="train:' + dom + '"' + (c.ok ? '' : ' disabled') + '>🎓 ' + esc(tr('Train · {money}', { money: fmtMoney(c.cost) })) + '</button>' +
        '<small class="svcEff">' + esc(People.trainText(dom)) + '</small>' +       // (round 7 · Ж: its effect before the press)
        (c.ok ? '' : '<small class="bad">' + esc(Lacks.text(c, { price: false })) + '</small>');
    }
    return '';
  }
  const msgHtml = () => '<p class="opsMsg ' + (msg.bad ? 'bad' : 'ok') + '">' + esc(msg.text) +
    (msg.dept ? ' <button class="btn small" data-ops="chief:' + msg.dept + '">' + esc(tr('Choose a chief')) + ' ▸</button>' : '') + '</p>';
  const teamOpen = new Set();       // the rows whose "More about the team" the player opened
  function teamToggled(dom, on) { if (on) teamOpen.add(dom); else teamOpen.delete(dom); }
  // a service's row: folded, its name, level and efficiency, the one action and its department inline; unfolded, the ladder with its prices, the detail
  // and the department's card behind "More about the team"
  function row(dom, first) {
    const D = DOMAINS[dom], lv = Systems.level(dom), isOpen = open === dom;
    const p = lv < 3 ? Systems.payback(dom) : null, showPay = p && !Systems.locked(dom, p.to) && (p.to === 2 ? lv >= 1 : true);
    let h = '<div class="svc' + (isOpen ? ' open' : '') + '" data-dom="' + dom + '"><div class="svcHead">' +
      '<button class="svcName" data-ops="open:' + dom + '" aria-expanded="' + isOpen + '"><span class="svcIcon">' + D.icon + '</span><span><b>' + esc(tr(D.name)) + '</b><small>' +
      esc(who(dom)) + ' · ' + esc(tr('efficiency {p} %', { p: Math.round(Systems.eff(dom) * 100) })) + '</small>' +
      // (D47) the load by hand: which service to hand over first
      // (round 7 · Ж: while Hire is the row's action, the tasks it takes off the tray are said under its button instead)
      (lv === 0 && D.tasks.length && jobsOf(dom) >= 1 && Systems.locked(dom, 1) ? '<small class="pb">✋ ' + esc(tr('tasks a day by hand: ≈ {n}', { n: jobsOf(dom) })) + '</small>' : '') +
      riskLine(dom, isOpen) + '</span><i class="chev">▸</i></button>' +      // (round 7 · Л) its breakdowns or its strike risk
      '<div class="svcAct">' + action(dom, first) + '</div><div class="svcStatus">' + status(dom, true) + PeopleUI.inline(dom) + '</div></div>';
    if (msg && msg.dom === dom) h += msgHtml();
    if (isOpen) {
      // (round 7 · Л) an integrated system that stops the others: the way to the backup servers (rule 5)
      const rk = lv >= 3 ? Systems.risk(dom) : null, toBackup = rk && rk.atOnce > 1 && Redundancy.offered();
      h += '<div class="svcOpen"><div class="svcSteps">' + ladder(dom) + status(dom, false) + '</div>' +
        (toBackup ? '<p class="fine">💾 ' + esc(tr('Backup servers keep the others going when one fails.')) + ' <button class="btn small" data-ops="go:backup">' + esc(tr('Backup servers')) + ' ▸</button></p>' : '') +
        (showPay ? '<p class="fine pb">💰 ' + paybackText(p, true) + '</p>' : '') + detail(dom);
      if (People.has(dom)) h += '<details class="teamFold" data-team="' + dom + '"' + (teamOpen.has(dom) ? ' open' : '') + '><summary>' + esc(tr('More about the team')) + '</summary>' + PeopleUI.card(dom) + '</details>';
      h += '</div>';
    }
    return h + '</div>';
  }
  // the IT department (the systems' staff): no ladder, its card
  function itRow() {
    if (!People.has('it')) return '';
    const isOpen = open === 'it', jobs = People.jobs('it');
    return '<div class="svc' + (isOpen ? ' open' : '') + '" data-dom="it"><div class="svcHead"><button class="svcName" data-ops="open:it" aria-expanded="' + isOpen + '"><span class="svcIcon">⚙</span><span><b>' +
      esc(tr(People.name('it'))) + '</b><small>' + esc(tr('The systems\' staff') + ' · ' + (jobs === 1 ? tr('1 job') : tr('{n} jobs', { n: jobs }))) + '</small></span><i class="chev">▸</i></button>' +
      '<div class="svcAct"></div><div class="svcStatus">' + PeopleUI.inline('it') + '</div></div>' +
      (msg && msg.dom === 'it' ? msgHtml() : '') + (isOpen ? '<div class="svcOpen">' + PeopleUI.card('it') + '</div>' : '') + '</div>';
  }

  // who does the work now
  function who(dom) {
    const lv = Systems.level(dom), L = Systems.def(dom, lv);
    if (!lv) return DOMAINS[dom].tasks.length ? tr('You, from the tray') : tr('By itself (no tasks)');
    const jobs = People.jobsAt(dom, lv);
    return tr(L.name) + ' · ' + (jobs === 1 ? tr('1 job') : tr('{n} jobs', { n: jobs }));
  }

  function ladder(dom) {
    const lv = Systems.level(dom);
    let h = '<div class="ladder" role="group">';
    for (let k = 0; k < 4; k++) {
      const lock = k !== lv && Systems.locked(dom, k);
      const cls = (k === lv ? ' on' : '') + (lock ? ' locked' : '') + (open === dom && target === k && k !== lv ? ' picked' : '');
      // (round 7 · group B) a locked step is a padlock (its level and rank in the title; the ranks are one line above the list); step 1 of a service
      // still by hand says "Hire" and what the recruiting costs
      const hire = k === 1 && lv === 0 && !lock;
      const label = lock ? '🔒' : levelName(dom, k);      // (round 9 · 33: the price is on the one Hire button under the steps)
      h += '<button class="step' + cls + (hire ? ' hire' : '') + '" data-ops="lv:' + dom + ':' + k + '" title="' + esc(tr(DOMAINS[dom].levels[k].name) + (lock ? ' · ' + lock : '')) + '">' +
        // (final pass: "Система" ran into "Интегрированная" on a phone) the top step has a short word too; a phone shows it, the full name is in the title
        // and in the open step's header
        '<span>' + k + '</span>' + (k === 3 && !lock && !hire ? '<small class="lvFull">' + esc(label) + '</small><small class="lvShort">' + esc(tr('Integr.')) + '</small>' : '<small>' + esc(label) + '</small>') + '</button>';
    }
    return h + '</div>';
  }

  // the effect of freeing jobs one way or the other
  function choice(dom, to) {
    const r = Systems.check(dom, to, 'retrain'), f = Systems.check(dom, to, 'fire');
    const lv = Systems.level(dom);
    const nb = Math.min(FIRE_NEIGHBOURS_MAX, FIRE_NEIGHBOURS + FIRE_NEIGHBOURS_JOB * f.freed);
    const sys = to >= 2 && lv === 1;
    const opt = (k, title, cost, lines) => '<button class="how' + (how === k ? ' on' : '') + '" data-ops="how:' + k + '"><b>' + esc(title) + '</b><span class="cost">' +
      fmtMoney(cost) + '</span>' + lines.map((x) => '<small>' + esc(x) + '</small>').join('') + '</button>';
    return '<p class="fine">' + esc(tr('{n} jobs are no longer needed. What happens to these people?', { n: f.freed })) + '</p><div class="hows">' +
      opt('retrain', tr('Retrain them'), r.retrain, [tr('Paid once: they learn other work at the airport'), tr('Morale +{n} in the department, +1 in the others', { n: RETRAIN_MORALE })]
        .concat(sys ? [tr('The staff still know the manual way: drill {p} %', { p: DRILL_RETRAINED })] : [])) +
      opt('fire', tr('Let them go'), f.severance, [tr('Severance: {n} months of wages', { n: SEVERANCE_MONTHS }), tr('Every team\'s morale −{n}, the unions angry', { n: FIRE_MORALE }),
        tr('Neighbours −{n}: jobs lost in the town', { n: Math.round(nb) }), tr('A strike may follow ({p} %)', { p: Math.round(FIRE_STRIKE * diff().trouble * 100) })]
        .concat(sys ? [tr('Few left who know the manual way: drill {p} %', { p: DRILL_FIRED })] : [])) + '</div>';
  }

  function detail(dom) {
    const lv = Systems.level(dom), to = target;
    const D = DOMAINS[dom];
    let h = '<div class="svcDetail">';
    if (to === null || to === lv) {
      h += '<p class="fine">' + esc(tr('Tap a step of the ladder to see what it costs and does.')) + '</p>';
    } else {
      const c = Systems.check(dom, to, how), L = D.levels[to];
      h += '<h4>' + (to > lv ? '▲ ' : '▼ ') + esc(tr(LEVEL_NAMES[to])) + ': ' + esc(tr(L.name)) + '</h4>';
      // (round 7 · Ж, rule 1) a team's gain first: the tasks a day it takes off the tray
      const off = to === 1 && lv === 0 && DOMAINS[dom].tasks.length ? Math.round(jobsOf(dom)) : 0;
      if (off > 0) h += '<p class="ok svcGain">👷 ' + esc(tr('≈ {n} task a day leaves your tray|≈ {n} tasks a day leave your tray', { n: off })) + '</p>';
      const f = [];
      const fact = (k, v, cls) => f.push('<div><span>' + esc(k) + '</span><b' + (cls ? ' class="' + cls + '"' : '') + '>' + v + '</b></div>');
      if (c.price) fact(tr('Price'), fmtMoney(c.price));
      if (c.hire) fact(tr('Recruiting'), fmtMoney(c.hire));
      if (c.refund) fact(tr('Refund for the old system'), '+' + fmtMoney(c.refund), 'ok');
      fact(tr('Jobs'), c.jobs.from + ' → ' + c.jobs.to);
      fact(tr('Running a month'), fmtMoney(c.monthly.from) + ' → ' + fmtMoney(c.monthly.to), c.monthly.to > c.monthly.from ? 'mid' : 'ok');
      if (to >= 2) {
        fact(tr('IT jobs'), String(L.it || 0));
        // (round 7 · Л) the risk in the player's terms: breakdowns a year of this system at that level (with the technical service and the backup the
        // airport has), and for the integrated step how many services one failure will stop
        const own = Systems.failsAt(dom, to);
        fact(tr('Breakdowns a year'), own >= 1 ? '≈ ' + Math.round(own) : tr('less than one'));
        if (to === 3) {
          const k = Systems.list().filter((x) => x !== dom && Systems.level(x) >= 3).length + 1, red = Redundancy.on();
          fact(tr('A failure stops'), red || k < 2 ? tr('only this service') : tr('{n} services at once', { n: k }), red || k < 2 ? 'ok' : 'bad');
        }
      }
      fact(tr('Efficiency'), Math.round(D.levels[lv].eff * 100) + ' → ' + Math.round(L.eff * 100) + ' %');
      if (to >= 1 && L.delay !== undefined) fact(tr('A task takes'), tr('{n} min', { n: L.delay }));
      h += '<div class="facts">' + f.join('') + '</div>';
      const p = Systems.payback(dom);
      if (to >= 2 && p && p.to === to) h += '<p class="payback">💰 ' + paybackText(p) + '</p>';
      else if (to >= 2 && lv === 0) {
        h += '<p class="fine">' + esc(tr('Straight from manual work to a system: nobody knows the manual way yet (drill {p} %).', { p: DRILL_FROM_HANDS })) + '</p>';
        if (p) h += '<p class="payback">💰 ' + paybackText(p) + ' — ' + esc(tr('against a team')) + '</p>';
      }
      if (c.freed > 0 && !Systems.locked(dom, to)) h += choice(dom, to);
      if (to === 0 && People.has(dom) && People.dept(dom).chief) h += '<p class="fine">' + esc(tr('The chief leaves too, with {n} months of salary.', { n: CHIEF_SEVERANCE_MONTHS })) + '</p>';
      if (to >= 2 && !Systems.locked(dom, to)) h += '<p class="fine">' + esc(tr('A system breaks down now and then; its staff do the work by hand meanwhile, as well as their drill lets them.')) + '</p>';
      const label = to > lv ? (to === 1 ? tr('Hire the team') : tr('Buy: {name}', { name: tr(L.name) })) : to === 0 ? tr('Do it by hand again') : tr('Back to: {name}', { name: tr(L.name) });
      h += '<div class="btnRow left"><button class="btn ' + (c.ok ? 'primary' : '') + '" data-ops="do:' + dom + ':' + to + '"' + (c.ok ? '' : ' disabled') + '>' + esc(label) +
        ' · ' + (c.cost < 0 ? '+' + fmtMoney(-c.cost) : fmtMoney(c.cost)) + '</button>' +
        (c.ok ? '' : '<span class="bad">' + esc(Lacks.text(c)) + '</span>') + '</div>';
    }
    return h + '</div>';
  }

  // (playtest round 4 · D47) the jobs a day of a service: the last played day's, or today's so far when it is more
  const jobsOf = (dom) => Systems.jobsADay(dom);

  // the card of a failure
  function failure(dom) {
    const f = Systems.failure(dom), t = News.failureText(dom);
    if (!f || !t) return '';
    const drill = f.remedies.find((r) => r.id === 'drill'), rep = f.remedies.find((r) => r.id === 'repair');
    // (round 7 · Л) a shared failure is one card: up to three names, then the count
    const linked = !f.linked.length ? '' : f.linked.length <= 3 ? tr('Taken down with it: {names}', { names: f.linked.map((x) => tr(DOMAINS[x].name)).join(', ') })
      : tr('Taken down with it: {n} more services', { n: f.linked.length });
    const bk = f.remedies.find((r) => r.id === 'backup' && r.shared);
    return '<div class="opsFail"><b>🔧 ' + esc(tr('{name} is down: {why}', { name: tr(Systems.def(dom).name), why: t.why })) + '</b>' +
      '<span>' + esc(tr('Back at {time} ({m} min left): {now}', { time: Calendar.clock(f.until), m: f.left, now: t.now })) + '</span>' +
      (linked ? '<span>' + esc(linked) + '</span>' : '') +
      t.help.map((x) => '<small>' + esc(x) + '</small>').join('') +
      // (round 6 · group 8) the express repair: what it costs and how many minutes it saves; a refusal says what is lacking
      (rep ? '<button class="mini act" data-ops="repair:' + dom + '"' + (rep.ok ? '' : ' disabled title="' + esc(Lacks.text(rep)) + '"') + '>🛠️ ' + esc(tr('Express repair')) + ' <small>' + (rep.ok ? fmtMoney(rep.cost) + ' · ' + esc(tr('{n} min sooner', { n: rep.save })) : esc(Lacks.text(rep))) + '</small></button>' : '') +
      (bk ? '<button class="mini act" data-ops="go:backup">💾 ' + esc(tr('Backup servers')) + ' <small>' + fmtMoney(bk.price) + '</small> ▸</button>' : '') +
      (drill ? '<button class="mini act" data-ops="drill:' + dom + '"' + (drill.ok ? '' : ' disabled title="' + esc(Lacks.text(drill)) + '"') + '>🧯 ' + esc(tr('Drill day')) + ' <small>' + (drill.ok ? fmtMoney(drill.cost) : esc(Lacks.text(drill))) + '</small></button>' : '') + '</div>';
  }

  // (round 6 · group 8) the technical service: a row like a service's (its level as a ladder, what it does in numbers), open
  // (round 7 · group B) not shown before SERVICE_RANK; the last row of the list, folded to one line while the airport has no system; icon 🛠️ (🔧 is the runways' maintenance)
  function serviceRow() {
    if (!TechService.open()) return '';
    const lv = TechService.level(), open = TechService.open(), to = svcTarget === null ? Math.min(SERVICE_LEVELS.length - 1, lv + 1) : svcTarget;
    const hist = TechService.history(), n = Systems.list().length;
    if (!n && !lv) return '<div class="svc folded" data-dom="service"><div class="svcHead"><div class="svcName"><span class="svcIcon">🛠️</span><span><b>' + esc(tr('Technical service')) + '</b><small>' +
      esc(tr('Looks after the systems; you have none yet.')) + '</small></span></div></div></div>';
    let steps = '';
    for (let k = 0; k < SERVICE_LEVELS.length; k++) {
      const lock = k > lv && !open;
      steps += '<button class="step' + (k === lv ? ' on' : '') + (lock ? ' locked' : '') + (svcTarget === k && k !== lv ? ' picked' : '') + '" data-ops="svc:' + k + '" title="' + esc(tr(SERVICE_LEVELS[k].name)) + '">' +
        '<span>' + k + '</span><small>' + esc(lock ? '🔒 ' + Lacks.rankShort(SERVICE_RANK) : tr(SERVICE_LEVELS[k].short)) + '</small></button>';
    }
    const badges = [];
    if (lv) badges.push('<span class="badge ok">' + esc(tr('{n} jobs', { n: TechService.jobs(lv) })) + '</span>');
    if (hist.months >= 2) badges.push('<span class="badge ' + (hist.n >= SERVICE_ADVICE_FAILS * hist.months / MONTHS_PER_YEAR ? 'mid' : 'ok') + '">' + esc(tr('{n} breakdown in {m} months|{n} breakdowns in {m} months', { n: hist.n, m: hist.months })) + '</span>');
    let h = '<div class="svc open" data-dom="service"><div class="svcHead"><div class="svcName"><span class="svcIcon">🛠️</span><span><b>' + esc(tr('Technical service')) + '</b><small>' + esc(tr(SERVICE_LEVELS[lv].name)) +
      (lv ? ' · ' + esc(tr('{money} a month', { money: fmtMoney(TechService.monthly()) })) : '') + '</small></span></div>' +
      '<div class="ladder svcLadder" role="group">' + steps + '</div><div class="svcStatus">' + badges.join('') + '</div></div>';
    h += '<div class="svcDetail"><p class="fine">' + esc(tr('Looks after the systems: preventive maintenance makes breakdowns and failed updates rarer, and a repair takes less time. Its engineers can also mend a failure at once for a fee (Express repair).')) + '</p>';
    if (!n) h += '<p class="fine">' + esc(tr('Looks after the systems; you have none yet.')) + '</p>';
    if (to !== lv && SERVICE_LEVELS[to]) {
      const c = TechService.check(to), a = TechService.forecast(lv), b = TechService.forecast(to), f = [];
      const fact = (k, v, cls) => f.push('<div><span>' + esc(k) + '</span><b' + (cls ? ' class="' + cls + '"' : '') + '>' + v + '</b></div>');
      h += '<h4>' + (to > lv ? '▲ ' : '▼ ') + esc(tr(SERVICE_LEVELS[to].name)) + '</h4><p class="fine">' + esc(tr(SERVICE_LEVELS[to].text)) + '</p>';
      if (n) {
        fact(tr('Breakdowns a year'), Math.round(a.fails) + ' → ' + Math.round(b.fails), b.fails < a.fails ? 'ok' : 'mid');
        fact(tr('A failure lasts'), tr('{n} min', { n: a.fix }) + ' → ' + tr('{n} min', { n: b.fix }), b.fix < a.fix ? 'ok' : '');
        fact(tr('Hours down a year'), Math.round(a.down) + ' → ' + Math.round(b.down), b.down < a.down ? 'ok' : '');
      }
      fact(tr('Running a month'), fmtMoney(c.monthly.from) + ' → ' + fmtMoney(c.monthly.to), c.monthly.to > c.monthly.from ? 'mid' : 'ok');
      fact(tr('Jobs'), c.jobs.from + ' → ' + c.jobs.to);
      fact(to > lv ? tr('Price') : tr('Money back'), fmtMoney(Math.abs(c.cost)));
      fact(tr('Express repair'), tr('{money} a minute saved', { money: fmtMoney(Math.round(SERVICE_EXPRESS_PER_MIN * TechService.expressK(to) * countryDef().price)) }));
      h += '<div class="facts">' + f.join('') + '</div>';
      h += '<div class="btnRow left"><button class="btn ' + (c.ok ? 'primary' : '') + '" data-ops="svcDo:' + to + '"' + (c.ok ? '' : ' disabled') + '>' + esc(to > lv ? tr('Buy: {name}', { name: tr(SERVICE_LEVELS[to].name) }) : to === 0 ? tr('Close the service') : tr('Back to: {name}', { name: tr(SERVICE_LEVELS[to].name) })) +
        ' · ' + (c.cost < 0 ? '+' + fmtMoney(-c.cost) : fmtMoney(c.cost)) + '</button>' + (c.ok ? '' : '<span class="bad">' + esc(Lacks.text(c)) + '</span>') + '</div>';
    } else if (lv) {
      const a = TechService.forecast(lv), z = TechService.forecast(0);
      h += '<div class="facts"><div><span>' + esc(tr('Breakdowns a year')) + '</span><b class="ok">' + Math.round(z.fails) + ' → ' + Math.round(a.fails) + '</b></div>' +
        '<div><span>' + esc(tr('A failure lasts')) + '</span><b class="ok">' + esc(tr('{n} min', { n: z.fix })) + ' → ' + esc(tr('{n} min', { n: a.fix })) + '</b></div>' +
        '<div><span>' + esc(tr('Express repairs')) + '</span><b>' + TechService.state().express + '</b></div></div>' +
        '<p class="fine">' + esc(tr('The top level: breakdowns are as rare and short as they get; some will always remain.')) + '</p>';
    }
    return h + '</div></div>';
  }

  // (round 7 · Л) the backup servers (sim/service.js `Redundancy`): one purchase for every system — a row after the technical service from REDUND_RANK once
  // the airport has two systems. Folded: what it changes in one line and Buy; unfolded: the facts without → with, what it does not help, Switch off
  function backupRow() {
    if (!Redundancy.on() && !Redundancy.offered()) return '';   // (final pass: once bought it stays, so it can be switched off with fewer systems)
    const on = Redundancy.on(), isOpen = open === 'backup', e = Redundancy.effect(), a = e.a, b = e.b, c = Redundancy.check(!on);
    const fl = (x) => (x >= 1 ? String(Math.round(x)) : '< 1');
    // the arrow keeps to its figures when the line wraps ("12 services →\n1" in the first pictures)
    const gist = (a.atOnce > 1 ? tr('Breakdowns a year {a} → {b} · one failure stops {x} services → 1', { a: fl(a.fails), b: fl(b.fails), x: a.atOnce, count: a.atOnce })
      : tr('Breakdowns a year {a} → {b}', { a: fl(a.fails), b: fl(b.fails) })).replace(/ → /g, ' → ');
    let h = '<div class="svc' + (isOpen ? ' open' : '') + '" data-dom="backup"><div class="svcHead"><button class="svcName" data-ops="open:backup" aria-expanded="' + isOpen + '"><span class="svcIcon">💾</span><span><b>' +
      esc(tr('Backup servers')) + '</b><small>' + esc(on ? tr('On · {money} a month', { money: fmtMoney(Redundancy.monthly()) }) : gist) + '</small></span><i class="chev">▸</i></button>' +
      '<div class="svcAct">' + (on ? '' : '<button class="btn small svcGo" data-ops="bkDo:1"' + (c.ok ? '' : ' disabled') + '>💾 ' + esc(tr('Buy · {money}', { money: fmtMoney(c.cost) })) + '</button>' +
        (c.ok ? '' : '<small class="bad">' + esc(Lacks.text(c, { price: false })) + '</small>')) + '</div><div class="svcStatus"></div></div>';
    if (msg && msg.dom === 'backup') h += msgHtml();
    if (isOpen) {
      const f = [], fact = (k, v, cls) => f.push('<div><span>' + esc(k) + '</span><b' + (cls ? ' class="' + cls + '"' : '') + '>' + v + '</b></div>');
      fact(tr('Breakdowns a year'), fl(a.fails) + ' → ' + fl(b.fails), 'ok');
      if (a.atOnce > 1) fact(tr('Services one failure stops'), a.atOnce + ' → 1', 'ok');
      fact(tr('Services stopped a year'), fl(a.stops) + ' → ' + fl(b.stops), 'ok');
      fact(tr('Running a month'), fmtMoney(0) + ' → ' + fmtMoney(Redundancy.monthlyAt(true)), 'mid');
      if (!on) fact(tr('Price'), fmtMoney(c.price));
      h += '<div class="svcOpen"><div class="svcDetail"><p class="fine">' + esc(tr('Without them → with them, for your systems now:')) + '</p><div class="facts">' + f.join('') + '</div>' +
        '<p class="fine">' + esc(tr('A second set of servers takes over when a system fails: breakdowns and failed updates are rarer, and an integrated system\'s failure stops only its own service. A power cut and a cyber attack are not helped.')) + '</p>' +
        (on ? '<div class="btnRow left"><button class="btn" data-ops="bkDo:0">' + esc(tr('Switch off')) + ' · +' + fmtMoney(c.refund) + '</button></div>'
          : '<div class="btnRow left"><button class="btn ' + (c.ok ? 'primary' : '') + '" data-ops="bkDo:1"' + (c.ok ? '' : ' disabled') + '>' + esc(tr('Buy: {name}', { name: tr('Backup servers') })) + ' · ' + fmtMoney(c.cost) + '</button>' +
            (c.ok ? '' : '<span class="bad">' + esc(Lacks.text(c)) + '</span>') + '</div>') + '</div></div>';
    }
    return h + '</div>';
  }

  // (round 7 · group B) before teams open: one card and the services with their tasks a day (the busiest first), no ladders and no padlocks
  function early(ids) {
    const rows = ids.map((k, i) => ({ k, i, n: jobsOf(k), t: DOMAINS[k].tasks.length > 0 })).sort((a, b) => b.n - a.n || a.i - b.i);
    let h = '<div class="opsCallout"><b>👷 ' + esc(tr('From rank {n} you hire teams here. Until then the tasks are yours.', { n: LEVEL_RANK[1] })) + '</b></div>';
    h += '<div class="svcList early">';
    for (const r of rows) {
      const D = DOMAINS[r.k];
      h += '<div class="svc" data-dom="' + r.k + '"><div class="svcHead"><div class="svcName"><span class="svcIcon">' + D.icon + '</span><span><b>' + esc(tr(D.name)) + '</b><small>' +
        esc(!r.t ? tr('By itself (no tasks)') : r.n >= 1 ? tr('tasks a day by hand: ≈ {n}', { n: r.n }) : tr('You, from the tray')) + '</small></span></div></div></div>';
    }
    return h + '</div>';
  }
  // (round 7 · group B) teams are open and none is hired: the busiest service, its price and the way to its step 1
  function callout() {
    if (Systems.ids().some((k) => Systems.level(k) >= 1)) return '';
    const b = Systems.busiest();
    if (!b) return '';
    // (round 9 · 33) the recruiting and the wages after it
    const c1 = Systems.check(b.dom, 1), p = { service: tr(DOMAINS[b.dom].name), price: fmtMoney(c1.cost) + (c1.monthly ? ' + ' + tr('{money} a month', { money: fmtMoney(c1.monthly.to) }) : ''), n: b.n };
    return '<div class="opsCallout go"><span>👷 ' + esc(b.n >= 1 ? tr('Teams are open: hire one for {service} — {price}, its tasks leave your tray (≈ {n} a day).', p)
      : tr('Teams are open: hire one for {service} — {price}, its tasks leave your tray.', p)) + '</span>' +
      '<button class="btn small primary" data-ops="hire:' + b.dom + '">' + esc(tr('Hire a team')) + ' ▸</button></div>';
  }
  function html() {
    const m = Finance.monthly(), ids = Systems.ids();
    if (game.rank < LEVEL_RANK[1]) return early(ids);
    const n = [0, 0, 0, 0];
    for (const k of ids) n[Systems.level(k)]++;
    // (round 7 · group В) the four tiles of the Ops centre are one line on top: how the services are run, their efficiency and what the people cost
    // (a count of nought is left out: "0 teams · 0 systems" at rank 2 said nothing)
    const sum = [n[0] ? tr('{n} by hand', { n: n[0] }) : '', n[1] ? tr('{n} team|{n} teams', { n: n[1] }) : '', n[2] + n[3] ? tr('{n} system|{n} systems', { n: n[2] + n[3] }) : '',
      tr('efficiency {p} %', { p: Math.round(Systems.effAll() * 100) })].filter(Boolean);
    if (m.teams) sum.push(tr('wages {money} a month', { money: fmtMoney(m.teams) }));
    if (m.it + m.licences) sum.push(tr('IT and licences {money} a month', { money: fmtMoney(m.it + m.licences) }));
    const call = callout();
    let h = '<p class="svcSum">' + esc(sum.join(' · ')) + '</p>' + call;
    // (round 6 · group 2) a system that is down: what it is, what it means for the player now, how long and what helps
    // (Systems.failure; the repair service of a later group adds its own button to Systems.remedies)
    // (round 7 · Л) a system an integrated one took down is in its cause's card
    for (const k of Systems.list().filter((x) => Systems.down(x) && !(Systems.down(x).why === 'linked' && Systems.down(Systems.down(x).by)))) h += failure(k);
    if (msg && !msg.dom) h += msgHtml();
    // drill all
    const drills = Systems.list().filter((k) => Systems.drillOf(k) < 100);
    if (drills.length > 1) {
      const cost = drills.reduce((s, k) => s + Systems.drillCheck(k).cost, 0);
      h += '<div class="btnRow left"><button class="btn" data-ops="drillAll"' + (game.money >= cost ? '' : ' disabled') + '>🧯 ' +
        esc(tr('Drill all ({n})', { n: drills.length })) + ' · ' + fmtMoney(cost) + '</button></div>' +
        (Lacks.money(cost) ? '<p class="fine bad">' + esc(Lacks.money(cost).text) + '</p>' : '');
    }
    // (round 7 · group B) the levels a later rank opens: one line, not a padlock with its rank on every row
    if (game.rank < LEVEL_RANK[2]) h += '<p class="fine opsLater">🔒 ' + esc(tr('Systems open at rank {a}, integrated systems at rank {b}.', { a: LEVEL_RANK[2], b: LEVEL_RANK[3] })) + '</p>';
    else if (game.rank < LEVEL_RANK[3]) h += '<p class="fine opsLater">🔒 ' + esc(tr('Integrated systems open at rank {n}.', { n: LEVEL_RANK[3] })) + '</p>';
    h += '<div class="svcList">' + rows().map((dom, i) => row(dom, i === 0 && !call)).join('') + itRow() + serviceRow() + backupRow() + '</div>';
    // (final pass, rule 1: a sentence above the list on every visit) what a drill is, under the list with the other explanation
    if (drills.length > 1) h += '<p class="fine">🧯 ' + esc(tr('A drill day: the staff practise the manual way, so a breakdown sends fewer tasks to your tray and is mended a little sooner.')) + '</p>';
    // (playtest round 4 · D44) what the efficiency is: the services' average, half of the month's score — under the list, not above it
    h += '<p class="fine">' + esc(tr('Efficiency: how well the services do their work, on average (by hand lowest, then teams, then systems). With the played day it sets the month: the airlines\' moods and the fines.')) + '</p>';
    return h;
  }

  // a button of the tab → true when it was one of ours (the caller renders again)
  function click(b) {
    const a = b.dataset.ops;
    if (!a) return false;
    const [k, dom, x] = a.split(':');
    if (k === 'hire') { focus(dom, 1); Sfx.click(); return true; }
    if (k === 'go') { focus(dom); Sfx.click(); return true; }        // (round 7 · Л) a link to a row: unfolded and scrolled to
    if (k === 'open') { if (open === dom) open = null; else { open = dom; target = null; how = 'retrain'; } Sfx.click(); return true; }
    if (k === 'lv') { const lv = +x; open = dom; target = lv === Systems.level(dom) ? null : lv; how = 'retrain'; msg = null; Sfx.click(); return true; }
    if (k === 'how') { how = dom; Sfx.click(); return true; }
    if (k === 'do') {
      const to = +x, from = Systems.level(dom), r = Actions.setLevel(dom, to, how);
      if (!r.ok) { msg = { text: Lacks.text(r) || tr('Not possible now'), bad: true }; Sfx.error(); return true; }
      const L = DOMAINS[dom].levels[to];
      const text = to === 0 ? tr('{service}: back to you, by hand', { service: tr(DOMAINS[dom].name) })
        : tr('{service}: {name} from today', { service: tr(DOMAINS[dom].name), name: tr(L.name) });
      const needChief = People.has(dom) && !People.dept(dom).chief && People.candidates(dom).length ? dom : null;
      msg = { text: '✅ ' + text + (r.cost > 0 ? ' · ' + fmtMoney(r.cost) : r.cost < 0 ? ' · +' + fmtMoney(-r.cost) : '') + (from === 0 && to >= 1 && DOMAINS[dom].tasks.length ? ' · ' + tr('its tasks leave your tray') : ''), bad: false, dept: needChief, dom };
      target = null;
      return true;
    }
    if (k === 'drill') {
      const r = Actions.drill(dom);
      msg = r.ok ? { text: '🧯 ' + tr('{name}: the staff practised the manual way · {money}', { name: tr(Systems.def(dom).name), money: fmtMoney(r.cost) }), dom } : { text: Lacks.text(r) || r.reason, bad: true, dom };
      if (!r.ok) Sfx.error();
      return true;
    }
    // (round 7 · group В) a team's training: the folded row's action and the button of the department's card
    if (k === 'train') {
      const r = Actions.train(dom);
      msg = r.ok ? { text: '🎓 ' + tr('{dept} trained: skill +{n} · {money}', { dept: tr(People.name(dom)), n: TRAIN_SKILL, money: fmtMoney(r.cost) }), dom } : { text: Lacks.text(r) || r.reason, bad: true, dom };
      if (!r.ok) Sfx.error(); else Sfx.click();
      return true;
    }
    if (k === 'svc') { svcTarget = +dom === TechService.level() ? null : +dom; msg = null; Sfx.click(); return true; }
    if (k === 'svcDo') {
      const r = Actions.setService(+dom);
      if (!r.ok) { msg = { text: Lacks.text(r) || tr('Not possible now'), bad: true }; Sfx.error(); return true; }
      msg = { text: '✅ ' + (r.to ? tr('Technical service: {name} from today', { name: tr(SERVICE_LEVELS[r.to].name) }) : tr('Technical service closed')) + (r.cost > 0 ? ' · ' + fmtMoney(r.cost) : r.cost < 0 ? ' · +' + fmtMoney(-r.cost) : ''), bad: false };
      svcTarget = null;
      return true;
    }
    // (round 7 · Л) the backup servers on (bkDo:1) or off (bkDo:0)
    if (k === 'bkDo') {
      const r = Actions.setBackup(dom === '1');
      if (!r.ok) { msg = { text: Lacks.text(r) || tr('Not possible now'), bad: true, dom: 'backup' }; Sfx.error(); return true; }
      msg = { text: '✅ ' + (r.to ? tr('Backup servers: on from today') : tr('Backup servers switched off')) + (r.cost > 0 ? ' · ' + fmtMoney(r.cost) : r.cost < 0 ? ' · +' + fmtMoney(-r.cost) : ''), bad: false, dom: 'backup' };
      return true;
    }
    if (k === 'repair') {
      const r = Actions.expressRepair(dom);
      msg = r.ok ? { text: '🛠️ ' + tr('{name}: express repair, back at {time} · {money}', { name: tr(Systems.def(dom).name), time: Calendar.clock(r.until), money: fmtMoney(r.cost) }) } : { text: Lacks.text(r) || r.reason, bad: true };
      if (!r.ok) Sfx.error();
      return true;
    }
    if (k === 'drillAll') {
      const r = Actions.drillAll();
      msg = r.ok ? { text: '🧯 ' + tr('{n} drill days · {money}', { n: r.n, money: fmtMoney(r.cost) }) } : { text: Lacks.text(r) || r.reason, bad: true };
      if (!r.ok) Sfx.error();
      return true;
    }
    if (k === 'chief') { msg = null; PeopleUI.openCands(dom, 'ops'); return true; }
    return false;
  }

  // open a service's row (a building's card links here); `step` picks a step of its ladder (by default step 1 of a service still by hand,
  // when its team can be hired: the calls to hire land on the Hire button); the screen scrolls to the row (takeScroll)
  let scrollTo = null;
  function focus(dom, step) {
    open = dom; how = 'retrain'; msg = null; scrollTo = dom;
    const lv = Systems.level(dom), to = step !== undefined && step !== null ? +step : lv === 0 ? 1 : null;
    target = to !== null && to !== lv && DOMAINS[dom] && DOMAINS[dom].levels[to] && !Systems.locked(dom, to) ? to : null;
  }
  function takeScroll() { const d = scrollTo; scrollTo = null; return d; }
  // (round 7 · group B) every call to hire the first team (the hint, the rank card, the advice, the overflow hint) lands here: the busiest service at its step 1
  function openHire(dom) {
    const b = dom ? { dom } : Systems.busiest();
    openScreen('services', b ? { dom: b.dom, step: 1 } : null);
  }
  function reset() { msg = null; svcTarget = null; scrollTo = null; }
  // the services a building belongs to (its card's link)
  const BY_TYPE = {
    standC: ['stands'], standE: ['stands'], standF: ['stands'], fuel: ['turnaround'], bagHall: ['baggage'], bagSystem: ['baggage'],
    snowDepot: ['snow'], deice: ['deice'], parking: ['parking'], parkingL: ['parking'], fire: ['fire'], runway: ['birds', 'maintenance'],
    terminal: ['checkin', 'security', 'passport', 'info']
  };
  function servicesOf(b) {
    const ids = Systems.ids();
    let list = (BY_TYPE[b.type] || []).filter((k) => ids.indexOf(k) >= 0);
    if (b.type === 'terminal' && !Terminal.hasPassport(b)) list = list.filter((k) => k !== 'passport');
    return list;
  }

  return { html, click, focus, takeScroll, openHire, reset, arrange, teamToggled, servicesOf, levelName, LEVEL_NAMES };
})();
