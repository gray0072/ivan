#!/usr/bin/env node
'use strict';

// Sky Hub — the airports of the showcase GIF (tools/showcase-slides.js): the bot-director (tools/bot.js,
// tools/policy.js) plays one game headless from an empty field to rank 6 (Sweden, the capital, Medium, seed 1, about
// two minutes) and keeps a save (Store.packGame) at the last dawn of each rank — the biggest airport of that rank —
// and at the last winter dawn (December–February) of each rank; then four more months after rank 6. The saves are
// cached in the system temp folder (showcase/sky-hub-saves.json) under a hash of the sim's files, the bot and this
// file, so a change to the game remakes them and the slides reuse them otherwise.
//
//   node sky-hub/tools/showcase-saves.js            make (or reuse) the cache and print what it holds
//   node sky-hub/tools/showcase-saves.js --force    play the game again
//   require('./showcase-saves.js').get()  →  { ranks: { 1: { month, label, save, ... }, … }, winter: { … }, end }

const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const { root, files } = require('./sim-files');

const GAME = { country: 'se', site: 'capital', difficulty: 'medium', profile: 'sensible', seed: 1 };
const AFTER = 4;                 // months played on after rank 6 (the hub grows into its rank)
const CACHE = path.join(os.tmpdir(), 'showcase', 'sky-hub-saves.json');

function hash() {
  const h = crypto.createHash('sha1');
  for (const f of files({ minimal: true }).concat(['tools/policy.js', 'tools/bot.js', 'tools/showcase-saves.js'])) h.update(fs.readFileSync(path.join(root, f)));
  h.update(JSON.stringify(GAME));
  return h.digest('hex');
}

// (runs inside the game's context: a save after every month's dawn, the last of each rank and of each rank's winter kept)
function capture() {
  globalThis.Showcase = { ranks: {}, winter: {} };
  const keep = () => {
    const e = { month: game.month, label: Calendar.label(), rank: game.rank, stands: Stands.list().length, runways: Runways.list().length,
      terminals: Terminal.list().map((b) => b.kind + b.size).join(' '), airlines: Object.keys(game.airlines).length, save: Store.packGame(game) };
    Showcase.ranks[game.rank] = e;
    if (Calendar.winter()) Showcase.winter[game.rank] = e;
  };
  const month = Bot.month.bind(Bot);
  Bot.month = function () { const r = month(); if (!game.over) keep(); return r; };
  Showcase.keep = keep;
}

function make() {
  const { play } = require('./bot.js');
  let out = null;
  const res = play(Object.assign({}, GAME, { months: 160, limit: 900, until: 6, json: true, overrides: {},
    init: '(' + capture.toString() + ')()',
    onEnd(ctx) {
      for (let i = 0; i < AFTER && !ctx.run('!!game.over'); i++) ctx.run('Bot.month()');
      out = JSON.parse(ctx.run('JSON.stringify({ ranks: Showcase.ranks, winter: Showcase.winter })'));
    } }));
  out.end = res.end;
  out.hash = hash();
  out.made = new Date().toISOString();
  fs.mkdirSync(path.dirname(CACHE), { recursive: true });
  fs.writeFileSync(CACHE, JSON.stringify(out));
  return out;
}

function get(force) {
  if (!force && fs.existsSync(CACHE)) {
    try { const c = JSON.parse(fs.readFileSync(CACHE, 'utf8')); if (c.hash === hash()) return c; } catch (e) { /* remake */ }
  }
  return make();
}

module.exports = { get, CACHE };

if (require.main === module) {
  const t = Date.now(), c = get(process.argv.includes('--force'));
  const line = (k, e) => `  ${k}: ${e.label} (month ${e.month}) · stands ${e.stands} · runways ${e.runways} · terminals ${e.terminals} · airlines ${e.airlines} · ${Math.round(e.save.length / 1024)} KB`;
  console.log(`${CACHE} (${c.end}, ${Math.round((Date.now() - t) / 1000)} s)`);
  console.log('last dawn of each rank:'); for (const k of Object.keys(c.ranks)) console.log(line(k, c.ranks[k]));
  console.log('last winter dawn of each rank:'); for (const k of Object.keys(c.winter)) console.log(line(k, c.winter[k]));
}
