'use strict';

// Dev Life — ui/hud.js: what stays on the screen over the scene (spec/screens.md › The main screen): the top bar
// (date and clock, the speeds ⏸ ▶ ▶▶ ▶▶▶ ⏭, the hero's name, age and title, the money with 🪙 and the month's trend,
// 📖, the menu), the meters' column (icon, bar, weekly arrow; a tap opens its Why? sheet; the 🔥 of the burnout risk),
// the "now" line (on a vacation it starts with the trip's place, S.now.trip), the Life feed's last lines, a gentle
// nudge, and the banner. It also holds the game's UI keys
// (SPEC.md › Controls): Space pause / play, 1–3 speeds, N next event, R the day plan, Tab / Shift+Tab the tabs, Esc
// closes the top layer or opens pause, Space / Enter press the visible card's or sheet's primary button. Owner:
// session 2 · track D (UI kit). Contract: spec/contracts.md › UI.
//
//   HUD.init()             builds the HUD into #hud and the tab bar (ui/tabs.js); HUD.update calls it the first time
//   HUD.update(S)          every frame (game.js): redraws only what changed — the clock, the speeds and the "now" line
//                          every frame (in step with the scene, which is drawn from S.now in the same frame), the
//                          rest at most every HUD_REFRESH_MS
//   HUD.show(on)           #hud and #tabbar shown or hidden (the start screen hides them)
//   HUD.banner(text, params, ms)   a short line at the top (an English key)
//   HUD.feedText(entry) → HTML     a Life feed line (S.events.feed) in the player's language
// It listens on the Bus for: cheat, saveFailed, skillUp, meterLow, stipend (banners).

const HUD = {
  inited: false,
  cache: {},
  lastDraw: 0,

  init() {
    if (this.inited) return;
    this.inited = true;
    const el = document.getElementById('hud');
    this.el = el;
    el.innerHTML =
      // two rows on a phone held upright (the date, the money, 📖 · the speeds, the name, the menu); one row elsewhere
      '<div class="topbar"><div class="tbRow a">' +
        '<div class="tbWhen"><b class="tbDate"></b> <span class="tbTime"></span></div>' +
        '<button type="button" class="tbMoney"></button>' +
        '<button type="button" class="tbIcon" data-dict>📖</button>' +
      '</div><div class="tbRow b">' +
        '<div class="speeds" role="group">' +
          '<button type="button" data-speed="0" class="sp">⏸</button>' +
          '<button type="button" data-speed="1" class="sp">▶</button>' +
          '<button type="button" data-speed="2" class="sp sp2">▶▶</button>' +
          '<button type="button" data-speed="3" class="sp sp3">▶▶▶</button>' +
          '<button type="button" data-skip class="sp skip">▶▶<i class="skipBar"></i></button>' +
        '</div>' +
        '<div class="tbWho"><b class="tbName"></b> <span class="tbTitle"></span></div>' +
        '<button type="button" class="tbIcon" data-menu>☰</button>' +
      '</div></div>' +
      '<div class="meters"></div>' +
      '<div class="lower">' +
        '<div class="nudge" hidden></div>' +
        '<button type="button" class="nowLine"></button>' +
        '<button type="button" class="feed"></button>' +
      '</div>';
    this.q = (s) => el.querySelector(s);
    this.titles();
    el.addEventListener('click', (e) => this.click(e));
    I18N.onChange(() => { this.cache = {}; this.titles(); });
    document.addEventListener('keydown', (e) => this.key(e));
    Bus.on('cheat', (d) => this.banner(d.text || 'Cheat used', Why.params(d.params)));
    Bus.on('saveFailed', (d) => this.banner(d.why === 'quota' ? "The device's storage is full. Export your life from the menu to keep it safe." : 'The game could not save. It keeps trying.', null, BANNER_MS * 2));
    Bus.on('skillUp', (d) => { const s = SKILLS.find((x) => x.id === d.skill); if (s) this.banner('{icon} {skill}: level {n}', { icon: s.icon, skill: tr(s.name), n: d.level }); });
    Bus.on('meterLow', (d) => { const m = METERS.find((x) => x.id === d.meter); if (m) this.banner('{icon} {meter} is low. Tap it to see why.', { icon: m.icon, meter: tr(m.name) }); });
    Bus.on('stipend', (d) => this.banner(MoneyTab.stipendKey(d.level)));
    Tabs.init();
  },
  // the buttons' tooltips (the icons say it; the words help a mouse and a screen reader)
  titles() {
    const set = (sel, text) => { const b = this.q(sel); b.title = text; b.setAttribute('aria-label', text); };
    set('[data-speed="0"]', tr('Pause (Space)'));
    set('[data-speed="1"]', tr('Play (1)'));
    set('[data-speed="2"]', tr('Fast (2)'));
    set('[data-speed="3"]', tr('Fastest (3)'));
    set('[data-skip]', tr('Skip to the next event (N)'));
    set('[data-dict]', tr('Dictionary'));
    set('[data-menu]', tr('Menu (Esc)'));
    set('.tbMoney', tr('Money'));
  },
  show(on) {
    document.getElementById('hud').hidden = !on;
    document.getElementById('tabbar').hidden = !on;
    if (!on && Tabs.current) Tabs.close();
  },

  click(e) {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.speed !== undefined) this.setSpeed(+b.dataset.speed);
    else if (b.hasAttribute('data-skip')) this.skip();
    else if (b.hasAttribute('data-dict')) Glossary.open();
    else if (b.hasAttribute('data-menu')) PauseMenu.open();
    else if (b.classList.contains('tbMoney')) Tabs.toggle('money');
    else if (b.dataset.meter) Why.open('meter', b.dataset.meter);
    else if (b.hasAttribute('data-burnout')) Why.open('burnout');
    else if (b.classList.contains('nowLine')) Tabs.toggle('day');
    else if (b.classList.contains('feed')) { if (!Tabs.open('life')) Why.open('money'); }
    else if (b.hasAttribute('data-nudge')) this.applyNudge();
    else if (b.hasAttribute('data-nudge-x')) this.closeNudge();
  },
  setSpeed(n) { if (typeof Game !== 'undefined' && Game.setSpeed) Game.setSpeed(n); this.cache.speed = null; },
  // ⏭: as fast as it goes to the next card (game.js runs it; the sim's Clock.nextEvent as a fallback)
  skip() {
    if (typeof Game !== 'undefined' && typeof Game.skip === 'function') Game.skip();
    else if (S && typeof Clock.nextEvent === 'function') Clock.nextEvent(SKIP_HOURS_PER_FRAME);
    this.cache.speed = null;
  },

  // ---------- drawing ----------

  update(s) {
    if (!s) return;
    if (!this.inited) this.init();
    if (this.el.hidden) this.show(true);
    // the clock and the "now" line every frame: at ▶▶▶ an hour is one frame, and the scene beside them is drawn from
    // the same S.now in the same frame — a throttled line would name an activity the scene has already left
    this.set('date', fmtDate(s.hour), () => { this.q('.tbDate').textContent = fmtDate(s.hour); });
    const time = fmtTime(s.hour, s.frac);
    this.set('time', time, () => { this.q('.tbTime').textContent = time; });
    const speed = typeof Game !== 'undefined' ? Game.speed + (Game.skipping ? 's' : '') : 0;
    this.set('speed', speed, () => this.q('.speeds').querySelectorAll('button').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.speed !== undefined ? +b.dataset.speed === Game.speed && !Game.skipping : !!Game.skipping));
    }));
    this.nowLine(s);
    const now = performance.now();
    if (now - this.lastDraw < HUD_REFRESH_MS) return;
    this.lastDraw = now;
    const who = s.hero.name + '|' + State.age() + '|' + this.title(s);
    this.set('who', who, () => {
      this.q('.tbName').textContent = tr('{name}, {age}', { name: s.hero.name, age: State.age() });
      this.q('.tbTitle').textContent = this.title(s);
    });
    const net = MoneyTab.net();
    const money = s.money.cash + '|' + (net >= 0);
    this.set('money', money, () => {
      this.q('.tbMoney').innerHTML = '<span class="coin">🪙</span> <b>' + fmtMoney(s.money.cash) + '</b> <span class="trend ' + (net >= 0 ? 'up' : 'down') + '">' + (net >= 0 ? '▲' : '▼') + '</span>';
    });
    this.meters(s);
    const feed = s.events.feed;
    const fk = feed.length + '|' + (feed.length ? feed[feed.length - 1].h : 0);
    this.set('feed', fk, () => {
      const last = feed.slice(-FEED_LINES).reverse();
      this.q('.feed').innerHTML = last.map((f) => '<span class="fl">' + this.feedText(f) + '</span>').join('');
      this.q('.feed').hidden = !last.length;
    });
    this.nudge(s);
    Tabs.update();
  },
  set(key, val, draw) {
    if (this.cache[key] === val) return;
    this.cache[key] = val;
    draw();
  },
  // "Student · year 1", a job's title, or nothing
  title(s) {
    if (s.uni && ['studying', 'leave', 'evening', 'master'].indexOf(s.uni.status) >= 0 && !s.job) return tr('Student · year {n}', { n: s.uni.year });
    if (s.job && s.job.title) {
      const t = typeof TITLES !== 'undefined' && (Array.isArray(TITLES) ? TITLES.find((x) => x.id === s.job.title) : TITLES[s.job.title]);
      return t && t.name ? tr(t.name) : '';
    }
    return '';
  },
  // the meters shown: no 💞 without a partner, no 🧸 without kids
  meterIds(s) {
    return METER_IDS.filter((id) => (id === 'love' ? s.meters.love !== null && s.meters.love !== undefined : id === 'kids' ? s.people.kids.length > 0 : true));
  },
  band(v) { return v >= METER_BANDS[0] ? 'b1' : v >= METER_BANDS[1] ? 'b2' : v >= METER_BANDS[2] ? 'b3' : 'b4'; },
  meters(s) {
    const ids = this.meterIds(s);
    const hot = !!(s.calc && s.calc.burnoutHot) || s.body.burnout > 50;
    const box = this.q('.meters');
    this.set('meterIds', ids.join(',') + '|' + hot, () => {
      box.innerHTML = ids.map((id) => {
        const m = METERS.find((x) => x.id === id);
        return '<button type="button" class="meter" data-meter="' + id + '" title="' + Glossary.esc(tr(m.name)) + '">' +
          '<span class="mIcon">' + m.icon + '</span><span class="mName">' + Glossary.esc(tr(m.name)) + '</span>' +
          '<span class="mBar"><i></i></span><span class="mArrow"></span></button>';
      }).join('') + (hot ? '<button type="button" class="meter flame" data-burnout title="' + Glossary.esc(tr('Burnout risk')) + '"><span class="mIcon">🔥</span><span class="mName">' + Glossary.esc(tr('Burnout risk')) + '</span></button>' : '');
      this.cache.meterVals = null;
    });
    const weekly = (s.calc && s.calc.weekly) || {};
    const vals = ids.map((id) => Math.round(Why.meterValue(id)) + ':' + Cards.weekArrow(weekly[id])).join(',');
    this.set('meterVals', vals, () => {
      for (const id of ids) {
        const b = box.querySelector('[data-meter="' + id + '"]');
        const v = Why.meterValue(id);
        b.className = 'meter ' + this.band(v);
        b.querySelector('.mBar i').style.width = Math.max(0, Math.min(100, v)) + '%';
        const a = Cards.weekArrow(weekly[id]);
        const ar = b.querySelector('.mArrow');
        ar.textContent = a;
        ar.className = 'mArrow ' + (a === '–' ? 'flat' : a[0] === '▲' ? 'up' : 'down');
      }
    });
  },
  // "📚 Learning · Programming basics · until 23:00"
  nowLine(s) {
    const n = s.now || {};
    const key = n.act + '|' + n.detail + '|' + n.until + '|' + n.trip + '|' + I18N.lang;
    this.set('now', key, () => {
      const a = ACTIVITIES.find((x) => x.id === n.act);
      const btn = this.q('.nowLine');
      if (!a) { btn.hidden = true; return; }
      btn.hidden = false;
      // on a vacation the line says where first (S.now.trip, the place the scene draws)
      const trip = n.trip ? ({ sea: '🏖️ ' + tr('By the sea'), cabin: '🌲 ' + tr('At a cabin'), home: '🏡 ' + tr('Days off at home') })[n.trip] : '';
      let detail = '';
      if (n.detail) {
        const sub = UNI.subjects[n.detail], sk = SKILLS.find((x) => x.id === n.detail);
        detail = sub ? tr(sub.name) : sk ? tr(sk.name) : '';
      }
      const until = n.until > s.hour ? fmtTime(n.until, 0) : '';
      btn.innerHTML = (trip ? '<span class="nowTrip">' + Glossary.esc(trip) + ' ·</span> ' : '') + '<span class="nowIcon">' + a.icon + '</span> <b>' + Glossary.esc(tr(a.name)) + '</b>' +
        (detail ? ' · ' + Glossary.esc(detail) : '') + (until ? ' <span class="until">' + trh('until {time}', { time: until }) + '</span>' : '');
    });
  },
  // a Life feed line: its English key and params, ids by name, numbers grouped
  // (an answered card adds its answer, so a small card that never paused says what happened)
  feedText(f) {
    const p = Why.params(f.p);
    const c = f.p && f.p.card && f.p.choice !== undefined && typeof EVENT_CARDS !== 'undefined' ? EVENT_CARDS.find((x) => x.id === f.p.card) : null;
    const ch = c && (c.choices || []).find((x) => x.id === f.p.choice);
    if (!ch) return trh(f.t, p);
    return trh(f.k === 'auto' ? '{card} — autopilot: {answer}' : '{card} — {answer}', { card: tr(f.t, p), answer: tr(ch.label, p) });
  },
  // a gentle nudge from the autopilot (S4·A): "Rest falling: −0.5 h of hobby → +0.5 h of sleep?" with Apply
  nudge(s) {
    const list = typeof Autopilot.nudges === 'function' ? (Autopilot.nudges() || []) : [];
    const n = list[0] || null;
    this.nudgeNow = n;
    this.set('nudge', n ? n.text + JSON.stringify(n.params || {}) + I18N.lang : '', () => {
      const el = this.q('.nudge');
      el.hidden = !n;
      if (n) el.innerHTML = '<span>' + trh(n.text, Why.params(n.params)) + '</span>' +
        ' <button type="button" class="ghost small" data-nudge>' + trh('Apply') + '</button>' +
        '<button type="button" class="nudgeX" data-nudge-x aria-label="' + Glossary.esc(tr('Close')) + '">✕</button>';
    });
  },
  applyNudge() { if (this.nudgeNow) { Autopilot.apply(this.nudgeNow); this.cache.nudge = null; this.nudge(S); } },
  closeNudge() { if (this.nudgeNow) { Autopilot.dismiss(this.nudgeNow); this.cache.nudge = null; this.nudge(S); } },

  // ---------- the banner ----------

  banner(text, params, ms) {
    const el = document.getElementById('banner');
    el.innerHTML = trh(text, params);
    el.hidden = false;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(this.bannerT);
    this.bannerT = setTimeout(() => { el.hidden = true; el.classList.remove('show'); }, ms || BANNER_MS);
  },

  // ---------- the keys (SPEC.md › Controls; the cheats with Shift are sim/cheats.js and game.js) ----------

  overlayOpen() {
    return Array.from(document.querySelectorAll('#overlay .panel')).some((p) => !p.hidden);
  },
  key(e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const t = e.target;
    const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT');
    if (e.key === 'Escape') {
      if (typing) t.blur();
      e.preventDefault();
      this.escape();
      return;
    }
    if (typing) return;
    // the start screen and the pause menu: game.js presses their primary button
    if (this.overlayOpen() && !Glossary.isOpen() && !Why.isOpen()) return;
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') {
      if (t && t.tagName === 'BUTTON' && !t.classList.contains('sp')) return;
      const pop = Why.isOpen() ? Why.el.querySelector('button.primary') : null;
      if (pop) { e.preventDefault(); pop.click(); return; }
      if (Glossary.isOpen() || Glossary.bubbleOpen()) { e.preventDefault(); return; }
      if (Cards.isOpen()) { e.preventDefault(); Cards.clickPrimary(); return; }
      if (e.code === 'Space' && S && typeof Game !== 'undefined') {
        e.preventDefault();
        if (Game.speed > 0) Game.pause(); else Game.resume();
      }
      return;
    }
    if (!S || e.repeat) return;
    if (e.key === 'Tab') {
      if (Cards.isOpen() || Why.isOpen() || Glossary.isOpen()) return;
      e.preventDefault();
      Tabs.next(e.shiftKey ? -1 : 1);
      return;
    }
    if (e.shiftKey) return;   // Shift + a key: the cheats
    if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') this.setSpeed(+e.code.slice(5));
    else if (e.code === 'KeyN') this.skip();
    else if (e.code === 'KeyR' && !Cards.isOpen()) Tabs.toggle('day');
  },
  // Esc: the bubble, then the Dictionary or a Why? sheet, then a card a screen opened, then the open tab; else pause
  escape() {
    if (Glossary.bubbleOpen()) { Glossary.closeBubble(); return; }
    if (Why.isOpen()) { Why.close(); return; }
    if (Glossary.isOpen()) { Glossary.close(); return; }
    if (PauseMenu.isOpen()) { PauseMenu.close(); return; }
    if (this.overlayOpen()) return;
    if (Cards.escape()) return;
    if (!Cards.isOpen() && Tabs.current) { Tabs.close(); return; }
    if (S) PauseMenu.open();
  }
};
