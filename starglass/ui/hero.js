'use strict';

// Starglass — the hero's window (army, abilities, skills, gear, spells), the meeting of two heroes, the choice at a new level.
// HeroText: the lines about skills, gear and spells, used by other windows too.

const HeroText = {
  skill(id, step) { return tr(SKILLS[id].text, { n: SKILLS[id].by[step - 1] }); },
  BONUS: { drill: '+{n} Drill', cover: '+{n} Cover', focus: '+{n} Focus', breath: '+{n} Breath', sight: 'sees {n} tile further|sees {n} tiles further', oil: '+{n} oil a day', carry: '{n} more oil kept overnight', gold: '+{n} gold a day', xp: '{n} % more experience', spirit: '+{n} spirit in battle', ground: 'no step costs more than {n} oil' },
  bonus(id) { const b = ARTIFACTS[id].bonus; return UiThing.cap(Object.keys(b).map((k) => tr(this.BONUS[k], { n: b[k] })).join(', ')) + '.'; },
  trait(h) { const d = Heroes.data(h); return d.says ? tr(d.says, d.trait) : ''; },
  spell(id, h) { const S = SPELLS[id]; return tr(S.text, { n: fmtNum(h ? MapSpells.power(h, id) : Math.round(S.base + S.per)), rounds: S.rounds }); },
  // a spell of the map has its button here, grey with the reason when it cannot be cast now
  mapSpell(id, h) { const r = MapSpells.can(h, id); return UiParts.btn(esc(tr('Cast')), 'cast', { id, cls: r.ok ? 'main' : '', spend: true, why: r.ok ? '' : UiParts.say(r) }) + (r.ok ? '' : '<p class="why">' + esc(UiParts.say(r)) + '</p>'); },
  SLOT: { head: 'Head', eyes: 'Eyes', neck: 'Neck', cloak: 'Cloak', body: 'Body', main: 'Right hand', off: 'Left hand', belt: 'Belt', ring1: 'Ring', ring2: 'Other ring', boots: 'Boots', satchel: 'Satchel' }
};

UI.def('hero', {
  title: (a) => UiParts.name(World.hero(a.hero)), cls: 'wide hero',
  head: (a) => '<nav class="tabs">' + [['army', 'Army'], ['gear', 'Gear'], ['spells', 'Spells']].map(([k, n]) => '<button type="button" data-do="tab" data-id="' + k + '" aria-pressed="' + ((a.tab || 'army') === k) + '">' + esc(tr(n)) + '</button>').join('') + '</nav>',
  html(a) {
    const h = World.hero(a.hero), tab = a.tab || 'army', next = Heroes.xpFor(h.level + 1), from = Heroes.xpFor(h.level), c = G.castles.find((k) => k.guest === h.id && k.side === 'you');
    const side = '<aside>' + UiParts.hero(h.who, 104, 104) + '<p><b>' + esc(tr(CLASSES[Heroes.data(h).cls].name)) + '</b><br>' + esc(tr('level {n}', { n: h.level })) + '</p><div class="bar" title="' + esc(tr('{n} experience to the next level', { n: fmtNum(next - h.xp) })) + '"><i style="width:' + Math.round(clamp((h.xp - from) / (next - from), 0, 1) * 100) + '%"></i></div>' +
      '<small>' + esc(tr('{n} experience to the next level', { n: fmtNum(next - h.xp) })) + '</small><dl class="figures"><dt>' + esc(tr('Oil')) + '</dt><dd>' + Math.floor(h.oil) + '/' + h.oilMax + '</dd><dt>' + esc(tr('Glow')) + '</dt><dd>' + h.glow + '/' + Heroes.glowMax(h) + '</dd></dl></aside>';
    const level = h.offers.length ? '<div class="best"><p>' + esc(tr('A new level waits for your choice.')) + '</p>' + UiParts.btn(esc(tr('Choose')), 'level', { cls: 'main' }) + '</div>' : '';
    const army = '<section><div class="four">' + Object.keys(HERO_ABILITIES).map((k) => '<div title="' + esc(tr(HERO_ABILITIES[k].text)) + '">' + UiParts.icon(k) + '<b>' + Heroes.stat(h, k) + '</b><small>' + esc(tr(HERO_ABILITIES[k].name)) + '</small></div>').join('') + '</div>' +
      UiTroops.row('hero:' + h.id) + UiTroops.line(c) + '<ul class="skills">' + (HeroText.trait(h) ? '<li class="own">' + UiParts.icon('hint') + '<p>' + esc(HeroText.trait(h)) + '</p></li>' : '') +
      Object.keys(h.skills).map((s) => '<li>' + UiParts.lamps(h.skills[s]) + '<p><b>' + esc(tr(SKILLS[s].name)) + '</b> ' + esc(HeroText.skill(s, h.skills[s])) + '</p></li>').join('') + '</ul></section>';
    const worn = Object.keys(GEAR_SLOTS).filter((s) => h.gear[s]), empty = Object.keys(GEAR_SLOTS).filter((s) => !h.gear[s]);
    const piece = (id, what, data, label) => '<li><p><b>' + esc(tr(ARTIFACTS[id].name)) + '</b> <small>' + esc(tr(RANKS[ARTIFACTS[id].rank].name)) + '</small>' + esc(HeroText.bonus(id)) + '</p>' + UiParts.btn(esc(tr(label)), what, { data }) + '</li>';
    const gear = '<section>' + (h.bag.length ? '<h3>' + esc(tr('In the bag')) + '</h3><ul class="list">' + h.bag.map((id) => piece(id, 'wear', { id }, 'Put on')).join('') + '</ul>' : '') + (worn.length ? '<h3>' + esc(tr('Worn')) + '</h3><ul class="list">' + worn.map((s) => piece(h.gear[s], 'off', { slot: s }, 'Take off')).join('') + '</ul>' : '<p>' + esc(tr('No gear yet. Look for it on the map: guarded pieces are the best.')) + '</p>') +
      '<p class="muted">' + esc(tr('Free places: {list}', { list: empty.map((s) => tr(HeroText.SLOT[s])).join(', ') })) + '</p></section>';
    const spells = '<section>' + (h.spells.length ? '<ul class="list">' + h.spells.map((s) => '<li><p><b>' + esc(tr(SPELLS[s].name)) + '</b> <small>' + esc(tr('{n} glow', { n: SPELLS[s].map ? MapSpells.cost(h, s) : SPELLS[s].glow })) + '</small>' + esc(HeroText.spell(s, h)) + '</p>' + (SPELLS[s].map ? HeroText.mapSpell(s, h) : '') + '</li>').join('') + '</ul>' : '<p>' + esc(tr('No spells yet. A shrine on the map or a Reading Room in the castle teaches them.')) + '</p>') + '</section>';
    return '<div class="cols">' + side + '<div class="scroll" data-scroll="' + tab + '">' + level + { army, gear, spells }[tab] + '</div></div>';
  },
  on: { ...UiTroops.on,
    tab(d, a) { a.tab = d.id; },
    level(d, a) { UI.open('level', { hero: a.hero }); return false; },
    cast(d, a) { UI.close(); setTimeout(() => Play.cast(a.hero, d.id), 0); return false; },
    wear(d, a) { const r = Heroes.wear(World.hero(a.hero), d.id); if (!r.ok) UI.toast(UiParts.say(r), 'no'); },
    off(d, a) { const r = Heroes.takeOff(World.hero(a.hero), d.slot); if (!r.ok) UI.toast(UiParts.say(r), 'no'); }
  },
  closed() { UiTroops.pick = null; }
});

UI.def('meet', {
  title: () => tr('Two lamps meet'), cls: 'wide',
  html(a) {
    const one = (id, to) => {
      const h = World.hero(id), all = [...Object.keys(h.gear).map((s) => ({ id: h.gear[s], slot: s })), ...h.bag.map((k) => ({ id: k }))];
      return '<section class="meeting"><div class="who">' + UiParts.hero(h.who, 52, 52) + '<b>' + esc(UiParts.name(h)) + '</b></div>' + UiTroops.row('hero:' + id) +
        (all.length ? '<ul class="gearline">' + all.map((g) => '<li>' + UiParts.btn(esc(tr(ARTIFACTS[g.id].name)) + UiParts.icon('go'), 'give', { id: g.id, data: { from: id, to, slot: g.slot }, title: HeroText.bonus(g.id) }) + '</li>').join('') + '</ul>' : '') + '</section>';
    };
    return '<div class="scroll" data-scroll="meet"><div class="two">' + one(a.a, a.b) + one(a.b, a.a) + '</div>' + UiTroops.line(null) + '</div><div class="foot">' + UiParts.btn(esc(tr('Part')), 'close', { safe: true, cls: 'main' }) + '</div>';
  },
  on: { ...UiTroops.on, give(d) { const r = Heroes.give(World.hero(d.from), d.id, World.hero(d.to), d.slot); if (!r.ok) UI.toast(UiParts.say(r), 'no'); } },
  closed() { UiTroops.pick = null; }
});

UI.def('level', {
  title: (a) => tr('{name}: level {n}', { name: UiParts.name(World.hero(a.hero)), n: (World.hero(a.hero).offers[0] || World.hero(a.hero)).level }), cls: 'level',
  html(a) {
    const h = World.hero(a.hero), o = h.offers[0];
    if (!o) return '<p>' + esc(tr('Everything is chosen.')) + '</p><div class="foot">' + UiParts.btn(esc(tr('Close')), 'close', { safe: true }) + '</div>';
    if (!o.abilities.includes(a.ability)) a.ability = null;
    if (!o.skills.includes(a.skill)) a.skill = null;
    const card = (what, id, on, head, text) => '<button type="button" class="pick" data-do="' + what + '" data-id="' + id + '" aria-pressed="' + on + '">' + head + '<small>' + esc(text) + '</small></button>';
    return '<h3>' + esc(tr('One ability grows by 1')) + '</h3><div class="picks two">' + o.abilities.map((k) => card('ability', k, a.ability === k, UiParts.icon(k) + '<b>' + esc(tr(HERO_ABILITIES[k].name)) + ' ' + Heroes.stat(h, k) + ' + 1</b>', tr(HERO_ABILITIES[k].text))).join('') + '</div>' +
      (o.skills.length ? '<h3>' + esc(tr('One skill to learn')) + '</h3><div class="picks three">' + o.skills.map((s) => { const n = (h.skills[s] || 0) + 1; return card('skill', s, a.skill === s, UiParts.lamps(n) + '<b>' + esc(tr(SKILLS[s].name)) + '</b>', HeroText.skill(s, n)); }).join('') + '</div>' : '') +
      '<div class="foot">' + UiParts.btn(esc(tr('Later')), 'later', { safe: true }) + (o.rerolls ? UiParts.btn(esc(tr('Other skills')), 'other', { title: tr('Once at each level') }) : '') + UiParts.btn(esc(tr('Learn')), 'learn', { cls: 'main', spend: true, why: !a.ability ? tr('Choose one of the two abilities.') : o.skills.length && !a.skill ? tr('Choose one of the skills offered.') : '' }) + '</div>';
  },
  on: {
    ability(d, a) { a.ability = d.id; }, skill(d, a) { a.skill = d.id; },
    other(d, a) { const r = Heroes.reroll(World.hero(a.hero)); if (!r.ok) UI.toast(UiParts.say(r), 'no'); },
    later(d, a) { const h = World.hero(a.hero); h.later = h.offers.length ? h.offers[h.offers.length - 1].level : 0; UI.close(); return false; },
    learn(d, a) { const r = Heroes.pickLevel(World.hero(a.hero), { ability: a.ability, skill: a.skill }); if (!r.ok) { UI.toast(UiParts.say(r), 'no'); return true; } UI.close(); return false; }
  }
});
