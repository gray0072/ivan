'use strict';

// Starglass — the artifacts (sim/heroes.js, ui/hero.js). `slot` is a kind of GEAR_SLOTS (a ring fits both ring
// slots). Bonuses: the four abilities, sight, oil, carry (oil kept overnight), gold a day, xp %, spirit (battle),
// ground (no step costs more than this).

const GEAR_SLOTS = { head: 'head', eyes: 'eyes', neck: 'neck', cloak: 'cloak', body: 'body', main: 'main', off: 'off', belt: 'belt', ring1: 'ring', ring2: 'ring', boots: 'boots', satchel: 'satchel' };
const RANKS = { plain: { name: 'Plain', worth: 1 }, fine: { name: 'Fine', worth: 2 }, rare: { name: 'Rare', worth: 4 }, relic: { name: 'Relic', worth: 8 } };

const ARTIFACTS = {
  wickhat:   { name: 'Hat with a Candle End',    slot: 'head',    rank: 'plain', bonus: { sight: 1 },           text: 'Smells of soup. Lights the next step.' },
  soot:      { name: 'Sooted Spectacles',        slot: 'eyes',    rank: 'plain', bonus: { focus: 1 },           text: 'For looking at things that look back.' },
  bluebell:  { name: 'Bell on a Blue Cord',      slot: 'neck',    rank: 'fine',  bonus: { spirit: 1 },          text: 'Nobody has ever run away from this sound.' },
  postcloak: { name: 'Winter Postman\'s Cloak',  slot: 'cloak',   rank: 'plain', bonus: { oil: 2 },             text: 'It knows every short cut and none of the inns.' },
  quilt:     { name: 'Waistcoat of Nine Quilts', slot: 'body',    rank: 'plain', bonus: { cover: 1 },           text: 'Each quilt has a name. They are all Greta.' },
  spanner:   { name: 'The Long Spanner',         slot: 'main',    rank: 'plain', bonus: { drill: 1 },           text: 'Fits every bolt and most arguments.' },
  potlid:    { name: 'Lid of the Great Pot',     slot: 'off',     rank: 'fine',  bonus: { cover: 2 },           text: 'The pot is still looking for it.' },
  keybelt:   { name: 'Belt of Small Keys',       slot: 'belt',    rank: 'fine',  bonus: { gold: 150 },          text: 'Somewhere there are a hundred small boxes.' },
  meltring:  { name: 'Ring of Meltwater',        slot: 'ring',    rank: 'plain', bonus: { breath: 1 },          text: 'Always a little wet.' },
  thimble:   { name: 'Copper Thimble',           slot: 'ring',    rank: 'fine',  bonus: { cover: 1, drill: 1 }, text: 'The smallest armour in the arsenal.' },
  corkboots: { name: 'Cork Boots',               slot: 'boots',   rank: 'fine',  bonus: { ground: 2 },          text: 'Snow and bog are no worse than a meadow.' },
  matches:   { name: 'Satchel of Dry Matches',   slot: 'satchel', rank: 'plain', bonus: { carry: 4 },           text: 'What is saved in the evening burns in the morning.' },
  firstlens: { name: 'The First Good Lens',      slot: 'eyes',    rank: 'rare',  bonus: { focus: 3 },           text: 'There were two hundred bad ones before it.' },
  pointer:   { name: 'The Lecturer\'s Pointer',  slot: 'main',    rank: 'rare',  bonus: { drill: 2, focus: 1 }, text: 'Points at the enemy. The enemy feels examined.' },
  almanac:   { name: 'An Almanac without an End', slot: 'satchel', rank: 'rare', bonus: { xp: 20 },             text: 'The last pages are blank. That is the good news.' },
  // the wood of mission 3 (session 3a)
  acorncap:  { name: 'Acorn-Cap Helmet',         slot: 'head',    rank: 'fine',  bonus: { cover: 2 },           text: 'One size. Ask no squirrel where it came from.' },
  barkcoat:  { name: 'Coat of Borrowed Bark',    slot: 'body',    rank: 'fine',  bonus: { cover: 1, carry: 3 }, text: 'The tree wants it back in spring.' },
  ladle:     { name: 'The Moot\'s Ladle',        slot: 'main',    rank: 'fine',  bonus: { drill: 1, spirit: 1 }, text: 'Everybody gets some. That is the whole trick.' },
  beelamp:   { name: 'A Hive in a Lantern',      slot: 'off',     rank: 'rare',  bonus: { focus: 2, breath: 1 }, text: 'The bees regard themselves as staff.' },
  treering:  { name: 'Ring of the Old Gentleman', slot: 'ring',   rank: 'rare',  bonus: { cover: 1, breath: 1, xp: 10 }, text: 'He says he has some four hundred more.' },
  mailbag:   { name: 'Mailbag of Three Winters', slot: 'satchel', rank: 'fine',  bonus: { gold: 200 },          text: 'Mostly bills. Some people have paid.' }
};
// six of the river (session 2a)
Object.assign(ARTIFACTS, {
  ferryskates: { name: 'The Ferryman\'s Skates', slot: 'boots',   rank: 'rare',  bonus: { oil: 4 },             text: 'He works in the summer and leaves in the winter.' },
  tollpurse:   { name: 'Purse of the Third Toll', slot: 'belt',    rank: 'fine',  bonus: { gold: 200 },          text: 'Nobody remembers what the third toll was for.' },
  ferrylamp:   { name: 'Lamp of the Night Ferry', slot: 'off',     rank: 'plain', bonus: { sight: 1, carry: 2 }, text: 'Still waiting for the last passenger.' },
  icegauge:    { name: 'The Honest Ice Gauge',    slot: 'main',    rank: 'rare',  bonus: { focus: 2, breath: 1 }, text: 'It has only two marks: yes, and swim.' },
  longscarf:   { name: 'Scarf Three Winters Long', slot: 'neck',   rank: 'fine',  bonus: { cover: 1, carry: 3 }, text: 'Knitted without looking up.' },
  sailcloak:   { name: 'Cloak of Sewn Sails',     slot: 'cloak',   rank: 'fine',  bonus: { cover: 1, oil: 2 },   text: 'Leans a little to the east on windy days.' }
});
