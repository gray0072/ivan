'use strict';

// School Defence — the one way in for everything that is announced (docs/game-ui.md rules 11 and 12): banners, refusals
// and hints. Nothing of it hides a lane that zombies walk in: in a day the news stand in the strip at the top, in the place of
// the wave bar; a hint and a refusal in the free middle of the bottom bar, or, when the cards fill it, in the strip too. Only
// the great moments (BIG) get a big banner over the yard, and only while nobody walks under it: it jumps into the strip as
// soon as somebody does. A big banner waits for the one before it (a boss waits for bosses only); the same line again is counted, not repeated; a refusal answers a
// tap, so it comes at once and replaces the refusal before it. Hints wait until no dialog is open and nothing else is
// said, and count as seen only after they were on the screen for HINT_READ seconds.
//
//   Notify.banner(text, { kind: 'wave' | 'last' | 'boss' | 'good' | 'end' | 'bad' | 'alarm' | 'cure' | 'cheat', sub, art, key, small, rare })    texts already translated;
//        small: in the strip from the start; rare: once in RARE s at most, and short from the second time on
//   Notify.refuse(text)
//   Notify.hint({ id, text, art, stay })          shown once in a campaign (progress.hints[id]); stay: until it is done
//   Notify.dropHint(id)                            what it asks for was done already

const Notify = (() => {
  const SHOW = 1.9, ALARM = 3.2, GAP = 0.35, REFUSE_SHOW = 1.8, HINT_READ = 2.5, HINT_MAX = 14, STALE = 6;      // seconds
  const BIG = ['last', 'boss', 'cure', 'end'], LOOK = 0.1;      // s between two looks at who walks under a big banner
  const ROOM = 14, WIDEST = 34;                                 // rem: the bar's middle is wide enough for a sentence from here on; a box is no wider
  const LETTERS = [1.05, 0.95, 0.88, 0.8, 0.73, 0.68];          // rem: the biggest that fits is taken
  // news that comes again and again in a bad moment: the red lane, the broken heart and the hearts say it, too
  const RARE = 9, BRIEF = 1.1;                                  // s: said once in so long at most; from the second time on it is short
  let rare = {}, said = {};
  let look = 0;
  let queue = [], now = null, left = 0, gap = 0;
  let refuseLeft = 0;
  let hints = [], hint = null, hintT = 0;

  const box = () => Dom.$('banner');

  // ---------- the places ----------
  const inDay = () => typeof S !== 'undefined' && !!S && !Dom.$('hud').hidden;
  // where a sentence can stand in a day: { x, y, w, h, bar }
  function home() {
    const r = Bar.room(), rem = Dom.rem();
    if (r && r.w >= ROOM * rem) { const w = Math.min(r.w, WIDEST * rem); return { x: r.x + (r.w - w) / 2, y: r.y, w, h: r.h, bar: true }; }
    return Hud.strip();
  }
  // puts a box into a place and makes its letters as big as they can be; null: back to where styles.css has it
  function put(n, r) {
    n.classList.toggle('home', !!r);
    const st = n.style;
    if (!r) { st.left = st.top = st.width = st.height = st.fontSize = ''; return; }
    st.left = Math.round(r.x) + 'px'; st.top = Math.round(r.y) + 'px'; st.width = Math.round(r.w) + 'px'; st.height = Math.round(r.h) + 'px';
    const x = n.querySelector('.x');      // the button may be higher than its box
    if (x) x.hidden = true;
    for (const size of LETTERS) { st.fontSize = size + 'rem'; if (n.scrollHeight <= n.clientHeight + 1 && n.scrollWidth <= n.clientWidth + 1) break; }
    if (x) x.hidden = false;
  }
  // somebody walks in an open lane that a box over the yard would hide
  function under(n) {
    const r = n.getBoundingClientRect(), g = View.geo, top = n.offsetTop, low = top + r.height + 6;
    return S.zombies.some((z) => {
      if (zombieOut(z) || z.x > COLS + 0.4) return false;
      const c = View.cellRect(z.lane, 0), b = View.headPx(z);
      return Math.min(c.y, b.y - b.tall) < low && c.y + g.ch * (z.flags.wide ? 2 : 1) > top;
    });
  }
  function banner(text, o = {}) {
    const key = o.key || text;
    if (o.rare) {
      const t = View.clock, before = t - (rare[key] === undefined ? -99 : rare[key]);
      if (before < RARE && !(now && now.key === key)) return;
      if (!(now && now.key === key)) rare[key] = t;
    }
    if (now && now.key === key) { now.count++; draw(); if (!o.rare) left = Math.max(left, 1); return; }
    // a boss does not wait for good news to be read, at the door least of all
    if (o.kind === 'boss' || o.kind === 'alarm') {
      queue = queue.filter((q) => q.kind === 'boss');
      if (now && !BIG.includes(now.kind)) { now = null; gap = 0; }
    }
    const same = queue.find((q) => q.key === key);
    if (same) { same.count++; same.text = text; return; }
    queue.push({ text, key, count: 1, kind: o.kind || '', sub: o.sub || '', art: o.art || '', small: !!o.small, brief: !!o.rare && !!said[key], age: 0 });
    said[key] = true;
    if (queue.length > 4) queue.splice(queue.findIndex((q) => !BIG.includes(q.kind)), 1);
  }
  function draw() {
    const n = box();
    const write = (art) => {
      n.innerHTML = (now.art ? Dom.art(now.art, art) : '') + '<span><b>' + now.text + (now.count > 1 ? ' × ' + now.count : '') + '</b>' + (now.sub ? '<small>' + now.sub + '</small>' : '') + '</span>';
      Dom.paint(n);
    };
    n.className = 'banner on ' + now.kind;
    put(n, null);
    write(2.6);
    if (!inDay() || (BIG.includes(now.kind) && !now.small && !under(n))) return;
    now.small = true;
    write(2);
    put(n, Hud.strip());
  }
  function refuse(text) {
    const n = Dom.$('refusal');
    n.textContent = text;
    n.classList.remove('on'); put(n, inDay() ? home() : null); void n.offsetWidth; n.classList.add('on');
    refuseLeft = REFUSE_SHOW;
    UiSounds.play('refuse');
  }
  // a refusal of the rules { ok: false, why, params }: true when it was one
  function why(r) { if (!r || r.ok) return false; if (r.why) refuse(tr(r.why, r.params)); return true; }

  function addHint(h) {
    const p = Prefs.progress;
    if (p.hintsOff || p.hints[h.id] || (hint && hint.id === h.id) || hints.some((x) => x.id === h.id)) return;
    hints.push(h);
  }
  function closeHint(read) {
    if (!hint) return;
    const h = hint;
    hint = null;
    Dom.$('hint').hidden = true;
    if (read) { Prefs.progress.hints[h.id] = true; Prefs.save(); }
  }
  function dropHint(id) {
    hints = hints.filter((h) => h.id !== id);
    if (hint && hint.id === id) closeHint(true); else { Prefs.progress.hints[id] = true; Prefs.save(); }
  }
  function showHint(h) {
    hint = h; hintT = 0;
    const n = Dom.$('hint');
    // the whole box is its button: a tap anywhere on it puts it away
    n.innerHTML = (h.art ? Dom.art(h.art, inDay() ? 1.8 : 2.2) : '') + '<p>' + h.text + '</p><button type="button" class="x" title="' + tr('Close') + '" aria-label="' + tr('Close') + '">✖</button>';
    n.hidden = false;
    n.querySelector('button').onclick = () => { UiSounds.play('tap'); closeHint(true); };
    Dom.paint(n);
    hintAt = '';
    placeHint();
  }
  // the belt grows, the phone turns: the hint finds its place again
  let hintAt = '';
  function placeHint() {
    if (!hint) return;
    const r = inDay() ? home() : null, key = r ? [r.x, r.y, r.w, r.h].map(Math.round).join() : 'none';
    if (key === hintAt) return;
    hintAt = key;
    put(Dom.$('hint'), r);
  }
  // every frame, in real seconds; quiet: a dialog is over the yard, nothing new appears
  function tick(dt, quiet) {
    if (refuseLeft > 0 && (refuseLeft -= dt) <= 0) Dom.$('refusal').classList.remove('on');
    if ((look -= dt) <= 0) {
      look = LOOK;
      if (now && !now.small && inDay() && BIG.includes(now.kind) && under(box())) draw();
      placeHint();
    }
    if (now) {
      left -= dt;
      if (left <= 0) { box().className = 'banner'; now = null; gap = GAP; }
    } else if (gap > 0) gap -= dt;
    for (const q of queue) q.age += dt;
    queue = queue.filter((q) => q.age < STALE || BIG.includes(q.kind));
    if (!now && gap <= 0 && queue.length && !quiet) { now = queue.shift(); left = now.brief ? BRIEF : now.kind === 'alarm' ? ALARM : BIG.includes(now.kind) ? SHOW + 0.7 : SHOW; draw(); }
    if (hint) { if (!quiet) hintT += dt; if (hintT > HINT_MAX && !hint.stay) closeHint(true); Dom.$('hint').classList.toggle('under', quiet || PostCard.openId !== null); }
    else if (hints.length && !quiet && (!now || hints[0].stay)) showHint(hints.shift());
  }
  // a day ended or was left: what was not said yet is dropped, a hint that was read counts
  function clear() {
    queue = []; now = null; left = 0; gap = 0; hints = [];
    box().className = 'banner';
    Dom.$('refusal').classList.remove('on'); refuseLeft = 0;
    closeHint(!!hint && !hint.stay && hintT > HINT_READ);
  }
  GameEvents.on('dayStart', () => { rare = {}; said = {}; });
  return { banner, refuse, why, hint: addHint, dropHint, tick, clear, get busy() { return !!(now || hint); }, get hintId() { return hint ? hint.id : null; } };
})();
