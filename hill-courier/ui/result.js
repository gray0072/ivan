'use strict';

// Hill Courier — the ends of a run: the card after a failure (a joke, the place, the cause, a hint; "Try again" is the default) and
// the result of a delivery (three stars one after another with the reason of every missing one, the letter, a new part with "Try
// it", the coins). Also the card of the endless road and the pause. The game canvas with the last moment stays behind them.

// what a failure is called: with the words of its event, its cargo or its region when there are any; an unknown cause gets the general
// one. q: Flow.about(delivery)
// own: the figures of its limit, { own, max, say } (Barriers.words): a roof or ice with a limit has words of its own for them
function failText(cause, q, own) {
  const f = STORY.fails, one = q && q.cargo.every((k) => k === q.cargo[0]) ? q.cargo[0] : '';
  if (own && f[own.say]) return f[own.say];
  return (q && (cause === 'event' ? f['event.' + q.event] : f[cause + '.' + one] || f[cause + '.' + q.region])) || f[cause] || f.weak;
}
// the hint number k (0, 1, 2 …) for a cause: first what this road says about it (STORY.clues), then all that fit the machine in turn and how one drives there (STORY.drive), so that Greta does
// not repeat herself. Who has all that the road asks for hears of the driving first, and never of the parts for it
function hintFor(cause, build, q, k = 0) {
  const all = STORY.hints[cause] || STORY.hints.weak, clues = Needs.shown(q.n, cause).filter((n) => (q.lacks || []).includes(n)).flatMap((n) => STORY.clues[q.n][n].say);
  const met = q.met || [], fit = all.filter((h) => h.when(build, q) && !(h.of && h.of.split(' ').some((w) => met.includes(w)))).map((h) => h.text), drive = driving(cause, 'say', build, q);
  const list = [...new Set(met.length && !q.lacks.length ? drive.concat(fit) : clues.concat(fit, drive))];
  return tr(list.length ? list[k % list.length] : all[all.length - 1].text);
}

// the same in plain words, from the same failure on as the plain sentence about the machine; null: not yet, or there is nothing to say
function driveFor(cause, build, q, difficulty, tries) {
  const from = STORY.needs.after[difficulty], list = from && tries >= from ? driving(cause, 'plain', build, q) : [];
  return list.length ? tr(list[(tries - from) % list.length]) : null;
}

// how far it fell short at a gap, { cm, of: the gap }: from its far edge back to the front axle at the moment when the wheels came lower than that edge.
// trace: [x, y, …] of the body, 10 a second; null when it did not come near. So a better machine shows, even when it still falls.
function missedBy(run, trace) {
  const x = run.causeX, z = run.track.zones.find((q) => q.type === 'pit' && x > q.x0 - 1 && x < q.x1 + 1), g = run.geometry;
  if (!z) return null;
  const edge = Track.heightAt(run.track, z.x1 + 0.4) + g.com.y - g.road;
  for (let i = trace.length - 1; i > 0; i--) {
    const [x1, y1] = trace[i], [x0, y0] = trace[i - 1];
    if (x0 > x1 + 3 || x1 < z.x0 - 6) return null;               // a small step back is the bump against the far wall, a long one the mailbox
    if (y0 < edge || y1 >= edge) continue;
    const m = z.x1 - (x0 + (x1 - x0) * (y0 - edge) / (y0 - y1)) - g.axleF.x + g.com.x;
    return { cm: Math.max(10, Math.round(Math.min(m, z.x1 - z.x0) * 10) * 10), of: (z.x1 - z.x0) * 100 };      // it only rolled over the edge: the whole gap
  }
  return null;
}

// a load that hates heat was cooked and not shaken to pieces: how much of the heat came from the engine (0..1), or null
function cookedBy(run) {
  const list = run.cargo.filter((c) => CARGO[c.kind].heat && !c.lost && c.hp < 0.5);
  return list.length && run.enginePart.fuel && Math.max(...list.map((c) => c.data.cooked || 0)) > 0.45 ? 1 - RULES.heatElectric / RULES.heatFuel : null;
}

const FailDialog = {
  cls: 'fail', sudden: true,           // it comes while the fingers are on the pedals: UI ignores them for a moment
  // a: { id, track, cause, x, hint: text | null, air: the pedals in a flight, left | farther (m), short: { cm, of: cm of the gap } (missedBy): what makes one try again, mailbox, distance, kind, best, record }
  html(a) {
    const cook = a.kind === 'delivery' && Flow.run && /^cargo/.test(a.cause) ? cookedBy(Flow.run) : null, f = cook ? STORY.fails.cooked : failText(a.cause, a.about, a.own), far = Math.max(0, Math.round(a.distance));
    const place = a.kind === 'endless' ? '<p class="far"><b>' + tr('{n} m', { n: far }) + '</b> ' + (a.record ? '<span class="new">' + esc(tr('a new record!')) + '</span>' : a.best ? esc(tr('The record: {n} m', { n: Math.round(a.best) })) : '') + '<span class="goal">' + esc(this.goal(a, far)) + '</span></p><canvas id="fFlags"></canvas>'
      // the pictures of the pedals in the air take the place of the road: the card has to fit a phone
      : a.air ? '<p class="airTip"><span>' + Glyph.svg('gas', 38) + Glyph.svg('noseUp', 46) + '</span><span>' + Glyph.svg('brake', 38) + Glyph.svg('noseDown', 46) + '</span></p>'
        // who heated the load: the ground and the engine, each with its bar
        : cook ? '<p class="heatTip"><span>' + Glyph.svg('lava', 26) + '<i data-w="' + (1 - cook) + '"></i></span><span>' + Pic.part(Flow.run.build.engine, 30) + '<i data-w="' + cook + '"></i></span></p>' : '<canvas id="fStrip"></canvas>';
    // what makes one try again stands beside the title: under the text it took a line of its own
    const s = a.short, near = s ? (s.cm > 150 && s.cm > s.of * 0.45 ? '<span class="new hopeless">' + esc(tr('{n} m were missing. That was a very short flight.', { n: I18N.num(s.cm / 100, 0) })) + '</span>' : '<span class="new">' + esc(s.cm < 300 ? tr('Only {n} cm more, and you are over!', { n: s.cm }) : tr('Another {n} m, and you are over!', { n: I18N.num(s.cm / 100, 1) })) + '</span>') : a.left ? '<span class="new">' + esc(tr('Only {n} m were left!', { n: a.left })) + '</span>' : a.farther ? '<span class="new good">' + esc(tr('{n} m farther than before!', { n: a.farther })) + '</span>' : '';
    return '<div class="failTop"><h2>' + esc(tr(f.title)) + '</h2>' + near + '</div><p class="why">' + esc(tr(f.text, a.own)) + (a.kind === 'delivery' ? ' <small>' + esc(tr('{n} m of {all} m', { n: far, all: Math.round(a.track.finishX - a.track.startX) })) + '</small>' : '') + '</p>' + place +
      (a.hint ? UI.say('greta', a.hint, 'mini') : '') +
      '<div class="row">' + UI.btn('again', a.mailbox ? tr('Try again from the mailbox') : tr('Try again'), { cls: 'go big', def: true }) + UI.btn('garage', tr('Garage'), { glyph: 'wrench', cls: 'big' }) + '</div>' +
      '<div class="row low">' + (a.mailbox ? UI.btn('restart', tr('From the start'), { cls: 'plain' }) : '') + UI.btn('map', tr('Map'), { cls: 'plain' }) + '<span class="grow"></span>' + UI.difficulty() + '</div>';
  },
  // what is nearest: the record, the flag
  goal(a, far) {
    const flag = Progress.nextFlag(far), rec = a.best - far;
    return !a.record && rec > 0 && rec <= 60 ? tr('Only {n} m to the record!', { n: rec }) : flag - far <= 40 ? tr('Only {n} m to the flag!', { n: flag - far }) : tr('Next flag: {n} m', { n: flag });
  },
  after(root, a) {
    for (const b of root.querySelectorAll('.heatTip i')) b.style.transform = 'scaleX(' + b.dataset.w + ')';
    const fl = root.querySelector('#fFlags');
    if (fl) { const { ctx, w, h } = fitCanvas(fl); Strip.flags(ctx, { x: 6, y: 0, w: w - 12, h: h - 5 }, { m: Math.max(0, a.distance), best: a.best }); }
    const cv = root.querySelector('#fStrip');
    if (!cv) return;
    const { ctx, w, h } = fitCanvas(cv);
    Strip.draw(ctx, { x: 6, y: 4, w: w - 12, h: h - 6 }, a.track, { fail: Math.max(a.x, a.track.startX) });
  },
  acts: { again() { Flow.retry(); }, restart() { Flow.restart(); }, garage() { Flow.toGarage(); }, map() { Flow.map(); }, close: false },
  key(e) {
    if (e.code === 'KeyR') { Flow.retry(); return true; }
    if (e.code === 'KeyG') { Flow.toGarage(); return true; }
    if (e.code === 'Escape') return true;
    return false;
  }
};

// ---------- the result of a delivery ----------
UI.define('result', (() => {
  let timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  function reasons(a) {
    const r = a.result, hp = Math.round(r.cargoHp * 100), need = Math.round(a.cargoStar * 100);
    return [
      [true, tr('Delivered')],
      [r.stars[1], r.stars[1] ? tr('The cargo is fine: {n} %', { n: hp }) : tr('Cargo {n} %, the star needs {need} %', { n: hp, need })],
      [r.stars[2], r.stars[2] ? tr('In time: {t}', { t: UI.time(r.time) }) : tr('Time {t}, the star is at {star}', { t: UI.time(r.time), star: UI.time(a.star) })]
    ];
  }
  return {
    // a: { d, result, gain: Progress.finish(), star, cargoStar, coins, next, cheated }
    html(a) {
      const sp = a.d.special, letter = sp ? Daily.letter(a.d) : STORY.letters[a.d.n], g = a.gain, part = g.parts[0];
      const list = reasons(a);
      return '<div class="resBody"><section class="resLeft"><h1>' + esc(tr('The post has arrived!')) + '</h1>' +
        '<div class="bigStars">' + list.map(([ok]) => '<span class="' + (ok ? 'got' : 'no') + '">' + Glyph.svg('starOff', 64) + (ok ? '<i>' + Glyph.svg('star', 64) + '</i>' : '') + '</span>').join('') + '</div>' +
        '<ul class="why">' + list.map(([ok, t]) => '<li class="' + (ok ? 'ok' : 'miss') + '">' + esc(t) + '</li>').join('') + '</ul>' +
        '<p class="gain">' + UI.coins('+' + a.coins) + (a.again && !a.cheated ? '<small class="grey">' + esc(sp && sp.practice ? tr('a practice road pays less') : tr('a known road pays less')) + '</small>' : '') + (g.record && !g.first ? '<span class="new">' + esc(tr('your best time')) + '</span>' : '') + (g.shape ? '<button type="button" class="found" data-act="album">' + Glyph.svg('book', 24) + esc(tr('A shape for the album: {name}', { name: tr(BLUEPRINT_TEXT[g.shape].name) })) + '</button>' : '') + (a.cheated ? '<span class="new">' + esc(tr('a cheated run: nothing is written down')) + '</span>' : '') + '</p>' +
        '</section><section class="resRight">' + (letter ? letterHtml(letter, sp ? letter.stamp : a.d.n) : '') +
        // the stamp goes to its page, and a word about tomorrow
        (sp ? '<div class="gift tomorrow"><span class="env sent">' + SpecialUI.envelope('sent') + '</span><div>' + (g.stamp ? '<small>' + esc(g.stamp.fresh ? tr('A new stamp for the album!') : tr('This stamp: {n} times now', { n: g.stamp.n })) + '</small>' : '') + '<b>' + esc(tr('Tomorrow there is a new one.')) + '</b></div>' + (g.stamp ? UI.btn('stamps', tr('Stamps'), { cls: 'blue' }) : '') + '</div>' : '') +
        (part ? '<div class="gift">' + Pic.part(part, 48) + '<div><small>' + esc(tr('New part')) + '</small><b>' + esc(tr(PART_TEXT[part].name)) + '</b><em class="good">+ ' + esc(tr(PART_TEXT[part].good)) + '</em></div>' + UI.btn('try', tr('Try it'), { arg: part, cls: 'blue' }) + '</div>' : '') +
        '</section></div>' +
        '<footer class="acts">' + UI.btn('again', tr('Again'), { glyph: 'go' }) + UI.btn('garage', tr('Garage'), { glyph: 'wrench' }) + UI.difficulty() + '<span class="grow"></span>' + (sp ? UI.btn('more', tr('One more'), { glyph: 'go' }) : '') +
        UI.btn('next', a.d.n === LAMP ? tr('To the lighthouse') : !sp && a.next && !Progress.isLast(a.d) ? tr('Next delivery') : tr('To the map'), { cls: 'go', def: true, glyph: 'mail' }) + '</footer>';
    },
    after(root, a) {
      timers.forEach(clearTimeout); timers = [];
      const st = [...root.querySelectorAll('.bigStars span')], li = [...root.querySelectorAll('.why li')], again = a.shown;
      a.shown = true;
      st.forEach((s, i) => {
        if (again) { s.classList.add('in'); li[i].classList.add('in'); return; }
        later(250 + i * 420, () => { s.classList.add('in'); li[i].classList.add('in'); Sound.play(a.result.stars[i] ? 'star' : 'starNo', i); });
      });
      if (!again && (a.gain.parts.length || a.gain.stamp)) later(1700, () => Sound.play('gift'));
    },
    leave() { timers.forEach(clearTimeout); timers = []; },
    acts: {
      next() { Flow.onward(UI.arg.d, UI.arg.next); },
      album() { UI.dialog(AlbumDialog, UI.arg.gain.shape); },
      again() { Flow.restart(); },
      garage() { Flow.toGarage(); },
      try(p) { Flow.tryPart(p); },
      stamps() { UI.dialog(StampsDialog, UI.arg.d.special.who); },
      more() { Flow.more(); }
    },
    key(e) { if (e.code === 'KeyR') { Flow.restart(); return true; } if (e.code === 'Escape') { Flow.map(); return true; } return false; }
  };
})());

// ---------- the pause ----------
const PauseDialog = {
  cls: 'small',
  html(a) {
    const keys = Input.touch ? '' : '<p class="keys">' + esc(tr('→ gas · ← brake · Space horn · R again · Esc pause')) + '</p>';
    return '<h2>' + esc(tr('Pause')) + '</h2><div class="stack">' + UI.btn('go', tr('Drive on'), { cls: 'go big', def: true }) +
      '<div class="row">' + UI.btn('restart', tr('From the start'), {}) + UI.btn('garage', tr('Garage'), { glyph: 'wrench' }) + (a.kind === 'test' ? '' : UI.btn('map', tr('Map'), { glyph: 'map' })) + '</div>' +
      '<div class="row">' + UI.sounds() + '</div>' + (a.kind === 'test' ? '' : '<div class="row">' + UI.difficulty() + '</div><p class="grey" id="diffNote" hidden>' + esc(tr('The new level counts from the next start.')) + '</p>') + keys + '</div>';
  },
  acts: { go() { Flow.resume(); }, restart() { Flow.restart(); }, garage() { Flow.toGarage(); }, map() { Flow.map(); }, close: false },
  key(e) { if (e.code === 'Escape' || e.code === 'KeyP') { Flow.resume(); return true; } if (e.code === 'KeyR') { Flow.restart(); return true; } return false; }
};
