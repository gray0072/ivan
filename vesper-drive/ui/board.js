'use strict';

// Vesper Drive — the Board: a hundred racers in order, the player in the middle of the view, how each of them feels about the player, and the news of
// the day. A press on a name opens the card: car, races against each other, a duel or a rematch. Rules: sim/board.js. data: { id }.

(() => {
  let sel = null;
  const MOOD = () => ({ grudge: ['swords', tr('wants revenge'), 'bad'], respect: ['star', tr('respects you'), 'good'], even: ['', '', ''] });
  function rows(b) {
    const M = MOOD();
    return b.rows.map((r, i) => {
      const me = r.id === YOU, m = M[Board.mood(r)] || M.even, move = r.last - (i + 1), call = b.calls.some((c) => c.id === r.id);
      return '<button type="button" class="line' + (me ? ' me' : '') + (r.id === sel ? ' on' : '') + '" data-act="row" data-arg="' + r.id + '"><b class="n">' + (i + 1) + '</b><span class="mv ' + (move > 0 ? 'good' : move < 0 ? 'bad' : '') + '">' + (move ? (move > 0 ? '+' : '−') + Math.abs(move) : '') + '</span><span class="nm">' + (me ? tr('You') : esc(tr(r.name))) + (Board.isLeader(r.id) ? ' ' + Glyph.svg('crown', 15) : '') + '</span><small>' + esc(CARS[r.car].name) + '</small><i class="mood ' + (call ? 'good' : m[2]) + '">' + (call ? Glyph.svg('flag', 16) : m[0] ? Glyph.svg(m[0], 16) : '') + '</i></button>';
    }).join('');
  }
  function news(b) {
    const calls = b.calls.map((c) => '<div class="quote">' + Faces.svg(Words.face(c.id), 48, c.why === 'grudge' ? 'cross' : 'calm') + '<p><b>' + esc(tr(RIVAL_BY_ID[c.id].name)) + '</b><br>' + esc(tr(Board.say(c.id, c.why === 'rematch' ? 'again' : 'ask').key)) + '</p>' + UI.btn('duel', tr('Duel'), { cls: 'go', arg: c.id, glyph: 'swords' }) + '</div>').join('');
    return Words.aim() + (calls ? '<h3>' + tr('They ask for you') + '</h3>' + calls : '') + '<h3>' + Glyph.svg('note', 18) + tr('This morning on Dusk FM') + '</h3><ul class="news">' + b.news.map((n) => '<li>' + esc(Words.say(n)) + '</li>').join('') + '</ul><p class="note">' + tr('Press on a name to see the driver.') + '</p>';
  }
  function person(b) {
    const r = Board.row(b, sel), place = Board.place(b, sel), m = MOOD()[Board.mood(r)], lead = Board.isLeader(sel), met = r.met;
    const who = lead ? (sel === CHAMPION.id ? tr('number 1 of the Board') : tr('leads {district}', { district: tr(DISTRICTS[LEADERS[sel].district].name) })) : tr(DISTRICTS[r.district].name);
    let act;
    if (lead) { const L = Career.leader(Save.data, sel); act = L.beaten ? '<p class="fitted">' + Glyph.svg('check', 18) + tr('You beat this leader') + '</p>' : UI.btn('leader', tr('What the race asks for'), { cls: 'go', arg: sel, glyph: 'flag' }); }
    else if (Board.mayAsk(b, sel)) act = UI.btn('duel', met && met.last === 'lost' ? tr('Ask for a rematch') : tr('Ask for a duel'), { cls: 'go', arg: sel, glyph: 'swords', def: true });
    else act = '<div class="refuse">' + Glyph.svg('lock', 20) + '<p>' + tr('Races only drivers near on the Board: up to {n} places away. You are {m} away.', { n: BOARD.calls.near, m: Math.abs(place - Board.place(b, YOU)) }) + '</p></div>';
    return '<div class="person">' + Faces.svg(Words.face(sel), 84, Board.mood(r) === 'grudge' ? 'cross' : 'calm') + '<div><h3>' + esc(tr(r.name)) + '</h3><p class="note">' + Words.place(place) + ' · ' + who + '</p>' + (m[1] ? '<p class="' + m[2] + '">' + m[1] + '</p>' : '') + '</div></div>' + CarArt.html(Board.build(r)) +
      '<table class="tab"><tr><td>' + tr('Car') + '</td><td class="n">' + esc(CARS[r.car].name) + '</td></tr><tr><td>' + tr('Strength') + '</td><td class="n">' + Career.rating(Board.build(r)) + ' <small>(' + tr('you: {n}', { n: Career.rating(Career.car(Save.data)) }) + ')</small></td></tr>' + (met ? '<tr><td>' + tr('You won, lost') + '</td><td class="n">' + met.won + ' : ' + met.lost + '</td></tr>' : '') + '</table>' + act + UI.btn('row', tr('Back to the news'), { cls: 'plain', arg: YOU });
  }
  UI.define('board', {
    html(data) {
      if (data && data.id && !data.seen) { sel = data.id; data.seen = true; }
      const b = Save.data.board; if (sel === YOU || (sel && !Board.row(b, sel))) sel = null;
      return '<div class="page boardPage"><div class="bar">' + UI.btn('close', '', { glyph: 'back', title: tr('Back') }) + '<div class="ttl"><h2>' + tr('The Board') + '</h2><small>' + tr('You are at place {n} of 100', { n: Board.place(b, YOU) }) + '</small></div><span class="grow"></span><span class="note">' + tr('Day {n}', { n: Save.data.day }) + '</span></div><div class="cols"><div class="col lines scroll">' + rows(b) + '</div><div class="col scroll side">' + (sel ? person(b) : news(b)) + '</div></div></div>';
    },
    after(root, data) { CarArt.fill(root); const L = root.querySelector('.lines'), me = root.querySelector('.line.on') || root.querySelector('.line.me'); if (me && !(data && data.kept)) L.scrollTop = me.offsetTop - L.clientHeight / 2; },
    acts: { row(id) { sel = id === YOU ? null : id; UI.refresh(true); }, duel(id) { Flow.open('card', { duel: id }); }, leader(id) { Flow.open('card', { leader: id }); }, goto(a) { Flow.go(JSON.parse(a)); }, career() { Flow.open('career'); } },
    leave() { sel = null; }, back: () => Flow.back()
  });
})();
