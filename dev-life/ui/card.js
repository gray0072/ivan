'use strict';

// Dev Life — ui/card.js: the one kind of card every decision comes as (spec/screens.md › Cards): a drawing at the
// top, the title, two or three lines, the choices as big buttons with their effects under them — meters as ▲▲ ▲ ▼ ▼▼
// by size, money as a number with 🪙, skills' XP, time, and "?" with a chance word (likely / maybe / a long shot).
// A bottom sheet on a phone held upright, the text beside the choices on a phone held sideways. Cards stack: a
// confirmation opened from a card sits on top of it. Owner: session 2 · track D (UI kit). Contract:
// spec/contracts.md › UI › Cards, Effects.
//
//   Cards.show(instance)            a card of data/events.js (S.events.open): a choice calls Events.choose(iid, id);
//                                   a card of sim/neglect.js gets its "Why now" line (Cards.whyNow) and its fx
//                                   `neglect` says what it does (Neglect.describe: a habit, the day plan, a course…)
//   Cards.open(spec) → close()      a card a screen builds: { title, text, params, art, icon, wide, dismiss,
//                                   choices: [{ label, params, fx, odds, disabled: 'why not', primary, onPick() }] }
//   Cards.fxHtml(fx, odds, params)  the effects line, the same everywhere; days off (fx special) say their pay
//                                   (Cards.daysOffText: Career.daysOffQuote — paid days, unpaid days, sick pay)
//   Cards.close() (the top card) · Cards.isOpen() · Cards.clickPrimary() · Cards.escape() (the keys, ui/hud.js)
//   Cards.arrow(d) / Cards.weekArrow(perWeek) → '▲▲' | '▲' | '–' | '▼' | '▼▼'
// Space / Enter press only a harmless choice marked primary (OK, Later); real choices need a click or a tap. A card
// takes no tap for CARD_ARM_MS after it shows (a card can come at ▶▶▶ under a finger already on its way).

const Cards = {
  stack: [],          // [{ el, spec, instance }] the top is last

  root() { return document.getElementById('cards'); },
  isOpen() { return this.stack.length > 0; },
  top() { return this.stack[this.stack.length - 1] || null; },

  // ---------- a card of data/events.js ----------

  show(instance) {
    if (!instance) return;
    if (this.stack.some((c) => c.instance && c.instance.iid === instance.iid)) return;
    const card = typeof EVENT_CARDS !== 'undefined' && EVENT_CARDS.find((c) => c.id === instance.id);
    if (!card) { console.warn('Cards: no card', instance.id); return; }
    const params = this.textParams(instance.params);
    // a choice whose `needs` fail is shown greyed out with its reason — or not at all with `hide` (an offer to buy what
    // the hero already has gives way to its twin: "Put on your headphones")
    const can = (ch) => !(ch.needs && ch.needs.length && typeof Events.test === 'function' && !Events.test(ch.needs));
    const choices = (card.choices || []).filter((ch) => !ch.hide || can(ch)).map((ch) => {
      let disabled = null;
      if (!can(ch)) disabled = ch.why || 'Not possible now';
      return { label: ch.label, params, fx: this.resolve(ch.fx, instance.params), odds: ch.odds, disabled,
        primary: card.choices.length === 1, onPick: () => this.choose(instance, ch.id) };
    });
    this.build({ title: card.title, text: card.text, params, art: card.art, kind: card.kind, choices, dismiss: false, html: this.whyNow(instance.params) }, instance);
  },
  // a card sim/neglect.js brought (a warning, a consequence): its cause in plain words — the meter, the weeks it was
  // low, the warnings ignored (spec/life.md › When a warning is ignored)
  whyNow(p) {
    if (!p || !p.nStep || !p.meter) return '';
    const q = Why.params({ meter: p.meter, weeks: p.weeks || 1, warned: p.warned || 0 });
    return '<p class="cardWhy">' + trh(p.nStep === 'cons' ? '⚠️ Why now: {meter} low for {weeks} weeks · warnings ignored: {warned}.' :
      '⚠️ Why now: {meter} low for {weeks} weeks · hints ignored: {warned}.', q) + '</p>';
  },
  // the player's answer goes to the sim; the next card waiting (if any) comes up
  choose(instance, choiceId) {
    if (typeof Events.choose === 'function') Events.choose(instance.iid, choiceId);
    const next = S && S.events && S.events.open;
    if (next && next.iid !== instance.iid) setTimeout(() => this.show(next), 0);
  },
  // a card's rolled params for its texts: numbers grouped, ids by name (the sim's names: friend, skill …)
  textParams(p) {
    const out = Object.assign({ name: S ? S.hero.name : '' }, Why.params(p || {}));
    return out;
  },
  // a key that is a param ({ subject: { '{subject}': 10 } }, as sim/events.js resolves it): the id it names
  resolveKey(k, p) { return k.indexOf('{') < 0 ? k : k.replace(/\{(\w+)\}/g, (a, x) => (p[x] !== undefined ? String(p[x]) : a)); },
  // fx values written as '-{gift}' take the rolled number
  resolve(fx, params) {
    if (!fx) return fx;
    const p = params || {};
    const val = (v) => (typeof v === 'string' && /\{\w+\}/.test(v) ? Number(v.replace(/\{(\w+)\}/g, (a, k) => (p[k] !== undefined ? p[k] : 0))) : v);
    const out = {};
    for (const k of Object.keys(fx)) {
      const v = fx[k];
      out[k] = v && typeof v === 'object' && !Array.isArray(v) && k !== 'flag' && k !== 'special'
        ? Object.fromEntries(Object.entries(v).map(([a, b]) => [this.resolveKey(a, p), val(b)])) : val(v);
    }
    return out;
  },

  // ---------- a card a screen builds ----------

  open(spec) {
    const entry = this.build(Object.assign({ dismiss: true }, spec), null);
    return () => this.remove(entry);
  },

  build(spec, instance) {
    const root = this.root();
    const esc = Glossary.esc;
    const wrap = document.createElement('div');
    wrap.className = 'cardWrap' + (spec.wide ? ' wide' : '');
    const art = spec.icon || this.kindIcon(spec.kind);
    const choices = (spec.choices || []).map((c, i) => {
      const fx = c.fx || c.odds ? this.fxHtml(c.fx, c.odds, spec.params) : '';
      return '<button type="button" class="choice' + (c.primary ? ' primary' : '') + '" data-i="' + i + '"' + (c.disabled ? ' disabled' : '') + '>' +
        '<span class="cLabel">' + esc(Glossary.plain(tr(c.label, c.params || spec.params))) + '</span>' +
        (fx ? '<span class="fx">' + fx + '</span>' : '') +
        (c.disabled ? '<span class="cWhy">' + trh(c.disabled) + '</span>' : '') + '</button>';
    }).join('');
    wrap.innerHTML = '<div class="cardShade"></div><div class="card paper" role="dialog" aria-modal="true">' +
      '<div class="cardArt"><canvas></canvas><span class="cardIcon">' + art + '</span></div>' +
      '<div class="cardMain"><h2>' + trh(spec.title, spec.params) + '</h2>' +
      (spec.text ? '<div class="cardText">' + trh(spec.text, spec.params).split('\n').map((l) => '<p>' + l + '</p>').join('') + '</div>' : '') +
      (spec.html || '') + '</div>' +
      '<div class="choices">' + choices + '</div></div>';
    const entry = { el: wrap, spec, instance, armAt: 0 };
    wrap.querySelector('.choices').addEventListener('click', (e) => {
      const b = e.target.closest('button.choice');
      if (!b || b.disabled || !this.armed(entry)) return;
      const c = spec.choices[+b.dataset.i];
      this.remove(entry);
      if (c && c.onPick) c.onPick();
    });
    wrap.querySelector('.cardShade').addEventListener('click', () => { if (spec.dismiss && this.armed(entry)) this.remove(entry); });
    for (const c of this.stack) c.el.classList.add('under');
    root.appendChild(wrap);
    root.hidden = false;
    this.stack.push(entry);
    this.arm(entry);
    this.drawArt(wrap.querySelector('.cardArt'), spec.art);
    return entry;
  },
  // a card that just came (or came back on top) takes no tap for CARD_ARM_MS: a tap already on its way to what was
  // under the finger — the tab bar under a phone's bottom sheet, the next card's place — never answers it unseen
  arm(entry) { entry.armAt = (typeof performance !== 'undefined' ? performance.now() : Date.now()) + CARD_ARM_MS; },
  armed(entry) { return (typeof performance !== 'undefined' ? performance.now() : Date.now()) >= entry.armAt; },
  // the card's drawing: the scene's vignette of the place when render/vignettes.js has it, else the kind's icon
  drawArt(box, art) {
    const cv = box.querySelector('canvas');
    if (!art || typeof Vignettes === 'undefined' || typeof Vignettes.draw !== 'function' || typeof Scene.view !== 'function' || !S) { cv.remove(); return; }
    const dpr = window.devicePixelRatio || 1, w = box.clientWidth || 320, h = box.clientHeight || 120;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const ctx = cv.getContext('2d');
    ctx.scale(dpr, dpr);
    try { Vignettes.draw(ctx, { x: 0, y: 0, w, h }, art, Scene.view(S), 0); box.classList.add('drawn'); } catch (e) { cv.remove(); }
  },
  kindIcon(kind) {
    return ({ invite: '🍻', student: '🎓', health: '❤️', family: '👪', mishap: '🔧', chance: '✨', history: '📊', market: '📈',
      story: '✨', money: '💰', work: '💼', uni: '🎓' })[kind] || '✨';
  },

  remove(entry) {
    const i = this.stack.indexOf(entry);
    if (i < 0) return;
    this.stack.splice(i, 1);
    entry.el.remove();
    const top = this.top();
    if (top) { top.el.classList.remove('under'); this.arm(top); }
    else this.root().hidden = true;
    if (typeof Glossary !== 'undefined') Glossary.closeBubble();
  },
  close() { const t = this.top(); if (t) this.remove(t); },
  // every card: a new life, a loaded life
  clear() { while (this.stack.length) this.remove(this.top()); },

  // ---------- the keys (ui/hud.js) ----------

  clickPrimary() {
    const t = this.top();
    const b = t && t.el.querySelector('button.choice.primary:not([disabled])');
    if (b) { b.click(); return true; }
    return false;
  },
  // Esc closes a card a screen opened (a confirmation, a detail); a decision of the life stays
  escape() {
    const t = this.top();
    if (t && t.spec.dismiss) { this.remove(t); return true; }
    return false;
  },

  // ---------- the effects line ----------

  arrow(d) {
    if (!d) return '–';
    const big = Math.abs(d) >= FX_BIG;
    return d > 0 ? (big ? '▲▲' : '▲') : (big ? '▼▼' : '▼');
  },
  weekArrow(w) {
    if (w === undefined || w === null || Math.abs(w) < ARROW_WEEK_MIN) return '–';
    const big = Math.abs(w) >= ARROW_WEEK_BIG;
    return w > 0 ? (big ? '▲▲' : '▲') : (big ? '▼▼' : '▼');
  },
  // kr of 2010 → this year's money (sim/money.js), or as written for moneyNow
  money(kr2010) {
    if (typeof Money.price === 'function') return Money.price(kr2010);
    return Math.round(kr2010 * (S && S.money ? S.money.priceIndex || 1 : 1));
  },
  // days off (fx special: a vacation, sick days, a sick leave) say what they cost in pay (Career.daysOffQuote, the
  // number the autopilot and the feed use): "Paid: 5 of your 25 days left" / "Unpaid: you miss ≈ 12 400"
  // → { text, cls, title } | null (no work to miss)
  daysOffText(sp) {
    if (!sp || !sp.kind || typeof Career === 'undefined' || typeof Career.daysOffQuote !== 'function') return null;
    const q = Career.daysOffQuote(sp.kind, sp.days || 1);
    if (!q || q.who === 'none' || !q.workdays) return null;
    const n = fmtMoney(q.missed);
    if (q.kind === 'sick') {
      return q.who === 'employee' ? { cls: 'money down', text: tr('Sick pay: you miss ≈ {n}', { n }), title: tr('The first sick day is unpaid, then {p} % of the pay.', { p: Math.round(SICK_PAY * 100) }) }
        : { cls: 'money down', text: tr('No sick pay: you miss ≈ {n}', { n }), title: q.who === 'freelancer' ? tr('A freelancer has no sick pay: a day in bed bills no hours.') : tr('A student job pays only the hours worked.') };
    }
    if (q.who === 'employee' && !q.unpaid) return { cls: 'up', text: tr('Paid: {n} of your {left} days left', { n: q.paid, left: q.left }), title: tr('Paid vacation: {n} days a year with a job.', { n: q.allowance }) };
    if (q.who === 'employee' && q.paid) return { cls: 'money down', text: tr('Paid: {n} days, unpaid: {u} — you miss ≈ {kr}', { n: q.paid, u: q.unpaid, kr: n }), title: tr('Paid vacation: {n} days a year with a job.', { n: q.allowance }) };
    return { cls: 'money down', text: tr('Unpaid: you miss ≈ {n}', { n }), title: q.who === 'employee' ? tr('No paid vacation days left this year.')
      : q.who === 'freelancer' ? tr('A freelancer has no paid vacation: a day off bills no hours.') : tr('A student job pays only the hours worked.') };
  },
  fxHtml(fx, odds, params) {
    const esc = Glossary.esc;
    const out = [];
    const item = (cls, html, title) => out.push('<span class="fxi ' + cls + '"' + (title ? ' title="' + esc(title) + '"' : '') + '>' + html + '</span>');
    const f = fx || {};
    for (const m of METERS) {
      const d = f[m.id];
      if (typeof d !== 'number' || !d) continue;
      item(d > 0 ? 'up' : 'down', m.icon + '<b>' + this.arrow(d) + '</b>', tr(m.name) + ' ' + fmtDelta(d));
    }
    const money = typeof f.money === 'number' ? this.money(f.money) : 0;
    const kr = money + (typeof f.moneyNow === 'number' ? f.moneyNow : 0);
    if (kr) item('money ' + (kr > 0 ? 'up' : 'down'), '🪙 ' + esc(fmtDelta(kr)), tr('Money'));
    const off = this.daysOffText(f.special);
    if (off) item(off.cls, esc(off.text), off.title);
    if (f.xp) for (const id of Object.keys(f.xp)) {
      const sk = SKILLS.find((s) => s.id === id);
      if (sk && f.xp[id]) item('xp', sk.icon + '<b>+</b>', tr('{skill}: +{n} XP', { skill: tr(sk.name), n: fmtNum(f.xp[id]) }));
    }
    if (f.subject) for (const id of Object.keys(f.subject)) {
      const sub = UNI.subjects[id];
      if (sub && f.subject[id]) item('xp', '🎓<b>' + (f.subject[id] > 0 ? '+' : '−') + '</b>', tr(sub.name));
    }
    if (typeof f.hours === 'number' && f.hours) item('time', esc(tr('takes {n} h', { n: fmtNum(f.hours, f.hours % 1 ? 1 : 0) })));
    if (typeof f.perf === 'number' && f.perf) item(f.perf > 0 ? 'up' : 'down', esc(tr('Performance')) + ' <b>' + this.arrow(f.perf) + '</b>');
    if (typeof f.rep === 'number' && f.rep) item(f.rep > 0 ? 'up' : 'down', esc(tr('Reputation')) + ' <b>' + this.arrow(f.rep) + '</b>');
    if (typeof f.burnout === 'number' && f.burnout) item(f.burnout < 0 ? 'up' : 'down', '🔥<b>' + this.arrow(f.burnout) + '</b>', tr('Burnout risk'));
    if (typeof f.sleepDebt === 'number' && f.sleepDebt) item(f.sleepDebt < 0 ? 'up' : 'down', esc(tr('Sleep debt')) + ' <b>' + this.arrow(f.sleepDebt * 4) + '</b>');
    if (typeof f.weightKg === 'number' && f.weightKg) item('', '⚖️ ' + esc((f.weightKg > 0 ? '+' : '−') + Why.weight(Math.abs(f.weightKg))));
    // a warning's fix or a consequence's way back (sim/neglect.js): a habit, the day plan, a course, a time apart
    const ng = f.neglect && typeof Neglect !== 'undefined' ? Neglect.describe(f.neglect) : null;
    if (ng) item('time', esc(tr(ng.text, Why.params(ng.params))));
    for (const o of odds || []) {
      const p = o.p || 0;
      const title = Why.showExact() ? Math.round(p * 100) + ' %' : null;
      item('odds ' + Why.chanceClass(p), '? ' + esc(Glossary.plain(o.text ? tr(o.text, params) : tr('Something may happen'))) + ' · <em>' + esc(Why.chanceWord(p)) + '</em>', title);
    }
    return out.join('');
  }
};
