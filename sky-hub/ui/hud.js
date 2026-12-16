'use strict';

// Sky Hub — the bar at the top (SPEC.md › Screens › Game): the money with 🪙 (a button: Finance), the month and year
// with the clock of the played day ("May · year 3 · 07:40"), the rank with its progress bar to the next, the pace badge
// 🐢 / 🐇 with its reason (Month.paceInfo().text) and the tasks waiting, the Airlines and Passengers meters in stars
// (Meters.stars) and session 3's Staff meter, a red badge while a team strikes or a system is down (a button: the Ops
// centre), the speeds ⏸ ½ 1 2 4, the Airlines screen, the roofless view, the map modes and the pause; the banner
// line for events and cheats (and `news`: event lines queued one after another); the noise legend. Session 4: the rank
// is a button (the Development screen) with its bar from Ranks.progress(); the weather of the hour and its temperature
// by the clock; the Neighbours and Safety meters (and Green from GREEN_RANK) after the others; the red badge also
// names a runway or a terminal closed by Safety and the night curfew. The night's summary is ui/nightreport.js.
// game.js calls Hud.update every frame and wires the buttons.

const Hud = (() => {
  const el = (id) => document.getElementById(id);
  const last = {};
  const set = (id, text) => { if (last[id] !== text) { last[id] = text; el(id).textContent = text; } };
  const title = (id, text) => { if (last['t:' + id] !== text) { last['t:' + id] = text; el(id).title = text; } };

  function update() {
    if (!game) return;
    set('money', fmtMoney(game.money));
    el('moneyChip').classList.toggle('debt', game.money < 0);
    // round 4 · B27: amber when less than a month of upkeep and wages is left (the cost is counted once a few seconds: Finance.monthly walks the map)
    const now = Date.now();
    if (!last.costAt || now - last.costAt > 3000) { last.costAt = now; last.cost = Finance.monthly().total; }
    const low = game.money >= 0 && game.money < last.cost;
    el('moneyChip').classList.toggle('low', low);
    title('moneyChip', low ? tr('Less than a month of upkeep and wages is left: {money}', { money: fmtMoney(last.cost) }) : tr('Money (F)'));
    set('date', Calendar.label());
    season();
    set('clock', game.phase === 'night' ? '🌙' : Calendar.clock(Month.now()));
    weather();
    windRose();
    const rp = Ranks.progress();
    set('rankN', String(rp.rank));
    set('rankName', tr(rp.name));
    const w = (rp.share * 100).toFixed(1) + '%';
    if (last.rankFill !== w) { last.rankFill = w; el('rankFill').style.width = w; }
    title('rankChip', (rp.next ? tr('{pax} of {need} passengers a year to become {name}', { pax: fmtNum(rp.pax), need: fmtNum(rp.need), name: tr(rp.nextName) }) : tr('The top rank')) + (rp.next && Ranks.etaText() ? ' · ' + Ranks.etaText() : '') + ' · ' + tr('Development (D)'));
    // the pace
    const pi = Month.paceInfo() || { pace: 'empty', why: 'empty', text: PACE_WHY.empty, n: 0 };
    set('paceIcon', PACE_ICON[pi.why] || '🐢');
    set('paceText', tr(pi.text));
    set('paceN', pi.n ? String(pi.n) : '');
    el('paceN').hidden = !pi.n;
    title('paceChip', tr(pi.text));
    // the meters
    const m = game.meters || {};
    // (round 9 · 37) no stars before the first flight: there is nothing to rate yet
    const early = !(game.stats && game.stats.firstFlight);
    const st = (v) => (early ? '–' : String(Meters.stars(v === null || v === undefined ? 60 : v)));
    set('mAir', st(m.airlines));
    set('mPax', st(m.passengers));
    set('mStaff', st(m.staff));
    set('mNeigh', st(m.neighbours));
    set('mSafe', st(m.safety));
    const green = m.green !== null && m.green !== undefined && game.rank >= GREEN_RANK;
    set('mGreen', green ? st(m.green) : '');
    if (last.green !== green) { last.green = green; el('metersChip').classList.toggle('green', green); }
    title('metersChip', tr('Airlines {a} ★ · Passengers {p} ★ · Staff {s} ★ · Neighbours {n} ★ · Safety {f} ★', { a: st(m.airlines), p: st(m.passengers), s: st(m.staff), n: st(m.neighbours), f: st(m.safety) }) +
      (green ? ' · ' + tr('Green {g} ★', { g: st(m.green) }) : '') + ' ' + tr('(of 5)'));
    const lows = [m.airlines, m.passengers, m.staff, m.neighbours, m.safety].concat(green ? [m.green] : []).map((v) => Meters.stars(v === null || v === undefined ? 60 : v));
    el('metersChip').classList.toggle('low', !early && Math.min.apply(null, lows) <= 2);
    alerts();
    curfew();
    hudBottom();
    popUpdate();
    // an offer waiting: the Airlines button glows
    el('airlinesBtn').classList.toggle('glow', !!game.offer);
    // (round 7 · group В) the Services button: from the rank that opens the teams, glowing until its screen is first opened in this game; a red dot while a
    // strike, a system down, the union's talks or a pair of chief candidates wait there (the old Finance tabs' badges)
    const sv = el('servicesBtn'), svOn = ServicesScreen.shown();
    if (sv.hidden === svOn) sv.hidden = !svOn;
    if (svOn) {
      sv.classList.toggle('glow', ServicesScreen.glows());
      const st = game.people && game.people.strike;
      sv.classList.toggle('dot', !!((st && People.striking(st.dept)) || (game.day && game.phase === 'day' && Systems.list().some((d) => Systems.down(d))) || PeopleUI.pending()));
    }
    // (round 5 · H2) while the clock waits for the builder no speed is lit: the pace chip says ✋ (round 7 · З: not ⏸, the speed's own sign) and why
    const sp = Month.held() ? 'held' : String(run.speed);
    if (last.speed !== sp) {
      last.speed = sp;
      document.querySelectorAll('#speeds button').forEach((b) => b.classList.toggle('on', b.dataset.speed === sp));
    }
  }
  // round 3 · U12: the season by the date — ▲×3.0 in a peak month, ▼×0.4 in a quiet one (a country with a season only) — and one
  // toast a month before it changes (the night report says it two months ahead)
  const SEASON_TEXT = { peak: 'a peak month: a rush of flights', quiet: 'a quiet month: fewer flights' };
  let seasonMonth = null;
  function season() {
    const b = el('seasonBadge');
    let text = '', kind = '';
    if (Calendar.seasonal()) {
      const n = Calendar.note();
      if (n.now.kind !== 'normal') { kind = n.now.kind; text = (kind === 'peak' ? '▲×' : '▼×') + fmtNum(n.now.k, 1); }
      if (seasonMonth !== game.month) {
        const first = seasonMonth === null;
        seasonMonth = game.month;
        if (!first && n.ahead && n.ahead.in === 1 && typeof live === 'function' && live()) {
          const mo = (form) => Calendar.monthIn(n.ahead.month, form), k = fmtNum(n.ahead.k, 1);
          news((n.ahead.kind === 'peak' ? '☀️ ' : n.ahead.kind === 'quiet' ? '🍂 ' : '📅 ') + (n.ahead.kind === 'peak' ? tr('{month} brings the rush: demand ×{k}', { month: mo('loc'), k })
            : n.ahead.kind === 'quiet' ? tr('Quiet months from {month}: demand ×{k}', { month: mo('loc'), k }) : tr('From {month} the demand is back to ordinary', { month: mo('gen') })));
        }
      }
    }
    set('seasonBadge', text);
    b.hidden = !text;
    if (last.seasonKind !== kind) { last.seasonKind = kind; b.classList.toggle('peak', kind === 'peak'); b.classList.toggle('quiet', kind === 'quiet'); }
    title('seasonBadge', kind ? tr(SEASON_TEXT[kind]) : '');
  }
  // the strike and the systems down now: a red badge (a button: the Services screen at that service) naming the services it hits
  function alerts() {
    const parts = [], tips = [];
    const s = game.people && game.people.strike;
    if (s && People.striking(s.dept)) {
      parts.push('✊ ' + tr('{dept} on strike', { dept: tr(People.name(s.dept)) }));
      tips.push(tr('{dept} on strike: its tasks come to your tray', { dept: tr(People.name(s.dept)) }));
    }
    const down = game.day && game.phase === 'day' ? Systems.list().filter((k) => Systems.down(k)) : [];
    if (down.length) {
      parts.push('🔧 ' + (down.length === 1 ? tr('{name} down', { name: tr(DOMAINS[down[0]].name) }) : tr('{n} systems down', { n: down.length })));
      // (round 6 · group 2) each failure says what it means now and what helps (News.failureText); a tap opens the Ops centre
      // (round 7 · Л) a system taken down by an integrated one is told with its cause, not again on its own
      for (const k of down) {
        if (Systems.down(k).why === 'linked' && down.indexOf(Systems.down(k).by) >= 0) continue;
        const f = News.failureText(k);
        tips.push(tr('{name} down until {time}: {now}', { name: tr(Systems.def(k).name), time: Calendar.clock(Systems.down(k).until), now: f ? f.now : '' }) +
          (f && f.linked.length ? ' · ' + tr('{n} more with it', { n: f.linked.length }) : '') + (f && f.help.length ? ' ' + f.help[0] : ''));
      }
    }
    const sc = game.safety && game.safety.closed;
    if (sc) {
      const b = run.byId.get(sc.id);
      parts.push('🚫 ' + (sc.what === 'runway' ? tr('Runway closed') : tr('Security closed')));
      tips.push(tr('{name} closed by Safety: {fix}', { name: b ? bTitle(b) : '', fix: Meters.fixText(sc.why) }));
    }
    // playtest A35: a crosswind has runways closed now (and until when: the spell's end)
    if (game.day && game.phase === 'day') {
      const now = Month.now(), shut = Runways.list().filter((b) => Runways.closedWhy(b, now) === 'wind');
      if (shut.length) {
        const sp = Runways.windSpells().find((s) => s.from <= now && now < s.to);
        parts.push('💨 ' + (shut.length === 1 && Runways.list().length === 1 ? tr('Runway closed by crosswind') : tr('Runways closed by crosswind')));
        const n = shut.length, total = Runways.list().length;
        tips.push(sp ? tr('A strong crosswind closes {n} of {total} runways until {time}', { n, total, time: Calendar.clock(sp.to) }) : tr('A strong crosswind closes {n} of {total} runways', { n, total }));
      }
    }
    // (round 6 · group 2) a long queue that cannot be cut by opening another desk (every one is open: the player's decision) stays
    // here while it lasts instead of popping up every hour; the other long queues are the tray's tasks or the team's and the system's work
    const qs = queues();
    const only = !parts.length && qs.length;
    if (qs.length) {
      parts.push('⏳ ' + (qs.length === 1 ? tr('{which} queue', { which: tr(QUEUE_NAMES[qs[0].which]) }) : tr('{n} long queues', { n: qs.length })));
      for (const q of qs) tips.push(tr('{which} queue {m} min in {name}: every desk is open, so more desks or a bigger terminal are needed', { which: tr(QUEUE_NAMES[q.which]), m: q.minutes, name: bTitle(q.b) }));
    }
    // (round 7 · group В) a strike or a failure opens the Services screen at that service's row
    el('alertChip').dataset.go = only ? 'terminal:' + qs[0].b.id : s && People.striking(s.dept) ? 'ops:' + s.dept : down.length ? 'ops:' + down[0] : sc ? 'meter:safety' : 'ops';   // (round 7 · К) a Safety closure: the meters' pop-up at Safety
    const text = parts.join(' · ');
    set('alertText', text);
    if (el('alertChip').hidden !== !text) hudAt = 0;      // (round 9 · 49) the tray moves at once when the alert comes or goes
    el('alertChip').hidden = !text;
    title('alertChip', tips.join(' · '));
  }
  // (round 7 · З, docs/game-ui.md rule 11) the night curfew is not an alert all day: a neutral chip "🌙 Flights 06:30–22:00", red only in the hours
  // it closes flights (the day's hours outside the window); a tap shows the noise map (game.js), where the neighbours' trouble is
  function curfew() {
    // (final pass: two 🌙 stacked at night, the pace chip's and this one) at night the pace chip says it is night: this one waits for the day
    const c = game.meters && game.meters.neighbours !== null && !(game.phase && game.phase !== 'day') ? Meters.curfew() : null;
    el('curfewChip').hidden = !c;
    if (!c) return;
    const now = Month.now(), closed = !!game.day && game.phase === 'day' && (now < c[0] || now >= c[1]);
    const span = Calendar.clock(c[0]) + '–' + Calendar.clock(c[1]);
    set('curfewWord', tr('Flights'));
    set('curfewTime', span);
    if (last.curfewClosed !== closed) { last.curfewClosed = closed; el('curfewChip').classList.toggle('closed', closed); }
    title('curfewChip', (closed ? tr('The night curfew: no flights now, only {span}', { span }) : tr('The town allows flights only {from}–{to}: make the neighbours happier', { from: Calendar.clock(c[0]), to: Calendar.clock(c[1]) })) + ' · ' + tr('Noise (N)'));
  }
  // the long queues that need a decision, looked at once a second (it walks the terminals)
  function queues() {
    const now = Date.now();
    if (!last.qAt || now - last.qAt > 1000) { last.qAt = now; last.q = game.day && game.phase === 'day' ? Passengers.longQueues() : []; }
    return last.q;
  }
  // the weather of the hour by the clock: its icon and the temperature (none at night)
  const WX = [['ash', '🌋'], ['storm', '⛈️'], ['snow', '❄️'], ['fog', '🌫️'], ['rain', '🌧️']];
  function weather() {
    let text = '', tip = '';
    if (game.day && game.day.wx && game.phase === 'day') {
      const w = Weather.now(Month.now()), wx = game.day.wx;
      const k = WX.find(([key]) => w[key] > 0.15);
      const icon = k ? k[1] : wx.heat > 0.3 && Month.now() > 11 * 60 ? '🌡️' : w.wind >= 0.6 ? '💨' : '';
      // on a phone in portrait the icon alone (styles.css hides .wxT after an icon), the temperature in the title
      text = (icon ? '<span class="wxI">' + icon + '</span>' : '') + '<span class="wxT">' + Math.round(wx.temp) + '°</span>';
      tip = Math.round(wx.temp) + '° · ' + Weather.today().map((e) => e.text).join(' · ');
    }
    if (last.wx !== text) { last.wx = text; el('wx').innerHTML = text; }
    el('wx').hidden = !text;
    title('wx', tip);
  }
  // playtest A35: a small compass by the weather — the site's wind rose (a petal for each direction the wind blows from, by how often),
  // the runways as lines (red while a crosswind has them closed), today's wind as an arrow from where it blows (orange in a strong
  // hour); its title says it in words: the direction, the strong hours. SVG, written again only when something changes.
  function windRose() {
    const box = el('wind');
    if (!game || !game.wind || !game.day || game.phase !== 'day') { box.hidden = true; return; }
    const w = Runways.wind(), now = Month.now(), h = Weather.hour(now), strongNow = !!(w.strong && w.strong[h]);
    const rws = Runways.list().map((b) => b.axis + (Runways.closedWhy(b, now) === 'wind' ? '!' : '')).sort().join(',');
    const key = [w.from, strongNow ? 1 : 0, rws, game.wind.rose.join(',')].join('|');
    if (last.windKey !== key) {
      last.windKey = key;
      const c = 12, pt = (deg, r) => [(c + r * Math.sin(deg * Math.PI / 180)).toFixed(1), (c - r * Math.cos(deg * Math.PI / 180)).toFixed(1)];
      const rose = game.wind.rose, top = Math.max.apply(null, rose) || 1;
      let s = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="rgba(10,25,40,.55)" stroke="rgba(200,230,255,.35)"/>';
      rose.forEach((v, k) => { const p = pt(k * 45, 3 + 8 * v / top); s += '<line x1="12" y1="12" x2="' + p[0] + '" y2="' + p[1] + '" stroke="rgba(200,230,255,.4)" stroke-width="2.6" stroke-linecap="round"/>'; });
      const seen = {};
      for (const b of Runways.list()) {
        const closed = Runways.closedWhy(b, now) === 'wind', id = b.axis + (closed ? '!' : '');
        if (seen[id]) continue;
        seen[id] = 1;
        const a = pt(Runways.compass(b.axis, 0), 11), z = pt(Runways.compass(b.axis, 1), 11);
        s += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + z[0] + '" y2="' + z[1] + '" stroke="' + (closed ? '#ff6b5e' : '#ffffff') + '" stroke-width="1.6"/>';
      }
      const dir = w.from * 45, col = strongNow ? '#ffb347' : '#9fd4ff';
      const o = pt(dir, 11), tip = pt(dir, 2), b0 = pt(dir, 6.5), side = [Math.cos(dir * Math.PI / 180) * 2.3, Math.sin(dir * Math.PI / 180) * 2.3];
      s += '<line x1="' + o[0] + '" y1="' + o[1] + '" x2="' + b0[0] + '" y2="' + b0[1] + '" stroke="' + col + '" stroke-width="' + (strongNow ? 2.4 : 1.6) + '"/>' +
        '<polygon points="' + tip[0] + ',' + tip[1] + ' ' + (+b0[0] + side[0]).toFixed(1) + ',' + (+b0[1] + side[1]).toFixed(1) + ' ' + (+b0[0] - side[0]).toFixed(1) + ',' + (+b0[1] - side[1]).toFixed(1) + '" fill="' + col + '"/></svg>';
      box.innerHTML = s;
    }
    const hrs = [];
    for (let k = Math.ceil(DAY_START / 60); k < Math.ceil(DAY_END / 60); k++) if (w.strong && w.strong[k]) hrs.push(k);
    title('wind', tr('Wind today from {dir}', { dir: compassName(w.from) }) + ' · ' + (hrs.length ? tr('strong at {at}', { at: Market.hoursText(hrs) }) : tr('no strong wind')) +
      ' · ' + tr('The petals show where the wind blows from here, the lines your runways'));
    box.hidden = false;
  }
  // the HUD's bottom edge as --hudB (twice a second): its rows wrap on a narrow screen, and the banner, the legends,
  // the tray and the mode menu sit under it
  let hudAt = 0;
  function hudBottom() {
    const now = performance.now();
    if (now - hudAt < 500) return;
    hudAt = now;
    const h = el('hud').getBoundingClientRect();
    if (!h.height) return;
    // (round 9 · 49) a chip that wrapped below the HUD's box (the red alert) counts too: the tray starts under it
    let bottom = h.bottom;
    for (const c of el('hud').querySelectorAll('.hudRow > *')) if (!c.hidden) { const r = c.getBoundingClientRect(); if (r.height && r.bottom > bottom) bottom = r.bottom; }
    const v = Math.round(bottom) + 'px';
    if (last.hudB !== v) { last.hudB = v; document.documentElement.style.setProperty('--hudB', v); }
  }
  // ---------- the popup of the meters and the pace ----------
  // a tap on either chip: the names behind its icons and the numbers (the chip itself only has them in its title,
  // which a phone never shows), the pace's reason in full (the chip's text is hidden on a narrow screen)
  const pop = el('hudPop');
  let popFor = '';
  const METER_ROWS = [['airlines', '✈️', 'Airlines'], ['passengers', '👥', 'Passengers'], ['staff', '👷', 'Staff'],
    ['neighbours', '🏘️', 'Neighbours'], ['safety', '🦺', 'Safety'], ['green', '🌿', 'Green']];
  function popHtml(kind) {
    if (kind === 'pace') {
      const pi = Month.paceInfo() || { pace: 'empty', why: 'empty', text: PACE_WHY.empty, n: 0 };
      return '<div class="popRow"><span class="popIco">' + (PACE_ICON[pi.why] || '🐢') + '</span><span>' + tr(pi.text) + '</span></div>';
    }
    const m = game.meters || {};
    const green = m.green !== null && m.green !== undefined && game.rank >= GREEN_RANK;
    // (playtest round 4 · D44) each meter: its number (the stars go in halves: 4 ★ is 69–81); a tap opens it (round 7 · К, Meters.explain):
    // "To raise it" first, one button each to the place of the act, then a grey line for the nearest locked one, the table of its parts with
    // their points, a note and what the meter does
    popActs = [];
    return METER_ROWS.filter((r) => r[0] !== 'green' || green).map((r) => {
      const early = !(game.stats && game.stats.firstFlight);     // (round 9 · 37)
      const v = early ? null : m[r[0]], s = early ? '–' : Meters.stars(v === null || v === undefined ? 60 : v), on = popMeter === r[0];
      return '<div class="popM' + (on ? ' on' : '') + '"><div class="popRow" data-meter="' + r[0] + '"><span class="popIco">' + r[1] + '</span><span class="popName">' + tr(r[2]) + '</span><b class="' + (s <= 2 ? 'bad' : s >= 4 ? 'ok' : '') + '">' +
        s + ' ★ <small>' + (v === null || v === undefined ? '' : Math.round(v)) + '</small></b><span class="popArr">' + (on ? '▾' : '▸') + '</span></div>' + (on ? meterMore(r[0]) : '') + '</div>';
    }).join('');
  }
  const escP = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  // a part's points: "−13", "+3", "0" (rounded away from zero, so a part worth 0.5 shows 1)
  const ptsText = (p) => { const n = Math.round(Math.abs(p)); return n === 0 ? '0' : (p < 0 ? '−' : '+') + n; };
  function meterMore(key) {
    let e;
    try { e = Meters.explain(key); } catch (err) { return ''; }
    let h = '<div class="popMore">';
    if (e.raise.length) {
      h += '<p class="popH">' + escP(tr('To raise it')) + '</p><div class="popGo">';
      for (const f of e.raise) { popActs.push(f.act); h += '<button class="btn small" data-mgo="' + (popActs.length - 1) + '">' + escP(f.text) + ' ▸</button>'; }
      h += '</div>';
    }
    if (e.lock) h += '<p class="popLock">🔒 ' + escP(e.lock.text + ' — ' + Lacks.rankShort(e.lock.rank)) + '</p>';
    if (e.parts.length) {
      h += '<table class="popParts">' + e.parts.map((p) => '<tr' + (Math.abs(p.pts) < METER_PART_MIN ? ' class="zero"' : '') + '><td>' + p.icon + '</td><td>' + escP(p.text) +
        (p.done ? ' <small>' + escP(tr('(all done)')) + '</small>' : '') + '</td><td class="' + (p.pts <= -METER_PART_MIN ? 'bad' : p.pts >= METER_PART_MIN ? 'ok' : '') + '">' + ptsText(p.pts) + '</td></tr>').join('') + '</table>';
    }
    if (e.note) h += '<p class="popNote">' + escP(e.note) + '</p>';
    // (a meter that moves at the night: where its parts take it, when that is not where it stands)
    const v = game.meters[key];
    if (e.toward !== null && v !== null && v !== undefined && Math.abs(e.toward - v) >= 3) h += '<p class="popNote">' + escP(tr('Every night it moves toward {n}', { n: e.toward })) + (e.toward < v ? ' ▼' : ' ▲') + '</p>';
    if (e.gives) h += '<p class="popGives">' + escP(e.gives) + '</p>';
    return h + '</div>';
  }
  let popMeter = '', popActs = [], popScroll = false;
  // an action's button: the pop-up goes (one window at a time) and the place of the act opens — a tool, a card, a Services row, a map mode, the programmes
  function goAct(a) {
    popClose();
    if (!a) return;
    if (a.type === 'mode') { if (MapModes.mode !== a.mode) MapModes.set(a.mode); else Sfx.click(); return; }
    Development.go(a);
    Sfx.click();
  }
  pop.addEventListener('click', (e) => {
    const go = e.target.closest('[data-mgo]');
    if (go) { goAct(popActs[+go.dataset.mgo]); return; }
    const row = e.target.closest('[data-meter]');
    if (!row) return;
    popMeter = popMeter === row.dataset.meter ? '' : row.dataset.meter;
    delete last.pop;
    popScroll = !!popMeter;
    popUpdate();
    if (typeof Sfx !== 'undefined') Sfx.click();
  });
  function popUpdate() {
    if (!popFor) return;
    if (!game) { popClose(); return; }
    // an open meter is worked out at most twice a second (Meters.explain walks the map and the teams)
    const now = Date.now();
    if (last.pop !== undefined && popFor === 'meters' && popMeter && now - (last.popAt || 0) < 500) return;
    last.popAt = now;
    const h = popHtml(popFor);
    if (last.pop !== h) {
      last.pop = h; pop.innerHTML = h;
      const left = parseInt(pop.style.left, 10);      // (a meter opened inside the popup widens it: keep it on the screen)
      if (left > 8 && left + pop.offsetWidth > window.innerWidth - 8) pop.style.left = Math.max(8, window.innerWidth - pop.offsetWidth - 8) + 'px';
    }
    // (round 7 · К) the meter just opened is brought into view inside the pop-up (a phone's pop-up scrolls)
    if (popScroll) { popScroll = false; const on = pop.querySelector('.popM.on'); if (on) pop.scrollTop = Math.max(0, on.offsetTop - 4); }
  }
  // (final pass, rule 12: the meters' pop-up lay over the offer plate) while it is open the offer and the people notices wait out of sight (body.popOpen)
  function popClose() { popFor = ''; pop.hidden = true; document.body.classList.remove('popOpen'); }
  function popToggle(kind) {
    if (popFor === kind) { popClose(); return; }
    popFor = kind;
    delete last.pop;
    pop.hidden = false;
    document.body.classList.add('popOpen');
    const chip = el(kind === 'pace' ? 'paceChip' : 'metersChip').getBoundingClientRect();
    // a narrow screen wraps the HUD into rows: the popup goes under all of them, not over the speed buttons; (round 8) a phone in landscape
    // wraps the chips of the left row (the alert, the curfew) under the meters: the popup goes under that row too, not over the red alert
    const hudB = window.innerWidth <= 520 ? el('hud').getBoundingClientRect().bottom : el('metersChip').parentNode.getBoundingClientRect().bottom;
    const top = Math.round(Math.max(chip.bottom, hudB) + 6);
    pop.style.top = top + 'px';
    pop.style.maxHeight = Math.max(160, window.innerHeight - top - 8) + 'px';      // (round 7 · К) it scrolls instead of leaving the screen
    popUpdate();
    pop.style.left = Math.max(8, Math.min(Math.round(chip.left), window.innerWidth - pop.offsetWidth - 8)) + 'px';
    if (typeof Sfx !== 'undefined') Sfx.click();
  }
  // (round 7 · group B) an ask's "Show me": the meters' pop-up open at its meter (what it gives, its causes, how to raise it)
  // (round 7 · К) the night report's meters and its Safety and Neighbours lines, and the alert chip of a Safety closure, land here too
  function showMeter(key) {
    popMeter = key;
    popScroll = true;
    if (popFor !== 'meters') popToggle('meters'); else { delete last.pop; popUpdate(); }
  }
  el('paceChip').addEventListener('click', () => popToggle('pace'));
  el('metersChip').addEventListener('click', () => popToggle('meters'));
  document.addEventListener('pointerdown', (e) => { if (popFor && !e.target.closest('#hudPop, #paceChip, #metersChip')) popClose(); });

  // the language changed: everything is written again
  function refresh() { for (const k in last) delete last[k]; }

  // a line at once (an answer to the player's own action: it replaces whatever shows)
  let showing = false;
  const queue = [];         // { text, still } the news waiting for the line
  function banner(text) {
    const b = el('banner');
    b.textContent = text;
    b.style.opacity = '1';
    showing = true;
    clearTimeout(banner.t);
    banner.t = setTimeout(() => {
      showing = false;
      const t = next();
      if (t) banner(t); else b.style.opacity = '0';
    }, queue.length ? NEWS_MS : BANNER_MS);
  }
  // (round 7 · З, rule 11) the next waiting line as it reads now: a line whose state is over (a system up again) is written in the past by its
  // `still()` or dropped ('')
  function next() {
    while (queue.length) {
      const q = queue.shift(), t = q.still ? q.still() : q.text;
      if (t) return t;
    }
    return '';
  }
  // the news (session 3's events, several at one dawn): one after the other, the oldest dropped past NEWS_QUEUE; `still` (optional) gives
  // the line's text when it finally shows
  function news(text, still) {
    if (!showing) { banner(text); return; }
    if (queue.some((q) => q.text === text)) return;
    queue.push({ text, still: still || null });
    if (queue.length > NEWS_QUEUE) queue.shift();
  }
  // the banner taken away at once (the night report replaces the day's last news)
  function clearBanner() { clearTimeout(banner.t); queue.length = 0; showing = false; el('banner').style.opacity = '0'; }

  function noiseLegend(on) {
    const L = el('noiseLegend');
    if (!on || !game) { L.hidden = true; return; }
    const n = MapView.noiseCount();
    const runways = game.buildings.some((b) => b.type === 'runway');
    L.textContent = !runways ? tr('👂 Noise: no runway yet') : n.tiles
      ? tr('👂 Noise: {n} town tiles hit, about {h} houses', { n: n.tiles, h: n.houses * 10 })
      : tr('👂 Noise: no houses in the footprint');
    L.hidden = false;
  }

  function setVisible(on) {
    el('hud').hidden = !on;
    if (!on) { el('noiseLegend').hidden = true; el('modeLegend').hidden = true; clearBanner(); popClose(); }
    refresh();
  }

  return { update, refresh, banner, news, clearBanner, noiseLegend, setVisible, showMeter, closePop: popClose };
})();
