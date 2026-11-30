'use strict';

// Dev Life — tools/play-check.js: the session's browser check of the wired game (spec/plan.md › The checks after
// every merge): a clean start → the title → New life (the form, Start the life) → the time at ▶▶▶ for a few game
// weeks, every card that comes answered by a click (one is offered if none came) → the 🗓️ Day tab, a slider moved
// (the + step and a dragged range, a choice, a skill ticked in focus) → ⏭ to the next card → the page hidden (the game pauses itself) → a card
// left open, the page reloaded → Welcome back → Continue (Enter) lands on the same minute, the same card and tab,
// paused → Shift+3: a typical life up to chapter 3 (lived a slice a frame, its progress banner), the home and the
// family in the scene at evening, Shift+5 the same (the family home at evening: desk-8b-ch5-evening) → the 🏠 Life tab
// and its four views (a rule switched), the 🖥️ tab, a tap on the desk in the scene opening 🖥️, the 💼 and 📚 tabs (a skill put in focus and out) → a
// job offer (Shift+O on Auto-pause All) opening its comparison card, the clock waiting on it → the same on a phone
// held upright (390×844), its Day tab opened while the time runs and its "now" line, scene and clock agreeing, its 🏠
// tab (phone-4c-life) → the cheat keys Shift+M and Shift+Y with their banners → the
// language switched with a card open (the card drawn again). Screenshots at 1440×900 (desk-*) and 390×844
// (phone-*) into the out-dir. It fails (exit 1) on any page exception or console error, and on a broken promise.
// It must not be flaky (session 8 · group 7): the life is the New life's own (a random seed, the real-time clock), so
// every check that must not race the clock starts from a still state (`still`: paused, the cards on screen answered —
// a job offer by *Decide later*), waits for its condition (`waitFor`) instead of a fixed sleep, and reads a state that
// makes it meaningful (a typical life between jobs on the chapter's day gets a job; the desk clicked in the middle of
// its points once the scene stopped re-fitting after a sheet closed; work at home has no vignette; the offer checked at the pace 1×).
//
//   node --experimental-websocket tools/cdp.js dev-life/tools/play-check.js <out-dir> --limit 240
//
// One Chrome at a time: tools/cdp.js holds a lock, so a run started while another track's runs waits for it (the
// waiting does not count against --limit). Owner: the integrator.

module.exports = async ({ page, phone, desktop, ev, shot, tap, click, key, sleep, log, send }) => {
  // every error and warning of the page, collected from its first line (the reloads too)
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__pc = { errors: [], warns: [] };
    window.addEventListener('error', (e) => window.__pc.errors.push('error: ' + (e.message || e)));
    window.addEventListener('unhandledrejection', (e) => window.__pc.errors.push('rejection: ' + (e.reason && e.reason.stack || e.reason)));
    for (const k of ['error', 'warn']) {
      const orig = console[k].bind(console);
      console[k] = (...a) => { (k === 'error' ? window.__pc.errors : window.__pc.warns).push(a.map(String).join(' ').slice(0, 300)); orig(...a); };
    }` });

  let mobile = false;
  const fails = [];
  const check = (ok, what) => { log((ok ? '  ok   ' : '  FAIL ') + what); if (!ok) fails.push(what); };
  const errors = async (where) => {
    const pc = await ev('JSON.stringify(window.__pc || null)');
    const p = pc && pc !== 'null' ? JSON.parse(pc) : { errors: ['no error hook'], warns: [] };
    for (const w of p.warns) log('  warn ' + w);
    check(!p.errors.length, 'no page errors ' + where + (p.errors.length ? ': ' + p.errors.join(' | ') : ''));
    await ev('window.__pc && (window.__pc.errors = [], window.__pc.warns = [])');
  };
  const waitFor = async (js, ms) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { if (await ev(js) === true) return true; await sleep(150); }
    return false;
  };
  // a real tap or click in the middle of the first visible element the selector finds
  const press = async (sel) => {
    const r = await ev(`(() => { const el = Array.from(document.querySelectorAll(${JSON.stringify(sel)})).find((x) => x.offsetParent !== null && !x.disabled);
      if (!el) return null; el.scrollIntoView({ block: 'nearest' }); const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
    if (!r || typeof r === 'string') {
      check(false, 'found ' + sel + ' (' + await ev(`JSON.stringify({ screen: Game.screen, speed: Game.speed, tab: Tabs.current, sheet: !document.getElementById('sheet').hidden, cards: Cards.isOpen() })`) + ')');
      return false;
    }
    if (mobile) await tap(r[0], r[1]); else await click(r[0], r[1]);
    await sleep(250);
    return true;
  };
  // the top card's first choice, once the card takes taps (ui/card.js: none in its first CARD_ARM_MS); a job offer's
  // comparison (an offer that came while the time ran, the hero between jobs) gets *Decide later* (its primary), not
  // *Go to the interview*, which would open the interview's cards
  const CHOICE = '#cards .cardWrap:last-child button.choice:not([disabled])';
  const answer = async () => {
    await sleep((await ev('CARD_ARM_MS')) + 50);
    const offer = await ev(`!!document.querySelector('#cards .cardWrap:last-child.offerCmp')`);
    return press(offer ? '#cards .cardWrap:last-child button.choice.primary' : CHOICE);
  };
  // a still state for a check that must not race the clock: paused, every card on screen answered (the time ran
  // until the pause, and a card may have come in the last moment)
  const still = async () => {
    await ev('Game.setSpeed(0)');
    for (let i = 0; i < 12 && await ev('Cards.isOpen()'); i++) { log('  a card came: ' + await ev('S.events.open && S.events.open.id')); await answer(); }
    await ev('Game.setSpeed(0)');
  };
  // the open tab closed by its ×, waiting until it is gone (the sheet's close is not instant on a slow frame)
  const closeSheet = async () => {
    if (!(await ev('!!Tabs.current'))) return true;
    await press('#sheet [data-close]');
    const ok = await waitFor('!Tabs.current', 2000);
    check(ok, 'the sheet closes by its ×');
    return ok;
  };
  // a tab tapped in the bar while the time runs: a card that comes at that moment covers the bar (a phone's bottom
  // sheet) and takes no tap yet, so the tap is lost — the card is answered and the tab tapped again
  const openTab = async (id, what) => {
    const open = `Tabs.current === '${id}' && !document.getElementById('sheet').hidden`;
    for (let i = 0; i < 4 && !(await ev(open)); i++) {
      while (await ev('Cards.isOpen()')) { log('  a card came: ' + await ev('S.events.open && S.events.open.id')); await answer(); }
      await press('#tabbar [data-tab="' + id + '"]');
      if (!(await ev('Cards.isOpen()'))) break;
    }
    check(await ev(open), what);
  };
  const minute = () => ev('JSON.stringify({ hour: S.hour, frac: Math.round(S.frac * 1000), card: S.events.open && S.events.open.iid, tab: S.ui.tab })');

  // ---------- a clean start, on a desktop ----------
  await desktop(1440, 900);
  await page('dev-life');
  await ev(`Object.keys(localStorage).filter((k) => k.indexOf('devLife.') === 0).forEach((k) => localStorage.removeItem(k)); localStorage.setItem('devLife.lang', 'en')`);
  await send('Page.reload');
  await sleep(2500);
  check(await ev(`!document.getElementById('start').hidden && StartScreen.view === 'title' && document.getElementById('hud').hidden`), 'the title screen, the HUD hidden');
  await shot('desk-1-title');

  await press('#start [data-go="newlife"]');
  check(await ev(`StartScreen.view === 'new'`), 'New life opens the form');
  await ev(`(() => { const i = document.querySelector('#start .nameIn'); i.value = 'Robin'; i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await shot('desk-2-new');
  await press('#start [data-go="start"]');
  check(await ev(`Game.screen === 'play' && !!S && S.hero.name === 'Robin' && document.getElementById('start').hidden && !document.getElementById('hud').hidden`), 'Start the life: playing, Robin, the HUD shown');
  check(await ev(`!!localStorage.getItem('devLife.life.v1.a') || !!localStorage.getItem('devLife.life.v1.b')`), 'the new life is saved at once');
  log('  insets ' + await ev('JSON.stringify(Game.insets)'));
  await errors('after New life');

  // ---------- ▶▶▶ for a few game weeks, the cards answered ----------
  await ev(`PauseMenu.set('pace', 8); 'ok'`);           // the Game pace 8×: three game weeks fit in the minute below
  const start = await ev('S.hour');
  await press('#hud [data-speed="3"]');
  check(await ev('Game.speed === 3'), 'the ▶▶▶ button sets the speed');
  let answered = 0, shotCard = false;
  const t0 = Date.now();
  while (Date.now() - t0 < 60000) {
    const st = JSON.parse(await ev(`JSON.stringify({ h: S.hour, open: Cards.isOpen(), sp: Game.speed, card: S.events.open && S.events.open.id })`));
    if (st.open) {
      await sleep(400);
      if (!shotCard) { await shot('desk-3-card'); shotCard = true; }
      check(st.sp === 0, 'the card ' + st.card + ' paused the time');
      await press(CHOICE);
      answered++;
      await sleep(300);
      continue;
    }
    if (st.h - start >= 21 * 24 && answered >= 1) break;
    if (st.h - start >= 21 * 24 && !answered) await ev(`Events.offer('max-snoring')`);
    await sleep(300);
  }
  const ran = await ev('S.hour') - start;
  log('  ran ' + Math.round(ran / 24) + ' game days at ▶▶▶, ' + answered + ' card(s) answered, now ' + await ev('fmtDate(S.hour) + " " + fmtTime(S.hour, S.frac)'));
  check(ran >= 21 * 24, 'three game weeks went by');
  check(answered >= 1, 'a card came and was answered');
  // (the speed comes back on the frame after the answer: game.js › afterSteps)
  check(await waitFor('Game.speed === 3 || Cards.isOpen()', 2000) && (await ev('Game.speed') === 3 || await ev('Cards.isOpen()')), 'the time runs on at ▶▶▶ after the answer (or the next card holds it)');
  await shot('desk-4-play');
  await errors('after the weeks');

  // ---------- the Day tab: a slider ----------
  await openTab('day', 'the 🗓️ Day tab opens');
  await press('#hud [data-speed="0"]');
  // paused and no card left: a card answered now (a nudge, a warning's fix) may change the plan under the slider
  await still();
  if (!(await ev(`Tabs.current === 'day'`))) await openTab('day', 'the 🗓️ Day tab open again after the cards');
  const kind = await ev('RoutineUI.kind');
  // the + of Sport, or its − when Sport is at its most (the + disabled)
  const SPORT = '#sheet .rtRow[data-act="sport"] button.step[data-step="1"]';
  const up = await ev(`!!document.querySelector('${SPORT}:not([disabled])')`);
  const before = await ev(`S.routine.plans[RoutineUI.kind].sport`);
  await press(up ? SPORT : '#sheet .rtRow[data-act="sport"] button.step[data-step="-1"]');
  const want = before + (up ? 0.5 : -0.5);
  await waitFor(`S.routine.plans[RoutineUI.kind].sport === ${want}`, 2000);
  const after1 = await ev(`S.routine.plans[RoutineUI.kind].sport`);
  check(after1 === want, 'the ' + (up ? '+' : '−') + ' of Sport: ' + before + ' → ' + after1 + ' h (' + kind + ')');
  await ev(`(() => { const i = document.querySelector('#sheet .rtRow[data-act="study"] input[type=range]'); i.value = String(+i.value + 1);
    i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  check(await ev(`Math.abs(S.routine.plans[RoutineUI.kind].sport + S.routine.plans[RoutineUI.kind].study - 24 + Object.keys(S.routine.plans[RoutineUI.kind]).filter((k) => k !== 'sport' && k !== 'study').reduce((n, k) => n + S.routine.plans[RoutineUI.kind][k], 0)) < 1e-9`), 'the plan still sums to 24 after the slider');
  await ev(`(() => { const s = document.querySelector('#sheet select[data-choice="sport"]'); s.value = 'swimming'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  check(await ev(`S.routine.choices.sport === 'swimming'`), 'a choice in the hours (Routine.choose): swimming');
  // the skills in focus: the folded list opened, a chip ticked and unticked (one state with the 📚 tab)
  // (a click on an open list's summary would fold it: it is clicked only while folded)
  if (!(await ev(`!!document.querySelector('#sheet .rtLearnPick[open]')`))) await press('#sheet .rtLearnPick > summary');
  await waitFor(`!!document.querySelector('#sheet .rtLearnPick[open] .rtSkills [data-focus="backend"]')`, 2000);
  const f0 = await ev('JSON.stringify(Skills.focus())');
  await press('#sheet .rtSkills [data-focus="backend"]');
  await waitFor(`JSON.stringify(Skills.focus()) !== ${JSON.stringify(f0)}`, 2000);
  const f1 = await ev('JSON.stringify(Skills.focus())');
  check(f1 !== f0 && await ev(`!!document.querySelector('#sheet .rtLearnPick[open]')`) && await ev(`!!document.querySelector('#sheet .rtSkills [data-focus="backend"]')`),
    "the day plan's Learning: which skills — a chip ticks a skill in focus, the list stays open: " + f0 + ' → ' + f1);
  await press('#sheet .rtSkills [data-focus="backend"]');
  await waitFor(`JSON.stringify(Skills.focus()) === ${JSON.stringify(f0)}`, 2000);
  check(await ev('JSON.stringify(Skills.focus())') === f0, 'the same chip takes it out again');
  await shot('desk-5-day');

  // ---------- ⏭: as fast as it goes to the next card, the page never stuck ----------
  const skipFrom = await ev('S.hour');
  await press('#hud [data-skip]');
  check(await ev('Game.skipping === true || Cards.isOpen()'), '⏭ runs');
  const skipped = await waitFor('!Game.skipping', 20000);
  const skipTo = await ev('JSON.stringify({ days: Math.round((S.hour - ' + skipFrom + ') / 24), card: S.events.open && S.events.open.id, shown: Cards.isOpen() })');
  check(skipped && JSON.parse(skipTo).shown, '⏭ stops on a card, shown: ' + skipTo);
  if (await ev('Cards.isOpen()')) await answer();

  // ---------- hidden: paused and saved ----------
  await press('#hud [data-speed="2"]');
  await ev(`window.dispatchEvent(new Event('pagehide'))`);
  check(await ev('Game.speed === 0'), 'the page hidden: the game paused itself');

  // ---------- a card open, the page reloaded: Welcome back ----------
  await ev(`Events.offer('max-snoring')`);
  await waitFor('Cards.isOpen()', 2000);
  await sleep(300);
  const saved = await minute();
  await sleep(200);
  await send('Page.reload');
  await sleep(2500);
  check(await ev(`StartScreen.isOpen() && StartScreen.view === 'welcome'`), 'reloaded: Welcome back');
  await shot('desk-6-welcome');
  // Enter as a keyboard sends it (with its text), on the focused Continue
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: String.fromCharCode(13), windowsVirtualKeyCode: 13 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await sleep(500);
  const back = await minute();
  check(back === saved, 'Continue lands on the same minute, card and tab: ' + back + (back === saved ? '' : ' (saved ' + saved + ')'));
  check(await ev(`Game.speed === 0 && Cards.isOpen() && Tabs.current === S.ui.tab`), 'paused, the card on screen, the tab open');
  await shot('desk-7-continued');
  await answer();
  check(await ev('!S.events.open && !Cards.isOpen()'), 'the card answered after Continue');
  await errors('after the reload');

  // ---------- Shift+3, Shift+5: a typical life up to the chapter, the home and the family at evening ----------
  const forward = async (digit, n) => {
    const t0 = Date.now();
    await key(String(digit), 'Digit' + digit, 8);
    let banner = false;
    for (let i = 0; i < 240 && await ev('!!Game.forwarding'); i++) {
      if (!banner && await ev(`!document.getElementById('banner').hidden && /typical life/.test(document.getElementById('banner').textContent)`)) banner = true;
      await sleep(150);
    }
    const st = JSON.parse(await ev(`JSON.stringify({ fwd: !!Game.forwarding, ch: S.chapter, date: fmtDate(S.hour), home: S.home.id, job: S.job && S.job.title,
      partner: S.people.partner && S.people.partner.stage, kids: S.people.kids.length, pet: !!S.people.pet, ms: Game.lastForwardMs,
      worked: !!S.flags.careerStarted && (S.career.history || []).length > 0 })`));
    log('  Shift+' + digit + ': ' + (Date.now() - t0) + ' ms → ' + JSON.stringify(st));
    check(!st.fwd && st.ch === n, 'Shift+' + digit + ': a typical life up to chapter ' + n + ' (' + st.date + ')');
    check(banner || st.ms < 600, 'Shift+' + digit + ': the progress banner while it runs');
    // the life is the New life's own (a random seed): it may be between jobs on the chapter's first day (the 2023
    // layoffs) — a career begun is enough; then a job is given, so the next steps see a working life (no job offers
    // coming every few days and pausing the time on Important only)
    check(st.home !== 'dorm' && (!!st.job || st.worked), 'Shift+' + digit + ': a job (or between jobs after one) and a home of its own (' + st.home + ', ' + st.job + ')');
    if (!st.job) { await ev(`Career.take(Offers.roll({ source: 'cheat' })); Clock.now(); 1`); log('  between jobs: a job given for the next steps (' + await ev('S.job && S.job.title') + ')'); }
  };
  // the evening of the same day (a weekday 20:00), the scene drawn from the state
  const evening = async (name) => {
    await ev(`(() => { const a = Cal.at(S.hour); let h = Cal.hourOf(a.y, a.m, a.d, 20); while (Cal.isWeekend(Cal.dayOfHour(h))) h += 24;
      Cheats.fastForward(h - S.hour); S.frac = 0.5; Clock.now(); Scene.frame(S, 0); return 1; })()`);
    await sleep(600);
    const v = JSON.parse(await ev(`(() => { const v = Scene.view(S); return JSON.stringify({ home: v.homeId, act: v.now.act, out: v.out, others: v.others.map((o) => o.who + ':' + o.pose) }); })()`));
    log('  ' + name + ': ' + JSON.stringify(v));
    check(v.home === await ev('S.home.id'), 'the scene shows the home of the life (' + v.home + ')');
    const fam = await ev(`(() => { const p = S.people.partner; return (p && ['living', 'engaged', 'married'].indexOf(p.stage) >= 0) || S.people.kids.length > 0 || !!S.people.pet; })()`);
    if (fam) check(v.others.some((o) => /^(partner|kid|cat|dog)/.test(o)), 'the family is in the scene: ' + v.others.join(', '));
    await shot(name);
  };
  await press('#hud [data-speed="0"]');
  await still();
  await closeSheet();
  await forward(3, 3);
  await evening('desk-8-ch3-evening');
  await forward(5, 5);
  await evening('desk-8b-ch5-evening');
  await errors('after Shift+3 and Shift+5');

  // ---------- the tabs: 🏠 Life (its views), 🖥️, a tap on the desk, 💼, 📚 ----------
  await openTab('life', 'the 🏠 Life tab opens');
  check(await ev(`!!document.querySelector('#sheet .lfViews') && !!document.querySelector('#sheet .lfHome')`), '🏠: the home view');
  await shot('desk-9-life-home');
  for (const v of ['people', 'health', 'auto']) {
    await press('#sheet .lfViews [data-view="' + v + '"]');
    check(await ev(`LifeTab.view === '${v}' && document.querySelector('#sheet .lfBody').children.length > 0`), '🏠: the ' + v + ' view');
    if (v === 'people') await shot('desk-9b-life-people');
  }
  const rule = await ev(`Autopilot.has('treat')`);
  await press('#sheet input[data-rule="treat"]');
  check(await ev(`Autopilot.has('treat')`) === !rule, '🏠: a rule of the autopilot switched');
  await press('#sheet input[data-rule="treat"]');
  await openTab('pc', 'the 🛒 Purchases tab opens');
  await shot('desk-10-pc');
  await closeSheet();
  // the desk in the scene: found by Scene.pick (paused, no card: the scene stands still), then clicked in the middle
  // of the desk's points that have the desk all round them (an edge point, or one under the hero walking by, misses)
  await still();
  // the scene re-fits itself when a sheet closes (the free area changes) and may pan back: Scene.pick reads the last
  // frame's boxes, so wait until two looks at the layout half a second apart agree and nothing moves
  for (let i = 0, prev = null; i < 20; i++) {
    const lay = await ev('JSON.stringify([Scene.layout(), Scene.busy()])');
    if (lay === prev && !JSON.parse(lay)[1]) break;
    prev = lay;
    await sleep(500);
  }
  const deskAt = await ev(`(() => { const c = document.getElementById('scene'), r = c.getBoundingClientRect(), D = 6, pts = [];
    const at = (x, y) => Scene.pick(x, y) === 'desk' && document.elementFromPoint(r.left + x, r.top + y) === c;
    for (let y = D; y < r.height - D; y += D) for (let x = D; x < r.width - D; x += D)
      if (at(x, y) && at(x - D, y) && at(x + D, y) && at(x, y - D) && at(x, y + D)) pts.push([x, y]);
    if (!pts.length) return null;
    const mx = pts.reduce((t, p) => t + p[0], 0) / pts.length, my = pts.reduce((t, p) => t + p[1], 0) / pts.length;
    const p = pts.reduce((b, q) => (Math.hypot(q[0] - mx, q[1] - my) < Math.hypot(b[0] - mx, b[1] - my) ? q : b));
    return JSON.stringify([r.left + p[0], r.top + p[1]]); })()`);
  if (deskAt) {
    const p = JSON.parse(deskAt);
    await click(p[0], p[1]);
    const opened = await waitFor(`Tabs.current === 'pc'`, 2000);
    if (!opened) log('  the desk click: ' + await ev(`(() => { const c = document.getElementById('scene'), r = c.getBoundingClientRect();
      return JSON.stringify({ at: ${JSON.stringify(p)}, pick: Scene.pick(${p[0]} - r.left, ${p[1]} - r.top), el: document.elementFromPoint(${p[0]}, ${p[1]}).id, tab: Tabs.current, down: Game.downAt, lay: Scene.layout() && Scene.layout().area }); })()`));
    check(opened, 'a click on the desk in the scene opens 🖥️');
    await closeSheet();
  } else log('  the desk is not on screen now (the hero is out): its click is not checked');
  await openTab('career', 'the 💼 Career tab opens');
  await shot('desk-11-career');
  await openTab('learn', 'the 📚 Learn tab opens');
  // a tap on a skill puts it in focus (✓) and the next takes it out; the learning now line says why
  const lf0 = await ev('JSON.stringify(Skills.focus())');
  await press('#sheet .lnSkBtn[data-focus="db"]');
  // the tab draws the new state on its next refresh: waited for, not slept for
  await waitFor(`JSON.stringify(Skills.focus()) !== ${JSON.stringify(lf0)} && document.querySelector('#sheet .lnSkBtn[data-focus="db"]').getAttribute('aria-pressed') === String(Skills.focus().indexOf('db') >= 0)`, 2000);
  check(await ev('JSON.stringify(Skills.focus())') !== lf0 &&
    await ev(`document.querySelector('#sheet .lnSkBtn[data-focus="db"]').getAttribute('aria-pressed')`) === String(await ev(`Skills.focus().indexOf('db') >= 0`)),
    '📚 a tap on Databases toggles it in focus: ' + lf0 + ' → ' + await ev('JSON.stringify(Skills.focus())') + ' · ' +
    await ev(`document.querySelector('#sheet .lnNow .hint').textContent.slice(0, 90)`));
  await shot('desk-11b-learn');
  await press('#sheet .lnSkBtn[data-focus="db"]');
  await waitFor(`JSON.stringify(Skills.focus()) === ${JSON.stringify(lf0)}`, 2000);
  check(await ev('JSON.stringify(Skills.focus())') === lf0, '📚 a second tap takes it out');
  await closeSheet();

  // ---------- a job offer: its comparison card, the clock waiting on it ----------
  // from a still state, at the Game pace 1× (a game day is 16 s at ▶): between the ▶ and Shift+O a card comes only by
  // a rare chance, and if one does it waits under the offer and is answered before the time runs on
  await still();
  await closeSheet();
  await ev(`PauseMenu.set('autoPause', 'all'); PauseMenu.set('pace', 1); 1`);
  await press('#hud [data-speed="1"]');
  await key('O', 'KeyO', 8);
  const offered = await waitFor('OfferCompare.isOpen()', 3000);
  check(offered, 'Shift+O on Auto-pause All: the offer\'s comparison card opens');
  if (offered) {
    const h0 = await ev('S.hour');
    await sleep(1200);
    check(await ev('Game.speed') === 0 && await ev('S.hour') === h0, 'the clock waits while the offer is on screen');
    await shot('desk-12-offer');
    await sleep(await ev('CARD_ARM_MS') + 50);
    await press('#cards .cardWrap:last-child button.choice.primary');
    check(await waitFor('!OfferCompare.isOpen()', 2000), '"Decide later" closes the offer');
    // a card that came at ▶ just before the offer is under it: the time runs on once it is answered (game.js keeps the
    // speed a card paused across the cheat key)
    for (let i = 0; i < 5 && await ev('!!S.events.open && Cards.isOpen()'); i++) { log('  a card waited under the offer: ' + await ev('S.events.open.id')); await answer(); }
    check(await waitFor('Game.speed === 1', 3000), 'the time runs on at ▶ after the offer');
  }
  await still();
  await ev(`PauseMenu.set('autoPause', 'important'); PauseMenu.set('pace', 8); 1`);
  await errors('after the tabs and the offer');

  // ---------- a phone held upright ----------
  await phone(390, 844);
  mobile = true;
  await send('Page.reload');
  await sleep(2500);
  check(await ev(`StartScreen.view === 'welcome'`), 'the phone: Welcome back');
  await shot('phone-1-welcome');
  await press('#start [data-go="continue"]');
  check(await ev(`Game.screen === 'play' && Game.speed === 0`), 'the phone: Continue, paused');
  log('  ' + await ev(`JSON.stringify({ tab: Tabs.current, sheet: !document.getElementById('sheet').hidden, cards: Cards.isOpen(), open: S.events.open && S.events.open.id })`));
  await closeSheet();
  await press('#hud [data-speed="3"]');
  await sleep(4000);
  if (await ev('Cards.isOpen()')) { await shot('phone-2-card'); await answer(); }
  log('  insets ' + await ev('JSON.stringify(Game.insets)'));
  await shot('phone-3-play');
  await openTab('day', 'the phone: the 🗓️ Day tab opens while the time runs');
  await shot('phone-4-day');
  await closeSheet();
  await press('#hud [data-speed="0"]');
  await still();
  // the HUD's "now" line, the scene and the clock agree: S.now is the hour on the clock (sim/clock.js › now), the
  // scene draws exactly S.now with the sim's vignette, the line names its activity; an activity out of the home has
  // its place's vignette (work at home — a remote or hybrid day — has none). The HUD draws the line on its next frame
  // (a paused game's frames are FRAME_CALM_MS apart, slower in a software-rendered Chrome): waited for, then checked
  const AGREE = `(() => { const c = Routine.hourComp(S.hour).reduce((a, b) => (b[1] > a[1] ? b : a));
    const x = University.nowAt(S.hour), v = Scene.view(S), a = ACTIVITIES.find((y) => y.id === S.now.act);
    const line = document.querySelector('#hud .nowLine b');
    const r = { act: S.now.act, hour: x ? x.act : c[0], place: S.now.place, vignette: S.now.vignette, sceneAct: v.now.act, sceneVig: v.vignette,
      line: line && line.textContent, name: a && tr(a.name), time: fmtTime(S.hour, S.frac) };
    r.ok = r.act === r.hour && r.sceneAct === r.act && r.sceneVig === r.vignette && r.line === r.name && (r.place !== 'out' || !!r.vignette);
    return r; })()`;
  await waitFor(AGREE + '.ok', 3000);
  const agree = await ev(AGREE);
  check(agree.ok, 'the phone: the "now" line, the scene and the clock agree: ' + JSON.stringify(agree));
  await shot('phone-4b-paused');
  // the 🏠 tab on a phone: the full sheet, its people view
  await openTab('life', 'the phone: the 🏠 Life tab opens');
  await press('#sheet .lfViews [data-view="home"]');
  await shot('phone-4c-life');
  await press('#sheet .lfViews [data-view="people"]');
  await shot('phone-4d-life-people');
  check(await ev(`document.querySelector('#sheet .sheetBody').scrollWidth <= document.querySelector('#sheet .sheetBody').clientWidth + 1`), 'the phone: the 🏠 tab has no sideways scroll');
  await closeSheet();

  // ---------- a cheat: Shift+M ----------
  const cash = await ev('S.money.cash');
  await key('M', 'KeyM', 8);
  await waitFor(`S.money.cash === ${cash} + 100000 && !document.getElementById('banner').hidden`, 2000);
  check(await ev(`S.money.cash`) === cash + 100000 && await ev(`S.cheated === true && !document.getElementById('banner').hidden`), 'Shift+M: +100 000, the banner, the life marked cheated');
  await shot('phone-5-cheat');
  // Shift+Y: a year of hours with the cards answered as the autopilot would, the banner after it
  const year = await ev('Cal.at(S.hour).y');
  await key('Y', 'KeyY', 8);
  await waitFor(`Cal.at(S.hour).y === ${year} + 1`, 3000);
  check(await ev('Cal.at(S.hour).y') === year + 1, 'Shift+Y: one year later, ' + await ev('fmtDate(S.hour)'));
  // the language changed with a card open: the card is drawn again in it
  await ev(`Events.offer('max-snoring')`);
  await waitFor('Cards.isOpen()', 2000);
  await ev(`I18N.set('ru')`);
  await waitFor(`Cards.isOpen() && document.querySelector('#cards .card h2').textContent !== 'Max snores'`, 2000);
  check(await ev(`Cards.isOpen() && document.querySelector('#cards .card h2').textContent !== 'Max snores'`), 'RU: the card drawn again: ' + await ev(`document.querySelector('#cards .card h2') && document.querySelector('#cards .card h2').textContent`));
  await shot('phone-6-ru');
  await ev(`I18N.set('en')`);
  await errors('on the phone');

  log(fails.length ? fails.length + ' check(s) failed' : 'all checks passed');
  if (fails.length) throw new Error(fails.join('; '));
};
