'use strict';

// Kingdoms of Life — the mentor and the tutorial (spec/learning.md › Mentors, › Tutorial in chapter 1; docs/game-ui.md
// rules 5, 12, 14). The game's mentor is G.mentor (picked at random for each new game unless one is chosen in the
// menu: Settings `mentor`). Its hints (data/hints.js) come at the stages of the game:
//   - Mentor.say(id, params, go): a queued pop-up of its own (one window at a time) with the mentor's portrait and an
//     optional button that leads to the place of the act;
//   - Mentor.inline(id, params): a line with the portrait at the top of the window it belongs to (the battle's confirm
//     card, the week's pop-up, a Nest's Evolution, a settlement site, the result), never a second window.
// A hint shows in every new game and counts as seen (G.hints[id]) only after HINT_READ_MS on screen; a hint dismissed
// sooner comes again at the next check. All hints are switched off in the menu (Settings `hints`).
// Mentor.check() (after every day, at the start) gives the hints of time: the welcome on day 1, the capital's warning
// on day 3 (its biome vanishes), the survival check halfway to the catastrophe, the warnings 7 days and 1 day before.
// The tutorial: the next step not done yet (data/hints.js TUTORIAL, from glucose to the first settlement, then the
// count of biomes; session 9a) is a line under the HUD (#tutBar) that leads to its place, and its target is marked — a
// glowing button (the Blueprint Book, the Capital, End day) or a ring with an arrow on the map (render/adventure.js
// Render.mark). Its × skips the step (G.tutSkip). Used by game.js, ui/hud.js and the views.

const Mentor = (() => {
  const $ = (id) => document.getElementById(id);
  const on = () => Settings.get('hints') !== false;
  function id() { return (G && MENTORS[G.mentor] && G.mentor) || (MENTORS[Settings.get('mentor')] ? Settings.get('mentor') : MENTOR_IDS[0]); }
  function M() { return MENTORS[id()]; }
  // a random mentor for a new game, or the one chosen in the menu
  function pick() { const s = Settings.get('mentor'); return MENTORS[s] ? s : MENTOR_IDS[Math.floor(Math.random() * MENTOR_IDS.length)]; }

  // a portrait: a canvas drawn by faces() once it is in the page (ui/windows.js calls it for every window and pop-up)
  const face = (size, mid) => '<canvas class="pic face" data-mentor="' + (mid || id()) + '" width="' + size + '" height="' + size + '"></canvas>';
  function faces(root) {
    (root || document).querySelectorAll('canvas[data-mentor]').forEach((cv) => {
      const css = +cv.getAttribute('width'), d = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      cv.style.width = css + 'px'; cv.style.height = css + 'px'; cv.width = css * d; cv.height = css * d;
      const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
      Art.mentor(cv.dataset.mentor, c, css / 2, css / 2, css - 2);
    });
  }
  // the portrait, the mentor's name and the text
  function bubble(html, size) {
    return '<div class="mentor">' + face(size || 48) + '<div class="mText"><b>' + esc(tr(M().name)) + '</b>' + html + '</div></div>';
  }

  // the params every hint may use, from the data (docs/game-ui.md rule 7)
  function params(extra) {
    const cat = chapterData().cat, cap = capital(), sc = survivalCount();
    return Object.assign({ cat: tr(cat.name).toLowerCase(), biome: Txt.biome(biomeAt(cap.x, cap.y)), n: daysLeft(), will: sc.will, k: sc.needed }, extra || {});
  }
  function text(hid, extra) { return tr(HINTS[hid].text, params(extra)); }

  // ── a hint of its own: a queued pop-up ──
  const pending = new Set();
  function say(hid, extra, go) {
    if (!G || !on() || G.hints[hid] || pending.has(hid)) return false;
    const H = HINTS[hid];
    let shownAt = 0;
    pending.add(hid);
    const greet = hid === 'welcome' ? '<p>' + esc(tr(M().greeting)) + '</p>' : '';
    UI.queue({
      id: 'hint:' + hid,
      html: bubble(greet + '<p>' + text(hid, extra) + '</p>'),
      btns: go && H.btn ? '<button class="btn go" data-act="go">' + tr(H.btn) + ' →</button>' : '',
      actions: { go: () => go() },
      onShow: () => { shownAt = performance.now(); },
      onHide: (keep) => {
        if (keep) return;
        pending.delete(hid);
        if (G && performance.now() - shownAt >= HINT_READ_MS) { G.hints[hid] = true; Save.save(); }
      }
    });
    return true;
  }

  // ── a hint inside a window: seen after HINT_READ_MS while it is on screen ──
  const watched = {};
  let timer = 0;
  function inline(hid, extra) {
    if (!G || !on() || G.hints[hid]) return '';
    if (!(hid in watched)) watched[hid] = 0;
    if (!timer) timer = setInterval(tick, 250);
    return '<div class="mentorLine" data-hint="' + hid + '">' + bubble('<p>' + text(hid, extra) + '</p>', 40) + '</div>';
  }
  function tick() {
    for (const hid in watched) {
      const el = document.querySelector('[data-hint="' + hid + '"]');
      if (!el || !el.offsetParent) continue;
      watched[hid] += 250;
      if (watched[hid] >= HINT_READ_MS && G) { G.hints[hid] = true; delete watched[hid]; }
    }
    if (!Object.keys(watched).length) { clearInterval(timer); timer = 0; }
  }
  // the mentor's own line about the catastrophe (the catastrophe screen; not a stage hint, shown while hints are on)
  function catLine() { return on() ? '<div class="mentorLine">' + bubble('<p>' + esc(tr(M().catLine)) + '</p>', 40) + '</div>' : ''; }

  // ── the hints of time: after every day and at the start ──
  function check() {
    if (!G || G.result || G.battle || !on()) return;
    const cap = capital(), ch = chapterData(), left = daysLeft(), sc = survivalCount();
    if (G.day === 1 && !G.bp.assembled.includes('glucose')) say('welcome', {}, () => UI.open('blueprint', { mol: 'glucose' }));
    if (G.day >= 3 && threatOf(biomeAt(cap.x, cap.y)) === 'red' && left > CAT_WARN_DAYS[0]) say('capital', {}, () => UI.open('threat'));
    const mid = ch.cat.days[G.difficulty] * (1 - CAT_MID_SHARE);
    if (left <= mid && left > CAT_WARN_DAYS[0] && sc.will < sc.needed) say('midCheck', {}, () => UI.open('survival'));
    if (left <= CAT_WARN_DAYS[0] && left > CAT_WARN_DAYS[1]) say('catWarn7', {}, () => UI.open('survival'));
    if (left <= CAT_WARN_DAYS[1]) say('catWarn1', {}, () => UI.open('survival'));
    mistakes(cap);
  }
  // the mistakes that cost a chapter (session 8b, tools/mistakes-check.js), each said once when it is seen:
  //   - a building blueprint picked up, its atoms there, still not assembled two days later;
  //   - the Colony Centre still at level 1 in week 2 (the carbon of every building);
  //   - the Sugar down to twice the Algae Garden's price with no garden yet (sim/colony.js sugarFloor keeps the price itself).
  function mistakes(cap) {
    for (const mol of G.bp.known) {
      const M = MOLECULES[mol];
      if (M.kind !== 'building' || G.bp.assembled.includes(mol) || !canAssemble(mol).ok) continue;
      if (!G.bpSeen) G.bpSeen = {};   // (a save from before session 8b)
      if (!G.bpSeen[mol]) G.bpSeen[mol] = G.day;
      if (G.day - G.bpSeen[mol] >= 2 && mol !== 'glucose') { say('assembleBp', { mol: Txt.mol(mol), b: Txt.building(M.opens) }, () => UI.open('blueprint', { mol })); break; }
    }
    const cr = canBuild(cap, 'centre');
    if (G.day >= 2 * DAYS_PER_WEEK && (cap.b.centre || 1) < 2 && cr.ok) say('centre', {}, () => ColonyUI.go({ kind: 'build', key: 'centre' }));
    const fl = sugarFloor();
    if (fl && G.stock.sugar <= 2 * fl && G.day > 1) say('sugarFloor', { n: fmtNum(G.stock.sugar) }, () => ColonyUI.go({ kind: 'build', key: 'garden' }));
  }
  // a night with a building short of atoms: the first time, the mentor says where atoms come from
  function shortage(s0) {
    if (!s0) return;
    say('firstShortage', { b: Txt.building(s0.key), atoms: s0.atoms.map((a) => Txt.atom(a)).join(' ') }, s0.way && s0.way.go ? () => ColonyUI.go(s0.way.go) : null);
  }

  // ── the tutorial: the next step and its place ──
  // (session 9a: the line goes on past the Protein Factory to the first settlement, read from the real state, not the
  // day; a step can be skipped with its ×; once a settlement stands, one last line counts the biomes to settle)
  const srcLime = () => objectById('srcLime');
  const ownedN = () => G.objects.some((o) => o.t === 'source' && o.owner === 'player' && SOURCE_KINDS[o.kind] && SOURCE_KINDS[o.kind].atom === 'N');
  const settled = () => G.colonies.some((c) => !c.capital);
  // the first settlement's plan: the free site nearest to the capital in a biome that stays and has no life yet, and
  // the lowest Nest of the capital whose creature can live there now and after the catastrophe → { site, tier, u, v,
  // biome, army, garrison } (how many of them the Leader and the capital's garrison have) or null
  const settlers = () => {
    const cap = capital(), have = survivingBiomes();
    const sites = G.objects.filter((o) => o.t === 'site' && !colonyAt(o.x, o.y))
      .sort((p, q) => Math.max(Math.abs(p.x - cap.x), Math.abs(p.y - cap.y)) - Math.max(Math.abs(q.x - cap.x), Math.abs(q.y - cap.y)));
    for (const site of sites) {
      const b = biomeAt(site.x, site.y);
      if (condAfter(b) === null || have.includes(b)) continue;
      for (let t = 1; t <= 5; t++) {
        if (!cap.b['nest' + t]) continue;
        const hit = nestUnits(t).find((x) => canLive(x.u, x.v, BIOMES[b].cond) && canLive(x.u, x.v, condAfter(b)));
        if (!hit) continue;
        const cnt = (army) => army.filter((x) => x.u === hit.u && (x.v || null) === (hit.v || null)).reduce((n, x) => n + x.n, 0);
        return { site, biome: b, tier: t, u: hit.u, v: hit.v, army: cnt(selLeader().army), garrison: cnt(cap.garrison) };
      }
    }
    return null;
  };
  const envOpen = () => Object.keys(G.evo || {}).some((t) => G.evo[t] && G.evo[t].env);
  const DONE = {
    glucose: () => G.bp.assembled.includes('glucose'),
    garden: () => !!capital().b.garden,
    lime: () => !srcLime() || srcLime().owner === 'player',
    glycine: () => G.bp.known.includes('glycine'),
    asmGlycine: () => G.bp.assembled.includes('glycine'),
    protein: () => !!capital().b.protein,
    nitrogen: () => ownedN() || settled(),
    dnaBp: () => G.bp.known.includes('nucleotide') || settled(),
    asmDna: () => G.bp.assembled.includes('nucleotide') || settled(),
    genes: () => !!capital().b.genes || settled(),
    evolve: () => !envNeeded() || envOpen() || settled(),
    hire: () => { const s = settlers(); return !s || s.army + s.garrison >= SETTLE_MIN || settled(); },
    settle: () => settled(),
    more: () => { const sc = survivalCount(); return sc.will >= sc.needed; },
    // session 11b: chapter 2 (data/hints.js TUTORIAL_CH2)
    incubator: () => !!capital().b.incubator || G.leaders.length >= 2,
    leader2: () => G.leaders.length >= 2
  };
  function tutStep() {
    if (!G || !on() || G.result || G.battle || G.after || G.chapter > 2) return null;
    const skip = G.tutSkip || {}, done = G.tutDone || (G.tutDone = {});
    // a step once done stays done (a source a hunter took back does not bring the line back to it); once a settlement
    // stands only the count of biomes is left
    const list = G.chapter === 2 ? TUTORIAL_CH2 : settled() ? TUTORIAL.filter((st) => st.id === 'more') : TUTORIAL;
    for (const st of list) {
      if (skip[st.id] || done[st.id]) continue;
      if (DONE[st.id]()) { if (st.id !== 'more') done[st.id] = true; continue; }
      return st;
    }
    return null;
  }
  function skip() {
    const st = tutStep();
    if (!st) return;
    (G.tutSkip = G.tutSkip || {})[st.id] = true;
    Save.save(); updateTut(); Render.dirty();
  }
  const tileOf = (o) => (o ? { x: o.x, y: o.y } : null);
  // where a step points and what its line does → { text, dom | tile, go }; a step that builds or hires glows the
  // Capital button and opens the town on the building's card (never a path to the capital)
  function target(st) {
    const l = selLeader(), cap = capital();
    const endDay = { text: tr('No move points left: press End day'), dom: '#endDay', go: () => Play.endDay() };
    const walk = (obj, text) => {
      if (!obj) return { text: text || tr(st.text), go: () => UI.open('threat') };
      if (l.mp < 1) return endDay;
      return { text: text || tr(st.text), tile: tileOf(guardOf(obj) || obj), go: () => { UI.open('object', { obj }); } };
    };
    const asm = (mol) => ({ text: tr(st.text), dom: '#bpBtn', go: () => (canAssemble(mol).ok ? UI.open('blueprint', { mol }) : UI.open('book')) });
    const town = (text, go) => ({ text, dom: '#townBtn', go });
    const build = (key) => {
      const r = canBuild(cap, key);
      if (!r.ok && cap.builtDay === G.day) return { text: tr('One building a day: press End day'), dom: '#endDay', go: () => Play.endDay() };
      return town(tr(st.text), () => ColonyUI.go({ kind: 'build', key }));
    };
    if (st.id === 'incubator') return build('incubator');
    if (st.id === 'leader2') return town(tr(st.text), () => ColonyUI.go({ kind: 'build', key: 'incubator' }));
    if (st.id === 'glucose') return asm('glucose');
    if (st.id === 'garden') return build('garden');
    if (st.id === 'lime') return walk(srcLime());
    if (st.id === 'glycine') return walk(objectById('bpGlycine'));
    if (st.id === 'asmGlycine') return asm('glycine');
    if (st.id === 'protein') return build('protein');
    if (st.id === 'nitrogen') return walk(objectById('srcUp') || objectById('srcNitro'));
    if (st.id === 'dnaBp') return walk(objectById('bpDna'));
    if (st.id === 'asmDna') return asm('nucleotide');
    if (st.id === 'genes') return build('genes');
    if (st.id === 'evolve') {
      const need = envNeeded();
      return town(tr(st.text, { unit: Txt.stack({ u: need.u, v: 'env' }) }), () => UI.open('evolve', { tier: need.tier, back: { name: 'colony', data: { col: cap } } }));
    }
    if (st.id === 'hire') {
      const s = settlers();
      return town(tr(st.text, { n: SETTLE_MIN, unit: Txt.stack({ u: s.u, v: s.v }) }), () => ColonyUI.go({ kind: 'build', key: 'nest' + s.tier }));
    }
    if (st.id === 'settle') {
      const s = settlers(), site = s && s.site;
      // the settlers wait in the capital's garrison: the Leader takes them first
      if (s && s.army < SETTLE_MIN && s.army + s.garrison >= SETTLE_MIN) {
        if (l.x === cap.x && l.y === cap.y) return town(tr('Take the settlers into the Leader\'s army'), () => UI.open('colony', { col: cap }));
        return walk(cap, tr('Swim home: the settlers wait in the capital'));
      }
      if (site && l.x === site.x && l.y === site.y) return { text: tr('Start the settlement here'), tile: tileOf(site), go: () => UI.open('object', { obj: site }) };
      return walk(site, tr(st.text, { biome: Txt.biome(site ? biomeAt(site.x, site.y) : s ? s.biome : 'equator') }));
    }
    const sc = survivalCount();
    return { text: tr(st.text, { k: sc.needed, will: sc.will }), go: () => UI.open('survival') };
  }
  let tutGo = null;
  function updateTut() {
    const bar = $('tutBar');
    if (!bar) return;
    document.querySelectorAll('.tutGlow').forEach((e) => e.classList.remove('tutGlow'));
    const st = !$('hud').hidden ? tutStep() : null;
    if (!st) { bar.hidden = true; tutGo = null; if (Render.mark) Render.mark = null; return; }
    const t = target(st);
    tutGo = t.go;
    bar.innerHTML = face(30) + '<span>' + t.text + '</span><span class="toGo">→</span><span class="tutSkip" title="' + esc(tr('Skip this step')) + '">×</span>';
    faces(bar);
    bar.hidden = false;
    if (t.dom) { const el = document.querySelector(t.dom); if (el) el.classList.add('tutGlow'); Render.mark = null; } else Render.mark = t.tile || null;
  }
  function init() { const bar = $('tutBar'); if (bar) bar.addEventListener('click', (e) => { if (e.target.closest('.tutSkip')) skip(); else if (tutGo) tutGo(); }); }

  // the tutorial's line now → { step, text, dom | tile, go } or null (tools/newbie-check.js)
  function tutTarget() { const st = tutStep(); return st ? Object.assign({ step: st.id }, target(st)) : null; }
  return { id, pick, faces, face, say, inline, catLine, check, shortage, bubble, updateTut, init, tutStep, tutTarget, skip, plan: () => settlers(), get on() { return on(); } };
})();
