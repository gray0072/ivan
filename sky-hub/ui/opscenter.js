'use strict';

// Sky Hub — the Ops centre, a tab of the Finance screen (SPEC.md › Screens: "Finance" with "Ops centre"; › Hands,
// people, automation): every service of the ladder in one list (Systems.ids(): snow and de-icing only where it snows)
// — its level as a step control (0 By hand · 1 People · 2 System · 3 Integrated; a locked step says the rank that
// opens it), who does the work now and its share of the month's efficiency, its status (on strike, a strike called for
// tomorrow, a system down and until when, the drill %, the vetting of new staff, people away today, no chief yet) and
// the payback of its next system at today's traffic and at double (Systems.payback: "never" in red). A tap on a step
// opens the service's detail: what that level costs (Systems.check: the price, recruiting, severance or retraining, a
// refund, the jobs and the month's wages, IT and licence before and after), the payback, and — when the step frees
// jobs — the choice Retrain or Fire with what each costs and does to morale, the unions and the Neighbours; then the
// button that does it (Actions.setLevel). A Drill button for each system whose staff forgot the manual way, Drill all
// at the top; round 6 · group 2: a card for every system that is down (what it means now, until when, what helps).
// ui/finance.js shows it (`html`, `click`); the cards link here with `focus(dom)`.

const OpsCenter = (() => {
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const LEVEL_NAMES = ['By hand', 'People', 'System', 'Integrated'];
  const WHY_DOWN = { breakdown: 'broken down', update: 'a failed update', power: 'a power cut', linked: 'taken down by {name}' };
  let open = null;          // the service whose detail is open
  let target = null;        // the level picked in it
  let how = 'retrain';      // the jobs a step frees: 'retrain' | 'fire'
  let msg = null;           // { text, bad, dept } the last action's result

  const months = (m) => (m === Infinity || !(m < 1e6) ? null : m < 1 ? tr('under a month') : tr('{n} months', { n: Math.round(m) }));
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

  // the badges of a service's state now
  function status(dom) {
    const lv = Systems.level(dom), out = [];
    const badge = (text, cls, act) => out.push(act ? '<button class="badge ' + cls + '" data-ops="' + act + '">' + esc(text) + '</button>' : '<span class="badge ' + cls + '">' + esc(text) + '</span>');
    if (lv >= 1 && People.striking(dom)) badge('✊ ' + tr('On strike'), 'bad');
    else if (game.people.strikeNext && game.people.strikeNext.dept === dom) badge('✊ ' + tr('Strike tomorrow'), 'mid');
    const dn = Systems.down(dom);
    if (dn) {
      const why = dn.why === 'linked' ? tr(WHY_DOWN.linked, { name: tr(DOMAINS[dn.by] ? DOMAINS[dn.by].name : '') }) : tr(WHY_DOWN[dn.why] || dn.why);
      badge('🔧 ' + tr('Down until {time}: {why}', { time: Calendar.clock(dn.until), why }), 'bad');
    }
    if (lv >= 2) {
      const d = Math.round(Systems.drillOf(dom)), c = Systems.drillCheck(dom);
      badge('🧯 ' + tr('Drill {p} %', { p: d }), d < 50 ? 'bad' : d < 80 ? 'mid' : 'ok');
      if (d < 100) out.push('<button class="mini act" data-ops="drill:' + dom + '"' + (c.ok ? '' : ' disabled title="' + esc(Lacks.text(c)) + '"') + '>' +
        esc(tr('Drill')) + ' <small>' + (c.ok ? fmtMoney(c.cost) : esc(Lacks.text(c))) + '</small></button>');
    }
    if (lv >= 1 && People.has(dom)) {
      const dept = People.dept(dom);
      if (!People.ready(dom)) badge('🔍 ' + tr('Vetting until {date}', { date: Calendar.label(dept.vetting) }), 'mid');
      const away = People.away(dom);
      if (lv === 1 && away >= 0.1) {
        const july = Calendar.of(game.month).m === HOLIDAY_MONTH;
        badge((july ? '🏖️ ' : '🤒 ') + tr('{p} % away', { p: Math.round(away * 100) }), away >= 0.2 ? 'bad' : 'mid');
      }
      if (!dept.chief) badge('👔 ' + tr('No chief'), 'mid', 'chief:' + dom);
    }
    return out.join('');
  }

  // who does the work now
  function who(dom) {
    const lv = Systems.level(dom), L = Systems.def(dom, lv);
    if (!lv) return DOMAINS[dom].tasks.length ? tr('You, from the tray') : tr('Nobody: done as it comes');
    const jobs = People.jobsAt(dom, lv);
    return tr(L.name) + ' · ' + (jobs === 1 ? tr('1 job') : tr('{n} jobs', { n: jobs }));
  }

  function ladder(dom) {
    const lv = Systems.level(dom);
    let h = '<div class="ladder" role="group">';
    for (let k = 0; k < 4; k++) {
      const lock = k !== lv && Systems.locked(dom, k);
      const cls = (k === lv ? ' on' : '') + (lock ? ' locked' : '') + (open === dom && target === k && k !== lv ? ' picked' : '');
      h += '<button class="step' + cls + '" data-ops="lv:' + dom + ':' + k + '" title="' + esc(tr(DOMAINS[dom].levels[k].name)) + '">' +
        '<span>' + k + '</span><small>' + esc(lock ? '🔒 ' + tr('rank {n}', { n: LEVEL_RANK[k] }) : tr(LEVEL_NAMES[k])) + '</small></button>';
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
      const f = [];
      const fact = (k, v, cls) => f.push('<div><span>' + esc(k) + '</span><b' + (cls ? ' class="' + cls + '"' : '') + '>' + v + '</b></div>');
      if (c.price) fact(tr('Price'), fmtMoney(c.price));
      if (c.hire) fact(tr('Recruiting'), fmtMoney(c.hire));
      if (c.refund) fact(tr('Back from the old system'), '+' + fmtMoney(c.refund), 'ok');
      fact(tr('Jobs'), c.jobs.from + ' → ' + c.jobs.to);
      fact(tr('Running a month'), fmtMoney(c.monthly.from) + ' → ' + fmtMoney(c.monthly.to), c.monthly.to > c.monthly.from ? 'mid' : 'ok');
      if (to >= 2) { fact(tr('IT jobs'), String(L.it || 0)); fact(tr('Breaks down'), tr('≈ every {n} h', { n: L.mtbf })); }
      fact(tr('Efficiency'), Math.round(D.levels[lv].eff * 100) + ' → ' + Math.round(L.eff * 100) + ' %');
      if (to >= 1 && L.delay !== undefined) fact(tr('A task takes'), tr('{n} min', { n: L.delay }));
      h += '<div class="facts">' + f.join('') + '</div>';
      const p = Systems.payback(dom);
      if (to >= 2 && p && p.to === to) h += '<p class="payback">💰 ' + paybackText(p) + '</p>';
      else if (to >= 2 && lv === 0) {
        h += '<p class="fine">' + esc(tr('Straight from the hands: nobody knows the manual way yet (drill {p} %).', { p: DRILL_FROM_HANDS })) + '</p>';
        if (p) h += '<p class="payback">💰 ' + paybackText(p) + ' — ' + esc(tr('against a team')) + '</p>';
      }
      if (c.freed > 0 && !Systems.locked(dom, to)) h += choice(dom, to);
      if (to === 0 && People.has(dom) && People.dept(dom).chief) h += '<p class="fine">' + esc(tr('The chief leaves too, with {n} months of salary.', { n: CHIEF_SEVERANCE_MONTHS })) + '</p>';
      if (to >= 2 && !Systems.locked(dom, to)) h += '<p class="fine">' + esc(tr('A system breaks down now and then; its staff do the work by hand meanwhile, as well as their drill lets them.')) + '</p>';
      const label = to > lv ? (to === 1 ? tr('Hire the team') : tr('Buy: {name}', { name: tr(L.name) })) : to === 0 ? tr('Back to the hands') : tr('Back to: {name}', { name: tr(L.name) });
      h += '<div class="btnRow left"><button class="btn ' + (c.ok ? 'primary' : '') + '" data-ops="do:' + dom + ':' + to + '"' + (c.ok ? '' : ' disabled') + '>' + esc(label) +
        ' · ' + (c.cost < 0 ? '+' + fmtMoney(-c.cost) : fmtMoney(c.cost)) + '</button>' +
        (c.ok ? '' : '<span class="bad">' + esc(Lacks.text(c)) + '</span>') + '</div>';
    }
    return h + '</div>';
  }

  // (playtest round 4 · D47) the jobs a day of a service: the last played day's, or today's so far when it is more
  function jobsOf(dom) {
    const a = (game.stats && game.stats.jobs && game.stats.jobs[dom]) || 0, b = (game.day && game.day.st && game.day.st.jobs && game.day.st.jobs[dom]) || 0;
    return Math.max(a, b);
  }

  // the card of a failure
  function failure(dom) {
    const f = Systems.failure(dom), t = News.failureText(dom);
    if (!f || !t) return '';
    const drill = f.remedies.find((r) => r.id === 'drill');
    const linked = f.linked.length ? tr('Taken down with it: {names}', { names: f.linked.map((x) => tr(DOMAINS[x].name)).join(', ') }) : '';
    return '<div class="opsFail"><b>🔧 ' + esc(tr('{name} is down: {why}', { name: tr(Systems.def(dom).name), why: t.why })) + '</b>' +
      '<span>' + esc(tr('Back at {time} ({m} min left): {now}', { time: Calendar.clock(f.until), m: f.left, now: t.now })) + '</span>' +
      (linked ? '<span>' + esc(linked) + '</span>' : '') +
      t.help.map((x) => '<small>' + esc(x) + '</small>').join('') +
      (drill ? '<button class="mini act" data-ops="drill:' + dom + '"' + (drill.ok ? '' : ' disabled title="' + esc(Lacks.text(drill)) + '"') + '>🧯 ' + esc(tr('Drill day')) + ' <small>' + (drill.ok ? fmtMoney(drill.cost) : esc(Lacks.text(drill))) + '</small></button>' : '') + '</div>';
  }

  function html() {
    const m = Finance.monthly(), ids = Systems.ids();
    const n = [0, 0, 0, 0];
    for (const k of ids) n[Systems.level(k)]++;
    let h = '<div class="facts">' +
      '<div><span>' + esc(tr('By hand · people · systems')) + '</span><b>' + n[0] + ' · ' + n[1] + ' · ' + (n[2] + n[3]) + '</b></div>' +
      '<div><span>' + esc(tr('Departments a month')) + '</span><b>' + fmtMoney(m.teams) + '</b></div>' +
      '<div><span>' + esc(tr('IT and licences a month')) + '</span><b>' + fmtMoney(m.it + m.licences) + '</b></div>' +
      '<div><span>' + esc(tr('Efficiency')) + '</span><b>' + Math.round(Systems.effAll() * 100) + ' %</b></div></div>';
    // (playtest round 4 · D44) what the efficiency is: the services' average, half of the month's score
    h += '<p class="fine">' + esc(tr('Efficiency: how well the services do their work, on average (by hand lowest, then teams, then systems). With the played day it sets the month: the airlines\' moods and the fines.')) + '</p>';
    // drill all
    const need = Systems.list().filter((k) => Systems.drillOf(k) < 100);
    if (need.length) {
      const cost = need.reduce((s, k) => s + Systems.drillCheck(k).cost, 0);
      h += '<div class="btnRow left"><button class="btn" data-ops="drillAll"' + (game.money >= cost ? '' : ' disabled') + '>🧯 ' +
        esc(tr('Drill all ({n})', { n: need.length })) + ' · ' + fmtMoney(cost) + '</button><span class="fine">' +
        esc(tr('A drill day: the staff practise the manual way, so a breakdown costs less.')) + '</span></div>' +
        (Lacks.money(cost) ? '<p class="fine bad">' + esc(Lacks.money(cost).text) + '</p>' : '');
    }
    // (round 6 · group 2) a system that is down: what it is, what it means for the player now, how long and what helps
    // (Systems.failure; the repair service of a later group adds its own button to Systems.remedies)
    for (const k of Systems.list().filter((x) => Systems.down(x))) h += failure(k);
    if (msg) h += '<p class="opsMsg ' + (msg.bad ? 'bad' : 'ok') + '">' + esc(msg.text) +
      (msg.dept ? ' <button class="btn small" data-ops="chief:' + msg.dept + '">' + esc(tr('Choose a chief')) + ' ▸</button>' : '') + '</p>';
    if (game.rank < LEVEL_RANK[1]) h += '<p class="fine">' + esc(tr('Teams open at rank {a}, systems at rank {b}, integrated systems at rank {c}. Until then the tray is yours.', { a: LEVEL_RANK[1], b: LEVEL_RANK[2], c: LEVEL_RANK[3] })) + '</p>';
    h += '<div class="svcList">';
    for (const dom of ids) {
      const D = DOMAINS[dom], lv = Systems.level(dom), p = lv < 3 ? Systems.payback(dom) : null;
      const showPay = p && !Systems.locked(dom, p.to) && (p.to === 2 ? lv >= 1 : true);
      h += '<div class="svc' + (open === dom ? ' open' : '') + '" data-dom="' + dom + '">' +
        '<div class="svcHead"><button class="svcName" data-ops="open:' + dom + '"><span class="svcIcon">' + D.icon + '</span><span><b>' + esc(tr(D.name)) + '</b><small>' +
        esc(who(dom)) + ' · ' + esc(tr('efficiency {p} %', { p: Math.round(Systems.eff(dom) * 100) })) + '</small>' +
        // (D47) the load by hand: which service to hand over first
        (lv === 0 && D.tasks.length && jobsOf(dom) >= 1 ? '<small class="pb">✋ ' + esc(tr('tasks a day by hand: ≈ {n}', { n: jobsOf(dom) })) + '</small>' : '') +
        (showPay ? '<small class="pb">💰 ' + paybackText(p, true) + '</small>' : '') + '</span></button>' +
        ladder(dom) + '<div class="svcStatus">' + status(dom) + '</div></div>' +
        (open === dom ? detail(dom) : '') + '</div>';
    }
    return h + '</div>';
  }

  // a button of the tab → true when it was one of ours (the caller renders again)
  function click(b) {
    const a = b.dataset.ops;
    if (!a) return false;
    const [k, dom, x] = a.split(':');
    if (k === 'open') { if (open === dom) open = null; else { open = dom; target = null; how = 'retrain'; } Sfx.click(); return true; }
    if (k === 'lv') { const lv = +x; open = dom; target = lv === Systems.level(dom) ? null : lv; how = 'retrain'; msg = null; Sfx.click(); return true; }
    if (k === 'how') { how = dom; Sfx.click(); return true; }
    if (k === 'do') {
      const to = +x, from = Systems.level(dom), r = Actions.setLevel(dom, to, how);
      if (!r.ok) { msg = { text: Lacks.text(r) || tr('Not possible now'), bad: true }; Sfx.error(); return true; }
      const L = DOMAINS[dom].levels[to];
      const text = to === 0 ? tr('{service}: back to your hands', { service: tr(DOMAINS[dom].name) })
        : tr('{service}: {name} from today', { service: tr(DOMAINS[dom].name), name: tr(L.name) });
      const needChief = People.has(dom) && !People.dept(dom).chief && People.candidates(dom).length ? dom : null;
      msg = { text: '✅ ' + text + (r.cost > 0 ? ' · ' + fmtMoney(r.cost) : r.cost < 0 ? ' · +' + fmtMoney(-r.cost) : '') + (from === 0 && to >= 1 && DOMAINS[dom].tasks.length ? ' · ' + tr('its tasks leave your tray') : ''), bad: false, dept: needChief };
      target = null;
      return true;
    }
    if (k === 'drill') {
      const r = Actions.drill(dom);
      msg = r.ok ? { text: '🧯 ' + tr('{name}: the staff practised the manual way · {money}', { name: tr(Systems.def(dom).name), money: fmtMoney(r.cost) }) } : { text: Lacks.text(r) || r.reason, bad: true };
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

  // open a service's row (a building's card links here)
  function focus(dom) { open = dom; target = null; how = 'retrain'; msg = null; }
  function reset() { msg = null; }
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

  return { html, click, focus, reset, servicesOf, LEVEL_NAMES };
})();
