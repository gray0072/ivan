'use strict';

// Starglass — save on a day, load, play on: exactly the same game as without the break; a broken and a newer save are refused.
module.exports = { name: 'save', run() {
  const ctx = require('../testworld')(), play = require('../botplayer');
  const need = (ok, text) => { if (!ok) throw new Error(text); };
  play(ctx, { mission: 't1', difficulty: 'easy', seed: 1, style: 'careful', days: 1 });
  const state = () => ctx.run('Fog.pack(), JSON.stringify(G)');
  const on = (n) => { for (let i = 0; i < n && !ctx.run('G.over'); i++) ctx.run('Bot.today(); if (!G.over) Turn.endDay();'); return state(); };
  let days = 0, size = 0;
  for (const [seed, first, then] of [[1, 5, 8], [2, 9, 10], [3, 12, 9]]) {
    ctx.run(`Bot.start({ mission: 't1', difficulty: 'medium', seed: ${seed}, style: 'careful' })`);
    on(first);
    const w = JSON.parse(ctx.run(`JSON.stringify(Save.write('check'))`));
    need(w.ok, 'not written: ' + w.why);
    // the goals the bot keeps in his head are not in the save: he goes on with the same ones after the load
    const there = state(), head = ctx.run('JSON.stringify(Bot.memory())'), a = on(then);
    ctx.run('G = null');
    need(JSON.parse(ctx.run(`JSON.stringify(Save.read('check'))`)).ok, 'not read');
    need(state() === there, 'the loaded state is another one');
    ctx.run('Bot.memory(' + head + ')');
    const b = on(then);
    need(a === b, 'seed ' + seed + ': the game goes another way after loading');
    days += then; size = Math.max(size, there.length);
  }
  need(ctx.run(`Save.list().length`) === 1, 'the list');
  for (const [name, raw] of [['nothing', null], ['broken', '{"meta":'], ['newer', `{"meta":{},"game":{"v":999,"sides":{}}}`]]) {
    ctx.run(raw ? `Store.set(STORE_KEYS.gameAt + '${name}', ${JSON.stringify(raw)})` : '0');
    const r = JSON.parse(ctx.run(`JSON.stringify(Save.read('${name}'))`));
    need(r.ok === false && r.why && r.go, name + ': not refused');
  }
  need(JSON.parse(ctx.run(`localStorage = Store.memory(100), JSON.stringify(Save.write('full'))`)).ok === false, 'a full browser is not reported');
  return days + ' days the same after loading; a save is ' + Math.round(size / 1024) + ' kB';
} };
