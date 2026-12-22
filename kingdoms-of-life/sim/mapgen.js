'use strict';

// Kingdoms of Life — the reshuffle of a chapter's map (session 10e, spec/adventure.md › The reshuffle): each new game
// deals the map's things to its slots by the game's seed, so a second game is not a memory test, while the same seed
// always gives the same map (the bot and the checks rely on seeds; a save keeps the placed objects in G). HMM3-like and
// safe: the biomes, the capital, the currents, the whirlpools, the Lair and its boss never move. A map's `shuffle`
// lists groups { ids, slots }: the things named by `ids` (an object, with the neutral that guards it) are dealt to as
// many of the group's `slots`, [x, y] or [x, y, gx, gy] where the guard stands. A group holds things of one kind and
// one guard tier (the near ring stays easy: the first days' needs have their own groups close to the capital), and no
// two groups share a tile, so no layout puts two things on one tile (tools/map-check.js checks the slots and many
// seeds). The fossil bed picks one of `bedSlots` that is free and out of every guard's zone. The randomness is its own
// (mulberry32 of the seed), so the game's G.rng goes on as before. No DOM. Used by sim/state.js (newGame) and
// tools/map-check.js.

// a generator of numbers in [0, 1) for the map of a seed, apart from G.rng
function mapRandom(seed) {
  let a = ((seed >>> 0) ^ 0x10E5EED) >>> 0 || 1;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// the map's things placed for a game → { objects, neutrals, bed } (copies; md is not changed). `fixed` (or a map
// without `shuffle`) keeps the hand-made layout of the data, for tests that need it.
function placeMap(md, seed, fixed) {
  const objects = md.objects.map((o) => deepCopy(o)), neutrals = md.neutrals.map((n) => deepCopy(n));
  let bed = md.bed ? { x: md.bed.x, y: md.bed.y, card: md.bed.card || null } : null;
  if (fixed || !md.shuffle) return { objects, neutrals, bed };
  const rnd = mapRandom(seed);
  const byId = {}, guard = {};
  for (const o of objects) byId[o.id] = o;
  for (const n of neutrals) if (n.guards) guard[n.guards] = n;
  for (const g of md.shuffle) {
    const slots = g.slots.slice();
    for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = slots[i]; slots[i] = slots[j]; slots[j] = t; }
    g.ids.forEach((id, i) => {
      const o = byId[id], s = slots[i], n = guard[id];
      if (!o || !s) return;
      o.x = s[0]; o.y = s[1];
      if (n && s.length >= 4) { n.x = s[2]; n.y = s[3]; }
    });
  }
  if (bed && md.bedSlots) {
    const used = new Set(objects.map((o) => o.x + ',' + o.y).concat(neutrals.map((n) => n.x + ',' + n.y), [md.capital.x + ',' + md.capital.y]));
    const ok = md.bedSlots.filter(([x, y]) => !used.has(x + ',' + y) && !neutrals.some((n) => Math.abs(n.x - x) <= 1 && Math.abs(n.y - y) <= 1));
    if (ok.length) { const s = ok[Math.floor(rnd() * ok.length)]; bed = { x: s[0], y: s[1], card: bed.card }; }
  }
  return { objects, neutrals, bed };
}
