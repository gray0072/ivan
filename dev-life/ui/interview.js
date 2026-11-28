'use strict';

// Dev Life — ui/interview.js: a job interview as a short run of cards (spec/career.md › Interviews): the chat first
// (Communication and Calm decide the impression, shown as a bar), then the questions on Medium and Hard (2–3 a round,
// simple multiple choice from data/questions.js; when the hero's level is high enough the likely answer is marked
// "you know this one"; after each answer a line on why), then the result — the job, or a kind no with what would help
// ("They wanted more Backend"). The interview lives in S.career.interview (sim/offers.js), so a reload or a closed card
// goes on where it was (InterviewUI.open() with no offer). Owner: session 3 · track C (career UI). Contract:
// spec/contracts.md › UI › Cards; the steps are sim/offers.js's (interviewStart, chat, question, answer, result).
//
//   InterviewUI.open(offerId?, { onClose }?)   starts the interview for that offer, or goes on with the one running
//   InterviewUI.isOpen() → bool

const InterviewUI = {
  close: null,
  onClose: null,

  isOpen() { return !!this.close; },

  open(offerId, opts) {
    if (opts && opts.onClose) this.onClose = opts.onClose;
    const I = S.career.interview;
    if (!I && offerId) {
      if (!Offers.interviewStart(offerId)) { this.done(); return; }
    }
    if (!S.career.interview) { this.done(); return; }
    this.step();
  },
  done() {
    if (this.close) { const c = this.close; this.close = null; c(); }
    const fn = this.onClose;
    this.onClose = null;
    CareerTab.redraw();
    if (fn) fn();
  },
  card(spec) {
    if (this.close) { const c = this.close; this.close = null; c(); }
    // every choice of the run goes on through its onPick; the card is never dismissed by a stray tap
    spec.choices = spec.choices.map((c) => Object.assign({}, c, { onPick: () => { this.close = null; if (c.onPick) c.onPick(); } }));
    this.close = Cards.open(Object.assign({ dismiss: false }, spec));
    const t = Cards.top();
    if (t) t.el.classList.add('interview');
    return t;
  },
  offer() { const I = S.career.interview; return I ? Offers.find(I.offer) : null; },

  // the next card of the run, from the interview's state
  step() {
    const I = S.career.interview;
    const o = this.offer();
    if (!I || !o) { if (I) Offers.result(); this.done(); return; }
    const params = { company: o.company, title: CareerTab.titleName(o.title) };
    if (I.impression === null) {
      const ch = Offers.chance(o);
      this.card({ title: 'Interview at {company}', params, icon: '🤝',
        text: 'First a chat: who you are and what you like to build. Your Communication and Calm make the first impression.',
        html: '<div class="ivChance">' + trh('Your chance now') + ' <span class="chance ' + Why.chanceClass(ch.p) + '">' + Glossary.esc(Why.chanceWord(ch.p)) + '</span></div>',
        choices: [{ label: 'Start the chat', onPick: () => { Offers.chat(); this.impression(); } }] });
      return;
    }
    const q = Offers.question();
    if (q) { this.question(q, params); return; }
    this.result(params);
  },

  impression() {
    const I = S.career.interview, o = this.offer();
    if (!I || !o) { this.done(); return; }
    const v = I.impression;
    const word = v >= 0.66 ? 'A great first impression' : v >= 0.4 ? 'A good first impression' : 'A shaky start, but it is not over';
    const more = I.questions.length > 0;
    this.card({ title: word, params: { company: o.company }, icon: '💬',
      text: more ? 'Now a few questions about the work. A wrong answer lowers the chance, it never ends the interview.' : 'They thank you and promise an answer soon.',
      html: '<div class="ivMeter"><span>' + trh('Impression') + '</span><div class="bar ivBar ' + (v >= 0.66 ? 'hi' : v >= 0.4 ? 'mid' : 'lo') + '"><i style="width:' +
        Math.round(v * 100) + '%"></i></div></div>',
      choices: [{ label: more ? 'To the questions' : 'Wait for the answer', onPick: () => this.step() }] });
  },

  question(q, params) {
    const sk = SKILLS.find((s) => s.id === q.skill);
    const t = this.card({ title: 'Question {n} of {of}', params: Object.assign({ n: q.n, of: q.of }, params), icon: sk ? sk.icon : '💬',
      text: q.q, html: '<p class="hint ivSkill">' + (sk ? sk.icon + ' ' + Glossary.esc(tr(sk.name)) : '') + '</p>',
      choices: q.a.map((a, i) => ({ label: a, onPick: () => this.answered(q, i) })) });
    if (t && q.hint !== null && q.hint !== undefined) {
      const b = t.el.querySelector('.choice[data-i="' + q.hint + '"]');
      if (b) { b.classList.add('hinted'); b.insertAdjacentHTML('beforeend', '<span class="ivHint">✨ ' + trh('You know this one') + '</span>'); }
    }
  },
  answered(q, i) {
    const r = Offers.answer(i);
    if (!r) { this.step(); return; }
    this.card({ title: r.right ? 'Right!' : 'Not quite', icon: r.right ? '✓' : '💡',
      text: r.why, html: r.right ? '' : '<p class="ivRight">' + trh('The answer: {a}', { a: Glossary.plain(tr(q.a[r.rightIndex])) }) + '</p>',
      choices: [{ label: 'Next', primary: true, onPick: () => this.step() }] });
  },

  result(params) {
    const r = Offers.result();
    if (!r) { this.done(); return; }
    if (r.hired) {
      this.card({ title: 'You got the job!', params, icon: '🎉', text: 'You start as {title} at {company}.',
        choices: [{ label: 'Great', primary: true, onPick: () => this.done() }] });
      return;
    }
    const want = r.want ? SKILLS.find((s) => s.id === r.want) : null;
    this.card({ title: 'Not this time', params: Object.assign({ skill: want ? tr(want.name) : '' }, params), icon: '🤝',
      text: want ? '{company} said a kind no. They wanted more {skill}: learning it makes the next one likelier.' : '{company} said a kind no. Every interview makes the next one easier.',
      choices: [
        { label: 'OK', primary: true, onPick: () => this.done() },
        { label: 'Open the learning tab', onPick: () => { this.done(); Tabs.open('learn'); } }
      ] });
  }
};
