'use strict';

// School Defence — the one way in for everything that is announced (docs/game-ui.md rules 11 and 12): banners, refusals
// and hints. A big banner waits for the one before it (a boss waits for bosses only); the same line again is counted, not repeated; a refusal answers a
// tap, so it comes at once and replaces the refusal before it. Hints wait until no dialog is open and nothing else is
// said, and count as seen only after they were on the screen for HINT_READ seconds.
//
//   Notify.banner(text, { kind: 'wave' | 'last' | 'boss' | 'good' | 'bad' | 'cure' | 'cheat', sub, art, key })    texts already translated
//   Notify.refuse(text)
//   Notify.hint({ id, text, art, stay })          shown once in a campaign (progress.hints[id]); stay: until it is done
//   Notify.dropHint(id)                            what it asks for was done already

const Notify = (() => {
  const SHOW = 1.9, GAP = 0.35, REFUSE_SHOW = 1.8, HINT_READ = 2.5, HINT_MAX = 14, STALE = 6;      // seconds
  let queue = [], now = null, left = 0, gap = 0;
  let refuseLeft = 0;
  let hints = [], hint = null, hintT = 0;

  const box = () => Dom.$('banner');
  function banner(text, o = {}) {
    const key = o.key || text;
    if (now && now.key === key) { now.count++; draw(); left = Math.max(left, 1); return; }
    // a boss does not wait for good news to be read
    if (o.kind === 'boss') {
      queue = queue.filter((q) => q.kind === 'boss');
      if (now && !['boss', 'last', 'cure'].includes(now.kind)) { now = null; gap = 0; }
    }
    const same = queue.find((q) => q.key === key);
    if (same) { same.count++; same.text = text; return; }
    queue.push({ text, key, count: 1, kind: o.kind || '', sub: o.sub || '', art: o.art || '', age: 0 });
    if (queue.length > 4) queue.splice(queue.findIndex((q) => !['boss', 'last'].includes(q.kind)), 1);
  }
  function draw() {
    const n = box();
    n.className = 'banner on ' + now.kind;
    n.innerHTML = (now.art ? Dom.art(now.art, 2.6) : '') + '<span><b>' + now.text + (now.count > 1 ? ' × ' + now.count : '') + '</b>' + (now.sub ? '<small>' + now.sub + '</small>' : '') + '</span>';
    Dom.paint(n);
  }
  function refuse(text) {
    const n = Dom.$('refusal');
    n.textContent = text;
    n.classList.remove('on'); void n.offsetWidth; n.classList.add('on');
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
    n.innerHTML = (h.art ? Dom.art(h.art, 2.4) : '') + '<p>' + h.text + '</p><button type="button" class="btn x" title="' + tr('Close') + '" aria-label="' + tr('Close') + '">✖</button>';
    n.hidden = false;
    n.querySelector('button').onclick = () => { UiSounds.play('tap'); closeHint(true); };
    Dom.paint(n);
  }
  // every frame, in real seconds; quiet: a dialog is over the yard, nothing new appears
  function tick(dt, quiet) {
    if (refuseLeft > 0 && (refuseLeft -= dt) <= 0) Dom.$('refusal').classList.remove('on');
    if (now) {
      left -= dt;
      if (left <= 0) { box().className = 'banner'; now = null; gap = GAP; }
    } else if (gap > 0) gap -= dt;
    for (const q of queue) q.age += dt;
    queue = queue.filter((q) => q.age < STALE || q.kind === 'boss' || q.kind === 'last');
    if (!now && gap <= 0 && queue.length && !quiet) { now = queue.shift(); left = now.kind === 'boss' || now.kind === 'last' || now.kind === 'cure' ? SHOW + 0.7 : SHOW; draw(); }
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
  return { banner, refuse, why, hint: addHint, dropHint, tick, clear, get busy() { return !!(now || hint); }, get hintId() { return hint ? hint.id : null; } };
})();
