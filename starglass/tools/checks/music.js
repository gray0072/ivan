'use strict';

// Starglass — the rules of the music, read as notes in Node (core/music.js; nothing sounds): the same seed gives the same piece,
// other seeds other ones; every note is one an instrument can play well; few layers at once; at least a third of an hour on the map is
// silence; no phrase comes twice in a row or three times in a piece; the generator does not touch the dice of the game. Prints the share of silence.
const fs = require('fs'), path = require('path'), load = require('../sim-load');
module.exports = { name: 'music', run() {
  const ctx = load(), must = (ok, text) => { if (!ok) throw new Error(text); };
  ctx.run(fs.readFileSync(path.join(load.root, 'core/instruments.js'), 'utf8') + fs.readFileSync(path.join(load.root, 'core/music.js'), 'utf8'));
  ctx.run('G = { rng: 77 }');
  const { Music, MOODS, Instruments } = ctx.run('({ Music, MOODS, Instruments })');
  const LIMIT = { battle: 14, castle: 14, win: 18 }, out = [];
  for (const mood in MOODS) {
    const write = (seed) => { const S = Music.begin(mood, { seed, figure: 5 }); let t = 0, P; const notes = [], keys = []; do { P = Music.phrase(S); keys.push(JSON.stringify(P.notes.map((n) => [Math.round(n.f), n.i]))); for (const n of P.notes) notes.push({ ...n, t: t + n.t }); t += P.len; } while (!P.end); return { notes, len: t, rest: P.rest, keys }; };
    must(JSON.stringify(write(3)) === JSON.stringify(write(3)), mood + ': the same seed gives another piece');
    must(JSON.stringify(write(3)) !== JSON.stringify(write(4)), mood + ': another seed gives the same piece');
    let sound = 0, all = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const p = write(seed);
      for (const n of p.notes) {
        must(typeof Instruments[n.i] === 'function', mood + ': no instrument ' + n.i);
        must(n.f >= 40 && n.f <= 4200 && n.v > 0 && n.v <= 0.7 && n.d > 0 && n.d < 24 && Math.abs(n.p) <= 1 && n.t >= 0, mood + ' ' + seed + ': a strange note ' + JSON.stringify(n));
      }
      const most = Math.max(...p.notes.map((n) => p.notes.filter((m) => m.t <= n.t && m.t + m.d > n.t).length));
      must(most <= (LIMIT[mood] || 11), mood + ' ' + seed + ': ' + most + ' notes at once');
      p.keys.forEach((k, i) => must(k !== p.keys[i + 1] && p.keys.filter((q) => q === k).length < 3, mood + ' ' + seed + ': the same phrase again and again'));
      sound += p.len; all += p.len + (p.rest || 0);
    }
    const still = 1 - sound / all;
    if (MOODS[mood].map) must(still >= 0.33, mood + ': only ' + Math.round(still * 100) + ' % silence');
    out.push(mood + ' ' + Math.round(sound / 60) + ' s' + (MOODS[mood].rest ? ' + ' + Math.round((all - sound) / 60) + ' s rest' : ''));
  }
  must(ctx.run('G.rng') === 77, 'the music took dice of the game');
  return out.join(', ');
} };
