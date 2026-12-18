'use strict';

// Lift Logic — the results of a run: the stars with every condition ✓ / ✗ and its number, "New best!", the
// numbers next to the Engineer's record (the reference solution on the same day), a bar per passenger's wait
// (the gave-ups red; a tap shows that moment), up to three Inspector notes with "Show me", one or two comic
// lines, the Museum card won, the difficulty, and Next / Edit / Retry / Buildings. After an exam's pass the
// building's newspaper. Used by ui/runbar.js.

const Results = (() => {
  const $ = (id) => document.getElementById(id);
  const records = {};
  let last = null;

  // the engineer's numbers on this mission and difficulty (the reference solution's run)
  function engineer(m, d) {
    const key = m.id + '/' + d;
    if (records[key] === undefined) {
      records[key] = null;
      if (SOLUTIONS[m.id]) {
        try { const res = simulate(m, Prog.parse(SOLUTIONS[m.id]), d); records[key] = Object.assign({ stars: res.judged.stars }, res.stats); } catch (e) { records[key] = null; }
      }
    }
    return records[key];
  }

  function show(r, opts) {
    const m = r.mission, d = r.difficulty;
    const judged = Stars.judge(r);
    let stars = judged.stars;
    const capped = stars === 3 && Hints.capped(r.program);
    if (capped) stars = 2;
    const st = judged.stats;
    const eng = engineer(m, d);
    const medal = !!eng && judged.pass && (st.avgWait < eng.avgWait - 0.05 || st.energy < eng.energy);
    const saved = opts.cheated ? { better: false } : Progress.record(m, d, stars, { cheated: opts.cheated, medal });
    if (!judged.pass) Hints.failed();
    last = { r, stars, pass: judged.pass };

    $('resultTitle').textContent = judged.pass ? (stars === 3 ? tr('Perfect!') : tr('Mission passed!')) : tr('Not yet…');
    $('resultStars').innerHTML = [0, 1, 2].map((i) => '<span class="star' + (i < stars ? ' on' : '') + '" style="animation-delay:' + (0.25 + i * 0.3) + 's">★</span>').join('');
    $('resultBest').hidden = !saved.better || stars === 0;
    // a failed run: the higher stars cannot count, so their lines are grey with a dash, never a green ✓
    const off = (i) => !judged.pass && i > 0;
    $('resultLines').innerHTML = judged.lines.map((l, i) => '<div class="sline ' + (off(i) ? 'off' : l.ok ? 'ok' : 'no') + '"><span class="mark">' + (off(i) ? '–' : l.ok ? '✓' : '✗') + '</span><span>' +
      l.parts.map((p) => escapeHtml(tr(p.key, p.params)) + ' <b>' + escapeHtml(p.value) + '</b>').join(' + ') + '</span><span class="snum">' + '★'.repeat(i + 1) + '</span></div>').join('');

    // the numbers and the engineer's
    const row = (label, mine, theirs) => '<tr><td>' + label + '</td><td><b>' + mine + '</b></td><td>' + (theirs === undefined ? '' : theirs) + '</td></tr>';
    // the engineer's stars too: on Hard even the engineer's program may not get ★★★
    $('resultTable').innerHTML = '<tr><th></th><th>' + tr('You') + '</th><th>' + (eng ? tr('Engineer') : '') + '</th></tr>' +
      row(tr('Stars'), stars + ' ★', eng ? eng.stars + ' ★' : undefined) +
      row(tr('Delivered'), st.delivered + '\u00a0/\u00a0' + st.total, eng ? eng.delivered + '\u00a0/\u00a0' + eng.total : undefined) +
      row(tr('Average wait'), fmtSec(st.avgWait), eng ? fmtSec(eng.avgWait) : undefined) +
      row(tr('Longest wait'), fmtSec(st.maxWait), eng ? fmtSec(eng.maxWait) : undefined) +
      row(tr('Energy'), st.energy + ' ⚡', eng ? eng.energy + ' ⚡' : undefined) +
      row(tr('Blocks'), String(st.blocks), eng ? String(eng.blocks) : undefined) +
      (st.gaveUp ? row(tr('Gave up'), String(st.gaveUp)) : '') +
      (st.furious ? row(tr('Furious'), '😠 ' + st.furious) : '') +
      (medal ? '<tr><td colspan="3" class="medal">' + tr('🏅 You beat the engineer!') + '</td></tr>' : '');

    chart(st);
    notes(r);
    const jokes = opts.cheated || r.stopped ? [] : Jokes.forRun(r, stars, judged.pass);
    $('resultJokes').innerHTML = jokes.map((j) => '<p><span class="jicon">' + j.icon + '</span><i>' + escapeHtml(quote(j.text)) + '</i>' + (j.name ? ' <span class="jwho">— ' + escapeHtml(j.name) + '</span>' : '') + '</p>').join('');
    $('resultCard').innerHTML = (saved.card ? museumCard(saved.card, true) : '') + (judged.pass && !MISSIONS[MISSIONS.indexOf(m) + 1] ? endCard(m) : '');
    $('resultCheat').hidden = !opts.cheated;
    $('resultHint').hidden = !capped;
    const next = nextMission(m);
    $('nextBtn').hidden = !judged.pass || !next;
    $('nextBtn').classList.toggle('default', judged.pass && !!next);
    $('editBtn').classList.toggle('default', !judged.pass);
    // after the last mission there is no Next: the map is the way on
    $('resultMapBtn').classList.toggle('default', judged.pass && !next);
    $('resultMapBtn').classList.toggle('secondary', !(judged.pass && !next));
    // a toast of the editor ("needs an event block…") does not stay over the results
    Hud.hideToast();
    Screens.show('result');
    if (judged.pass) { Sfx.pass(); for (let i = 0; i < stars; i++) setTimeout(() => Sfx.star(i), 300 + i * 300); } else Sfx.fail();
    if (judged.pass && m.kind === 'exam' && !opts.cheated) { fireworks.start(); }
    // the newspaper after an exam's first pass
    if (judged.pass && m.kind === 'exam' && !opts.cheated && !Progress.hasPaper(m.id)) {
      Progress.addPaper(m.id, true);
      setTimeout(() => { if (Screens.current === 'result') { $('paper').innerHTML = Jokes.paper(r); Jokes.photo($('paper').querySelector('canvas'), r); Screens.show('paper'); } }, 2600);
    }
  }

  function nextMission(m) {
    const i = MISSIONS.indexOf(m);
    const n = MISSIONS[i + 1];
    return n && Progress.missionOpen(n) ? n : null;
  }

  // a bar per person: the wait; red for those who gave up; a tap shows that moment
  function chart(st) {
    const el = $('resultChart');
    const ws = st.waits;
    if (!ws.length) { el.innerHTML = ''; return; }
    const max = Math.max(10, ...ws.map((w) => w.wait));
    el.innerHTML = '<div class="bars">' + ws.map((w, k) => '<span class="bar' + (w.state === 'gaveup' || w.furious ? ' bad' : '') + '" data-k="' + k + '" style="height:' +
      Math.max(4, Math.round(100 * w.wait / max)) + '%" title="' + escapeHtml(tr(w.name) + ': ' + fmtSec(w.wait)) + '"></span>').join('') + '</div>' +
      '<p class="fine">' + tr('Each bar is one person\'s wait. Tap a bar to see that moment.') + '</p>';
    el.querySelectorAll('.bar').forEach((b) => b.addEventListener('click', () => {
      const w = ws[+b.dataset.k];
      Runner.showMe(w.t0 + Math.min(w.wait, 20));
    }));
  }

  function notes(r) {
    const d = r.difficulty;
    const list = r.stopped ? [] : Inspector.notes(r);
    $('resultNotes').innerHTML = list.length ? '<p class="label">' + tr('The Inspector') + '</p>' + list.map((n, k) => {
      const params = Object.assign({}, n.params);
      if (n.params.name) params.name = tr(n.params.name);
      if (n.params.msg) params.msg = tr(n.params.msg, n.params.msgParams);
      if (n.params.star) params.star = tr(n.params.star, n.params.starParams);
      let extra = '';
      if (d !== 'hard' && n.tip) extra += '<div class="tip">' + escapeHtml(tr(n.tip, params)) + '</div>';
      if (d === 'easy' && n.block && BLOCK[n.block]) extra += '<div class="tip">' + tr('Try the block:') + ' <span class="miniBlock k-' + BLOCK[n.block].cat + '">' + escapeHtml(tr(BLOCK[n.block].text).replace(/%\d/g, '…')) + '</span></div>';
      return '<div class="note"><span>🔍</span><div>' + escapeHtml(tr(n.key, params)) + extra + '</div>' +
        (n.t !== null && n.t !== undefined ? '<button class="btn small" data-show="' + k + '">' + tr('Show me') + '</button>' : '') + '</div>';
    }).join('') : '';
    $('resultNotes').querySelectorAll('[data-show]').forEach((b) => b.addEventListener('click', () => Runner.showMe(list[+b.dataset.show].t)));
  }

  // the last mission that is built: the story goes on later
  function endCard(m) {
    const b = BUILDINGS.find((x) => x.chapter === m.chapter + 1);
    return '<div class="mcard won"><div class="mIcon">🚧</div><div><p class="label">' + tr('To be continued…') + '</p><b>' +
      escapeHtml(b ? tr('Next: {b}. It is still being built.', { b: tr(b.name) }) : tr('You have played every mission there is.')) + '</b><p>' +
      escapeHtml(tr('Until then: try for ★★★ in every mission, on every difficulty, and beat the engineer for a 🏅.')) + '</p></div></div>';
  }

  function museumCard(id, won) {
    const f = FACTS[id];
    if (!f) return '';
    return '<div class="mcard' + (won ? ' won' : '') + '"><div class="mIcon">' + f.icon + '</div><div><p class="label">' + (won ? tr('New card in the Lift Museum!') : '') + '</p><b>' +
      escapeHtml(tr(f.title)) + '</b><p>' + escapeHtml(tr(f.text)) + '</p></div></div>';
  }

  return { show, engineer, museumCard, get last() { return last; } };
})();
