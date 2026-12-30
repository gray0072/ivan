'use strict';

// School Defence — the card of a post: its level, what the next one gives with its price, the two masteries side by side
// at level 3, and Sell. It opens beside the post and never covers it or leaves the yard; the game goes on under it.
// The card with the two masteries has a text to read and is as wide as three lanes are high: while it is open in a running
// day the clock goes at CARD_PACE (pace(), asked by Flow.step), so that nothing happens behind it unseen.

const PostCard = (() => {
  let id = null, sig = '', armed = 0, wide = false;
  const box = () => Dom.$('postCard');
  const post = () => (typeof S !== 'undefined' && S && id !== null ? S.posts.find((p) => p.id === id) : null);

  function show(p) {
    if (id === p.id) { hide(); return; }
    Bar.cancel();
    id = p.id; sig = ''; armed = 0;
    if (typeof View !== 'undefined') View.mark.post = id;
    box().hidden = false;
    UiSounds.play('pick');
    refresh();
  }
  function hide() {
    if (id === null) return;
    id = null;
    box().hidden = true;
    if (typeof View !== 'undefined') View.mark.post = null;
  }
  // the rows of what changes from one level to the next, only the figures both have and that differ
  function rows(p) {
    const a = postStats(p.kind, p.level, p.mastery), b = p.level < 3 ? postStats(p.kind, p.level + 1, null) : null;
    const names = [['damage', tr('Damage')], ['rate', tr('Hits a second')], ['hp', tr('Health')], ['range', tr('Reach in cells')], ['slow', tr('Zombies walk at')]];
    const num = (k, v) => (k === 'slow' ? I18N.num(Math.round(v * 100)) + ' %' : I18N.num(Math.round(v * 10) / 10));
    return names.filter(([k]) => typeof a[k] === 'number' && a[k] > 0 && isFinite(a[k]) && (b ? b[k] !== a[k] : k === 'damage' || k === 'hp')).slice(0, 3)
      .map(([k, n]) => '<tr><td>' + n + '</td><td>' + num(k, a[k]) + '</td>' + (b ? '<td class="arr">→</td><td class="up">' + num(k, b[k]) + '</td>' : '') + '</tr>').join('');
  }
  const price = (n) => NUT + '<b>' + n + '</b>';
  // a button to buy; when it is refused, its reason stands on it
  function buy(act, label, r, arg, cls = '') {
    const why = r.ok ? '' : tr(r.why, r.params);
    return '<button type="button" class="btn ' + (r.ok ? 'go' : 'shut') + ' ' + cls + '" data-do="' + act + '" data-spend' + (arg ? ' data-arg="' + arg + '"' : '') + '><span class="bl">' + label + '</span>' +
      (r.price ? '<span class="bp">' + price(r.price) + '</span>' : '') + (why ? '<small class="why">' + Dom.esc(why) + '</small>' : '') + '</button>';
  }
  function refresh() {
    const p = post();
    if (!p) { hide(); return; }
    const def = POSTS[p.kind] || {}, max = Progress.maxLevel(S.day), n = box();
    // with two masteries the card is wide and Sell stands in its head, to keep it low
    const two = p.level === 3 && !p.mastery && !!Progress.masteriesOpen(S.day) && !!(def.levels && def.levels.length);
    const sell = '<button type="button" class="btn soft sell' + (armed > 0 ? ' armed' : '') + '" data-do="sell" data-spend>' + (armed > 0 ? tr('Sure? Sell') : tr('Sell')) + ' <span class="bp"><b>+' + sellValue(p) + '</b>' + NUT + '</span></button>';
    let h = '<div class="pcHead">' + Dom.art(p.kind, 2.2) + '<div><b>' + tr(def.name) + '</b><span class="lvl">' + (p.mastery && def[p.mastery] ? tr(def[p.mastery].name) : Dom.stars(p.level)) + '</span></div>' + (two ? sell : '') +
      '<button type="button" class="btn x" data-do="close" title="' + tr('Close') + '" aria-label="' + tr('Close') + '">✖</button></div>';
    const levels = def.levels && def.levels.length;
    let body = '';
    if (p.kind === 'lantern' || !levels) body = '';
    else if (p.level < 3) {
      body = '<table>' + rows(p) + '</table>';
      if (p.level < max) body += buy('up', tr('Upgrade'), canUpgrade(p), '', 'wide');
      else body += '<p class="later">' + tr('Level {level}: from day {day}', { level: p.level + 1, day: levelDay(p.level + 1) }) + '</p>';
    } else if (!p.mastery) {
      if (Progress.masteriesOpen(S.day)) {
        body = '<div class="masters">' + ['a', 'b'].map((m) => { const r = canUpgrade(p, m); return '<div class="master"><b>' + tr(def[m].name) + '</b><p>' + tr(def[m].desc) + '</p>' + buy('up', tr('Take'), r, m) + '</div>'; }).join('') + '</div>';
      } else body = '<table>' + rows(p) + '</table><p class="later">' + tr('Masteries: from day {day}', { day: masteryDay() }) + '</p>';
    } else body = '<p class="mdesc">' + tr(def[p.mastery].desc) + '</p>';
    n.classList.toggle('two', two);
    wide = two;
    h += body + (two ? '' : sell);
    n.innerHTML = h;
    Dom.paint(n);
    n.querySelectorAll('[data-do]').forEach((b) => { b.onclick = () => { b.blur(); act(b.dataset.do, b.dataset.arg); }; });
    sig = signature(p);
    place(p);
  }
  // the first day a level or the masteries are open, asked from the rules and not typed in
  const levelDay = (l) => { for (let d = S.day; d <= 30; d++) if (Progress.maxLevel(d) >= l) return d; return 30; };
  const masteryDay = () => { for (let d = S.day; d <= 30; d++) if (Progress.masteriesOpen(d)) return d; return 30; };
  const signature = (p) => [p.level, p.mastery, sellValue(p), armed > 0, p.level < 3 ? canUpgrade(p).ok + ':' + shortOf(canUpgrade(p)) : ['a', 'b'].map((m) => shortOf(canUpgrade(p, m))).join()].join('|');
  const shortOf = (r) => (r.ok ? 0 : JSON.stringify(r.params || r.why));

  // beside the post: right of it, else left; inside the yard whatever happens
  function place(p) {
    const n = box(), f = Hud.field(), c = View.cellRect(p.lane, p.col), gap = 10, pad = 6;
    // a wide card in the middle of a narrow screen: as wide as the bigger side allows
    n.style.maxWidth = Math.max(f.x + f.w - pad - (c.x + c.w + gap), c.x - gap - (f.x + pad)) + 'px';
    const w = n.offsetWidth, h = n.offsetHeight;
    const inY = Util.clamp(c.y + c.h / 2 - h / 2, f.y + pad, Math.max(f.y + pad, f.y + f.h - h - pad));
    const y = inY;
    let x, side;
    if (c.x + c.w + gap + w <= f.x + f.w - pad) { x = c.x + c.w + gap; side = 'l'; }
    else { x = c.x - gap - w; side = 'r'; }
    n.style.left = Math.round(x) + 'px'; n.style.top = Math.round(y) + 'px';
    n.dataset.side = side;
    n.style.setProperty('--tip', Math.round(Util.clamp(c.y + c.h / 2 - y, 18, h - 18)) + 'px');
  }
  function act(what, arg) {
    const p = post();
    if (!p) return;
    if (what === 'close') { UiSounds.play('tap'); hide(); return; }
    if (what === 'up') { up(arg); return; }
    if (what === 'sell') {
      if (armed > 0) { if (armed < SELL_ARMED - SELL_PAUSE) { sellPost(p); hide(); } return; }
      armed = SELL_ARMED; UiSounds.play('tap'); refresh();
    }
  }
  function up(m) {
    const p = post();
    if (!p) return;
    if (p.level === 3 && !m) return;
    if (p.level < 3 && p.level >= Progress.maxLevel(S.day)) return;
    const r = upgradePost(p, m || undefined);
    if (Notify.why(r)) Hud.shakeParts();
    armed = 0;
    refresh();
  }
  const pace = () => (id !== null && wide && S && !S.result && S.phase !== 'ready' ? CARD_PACE : 1);
  GameEvents.on('dawn', hide);
  let clock = 0;
  function update() {
    if (id === null) return;
    const p = post();
    if (!p || S.phase === 'won' || S.phase === 'lost') { hide(); return; }
    const t = performance.now() / 1000, dt = clock ? Math.min(0.1, t - clock) : 0;
    clock = t;
    if (armed > 0 && (armed -= dt) <= 0) { armed = 0; }
    if (signature(p) !== sig) refresh();
  }
  return { show, hide, refresh, update, up, pace, place: () => { const p = post(); if (p) place(p); }, get openId() { return id; } };
})();
