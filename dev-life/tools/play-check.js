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
  // the top card's first choice, once the card takes taps (ui/card.js: none in its first CARD_ARM_MS)
  const CHOICE = '#cards .cardWrap:last-child button.choice:not([disabled])';
  const answer = async () => { await sleep((await ev('CARD_ARM_MS')) + 50); return press(CHOICE); };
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
  const S_OUT = ['classes', 'work', 'commute', 'sport', 'friends'];   // the 'out' activities (data/meters.js): a vignette each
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
  check(await ev('Game.speed') === 3, 'the time runs on at ▶▶▶ after the answer');
  await shot('desk-4-play');
  await errors('after the weeks');

  // ---------- the Day tab: a slider ----------
  await openTab('day', 'the 🗓️ Day tab opens');
  await press('#hud [data-speed="0"]');
  const kind = await ev('RoutineUI.kind');
  const before = await ev(`S.routine.plans[RoutineUI.kind].sport`);
  await press('#sheet .rtRow[data-act="sport"] button.step[data-step="1"]');
  const after1 = await ev(`S.routine.plans[RoutineUI.kind].sport`);
  check(after1 === before + 0.5, 'the + of Sport: ' + before + ' → ' + after1 + ' h (' + kind + ')');
  await ev(`(() => { const i = document.querySelector('#sheet .rtRow[data-act="study"] input[type=range]'); i.value = String(+i.value + 1);
    i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  check(await ev(`Math.abs(S.routine.plans[RoutineUI.kind].sport + S.routine.plans[RoutineUI.kind].study - 24 + Object.keys(S.routine.plans[RoutineUI.kind]).filter((k) => k !== 'sport' && k !== 'study').reduce((n, k) => n + S.routine.plans[RoutineUI.kind][k], 0)) < 1e-9`), 'the plan still sums to 24 after the slider');
  await ev(`(() => { const s = document.querySelector('#sheet select[data-choice="sport"]'); s.value = 'swimming'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  check(await ev(`S.routine.choices.sport === 'swimming'`), 'a choice in the hours (Routine.choose): swimming');
  // the skills in focus: the folded list opened, a chip ticked and unticked (one state with the 📚 tab)
  await press('#sheet .rtLearnPick > summary');
  const f0 = await ev('JSON.stringify(Skills.focus())');
  await press('#sheet .rtSkills [data-focus="backend"]');
  const f1 = await ev('JSON.stringify(Skills.focus())');
  check(f1 !== f0 && await ev(`!!document.querySelector('#sheet .rtLearnPick[open]')`) && await ev(`!!document.querySelector('#sheet .rtSkills [data-focus="backend"]')`),
    "the day plan's Learning: which skills — a chip ticks a skill in focus, the list stays open: " + f0 + ' → ' + f1);
  await press('#sheet .rtSkills [data-focus="backend"]');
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
      partner: S.people.partner && S.people.partner.stage, kids: S.people.kids.length, pet: !!S.people.pet, ms: Game.lastForwardMs })`));
    log('  Shift+' + digit + ': ' + (Date.now() - t0) + ' ms → ' + JSON.stringify(st));
    check(!st.fwd && st.ch === n, 'Shift+' + digit + ': a typical life up to chapter ' + n + ' (' + st.date + ')');
    check(banner || st.ms < 600, 'Shift+' + digit + ': the progress banner while it runs');
    check(st.home !== 'dorm' && !!st.job, 'Shift+' + digit + ': a job and a home of its own (' + st.home + ', ' + st.job + ')');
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
  if (await ev('!!Tabs.current')) await press('#sheet [data-close]');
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
  await press('#sheet [data-close]');
  // the desk in the scene: found by Scene.pick, then clicked
  const deskAt = await ev(`(() => { const c = document.getElementById('scene'), r = c.getBoundingClientRect();
    for (let y = 0; y < r.height; y += 6) for (let x = 0; x < r.width; x += 6) if (Scene.pick(x, y) === 'desk') {
      const el = document.elementFromPoint(r.left + x, r.top + y); if (el === c) return JSON.stringify([r.left + x, r.top + y]); }
    return null; })()`);
  if (deskAt) {
    const p = JSON.parse(deskAt);
    await click(p[0] + 4, p[1] + 4);
    await sleep(300);
    check(await ev(`Tabs.current === 'pc'`), 'a click on the desk in the scene opens 🖥️');
    await press('#sheet [data-close]');
  } else log('  the desk is not on screen now (the hero is out): its click is not checked');
  await openTab('career', 'the 💼 Career tab opens');
  await shot('desk-11-career');
  await openTab('learn', 'the 📚 Learn tab opens');
  // a tap on a skill puts it in focus (✓) and the next takes it out; the learning now line says why
  const lf0 = await ev('JSON.stringify(Skills.focus())');
  await press('#sheet .lnSkBtn[data-focus="db"]');
  check(await ev('JSON.stringify(Skills.focus())') !== lf0 &&
    await ev(`document.querySelector('#sheet .lnSkBtn[data-focus="db"]').getAttribute('aria-pressed')`) === String(await ev(`Skills.focus().indexOf('db') >= 0`)),
    '📚 a tap on Databases toggles it in focus: ' + lf0 + ' → ' + await ev('JSON.stringify(Skills.focus())') + ' · ' +
    await ev(`document.querySelector('#sheet .lnNow .hint').textContent.slice(0, 90)`));
  await shot('desk-11b-learn');
  await press('#sheet .lnSkBtn[data-focus="db"]');
  check(await ev('JSON.stringify(Skills.focus())') === lf0, '📚 a second tap takes it out');
  await press('#sheet [data-close]');

  // ---------- a job offer: its comparison card, the clock waiting on it ----------
  await ev(`PauseMenu.set('autoPause', 'all')`);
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
    check(await ev('!OfferCompare.isOpen()'), '"Decide later" closes the offer');
    await waitFor('Game.speed === 1', 1500);
    check(await ev('Game.speed') === 1, 'the time runs on at ▶ after the offer');
  }
  await press('#hud [data-speed="0"]');
  await ev(`PauseMenu.set('autoPause', 'important')`);
  while (await ev('Cards.isOpen()')) await answer();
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
  if (await ev('Tabs.current')) { await press('#sheet [data-close]'); }
  await press('#hud [data-speed="3"]');
  await sleep(4000);
  if (await ev('Cards.isOpen()')) { await shot('phone-2-card'); await answer(); }
  log('  insets ' + await ev('JSON.stringify(Game.insets)'));
  await shot('phone-3-play');
  await openTab('day', 'the phone: the 🗓️ Day tab opens while the time runs');
  await shot('phone-4-day');
  await press('#sheet [data-close]');
  await press('#hud [data-speed="0"]');
  // the HUD's "now" line, the scene and the clock agree: S.now is the hour on the clock (sim/clock.js › now), the
  // scene draws exactly S.now with the sim's vignette, the line names its activity
  await sleep(300);
  const agree = JSON.parse(await ev(`(() => { const c = Routine.hourComp(S.hour).reduce((a, b) => (b[1] > a[1] ? b : a));
    const x = University.nowAt(S.hour), v = Scene.view(S), a = ACTIVITIES.find((y) => y.id === S.now.act);
    const line = document.querySelector('#hud .nowLine b');
    return JSON.stringify({ act: S.now.act, hour: x ? x.act : c[0], vignette: S.now.vignette, sceneAct: v.now.act, sceneVig: v.vignette,
      line: line && line.textContent, name: a && tr(a.name), time: fmtTime(S.hour, S.frac) }); })()`));
  check(agree.act === agree.hour && agree.sceneAct === agree.act && agree.sceneVig === agree.vignette && agree.line === agree.name &&
    (S_OUT.indexOf(agree.act) < 0 || !!agree.vignette), 'the phone: the "now" line, the scene and the clock agree: ' + JSON.stringify(agree));
  await shot('phone-4b-paused');
  // the 🏠 tab on a phone: the full sheet, its people view
  await openTab('life', 'the phone: the 🏠 Life tab opens');
  await press('#sheet .lfViews [data-view="home"]');
  await shot('phone-4c-life');
  await press('#sheet .lfViews [data-view="people"]');
  await shot('phone-4d-life-people');
  check(await ev(`document.querySelector('#sheet .sheetBody').scrollWidth <= document.querySelector('#sheet .sheetBody').clientWidth + 1`), 'the phone: the 🏠 tab has no sideways scroll');
  await press('#sheet [data-close]');

  // ---------- a cheat: Shift+M ----------
  const cash = await ev('S.money.cash');
  await key('M', 'KeyM', 8);
  await sleep(300);
  check(await ev(`S.money.cash`) === cash + 100000 && await ev(`S.cheated === true && !document.getElementById('banner').hidden`), 'Shift+M: +100 000, the banner, the life marked cheated');
  await shot('phone-5-cheat');
  // Shift+Y: a year of hours with the cards answered as the autopilot would, the banner after it
  const year = await ev('Cal.at(S.hour).y');
  await key('Y', 'KeyY', 8);
  await sleep(500);
  check(await ev('Cal.at(S.hour).y') === year + 1, 'Shift+Y: one year later, ' + await ev('fmtDate(S.hour)'));
  // the language changed with a card open: the card is drawn again in it
  await ev(`Events.offer('max-snoring')`);
  await waitFor('Cards.isOpen()', 2000);
  await ev(`I18N.set('ru')`);
  await sleep(400);
  check(await ev(`Cards.isOpen() && document.querySelector('#cards .card h2').textContent !== 'Max snores'`), 'RU: the card drawn again: ' + await ev(`document.querySelector('#cards .card h2') && document.querySelector('#cards .card h2').textContent`));
  await shot('phone-6-ru');
  await ev(`I18N.set('en')`);
  await errors('on the phone');

  log(fails.length ? fails.length + ' check(s) failed' : 'all checks passed');
  if (fails.length) throw new Error(fails.join('; '));
};
