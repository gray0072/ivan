'use strict';

// Sky Hub — what the world reports, as lines on the screen (the banner and the news line of the HUD): the played day's
// events (a diverted or cancelled flight, an airline joining, leaving or moving, an offer, the dawn), the weather, the
// day's events, the town, Safety, the owner's asks and session 3's people and systems (levels, chiefs, talks, strikes,
// the flu, vetting, drills, systems down and up, power cuts). Moved here from game.js, ui/people.js and ui/asks.js so
// that one file shows every line the logic's events turn into and the Node tools can load it (tools/notify-check.js).
// The answers to the player's own actions (a refusal, land bought, a loan) stay with the code that asks for them.
// Round 6 · group 2: every line goes through core/notify.js (`banner` / `news` with the event's name, class in
// data/notify.js): a routine line of one kind shows at most once in NOTIFY_ROUTINE_GAP_S and the repeats come as
// "+N more"; a long queue is no line at all (the red badge of the HUD shows it while it lasts and a decision is
// needed, Passengers.longQueues); a system's failure says what it means and what helps (`failureText`).
// Round 7 · Л (rule 11): an integrated failure that stops several services is one line ("The integrated systems are down: 13 services by hand until
// 10:40 — Backup servers would keep the others going"), the systems back at one moment one line, a cyber attack's systems no lines of their own.
// Used by game.js, ui/hud.js, ui/opscenter.js (`live`, `News.failureText`).

const WHY = { runway: 'no free runway time', wind: 'crosswind', dark: 'no runway lights', stand: 'no stand' };
// (round 7 · З) the head of a mass diversion's summary, by its cause
const DIVERT_HEAD = { runway: 'No free runway time', wind: 'Crosswind', dark: 'No runway lights', stand: 'No stand' };
const QUEUE_NAMES = { checkin: 'Check-in', security: 'Security', passport: 'Passport' };

const News = (() => {
  // the game on screen is a real one (not the menu's background) and not at the menu
  const live = () => !preview && (state === 'playing' || state === 'screen');
  const alName = (id) => (AIRLINES[id] ? Airlines.label(id) : id);
  const deptName = (id) => tr(People.name(id));
  const union = (id) => tr((People.def(id) || {}).union || 'The union');
  const pct = (x) => (Math.round(x * 1000) / 10).toString().replace(/\.0$/, '') + ' %';
  const sysName = (dom) => tr(Systems.def(dom).name);
  const SYS_WHY = { breakdown: 'broke down', update: 'a failed update', power: 'a power cut', linked: 'taken down with {name}' };
  const banner = (s, ev, key) => Notify.banner(s, ev, key);
  const news = (s, ev, key, still) => Notify.news(s, ev, key, still);
  if (typeof Hud !== 'undefined') Notify.sink = Hud;

  // what a system's failure means (Systems.failure) and what helps, in words: { why, now, help: [lines] }
  // — "Check-in system: broke down, until 10:40", "{p} % of its tasks come to your tray, the rest the staff do by hand"
  function failureText(dom) {
    const f = Systems.failure(dom);
    if (!f) return null;
    const why = tr(SYS_WHY[f.why] || f.why, { name: f.by ? sysName(f.by) : '' });
    const p = Math.round(f.tray * 100);
    const now = !f.tasks ? tr('its work is done by hand, slower')
      : p < 10 ? tr('the staff do its work by hand, slower')
        : tr('{p} % of its tasks come to your tray, the staff do the rest by hand', { p });
    const help = [];
    for (const r of f.remedies) {
      // (round 6 · group 8) the technical service: an express repair now (its price and what it saves), or the standing service
      if (r.id === 'repair') {
        if (r.ok) help.push(tr('An express repair brings it back at {time}, {n} min sooner, for {money} (👷 Services).', { time: Calendar.clock(r.until), n: r.save, money: fmtMoney(r.cost) }));
      } else if (r.id === 'service') {
        if (r.open) { const c = TechService.check(r.level + 1), fc = TechService.forecast(r.level), fn = TechService.forecast(r.level + 1); help.push(tr('The technical service, level {n} ({price}): breakdowns {a} → {b} a year, mended in {c} min instead of {d}.', { n: r.level + 1, price: fmtMoney(c.cost), a: Math.round(fc.fails), b: Math.round(fn.fails), c: fn.fix, d: fc.fix })); }
      } else if (r.id === 'backup') {
        // (round 7 · Л) the backup servers: for a shared failure what they keep going, else how much rarer the breakdowns are
        const e = Redundancy.effect();
        help.push(r.shared ? tr('Backup servers ({price}, 👷 Services) would keep the other services going: one failure stops only its own, and breakdowns are rarer ({a} → {b} a year).', { price: fmtMoney(r.price), a: Math.round(e.a.fails), b: Math.round(e.b.fails) })
          : tr('Backup servers ({price}, 👷 Services) take over when a system fails: breakdowns {a} → {b} a year.', { price: fmtMoney(r.price), a: Math.round(e.a.fails), b: Math.round(e.b.fails) }));
      } else if (r.id === 'drill') help.push(tr('A drill day (👷 Services) makes the staff surer of the manual way: fewer tasks come to your tray and it is mended a little sooner next time.'));
      else if (r.id === 'it') help.push(tr('IT\'s chief and its morale make breakdowns rarer and shorter.'));
    }
    return { why, now, help, left: f.left, until: f.until, linked: f.linked };
  }

  // ---------- the played day ----------
  GameEvents.on('taskNew', () => { if (live() && Month.slowForTask()) banner('🐢 ' + tr('A task is waiting: back to normal speed'), 'taskNew'); });
  // (round 9) the tray is empty again: the speed the player had comes back
  GameEvents.on('speedBack', (e) => { if (live()) banner('🐇 ' + tr('The tasks are done: back to {n}×', { n: SPEEDS[e.speed] }), 'speedBack'); });
  // (round 7 · З, docs/game-ui.md rule 11) the diversions of one cause in a row (each within DIVERT_BURST_MIN game minutes of the last) are one
  // line: the first flight's as it comes, the rest counted and said in one summary when the run ends (another cause, a quiet spell, the night) —
  // "💨 Crosswind 18:00–19:00: 36 flights diverted (≈ 12 M lost)", critical from DIVERT_MASS flights
  let burst = null;          // { why, from, to, n }
  function flushBurst() {
    const b = burst;
    burst = null;
    if (!b || b.n < 2 || !live()) return;
    const h0 = Math.floor(b.from / 60) * 60, h1 = Math.floor(b.to / 60) * 60 + 60;
    const lost = Math.round(b.n * Math.max(0, Invest.perFlight()));
    const text = (b.why === 'wind' ? '💨 ' : '↪️ ') + tr(DIVERT_HEAD[b.why] || 'Diverted') + ' ' + Calendar.clock(h0) + '–' + Calendar.clock(h1) + ': ' +
      (lost > 0 ? tr('{n} flight diverted (≈ {money} lost)|{n} flights diverted (≈ {money} lost)', { n: b.n, money: fmtMoney(lost) }) : tr('{n} flight diverted|{n} flights diverted', { n: b.n }));
    news(text, b.n >= DIVERT_MASS ? 'divertMass' : 'flightDiverted', 'divert:sum');
  }
  GameEvents.on('flightDiverted', (e) => {
    if (!live()) return;
    const t = game.clock;
    if (burst && burst.why === e.why && t - burst.to <= DIVERT_BURST_MIN) { burst.n++; burst.to = t; return; }
    flushBurst();
    burst = { why: e.why, from: t, to: t, n: 1 };
    banner('↪️ ' + tr('{no} diverted: {why}', { no: e.f.no, why: tr(WHY[e.why] || e.why) }), 'flightDiverted');
  });
  // the run ends: a quiet spell (looked at as the flights move), the night
  const quiet = () => { if (burst && game.clock - burst.to > DIVERT_BURST_MIN) flushBurst(); };
  GameEvents.on('flightLanded', quiet);
  GameEvents.on('flightDeparted', quiet);
  GameEvents.on('night', flushBurst);
  GameEvents.on('newGame', () => { burst = null; });
  GameEvents.on('loaded', () => { burst = null; });
  GameEvents.on('flightCancelled', (e) => { if (live()) banner('❌ ' + tr('{no} cancelled: {why}', { no: e.f.no, why: tr(WHY[e.why] || e.why) }), 'flightCancelled'); });
  // (a long queue has no line: the HUD's badge, and the tray's task when the hands have it, say it while it lasts)
  GameEvents.on('airlineJoined', (e) => { if (live()) banner('🤝 ' + tr('{name} flies here: {n} a day', { name: alName(e.id), n: e.flights }), 'airlineJoined'); });
  GameEvents.on('airlineUpgraded', (e) => { if (live() && AIRCRAFT[e.to]) banner('✈️ ' + tr('{name} now flies the {type} here', { name: alName(e.id), type: AIRCRAFT[e.to].name }), 'airlineUpgraded'); });
  GameEvents.on('airlineLeft', (e) => { if (live()) banner('👋 ' + tr('{name} left the airport', { name: alName(e.id) }), 'airlineLeft'); });
  GameEvents.on('offer', (e) => { if (live() && e.offer) banner('✉️ ' + tr('{name} wants to fly here', { name: alName(e.offer.airline) }), 'offer'); });
  GameEvents.on('offerExpired', (e) => { if (live() && e.offer) banner(tr('{name} gave up waiting for an answer', { name: alName(e.offer.airline) }), 'offerExpired'); });
  GameEvents.on('dawn', (e) => { if (live()) banner('🌅 ' + e.label, 'dawn'); });
  GameEvents.on('completed', (e) => {
    if (preview || !e.b || !BUILDINGS[e.b.type] || !(e.b.type === 'terminal' || e.b.type === 'runway' || (BUILDINGS[e.b.type].nights || 0) > 0)) return;
    banner('✅ ' + tr('{name} is ready', { name: bTitle(e.b) }), 'completed');
    // (2026-12-20) a terminal grown to large: the stands on its lanes went into its gates
    if (e.arranged && e.arranged.moved) news('🛩️ ' + tr('{n} stand moved off the lanes into the gates of {name}|{n} stands moved off the lanes into the gates of {name}', { n: e.arranged.moved, name: bTitle(e.b) }), 'completed', 'arranged:' + e.b.id);
  });
  // session 4: the weather, the events, the town, Safety, the owner
  const WX_ICON = { snow: '❄️', frz: '🧊', rain: '🌧️', fog: '🌫️', storm: '⛈️', gale: '💨', wind: '💨', ash: '🌋' };
  // (round 9 · 12: "Strong crosswind until 22:00" stayed on screen at 05:35 the next month) the line goes once its weather is over, or on another day
  GameEvents.on('weather', (e) => {
    if (!live()) return;
    const text = (WX_ICON[e.kind] || '🌦️') + ' ' + tr('{time}: {text}', { time: Calendar.clock(e.from), text: e.text }), month = game.month;
    news(text, 'weather', 'weather:' + e.kind, () => (game.month !== month || game.phase !== 'day' || (e.to && game.clock >= e.to) ? '' : text));
  });
  GameEvents.on('event', (e) => { if (live() && e.ev) news((e.ev.icon || '📣') + ' ' + e.ev.text, 'event', 'event:' + e.ev.id); });
  GameEvents.on('eventEnd', (e) => { if (live() && e.ev && e.text) news((e.ev.icon || '📣') + ' ' + e.text, 'eventEnd', 'eventEnd:' + e.ev.id); });
  GameEvents.on('ploughed', (e) => { if (live()) news('🚜 ' + (e.by === 'depot' ? tr('The ploughs clear the runway: closed {m} min', { m: e.minutes }) : tr('A hired contractor clears the runway: closed {m} min', { m: e.minutes })), 'ploughed'); });
  GameEvents.on('birdStrike', (e) => { if (live()) news('🐦 ' + tr('A bird strike: the repairs cost {money}', { money: fmtMoney(e.cost) }), 'birdStrike'); });
  GameEvents.on('airprox', (e) => { if (live()) news('🚨 ' + tr('A near miss in the air: the investigation costs {money}', { money: fmtMoney(e.cost) }), 'airprox'); });
  GameEvents.on('safetyClosed', (e) => { if (live()) news('🚫 ' + tr('Safety closes {what}: {fix}', { what: e.what === 'runway' ? tr('a runway') : tr('a terminal\'s security'), fix: e.fix }), 'safetyClosed'); });
  GameEvents.on('safetyReopened', () => { if (live()) news('✅ ' + tr('Safety is satisfied: open again'), 'safetyReopened'); });
  GameEvents.on('curfew', (e) => { if (live()) news('🌙 ' + (e.on ? tr('The town limits night flights') : tr('The night curfew is lifted')), 'curfew'); });
  // (round 9 · 1: at most one line an airline in MOVE_NEWS_MONTHS: the moves are on the Airlines screen)
  const movedNews = {};
  GameEvents.on('airlineMoved', (e) => {
    if (!live()) return;
    if (movedNews[e.id] !== undefined && game.month - movedNews[e.id] < MOVE_NEWS_MONTHS && movedNews[e.id] <= game.month) return;
    movedNews[e.id] = game.month;
    const t = run.byId.get(e.to);
    news('🔀 ' + (e.also ? tr('{name} now flies from two terminals', { name: alName(e.id) }) : tr('{name} moved to {term}', { name: alName(e.id), term: t ? bTitle(t) : '' })), 'airlineMoved');
  });
  GameEvents.on('checkpoint', (e) => { if (live() && e.kind === 'rank') news('💾 ' + tr('Checkpoint kept: the start of rank {n}', { n: e.rank }), 'checkpoint'); });

  // ---------- the owner's asks ----------
  GameEvents.on('askNew', (e) => { if (live() && e.ask) news('🎯 ' + tr('The owner asks: {text}', { text: e.ask.text }), 'askNew'); });
  GameEvents.on('askDone', (e) => { if (live() && e.ask) news('🎉 ' + (e.later ? tr('The owner is pleased, this is done already: {text} · +{money}', { text: e.ask.text, money: fmtMoney(e.grant || 0) }) : tr('Done: {text} · +{money}', { text: e.ask.text, money: fmtMoney(e.grant || 0) })), 'askDone'); });
  // (round 3 · LATE) an ask that did not move for months goes to the later list and the next one opens
  GameEvents.on('askLater', (e) => { if (live() && e.ask) news('⏳ ' + tr('Put off for later: {text}', { text: e.ask.text }), 'askLater'); });
  GameEvents.on('askFailed', (e) => { if (live() && e.ask) news('❌ ' + tr('Too late for: {text}', { text: e.ask.text }), 'askFailed'); });

  // ---------- session 3: people and systems ----------
  const on = (name, fn) => GameEvents.on(name, (e) => { if (live()) { const t = fn(e); if (t) news(t, name); } });
  on('levelSet', (e) => (state === 'playing' ? '⚙️ ' + tr('{service}: {name}', { service: tr(DOMAINS[e.dom].name), name: tr(DOMAINS[e.dom].levels[e.to].name) }) : null));
  on('cantLevel', (e) => (state === 'playing' && e.reason ? e.reason : null));
  on('chiefCandidates', (e) => (e.cands && e.cands.length ? '👔 ' + tr('Two candidates to lead {dept}', { dept: deptName(e.dept) }) : null));
  on('chiefHired', (e) => '👔 ' + tr('{name} leads {dept}', { name: e.chief.name, dept: deptName(e.dept) }));
  on('chiefLeft', (e) => '👋 ' + (e.why === 'retired' ? tr('{name} of {dept} retired', { name: e.chief.name, dept: deptName(e.dept) })
    : e.why === 'poached' ? tr('{name} of {dept} left for another airport', { name: e.chief.name, dept: deptName(e.dept) })
      : tr('{name} left {dept}', { name: e.chief.name, dept: deptName(e.dept) })));
  on('talksDue', (e) => '✊ ' + tr('{union} asks {p} more pay', { union: union(e.talk.dept), p: pct(e.talk.demand) }));
  on('talksAnswered', (e) => (e.auto ? '✊ ' + tr('{union}: no answer counts as a refusal', { union: union(e.talk.dept) }) + (e.strike ? ' · ' + tr('a strike tomorrow') : '') : null));
  on('strikeStart', (e) => '✊ ' + tr('{dept} on strike: its tasks come to your tray', { dept: deptName(e.dept) }));
  on('strikeEnd', (e) => '🤝 ' + tr('The strike of {dept} is over: pay +{p}', { dept: deptName(e.dept), p: pct(e.raise) }));
  on('holidays', (e) => '🏖️ ' + tr('Summer holidays: {p} % of every team away', { p: Math.round(e.share * 100) }));
  on('fluWave', (e) => '🤧 ' + tr('A flu wave: {p} % more off sick', { p: Math.round(e.share * 100) }));
  on('vettingDone', (e) => '🔍 ' + tr('{dept}: the new staff are vetted and at work', { dept: deptName(e.dept) }));
  on('trained', (e) => (state === 'playing' ? '🎓 ' + tr('{dept} trained', { dept: deptName(e.dept) }) : null));
  on('drill', (e) => (state === 'playing' ? '🧯 ' + tr('{name}: a drill day', { name: sysName(e.dom) }) : null));
  // (round 6 · group 2) a system down: what it is, until when, what it means for the player now and where to look; the badge
  // in the HUD and the Ops centre say it again for as long as it lasts, and what helps
  // (round 7 · З, rule 11) the line may wait behind others in the HUD's queue: when it shows and the system works again, it is said in the
  // past ("🔧 Check-in system was down 05:34–07:04"), and not at all once the day it was down in is over
  // (round 7 · Л, rule 11) an integrated failure that takes the others with it is ONE line: how many services, until when, and what would have kept the
  // others going (the backup servers) — not a line about the first system "· 12 more with it"; a cyber attack's systems are the event's own line
  GameEvents.on('systemDown', (e) => {
    if (!live() || e.why === 'linked' || e.why === 'power' || e.why === 'cyber') return;
    const t = failureText(e.dom);
    if (!t) return;
    const from = game.clock, month = game.month, n = 1 + (e.linked ? e.linked.length : 0);
    const svc = e.short > 0 ? ' · ' + tr('the technical service shortened it by {n} min', { n: Math.round(e.short) }) : '';   // (round 6 · group 8)
    const text = n > 1
      ? '🔧 ' + tr('The integrated systems are down: {n} services by hand until {time}', { n, time: Calendar.clock(e.until) }) +
        (Redundancy.offered() ? ' — ' + tr('Backup servers would keep the others going') : '') + svc
      : '🔧 ' + tr('{name} down until {time} ({why}): {now}', { name: sysName(e.dom), time: Calendar.clock(e.until), why: t.why, now: t.now }) + svc;
    const past = () => (n > 1 ? '🔧 ' + tr('The integrated systems were down {from}–{to}: {n} services', { n, from: Calendar.clock(from), to: Calendar.clock(e.until) })
      : '🔧 ' + tr('{name} was down {from}–{to}', { name: sysName(e.dom), from: Calendar.clock(from), to: Calendar.clock(e.until) }));
    news(text, 'systemDown', undefined, () => (game.month !== month || game.phase !== 'day' ? '' : Systems.down(e.dom) ? text : past()));
  });
  on('repaired', (e) => '🛠️ ' + tr('{name}: express repair for {money}, back {n} min sooner', { name: sysName(e.dom), money: fmtMoney(e.cost), n: Math.round(e.save) }) +
    (e.linked && e.linked.length ? ' · ' + tr('{n} more with it', { n: e.linked.length }) : ''));
  on('serviceSet', (e) => (state === 'playing' ? '🛠️ ' + (e.to ? tr('Technical service: {name}', { name: tr(SERVICE_LEVELS[e.to].name) }) : tr('Technical service closed')) : null));
  on('backupSet', (e) => (state === 'playing' ? '💾 ' + (e.on ? tr('Backup servers: on from today') : tr('Backup servers switched off')) : null));   // (round 7 · Л)
  // (round 7 · Л) the systems back at one moment are one line
  on('systemUp', (e) => (Systems.level(e.dom) < 2 || e.i > 0 ? null : e.n > 1 ? '✅ ' + tr('{n} services work again', { n: e.n }) : '✅ ' + tr('{name} works again', { name: sysName(e.dom) })));
  on('powerCut', (e) => '⚡ ' + (e.saved ? tr('A power cut: the backup power station kept the systems going') : tr('A power cut: {n} system down|A power cut: {n} systems down', { n: e.systems })));

  return { live, failureText, flushBurst, get burst() { return burst; } };
})();
const live = News.live;
