#!/usr/bin/env node
'use strict';

// Starglass — mission 7 played by the bot of tools/botplayer.js with an ally of our choice: the bot takes whatever a window offers first, so here the
// other forge stays silent until somebody has given his word. Everything else is tools/bot-table.js and its options.
//   node starglass/tools/t.js starglass/tools/forges-table.js cinder|echo [--hours] [--seeds 8] [--from 1] [--difficulty medium] [--style careful] …
//   --hours: a hero who has walked his lamp empty and still has something to do opens an hour, and the bot goes on with his day (it cannot do this itself);
//            with a small hour also a hero who stands abroad with a full lamp: he walked past a sleeping watch and is shut in behind it
const { spawn } = require('child_process'), path = require('path');
const [ally, ...rest] = process.argv.slice(2), hours = rest.includes('--hours'), more = rest.filter((a) => a !== '--hours');
if (!['cinder', 'echo'].includes(ally)) { console.error('which ally: cinder or echo?'); process.exit(2); }
const code = `{ const { start } = Forges, { forge } = Visits, { endDay } = Turn, other = () => Object.keys(MISSIONS.m7.forges.peoples).find((k) => k !== '${ally}'), F = () => MISSIONS.m7.forges.peoples[other()].forge;
  Forges.start = function () { start.call(Forges); if (Forges.on()) G.objects[F()].by = ['regent', 'you']; };
  Visits.forge = function (h, o, c) { return h.side === 'you' && o.id === F() && !G.forges.foe ? { ok: true, say: '' } : forge.call(Visits, h, o, c); };
  ${hours ? `const stuck = (h) => Forges.data(G.forges.ally || 'echo').hour === 'eclipse' && h.oil > h.oilMax * 0.9 && !G.castles.some((c) => c.side === 'you' && Math.abs(c.x - h.x) < 4 && Math.abs(c.y - h.y) < 4);
  Turn.endDay = function () { let more = false; for (const h of G.heroes) if (h.side === 'you' && (h.oil < h.oilMax * 0.35 || stuck(h)) && Forges.can(h).ok) { Forges.open(h); more = true; } if (more) Bot.today(); return endDay.call(Turn); };` : ''} }`;
spawn(process.execPath, [path.join(__dirname, 'bot-table.js'), '--mission', 'm7', '--set', code.replace(/\n\s*/g, ' '), ...more], { stdio: 'inherit' }).on('exit', (c) => { process.exitCode = c; });
