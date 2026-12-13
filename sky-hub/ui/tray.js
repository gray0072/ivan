'use strict';

// Sky Hub — the task tray (SPEC.md › Hands, people, automation: "the tray"): game.day.tasks as cards down the left
// side, each with its deadline ring (Tasks.label: the share left), its icon and its text. A tap does the task
// (Actions.doTask: the obvious choice); a stand task first asks where: the free stands that fit light up on the map —
// tap one, or tap the task again for the best one (Esc cancels) — and its plane can be dragged out of the card, or off
// the map, onto a stand (Actions.assignStand). Q does the oldest. A missed task fades out saying the duty officer took
// it, and the duty officer's late jobs show as fading lines. On a phone it is a compact column that stops above the
// build bar (TRAY_SHOW_PHONE cards, "+N more"). game.js routes the map's taps and drags here first and calls
// Tray.update every frame; render/map.js draws `Tray.view()` (the stands to choose, the plane being dragged).
// Session 3: a strip on top names the services whose tasks a team or a system does now (they leave the tray), and
// those coming back to it (a strike, a system down, new staff still being vetted).

const Tray = (() => {
  const box = document.getElementById('tray');
  const listEl = document.getElementById('trayList');
  const cards = new Map();          // task id → { el, ring, text, icon, task }
  let choosing = null;              // the stand task whose stand is being chosen
  let drag = null;                  // { f, x, y, at: { u, v }, stand, ok, fromCard }
  let press = null;                 // a pointer down on a card: { id, x, y, pointerId, el }
  let moreEl = null;
  const R = 15, CIRC = 2 * Math.PI * R;

  const phone = () => isCoarsePointer || window.innerHeight < 520 || window.innerWidth < 760;

  function ringColour(share) { return share > 0.5 ? '#66d17a' : share > 0.25 ? '#ffb300' : '#ff5a4e'; }
  function makeCard(k) {
    const el = document.createElement('button');
    el.className = 'task';
    el.dataset.task = k.id;
    el.innerHTML = '<span class="tRing"><svg viewBox="0 0 36 36" aria-hidden="true"><circle class="bg" cx="18" cy="18" r="' + R + '"/>' +
      '<circle class="fg" cx="18" cy="18" r="' + R + '" stroke-dasharray="' + CIRC.toFixed(2) + '"/></svg><span class="tIcon"></span></span><span class="tText"></span>';
    const c = { el, ring: el.querySelector('.fg'), text: el.querySelector('.tText'), icon: el.querySelector('.tIcon'), task: k, lastText: '', lastShare: -1 };
    return c;
  }

  // ---------- the services that do their own tasks ----------
  const teamsEl = document.getElementById('trayTeams');
  let teamsAt = 0, teamsHtml = '';
  function teams() {
    const now = performance.now();
    if (now - teamsAt < 500) return;
    teamsAt = now;
    const chips = [], alerts = [];
    for (const dom of Systems.ids()) {
      const D = DOMAINS[dom], lv = Systems.level(dom);
      if (!D.tasks.length || !lv) continue;
      let word, cls = '';
      if (lv === 1 && People.striking(dom)) { word = tr('strike'); cls = 'bad'; }
      else if (lv >= 2 && Systems.down(dom)) { word = tr('down'); cls = 'bad'; }
      else if (lv === 1 && !People.ready(dom)) { word = tr('vetting'); cls = 'mid'; }
      else word = lv === 1 ? tr('team') : tr('system');
      const chip = '<span class="tt ' + cls + '" title="' + tr(D.name) + ': ' + tr(Systems.def(dom).name) + '">' + D.icon + '<small>' + word + '</small></span>';
      chips.push(chip);
      if (cls === 'bad') alerts.push(chip);
    }
    // (playtest round 4 · D46) one chip with today's number — "Done for you: 736" — that opens the list of services on a tap; a service on
    // strike or down stays in view next to it
    const n = game.day && game.day.st ? game.day.st.tasks.team : 0;
    const h = chips.length ? '<button class="ttSum' + (teamsOpen ? ' on' : '') + '" title="' + tr('Tasks the teams and systems did today: tap for the list') + '"><span class="ttLabel">' + tr('Done for you:') + '</span> <b>' + fmtNum(n) + '</b></button>' +
      (teamsOpen ? chips.join('') : alerts.join('')) : '';
    if (h !== teamsHtml) { teamsHtml = h; teamsEl.innerHTML = h; teamsEl.hidden = !h; }
  }
  let teamsOpen = false;
  teamsEl.addEventListener('click', (e) => { if (!e.target.closest('.ttSum')) return; teamsOpen = !teamsOpen; teamsAt = 0; teams(); Sfx.click(); });

  // ---------- every frame ----------
  function update(playing) {
    const d = game && game.day;
    box.hidden = !playing || !game;
    if (box.hidden) return;
    teams();
    const tasks = d && game.phase === 'day' ? d.tasks.slice().sort((a, b) => a.due - b.due) : [];
    const ids = new Set(tasks.map((k) => k.id));
    // gone (done or vanished; expired ones fade by the event)
    for (const [id, c] of cards) if (!ids.has(id) && !c.leaving) { c.el.remove(); cards.delete(id); }
    if (choosing && !ids.has(choosing.id)) choosing = null;
    const show = phone() ? TRAY_SHOW_PHONE : TRAY_SHOW;
    let n = 0;
    for (const k of tasks) {
      let c = cards.get(k.id);
      if (!c) { c = makeCard(k); cards.set(k.id, c); }
      if (c.el.parentNode !== listEl || listEl.children[n] !== c.el) listEl.insertBefore(c.el, listEl.children[n] || null);
      c.el.hidden = n >= show;
      n++;
      const L = Tasks.label(k);
      if (c.lastText !== L.text) { c.lastText = L.text; c.text.textContent = L.text; c.icon.textContent = L.icon; }
      const sh = Math.round(L.share * 100) / 100;
      if (c.lastShare !== sh) {
        c.lastShare = sh;
        c.ring.style.strokeDashoffset = (CIRC * (1 - sh)).toFixed(2);
        c.ring.style.stroke = ringColour(sh);
      }
      c.el.classList.toggle('choosing', !!choosing && choosing.id === k.id);
      c.el.classList.toggle('urgent', sh < 0.25);
    }
    const more = tasks.length - show;
    if (more > 0) {
      if (!moreEl) { moreEl = document.createElement('div'); moreEl.className = 'trayMore'; }
      const t = tr('+{n} more', { n: more });
      if (moreEl.textContent !== t) moreEl.textContent = t;
      if (moreEl.parentNode !== listEl || moreEl.nextSibling) listEl.appendChild(moreEl);
    } else if (moreEl && moreEl.parentNode) moreEl.remove();
    box.classList.toggle('empty', !listEl.children.length);
  }

  // a fading line in the tray: a missed task, the duty officer's job
  function fading(html, cls) {
    // at most two of them at once: a burst (a skipped hour) keeps only the newest
    const old = listEl.querySelectorAll('.task.duty');
    for (let i = 0; i < old.length - 1; i++) old[i].remove();
    const el = document.createElement('div');
    el.className = 'task gone ' + (cls || '');
    el.innerHTML = html;
    listEl.appendChild(el);
    requestAnimationFrame(() => { el.style.transition = 'opacity ' + TRAY_FADE_MS + 'ms ease-in'; el.style.opacity = '0'; });
    setTimeout(() => el.remove(), TRAY_FADE_MS + 100);
  }
  GameEvents.on('taskExpired', (e) => {
    const c = cards.get(e.task.id);
    if (!c) return;
    c.leaving = true;
    cards.delete(e.task.id);
    if (choosing && choosing.id === e.task.id) choosing = null;
    c.el.classList.add('gone', 'missed');
    c.el.disabled = true;
    c.text.textContent = tr('Missed: the duty officer takes it, late');
    requestAnimationFrame(() => { c.el.style.transition = 'opacity ' + TRAY_FADE_MS + 'ms ease-in'; c.el.style.opacity = '0'; });
    setTimeout(() => c.el.remove(), TRAY_FADE_MS + 100);
  });
  GameEvents.on('taskDone', (e) => {
    if (e.by !== 'duty' || !game || !game.day) return;
    const k = e.task, f = (k.kind === 'stand' || k.kind === 'turn') ? Flights.get(k.target) : null, b = !f ? run.byId.get(k.target) : null;
    const no = f ? f.no : '';
    let text;
    if (k.kind === 'stand') {
      const st = f && f.stand && Stands.get(f.stand);
      const code = st ? st.code + (st.contact ? '' : ' ' + tr('(remote)')) : '';
      text = !st ? tr('Duty officer: {no} given a stand, late', { no }) : st.code === 'C' ? tr('Duty officer: {no} to a {code} stand, late', { no, code }) : tr('Duty officer: {no} to an {code} stand, late', { no, code });
    } else if (k.kind === 'turn') text = tr('Duty officer: trucks sent to {no}, late', { no });
    else if (k.kind === 'deice') text = tr('Duty officer: {no} de-iced, late', { no: (Flights.get(k.target) || {}).no || '' });
    else if (k.kind === 'board') text = tr('Duty officer: boarding called for {no}, late', { no: (Flights.get(k.target) || {}).no || '' });
    else if (k.kind === 'greet') text = tr('Duty officer: the guests of {no} met, late', { no: (Flights.get(k.target) || {}).no || '' });
    else if (b && (k.kind === 'checkin' || k.kind === 'lane' || k.kind === 'booth')) text = tr('Duty officer opened a desk in {name}, late', { name: tr(bName(b)) });
    else text = tr('Duty officer dealt with it, late');
    // (round 6 · group 2) the duty officer's late jobs: one line in NOTIFY_ROUTINE_GAP_S, the others counted in it ("+3 more")
    const n = Notify.trayLine();
    if (!n) return;
    fading('<span class="tRing"><span class="tIcon">👮</span></span><span class="tText"></span>', 'duty');
    listEl.lastChild.querySelector('.tText').textContent = Notify.withCount(text, n);
  });

  // ---------- doing a task ----------
  function flightOf(k) { return k && k.kind === 'stand' ? Flights.get(k.target) : null; }
  function run1(k, choice) {
    const r = Actions.doTask(k.id, choice);
    if (!r.ok) { Hud.banner(r.reason); Sfx.error(); } else Sfx.click();
    return r.ok;
  }
  function tapTask(id) {
    const k = game.day && game.day.tasks.find((x) => x.id === id);
    if (!k) return;
    ensureAudio();
    if (k.kind !== 'stand') { choosing = null; run1(k); return; }
    // a stand: the first tap shows the stands, the second takes the best one
    if (choosing && choosing.id === k.id) { choosing = null; run1(k); return; }
    choosing = k;
    const f = flightOf(k);
    Hud.banner(tr('{no}: tap a green stand — or the task again for the best one', { no: f ? f.no : '' }));
    Sfx.click();
  }
  function oldest() {
    const k = Tasks.oldest && game.day ? Tasks.oldest() : null;
    if (!k) { Hud.banner(tr('No tasks')); return; }
    choosing = null;
    run1(k);
  }
  function cancel() { const was = !!(choosing || drag); choosing = null; drag = null; return was; }

  // the map was tapped: a stand while one is being chosen → true when the tap was used here
  // while the first-task hint shows, the first stand task's stands already glow and a tap on one works (Hints, item 20)
  function hinted() {
    if (choosing || drag || typeof Hints === 'undefined' || !Hints.current || Hints.current.id !== 'task' || !game.day) return null;
    return game.day.tasks.find((x) => x.kind === 'stand' && flightOf(x)) || null;
  }
  function onMapTap(x, y) {
    if (!choosing) choosing = hinted();
    if (!choosing) return false;
    const t = Iso.tileAt(x, y), b = t && buildingAt(t.x, t.y);
    if (b && STAND_TYPES[b.type]) {
      const f = flightOf(choosing);
      const r = f ? Actions.assignStand(f.id, b.id) : { ok: false, reason: tr('The task is gone') };
      if (r.ok) { Sfx.click(); choosing = null; } else { Hud.banner(r.reason); Sfx.error(); }
      return true;
    }
    choosing = null;
    return false;
  }

  // ---------- dragging a plane to a stand ----------
  // may this flight still be sent to a stand by hand?
  function draggable(f) { return !!f && !Flights.over(f) && f.inBlock === null && f.st !== 'taxiIn'; }
  function standAt(x, y) {
    const t = Iso.tileAt(x, y), b = t && buildingAt(t.x, t.y);
    return b && STAND_TYPES[b.type] ? Stands.get(b.id) : null;
  }
  function beginDrag(f, x, y, fromCard) {
    if (!draggable(f)) return false;
    drag = { f, x, y, at: null, stand: null, ok: false, fromCard: !!fromCard };
    choosing = null;
    moveDrag(x, y);
    return true;
  }
  function moveDrag(x, y) {
    if (!drag) return;
    drag.x = x; drag.y = y;
    const m = Iso.screenToMap(x, y);
    drag.at = { u: m.u, v: m.v };
    const st = standAt(x, y);
    drag.stand = st;
    drag.ok = !!st && Stands.fits(st, drag.f.type) && Stands.free(st, drag.f);
  }
  function endDrag(x, y) {
    if (!drag) return;
    if (x !== undefined) moveDrag(x, y);
    const d = drag;
    drag = null;
    if (!d.stand) return;
    const r = Actions.assignStand(d.f.id, d.stand.id);
    if (r.ok) { Sfx.click(); Hud.banner(tr('{no} goes to stand {code}', { no: d.f.no, code: d.stand.code })); } else { Hud.banner(r.reason); Sfx.error(); }
  }

  // pointer on a card: a tap does it; a stand task's card dragged out drags its plane
  listEl.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.task[data-task]');
    if (!el || el.disabled) return;
    press = { id: +el.dataset.task, x: e.clientX, y: e.clientY, pointerId: e.pointerId, el, dragging: false };
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* gone */ }
  });
  listEl.addEventListener('pointermove', (e) => {
    if (!press || e.pointerId !== press.pointerId) return;
    if (!press.dragging && Math.hypot(e.clientX - press.x, e.clientY - press.y) > TRAY_DRAG_SLOP) {
      const k = game.day && game.day.tasks.find((x) => x.id === press.id);
      if (k && k.kind === 'stand' && beginDrag(flightOf(k), e.clientX, e.clientY, true)) press.dragging = true;
    }
    if (press.dragging) moveDrag(e.clientX, e.clientY);
  });
  const up = (e, cancelled) => {
    if (!press || e.pointerId !== press.pointerId) return;
    const p = press;
    press = null;
    if (p.dragging) { if (cancelled) drag = null; else endDrag(e.clientX, e.clientY); return; }
    if (!cancelled) tapTask(p.id);
  };
  listEl.addEventListener('pointerup', (e) => up(e, false));
  listEl.addEventListener('pointercancel', (e) => up(e, true));
  // the click a button would send after a pointerup is swallowed (the tap is done above)
  listEl.addEventListener('click', (e) => e.preventDefault());

  // what render/map.js draws: { choose: { f, hover }, drag: { f, at, stand, ok } }
  function view() {
    if (drag) return { choose: { f: drag.f, hover: drag.stand ? drag.stand.id : null }, drag };
    const k = choosing || hinted();
    if (k) { const f = flightOf(k); return f ? { choose: { f, hover: null }, drag: null } : {}; }
    return {};
  }
  function reset() { choosing = null; drag = null; press = null; for (const c of cards.values()) c.el.remove(); cards.clear(); }

  return { update, view, onMapTap, beginDrag, moveDrag, endDrag, draggable, cancel, oldest, tapTask, reset,
    get choosing() { return choosing; }, get dragging() { return !!drag; } };
})();
