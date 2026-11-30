'use strict';

// Dev Life — ui/tabs/learn.js: the 📚 Learn tab (spec/career.md › Skills, Learning; spec/screens.md › The tabs): what
// the 📚 hours go to now (the skill, its level and XP bar, the speed, when the next level comes, what slows it: the
// computer, English, Focus), the learning methods with their speed, time and money (free tutorials, books, a course,
// a mentor, a bootcamp, the master's; who the mentor is, or how to get one: Ask a colleague to mentor you), *Study* (back to
// the university after dropping out, or a master's: UniTab.studyHtml), the learning plan (a queue of skills to a target level), every skill with its
// level, XP, best level, rust and the market's demand for it (Hot / Cooling), the big steps (a bootcamp between
// jobs, a conference) and the certificates. A tap on a skill makes it the one learned now; its "?" opens the Why?
// sheet. Owner: session 3 · track C (career UI). Contract: spec/contracts.md › UI › Tabs; the numbers come from
// sim/career.js (Career.learnInfo, methods, setLearning, queueAdd, queueRemove, startBootcamp, conference),
// sim/skills.js (Skills.need, Skills.rate), sim/market.js (demand, tags) and sim/routine.js (the week's XP).
//
//   registers the tab "learn" (order 30)
//   LearnTab.methodIcon(id) · LearnTab.methodName(id) · LearnTab.costText(cost)

const LearnTab = {
  METHOD_ICONS: { free: '📖', books: '📘', course: '💻', mentor: '🧑', bootcamp: '🚀', master: '🎓' },
  methodIcon(id) { return this.METHOD_ICONS[id] || '📚'; },
  methodName(id) {
    return ({ free: tr('Free tutorials & docs'), books: tr('Books'), course: tr('Online course'), mentor: tr('Mentor'), bootcamp: tr('Bootcamp'),
      master: tr("Master's degree") })[id] || '';
  },
  methodNote(id) {
    return ({ free: tr('The internet is full of lessons. English 5 makes them faster.'), books: tr('A book for each level. Best for Fundamentals.'),
      course: tr('A course a month. Its certificate counts for a junior.'), mentor: tr('An experienced person who helps you. Quickest of the everyday ways.'),
      bootcamp: tr('Three months of learning full time, between jobs.'), master: tr("Two years at the university: four skills at once.") })[id] || '';
  },
  costText(c, perk) {
    if (!c) return tr('through the university');
    if (c.kind === 'free') return tr('free');
    if (!c.kr) return tr('paid by your job');
    const n = fmtMoney(c.kr);
    return c.kind === 'once' ? tr('{n} a level', { n }) : c.kind === 'month' ? tr('{n} a month', { n }) : tr('{n} once', { n });
  },
  // a line under a skill in Your skills: what it is good for when the name does not say it
  NOTES: { fund: () => tr('Helps you pass job interviews: they ask about it.') },
  skill(id) { return SKILLS.find((s) => s.id === id) || null; },
  name(id) { const s = this.skill(id); return s ? tr(s.name) : id; },
  // a skill's rust now: 'rusting' (unused for over a year), 'soon' (within two months of it), null
  rust(id) {
    const s = S.skills[id], d = this.skill(id);
    if (!s || !d || !d.rusts || !s.lvl || s.used === null || s.used === undefined) return null;
    const days = (S.hour - s.used) / 24;
    if (days >= RUST_AFTER_DAYS) return s.lvl > Math.floor(s.best / 2) ? 'rusting' : null;
    return days >= RUST_AFTER_DAYS - 60 ? 'soon' : null;
  },
  key() {
    const sk = SKILL_IDS.map((id) => { const s = S.skills[id]; return s ? s.lvl + ':' + Math.floor(s.xp / Math.max(1, Skills.need(s.lvl)) * 50) + ':' + (this.rust(id) || '') : ''; }).join();
    return JSON.stringify([I18N.lang, sk, S.learn, S.routine.choices.learn, S.routine.choices.method, S.routine.plans.weekday.study, S.routine.plans.weekend.study,
      S.job && S.job.perks, S.job && S.job.id, S.people.mentor, !!S.flags.mentorDana, S.career.mentorAsk, S.uni.status, S.uni.back, S.uni.master, Cal.ym(S.hour), S.career.contacts, Math.round(S.money.cash / 1000), Math.round((S.calc.focus || 0) * 10)]);
  },

  render(el) {
    this.drawn = this.key();
    const info = Career.learnInfo();
    el.innerHTML = this.nowHtml(info) + this.methodsHtml(info) + UniTab.studyHtml() + this.planHtml(info) + this.skillsHtml(info) + this.bigHtml(info) + this.certsHtml(info);
    this.wire(el, info);
    UniTab.wireStudy(el, () => this.render(el));
  },
  // a redraw while the time runs never closes a list the player has open, and the plan's form keeps its picks
  refresh(el) {
    const a = document.activeElement;
    if (a && a.tagName === 'SELECT' && el.contains(a)) return;
    if (this.key() !== this.drawn) this.render(el);
  },
  form: null,                                           // the plan's form: { skill, level, method } the player picked

  // ---------- learning now ----------

  nowHtml(info) {
    const esc = Glossary.esc;
    const id = info.target.skill, d = this.skill(id);
    const s = S.skills[id] || { lvl: 0, xp: 0, best: 0 };
    const need = Skills.need(s.lvl);
    const pct = s.lvl >= SKILL_MAX ? 100 : Math.round(Math.max(0, Math.min(1, s.xp / Math.max(1, need))) * 100);
    const week = (Routine.preview().xp || {})[id] || 0;
    const hours = (S.routine.plans.weekday.study || 0) * 5 + (S.routine.plans.weekend.study || 0) * 2;
    const own = Skills.ownShare();                      // a student's share of the hours that is their own
    let when;
    if (s.lvl >= SKILL_MAX) when = trh('The top level: nothing more to learn here.');
    else if (week <= 0 && hours > 0 && own <= 0) when = trh('All your learning hours go to the university now. Give some to your own skills with the slider "Learning hours for the university" in the day plan.');
    else if (week <= 0) when = trh('No learning hours in your day plan yet.');
    else {
      const w = Math.max(1, Math.ceil((need - s.xp) / week));
      when = w > 104 ? trh('The next level is far away at this pace.') : trh('Level {n} in about {w} weeks at this pace.', { n: s.lvl + 1, w });
    }
    let h = '<h3>' + trh('Learning now') + '</h3><div class="tCard lnNow"><div class="lnNowHead"><span class="lnIcon">' + (d ? d.icon : '📚') + '</span><div>' +
      '<b>' + esc(this.name(id)) + '</b><div class="hint small">' + trh('Level {n}: {name}', { n: s.lvl, name: tr(SKILL_LEVEL_NAMES[s.lvl] || '') }) + '</div></div>' +
      '<span class="pill lnWay">' + this.methodIcon(info.target.method) + ' ' + esc(this.methodName(info.target.method)) + '</span></div>' +
      '<div class="bar lnXp"><i style="width:' + pct + '%"></i></div>' +
      (own < 1 ? '<div class="tRow"><span>' + trh('Learning hours: yours / for the university') + '</span><b>' +
        trh('{own} / {uni} h a week', { own: fmtNum(hours * own, (hours * own) % 1 ? 1 : 0), uni: fmtNum(hours * (1 - own), (hours * (1 - own)) % 1 ? 1 : 0) }) + '</b></div>'
        : '<div class="tRow"><span>' + trh('Learning hours') + '</span><b>' + trh('{n} h a week', { n: fmtNum(hours, hours % 1 ? 1 : 0) }) + '</b></div>') +
      '<div class="tRow"><span>' + trh('Speed') + '</span><b>' + trh('{n} XP an hour', { n: fmtNum(info.rate, info.rate % 1 ? 1 : 0) }) + '</b></div>' +
      '<p class="hint">' + when + '</p>';
    for (const n of this.limits(id)) h += '<p class="note warm lnLimit">' + n + '</p>';
    if (info.bootcamp) h += '<p class="note warm">' + trh('Bootcamp: {skill} until {date}.', { skill: this.name(info.bootcamp.skill), date: fmtDate(info.bootcamp.until) }) + '</p>';
    h += '<div class="btnRow"><button type="button" class="ghost small" data-day>' + trh('Learning hours in the day plan') + ' →</button></div></div>';
    return h;
  },
  // what slows the learning down now, in plain words
  limits(id) {
    const out = [];
    const f = typeof Computer !== 'undefined' && typeof Computer.learnFit === 'function' ? Computer.learnFit(id) : 1;
    const need = SKILL_FIELDS[id] && SKILL_FIELDS[id].pc;
    if (f < 1) {
      const what = { gpu: tr('a graphics card with its own memory'), ram: tr('more memory (RAM)'), mac: tr('a Mac') }[need] || tr('a stronger computer');
      out.push(trh('Your computer slows this down: {skill} wants {what}.', { skill: this.name(id), what }));
    }
    const en = S.skills.english ? S.skills.english.lvl : 0;
    if (en < 5 && id !== 'english') out.push(trh('Most lessons are in English: English 5 makes free tutorials faster.'));
    if ((S.calc.focus || 1) < 0.55) out.push(trh('Low Focus slows learning: sleep and rest help.'));
    return out;
  },

  // ---------- the methods ----------

  methodsHtml(info) {
    const esc = Glossary.esc;
    const base = (info.methods.find((m) => m.id === 'free') || {}).rate || 1;
    const cur = info.target.method;
    const plan = info.queue.length && Career.planHead() >= 0;
    return '<h3>' + trh('How to learn') + '</h3>' + (plan ? '<p class="hint">' + trh('Your learning plan runs now: a way picked here changes its first step.') + '</p>' : '') +
      '<div class="lnMethods">' + info.methods.map((m) => {
      const x = base ? m.rate / base : 1;
      const arrows = x >= 1.5 ? '▲▲' : x > 1.05 ? '▲' : '–';
      const pressed = m.id === cur;
      return '<button type="button" class="tCard lnMethod" data-method="' + m.id + '" aria-pressed="' + pressed + '"' + (m.ok || pressed ? '' : ' disabled') + '>' +
        '<span class="lnIcon">' + this.methodIcon(m.id) + '</span><span class="lnMain"><b>' + esc(this.methodName(m.id)) + '</b>' +
        '<span class="hint small">' + esc(this.methodNote(m.id)) + '</span>' +
        (!m.ok && m.why ? '<span class="lnWhy">' + trh(m.why) + '</span>' : '') + '</span>' +
        '<span class="lnRight"><span class="fxi up">' + esc(tr('speed')) + ' <b>' + arrows + '</b></span><small>×' + esc(fmtNum(x, 1)) + '</small>' +
        '<small>' + esc(this.costText(m.cost)) + '</small></span></button>';
    }).join('') + '</div>' + this.mentorHtml();
  },
  // who the mentor is, or where one comes from: Dana's offer at the first job, or a colleague the hero asks
  mentorHtml() {
    const M = typeof Career.mentor === 'function' ? Career.mentor() : null;
    if (!M) return '';
    let t;
    if (M.who === 'dana') t = trh('Your [[mentor|mentor]]: Dana, the senior from your first team. Pick the way Mentor above.');
    else if (M.who === 'colleague') t = trh('Your [[mentor|mentor]]: a colleague at {company}, while you work there. Pick the way Mentor above.', { company: M.company || '' });
    else t = trh('No [[mentor|mentor]] yet. One comes from work: ask an experienced colleague (here or in 💼 Career). At a first job, Dana may offer by herself.');
    const btn = M.who ? '' : '<div class="btnRow"><button type="button" class="ghost small" data-mentor' + (M.can ? '' : ' disabled') + '>🧑 ' + trh('Ask a colleague to mentor you') + '</button></div>' +
      '<p class="hint small">' + (M.can ? trh('Chance: {p}. Communication and good work make a yes more likely.', { p: Why.chanceWord(M.chance) }) : trh(M.why)) + '</p>';
    return '<div class="tCard lnMentor"><p class="hint">🧑 ' + t + '</p>' + btn + '</div>';
  },

  // ---------- the plan ----------

  planHtml(info) {
    const esc = Glossary.esc;
    const items = info.queue.map((q, i) => '<div class="lnQ"><span>' + (this.skill(q.skill) || {}).icon + ' ' + esc(this.name(q.skill)) + ' → ' +
      trh('level {n}', { n: q.target }) + ' · ' + esc(this.methodName(q.method)) + '</span><button type="button" class="x" data-unq="' + i + '" aria-label="' +
      esc(tr('Remove')) + '">×</button></div>').join('');
    const open = SKILLS.filter((s) => Skills.isOpen(s.id));
    const opt = open.map((s) => '<option value="' + s.id + '">' + esc(tr(s.name)) + '</option>').join('');
    const lv = []; for (let i = 1; i <= SKILL_MAX; i++) lv.push('<option value="' + i + '">' + esc(tr('level {n}', { n: i })) + '</option>');
    const mt = info.methods.filter((m) => m.ok && m.id !== 'bootcamp').map((m) => '<option value="' + m.id + '">' + esc(this.methodName(m.id)) + '</option>').join('');
    return '<h3>' + trh('Your learning plan') + '</h3><div class="tCard lnPlan">' +
      (items || '<p class="hint">' + trh('Empty: the hours go to the skill you picked. Add steps and each starts when the one before is done.') + '</p>') +
      '<div class="lnAdd"><select data-q-skill aria-label="' + esc(tr('Skill')) + '">' + opt + '</select><select data-q-level aria-label="' + esc(tr('Level')) + '">' + lv.join('') +
      '</select><select data-q-method aria-label="' + esc(tr('How to learn')) + '">' + mt + '</select>' +
      '<button type="button" class="ghost small" data-q-add>' + trh('Add to the plan') + '</button></div></div>';
  },

  // ---------- the skills ----------

  skillsHtml(info) {
    const esc = Glossary.esc;
    const tags = Market.tags();
    const groups = [['tech', tr('Programming')], ['base', tr('The base')], ['soft', tr('People and words')]];
    const plan = info.queue.length && Career.planHead() >= 0;
    let h = '<h3>' + trh('Your skills') + '</h3><p class="hint">' + (plan ? trh('Tap a skill to learn it now: it becomes the first step of your plan, the others wait.')
      : trh('Tap a skill to learn it now.')) + ' ' + trh('Hot means companies want it more this year.') + '</p>';
    for (const [g, gname] of groups) {
      const list = SKILLS.filter((s) => s.group === g && Skills.isOpen(s.id));
      if (!list.length) continue;
      h += '<div class="lnGroup"><span class="lnGroupName">' + esc(gname) + '</span>' + list.map((d) => {
        const s = S.skills[d.id] || { lvl: 0, xp: 0, best: 0 };
        const pct = s.lvl >= SKILL_MAX ? 100 : Math.round(Math.max(0, Math.min(1, s.xp / Math.max(1, Skills.need(s.lvl)))) * 100);
        const rust = this.rust(d.id);
        const chart = SKILL_FIELDS[d.id] && SKILL_FIELDS[d.id].chart;
        const dem = chart ? Market.demand(d.id) : null;
        const tag = tags[d.id];
        const now = info.target.skill === d.id;
        const chips = [];
        if (now) chips.push('<span class="lnChip now">📚 ' + esc(tr('now')) + '</span>');
        if (tag) chips.push('<span class="lnChip ' + tag + '">' + (tag === 'hot' ? '▲ ' + esc(tr('Hot')) : '▼ ' + esc(tr('Cooling'))) + '</span>');
        if (dem !== null) chips.push('<span class="lnChip dem" title="' + esc(tr('Demand: how much companies want it, 1 is usual')) + '">' + esc(tr('demand ×{n}', { n: fmtNum(dem, 1) })) + '</span>');
        if (rust) chips.push('<span class="lnChip rust">▼ ' + esc(rust === 'rusting' ? tr('rusting') : tr('rusts soon')) + '</span>');
        if (s.best > s.lvl) chips.push('<span class="lnChip">' + esc(tr('best {n}', { n: s.best })) + '</span>');
        return '<div class="lnSkill' + (now ? ' now' : '') + '"><button type="button" class="lnSkBtn" data-learn="' + d.id + '">' +
          '<span class="lnIcon">' + d.icon + '</span><span class="lnMain"><span class="lnSkTop"><b>' + esc(tr(d.name)) + '</b><span class="lnLv">' +
          esc(tr(SKILL_LEVEL_NAMES[s.lvl] || '')) + ' · ' + s.lvl + '</span></span><span class="bar"><i style="width:' + pct + '%"></i></span>' +
          (this.NOTES[d.id] ? '<span class="hint small">' + esc(this.NOTES[d.id]()) + '</span>' : '') +
          (chips.length ? '<span class="lnChips">' + chips.join('') + '</span>' : '') + '</span></button>' +
          '<button type="button" class="lnWhyBtn" data-why="' + d.id + '" aria-label="' + esc(tr('Why?')) + '">?</button></div>';
      }).join('') + '</div>';
    }
    return h;
  },

  // ---------- the big steps ----------

  bigHtml(info) {
    const esc = Glossary.esc;
    const target = info.target.skill;
    const boot = info.methods.find((m) => m.id === 'bootcamp');
    const perk = !!(S.job && S.job.perks && S.job.perks.indexOf('conference') >= 0);
    const confKr = Money.price(CONF_KR);
    const recent = S.career.contacts && S.career.contacts > S.hour;
    const confOk = !recent && (perk || Money.canAfford(confKr));
    let h = '<h3>' + trh('Big steps') + '</h3><div class="lnBig">';
    if (!info.bootcamp && boot) {
      h += '<button type="button" class="tCard lnStep" data-bootcamp' + (boot.ok ? '' : ' disabled') + '><span class="lnIcon">🚀</span><span class="lnMain"><b>' +
        trh('A bootcamp: {skill}', { skill: this.name(target) }) + '</b><span class="hint small">' + trh('Three months full time, three times as fast. Only between jobs.') + '</span>' +
        (boot.ok ? '' : '<span class="lnWhy">' + trh(boot.why || 'Not possible now') + '</span>') + '</span><span class="lnRight"><b>' + CareerTab.money(boot.cost.kr) + '</b></span></button>';
    }
    h += '<button type="button" class="tCard lnStep" data-conf' + (confOk ? '' : ' disabled') + '><span class="lnIcon">🎤</span><span class="lnMain"><b>' +
      trh('A [[conference]]') + '</b><span class="hint small">' + trh('Two days of talks: a burst of {skill}, new ideas, people who know you.', { skill: this.name(target) }) + '</span>' +
      '<span class="fx">' + Cards.fxHtml(CONF_FX) + '</span>' +
      (recent ? '<span class="lnWhy">' + trh('You met many people lately. Next time in a few months.') + '</span>' : (!confOk ? '<span class="lnWhy">' + trh('Not enough money') + '</span>' : '')) +
      '</span><span class="lnRight"><b>' + (perk ? esc(tr('paid by your job')) : CareerTab.money(confKr)) + '</b></span></button></div>';
    return h;
  },

  certsHtml(info) {
    const esc = Glossary.esc;
    if (!info.certificates.length) return '';
    return '<h3>' + trh('Certificates') + '</h3><div class="tCard">' + info.certificates.slice().reverse().map((c) =>
      '<div class="tRow"><span>' + (this.skill(c.skill) || {}).icon + ' ' + esc(this.name(c.skill)) + ' · ' + trh('level {n}', { n: c.level }) + '</span><b>' +
      esc(fmtMonth(c.hour)) + '</b></div>').join('') + '</div>';
  },

  // ---------- the taps ----------

  wire(el, info) {
    const on = (sel, fn) => el.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => fn(b)));
    const redraw = () => CareerTab.redraw();
    on('[data-learn]', (b) => { if (Career.setLearning(b.dataset.learn)) { HUD.banner('Learning now: {skill}', { skill: this.name(b.dataset.learn) }); redraw(); } });
    on('[data-why]', (b) => Why.open('skill', b.dataset.why));
    on('[data-method]', (b) => {
      if (Career.setLearning(null, b.dataset.method)) { redraw(); return; }
      const m = info.methods.find((x) => x.id === b.dataset.method);
      HUD.banner((m && m.why) || 'Not possible now');
    });
    on('[data-unq]', (b) => { Career.queueRemove(+b.dataset.unq); redraw(); });
    on('[data-mentor]', () => CareerTab.askMentor());
    on('[data-day]', () => Tabs.open('day'));
    const sk = el.querySelector('[data-q-skill]'), lv = el.querySelector('[data-q-level]'), mt = el.querySelector('[data-q-method]');
    if (sk && lv) {
      const F = this.form;
      const has = (sel, v) => !!sel && [...sel.options].some((o) => o.value === String(v));
      const sync = () => { const s = S.skills[sk.value]; lv.value = String(Math.min(SKILL_MAX, (s ? s.lvl : 0) + 1)); };
      // the way is kept only once the player picks one in the form, so a new way in How to learn shows up there
      const keep = (way) => { this.form = { skill: sk.value, level: lv.value, method: way && mt ? mt.value : (this.form && this.form.method) || null }; };
      sk.value = F && has(sk, F.skill) ? F.skill : info.target.skill;
      if (F && F.skill === sk.value && has(lv, F.level)) lv.value = F.level; else sync();
      // the way: the one picked in the form, else the way learned now (How to learn), not the list's first
      if (mt) mt.value = F && has(mt, F.method) ? F.method : has(mt, info.target.method) ? info.target.method : mt.value;
      sk.addEventListener('change', () => { sync(); keep(false); });
      lv.addEventListener('change', () => keep(false));
      if (mt) mt.addEventListener('change', () => keep(true));
    }
    on('[data-q-add]', () => {
      if (Career.queueAdd(sk.value, +lv.value, mt ? mt.value : info.target.method)) { this.form = null; redraw(); }
    });
    on('[data-bootcamp]', () => this.bootcamp(info.target.skill));
    on('[data-conf]', () => {
      if (Career.conference(info.target.skill)) HUD.banner('Conference: new ideas and new contacts', {});
      redraw();
    });
  },
  bootcamp(skill) {
    const boot = Career.methods(skill).find((m) => m.id === 'bootcamp');
    Cards.open({
      title: 'A bootcamp in {skill}?', params: { skill: this.name(skill), n: fmtMoney(boot ? boot.cost.kr : 0) }, icon: '🚀',
      text: 'Three months of learning all day, for {n}. It is the fastest way, but you earn nothing meanwhile.',
      choices: [
        { label: 'Not now', primary: true },
        { label: 'Start the bootcamp', fx: { moneyNow: -(boot ? boot.cost.kr : 0) }, onPick: () => { Career.startBootcamp(skill); CareerTab.redraw(); } }
      ]
    });
  }
};

Tabs.register({
  id: 'learn', icon: '📚', title: 'Learn', order: 30,
  visible: () => !!S && !!S.skills,
  render: (el) => LearnTab.render(el),
  refresh: (el) => LearnTab.refresh(el)
});
