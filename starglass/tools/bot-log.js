#!/usr/bin/env node
'use strict';

// Starglass — one game of the bot day by day: income, stock, the worth of both sides' troops, where every hero is and what
// he wants, buildings, hires, every fight with its losses, days without a move. For finding out why a game is lost or slow.
//   node starglass/tools/t.js starglass/tools/bot-log.js --difficulty hard [--seed 1] [--style careful] [--mission m1]
//        [--satchel] [--wood keep|ignore|cut] [--days 60] [--set "code"]

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const ctx = require('./testworld')(), play = require('./botplayer');
if (arg('set')) ctx.run(arg('set'));
ctx.run(`var LOG = [], F0 = null;
  const armyText = (a) => (a || []).filter((s) => s && s.n > 0).map((s) => s.n + ' ' + s.u).join(', ') || 'nobody';
  const begin0 = Fights.begin, finish0 = Fights.finish;
  Fights.finish = function (F, R) {
    const a = Math.round(Army.power(F.att.army)), d = Math.round(Army.power(F.def.army)), r = finish0.call(Fights, F, R);
    LOG.push('   FIGHT ' + F.att.side + '/' + F.hero + ' ' + a + ' → ' + F.kind + ' ' + F.target + ' ' + d + ': ' + (r.won ? 'won' : 'LOST') + ', lost gold ' + Army.gold(R.lost.att) + ' / ' + Army.gold(R.lost.def) + ', in ' + (R.rounds || 0) + ' rounds [' + armyText(F.att.army) + ' | ' + armyText(F.def.army) + ']');
    return r;
  };
  GameEvents.on('built', (e) => LOG.push('   ' + e.side + ' builds ' + e.id));
  GameEvents.on('captured', (e) => LOG.push('   ' + e.side + ' takes ' + e.id + (e.from ? ' from ' + e.from : '')));
  GameEvents.on('visited', (e) => { if (e.side === 'you' && e.t !== 'mine') LOG.push('   you visit ' + e.id); });
  function dayLine() {
    const side = (s) => { const i = Economy.income(s).total, st = G.sides[s].stock, cs = G.castles.filter((c) => c.side === s);
      const troops = Army.gold(cs.reduce((a, c) => a.concat(c.garrison), [])) + G.heroes.filter((h) => h.side === s).reduce((n, h) => n + Army.gold(h.army), 0);
      const free = cs.reduce((n, c) => n + Castles.hirelings(c).reduce((m, r) => m + r.n * UNITS[r.unit].cost.gold, 0), 0);
      return s + ': income ' + Math.round(i.gold || 0) + ', gold ' + st.gold + ' (' + RESOURCES.slice(1).map((r) => r[0] + st[r]).join(' ') + '), troops ' + troops + ', free to hire ' + free; };
    const hero = (h) => h.id + '@' + h.x + ',' + h.y + ' L' + h.level + ' power ' + Math.round(Heroes.power(h)) + ' oil ' + Math.round(h.oil) + '/' + h.oilMax + (h.side === 'regent' ? ' ' + ((Regent.plan(h) || {}).kind || '-') : '');
    const out = 'day ' + G.day + ' ' + Sky.phase() + '\\n  ' + side('you') + '\\n  ' + side('regent') + '\\n  ' + G.heroes.map(hero).join(' | ') + ' | garrisons ' + G.castles.map((c) => c.id + '=' + c.side + ' ' + Math.round(Army.power(c.garrison))).join(', ') + (LOG.length ? '\\n' + LOG.join('\\n') : '');
    LOG = []; return out;
  }`);
const r = play(ctx, { mission: arg('mission', 'm1'), difficulty: arg('difficulty', 'medium'), seed: +arg('seed', 1), style: arg('style', 'careful'), satchel: process.argv.includes('--satchel'), wood: arg('wood'), sea: arg('sea'), days: +arg('days', 60), each() { console.log(ctx.run('dayLine()')); } });
console.log(JSON.stringify(r));
