'use strict';

// Hill Courier — how a failure is told and what Greta the mechanic says about it. Loaded after data/story.js, which it adds to.
// Every text here is a key of the language tables (tools/texts-check.js). Used by ui/result.js, ui/scout.js.

// A joke first, then the plain cause. The keys are the causes of sim/ (Sim.fail). A cause may have words of its own for an event, a
// cargo (when the bed carries only this kind) or a region: 'cause.event', 'cause.cargo', 'cause.region', tried in this order (failText).
STORY.fails = {
  // not from the sim: the player pressed the wrong pedal at the start (Flow.failed)
  wrongWay: { title: 'The post is over there!', text: 'That was backwards. The road goes to the right.' },
  tipBack: { title: 'Wheels up!', text: 'The machine tipped over backwards.' },
  tipFront: { title: 'Nose first!', text: 'The machine tipped over forwards.' },
  belly: { title: 'Like a turtle on a rock', text: 'It hangs on its belly, the wheels turn in the air.' },
  energy: { title: 'All gone!', text: 'No energy is left.' },
  mud: { title: 'The mud says: mine!', text: 'The machine is stuck in the mud.' },
  snow: { title: 'A very big snowman', text: 'The machine is stuck in the snow.' },
  sand: { title: 'A sandcastle with wheels', text: 'The machine is stuck in the sand.' },
  dust: { title: 'Gone in a puff', text: 'The machine is stuck in the moon dust.' },
  grip: { title: 'The wheels dance', text: 'The wheels spin, the machine stays.' },
  weak: { title: 'Uff!', text: 'The engine is too weak for this place.' },
  'weak.moon': { title: 'Wheels up!', text: 'The nose rises, and the pull is gone.' },      // never the engine: the pull eases off while the nose is up
  roof: { title: 'Bonk!', text: 'The machine is too tall to go under.' },
  bridge: { title: 'Crack!', text: 'The machine went down with the bridge.' },
  'bridge.snow': { title: 'Knock, knock, fish!', text: 'The ice broke under the machine.' },
  fell: { title: 'Aaaaa!', text: 'The machine fell into the gap.' },
  cargo: { title: 'The cargo went for a walk', text: 'Too much cargo is lost.' },
  'cargo.sheep': { title: 'Baa, bye!', text: 'Too many sheep hopped off.' },
  'cargo.balloons': { title: 'Up, up and away', text: 'The balloons flew off.' },
  // not from the sim: a cargo failure with every piece still in the bed (Flow.failed)
  cargoBroken: { title: 'All there. In pieces.', text: 'The cargo is ruined.' },
  'cargoBroken.eggs': { title: 'Who wants an omelette?', text: 'The eggs are broken.' },
  'cargoBroken.aquarium': { title: 'Low tide', text: 'Too much water is spilled.' },
  'cargoBroken.cake': { title: 'Now it is a pudding', text: 'The cake is ruined.' },
  trench: { title: 'Parked in a ditch', text: 'Both wheels are down in the trench.' },
  wall: { title: 'Hello, wall!', text: 'These wheels do not climb a wall.' },
  jump: { title: 'Almost a bird!', text: 'The jump was too short.' },
  event: { title: 'Too late!', text: 'It caught up with you.' },
  'event.race': { title: 'Beep, beep, hooray!', text: 'SkyDrop was there first.' },
  'event.rockfall': { title: 'Rolling stones', text: 'The rocks caught up with you.' },
  'event.avalanche': { title: 'Snow, special delivery', text: 'The avalanche caught up with you.' },
  'event.parcels': { title: 'The parcels deliver you', text: '1204 parcels caught up with you.' },
  'event.lava': { title: 'Hot on your heels', text: 'The lava caught up with you.' },
  drown: { title: 'Glug!', text: 'The machine went under water.' },
  burn: { title: 'Well done. Too well done!', text: 'The machine got too hot.' }
};

// Greta's hints: words, never the answer. All whose test fits are said in turn, the best first (hintFor): b is the build, q what the
// player met: { region, event: its type or null, cargo: [kinds], has(part): is it open, n, lacks: what the road asks for and the machine has not, met: what it asks for
// and the machine has (Needs.met), pool: it lies in a lake of lava }. of: what the hint talks about; when the road asks for that and the machine has it, the hint is not said.
// A list ends with one that always fits, or the clue of the road (STORY.clues) is said instead.
const misses = (q, k) => (q.lacks || []).includes(k) || ((q.lacks || []).includes('any') && ((((STORY.clues || {})[q.n] || {}).any || {}).like || '').includes(k));
STORY.hints = {
  // the machine turned over in the air: that is the pedals, not the shape. Said once at any level (Flow.failed)
  air: [{ when: (b, q) => q.region === 'moon', text: 'A jump takes seconds here. Let go of the gas and press the brake: it makes the machine level again.' }, { when: (b, q) => q.region !== 'moon', text: 'The pedals work in the air too: the gas lifts the nose, the brake drops it. Let go of the gas when you fly!' }],
  airFront: [{ when: (b, q) => q.region === 'moon', text: 'A jump takes seconds here. Let go of the gas and press the brake: it makes the machine level again.' }, { when: (b, q) => q.region !== 'moon', text: 'The pedals work in the air too: the brake drops the nose, a little gas lifts it again.' }],
  wrongWay: [{ when: () => true, text: 'The green pedal drives, the red one brakes and goes back.' }],
  tipBack: [
    { when: (b) => b.engineAt === 'rear', text: 'The nose is as light as a feather. Could something heavy move forward?' },
    { when: (b, q) => q.region === 'moon' && b.engineAt !== 'front', text: 'Up here nothing is heavy, not even your nose. What could hold it down?' },
    { when: (b) => b.engineHigh || b.energyHigh, text: 'Something heavy sits very high. Maybe lower?' },
    { when: (b) => b.length <= 2, of: 'length', text: 'A short dog likes to stand on its hind legs. A long dog does not.' },
    { when: (b) => b.clearance >= 2, of: 'clearance', text: 'High up there is a fine view. But on a steep hill? Maybe lower?' },
    { when: (b, q) => q.cargo.includes('anvil'), text: 'An anvil at the back pulls the nose up. What could hold the nose down?' },
    { when: (b) => b.energyAt === 'rear', text: 'The energy hangs at the back like a full rucksack. Must it sit there?' },
    { when: () => true, text: 'A little less gas at the steepest place helps too.' }
  ],
  tipFront: [
    { when: (b) => b.engineAt === 'front' && b.energyAt === 'front', text: 'Everything heavy sits in the nose. Maybe not everything?' },
    { when: (b) => b.length <= 1, of: 'length', text: 'It is so short that it turns somersaults. Maybe longer?' },
    { when: (b) => b.wheelR - b.wheelF >= 2, of: 'wheels', text: 'Little wheels in front, big ones behind: that way every road goes downhill.' },
    { when: () => true, text: 'The brake pushes the nose down. Let go of it before the machine kneels.' }
  ],
  belly: [
    { when: (b) => b.length >= 3 && b.clearance <= 2, of: 'length clearance', text: 'A long belly likes to lie down on humps. Maybe shorter? Or higher?' },
    { when: (b) => b.clearance <= 2, of: 'clearance', text: 'The belly scratches the hill. Maybe higher?' },
    { when: (b) => b.clearance > 2, of: 'length', text: 'So high, and still it sat down! Maybe shorter?' }
  ],
  energy: [
    { when: (b, q) => b.engine !== 'electric' && q.region === 'moon', of: 'engine energy', text: 'Without air an engine drinks for two: for itself and for its bottle. A battery never breathes.' },
    { when: (b, q) => b.energy === 'batSolar' && q.region === 'volcano', of: 'energy', text: 'How much sun is there in a cave? Your battery has counted: none.' },
    { when: (b, q) => b.engine === 'electric' && q.region === 'snow', of: 'engine energy', text: 'In the cold every battery only wants to sleep. Fuel does not freeze so quickly.' },
    { when: (b) => b.energy === 'tankS' || b.energy === 'batLight', of: 'energy', text: 'That was a very small lunch for such a long road.' },
    { when: (b) => b.engine === 'electric', text: 'An electric engine drinks when it rolls downhill. So let it roll!' },
    { when: () => true, text: 'You can roll downhill without gas. It is free!' }
  ],
  mud: [
    { when: (b) => b.gear === 'fast', of: 'gear', text: 'Thin wheels in mud are like a spoon in porridge.' },
    { when: (b) => b.gear !== 'tracks', of: 'gear', text: 'Mud swallows what is heavy and narrow.' },
    { when: () => true, of: 'mass', text: 'What is the heaviest thing on board? Does it have to come along?' }
  ],
  snow: [
    { when: (b) => b.gear !== 'tracks', of: 'gear', text: 'Snow carries what is wide and light. Ask any hare.' },
    { when: () => true, text: 'Keep rolling! Whoever stops in the snow gets a carrot for a nose.' }
  ],
  sand: [
    { when: () => true, text: 'Do not stop in the sand. Whoever stops is planted.' },
    { when: (b) => b.gear !== 'tracks', of: 'gear', text: 'A camel has wide feet and never stops to think. In the sand both help.' },
    { when: () => true, text: 'Take a run-up while the road is hard. Then the sand has no time to grab you.' }
  ],
  dust: [
    { when: (b) => b.gear !== 'tracks', of: 'gear', text: 'Ballet shoes sink in the dust. Snowshoes do not.' },
    { when: () => true, text: 'The dust only holds those who think it over. Come in with a run-up!' },
    { when: () => true, of: 'mass', text: 'What is the heaviest thing on board? Does it have to come along?' }
  ],
  grip: [
    { when: (b, q) => q.region === 'snow' && b.gear !== 'studs' && !misses(q, 'gadget'), of: 'gear', text: 'Ice laughs at smooth soles. A cat would put out its claws.' },
    { when: (b, q) => b.gear === 'sticky' && q.region === 'canyon', of: 'gear', text: 'Sticky wheels full of sand stick to nothing. They would love a puddle.' },
    { when: (b, q) => !misses(q, 'gear') && !misses(q, 'gadget') && b.engineAt === 'front' && b.energyAt === 'front', text: 'All the weight is on one end. The other wheels only tickle the road.' },
    { when: (b, q) => !misses(q, 'gear') && !misses(q, 'gadget'), text: 'Less gas, more grip. Strange, but true.' }
  ],
  weak: [
    { when: (b, q) => q.region === 'moon' && b.length <= 2, of: 'length', text: 'A short dog likes to stand on its hind legs. A long dog does not.' },
    { when: (b, q) => q.region === 'moon' && b.clearance >= 2, of: 'clearance', text: 'High up there is a fine view. But on a steep hill? Maybe lower?' },
    { when: (b) => b.engine === 'turbo', text: 'The turbo is a late riser. Wake it up before the hill, not on it.' },
    { when: (b, q) => !misses(q, 'engine') && (b.wheelF >= 3 || b.wheelR >= 3), of: 'wheels', text: 'Big wheels are fast, but hard to turn. Maybe smaller?' },
    { when: (b, q) => b.engine !== 'diesel' && q.has('diesel') && q.has('electric') && q.has('turbo'), of: 'engine', text: 'One engine runs, one hurries, one hums, and one pulls. Which one is it?' },
    { when: (b, q) => !misses(q, 'engine'), of: 'mass', text: 'Too much luggage for this engine. Maybe lighter?' }
  ],
  roof: [
    { when: () => true, of: 'clearance', text: 'You can duck. Can your machine? Maybe lower?' },
    { when: (b) => b.wheelF >= 3 || b.wheelR >= 3, of: 'wheels', text: 'Whoever wears high shoes must bow lower.' }
  ],
  bridge: [
    { when: (b, q) => q.region === 'snow', of: 'mass', text: 'Thin ice counts kilograms too, all of them. Maybe lighter?' },
    { when: (b, q) => q.region !== 'snow', of: 'mass', text: 'The bridge has counted your kilograms. Maybe lighter? Or faster?' },
    { when: () => true, of: 'mass', text: 'What is the heaviest thing on board? Does it have to come along?' }
  ],
  fell: [{ when: (b, q) => !misses(q, 'gadget'), text: 'A run-up is half of the jump.' }],
  cargo: [
    { when: (b, q) => q.cargo.includes('sheep') && b.bed < 2, of: 'bed', text: 'A sheep looks for the lowest fence. How high is yours?' },
    { when: (b, q) => q.cargo.includes('balloons'), of: 'gadget bed', text: 'Balloons want to go up, and the wind helps them. What could hold them?' },
    { when: (b) => b.bed < 2, of: 'bed', text: 'Your bed is like a plate. Some things would rather have a bowl.' },
    { when: () => true, text: 'The cargo flies when the machine flies. Softer over the top!' }
  ],
  cargoBroken: [
    { when: (b, q) => q.cargo.includes('aquarium'), text: 'Water does not like surprises. Start gently, stop gently.' },
    { when: (b, q) => q.cargo.includes('fireworks'), text: 'Fireworks and a hot floor do not like each other. Do not stand there!' },
    { when: () => true, text: 'Some cargo wants to be carried like a sleeping cat. Slower over the bumps!' },
    { when: (b) => b.bed < 1, of: 'bed', text: 'Your bed is like a plate. Some things would rather have a bowl.' }
  ],
  trench: [
    { when: (b) => b.wheelF <= 2 && b.wheelR <= 2, of: 'wheels', text: 'Small feet fall into small holes.' },
    { when: () => true, of: 'length', text: 'A long dog steps over the ditch. A short one takes a bath.' }
  ],
  wall: [
    { when: (b, q) => q.region !== 'canyon' && !misses(q, 'gear'), of: 'gear', text: 'A fly can do it. What does a fly have on its feet? Or go back and take the other way.' },
    { when: (b, q) => q.region !== 'canyon' && !misses(q, 'gear'), text: 'Come to the wall slowly, then brake: you roll back. The old planks crack, and there is a road below.' }
  ],
  jump: [
    { when: (b) => b.clearance <= 1, text: 'A run-up is half of the jump. And low machines find a door under it.' },
    { when: (b) => b.clearance > 1, text: 'A run-up is half of the jump.' },
    { when: (b) => b.clearance > 1, of: 'clearance', text: 'Under the jump there is a little door. Tall guests bump their heads there.' }
  ],
  event: [
    { when: (b, q) => q.event === 'race', text: 'He flies faster than you drive. But he keeps picking up his parcel.' },
    { when: (b, q) => q.event === 'rockfall', of: 'mass', text: 'Stones roll faster and faster. What on board is slowing you down?' },
    { when: (b, q) => q.event === 'avalanche', text: 'Snow never brakes. On the way down you need not brake either.' },
    { when: (b, q) => q.event === 'parcels', of: 'gear wheels', text: 'They have waited for years, and now they are in a hurry. Which wheels are in a hurry too?' },
    { when: (b, q) => q.event === 'lava', text: 'Lava climbs slowly, but it takes no breaks. Better take none either.' },
    { when: () => true, of: 'mass', text: 'Do not look back! Every kilogram less is a step faster.' }
  ],
  drown: [
    { when: (b, q) => q.region !== 'snow', of: 'clearance', text: 'High feet stay dry.' },
    { when: (b, q) => b.gadget !== 'floats' && q.has('floats'), of: 'gadget', text: 'A duck does not drive through the water. What does a duck do?' }
  ],
  burn: [
    { when: (b, q) => q.pool, text: 'That was no floor, that was soup. Nobody dances on soup. Is there another way?' },
    { when: (b, q) => q.region === 'volcano' && !q.pool, text: 'The floor is hot. Dance over it, do not stand on it!' },
    { when: (b, q) => b.engine === 'turbo' && !q.pool, text: 'A turbo at full gas is an oven. A cooler engine is a calmer engine.' },
    { when: (b, q) => !q.pool, text: 'Let it catch its breath: off the gas for a moment.' }
  ]
};

// ---- added in session 4b, after a fresh player drove No. 16 to 30. put: an entry that comes before the older ones ----
Object.assign(STORY.fails, {
  'cargoBroken.fireworks': { title: 'The party began too early', text: 'The fireworks went off on the way.' },
  'cargoBroken.lamp': { title: 'Lights out', text: 'The lamp is broken.' },
  'cargoBroken.drone': { title: 'Beep. Crunch.', text: 'SkyDrop fell to pieces.' }
});
{
  const put = (cause, ...list) => STORY.hints[cause].unshift(...list), summit = (q) => q.region === 'summit';
  put('cargoBroken', { when: (b, q) => q.cargo.includes('fireworks') && b.engine !== 'electric', of: 'engine', text: 'Fireworks, and beside them an engine that burns! Which engine stays cool?' });
  put('cargo', { when: (b, q) => q.cargo.includes('fireworks') && b.engine !== 'electric', of: 'engine', text: 'Fireworks, and beside them an engine that burns! Which engine stays cool?' });
  // the jumps of the summit: the machine is the other half of the jump
  STORY.hints.fell.push(
    { when: (b, q) => summit(q) && b.gadget !== 'wing', of: 'gadget', text: 'The other half is the machine. An iron and a bird jump off the same hill. Who flies farther?' },
    { when: (b, q) => summit(q) && (b.gear !== 'fast' || b.wheelR < 3), of: 'gear wheels', text: 'Look at the speed at the edge. What would run faster than these wheels?' },
    { when: (b, q) => summit(q), of: 'mass', text: 'Every kilogram falls down. Which ones do you not need up there?' });
  // one gear is not enough: the mailbox
  const boots = { when: (b, q) => summit(q) && !b.spare, of: 'gear', text: 'Boots for the ice, boots for the mud. At a mailbox you can change your shoes, if you have packed a second pair.' };
  put('mud', boots); put('snow', boots);
  put('grip', { when: (b, q) => summit(q) && b.gear !== 'studs' && b.gear !== 'tracks', of: 'gear', text: 'Ice laughs at smooth soles. A cat would put out its claws.' }, boots);
}

// ---- added in session 4d: No. 12 asks for other wheels, not for another drive, No. 14 has a canyon that only the slow and heavy do not cross ----
STORY.hints.sand.unshift({ when: (b, q) => q.region === 'canyon' && b.gear !== 'tracks' && b.wheelF <= 2, of: 'gear wheels', text: 'High heels sink in the sand, big feet do not. What does your machine have on its feet?' });
STORY.hints.fell.unshift({ when: (b, q) => q.region === 'canyon' && (b.gear === 'tracks' || b.engine === 'diesel'), of: 'gear engine', text: 'Only the quick ones fly. What on board is slow, or heavy?' });

// ---- added in session 4c: the load was cooked, the card shows by whom (ui/result.js, cookedBy) ----
STORY.fails.cooked = { title: 'The party began too early', text: 'The fireworks got too hot. Look who heated them!' };
// the ceiling: no bed is deep enough there
STORY.hints.cargo.unshift({ when: (b, q) => q.region === 'volcano' && q.cargo.includes('sheep') && b.gear === 'sticky' && b.gadget !== 'magnet', of: 'gadget', text: 'On the ceiling every bed is upside down, the deepest one too. What could hold the load there?' });

// ---- what bars the road (sim/barriers.js). {own} and {max}: what the gate has read and what is written on it (Barriers.words) ----
Object.assign(STORY.fails, {
  bog: { title: 'Good evening, frog!', text: 'The machine sank in the bog.' },
  noAir: { title: 'Cough, cough!', text: 'The engine cannot breathe in this air.' },
  fence: { title: 'Cluck!', text: 'The fence is too high to drive over.' },
  tooHeavy: { title: 'Somebody had a big breakfast', text: 'Too heavy: {own} kg. The limit is {max} kg.' },
  tooLight: { title: 'Light as a feather', text: 'Too light: {own} kg. The scale wants {max} kg.' },
  tooLong: { title: 'The tail stays outside', text: 'Too long: {own} m. The lock has room for {max} m.' },
  tooShort: { title: 'One button too far', text: 'Too short: {own} m. The buttons are {max} m apart.' },
  tooTall: { title: 'Donk!', text: 'Too high: {own} m. The beam hangs at {max} m.' },
  tooLow: { title: 'Belly on a stump', text: 'Too low: {own} cm of air under the belly. The stumps are {max} cm high.' },
  smallWheels: { title: 'Plop!', text: 'Wheels of {own} cm fall between the bars. From {max} cm on they roll over.' }
});
Object.assign(STORY.hints, {
  bog: [
    { when: (b) => b.gear !== 'tracks', text: 'You can hurry through mud. A bog has more patience than you have hurry.' },
    { when: (b) => b.gear !== 'tracks', text: 'Four small feet sink. One long foot does not. Who walks on such feet?' },
    { when: () => true, of: 'mass', text: 'What is the heaviest thing on board? Does it have to come along?' }
  ],
  noAir: [
    { when: () => true, text: 'The canary wears a mask. Who on board still needs to breathe?' },
    { when: () => true, text: 'A candle goes out in there. An engine with a fire inside does the same.' },
    { when: () => true, text: 'What turns the wheels without any fire at all?' }
  ],
  fence: [
    { when: (b) => b.gadget === 'spring', text: 'You have the spring on board! Stop close to the fence, and then up you go.' },
    { when: (b) => b.gadget !== 'spring', text: 'The hen sleeps on. A run-up does not impress her at all.' },
    { when: (b) => b.gadget !== 'spring', text: 'How does a frog get over a fence? It takes no run-up.' }
  ],
  tooHeavy: [
    { when: () => true, text: 'The scale counts everything: the engine, the wheels, even the lunch in the tank. What could stay at home?' },
    { when: () => true, text: 'Small wheels, a short frame, little iron: a mosquito would get through.' }
  ],
  tooLight: [
    { when: () => true, text: 'The scale has not even noticed you. What in the garage is really heavy?' },
    { when: () => true, text: 'For once, take all the heavy things along!' }
  ],
  tooShort: [
    { when: () => true, text: 'Front wheels on one button, back wheels on the other, both at once. Who has such long legs?' },
    { when: (b) => b.length < 4, text: 'A dachshund would do it lying down.' },
    { when: (b) => Math.max(b.wheelF, b.wheelR) < 4, text: 'Big wheels reach a little farther too.' }
  ],
  tooTall: [
    { when: () => true, text: 'The beam does not move up for anybody. Who can duck?' },
    { when: () => true, text: 'How does a cat get under a sofa? It does not jump.' }
  ],
  tooLow: [
    { when: () => true, text: 'The wheels have room on both sides. It is the belly that bumps.' },
    { when: () => true, text: 'Walk over the stumps like a stork, not like a crocodile!' },
    { when: (b) => b.clearance < 3 && Math.max(b.wheelF, b.wheelR) > 2, text: 'Big wheels do not lift the belly. What does?' }
  ],
  smallWheels: [
    { when: () => true, text: 'A cow does not dare to walk here, and a small wheel should not either.' },
    { when: (b) => b.wheelF !== b.wheelR, text: 'One pair of wheels rolls over, the other one falls in. Look at both!' },
    { when: () => true, text: 'A coin falls through a grating. A plate does not.' }
  ],
  tooLong: [
    { when: () => true, text: 'The second arm opens only when the first one is shut. And your tail still stands under it.' },
    { when: () => true, text: 'The dachshund has to wait outside. Who fits into a small room?' },
    { when: (b) => Math.max(b.wheelF, b.wheelR) >= 2, text: 'Wheels stick out too, and big ones stick out more.' }
  ]
});

// ---- what a road asks for, said plainly. A delivery may have `needs` (data/tracks/, checked by tools/gate-check.js): { gear: ['tracks'], clearance: [0, 1], maxMass: 400,
// any: [{ gear: ['studs'] }, { gadget: ['winch'] }] }; two gears: any: [{ gear: ['studs'], spare: ['tracks'] }, { gear: ['tracks'], spare: ['studs'] }].
// Who has failed often enough and still drives without it is told in one plain sentence instead of a riddle; never on Hard ----
STORY.needs = {
  after: { easy: 3, medium: 6, hard: null },                       // from this failure on
  part: {
    tracks: 'This road asks for tracks.', studs: 'This road asks for studs.', sticky: 'This road asks for sticky wheels.', fast: 'This road asks for fast wheels.', plain: 'This road asks for plain wheels.',
    electric: 'Only an electric engine gets through here.', diesel: 'This road asks for a diesel engine.', turbo: 'This road asks for a turbo engine.', petrol: 'This road asks for a petrol engine.',
    tankL: 'It is a long way: take the large tank.', batHeavy: 'It is a long way: take the heavy battery.', batSolar: 'The sun helps here: take the solar battery.', batQuick: 'The downhill parts pay here: take the quick battery.',
    spring: 'Only the jump spring helps here.', winch: 'Only the winch gets you up here.', booster: 'Only the booster is strong enough here.', floats: 'Only floats get you over the water here.', magnet: 'Only the cargo magnet holds the load here.', wing: 'Only a wing carries you far enough here.'
  },
  several: 'One of these helps here: {list}.', both: 'Take both with you: {list}.',
  // below the middle, above it, the middle itself
  length: ['Only a short machine gets through here.', 'Only a long machine gets through here.', 'Not too short and not too long: the middle is right here.'],
  clearance: ['Only a low machine gets through here.', 'Only a high machine gets through here.', 'Not too low and not too high: the middle is right here.'],
  wheels: ['This road asks for small wheels.', 'This road asks for big wheels.', 'This road asks for middle-sized wheels.'],
  bed: 'This road asks for a deep bed.', maxMass: 'Only a light machine gets through here.', minMass: 'Only a heavy machine gets through here.'
};
const Needs = {
  // does the machine have what `needs` asks for under the key k? The same rules as in tools/gate-check.js
  holds(b, k, l) {
    return k === 'any' ? l.some((n) => Object.keys(n).every((q) => Needs.holds(b, q, n[q]))) : k === 'maxMass' ? Build.geometry(b).mass <= l : k === 'minMass' ? Build.geometry(b).mass >= l : k === 'maxSize' ? Build.geometry(b).size <= l : k === 'minSize' ? Build.geometry(b).size >= l : k === 'wheels' ? l.includes(Math.max(b.wheelF, b.wheelR)) : l.includes(b[k]) || (k === 'gear' && l.includes(b.spare));
  },
  say(k, l) {
    const T = STORY.needs;
    if (T.part[l[0]]) return l.length === 1 ? tr(T.part[l[0]]) : tr(T.several, { list: l.map((p) => tr(PART_TEXT[p].name)).join(', ') });
    if (k === 'any' && l[0].spare) return tr(T.both, { list: [l[0].gear[0], l[0].spare[0]].map((p) => tr(PART_TEXT[p].name)).join(' + ') });
    if (k === 'any') { const one = l.map((n) => Object.values(n)[0][0]); return one.every((p) => PART_TEXT[p]) ? Needs.say('', one) : Needs.say(Object.keys(l[0])[0], Object.values(l[0])[0]); }
    if (k === 'maxSize' || k === 'minSize') return tr(T.length[k === 'maxSize' ? 0 : 1]);
    if (T[k] && Array.isArray(l) && Array.isArray(T[k])) { const mid = l.reduce((a, v) => a + v, 0) / l.length; return tr(T[k][mid < 2 ? 0 : mid > 2 ? 1 : 2]); }
    return typeof T[k] === 'string' ? tr(T[k]) : '';
  },
  // the keys of `needs` that the machine does not hold
  lacks: (needs, build) => Object.keys(needs || {}).filter((k) => !Needs.holds(build, k, needs[k])),
  // what the road asks for and the machine has, as words a hint may be `of`: gear, engine, energy, gadget, bed, wheels, length, clearance, mass
  met(needs, build) {
    const word = { spare: 'gear', wheelF: 'wheels', wheelR: 'wheels', maxMass: 'mass', minMass: 'mass', maxSize: 'length', minSize: 'length' }, out = new Set();
    for (const k in needs || {}) if (Needs.holds(build, k, needs[k])) for (const q of k === 'any' ? needs[k].flatMap((n) => Object.keys(n)) : [k]) out.add(word[q] || q);
    return [...out];
  },
  // may the belly go one step down and still be what the road asks for?
  lower(needs, b) { const ok = (n) => !n.clearance || n.clearance.includes(b.clearance - 1); return b.clearance > 0 && ok(needs || {}) && ((needs || {}).any || []).every(ok); },
  // what the failure was about: the needs of road n that this cause shows
  shown: (n, cause) => Object.keys(STORY.clues[n] || {}).filter((k) => STORY.clues[n][k].on.split(' ').includes(cause)),
  // the sentence after so many failures: first what the last one was about, and after three more anything that is missing; null: not yet, or the machine has it all
  hint(needs, build, difficulty, tries, n, cause) {
    const from = STORY.needs.after[difficulty]; if (!needs || !from || tries < from) return null;
    const lacks = Needs.lacks(needs, build), now = lacks.filter((k) => Needs.shown(n, cause).includes(k)), open = (now.length || tries < from + 3 ? now : lacks).map((k) => { const c = (STORY.clues[n] || {})[k]; return c && c.plain ? tr(c.plain) : Needs.say(k, needs[k]); }).filter(Boolean);
    return open.length ? open[(tries - from) % open.length] : null;
  }
};

// ---- added in session 6b: the roads 11 to 20 ask for one thing each. put: before the older ones ----
STORY.fails.soaked = { title: 'Fish overboard!', text: 'The salt water came into the bed and spoilt the load.' };
STORY.hints.soaked = [
  { when: () => true, of: 'clearance', text: 'The water looked over the edge of your bed. Could the bed sit higher?' },
  { when: () => true, of: 'clearance', text: 'A heron walks through the river and stays dry. What is so long on a heron?' }
];
{
  const put = (cause, ...list) => STORY.hints[cause].unshift(...list);
  put('grip', { when: (b, q) => q.event === 'avalanche' && b.gadget !== 'booster', of: 'gadget', text: 'No wheel holds on a mirror, not even a cat\'s paw. What pushes without touching the ground?' });
  put('fell', { when: (b, q) => q.region === 'canyon' && b.engine !== 'turbo', of: 'engine', text: 'At the edge your engine hums. It should howl. Which one howls?' },
    { when: (b, q) => q.region === 'canyon' && b.gear !== 'fast' && b.wheelF <= 2 && b.wheelR <= 2, of: 'gear wheels', text: 'Little wheels turn and turn and get nowhere. Bigger ones, or ones made for speed?' },
    { when: (b, q) => q.event === 'avalanche' && b.gadget !== 'booster', of: 'gadget', text: 'No wheel holds on a mirror, not even a cat\'s paw. What pushes without touching the ground?' });
  put('energy', { when: (b, q) => q.region === 'canyon' && b.energy !== 'tankL', of: 'energy', text: 'No can, no shade, no socket. Who packs the biggest lunch?' });
  put('wall', { when: (b, q) => q.region === 'canyon', of: 'gear', text: 'A wall is no hill: a run-up does not help. Who walks up a wall every day?' });      // in the canyon there is no way round it
  put('wall', { when: (b, q) => q.region === 'canyon', of: 'gear', text: 'Spiders and flies climb here for breakfast. What do they have on their feet?' });
  put('drown', { when: (b, q) => q.region === 'snow' && b.gadget !== 'floats' && q.has('floats'), of: 'gadget', text: 'A duck does not drive through the water. What does a duck do?' });
}
// ---- round 5, the valley and the forest: the hill that asks for the pull of a diesel (4) and the one that the giant snail went up (8) ----
STORY.hints.weak.unshift({ when: (b, q) => q.region === 'valley' && b.engine !== 'diesel' && q.has('diesel'), of: 'engine', text: 'An ox is not fast, but it pulls everything. Which engine is the ox?' });
STORY.hints.grip.unshift(
  { when: (b, q) => q.region === 'forest' && b.gadget !== 'winch' && q.has('winch'), of: 'gadget', text: 'No wheel holds on snail slime. But there is a hook at the top. What does one hang on a hook?' },
  { when: (b, q) => q.region === 'forest' && b.gadget === 'winch', text: 'You have the winch on board! Drive up to the slime and press its button.' });
// ---- added in session 6c: the roads 21 to 33 ask for a part or a shape. put: before the older ones ----
{
  const put = (cause, ...list) => STORY.hints[cause].unshift(...list), ceiling = { when: (b, q) => q.region === 'volcano' && q.cargo.includes('sheep') && b.gear !== 'sticky', of: 'gear', text: 'No way round here, and the roof is the road. Which wheels hold on even upside down?' };
  put('burn', ceiling); put('wall', ceiling);
  put('fell', { when: (b, q) => q.region === 'summit' && b.gadget !== 'wing' && b.gadget !== 'booster', of: 'gadget', text: 'Here the jump does not ask for speed. What carries you in the air, or pushes you there?' });
  put('energy', { when: (b, q) => q.region === 'summit' && q.cargo.includes('lamp') && b.energy !== 'batHeavy' && b.energy !== 'batSolar', of: 'energy', text: 'A hundred metres up, and no can. Who carries the biggest lunch? Or who eats sunshine?' });
  put('tooLow', { when: (b, q) => q.region === 'moon' && b.gadget !== 'spring', of: 'gadget', text: 'On the Moon a frog hops over a whole garden.' });
}

// ---- round 5, session 8a: the player finds the machine. Road by road (spec/clues.md): what the road asks for (a key of its `needs`), on: the failures that show it, say:
// the riddles that come before the general ones while the machine lacks it. With two answers (`any`) the riddle hints at both; plain: the plain sentence, where the one made from
// `needs` would name only the first answer; like: the general riddles about these keys are held back as well. The plain sentence (STORY.needs) names first what the last failure was about ----
STORY.clues = {
  4: { any: { on: 'weak grip energy tipBack', say: ['Listen on the hill: puff, puff, puff, silence. One who got up here said: tok, tok, tok. Another one took very small steps.'], plain: 'A diesel engine gets up here. Or a petrol engine with small wheels and the small tank.' } },
  5: { maxMass: { on: 'tooHeavy bridge', say: [] } },
  6: { any: { on: 'bog mud bridge', say: ['Pola says: wheels roll in there, but never out. What else could roll? Or who is so light that the boards hold?'], plain: 'Tracks do not sink here. And the boards hold a light machine.' } },
  7: { clearance: { on: 'tooTall roof', say: ['Ugo\'s roots have never moved for anybody. So it is somebody else\'s turn.'] } },
  8: { gadget: { on: 'grip weak tipBack', say: ['Do not look at the slime. Look at the top of the hill! Who put that there, and what for?'] } },
  9: { maxSize: { on: 'tooLong', say: ['Sheep go into the lock one after another. Your machine wants to bring its tail along at once.'] } },
  10: { gadget: { on: 'fence', say: ['SkyDrop asked: "Will you hop?" He thought that it was a joke.'] } },
  11: { clearance: { on: 'soaked drown', say: [] } },
  12: { energy: { on: 'energy', say: ['Everybody on this road runs dry, always at the same place. What did they all forget to pack?'] },
    any: { on: 'sand', say: ['Omar says: the sand eats small wheels for breakfast.'] } },
  13: { any: { on: 'wall', say: ['A fly walks up this wall every morning. Ella\'s piano went up too, and a piano does not walk. Look at the top of the wall!'] } },
  14: { engine: { on: 'fell jump', say: ['SkyDrop says: "For this canyon I take my loudest motor." For once he is right.'] },
    any: { on: 'fell jump', say: [] } },
  16: { any: { on: 'grip weak', like: 'gear', say: ['The cat of Lars walks up there every day. Look at her paws! And at New Year a rocket went up. It did not walk at all.'] } },
  17: { clearance: { on: 'roof tooTall', say: ['The glacier will not pull in its belly, not even for the post. Who else could make room?'] },
    gear: { on: 'bog snow', say: ['The snow there is only a blanket. Under it sleeps a bog, and it likes round feet.'] } },
  18: { maxMass: { on: 'bridge drown', say: ['The fish can count. They count you, the pipes and every spoon on board.'] } },
  19: { gadget: { on: 'drown', say: ['The ducks cross this river every morning. Not one of them has asked about the bridge.'] } },
  20: { gadget: { on: 'grip fell weak jump', say: ['Karla says: no wheel holds on her jump. So let the wheels rest for a moment.'] } },
  21: { engine: { on: 'noAir', say: ['Professor Zita\'s candle goes out after two steps. What on board is a candle too?'] },
    clearance: { on: 'tooTall roof', say: [] } },
  22: { gear: { on: 'wall burn', say: ['Spiders and flies climb here for breakfast. What do they have on their feet?'] },
    gadget: { on: 'cargo', say: ['Ole asks who will hold the sheep up there. He has only two hands, and both are asleep.'] } },
  23: { any: { on: 'smallWheels', say: ['The guest who lost his shoes had very small feet.'] },
    clearance: { on: 'tooLow belly', say: ['The stumps are still warm. Who would like to lie down on them?'] } },
  24: { maxSize: { on: 'tooLong', say: [] },
    engine: { on: 'cargoBroken cargo burn', say: ['SkyDrop says: "I do not burn, I only hum." He means his motor.'] } },
  26: { minMass: { on: 'tooLight cargo tipBack', say: ['The goat flew, and its owner flew. The church tower stayed where it was. Why?'] } },
  27: { any: { on: 'grip bog mud snow', say: ['Igor says: no wheel gets on with both halves. He did not say that you may bring only one pair.'] } },
  28: { gadget: { on: 'fell jump', say: ['On the slide all wheels are equally fast, and then they all fall equally deep. Who does not fall?'] } },
  29: { minSize: { on: 'tooShort', say: [] },
    gadget: { on: 'fence', say: ['These hens live high up. They have seen many run-ups and are not afraid of any.'] } },
  30: { engine: { on: 'noAir', say: [] },
    energy: { on: 'energy', say: [] },
    any: { on: 'grip bog mud snow', say: ['First the bog, then the ice. Whoever wears the same shoes for both needs a lot of time.'] } },
  31: { minSize: { on: 'tooShort', say: [] },
    clearance: { on: 'tooTall roof', say: ['Whoever built this road was very short. And he liked sausages: long and low.'] } },
  32: { gadget: { on: 'fell jump grip weak', say: ['SkyDrop has four rotors, but up there they have no air to stir. What pushes where there is no air and no road?', 'At New Year something flies up over the village, and it has neither wheels nor wings. On the Moon you would weigh less than it pushes.'] } },
  33: { any: { on: 'tooLow belly', say: ['You can step over a garden, or hop over it. Only do not lie down in it.'] } }
};
// what is said over the road when a machine does not get on (HUD.nudge), by the cause; any: for every cause. who: null is the driver
STORY.calls = {
  grip: [{ who: 'greta', text: 'You are polishing the hill. It already shines!' },
    { who: null, text: 'The wheels are dancing. I am only watching.' }],
  weak: [{ who: 'greta', text: 'The engine says please. The hill says no.' },
    { who: null, text: 'Uff. Uff. Is there a lift here?' }],
  fence: [{ who: null, text: 'Hello? Would the hen open the door, please?' },
    { who: 'greta', text: 'The hen has opened one eye. Now it is asleep again.' }],
  wall: [{ who: null, text: 'Hm. The road goes on up there. And I am down here.' },
    { who: 'greta', text: 'Push as long as you like. That wall was here first.' }],
  any: [{ who: null, text: 'I know this stone by now. We say hello to each other.' },
    { who: 'greta', text: 'A snail has just overtaken you. It waved.' },
    { who: null, text: 'If I wait here, will the road come to me?' },
    { who: 'greta', text: 'I have put the kettle on. Shall we look at the machine?' },
    { who: 'greta', text: 'That is enough for today, says the road. What do you say?' }]
};
// a limit without a gate: the figures come from Barriers.words
Object.assign(STORY.fails, {
  thinIce: { title: 'Knock, knock, fish!', text: 'Too heavy: {own} kg. The ice carries {max} kg.' },
  weakBridge: { title: 'Crack!', text: 'Too heavy: {own} kg. The bridge carries {max} kg.' },
  lowRoof: { title: 'Bonk!', text: 'Too high: {own} m. The way is {max} m high.' }
});

// ---- session 9b: what the driver can do. say: riddles, from the same failure on as the others; plain: plain words from STORY.needs.after on, when no plain sentence about the machine is due
// (Needs.hint). A machine that has all that its road asks for hears these first. q.low: may the belly go one step down here? ----
{
  const moon = (b, q) => q.region === 'moon', earth = (b, q) => q.region !== 'moon', any = () => true;
  const soft = { say: [{ when: any, text: 'Soft ground is like a queue: whoever stops has lost his place.' }],
    plain: [{ when: any, text: 'Take a run-up on the hard road and keep the gas down until the soft ground is behind you.' }] };
  const edge = [{ when: (b) => b.gadget === 'booster', text: 'Full gas up to the edge, and press the button of the booster when you take off.' }, { when: (b) => b.gadget !== 'booster', text: 'Full gas up to the very edge, and do not brake in front of it.' }];
  const hump = { when: moon, text: 'Up here every hump is a ski jump. And ski jumpers do not come down on their wheels.' };
  STORY.drive = {
    tipFront: {
      say: [hump, { when: any, text: 'A hump kicks like a horse. The faster you come, the harder it kicks.' }],
      plain: [{ when: (b, q) => q.low, text: 'Let go of the gas before the humps, or lower the belly one step.' }, { when: any, text: 'Roll over the humps slowly, without gas and without the brake.' }]
    },
    tipBack: {
      say: [hump, { when: any, text: 'The gas lifts the nose. Whoever looks only at the sky does not see the road.' }],
      plain: [{ when: any, text: 'Give the gas in short bits on the steep hill. When the nose rises, let go of it.' }]
    },
    belly: {
      say: [{ when: any, text: 'Whoever creeps over a hump stays on top of it. Whoever rolls is already over.' }],
      plain: [{ when: any, text: 'Keep the machine rolling over the humps, and do not stop on top of one.' }]
    },
    energy: { say: [], plain: [{ when: any, text: 'Let go of the gas on every downhill and roll. Full gas all the time empties the store.' }] },
    mud: soft, snow: soft, sand: soft, dust: soft,
    grip: {
      say: [{ when: any, text: 'Wheels that spin only polish the road.' }],
      plain: [{ when: (b) => b.gadget === 'winch', text: 'Drive as far up as you can, then press the button of the winch.' }, { when: (b) => b.gadget === 'booster', text: 'Take a run-up, and press the button of the booster at the foot of the hill.' },
        { when: (b) => b.gadget !== 'winch' && b.gadget !== 'booster', text: 'Take a run-up, then give only a little gas: wheels that spin do not pull.' }]
    },
    weak: {
      say: [{ when: moon, text: 'The gas lifts the nose. Whoever looks only at the sky does not see the road.' }, { when: earth, text: 'For who comes with a run-up, a hill is only half as high.' }, { when: earth, text: 'The hill does not run away. You may roll back and begin again.' }],
      plain: [{ when: moon, text: 'Give the gas in short bits on the steep hill. When the nose rises, let go of it.' }, { when: earth, text: 'Take a run-up and keep the gas down from the foot of the hill to the top.' }]
    },
    fell: { say: [{ when: any, text: 'The gap measures your speed at the edge. It does not listen to excuses.' }], plain: edge },
    jump: { say: [], plain: edge },
    trench: { say: [], plain: [{ when: any, text: 'Drive over the ditch with speed. Whoever creeps falls in.' }] },
    bridge: { say: [{ when: any, text: 'Old boards like guests who do not stay long.' }], plain: [{ when: any, text: 'Drive over the boards without a stop.' }] },
    cargo: { say: [{ when: any, text: 'The load has no seat belt. It only knows how you drive.' }], plain: [{ when: any, text: 'Let go of the gas before every top, so that the wheels stay on the road.' }] },
    cargoBroken: {
      say: [{ when: any, text: 'The load has no seat belt. It only knows how you drive.' }],
      plain: [{ when: (b, q) => q.cargo.includes('fireworks'), text: 'Drive over the hot ground without a stop, and slowly over the bumps.' }, { when: (b, q) => !q.cargo.includes('fireworks'), text: 'Drive slowly over the bumps, and land on all wheels after a jump.' }]
    },
    fence: { say: [], plain: [{ when: (b) => b.gadget === 'spring', text: 'Stop close to the fence, then press the button of the jump spring.' }] },
    wall: { say: [], plain: [{ when: (b) => b.gear === 'sticky', text: 'Come to the wall slowly, and keep the gas down all the way up.' }, { when: (b, q) => b.gear !== 'sticky' && b.gadget === 'winch' && q.met.includes('gadget'), text: 'Stop at the foot of the wall, then press the button of the winch.' }] },
    event: { say: [], plain: [{ when: any, text: 'Do not stop at all, and do not brake downhill.' }] },
    burn: {
      say: [{ when: (b, q) => q.pool, text: 'The fire lives downstairs. The road lives upstairs.' }],
      plain: [{ when: (b, q) => !q.pool, text: 'Drive over the hot ground without a stop.' }, { when: (b, q) => q.pool && b.gear === 'sticky', text: 'Come to the wall slowly, and keep the gas down all the way up.' }]
    }
  };
}
// the words of STORY.drive that fit, in this order
const driving = (cause, what, build, q) => ((STORY.drive[cause] || {})[what] || []).filter((h) => h.when(build, q)).map((h) => h.text);
