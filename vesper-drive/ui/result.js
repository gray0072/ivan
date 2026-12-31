'use strict';

// Vesper Drive — the end of a race: the place, what it brought, the move on the Board, and one step further. The career has counted the race
// already (ui/trips.js, finish); this screen only shows it. data: the trip { type, out, result, rule, def, leader }.

(() => {
  const place = (t) => { const r = t.result; if (t.type === 'duel' || t.type === 'leader' || r.kind === 'chase') return r.won ? tr('Won!') : tr('Not this time'); if (r.out) return tr('Out of time'); return r.place > 3 && (r.kind === 'trial' || r.kind === 'drift') ? tr('No medal') : Words.place(r.place); };
  function move(t) {
    const o = t.out, d = (o.was || 0) - (o.place || 0), b = Save.data.board;
    const rows = Board.around(b, YOU, 1).map((x) => '<tr class="' + (x.row.id === YOU ? 'me' : '') + '"><td class="n">' + x.place + '</td><td>' + (x.row.id === YOU ? tr('You') : esc(tr(x.row.name))) + '</td><td class="n">' + UI.count(x.row.rating) + '</td></tr>').join('');
    return '<div class="moved"><h3>' + Glyph.svg('board', 20) + tr('The Board') + '</h3><p class="big">' + o.was + ' ' + Glyph.svg('next', 20) + ' <b>' + o.place + '</b>' + (d > 0 ? ' <span class="good">' + tr('Places up: {n}', { n: d }) + '</span>' : '') + '</p><table class="tab">' + rows + '</table></div>';
  }
  function field(t) {
    const r = t.result;
    if (r.cars.length < 2) return r.kind === 'drift' ? '<p class="lead">' + UI.count(r.score) + ' ' + tr('points') + '</p>' : '<p class="lead">' + UI.time(r.time) + '</p>';
    const first = r.cars[0].time;
    return '<table class="tab">' + r.cars.map((c) => '<tr class="' + (c.me ? 'me' : '') + '"><td class="n">' + c.place + '</td><td>' + (c.me ? tr('You') : esc(tr(c.name))) + '</td><td class="n">' + (r.kind === 'duel' || r.kind === 'chase' ? '' : c.time === null ? '–' : c.place === 1 ? UI.time(c.time) : '+' + I18N.num(c.time - first, 1)) + '</td></tr>').join('') + '</table>';
  }
  function extra(t) {
    const r = t.result, o = t.out, out = [];
    if (o.mark) out.push(tr('First time at place {n} or better', { n: o.mark }));
    if (o.opened) out.push(tr('{district} is open now', { district: tr(DISTRICTS[o.opened].name) }));
    if (o.named) out.push(tr('Three wins: the street carries your name now'));
    if (r.best && r.kind === 'circuit') out.push(tr('Best lap {time}', { time: UI.time(r.best) }));
    if (r.kind === 'drag') out.push(tr('Good shifts: {n} of {m}', { n: r.good, m: r.shifts }));
    if (!r.won && t.type !== 'lap') out.push(t.type === 'leader' || Save.data.career.streak ? tr('The next field is a little slower') : '');
    return out.filter(Boolean).slice(0, 3).map((s) => '<li>' + s + '</li>').join('');
  }
  UI.define('result', {
    html(t) {
      const o = t.out, r = t.result, who = t.type === 'leader' || t.type === 'duel' ? t.leader || t.rivals[0].id : null, line = who && Board.say(who, r.won ? 'loss' : 'win'), next = Guide.next();
      return '<div class="page resultPage"><div class="bar"><h2 class="' + (r.place === 1 ? 'win' : '') + '">' + (r.place <= 3 && !r.out ? '<i class="medal m' + r.place + '"></i>' : '') + place(t) + '</h2><span class="grow"></span><span class="gain">' + UI.credits(o.credits || 0).replace('<b>', '<b>+') + (o.points ? '<b class="pts">+' + o.points + ' ' + tr('points') + '</b>' : '') + '</span></div>' +
        '<div class="cols"><div class="col scroll">' + (line ? '<div class="quote">' + Faces.svg(Words.face(who), 52, r.won ? 'calm' : 'glad') + '<p>' + esc(tr(line.key)) + '</p></div>' : '') + field(t) + '<ul class="extra">' + extra(t) + '</ul></div>' +
        '<div class="col scroll">' + (o.place ? move(t) : '') + '<div class="nextGoal"><h3>' + Glyph.svg('flag', 20) + tr('Next') + '</h3><p>' + esc(Words.say(next)) + '</p></div></div></div>' +
        '<div class="foot">' + (t.type === 'duel' || t.type === 'lap' || (t.type === 'leader' && r.won) ? '' : UI.btn('again', tr('Once more'), { glyph: 'rewind' }) + UI.difficulty()) + '<span class="grow"></span>' + UI.btn('on', tr('Go on'), { cls: 'go big', def: true, glyph: 'next' }) + '</div></div>';
    },
    acts: { again: () => Flow.restartRace(), on: () => Flow.leaveRace() },
    back: () => Flow.leaveRace()
  });
})();
