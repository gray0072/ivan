'use strict';

// School Defence — the players of tools/bot-players.js inside the page, for the steps files of tools/cdp.js: the days are
// played by themselves while the screen draws them. Used by tools/play-check.js (the late days) and tools/day-shots.js.
//
//   const Watch = require('./page-bot.js');  await ev(Watch.code);        then in the page:
//   Watch.go(day, { player: 'good', difficulty: 'easy', hints: false, start: true })   the progress and the pick of that
//        player on the morning of the day, its first posts, and the first wave (start: false stops before it)
//   Watch.until('S.wave === 3', max)   runs the rules without drawing until it is true (or the day ends, or max seconds of
//        the game passed), then draws a second of the game, so that the picture is a usual one → a line about the day
//   Watch.run(seconds)                  the game's own frames, one after another
//   Watch.on = false                    the hands off: the day goes on without the bot
// With Prefs.speed = 20 the bot plays in the game's own loop, twenty times faster, and nothing else is different.

const fs = require('fs'), path = require('path');
const players = fs.readFileSync(path.join(__dirname, 'bot-players.js'), 'utf8').replace(/^'use strict';/, '');

const code = `var Watch = (() => {
  const Players = ((require, module) => { ${players}
    return module.exports; })(() => () => {}, {});
  let bot = null, handAt = 0, stoneAt = 0, aimed = null;
  const real = simStep, w = {
    on: false, real,
    go(day, o = {}) {
      const player = o.player || 'good', p = Players.usualProgress(day, player);
      Object.assign(p, { name: o.name || 'Captain Sock', named: true, look: day % 2 ? 'girl' : 'boy' });
      if (!o.hints) for (const h of Hints.ids) p.hints[h] = true;
      p.seen.intro = true;
      Prefs.progress = p; Prefs.locked = true; Prefs.difficulty = o.difficulty || 'easy'; Prefs.speed = 1;
      bot = Players.makePlayer(player, makeRng((o.seed || 1) * 31 + day * 7 + 5));
      handAt = stoneAt = 0; aimed = null;
      let pick = day >= LOADOUT_TEACHERS_DAY ? Players.pickLoadout(day, bot, p) : null;
      if (pick && day < LOADOUT_POSTS_DAY) pick.posts = undefined;
      if (o.pick) pick = o.pick;
      Flow.play(day, pick || undefined);
      w.on = true;
      if (o.start !== false) { for (let i = 0; i < 60 && bot.hand(); i++); startWaves(); }
      return S.loadout.posts.join(' ') + ' | ' + S.loadout.teachers.join(' ');
    },
    // what a player does after a step (playDay in bot-players.js)
    act() {
      let acted = false;
      if (S.time >= handAt && S.phase !== 'ready') { acted = bot.hand(); handAt = S.time + (acted ? bot.act : bot.look); if (acted) stoneAt = Math.max(stoneAt, S.time + bot.act / 2); }
      if (aimed && S.time >= aimed.at) { if (S.hero.reload <= 0) { throwStone(aimed.id); aimed = null; } }
      else if (!aimed && !acted && S.time >= stoneAt && S.hero.reload <= 0) {
        const z = bot.aim();
        if (z) { aimed = { id: z.id, at: S.time + bot.late }; stoneAt = S.time + Math.max(bot.tap, heroStats().reload); }
      }
    },
    line: () => (S ? [S.time.toFixed(0) + ' s', S.phase, 'wave ' + S.wave + '/' + S.waves, S.zombies.filter((z) => !zombieOut(z)).length + ' zombies', S.lives + ' lives', S.posts.length + ' posts', S.parts + ' parts', S.result ? (S.result.won ? 'WON ' + S.result.stars : 'LOST') : ''].join(', ') : 'over'),
    until(js, max = 1500) {
      const f = new Function('return ' + js), end = S.time + max;
      while (S && !S.result && !f() && S.time < end) { simStep(SIM_DT); View.stepped(); Effects.tick(SIM_DT); Notify.tick(SIM_DT, false); }
      return w.line();
    },
    run(sec) { for (let t = 0; t < sec; t += 1 / 30) Flow.step(1 / 30); return w.line(); }
  };
  simStep = function (dt) { real(dt); if (w.on && S && !S.result) w.act(); };
  return w;
})(); 1`;

module.exports = { code };
