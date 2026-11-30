'use strict';

// Dev Life — ui/kids.js: the 🏠 tab's 🧸 Kids view (spec/life.md › Kids › How they grow, spec/screens.md › The tabs):
// what the kids cost a month (each line, the child allowance); one card per child at home — a small portrait (the
// kid puppet of art/people.js at their age), the name, the age and where they are by day, the bond, 📖 Learning and
// 🌱 Wellbeing in plain words with where they head and why, where Learning would take them at 19 — and the choices
// open at their age (who looks after them by day, the school, a tutor, a club), each with its cost a month and what
// it changes ▲▼ before it is picked; the grown-up kids: where they went, what they study, the help sent. Every action
// is a sim function (Kids.set). Owner: session 8 (group 5: the 🧸 Kids view). Contract: sim/kids.js.
//
//   KidsUI.render(el)   (ui/tabs/life.js calls it for the 'kids' view) · KidsUI.shown() → bool (the view's button)

const KidsUI = {
  GROUP_NAMES: { care: 'Who looks after them by day', school: 'School', tutor: 'A tutor', club: 'A club' },
  LINE_NAMES: { kids: 'Clothes and things', kindergarten: 'Kindergarten', nanny: 'A nanny', school: 'Private school', tutor: 'Tutors',
    hobbies: 'Clubs', 'kid-help': 'Help at university' },

  shown() { return !!S && (S.people.kids.length > 0 || !!S.people.expecting); },
  money(n) { return LifeTab.money(n); },

  // a stat in plain words
  learnWord(v) { return v >= 70 ? tr('top of the class') : v >= 55 ? tr('doing well at school') : v >= 40 ? tr('doing fine') : tr('finds school hard'); },
  wellWord(v) { return v >= 70 ? tr('happy and full of energy') : v >= 55 ? tr('happy') : v >= 40 ? tr('a bit up and down') : tr('often sad: more time together helps'); },
  littleWord(v) { return v >= 60 ? tr('curious, learns fast') : v >= 40 ? tr('learns at their own pace') : tr('needs time and patience'); },
  where(k, a) {
    if (k.left) return tr('Moved out');
    if (a < 1) return k.pick.care === 'nanny' ? tr('At home with a nanny') : tr('At home with you');
    if (a < KINDERGARTEN_AGES[1]) return k.pick.care === 'nanny' ? tr('At home with a nanny') : k.pick.care === 'private' ? tr('At a private kindergarten') : tr('At kindergarten');
    if (a < KID_SCHOOL_AGE) return k.pick.school === 'private' ? tr('Preschool class at a private school') : tr('Preschool class');
    return k.pick.school === 'private' ? tr('At a private school') : tr('At school');
  },
  ageText(k) {
    const a = People.kidAge(k);
    const months = Math.max(0, Math.floor((S.hour - Cal.hourOf(k.born.y, k.born.m, k.born.d, 0)) / (24 * 30.44)));
    return a < 1 ? tr('{n} months', { n: months }) : tr('age {n}', { n: a });
  },
  // ▲ / ▲▲ / ▼ / ▼▼ by a change of a target's points
  arrow(d) { const a = Math.abs(d); return a < 0.5 ? '' : (d > 0 ? '▲' : '▼') + (a >= 6 ? (d > 0 ? '▲' : '▼') : ''); },
  chip(icon, d, title) {
    const ar = this.arrow(d);
    return ar ? '<span class="fxi ' + (d > 0 ? 'up' : 'down') + '" title="' + Glossary.esc(title) + '">' + icon + '<b>' + ar + '</b></span>' : '';
  },
  // where a stat heads: the target's parts as a plain line
  whyLine(t, key) {
    const parts = t.parts.filter((p) => Math.abs(p.x) >= 0.5).map((p) => tr(p.t) + ' ' + (p.x > 0 ? '+' : '−') + fmtNum(Math.abs(Math.round(p.x))));
    return trh(key, { n: fmtNum(Math.round(t.v)), list: parts.length ? parts.join(', ') : tr('nothing special yet') });
  },

  render(el) {
    const esc = Glossary.esc, P = S.people;
    Kids.ensure();
    let html = '';
    if (!P.kids.length) {
      html += '<div class="tCard"><p class="hint">' + (P.expecting ? trh('A baby is on the way: due in {date}.', { date: fmtMonth(P.expecting.due) }) + ' ' : '') +
        trh('A child costs about {n} a month for clothes and things, more with a kindergarten, a school or a club. Here you choose them and watch the kids grow.',
          { n: fmtMoney(Money.price(KID_COSTS)) }) + '</p></div>';
      el.innerHTML = html;
      return;
    }
    // the month's costs
    const tot = Kids.total();
    const allowance = Kids.home().filter((k) => People.kidAge(k) < KID_ALLOWANCE_UNTIL).length * Money.price(KID_ALLOWANCE);
    html += '<h3>' + trh('What the kids cost') + '</h3><div class="tCard">' +
      Object.keys(this.LINE_NAMES).filter((id) => tot.lines[id]).map((id) =>
        '<div class="tRow"><span>' + esc(tr(this.LINE_NAMES[id])) + '</span><b>' + this.money(tot.lines[id]) + '</b></div>').join('') +
      '<div class="tRow total"><span>' + trh('Every month') + '</span><b>' + this.money(tot.kr) + '</b></div>' +
      (allowance ? '<div class="tRow"><span>' + trh('Child benefit from the state') + '</span><b class="up">+' + esc(fmtMoney(allowance)) + '</b></div>' : '') +
      '<p class="hint small">' + trh('Each choice below is a line of the month, with the year\'s prices. ▲ better, ▼ worse than the choice now.') + '</p></div>';
    const home = Kids.home(), grown = P.kids.filter((k) => k.left);
    html += home.map((k) => this.kidHtml(k, P.kids.indexOf(k))).join('');
    if (grown.length) html += '<h3>' + trh('Grown up') + '</h3><div class="tCard">' + grown.map((k) => this.grownHtml(k)).join('') + '</div>';
    if (home.length) html += '<p class="hint small">' + trh('Family hours raise the bond, and the bond lifts both Learning and Wellbeing. A little luck plays a part too.') + '</p>';
    el.innerHTML = html;
    el.querySelectorAll('canvas[data-kid]').forEach((cv) => this.draw(cv, P.kids.find((k) => k.id === cv.dataset.kid)));
    el.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => {
      const [id, g, o] = b.dataset.pick.split(':');
      LifeTab.act(Kids.set(id, g, o));
    }));
  },

  kidHtml(k, i) {
    const esc = Glossary.esc, a = People.kidAge(k), t = Kids.target(k), g = k.grow;
    const trend = (v, to) => (to - v > 1.5 ? ' <i class="ocMark up">▲</i>' : to - v < -1.5 ? ' <i class="ocMark down">▼</i>' : '');
    let html = '<div class="tCard kdKid"><div class="kdHead"><canvas class="kdPic" data-kid="' + esc(k.id) + '" aria-hidden="true"></canvas><div class="kdWho">' +
      '<div class="lfTitle">🧸 <b>' + esc(k.name) + '</b> <span class="hint small">' + esc(this.ageText(k)) + ' · ' + esc(this.where(k, a)) + '</span></div>' +
      '<div class="tRow"><span>' + trh('Your bond') + '</span><b>' + LifeTab.bar(k.bond) + ' ' + esc(LifeTab.closeWord(k.bond)) + '</b></div></div></div>';
    html += '<div class="tRow"><span>📖 ' + trh('Learning') + '</span><b>' + LifeTab.bar(g.learn) + ' ' + esc(a < KINDERGARTEN_AGES[1] ? this.littleWord(g.learn) : this.learnWord(g.learn)) + trend(g.learn, t.learn.v) + '</b></div>' +
      '<p class="hint small">' + this.whyLine(t.learn, 'Heads to about {n}: {list}.') + '</p>' +
      '<div class="tRow"><span>🌱 ' + trh('Wellbeing') + '</span><b>' + LifeTab.bar(g.well) + ' ' + esc(this.wellWord(g.well)) + trend(g.well, t.well.v) + '</b></div>' +
      '<p class="hint small">' + this.whyLine(t.well, 'Heads to about {n}: {list}.') + '</p>';
    if (a >= 10) html += '<p class="hint small">🎓 ' + trh('At {age}, with Learning like now: {uni}.', { age: KID_LEAVES_AGE, uni: tr(Kids.path(g.learn).name) }) + '</p>';
    // the choices open at their age
    for (const G of Kids.groups(k)) {
      if (G.options.length < 2) continue;
      html += '<div class="kdGroup"><h4>' + esc(tr(this.GROUP_NAMES[G.id])) + '</h4>' + G.options.map((o) => this.optHtml(k, G.id, o, G.pick === o.id)).join('') + '</div>';
    }
    html += '<div class="tRow total"><span>' + trh('A month for {name}', { name: k.name }) + '</span><b>' + this.money(Kids.cost(k) + Money.price(KID_COSTS)) + '</b></div>';
    return html + '</div>';
  },

  // an option: its cost a month and what it changes against the pick now (▲▼), Choose / Chosen
  optHtml(k, g, o, on) {
    const esc = Glossary.esc;
    const p = on ? null : Kids.preview(k, g, o.id);
    let fx = '';
    if (p) {
      fx = this.chip('📖', p.learn, tr('Learning')) + this.chip('🌱', p.well, tr('Wellbeing'));
      if (p.choresH) fx += '<span class="fxi ' + (p.choresH < 0 ? 'up' : 'down') + '">🧹 ' + esc(tr('{h} h a weekday', { h: (p.choresH > 0 ? '+' : '−') + LifeTab.hrs(Math.abs(p.choresH)) })) + '</span>';
      if (p.kr) fx += '<span class="fxi money ' + (p.kr < 0 ? 'up' : 'down') + '">🪙 ' + esc(tr('{n} a month', { n: (p.kr > 0 ? '+' : '−') + fmtMoney(Math.abs(p.kr)) })) + '</span>';
    }
    const note = o.you ? tr('You teach, in your family hours ({h} h a week for all of it).', { h: KID_CODING_FAMILY_H })
      : o.choresH ? tr('Gives you hours back: less chores on weekdays.') : o.colds && o.colds < 1 ? tr('Fewer colds brought home.') : '';
    return '<div class="lfItem kdOpt' + (on ? ' on' : '') + '"><span>' + o.icon + ' ' + esc(tr(o.name)) +
      '<small>' + (o.kr ? esc(tr('{n} a month', { n: fmtMoney(o.kr) })) : esc(tr('free'))) + (note ? ' · ' + esc(note) : '') + '</small>' +
      (fx ? '<span class="fx">' + fx + '</span>' : '') + '</span>' +
      (on ? '<b class="kdOn">✓ ' + esc(tr('Chosen')) + '</b>' : '<button type="button" class="ghost small" data-pick="' + esc(k.id + ':' + g + ':' + o.id) + '">' + trh('Choose') + '</button>') + '</div>';
  },

  grownHtml(k) {
    const esc = Glossary.esc, L = k.left;
    const help = L.help === 'monthly' ? (L.until && S.hour < L.until ? tr('you send {n} a month until {date}', { n: fmtMoney(Money.price(KID_STUDY_HELP_KR)), date: fmtMonth(L.until) }) : tr('you helped every month while they studied'))
      : L.help === 'car' ? tr('you gave them a car') : L.help === 'gift' ? tr('you gave them a gift to start with') : L.help === 'self' ? tr('they manage on their own') : '';
    const path = KID_PATHS.find((x) => x.id === L.path);
    return '<div class="lfRow"><span>🎓 <b>' + esc(k.name) + '</b> <span class="hint small">' + esc(tr('age {n}', { n: People.kidAge(k) })) + '</span></span><b>' + LifeTab.bar(k.bond) + '</b></div>' +
      '<p class="hint small">' + esc(tr('Left home in {y}: {uni}, {field}.', { y: Cal.at(L.at).y, uni: path ? tr(path.name) : L.path, field: KID_FIELDS[L.field] ? tr(KID_FIELDS[L.field]) : L.field })) +
      (help ? ' ' + esc(help.charAt(0).toUpperCase() + help.slice(1)) + '.' : '') + '</p>';
  },

  // the portrait: the kid puppet at their age, standing (a baby sitting) on a soft round
  draw(cv, k) {
    if (!cv || !k || typeof PeopleArt === 'undefined') return;
    const dpr = window.devicePixelRatio || 1;
    const w = cv.clientWidth || 64, h = cv.clientHeight || 80;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 220, 160, 0.12)';
    ctx.beginPath(); ctx.ellipse(w / 2, h * 0.58, w * 0.48, h * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    const age = Math.max(0.2, (S.hour - Cal.hourOf(k.born.y, k.born.m, k.born.d, 0)) / (24 * 365.25));
    const st = PeopleArt.stage(age), at = Cal.at(S.hour);
    const d = PeopleArt.dress('kid', S.people.kids.indexOf(k), at.y, Cal.season(at.m), age);
    const hM = (typeof PeopleArt.kidHeight === 'function' ? PeopleArt.kidHeight(Math.min(age, 18)) : 120) / 100;
    const scale = (h - 10) / Math.max(st === 'baby' ? 0.75 : 0.95, hM + 0.12);
    const p = { who: 'kid', age, look: k.look, pose: st === 'baby' ? 'sit' : st === 'toddler' ? 'stand' : 'stand', t: 0, facing: 1,
      clothes: d.clothes, colors: d.colors, mood: Math.max(-1, Math.min(1, ((k.bond || 60) - 45) / 40)), seed: 13 + S.people.kids.indexOf(k) };
    try { PeopleArt.draw(ctx, w / 2, h - 5, scale, p); } catch (e) { console.error('KidsUI.draw', e); }
  }
};
