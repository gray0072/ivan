'use strict';

// Hill Courier — the special delivery in the game: which road it is today, the practice roads ("one more"), the stamps. The road is made by
// sim/special.js from a recipe of data/special-roads.js, the words are in data/special.js, what is remembered is Save.data.special. The calendar: every pair of questions
// belongs to one of three groups and the days take the groups in turn, so the same pair never comes on two days in a row; inside a group the days go through the
// roads that can be done with the parts that are open, so that everybody with the same parts has the same road on the same day. The id of
// a road holds its whole recipe: a later update of the list changes no road that somebody is driving. The clock of the device gives only the number of the
// day: when it is wrong there is simply another road, nothing is lost and nothing is shut. Used by core/progress.js, game.js, ui/.

const Daily = (() => {
  const TODAY = 'special:', MORE = 'practice:', GROUPS = 3, KEPT = 60;
  const is = (id) => typeof id === 'string' && (id.startsWith(TODAY) || id.startsWith(MORE));
  const practice = (id) => typeof id === 'string' && id.startsWith(MORE);
  const mod = (a, n) => ((a % n) + n) % n;

  // a line of data/special-roads.js -> { who, asks, third, from, levels: ['seed:par', …], pair, text }
  const list = SPECIAL_ROADS.map((text) => { const [who, asks, third, from, ...levels] = text.split(' '); return { who, asks, third, from: +from, levels, pair: asks.replace(/\d+/g, '').split('+').sort().join('+') }; }).filter((q) => SPECIAL.customers[q.who]);
  const groups = Array.from({ length: GROUPS }, (_, g) => list.filter((q) => Utils.hashText(SPECIAL.mix + q.pair) % GROUPS === g));

  // the id of a recipe on a level, and back: a delivery like those of data/tracks/ with `special: { who, practice }`, or null
  const idOf = (q, level, pre) => pre + [q.who, q.asks, q.third, level, q.levels[level - 1].replace(':', '.')].join(' ');
  const roads = {};
  function road(id) {
    if (!is(id)) return null;
    if (roads[id] !== undefined) return roads[id];
    let d = null;
    try {
      const [who, asks, third, level, seed] = id.slice(id.indexOf(':') + 1).split(' '), c = SPECIAL.customers[who], [s, par] = seed.split('.').map(Number);
      d = Special.make({ region: c.region, cargo: c.cargo, asks: asks.split('+'), third: third === '-' ? null : third, level: Utils.clamp(Math.round(+level) || 1, 1, 3), seed: s, par });
      if (!d.needs) d = null; else { Object.assign(d, { id, n: id, name: practice(id) ? 'Practice road' : 'Special delivery', special: { who, practice: practice(id) } }); STORY.clues[id] = clues(d); }
    } catch (e) { d = null; }                            // an id from a broken save, or from another version
    return roads[id] = d;
  }
  // what Greta knows about this road, in the form of STORY.clues: by the keys of its `needs` the causes that show it and the riddles
  function clues(d) {
    const out = {};
    for (const a of d.asks) {
      const [id, k] = Special.split(a), w = SPECIAL.asks[id], own = Object.keys(Special.ASKS[id].needs(k, 0));
      for (const key of Object.keys(d.needs).filter((q) => own.includes(q) || (q === 'any' && own[0] === 'gear' && !d.needs.gear))) { const c = out[key] = out[key] || { on: '', say: [] }; c.on = (c.on + ' ' + w.on).trim(); if (w.clue) c.say.push(w.clue); }
    }
    return out;
  }

  // ---------- the calendar ----------
  const today = () => { const d = new Date(), n = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); return Number.isFinite(n) ? n : 0; };
  const nth = (n) => Track.all().find((d) => d.n === n);
  const isOpen = () => Save.isDone(nth(SPECIAL.after).id) || Progress.isOpen(nth(SPECIAL.after + 1));
  const isNear = () => isOpen() || Save.isDone(nth(SPECIAL.hint).id) || Progress.isOpen(nth(SPECIAL.hint + 1));
  const can = (q) => Progress.isOpen(nth(q.from)) && Track.partsAt(q.from).every((p) => Save.data.parts.includes(p));
  const level = () => 1 + SPECIAL.levels.filter((n) => Save.data.special.count >= n).length;
  // the recipe of a day: the walk through those roads of the day's group that can be done with the open parts, so that none comes again before all have come
  function pick(day) {
    const mine = groups[mod(day, GROUPS)].filter(can), any = mine.length ? mine : list.filter(can);
    return any[mod(Math.floor(day / GROUPS), any.length)] || null;
  }

  // the special delivery of today; a new day brings a new one. Called by the map and the title, never during a drive
  function now() {
    const s = Save.data.special, day = today();
    if (!isOpen()) return null;
    if (s.day !== day || !road(s.id)) {
      const q = pick(day); if (!q) return null;
      s.day = day; s.id = idOf(q, level(), TODAY); s.done = {}; s.sent = s.days.includes(day);
      tidy();
      Save.write();
    }
    return road(s.id);
  }
  // another road for who does not want to wait, from a part of the calendar that is far away
  function more() {
    const s = Save.data.special, mine = list.filter(can); if (!mine.length) return null;
    const here = now(), at = mod(Math.floor(today() / GROUPS) * 7 + 97 + s.more * 5, mine.length); s.more++;
    let q = null; for (let i = 0; i < mine.length && !q; i++) { const p = mine[(at + i) % mine.length]; if (!here || here.special.who !== p.who) q = p; }
    const id = idOf(q || mine[0], level(), MORE);
    tidy(id); Save.write();
    return id;
  }
  // the counted failures of roads that are gone
  function tidy(id) { for (const k in Save.data.fails) if (is(k) && k !== id && k !== Save.data.special.id) delete Save.data.fails[k]; }

  // ---------- the end of a drive ----------
  // the same kind of answer as Progress.finish, and stamp: { who, n: how many of it now, fresh: the first of its kind }
  function finish(d, difficulty, result, cheated) {
    const s = Save.data.special, out = { newStars: [false, false, false], record: false, parts: [], shape: null, first: false, stamp: null };
    if (cheated) return out;
    delete Save.data.fails[d.id];
    if (result.shape && !Save.data.album.includes(result.shape)) { Save.data.album.push(result.shape); out.shape = result.shape; }
    if (d.id === s.id) {
      const before = Save.stars(d.id, difficulty).concat(), had = Save.isDone(d.id);
      Object.assign(out, Save.record(d.id, difficulty, result.stars, result.time));
      // a star is paid once a day, on whatever level; and when the clock went back to a day that was paid, nothing twice
      out.newStars = out.newStars.map((v, i) => v && !before[i] && !s.sent && !DIFFICULTIES.some((k) => k !== difficulty && Save.stars(d.id, k)[i]));
      if (!had && !s.sent) {
        out.first = true; s.count++; s.days = s.days.concat(s.day).slice(-KEPT);
        const who = d.special.who, n = s.stamps[who] = (s.stamps[who] || 0) + 1;
        out.stamp = { who, n, fresh: n === 1 };
      }
    }
    Save.write();
    return out;
  }

  // ---------- words ----------
  const person = (d) => STORY.people[d.special.who];
  // who speaks before the drive and what: the order, then a line for every question. The day decides between two ways to say it
  function before(d) {
    const c = SPECIAL.customers[d.special.who], v = Utils.hashText(d.id) >>> 4;
    return { who: d.special.who, order: tr(c.order), text: d.asks.map((a, i) => { const [id, kg] = Special.split(a), say = SPECIAL.asks[id].say; return tr(say[(v >> i) % say.length], { kg }); }).join(' ') };
  }
  const letter = (d) => ({ who: d.special.who, lines: [SPECIAL.customers[d.special.who].thanks], stamp: d.special.who });
  const stamps = () => Object.keys(SPECIAL.customers).map((who) => ({ who, n: Save.data.special.stamps[who] || 0, region: SPECIAL.customers[who].region }));

  return { is, practice, road, now, more, finish, isOpen, isNear, isSent: () => Save.data.special.sent || Save.isDone(Save.data.special.id), level, pick, can, idOf, list, groups, before, letter, person, stamps, TODAY, today };
})();
