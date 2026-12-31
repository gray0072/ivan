'use strict';

// Starglass — what Ilva takes from one mission to the next (spec/rules.md › Between missions): her level up to the cap of the new mission
// (CARRY.level) with the lessons of her first levels, up to CARRY.spells spells and one piece of gear. No DOM. Used by ui/campaign.js.
//   Carry.of(hero) → what is remembered of her after a win: { level, xp, learned:[{ ability, skill }], spells, gear }
//   Carry.pack(kept, mission, { spells, piece }) → the `carry` of Turn.newGame · Carry.first(kept) → the picks nobody has changed yet
//   Carry.unpack(hero, carry): called by Turn.people

const Carry = {
  cap(mission) { return CARRY.level[mission] || 1; },
  // what she knows from the first day needs no place in the satchel
  own: (s) => (HEROES.ilva.spells || []).includes(s),
  of(h) { return { level: h.level, xp: h.xp, learned: deepCopy(h.learned || []), spells: h.spells.filter((s) => !Carry.own(s)), gear: [...Object.values(h.gear), ...h.bag] }; },
  // the stronger spells and the rarest piece first
  first(kept) {
    const rank = (a) => RANKS[ARTIFACTS[a].rank].worth;
    return { spells: kept.spells.filter((s) => SPELLS[s] && !this.own(s)).sort((a, b) => SPELLS[b].level - SPELLS[a].level).slice(0, CARRY.spells), piece: kept.gear.filter((a) => ARTIFACTS[a]).sort((a, b) => rank(b) - rank(a))[0] || null };
  },
  pack(kept, mission, take) {
    const level = Math.min(kept.level, this.cap(mission));
    return { level, xp: kept.level > level ? Heroes.xpFor(level) : kept.xp, learned: kept.learned.slice(0, level - 1),
      spells: take.spells.filter((s) => SPELLS[s] && kept.spells.includes(s)).slice(0, CARRY.spells), piece: kept.gear.includes(take.piece) ? take.piece : null };
  },
  // the levels are lived through again: what she learned then is learned, a choice she never made is still open
  unpack(h, carry) {
    const learned = carry.learned || [];
    h.offers = [];
    for (let v = h.level + 1; v <= carry.level; v++) {
      h.level = v;
      const l = learned[v - 2];
      if (!l) { Heroes.addOffer(h); continue; }
      h[l.ability]++;
      if (l.skill) h.skills[l.skill] = Math.min(SKILLS[l.skill].by.length, (h.skills[l.skill] || 0) + 1);
      h.learned.push({ ...l });
    }
    Heroes.freshOffers(h);
    h.xp = Math.max(h.xp, carry.xp || 0);
    for (const s of carry.spells || []) Heroes.learn(h, s);
    if (carry.piece) Heroes.takeArtifact(h, carry.piece);
    h.glow = Heroes.glowMax(h);
  }
};
