'use strict';

// Dev Life — ui/routine.js: the 🗓️ Day tab (spec/life.md › The routine): the two plans, Weekday and Weekend, as a
// 24-hour ring (a clock face with coloured arcs) and a slider per activity (± half an hour); the hours fixed by the
// situation (classes, work, commute, chores) are grey and explained — classes can be skipped (moved down) and a job's
// work on a weekday raised above its core hours (overtime, moved up); the weekly arrows of every meter, the month's
// money and the skills' speed update live while a slider moves (Routine.preview, pure); the presets and the choices
// inside the activities (which skills to learn — a folded multi-pick of the skills in focus, the same as 📚's
// (Skills.toggle), with the skill learned now and why —, the sport, the hobby, the side project). Owner: session 2 · track D (UI
// kit). Contract: spec/contracts.md › UI › Tabs, The state › routine.
//
// The sliders move a draft copy of the plans (ui/ never writes S); releasing one calls Routine.set(kind, act, hours)
// and the draft follows S again. Until the sim's Routine exists, the draft balances itself (a growing activity takes
// its hours from ROUTINE_TAKE_ORDER) and the arrows show S.calc.weekly.
//   registers the tab "day" (order 10) · RoutineUI.kind ('weekday' | 'weekend')

const RoutineUI = {
  kind: null,
  draft: null,
  synced: '',
  dragging: false,

  // the activities' choices (S.routine.choices): ids → their names (literal tr() calls, so the checker sees them)
  sportNames() { return { running: tr('Running'), gym: tr('Gym'), cycling: tr('Cycling'), swimming: tr('Swimming'), yoga: tr('Yoga'), football: tr('Football with friends') }; },
  hobbyNames() { return { games: tr('Games'), series: tr('Series'), reading: tr('Reading'), music: tr('Music'), drawing: tr('Drawing'), board: tr('Board games') }; },
  sideNames() { return { opensource: tr('Open source'), app: tr('Own app'), freelance: tr('Freelance gig'), blog: tr('Blog and videos') }; },
  presetNames() {
    return { balanced: tr('Balanced'), crunch: tr('Crunch'), sprint: tr('Study sprint'), family: tr('Family first'), recovery: tr('Recovery'), session: tr('Exam session') };
  },
  presetIds() {
    const ids = ['balanced', 'crunch', 'sprint', 'family', 'recovery'];
    if (S.uni && S.uni.phase === 'session' && S.uni.status === 'studying') ids.unshift('session');
    return ids;
  },

  sync() {
    this.draft = JSON.parse(JSON.stringify(S.routine.plans));
    this.synced = JSON.stringify(S.routine.plans);
  },
  // the timetable's hours of classes on a weekday (skipping is setting fewer)
  timetable() {
    const y = S.uni && UNI.years[S.uni.year];
    return S.uni && S.uni.status === 'studying' && S.uni.phase === 'term' && y ? y.classesH : 0;
  },
  // the job's core hours on a weekday (the work slider's bottom: less is not possible, more is overtime)
  core() { return S.job && typeof Routine.workCore === 'function' ? Routine.workCore('weekday') : 0; },
  // can the player move it? the free activities always; classes downwards on a weekday; a job's work upwards on a
  // weekday (overtime, up to OVERTIME_MAX_H above the core hours)
  movable(act, kind) {
    const a = ACTIVITIES.find((x) => x.id === act);
    if (!a) return false;
    if (act === 'classes') return kind === 'weekday' && this.timetable() > 0;
    if (act === 'work') return kind === 'weekday' && this.core() > 0;
    return !a.fixed;
  },

  // ---------- the draft ----------

  setDraft(kind, act, hours) {
    const plan = this.draft[kind];
    let v = Math.round(Math.max(0, Math.min(ROUTINE_MAX_H, hours)) / ROUTINE_STEP_H) * ROUTINE_STEP_H;
    if (act === 'classes') v = Math.min(v, this.timetable());
    if (act === 'work') v = Math.max(this.core(), Math.min(this.core() + OVERTIME_MAX_H, v));
    let d = v - (plan[act] || 0);
    if (d > 0) {
      let left = d;
      for (const a of ROUTINE_TAKE_ORDER) {
        if (a === act || left <= 0) continue;
        const t = Math.min(plan[a] || 0, left);
        plan[a] = (plan[a] || 0) - t;
        left -= t;
      }
      plan[act] = (plan[act] || 0) + d - left;
    } else if (d < 0) {
      const to = act === 'hobby' ? 'sleep' : 'hobby';
      plan[to] = (plan[to] || 0) - d;
      plan[act] = v;
    }
  },
  commit(kind, act) {
    if (typeof Routine.set === 'function') {
      Routine.set(kind, act, this.draft[kind][act]);
      this.sync();
    }
    this.update();
  },
  preview() {
    if (typeof Routine.preview === 'function') {
      try { return Object.assign({ live: true }, Routine.preview(this.draft)); } catch (e) { console.error('Routine.preview failed', e); }
    }
    return { live: false, meters: (S.calc && S.calc.weekly) || {}, money: null, xp: null };
  },

  // ---------- the ring: the day from waking up, sleep around 03:00 ----------

  blocks(plan) {
    const out = [];
    const sleep = plan.sleep || 0;
    let t = (27 - sleep / 2) % 24;
    out.push({ act: 'sleep', from: t, h: sleep });
    t += sleep;
    for (const a of ['classes', 'work', 'commute', 'study', 'side', 'sport', 'family', 'friends', 'hobby', 'chores']) {
      const h = plan[a] || 0;
      if (h > 0) { out.push({ act: a, from: t % 24, h }); t += h; }
    }
    return out;
  },
  ringSvg(plan) {
    const cx = 100, cy = 100, R = 94, r = 64;
    const pt = (hour, rad) => {
      const a = (hour / 24) * Math.PI * 2 - Math.PI / 2;
      return (cx + Math.cos(a) * rad).toFixed(2) + ' ' + (cy + Math.sin(a) * rad).toFixed(2);
    };
    const arcs = this.blocks(plan).map((b) => {
      const color = (ACTIVITIES.find((x) => x.id === b.act) || {}).color || '#888';
      if (b.h >= 24) return '<circle cx="100" cy="100" r="79" fill="none" stroke="' + color + '" stroke-width="30"/>';
      const large = b.h > 12 ? 1 : 0, a0 = b.from, a1 = b.from + b.h;
      return '<path class="arc" data-act="' + b.act + '" fill="' + color + '" d="M ' + pt(a0, R) + ' A ' + R + ' ' + R + ' 0 ' + large + ' 1 ' + pt(a1, R) +
        ' L ' + pt(a1, r) + ' A ' + r + ' ' + r + ' 0 ' + large + ' 0 ' + pt(a0, r) + ' Z"/>';
    }).join('');
    const ticks = [0, 6, 12, 18].map((h) => {
      const p = pt(h, 56).split(' ');
      return '<text x="' + p[0] + '" y="' + p[1] + '" class="tick">' + (h < 10 ? '0' : '') + h + '</text>';
    }).join('');
    return '<svg class="ring" viewBox="0 0 200 200" aria-hidden="true">' + arcs + ticks + '</svg>';
  },

  // ---------- the tab ----------

  render(el) {
    if (!this.kind) this.kind = Cal.isWeekend(Cal.dayOfHour(S.hour)) ? 'weekend' : 'weekday';
    if (!this.dragging) this.sync();
    const esc = Glossary.esc;
    const seg = (k, label) => '<button type="button" data-kind="' + k + '" aria-pressed="' + (this.kind === k) + '">' + label + '</button>';
    el.innerHTML =
      '<p class="hint">' + trh('Plan an ordinary day. Move a slider and watch the arrows.') + '</p>' +
      '<div class="seg wide" role="group">' + seg('weekday', trh('Weekday')) + seg('weekend', trh('Weekend')) + '</div>' +
      '<div class="rtMain"><div class="rtRing"></div><div class="rtRows"></div></div>' +
      '<h3>' + trh('Each week this plan gives') + '</h3><div class="rtFx"></div>' +
      '<h3>' + trh('Ready plans') + '</h3><div class="presets">' + this.presetIds().map((id) =>
        '<button type="button" class="chip" data-preset="' + id + '" aria-pressed="' + (S.routine.preset === id) + '">' + esc(this.presetNames()[id]) + '</button>').join('') + '</div>' +
      '<h3>' + trh('What you do in the hours') + '</h3><div class="rtChoices">' + this.choicesHtml() + '</div>';
    el.querySelector('.seg').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-kind]');
      if (b) { this.kind = b.dataset.kind; this.render(el); }
    });
    el.querySelector('.presets').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-preset]');
      if (!b) return;
      if (typeof Routine.preset === 'function') { Routine.preset(b.dataset.preset); this.sync(); this.render(el); }
      else HUD.banner('The ready plans arrive with the simulation.');
    });
    el.querySelector('.rtChoices').addEventListener('change', (e) => this.choose(e.target));
    el.querySelector('.rtChoices').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-focus]');
      if (b && Skills.toggle(b.dataset.focus)) { this.learnDraw(); this.update(); }
    });
    // the folded list remembers being open (a redraw keeps it)
    el.querySelector('.rtChoices').addEventListener('toggle', (e) => { if (e.target.classList && e.target.classList.contains('rtLearnPick')) this.learnOpen = e.target.open; }, true);
    el.querySelector('.rtChoices').addEventListener('input', (e) => { if (e.target.dataset.choice === 'uniShare') this.shareLabel(e.target); });
    this.el = el;
    this.buildRows();
    this.update();
  },
  // what the rows are built from: a new job or none rebuilds them (the Work slider comes and goes with the job)
  rowsSig() { return JSON.stringify([this.kind, this.core()]); },
  buildRows() {
    this.builtSig = this.rowsSig();
    const box = this.el.querySelector('.rtRows');
    const plan = this.draft[this.kind];
    const esc = Glossary.esc;
    box.innerHTML = ACTIVITIES.filter((a) => this.movable(a.id, this.kind) || (plan[a.id] || 0) > 0).map((a) => {
      const move = this.movable(a.id, this.kind);
      const max = a.id === 'classes' ? this.timetable() : a.id === 'work' ? this.core() + OVERTIME_MAX_H : ROUTINE_MAX_H;
      const min = a.id === 'work' ? this.core() : 0;
      return '<div class="rtRow' + (move ? '' : ' fixed') + '" data-act="' + a.id + '" style="--c:' + a.color + '">' +
        '<span class="raName"><span class="raIcon">' + a.icon + '</span> ' + esc(tr(a.name)) + '</span>' +
        (move
          ? '<button type="button" class="step" data-step="-1" aria-label="' + esc(tr('Less')) + '">−</button>' +
            '<input type="range" min="' + min + '" max="' + max + '" step="' + ROUTINE_STEP_H + '" aria-label="' + esc(tr(a.name)) + '">' +
            '<button type="button" class="step" data-step="1" aria-label="' + esc(tr('More')) + '">+</button>'
          : '<span class="raFixed">' + esc(this.fixedWhy(a.id)) + '</span>') +
        '<b class="raVal"></b><span class="raNote"></span></div>';
    }).join('');
    box.querySelectorAll('input[type=range]').forEach((inp) => {
      const act = inp.closest('.rtRow').dataset.act;
      inp.addEventListener('input', () => { this.dragging = true; this.setDraft(this.kind, act, +inp.value); this.update(); });
      inp.addEventListener('change', () => { this.dragging = false; this.commit(this.kind, act); });
    });
    // one handler on the box (onclick, not a listener added again when the rows are rebuilt)
    box.onclick = (e) => {
      const b = e.target.closest('button.step');
      if (!b) return;
      const act = b.closest('.rtRow').dataset.act;
      this.setDraft(this.kind, act, (this.draft[this.kind][act] || 0) + (+b.dataset.step) * ROUTINE_STEP_H);
      this.commit(this.kind, act);
    };
  },
  fixedWhy(act) {
    if (act === 'work') return tr('your job');
    if (act === 'commute') return tr('the way there and back');
    if (act === 'chores') return tr('meals and the home');
    if (act === 'classes') return tr('the timetable');
    return tr('fixed');
  },
  // the numbers of the rows, the ring and the arrows: no rebuild, so a slider keeps moving under the finger
  update() {
    if (!this.el || !this.el.isConnected) return;
    const plan = this.draft[this.kind];
    this.el.querySelectorAll('.rtRow').forEach((row) => {
      const act = row.dataset.act, v = plan[act] || 0;
      const inp = row.querySelector('input');
      if (inp && document.activeElement !== inp) inp.value = v;
      else if (inp && !this.dragging) inp.value = v;
      row.querySelector('.raVal').textContent = tr('{n} h', { n: fmtNum(v, v % 1 ? 1 : 0) });
      const note = row.querySelector('.raNote');
      note.textContent = act === 'classes' && v < this.timetable() ? tr('skipping classes')
        : act === 'work' && this.kind === 'weekday' && v > this.core() + 1e-9 ? tr('{n} h of overtime', { n: fmtNum(v - this.core(), (v - this.core()) % 1 ? 1 : 0) }) : '';
    });
    this.el.querySelector('.rtRing').innerHTML = this.ringSvg(plan) +
      '<div class="ringMid"><b>' + Glossary.esc(this.kind === 'weekday' ? tr('Weekday') : tr('Weekend')) + '</b></div>';
    this.fx();
  },
  fx() {
    const p = this.preview();
    const esc = Glossary.esc;
    const simple = PauseMenu.setting('simple');
    const meters = HUD.meterIds(S).map((id) => {
      const m = METERS.find((x) => x.id === id), w = p.meters ? p.meters[id] : undefined;
      const a = Cards.weekArrow(w);
      const cls = a === '–' ? 'flat' : a[0] === '▲' ? 'up' : 'down';
      return '<button type="button" class="fxw ' + cls + '" data-meter="' + id + '" title="' + esc(tr(m.name)) + '">' +
        '<span class="mIcon">' + m.icon + '</span><b>' + a + '</b>' +
        (!simple && typeof w === 'number' ? '<small>' + esc(fmtDelta(w, Math.abs(w) < 10 && w % 1 ? 1 : 0)) + '</small>' : '') + '</button>';
    }).join('');
    let extra = '';
    if (typeof p.money === 'number') extra += '<span class="fxi money ' + (p.money >= 0 ? 'up' : 'down') + '">🪙 ' + esc(tr('{n} a month', { n: fmtDelta(Math.round(p.money)) })) + '</span>';
    if (p.xp) for (const id of Object.keys(p.xp)) {
      const sk = SKILLS.find((x) => x.id === id);
      if (sk && p.xp[id] > 0) extra += '<span class="fxi xp" title="' + esc(tr(sk.name)) + '">' + sk.icon + ' ' + esc(tr('+{n} XP a week', { n: fmtNum(Math.round(p.xp[id])) })) + '</span>';
    }
    const html = '<div class="fxRow">' + meters + '</div>' + (extra ? '<div class="fxRow">' + extra + '</div>' : '') +
      (p.live ? '' : '<p class="hint small">' + trh("These are this week's arrows; the live preview comes with the simulation.") + '</p>');
    const box = this.el.querySelector('.rtFx');
    if (box.dataset.html !== html) {
      box.dataset.html = html;
      box.innerHTML = html;
      box.onclick = (e) => { const b = e.target.closest('[data-meter]'); if (b) Why.open('meter', b.dataset.meter); };
    }
  },

  // ---------- the choices inside the activities ----------

  // which skills the 📚 hours go to: a folded list of the open skills to tick (the skills in focus, one state with the
  // 📚 tab), its summary the focus in words, and under it the skill learned now and why
  learnOpen: false,
  learnSig() { return JSON.stringify([I18N.lang, Skills.focus(), Skills.target(), Cal.ym(S.hour)]); },
  learnHtml() {
    const esc = Glossary.esc;
    const focus = Skills.focus(), t = Skills.target();
    const chips = SKILLS.filter((s) => Skills.isOpen(s.id)).map((s) => {
      const on = focus.indexOf(s.id) >= 0;
      return '<button type="button" class="chip' + (t.skill === s.id ? ' now' : '') + '" data-focus="' + s.id + '" aria-pressed="' + on + '">' +
        (on ? '✓ ' : '') + s.icon + ' ' + esc(tr(s.name)) + '</button>';
    }).join('');
    return '<details class="rtLearnPick"' + (this.learnOpen ? ' open' : '') + '><summary><span>📚 ' + esc(tr('Learning: which skills')) + '</span><b>' +
      esc(LearnTab.focusText(2)) + '</b></summary>' +
      '<p class="hint small">' + trh('Tap to pick or drop a skill. The hours go to the lowest of your picked skills first, then to each in turn. None picked: all of them, up to level {n}.', { n: SKILL_ALL_MAX }) + '</p>' +
      '<div class="rtSkills">' + chips + '</div></details><p class="hint small rtLearnNow">' + LearnTab.nowText(t) + '</p>';
  },
  learnDraw() {
    const box = this.el && this.el.querySelector('.rtLearn');
    if (!box) return;
    this.learnDrawn = this.learnSig();
    box.innerHTML = this.learnHtml();
    const share = this.el.querySelector('input[data-choice="uniShare"]');
    if (share) this.shareLabel(share);
  },

  choicesHtml() {
    const c = S.routine.choices || {};
    const esc = Glossary.esc;
    const sel = (key, label, icon, opts) => '<label class="rtChoice"><span>' + icon + ' ' + esc(label) + '</span><select data-choice="' + key + '">' +
      Object.keys(opts).map((v) => '<option value="' + v + '"' + (c[key] === v ? ' selected' : '') + '>' + esc(opts[v]) + '</option>').join('') + '</select></label>';
    this.learnDrawn = this.learnSig();
    let html = '<div class="rtLearn">' + this.learnHtml() + '</div>' +
      sel('sport', tr('Sport'), '🏃', this.sportNames()) +
      sel('hobby', tr('Hobby & rest'), '🎮', this.hobbyNames()) +
      sel('side', tr('Side project'), '🛠️', this.sideNames());
    // every way of studying splits the hours: full time, the evening study, a part-time master's
    if (S.uni && ['studying', 'evening', 'master'].indexOf(S.uni.status) >= 0) {
      const share = Math.round((c.uniShare === undefined ? 1 : c.uniShare) * 100);
      html += '<label class="rtChoice share"><span>🎓 ' + esc(tr('Learning hours for the university')) + ' <b class="shareVal">' + share + ' %</b></span>' +
        '<input type="range" data-choice="uniShare" min="0" max="100" step="10" value="' + share + '">' +
        '<small class="hint shareHint">' + this.shareHint(share) + '</small></label>';
    }
    return html;
  },
  // what the share means: the university's subjects (the exams) get this part of the 📚 hours, the rest goes to
  // the player's own skills in focus (all of them when none is picked)
  shareHint(share) {
    const study = S.routine.plans.weekday.study || 0;
    const uni = Math.round(study * share / 10) / 10, own = Math.round((study - study * share / 100) * 10) / 10;
    return trh("A weekday: {uni} h for the university's subjects (the exams), {own} h for your own skills: {skills}.",
      { uni: fmtNum(uni, uni % 1 ? 1 : 0), own: fmtNum(own, own % 1 ? 1 : 0), skills: LearnTab.focusText(3) });
  },
  shareLabel(inp) {
    const l = inp.closest('label'), b = l.querySelector('.shareVal'), h = l.querySelector('.shareHint');
    if (b) b.textContent = inp.value + ' %';
    if (h) h.innerHTML = this.shareHint(+inp.value);
  },
  // a choice inside the hours: Routine.choose(key, value)
  choose(t) {
    const key = t.dataset.choice;
    if (!key) return;
    const v = key === 'uniShare' ? +t.value / 100 : t.value;
    if (typeof Routine.choose === 'function') { Routine.choose(key, v); this.sync(); this.update(); }
    else HUD.banner('This choice arrives with the simulation.');
  }
};

Tabs.register({
  id: 'day', icon: '🗓️', title: 'Day', order: 10,
  visible: () => !!S,
  render: (el) => RoutineUI.render(el),
  refresh: () => {
    if (RoutineUI.dragging) return;
    // the skill learned now moves on as the hours go: its line (and the ticks) follow without closing the list
    if (RoutineUI.el && RoutineUI.el.isConnected && RoutineUI.learnSig() !== RoutineUI.learnDrawn) RoutineUI.learnDraw();
    if (RoutineUI.el && RoutineUI.el.isConnected && RoutineUI.rowsSig() !== RoutineUI.builtSig) { RoutineUI.sync(); RoutineUI.buildRows(); RoutineUI.update(); }
    else if (JSON.stringify(S.routine.plans) !== RoutineUI.synced) { RoutineUI.sync(); RoutineUI.update(); }
    else RoutineUI.fx();
  }
});
