'use strict';

// Sky Hub — the people on screen (SPEC.md › Hands, people, automation; › Screens: "Finance" with "Departments"):
// - the Departments tab of the Finance screen (`html`, `click`): each department (People.list(): a team, a system's
//   operators, IT) with its chief's portrait (PortraitArt, spec/code.md › "A chief's portrait"), name, age, mood, two
//   strengths and one weakness — or the pair of candidates waiting —, its jobs, morale, fatigue and skill, the wages
//   a month (the jobs, the chief, the union's raises so far), who is away today, the vetting of new staff, the union's
//   next talks (or the talks waiting, or a strike), Train;
// - the card of a pair of chief candidates (a screen of its own, `openCands`): two portraits side by side, each with
//   strengths, weakness, age and salary → Hire one, or Show me others (Actions.passChiefs: a new pair at the next
//   dawn), or Later;
// - the union talks' card (`openTalks`): the union's demand, the offer in half-percent steps (a slider and − / +),
//   the chance the union takes it (People.chance) and what it costs a month → Offer → the union's answer;
// - the notice on the map while a pair of candidates or a union's talks wait (non-blocking: a tap opens the card);
// - session 3's events as news lines in the HUD (Hud.news): levels, chiefs, talks, strikes, holidays, the flu,
//   vetting, training, drills, systems down and up, power cuts.
// game.js opens the card through openScreen('people').

const PeopleUI = (() => {
  const panel = document.getElementById('peoplePanel');
  const notice = document.getElementById('peopleNotice');
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  let view = null;          // { kind: 'cands' | 'talks', dept, back: null | 'ops' | 'depts', offer, result }
  const seen = new Set();   // notices opened (dept:kind:month made)

  // ---------- the portraits ----------
  // a chief's (or a candidate's) look → the portrait's descriptor (spec/code.md: the country's looks, the gender and
  // age, the role's outfit, the team's mood)
  function look(c, mood) {
    const L = c.look, p = PortraitArt.random(L.seed, L.country);
    if (p.gender !== L.gender) { delete p.hair; delete p.beard; }
    return Object.assign(p, { gender: L.gender, age: People.age(c), outfit: L.outfit, mood });
  }
  const faces = [];         // the canvases waiting to be painted after an innerHTML: [key, chief, mood]
  function faceHtml(c, mood, size) {
    faces.push([c, mood, size]);
    return '<canvas class="face" data-face="' + (faces.length - 1) + '" style="width:' + size + 'px;height:' + size + 'px"></canvas>';
  }
  function paintFaces(root) {
    const dpr = Math.min(2, window.devicePixelRatio || 1) * 1.5;
    root.querySelectorAll('canvas[data-face]').forEach((cv) => {
      const f = faces[+cv.dataset.face];
      if (!f) return;
      const n = Math.round(f[2] * dpr);
      cv.width = cv.height = n;
      cv.getContext('2d').drawImage(PortraitArt.canvas(look(f[0], f[1]), n), 0, 0);
    });
    faces.length = 0;
  }
  const traitLi = (t, good) => '<li class="' + (good ? 'good' : 'weak') + '">' + (good ? '✔ ' : '✖ ') + esc(tr(CHIEF_TRAITS[t] ? CHIEF_TRAITS[t].text : t)) + '</li>';
  const moodFace = (m) => (m > 0.4 ? '😀' : m > 0 ? '🙂' : m > -0.4 ? '😐' : '😠');
  const deptName = (id) => tr(People.name(id));
  const serviceOf = (id) => (id === 'it' ? tr('The systems') : DOMAINS[id] ? DOMAINS[id].icon + ' ' + tr(DOMAINS[id].name) : id);
  const union = (id) => tr((People.def(id) || {}).union || 'The union');
  const pct = (x) => (Math.round(x * 1000) / 10).toString().replace(/\.0$/, '') + ' %';

  // ---------- the Departments tab ----------
  function bar(label, v, good) {
    const cls = good ? (v >= 60 ? 'ok' : v >= 40 ? 'mid' : 'bad') : (v <= 30 ? 'ok' : v <= 55 ? 'mid' : 'bad');
    return '<div class="meterRow"><span>' + esc(label) + '</span><div class="bar"><div class="' + cls + '" style="width:' + Math.round(clamp(v, 0, 100)) + '%"></div></div><b>' + Math.round(v) + '</b></div>';
  }
  function deptHtml(id, W) {
    const d = People.dept(id), w = W.depts[id] || { jobs: 0, wages: 0, chief: 0 }, c = d.chief, mood = People.mood(id);
    const lv = id === 'it' ? null : Systems.level(id);
    let h = '<div class="dept" data-dept="' + id + '"><div class="deptFace">';
    if (c) h += faceHtml(c, mood, FACE_SIZE);
    else h += '<div class="noFace">👔?</div>';
    h += '</div><div class="deptMain"><div class="deptTitle"><b>' + esc(deptName(id)) + '</b><small>' + esc(serviceOf(id)) +
      (lv !== null ? ' · ' + esc(tr(DOMAINS[id].levels[lv].name)) : '') + '</small></div>';
    // the chief
    if (c) {
      h += '<div class="chiefLine"><b>' + esc(c.name) + '</b>, ' + People.age(c) + ' · ' + moodFace(mood) + ' · ' + esc(tr('{money} a month', { money: fmtMoney(w.chief) })) + '</div>' +
        '<ul class="traits">' + traitLi(c.strengths[0], true) + traitLi(c.strengths[1], true) + traitLi(c.weakness, false) + '</ul>';
    } else {
      const n = People.candidates(id).length;
      h += '<div class="chiefLine">' + (n ? '<button class="btn small default" data-ppl="cands:' + id + '">👔 ' + esc(tr('No chief: two candidates wait')) + ' ▸</button>'
        : '<span class="muted">' + esc(tr('No chief: a new pair of candidates comes tomorrow')) + '</span>') + '</div>';
    }
    // the numbers
    const away = People.away(id);
    h += '<div class="deptGrid"><div>' + bar(tr('Morale'), d.morale, true) + bar(tr('Fatigue'), d.fatigue, false) + bar(tr('Skill'), d.skill, true) + '</div>';
    h += '<div class="deptFacts">' +
      '<div><span>' + esc(tr('Jobs')) + '</span><b>' + w.jobs + (c ? ' + 1' : '') + '</b></div>' +
      '<div><span>' + esc(tr('A month')) + '</span><b>' + fmtMoney(w.wages + w.chief) + '</b></div>' +
      '<div><span>' + esc(tr('Raises')) + '</span><b>' + (d.wageX > 1.0005 ? '+' + pct(d.wageX - 1) : '—') + '</b></div>' +
      '<div><span>' + esc(tr('Away today')) + '</span><b class="' + (away >= 0.2 ? 'bad' : away >= 0.1 ? 'mid' : '') + '">' + Math.round(away * 100) + ' %</b></div></div></div>';
    // vetting, the union, strikes
    const notes = [];
    if (!People.ready(id)) notes.push('<span class="badge mid">🔍 ' + esc(tr('New staff vetted until {date}: they do not count yet', { date: Calendar.label(d.vetting) })) + '</span>');
    const t = People.talk(id), s = game.people.strike;
    if (s && s.dept === id && People.striking(id)) notes.push('<span class="badge bad">✊ ' + esc(tr('On strike until the night: {p} more asked', { p: pct(s.demand) })) + '</span>');
    else if (game.people.strikeNext && game.people.strikeNext.dept === id) notes.push('<span class="badge mid">✊ ' + esc(tr('A strike is called for tomorrow')) + '</span>');
    if (t) notes.push('<button class="btn small default" data-ppl="talks:' + id + '">✊ ' + esc(tr('{union} asks {p} more: answer by {date}', { union: union(id), p: pct(t.demand), date: Calendar.label(t.until) })) + ' ▸</button>');
    else notes.push('<span class="muted">' + esc(tr('{union}: next talks {date}', { union: union(id), date: Calendar.label(d.union.next) })) + '</span>');
    const tc = People.trainCheck(id);
    if (w.jobs && d.skill < SKILL_MAX) notes.push('<button class="btn small" data-ppl="train:' + id + '"' + (tc.ok ? '' : ' disabled') + '>🎓 ' + esc(tr('Train')) + ' · ' + fmtMoney(tc.cost) + '</button>');
    h += '<div class="deptNotes">' + notes.join('') + '</div>';
    return h + '</div></div>';
  }
  let deptMsg = null;
  function html() {
    const ids = People.list();
    let h = '';
    const W = People.wages();
    h += '<div class="facts">' +
      '<div><span>' + esc(tr('Staff')) + '</span><b>★ ' + Meters.stars(game.meters.staff === undefined ? 60 : game.meters.staff) + '</b></div>' +
      '<div><span>' + esc(tr('Departments')) + '</span><b>' + ids.length + '</b></div>' +
      '<div><span>' + esc(tr('Jobs')) + '</span><b>' + W.jobs + '</b></div>' +
      '<div><span>' + esc(tr('Wages a month')) + '</span><b>' + fmtMoney(W.total) + '</b></div></div>';
    if (deptMsg) h += '<p class="opsMsg ' + (deptMsg.bad ? 'bad' : 'ok') + '">' + esc(deptMsg.text) + '</p>';
    if (!ids.length) return h + '<p class="muted">' + esc(game.rank < LEVEL_RANK[1] ? tr('No departments yet. Teams open at rank {n}: then hire one in the Ops centre.', { n: LEVEL_RANK[1] })
      : tr('No departments yet: hire a team in the Ops centre.')) + '</p>';
    const order = Systems.ids().concat(['it']);
    h += '<div class="deptList">';
    for (const id of ids.slice().sort((a, b) => order.indexOf(a) - order.indexOf(b))) h += deptHtml(id, W);
    return h + '</div>';
  }
  function paint(root) { paintFaces(root); }
  function click(b) {
    const a = b.dataset.ppl;
    if (!a) return false;
    const [k, id] = a.split(':');
    if (k === 'cands') { openCands(id, 'depts'); return true; }
    if (k === 'talks') { openTalks(id, 'depts'); return true; }
    if (k === 'train') {
      const r = Actions.train(id);
      deptMsg = r.ok ? { text: '🎓 ' + tr('{dept} trained: skill +{n} · {money}', { dept: deptName(id), n: TRAIN_SKILL, money: fmtMoney(r.cost) }) } : { text: r.reason, bad: true };
      if (!r.ok) Sfx.error();
      return true;
    }
    return false;
  }

  // ---------- the cards: a pair of candidates, the union's talks ----------
  function candsHtml(id) {
    const list = People.candidates(id);
    let h = '<div class="scrHead"><h1>👔 ' + esc(tr('A chief for {dept}', { dept: deptName(id) })) + '</h1><button class="x" data-act="close" aria-label="' + esc(tr('Close')) + '">✖</button></div>';
    h += '<p class="muted candIntro">' + esc(serviceOf(id)) + ' · ' + esc(tr('Two candidates: each brings two strengths and one weakness. The team works without a chief too, only without the perks.')) + '</p>';
    if (view.result) h += '<p class="opsMsg ok">' + esc(view.result) + '</p>';
    if (list.length < 2) {
      h += '<p class="muted">' + esc(view.result ? '' : tr('No candidates now: a new pair comes tomorrow.')) + '</p>';
      return h + '<div class="btnRow"><button class="btn default" data-act="back">' + esc(tr('Close')) + '</button></div>';
    }
    h += '<div class="pair">';
    list.forEach((c, i) => {
      h += '<div class="cand">' + faceHtml(c, c.look.mood, window.innerHeight < 520 ? FACE_SIZE + 8 : FACE_SIZE_BIG) + '<div class="candText"><h2>' + esc(c.name) + '</h2><p class="muted">' + esc(tr('{n} years', { n: People.age(c) })) +
        ' · ' + esc(tr('{money} a month', { money: fmtMoney(c.salary) })) + '</p><ul class="traits">' +
        traitLi(c.strengths[0], true) + traitLi(c.strengths[1], true) + traitLi(c.weakness, false) + '</ul></div>' +
        '<button class="btn primary" data-pick="' + i + '">' + esc(tr('Hire {name}', { name: c.first })) + '</button></div>';
    });
    h += '</div><div class="btnRow"><button class="btn" data-act="pass">' + esc(tr('Show me others')) + ' <small>(' + esc(tr('a new pair tomorrow')) + ')</small></button>' +
      '<button class="btn secondary" data-act="back">' + esc(tr('Later')) + '</button></div>';
    return h;
  }
  function talksHtml(id) {
    const t = People.talk(id), d = People.dept(id);
    let h = '<div class="scrHead"><h1>✊ ' + esc(union(id)) + '</h1><button class="x" data-act="close" aria-label="' + esc(tr('Close')) + '">✖</button></div>';
    if (view.result) {
      h += '<p class="opsMsg ' + (view.result.bad ? 'bad' : 'ok') + '">' + esc(view.result.text) + '</p>';
      return h + '<div class="btnRow"><button class="btn default" data-act="back">' + esc(tr('Close')) + '</button></div>';
    }
    if (!t || !d) return h + '<p class="muted">' + esc(tr('No talks waiting.')) + '</p><div class="btnRow"><button class="btn default" data-act="back">' + esc(tr('Close')) + '</button></div>';
    const jobs = People.jobs(id), monthNow = Math.round(jobs * People.jobWage(id));
    if (view.offer === undefined || view.offer === null) view.offer = t.demand;
    const o = view.offer, ch = People.chance(id, o);
    h += '<p>' + esc(tr('The union of {dept} ({n} jobs, morale {m}) asks for {p} more pay. Answer by {date}; no answer counts as a refusal.', {
      dept: deptName(id), n: jobs, m: Math.round(d.morale), p: pct(t.demand), date: Calendar.label(t.until) })) + '</p>';
    const max = t.demand + OFFER_OVER, steps = Math.round(max / OFFER_STEP);
    h += '<div class="offerBox"><div class="offerTop"><span>' + esc(tr('Your offer')) + '</span><b class="offerP">' + pct(o) + '</b></div>' +
      '<div class="offerCtl"><button class="mini" data-off="-1" aria-label="' + esc(tr('Less')) + '">−</button><input type="range" id="offerRange" min="0" max="' + steps + '" step="1" value="' + Math.round(o / OFFER_STEP) + '">' +
      '<button class="mini" data-off="1" aria-label="' + esc(tr('More')) + '">+</button></div>' +
      '<div class="facts"><div><span>' + esc(tr('The union takes it')) + '</span><b class="' + (ch >= 0.75 ? 'ok' : ch >= 0.4 ? 'mid' : 'bad') + '">' + Math.round(ch * 100) + ' %</b></div>' +
      '<div><span>' + esc(tr('Wages a month')) + '</span><b>' + fmtMoney(monthNow) + ' → ' + fmtMoney(Math.round(monthNow * (1 + o))) + '</b></div>' +
      '<div><span>' + esc(tr('Strike if refused')) + '</span><b class="mid">' + Math.round(STRIKE_REFUSED * diff().trouble * People.perk(id, 'strike') * 100) + ' %</b></div></div>' +
      '<div class="chanceBar"><div style="width:' + Math.round(ch * 100) + '%"></div></div></div>';
    h += '<p class="fine talksNote">' + esc(tr('On strike the team does almost none of its work: its tasks come to your tray for the whole day, and the strike ends at the night with the demand given.')) + '</p>';
    h += '<div class="btnRow"><button class="btn primary" data-act="offer">' + esc(tr('Offer {p}', { p: pct(o) })) + '</button>' +
      '<button class="btn secondary" data-act="back">' + esc(tr('Later')) + '</button></div>';
    return h;
  }
  function render() {
    if (!view) return;
    panel.innerHTML = view.kind === 'cands' ? candsHtml(view.dept) : talksHtml(view.dept);
    paintFaces(panel);
  }
  function show(kind, id, back) {
    view = { kind, dept: id, back: back || null, offer: null, result: null };
    const c = game.people.cands[id], t = People.talk(id);
    seen.add(kind === 'cands' ? 'c:' + id + ':' + (c ? c.made : '') : 't:' + id + ':' + (t ? t.made : ''));
    openScreen('people');
  }
  function openCands(id, back) { show('cands', id, back); }
  function openTalks(id, back) { show('talks', id, back); }
  function open() { render(); }
  // leaving the card: back to the tab it came from, else to the game
  function back() {
    const b = view && view.back;
    view = null;
    if (b) openScreen('finance', { tab: b === 'ops' ? 'ops' : 'depts' }); else closeScreen();
  }
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled || !view) return;
    const id = view.dept;
    if (b.dataset.act === 'close' || b.dataset.act === 'back') { back(); return; }
    if (b.dataset.pick !== undefined) {
      const r = Actions.hireChief(id, +b.dataset.pick);
      if (r.ok) { view.result = '✅ ' + tr('{name} leads {dept} from today', { name: r.chief.name, dept: deptName(id) }); }
      else { Hud.banner(r.reason); Sfx.error(); }
      render();
      return;
    }
    if (b.dataset.act === 'pass') {
      const r = Actions.passChiefs(id);
      if (r.ok) { view.result = tr('Two other candidates come tomorrow.'); Sfx.click(); } else Sfx.error();
      render();
      return;
    }
    if (b.dataset.off) {
      const t = People.talk(id);
      if (!t) return;
      view.offer = clamp(Math.round(((view.offer || 0) + +b.dataset.off * OFFER_STEP) / OFFER_STEP) * OFFER_STEP, 0, t.demand + OFFER_OVER);
      Sfx.click();
      render();
      return;
    }
    if (b.dataset.act === 'offer') {
      const r = Actions.answerUnion(id, view.offer);
      if (!r.ok) { view.result = { text: r.reason, bad: true }; Sfx.error(); }
      else if (r.accepted) view.result = { text: '🤝 ' + tr('Deal: {dept} gets {p} more pay. Morale up.', { dept: deptName(id), p: pct(view.offer) }) };
      else view.result = { text: '✊ ' + (r.strike ? tr('Refused. The union calls a strike for tomorrow.') : tr('Refused. The union is angry but does not strike this time; it asks again in {n} months.', { n: TALKS_RETRY })), bad: true };
      render();
    }
  });
  panel.addEventListener('input', (e) => {
    if (e.target.id !== 'offerRange' || !view) return;
    view.offer = +e.target.value * OFFER_STEP;
    // only the numbers change: the slider keeps the finger
    const id = view.dept, t = People.talk(id), ch = People.chance(id, view.offer), jobs = People.jobs(id), monthNow = Math.round(jobs * People.jobWage(id));
    if (!t) return;
    panel.querySelector('.offerP').textContent = pct(view.offer);
    const f = panel.querySelectorAll('.offerBox .facts b');
    f[0].textContent = Math.round(ch * 100) + ' %';
    f[0].className = ch >= 0.75 ? 'ok' : ch >= 0.4 ? 'mid' : 'bad';
    f[1].textContent = fmtMoney(monthNow) + ' → ' + fmtMoney(Math.round(monthNow * (1 + view.offer)));
    panel.querySelector('.chanceBar div').style.width = Math.round(ch * 100) + '%';
    panel.querySelector('[data-act="offer"]').textContent = tr('Offer {p}', { p: pct(view.offer) });
  });

  // ---------- the notice on the map ----------
  // the first thing waiting that was not opened yet: a pair of candidates, a union's talks
  function waiting() {
    if (!game || !game.people) return null;
    for (const t of game.people.talks) if (!seen.has('t:' + t.dept + ':' + t.made) && People.has(t.dept)) return { kind: 'talks', dept: t.dept, key: 't:' + t.dept + ':' + t.made };
    for (const id of People.list()) {
      const c = game.people.cands[id];
      if (c && c.list.length === 2 && !People.dept(id).chief && !seen.has('c:' + id + ':' + c.made)) return { kind: 'cands', dept: id, key: 'c:' + id + ':' + c.made };
    }
    return null;
  }
  // a count for the Finance tabs' badges
  function pending() {
    if (!game || !game.people) return 0;
    let n = game.people.talks.length;
    for (const id of People.list()) { const c = game.people.cands[id]; if (c && c.list.length === 2 && !People.dept(id).chief) n++; }
    return n;
  }
  let shownKey = null;
  function updateNotice(playing) {
    const w = playing ? waiting() : null;
    notice.hidden = !w;
    if (!w) { shownKey = null; return; }
    if (shownKey === w.key) return;
    shownKey = w.key;
    notice.dataset.kind = w.kind;
    notice.dataset.dept = w.dept;
    const t = w.kind === 'talks' && People.talk(w.dept);
    notice.innerHTML = '<span class="nIcon">' + (w.kind === 'talks' ? '✊' : '👔') + '</span><span>' + esc(w.kind === 'talks'
      ? tr('{union} asks {p} more pay', { union: union(w.dept), p: t ? pct(t.demand) : '' })
      : tr('Two candidates to lead {dept}', { dept: deptName(w.dept) })) + '</span><b>' + esc(tr('Open')) + ' ▸</b>';
  }
  notice.addEventListener('click', () => {
    const k = notice.dataset.kind, id = notice.dataset.dept;
    if (k === 'talks') openTalks(id); else if (k === 'cands') openCands(id);
  });
  GameEvents.on('newGame', () => { seen.clear(); deptMsg = null; });
  GameEvents.on('loaded', () => { seen.clear(); deptMsg = null; });

  // ---------- the news ----------
  const on = (name, fn) => GameEvents.on(name, (e) => { if (typeof live === 'function' && live()) { const t = fn(e); if (t) Hud.news(t); } });
  const sysName = (dom) => tr(Systems.def(dom).name);
  const WHY = { breakdown: 'broke down', update: 'a failed update', power: 'a power cut', linked: 'taken down with {name}' };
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
  on('systemDown', (e) => (e.why === 'linked' || e.why === 'power') ? null : '🔧 ' + tr('{name} down: {why}, until {time}', {
    name: sysName(e.dom), why: tr(WHY[e.why] || e.why, { name: e.by ? sysName(e.by) : '' }), time: Calendar.clock(e.until) }) +
    (e.linked && e.linked.length ? ' · ' + tr('{n} more with it', { n: e.linked.length }) : ''));
  on('systemUp', (e) => (Systems.level(e.dom) >= 2 ? '✅ ' + tr('{name} works again', { name: sysName(e.dom) }) : null));
  on('powerCut', (e) => '⚡ ' + (e.saved ? tr('A power cut: the backup power station kept the systems going') : tr('A power cut: {n} systems down', { n: e.systems })));

  return { html, paint, click, open, render, openCands, openTalks, updateNotice, pending, look, back };
})();
