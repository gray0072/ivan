'use strict';

// Vesper Drive — the end of a race: the place, what it brought, the move on the Board, and one step further. The career has counted the race
// already (ui/trips.js, finish); this screen only shows it: what is new, what is near (the next part, the next name on the Board, the next
// district), and one button that leads to the goal (Flow.onward). data: the trip { type, out, result, rule, def, leader }.

(() => {
  const place = (t) => { const r = t.result; if (t.type === 'duel' || t.type === 'leader' || r.kind === 'chase') return r.won ? tr('Won!') : tr('Not this time'); if (r.out) return tr('Out of time'); return r.place > 3 && (r.kind === 'trial' || r.kind === 'drift') ? tr('No medal') : Words.place(r.place); };
  function move(t) {
    const o = t.out, d = (o.was || 0) - (o.place || 0);
    return '<div class="moved"><h3>' + Glyph.svg('board', 20) + tr('The Board') + '</h3><p class="big">' + o.was + ' ' + Glyph.svg('next', 20) + ' <b>' + o.place + '</b>' + (d > 0 ? ' <span class="good">' + tr('Places up: {n}', { n: d }) + '</span>' : '') + '</p></div>';
  }
  // three things that are near, each with how much of the way is done
  const bar = (glyph, title, text, have, need, cls) => '<li class="' + (cls || '') + '">' + Glyph.svg(glyph, 20) + '<div><b>' + title + '</b><small>' + text + '</small><i class="fill"><i style="--p:' + Math.round(Utils.clamp(have / Math.max(1, need), 0, 1) * 100) + '%"></i></i></div></li>';
  function near() {
    const s = Save.data, out = [], a = Career.advice(s), me = Career.place(s), over = me > 1 && !s.board.crown ? s.board.rows[me - 2] : null, mine = Board.row(s.board, YOU).rating;
    if (a) out.push(bar('wrench', esc(tr(PARTS[a.what].name)) + ' ' + a.value, s.credits >= a.price ? tr('You have the money for it') : tr('{n} more credits needed', { n: UI.count(a.price - s.credits) }), s.credits, a.price, s.credits >= a.price ? 'ok' : ''));
    else {
      const g = Career.carGoal(s, Career.car(s).car), w = Career.wish(s), name = (id) => esc(CARS[id].name);
      if (!g.done) out.push(bar('star', tr('Goal of the {car}', { car: name(g.car) }), Words.carGoal(g), g.have, g.n));
      if (w) out.push(bar(w.what === 'car' ? 'home' : 'paint', w.what === 'car' ? tr('A new car: {car}', { car: name(w.id) }) : tr('A rare paint: {paint}', { paint: tr(PAINT_KINDS[w.id].name) }), w.ok ? tr('You have the money for it') : tr('{n} more credits needed', { n: UI.count(w.price - s.credits) }), s.credits, w.price, w.ok ? 'ok' : ''));
    }
    if (over) out.push(bar('board', tr('Place {n}', { n: me - 1 }) + ' · ' + esc(tr(over.name)), tr('{n} points ahead of you', { n: UI.count(Math.max(1, Math.ceil(over.rating - mine))) }), mine, over.rating));
    const L = Career.nearest(s), shut = DISTRICT_IDS.find((d) => !Career.open(s).includes(d));
    if (L) {
      const n = L.needs.find((x) => !x.ok), name = esc(tr(RIVAL_BY_ID[L.id].name)), title = shut && !L.champion ? tr('{district}: beat {name}', { district: tr(DISTRICTS[shut].name), name }) : name;
      out.push(bar('flag', title, n ? Words.say(Career.say(n)) : tr('You may challenge now'), !n ? 1 : n.why === 'place' ? n.need : n.have, !n ? 1 : n.why === 'place' ? n.have : n.need, n ? '' : 'ok'));      // the bar is of the need that the words name
    }
    return '<ul class="near">' + out.join('') + '</ul>';
  }
  function field(t) {
    const r = t.result;
    if (r.cars.length < 2) return r.kind === 'drift' ? '<p class="lead">' + UI.count(r.score) + ' ' + tr('points') + '</p>' : '<p class="lead">' + UI.time(r.time) + '</p>';
    const first = r.cars[0].time;
    return '<table class="tab">' + r.cars.map((c) => '<tr class="' + (c.me ? 'me' : '') + '"><td class="n">' + c.place + '</td><td>' + (c.me ? tr('You') : esc(tr(c.name))) + '</td><td class="n">' + (r.kind === 'duel' || r.kind === 'chase' ? '' : c.time === null ? '–' : c.place === 1 ? UI.time(c.time) : '+' + I18N.num(c.time - first, 1)) + '</td></tr>').join('') + '</table>';
  }
  function extra(t) {
    const r = t.result, o = t.out, out = [];
    if (o.start) out.push(tr('A race new to you: +{n} credits', { n: UI.count(o.start) }));
    if (o.first) out.push(tr('Your first win in this race'));
    if (o.goal) out.push(o.goal.now ? tr('The goal of the {car} is reached: +{n} points', { car: CARS[o.goal.car].name, n: CAREER.carGoal }) : tr('Goal of the {car}', { car: CARS[o.goal.car].name }) + ': ' + o.goal.have + ' / ' + o.goal.n);
    if (o.mark) out.push(tr('First time at place {n} or better', { n: o.mark }));
    if (o.opened) out.push(tr('{district} is open now', { district: tr(DISTRICTS[o.opened].name) }));
    if (o.named) out.push(tr('Three wins: the street carries your name now'));
    out.push(Ghosts.result());
    if (r.best && r.kind === 'circuit') out.push(tr('Best lap {time}', { time: UI.time(r.best) }));
    if (r.kind === 'drag') out.push(tr('Good shifts: {n} of {m}', { n: r.good, m: r.shifts }));
    if (!r.won && t.type !== 'lap') out.push(t.type === 'leader' || Save.data.career.streak ? tr('The next rivals are a little slower') : '');
    return out.filter(Boolean).slice(0, 4).map((s) => '<li>' + s + '</li>').join('');
  }
  UI.define('result', {
    html(t) {
      const o = t.out, r = t.result, who = t.type === 'leader' || t.type === 'duel' ? t.leader || t.rivals[0].id : null, line = who && Board.say(who, r.won ? 'loss' : 'win'), next = Guide.next(), door = t.type === 'lap' ? '' : Words.door(next.go), news = extra(t);
      return '<div class="page resultPage"><div class="bar"><h2 class="' + (r.place === 1 ? 'win' : '') + '">' + (r.place <= 3 && !r.out ? '<i class="medal m' + r.place + '"></i>' : '') + place(t) + '</h2>' + CarArt.html(Career.car(Save.data), 'mini resCar') + '<span class="grow"></span><span class="gain">' + UI.credits(o.credits || 0).replace('<b>', '<b>+') + (o.points ? '<b class="pts">+' + o.points + ' ' + tr('points') + '</b>' : '') + '</span></div><p class="replayTag">' + tr('The last seconds once more. Any key or a tap ends them') + '</p>' +
        '<div class="cols"><div class="col scroll">' + (line ? '<div class="quote">' + Faces.svg(Words.face(who), 52, r.won ? 'calm' : 'glad') + '<p>' + esc(tr(line.key)) + '</p></div>' : '') + field(t) + (news ? '<ul class="extra">' + news + '</ul>' : '') + '</div>' +
        '<div class="col scroll">' + (t.type === 'lap' ? Words.aim(true) : (o.place ? move(t) : '') + near()) + '</div></div>' +
        '<div class="foot">' + (t.type === 'duel' || ((t.type === 'leader' || t.type === 'lap') && r.won) ? '' : UI.btn('again', tr('Once more'), { glyph: 'rewind' }) + (r.won ? '' : UI.difficulty())) + '<span class="grow"></span>' + UI.btn('on', tr('Drive on'), door ? {} : { cls: 'go big', def: true, glyph: 'next' }) +
        (door ? '<div class="onward"><small>' + esc(Words.say(next)) + '</small>' + UI.btn('onward', door, { cls: 'go big', def: true, glyph: 'next', arg: JSON.stringify(next.go) }) + '</div>' : '') + '</div></div>';
    },
    // behind the page of a race that was won its last seconds run once more; the page is whole again at the first key or tap
    after(root, t) {
      CarArt.fill(root); if (!t.looked) { t.looked = true; Replay.start(Flow.world); } const p = root.querySelector('.resultPage'); p.classList.toggle('replay', Replay.on);
      p.addEventListener('pointerdown', (e) => { if (Replay.on && !e.target.closest('button')) { Replay.stop(); UI.def('result').seen(); } });
    },
    seen() { const p = document.querySelector('.resultPage'); if (p) p.classList.remove('replay'); },
    key(e) { if (!Replay.on || e.altKey) return false; Replay.stop(); this.seen(); return true; },
    leave() { Replay.stop(); },
    acts: { again: () => Flow.restartRace(), on: () => Flow.leaveRace(), onward: (a) => Flow.onward(JSON.parse(a)) },
    back: () => Flow.leaveRace()
  });
})();
