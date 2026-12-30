'use strict';

// School Defence — states to look at the screens with, for tools/ui-shots.js, tools/overlap-check.js and the console.
// It runs in the page BEFORE the game's scripts (Page.addScriptToEvaluateOnNewDocument). Two parts:
//  1. small stand-ins for what the rules, the data, the art and the render offer by spec/contracts.md. They are plain
//     properties of window, so a real file that is loaded declares the same name over its stand-in: with the whole
//     game in place none of them is used.
//  2. Fixtures.open(name): puts the game into a state and opens the screen. Fixtures.names() lists them; one entry
//     needs only what the contract says of the state, so it works with the stand-ins and with the real game.
// In the console of a page made ready by the tools: Fixtures.open('battle-boss').

(() => {
  const W = window;
  // ======================================================== the stand-ins
  W.LANES = 5; W.COLS = 9; W.SIM_DT = 1 / 30; W.S = null;

  const post = (id, name, opens, price, hp, desc, a, b, more) => ({ id, name, desc, opens, price, hp, kind: 'light', floor: false, tall: false, damage: 20, rate: 1, levels: [{}, {}, {}], a: { name: a[0], desc: a[1] }, b: { name: b[0], desc: b[1] }, ...more });
  W.POSTS = Object.fromEntries([
    post('chalk', 'Chalk Thrower', 1, 50, 100, 'Throws chalk at the first zombie in its lane.', ['Chalk storm', 'Two shots a second.'], ['Eraser cloud', 'Every 4th shot is a dusty eraser: zombies cough and cannot bang for 3 s.']),
    post('desk', 'Desk Wall', 3, 40, 400, 'Blocks the lane. Does not shoot.', ['Lockers', 'Twice the health, too tall to jump over, stops a cart.'], ['Springboard', 'Every 10 s throws the zombie banging on it back 3 cells.'], { damage: 0, rate: 0 }),
    post('balloon', 'Water Balloon Catapult', 6, 125, 100, 'Splashes a cell and the ones beside it. Hit zombies are wet.', ['Big bucket', 'The splash reaches 1.5 cells.'], ['Paint balloons', 'Painted zombies cannot see for 4 s: half speed, and a sign or a megaphone does not work.'], { damage: 40, rate: 0.33 }),
    post('soap', 'Soapy Floor', 8, 30, 0, 'Zombies on it walk at half speed; runners slip. Cannot be attacked.', ['Long slide', 'A zombie that slips slides back 2 cells.'], ['Super glue', 'Holds one zombie for 4 s every 8 s; stops carts and charges.'], { floor: true, damage: 0, rate: 0 }),
    post('tennis', 'Ball Launcher', 11, 100, 100, 'Four tennis balls a second. Good against the fast and the many.', ['Football cannon', 'Every 3 s a football: 60 heavy damage and a push back of 1 cell.'], ['Twin launcher', 'Shoots in the two lanes beside it too.'], { damage: 8, rate: 4 }),
    post('books', 'Book Tower', 13, 150, 200, 'Drops an encyclopedia on a zombie up to 3 cells ahead. Too tall to jump over.', ['Dictionary', 'Every 3rd book does 300 and breaks any armour whole.'], ['Shelf drop', 'A book hits every zombie within 2 cells ahead.'], { damage: 120, rate: 0.4 }),
    post('static', 'Static Generator', 16, 175, 100, 'A zap that jumps to 3 zombies in any lane, twice as strong on wet ones. Lights the yard.', ['Big coil', 'The zap jumps to 6 zombies.'], ['Magnet', 'Every 3 s pulls a bucket, a helmet or a sign off a zombie.'], { damage: 30, rate: 0.5 }),
    post('band', 'School Band', 18, 150, 100, 'A wave of sound pushes zombies back in three lanes.', ['Tuba', 'Pushes back 2 cells.'], ['Drums', 'A stun of 1.5 s instead of the push.'], { damage: 15, rate: 0.17 }),
    post('drone', 'Drone Pad', 22, 200, 100, 'A drone drops water bags along three lanes. Hits Balloon zombies.', ['Second drone', 'One more drone.'], ['Net', 'Every 8 s nets one zombie for 5 s.'], { damage: 50, rate: 0.5 }),
    post('foam', 'Foam Volcano', 24, 175, 100, 'A jet of foam hits every zombie up to 3 cells ahead.', ['Cola geyser', 'Every 5 s a burst: 150 damage.'], ['Fire extinguisher', 'The foam slows by 60 %.'], { damage: 45, rate: 1 })
  ].map((p) => [p.id, p]));

  const zombie = (id, name, from, hp, speed, bang, desc, stop, more) => ({ id, name, desc, stop, from, hp, armour: 0, speed, bang, parts: 10, boss: false, ...more });
  W.ZOMBIES = Object.fromEntries([
    zombie('walker', 'Walker', 1, 100, 0.2, 20, 'Walks, yawns, bangs on things.', 'Anything.'),
    zombie('runner', 'Runner', 3, 60, 0.45, 15, 'Went out for a run on Monday and never stopped.', 'The stone, the Soapy Floor, the Ball Launcher.'),
    zombie('bucket', 'Bucket-head', 6, 100, 0.2, 20, 'A bucket on the head: light hits do half.', 'Books, the catapult, the Magnet.', { armour: 150 }),
    zombie('jumper', 'Jumper', 8, 90, 0.35, 20, 'Jumps over the first post it meets.', 'The stone (drops the pole), the Soapy Floor, a tall post.'),
    zombie('sign', 'Sign-bearer', 9, 120, 0.18, 20, 'A road sign in front stops straight shots.', 'Lobbed hits, the zap, the stone (lowers the sign).', { armour: 200 }),
    zombie('piggy', 'Piggyback', 11, 160, 0.18, 15, 'Carries a small zombie that runs on when the big one is knocked out.', 'Splash, the stone for the small one.'),
    zombie('rider', 'Little Rider', 11, 40, 0.5, 15, 'Jumps off the big one and runs.', 'The stone.'),
    zombie('big', 'Big Guy', 12, 500, 0.12, 40, 'Slow, strong, hard to knock out.', 'Books, a wall and many shooters.'),
    zombie('floater', 'Balloon zombie', 17, 70, 0.25, 20, 'Floats over posts; straight shots miss.', 'The stone pops the balloon.'),
    zombie('rubber', 'Rubber suit', 18, 220, 0.2, 20, 'Cannot be slowed or made wet.', 'Plain damage: chalk, balls, books.'),
    zombie('shouter', 'Shouter', 19, 150, 0.2, 15, 'Zombies near it walk faster.', 'The stone keeps it quiet for 4 s.'),
    zombie('football', 'Football player', 22, 250, 0.6, 30, 'Charges at the first thing in its way.', 'The stone, the Soapy Floor, a wall.', { armour: 100 }),
    zombie('cart', 'Cart pusher', 23, 200, 0.25, 20, 'The cart flattens the first post it reaches.', 'Lockers, Super glue, splash and zap.', { armour: 300 }),
    zombie('strongman', 'The Strongman', 5, 1500, 0.1, 60, 'Throws a dumbbell at the nearest post every 8 s.', 'All the fire in one lane, walls and repairs.', { boss: true }),
    zombie('bus', 'The School Bus', 10, 2500, 0.1, 60, 'Stops at the gate and lets out zombies.', 'Splash on the pack, a defence in every lane.', { boss: true }),
    zombie('rockstar', 'The Rock Star', 15, 3000, 0.12, 40, 'Plays a chord: posts stop, zombies run.', 'A stone while the guitar is up.', { boss: true }),
    zombie('digger', 'The Digger', 20, 4000, 0.1, 60, 'Throws away the first post it reaches.', 'Heavy and lobbed hits.', { boss: true }),
    zombie('circus', 'The Circus', 25, 3500, 0.1, 40, 'Fires a zombie from a cannon over the yard.', 'A stone knocks the flying one down.', { boss: true }),
    zombie('mayor', 'The Mayor', 30, 6000, 0.1, 60, 'Leads the parade of the whole town.', 'Everything learnt.', { boss: true })
  ].map((z) => [z.id, z]));

  const teacher = (id, name, ability, opens, cd, desc, u1, u2) => ({ id, name, ability, desc, opens, cd, r: 1.5, up1: { name: u1[0], desc: u1[1], stars: 2 }, up2: { name: u2[0], desc: u2[1], stars: 3 } });
  W.TEACHERS = Object.fromEntries([
    teacher('chemistry', 'Chemistry teacher', 'Sticky solution', 4, 30, 'A flask breaks into a puddle: zombies in it walk 60 % slower for 8 s.', ['Bigger flask', 'The puddle is 2 cells wide.'], ['Quick hands', 'Rests 25 % less.']),
    teacher('craft', 'Craft teacher', 'Quick repair', 8, 45, 'Pick a lane: its barricade and every post in it are whole again.', ['Three hammers', 'Mends the lanes beside it by half.'], ['Strong tea', 'Rests 25 % less.']),
    teacher('pe', 'PE teacher', 'Burst ball', 11, 35, 'A ball pumped too hard bursts: 80 damage and a stun of 3 s.', ['Bigger pump', 'The stun lasts 4.5 s.'], ['Morning run', 'Rests 25 % less.']),
    teacher('cook', 'Cook', 'Soup pot', 15, 50, 'Zombies walk to the pot and eat for 6 s. Bosses do not care.', ['Second helping', 'The soup holds for 9 s.'], ['Two stoves', 'Rests 25 % less.']),
    teacher('physics', 'Physics teacher', 'Power surge', 21, 45, 'Posts within 1.5 cells work twice as fast for 8 s.', ['Thick wire', 'Lasts 12 s.'], ['Spare fuses', 'Rests 25 % less.']),
    teacher('head', 'Head teacher', 'School bell', 26, 90, 'Every zombie covers its ears and steps back.', ['Big bell', 'Pushes 2 cells back.'], ['Short break', 'Rests 25 % less.'])
  ].map((t) => [t.id, t]));

  const up = (id, tab, name, desc, stars, needs = null) => ({ id, tab, name, desc, stars, needs });
  W.UPGRADES = Object.fromEntries([
    up('slingshot', 'hero', 'Slingshot', 'Damage 5 → 12, the shot flies twice as fast.', 2), up('hands', 'hero', 'Quick hands', 'Reloads in 0.35 s instead of 0.5 s.', 3, 'slingshot'),
    up('marbles', 'hero', 'Glass marbles', 'A stumble lasts 1.5 s, damage 20.', 3, 'hands'), up('ricochet', 'hero', 'Ricochet', 'The shot bounces to one more zombie.', 4, 'marbles'),
    up('bigshot', 'hero', 'Big shot', 'Every 8th shot is a chestnut: 60 damage and a push back.', 5, 'ricochet'),
    ...Object.values(W.TEACHERS).flatMap((t) => [up(t.id + '1', 'teachers', t.up1.name, t.up1.desc, 2), up(t.id + '2', 'teachers', t.up2.name, t.up2.desc, 3, t.id + '1')]),
    up('planks', 'school', 'Planks', 'Barricades 200 → 350 health.', 3), up('lockers', 'school', 'Lockers', 'Barricades 350 → 550 health.', 5, 'planks'), up('shutters', 'school', 'Steel shutters', 'Barricades 550 → 800 health.', 7, 'lockers'),
    up('room1', 'school', 'Safe room', 'One more life.', 3), up('room2', 'school', 'Second safe room', 'One more life.', 5, 'room1'), up('pocket', 'school', 'Pocket money', '25 more parts at the start of a day.', 2),
    up('fund', 'school', 'Class fund', '50 more parts at the start of a day.', 4, 'pocket'), up('workshop', 'school', 'Workshop', 'Repairs cost 30 % less.', 3), up('receipts', 'school', 'Receipts', 'Selling a post returns everything.', 2),
    up('bell', 'school', 'Early bell', 'Next wave now pays 50 % more.', 2), up('mop', 'school', "The caretaker's mop", 'Once a day the first zombie that gets in is swept out.', 4), up('lamps', 'school', 'Yard lamps', "At night the school's light reaches 6 columns.", 3)
  ].map((u) => [u.id, u]));

  const NAMES30 = ['Monday morning', 'Hold the doors', 'Late for school', 'The whole yard', 'The Strongman', 'Buckets', 'Delivery day', 'The first rain', 'Road works', 'The School Bus', 'Two for one', 'Heavy steps', 'Library day', 'Slingshot day', 'The Rock Star',
    'Lights out', 'Up in the air', 'Rubber suits', 'Louder!', 'The Digger', 'Blackout', 'Match day', 'Shopping trip', 'Science fair', 'The Circus', 'Rush hour', 'Iron day', 'The last supplies', 'The longest night', "The Mayor's parade"];
  const RAIN = [8, 11, 13, 18, 23, 24, 27, 29], NIGHT = [16, 19, 21, 24, 29, 30], BOSS = { 5: 'strongman', 10: 'bus', 15: 'rockstar', 20: 'digger', 25: 'circus', 30: 'mayor' }, SPEC = { 7: 'delivery', 14: 'slingshot', 21: 'blackout', 28: 'supplies' };
  const REWARD = { 5: 'balloon', 7: 'craft', 10: 'pe', 14: 'cook', 20: 'physics', 21: 'drone', 25: 'head' };
  W.DAYS = NAMES30.map((name, i) => {
    const day = i + 1, kinds = Object.values(W.ZOMBIES).filter((z) => !z.boss && z.from <= day && z.id !== 'rider').slice(-4);
    const waves = Math.min(10, 3 + Math.floor(day / 4));
    return {
      day, name, story: 'Hello, {name}! The mayor asks everybody to stay calm. The mayor has bitten the microphone.', weather: { rain: RAIN.includes(day), night: NIGHT.includes(day) },
      lanes: day === 1 ? [2] : day < 4 ? [1, 2, 3] : [0, 1, 2, 3, 4], parts: 150 + day * 10, blocked: day > 7 && RAIN.includes(day) ? [[1, 4, 'puddle'], [3, 6, 'puddle']] : [],
      opens: [...Object.values(W.POSTS), ...Object.values(W.TEACHERS)].filter((x) => x.opens === day && !Object.values(REWARD).includes(x.id)).map((x) => x.id), reward: REWARD[day] || null, special: SPEC[day] || null, boss: BOSS[day] || null,
      waves: Array.from({ length: waves }, () => kinds.map((z) => ({ kind: z.id, n: 2, lanes: 'any', at: 0, gap: 2 })))
    };
  });

  const dayDef = (d) => (Array.isArray(DAYS) ? DAYS[d - 1] : DAYS[d]);      // the stand-in is a list, the real one is keyed by the day

  const LV = ['easy', 'medium', 'hard'];
  const bestOf = (p, d) => Math.max(...LV.map((l) => p.stars[l][d] || 0));
  W.Progress = {
    empty: () => ({ v: 1, name: 'Alex', look: 'boy', stars: { easy: {}, medium: {}, hard: {} }, upgrades: {}, loadout: { posts: [], teachers: [] }, hints: {}, seen: { zombies: {}, intro: false, ending: false }, hintsOff: false }),
    nextDay(p) { let d = 1; while (d <= 30 && bestOf(p, d)) d++; return d; },
    isOpen: (p, d) => d <= W.Progress.nextDay(p),
    starsTotal(p) { let n = 0; for (let d = 1; d <= 30; d++) n += bestOf(p, d); return n; },
    starsFree: (p) => W.Progress.starsTotal(p) - Object.keys(p.upgrades).filter((k) => p.upgrades[k]).reduce((s, k) => s + W.UPGRADES[k].stars, 0),
    openPosts: (p, d) => Object.values(W.POSTS).filter((x) => x.opens <= Math.max(d, W.Progress.nextDay(p))).map((x) => x.id),
    openTeachers: (p, d) => Object.values(W.TEACHERS).filter((x) => x.opens <= Math.max(d, W.Progress.nextDay(p))).map((x) => x.id),
    maxLevel: (d) => (d >= 8 ? 3 : d >= 2 ? 2 : 1), masteriesOpen: (d) => d >= 16,
    has: (p, id) => !!p.upgrades[id],
    canBuy(p, id) {
      const u = W.UPGRADES[id], n = u.stars - W.Progress.starsFree(p);
      return u.needs && !p.upgrades[u.needs] ? { ok: false, why: 'Needs {what}', params: { what: W.UPGRADES[u.needs].name } } : n > 0 ? { ok: false, why: '{n} stars short', params: { n } } : { ok: true };
    },
    buy(p, id) { p.upgrades[id] = true; }, reset(p) { p.upgrades = {}; }, vaccine: (p) => (W.Progress.nextDay(p) - 1) / 30,
    finish: (p, s) => ({ newBest: true, reward: s.def.reward })
  };

  // the rules: enough to press every button
  const EMIT = (t, d) => GameEvents.emit(t, d);
  const refuse = (why, params) => ({ ok: false, why, params });
  W.startDay = (day, o) => {
    const def = dayDef(day);
    S = {
      day, difficulty: o.difficulty, def, time: 0, phase: 'ready', wave: 0, waves: def.waves.length || 6, breakLeft: 0, incoming: [], parts: def.parts, lives: 7, livesMax: 7, lanes: def.lanes,
      blocked: Object.fromEntries(def.blocked.map(([l, c, w]) => [l + ',' + c, w])), weather: def.weather, loadout: o.loadout, posts: [], zombies: [], shots: [], zones: [],
      barricades: [0, 1, 2, 3, 4].map((lane) => ({ lane, hp: 200, hpMax: 200, broken: false })), teachers: Object.fromEntries(o.loadout.teachers.map((t) => [t, { cd: 0, cdMax: TEACHERS[t].cd }])),
      hero: { reload: 0, shots: 0 }, boss: null, belt: def.special === 'delivery' ? ['chalk', 'desk'] : null, lanterns: def.special === 'blackout' ? 5 : null,
      stats: { through: [0, 0, 0, 0, 0], knocked: 0, stones: 0, partsEarned: 0 }, cheated: false, rng: Math.random, result: null
    };
    EMIT('dayStart');
  };
  W.simStep = (dt) => {
    if (S.phase === 'won' || S.phase === 'lost') return;
    if (S.phase !== 'ready') S.time += dt;
    if (S.phase === 'break' && !Fixtures.frozen && (S.breakLeft -= dt) <= 0) W.startWaves();
    for (const t of Object.values(S.teachers)) if (!Fixtures.frozen) t.cd = Math.max(0, t.cd - dt);
    for (const z of S.zombies) if (z.act === 'walk' && !Fixtures.frozen) z.x = Math.max(0.4, z.x - z.speed * dt);
  };
  W.startWaves = () => { S.phase = 'wave'; S.wave++; S.breakLeft = 0; EMIT('waveStart', { wave: S.wave, last: S.wave === S.waves }); };
  W.callNextWave = () => { const n = Math.floor(S.breakLeft) * 2; S.parts += n; W.startWaves(); return n; };
  W.postAt = (lane, col, floor) => S.posts.find((p) => p.lane === lane && p.col === col && !!POSTS[p.kind].floor === !!floor) || null;
  W.barricadeAt = (lane) => S.barricades[lane];
  W.canBuild = (kind, lane, col) => (!S.lanes.includes(lane) || col > 7 ? refuse('Nothing can be built here') : S.blocked[lane + ',' + col] ? refuse('A puddle is in the way') : W.postAt(lane, col) ? refuse('Something stands here')
    : !S.belt && POSTS[kind] && POSTS[kind].price > S.parts ? refuse('{n} parts short', { n: POSTS[kind].price - S.parts }) : { ok: true });
  let ids = 100;
  const mkPost = (kind, lane, col, level = 1, mastery = null) => ({ id: ++ids, kind, lane, col, level, mastery, hp: 100, hpMax: 100, spent: (POSTS[kind] || { price: 0 }).price * level, cd: 1, shotAt: -9, hitAt: -9, off: 0, boost: 0 });
  W.build = (kind, lane, col) => {
    const r = W.canBuild(kind, lane, col); if (!r.ok) return r;
    if (S.belt) S.belt.splice(S.belt.indexOf(kind), 1); else if (kind === 'lantern') S.lanterns--; else S.parts -= POSTS[kind].price;
    const p = mkPost(kind, lane, col); S.posts.push(p); EMIT('build', { post: p }); return { ok: true, post: p };
  };
  W.canUpgrade = (p, m) => { const price = Math.round(POSTS[p.kind].price * (p.level === 1 ? 0.6 : p.level === 2 ? 1 : 1.5)); return price > S.parts ? { ok: false, why: '{n} parts short', params: { n: price - S.parts }, price } : { ok: true, price }; };
  W.upgradePost = (p, m) => { const r = W.canUpgrade(p, m); if (r.ok) { S.parts -= r.price; if (p.level < 3) p.level++; else p.mastery = m; EMIT('upgrade', { post: p }); } return r; };
  W.sellValue = (p) => Math.floor(p.spent * 0.7);
  W.sellPost = (p) => { const n = W.sellValue(p); S.parts += n; S.posts.splice(S.posts.indexOf(p), 1); EMIT('sell', { post: p, parts: n }); return n; };
  W.repairPrice = (lane) => { const b = S.barricades[lane]; return Math.ceil((b.hpMax - b.hp) / 4) * (b.broken ? 2 : 1); };
  W.repair = (lane) => { const b = S.barricades[lane], n = W.repairPrice(lane); if (!S.parts) return refuse('{n} parts short', { n }); S.parts = Math.max(0, S.parts - n); b.hp = b.hpMax; b.broken = false; EMIT('repair', { lane }); return { ok: true, spent: n }; };
  W.throwStone = (id) => { const z = S.zombies.find((x) => x.id === id); if (!z || S.time - (S.hero.at || -9) < 0.5) return { ok: false }; S.hero.at = S.time; S.stats.stones++; z.act = 'stumble'; EMIT('stone', {}); EMIT('stumble', { z }); return { ok: true }; };
  W.useTeacher = (id, lane, x) => { S.teachers[id].cd = S.teachers[id].cdMax; EMIT('teacher', { id, lane, x, r: 1.5 }); return { ok: true }; };
  W.postStats = (kind, level) => { const p = POSTS[kind], k = [1, 1.4, 1.9][level - 1]; return { damage: p.damage * k, rate: p.rate, hp: p.hp * k, range: 9 }; };
  W.zombieOut = (z) => z.act === 'ko' || z.act === 'cured'; W.isLit = () => 1;
  W.cheat = (n) => { S.cheated = true; if (n === 1) W.Fixtures.end(true, 2); if (n === 2) W.Fixtures.end(false, 0); if (n === 3) S.parts += 500; };

  // the art: an emoji in a circle, so that sizes and places are seen
  const PIC = {
    chalk: '✏️', desk: '🪑', balloon: '💧', soap: '🧼', tennis: '🎾', books: '📚', static: '⚡', band: '🎺', drone: '🛸', foam: '🌋', lantern: '🏮', parts: '🔩', heart: '❤️', star: '⭐', vaccine: '💉',
    chemistry: '🧪', craft: '🔨', pe: '⚽', cook: '🍲', physics: '🔌', head: '🔔', slingshot: '🎯', planks: '🪵', walker: '🧟', runner: '🏃', bucket: '🪣', jumper: '🤸', sign: '🚧', piggy: '🐷', rider: '👶', big: '🧌', floater: '🎈', rubber: '🥽', shouter: '📣', football: '🏈', cart: '🛒',
    strongman: '🏋️', bus: '🚌', rockstar: '🎸', digger: '🚜', circus: '🎪', mayor: '🎩', hands: '🧤', marbles: '🔮', ricochet: '↩️', bigshot: '🌰', lockers: '🚪', shutters: '🛡️', room1: '🏠', room2: '🏡', pocket: '🪙', fund: '💰', workshop: '🧰', receipts: '🧾', bell: '⏰', mop: '🧹', lamps: '💡'
  };
  const emoji = (ctx, id, x, y, size) => { ctx.save(); ctx.font = size + 'px "Segoe UI Emoji"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#333'; ctx.fillText(PIC[id] || PIC[String(id).replace(/\d$/, '')] || '❔', x, y); ctx.restore(); };
  const figure = (ctx, id, h, cap) => { ctx.save(); ctx.fillStyle = cap; ctx.beginPath(); ctx.ellipse(0, 0, 26, 7, 0, 0, 7); ctx.fill(); emoji(ctx, id, 0, -h * 0.45, h * 0.78); ctx.restore(); };
  W.Art = {
    icon: (ctx, id, size) => emoji(ctx, id, size / 2, size * 0.54, size * 0.74),
    iconEl(id, size) { const c = document.createElement('canvas'), k = Math.min(devicePixelRatio, 2); c.width = c.height = size * k; const x = c.getContext('2d'); x.scale(k, k); W.Art.icon(x, id, size); return c; },
    hero: (ctx, o) => { PIC.boy = '👦'; PIC.girl = '👧'; figure(ctx, o.look, 90 + Math.sin(o.t * 3) * 2, 'rgba(0,0,0,.2)'); },
    zombie: (ctx, k, o) => figure(ctx, k, o.boss ? 190 : 100 + Math.sin(o.t * 4) * 3, 'rgba(60,110,40,.35)'), post: (ctx, k) => figure(ctx, k, 84, 'rgba(0,0,0,.2)')
  };
  const geo = () => { const f = Hud.field(), x0 = Math.round(innerWidth * 0.155), right = Math.round(innerWidth * 0.06), cw = (innerWidth - x0 - right) / 9, ch = f.h / 5; return { f, x0, cw, ch }; };
  let ctx = null;
  W.View = {
    mark: { build: null, teacher: null, hover: null, post: null },
    resize() { const c = document.getElementById('game'), k = Math.min(devicePixelRatio, 2); c.width = innerWidth * k; c.height = innerHeight * k; ctx = c.getContext('2d'); ctx.setTransform(k, 0, 0, k, 0, 0); },
    cellRect(lane, col) { const g = geo(); return { x: g.x0 + col * g.cw, y: g.f.y + lane * g.ch, w: g.cw, h: g.ch }; },
    toPx(lane, x) { const g = geo(); return { x: g.x0 + x * g.cw, y: g.f.y + (lane + 0.85) * g.ch }; },
    cellAtPx(px, py) { const g = geo(), col = Math.floor((px - g.x0) / g.cw), lane = Math.floor((py - g.f.y) / g.ch); return col >= 0 && col < 9 && lane >= 0 && lane < 5 ? { lane, col } : null; },
    laneXAtPx(px, py) { const g = geo(), lane = Math.floor((py - g.f.y) / g.ch); return lane >= 0 && lane < 5 && px > g.x0 ? { lane, x: (px - g.x0) / g.cw } : null; },
    zombieAtPx(px, py) { return S.zombies.filter((z) => { const p = W.View.toPx(z.lane, z.x); return Math.hypot(p.x - px, p.y - 22 - py) < 26; }).sort((a, b) => a.x - b.x)[0] || null; },
    barricadeAtPx(px, py) { const g = geo(), lane = Math.floor((py - g.f.y) / g.ch); return px < g.x0 && px > g.x0 - 40 && lane >= 0 && lane < 5 ? lane : null; },
    draw() {
      if (!ctx) return;
      if (!S || document.getElementById('hud').hidden) { ctx.fillStyle = '#7fb069'; ctx.fillRect(0, 0, innerWidth, innerHeight); return; }
      const g = geo(), m = W.View.mark;
      ctx.fillStyle = '#8ecae6'; ctx.fillRect(0, 0, innerWidth, innerHeight);
      ctx.fillStyle = '#c9785a'; ctx.fillRect(0, g.f.y, g.x0 - 22, g.f.h);
      for (let l = 0; l < 5; l++) for (let c = 0; c < 9; c++) {
        const r = W.View.cellRect(l, c), open = S.lanes.includes(l);
        ctx.fillStyle = !open ? '#6a994e' : (l + c) % 2 ? '#a7c957' : '#b5d56a'; ctx.fillRect(r.x, r.y, r.w + 1, r.h + 1);
        if (S.blocked[l + ',' + c]) { ctx.fillStyle = '#5fa8d3'; ctx.beginPath(); ctx.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w * 0.4, r.h * 0.3, 0, 0, 7); ctx.fill(); }
        if (m.build && canBuild(m.build, l, c).ok) { ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6); }
        if (m.hover && m.hover.lane === l && Math.floor(m.hover.x) === c) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6); }
      }
      if (S.weather.night) { ctx.fillStyle = 'rgba(20,20,70,.5)'; ctx.fillRect(0, g.f.y, innerWidth, g.f.h); }
      for (const b of S.barricades) { const r = W.View.cellRect(b.lane, 0); ctx.fillStyle = b.broken ? '#5b4636' : '#a9713f'; ctx.fillRect(g.x0 - 20, r.y + 6, 14, (r.h - 12) * (b.broken ? 1 : 0.25 + 0.75 * b.hp / b.hpMax)); }
      for (const p of S.posts) { const r = W.View.cellRect(p.lane, p.col); if (m.post === p.id) { ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 3; ctx.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4); } emoji(ctx, p.kind, r.x + r.w / 2, r.y + r.h / 2, r.h * 0.62); }
      for (const z of S.zombies) { const p = W.View.toPx(z.lane, z.x); emoji(ctx, z.kind, p.x, p.y - g.ch * (z.boss ? 0.6 : 0.4), g.ch * (z.boss ? 1.3 : 0.7)); }
      emoji(ctx, 'hero', 40, g.f.y + 30, 34);
    }
  };
  W.Cartoon = W.Cartoon || { show(o) { o.done(); }, hide() {} };

  // the stand-ins' texts in Russian and Swedish: the real tables of session 1a win, this only fills what they lack, so
  // that the lengths on the screens are those of the languages
  const L = {
    'Chalk Thrower': ['Меломёт', 'Kritkastare'], 'Desk Wall': ['Стена из парт', 'Bänkmur'], 'Water Balloon Catapult': ['Катапульта с водяными шарами', 'Vattenballongkatapult'], 'Soapy Floor': ['Мыльный пол', 'Såpgolv'], 'Ball Launcher': ['Мячемёт', 'Bollkastare'], 'Book Tower': ['Книжная башня', 'Boktorn'],
    'Static Generator': ['Электрофорная машина', 'Gnistgenerator'], 'School Band': ['Школьный оркестр', 'Skolorkester'], 'Drone Pad': ['Площадка дронов', 'Drönarplatta'], 'Foam Volcano': ['Пенный вулкан', 'Skumvulkan'],
    'Throws chalk at the first zombie in its lane.': ['Бросает мел в первого зомби на своей дорожке.', 'Kastar krita på den första zombien i sitt spår.'], 'Drops an encyclopedia on a zombie up to 3 cells ahead. Too tall to jump over.': ['Роняет энциклопедию на зомби в 3 клетках впереди. Слишком высокая, не перепрыгнуть.', 'Släpper en uppslagsbok på en zombie upp till 3 rutor framåt. För hög att hoppa över.'],
    'A jet of foam hits every zombie up to 3 cells ahead.': ['Струя пены достаёт всех зомби на 3 клетки вперёд.', 'En skumstråle träffar alla zombier upp till 3 rutor framåt.'],
    'Chemistry teacher': ['Учитель химии', 'Kemiläraren'], 'Craft teacher': ['Учитель труда', 'Slöjdläraren'], 'PE teacher': ['Учитель физкультуры', 'Idrottsläraren'], 'Cook': ['Повар', 'Kocken'], 'Physics teacher': ['Учитель физики', 'Fysikläraren'], 'Head teacher': ['Директор', 'Rektorn'],
    'Sticky solution': ['Липкий раствор', 'Klibbig lösning'], 'Bigger flask': ['Колба побольше', 'Större kolv'], 'Quick hands': ['Быстрые руки', 'Snabba händer'], 'The puddle is 2 cells wide.': ['Лужа шириной в 2 клетки.', 'Pölen är 2 rutor bred.'], 'Rests 25 % less.': ['Отдыхает на 25 % меньше.', 'Vilar 25 % mindre.'],
    'Walker': ['Ходок', 'Gångaren'], 'Runner': ['Бегун', 'Löparen'], 'Bucket-head': ['Ведроголовый', 'Hinkskallen'], 'Jumper': ['Прыгун', 'Hopparen'], 'Sign-bearer': ['Знаконосец', 'Skyltbäraren'], 'Piggyback': ['Двойняшки', 'Åka rygg'], 'Big Guy': ['Здоровяк', 'Bamsingen'], 'Football player': ['Футболист', 'Fotbollsspelaren'], 'Balloon zombie': ['Зомби на шарике', 'Ballongzombien'], 'Shouter': ['Крикун', 'Skrikaren'], 'Rubber suit': ['Резиновый костюм', 'Gummidräkten'], 'Cart pusher': ['Зомби с тележкой', 'Vagnputtaren'],
    'The Strongman': ['Силач', 'Starke mannen'], 'The School Bus': ['Школьный автобус', 'Skolbussen'], 'The Mayor': ['Мэр', 'Borgmästaren'], 'Slow, strong, hard to knock out.': ['Медленный, сильный, его трудно оглушить.', 'Långsam, stark och svår att slå ut.'], 'Books, a wall and many shooters.': ['Книги, стена и много стрелков.', 'Böcker, en mur och många skyttar.'],
    'Heavy steps': ['Тяжёлые шаги', 'Tunga steg'], 'Library day': ['Библиотечный день', 'Biblioteksdagen'], 'Lights out': ['Свет погас', 'Släckt'], 'Science fair': ['Научная ярмарка', 'Vetenskapsmässan'], 'Monday morning': ['Утро понедельника', 'Måndagsmorgon'],
    'Hello, {name}! The mayor asks everybody to stay calm. The mayor has bitten the microphone.': ['{name}, привет! Мэр просит всех сохранять спокойствие. Мэр укусил микрофон.', 'Hej, {name}! Borgmästaren ber alla att hålla sig lugna. Borgmästaren har bitit i mikrofonen.'],
    'Slingshot': ['Рогатка', 'Slangbella'], 'Damage 5 → 12, the shot flies twice as fast.': ['Урон 5 → 12, выстрел летит вдвое быстрее.', 'Skada 5 → 12, skottet flyger dubbelt så fort.'], 'Planks': ['Доски', 'Plankor'], 'Barricades 200 → 350 health.': ['Прочность баррикад 200 → 350.', 'Barrikader 200 → 350 hälsa.'], 'Second safe room': ['Второе убежище', 'Andra skyddsrummet'], 'Safe room': ['Убежище', 'Skyddsrum'],
    'Glass marbles': ['Стеклянные шарики', 'Glaskulor'], 'Class fund': ['Классная касса', 'Klasskassan'], 'Pocket money': ['Карманные деньги', 'Fickpengar'], '25 more parts at the start of a day.': ['На 25 деталей больше в начале дня.', '25 fler delar när dagen börjar.'], 'Once a day the first zombie that gets in is swept out.': ['Раз в день первого пробравшегося зомби выметают за дверь.', 'En gång om dagen sopas den första zombien som tar sig in ut igen.'], "The caretaker's mop": ['Швабра завхоза', 'Vaktmästarens mopp'],
    '{n} parts short': ['не хватает {n} детали|не хватает {n} деталей|не хватает {n} деталей', '{n} del för lite|{n} delar för lite'], '{n} stars short': ['не хватает {n} звезды|не хватает {n} звёзд|не хватает {n} звёзд', '{n} stjärna för lite|{n} stjärnor för lite'],
    'Chalk storm': ['Меловая буря', 'Kritstorm'], 'Eraser cloud': ['Облако из тряпки', 'Suddmoln'], 'Two shots a second.': ['Два броска в секунду.', 'Två skott i sekunden.'], 'Every 4th shot is a dusty eraser: zombies cough and cannot bang for 3 s.': ['Каждый 4-й бросок — пыльная тряпка: зомби кашляют и 3 с не могут стучать.', 'Vart 4:e skott är ett dammigt sudd: zombierna hostar och kan inte banka på 3 s.']
  };
  document.addEventListener('DOMContentLoaded', () => {
    if (typeof TEXT_RU === 'undefined') return;
    for (const [k, [ru, sv]] of Object.entries(L)) { if (!TEXT_RU[k]) TEXT_RU[k] = ru; if (!TEXT_SV[k]) TEXT_SV[k] = sv; }
  });

  // ======================================================== the states
  // a campaign with `won` days behind it: mostly three stars, on different levels
  function progress(won, more) {
    const p = Progress.empty();
    Object.assign(p, { name: 'Captain Pancake', look: 'girl', named: won >= 0, hintsOff: false });
    for (let d = 1; d <= won; d++) p.stars[Prefs.levels[(d * 7) % 3]][d] = d % 5 === 0 ? 1 : d % 3 === 0 ? 2 : 3;
    p.seen.intro = won >= 0; p.seen.ending = won >= 30;
    for (const z of Object.values(ZOMBIES)) if (z.from <= won) p.seen.zombies[z.id] = true;
    Object.assign(p, more);
    Prefs.progress = p; Prefs.locked = true;
    return p;
  }
  let zid = 1000;
  const Z = (kind, lane, x, act = 'walk', o = {}) => ({ id: ++zid, kind, lane, x, y: 0, hp: ZOMBIES[kind].hp, hpMax: ZOMBIES[kind].hp, armour: ZOMBIES[kind].armour, armourMax: ZOMBIES[kind].armour, act, actAt: 0, actT: 0, phase: 1, speed: ZOMBIES[kind].speed, slow: 1, wetUntil: 0, stumbleUntil: 0, immuneUntil: 0, stunUntil: 0, blindUntil: 0, flags: {}, boss: !!ZOMBIES[kind].boss, hitAt: -9, seed: zid % 7, ...o });
  // a day in play: the state is set by hand and stands still while Fixtures.frozen
  function battle(day, o = {}) {
    progress(day - 1);
    const lo = Briefing.offer(day).loadout;
    Flow.play(day, lo);
    Fixtures.frozen = true;
    Notify.clear();
    if (o.wave) { S.phase = 'wave'; S.wave = o.wave; S.time = 40; }
    for (const [kind, lane, col, level, mastery] of o.posts || []) S.posts.push(mkPost(kind, lane, col, level, mastery));
    for (const a of o.zombies || []) S.zombies.push(Z(...a));
    if (o.set) o.set();
    Hud.update(1);
    return S;
  }
  const YARD = [['chalk', 0, 1, 2], ['chalk', 1, 1], ['chalk', 2, 1, 3], ['chalk', 3, 1], ['chalk', 4, 1, 2], ['balloon', 2, 0, 2], ['desk', 1, 4], ['desk', 2, 5, 2], ['tennis', 3, 2], ['soap', 0, 5], ['books', 4, 3]];
  const CROWD = [['walker', 0, 6.2], ['walker', 1, 5.1, 'bang'], ['big', 2, 6.3], ['jumper', 3, 7.1], ['piggy', 4, 5.6], ['runner', 0, 8.3], ['walker', 2, 8.6]];
  const cardOf = (kind, lane, col, level, mastery, parts, day = 17) => () => { battle(day, { wave: 2, posts: [...YARD.filter((p) => p[1] !== lane || p[2] !== col), [kind, lane, col, level, mastery]], zombies: CROWD, set() { S.parts = parts; } }); PostCard.show(S.posts[S.posts.length - 1]); };
  const result = (r, day, o = {}) => () => { battle(day, { wave: 4, posts: YARD }); Flow.open('results', { result: { won: true, stars: 3, livesLost: 0, worstLane: null, reward: dayDef(day).reward, ...r }, day, cheated: false, stats: { knocked: 44, stones: 87 }, ...o }); };

  // who got in on a lost day (Advice.lost): the longest line of the language stands for the advice
  const why = (worst, kinds) => ({ kinds, lanes: [0, 1, 2, 3, 4].map((l) => (l === worst ? 5 : l % 2)), open: [0, 1, 2, 3, 4], worst, get text() { return ['bucket', 'walker', 'big', 'sign'].map((k) => Advice.of(k, 12)).sort((a, b) => b.length - a.length)[0]; } });
  const STATES = {
    'start-first': () => { progress(-1); Flow.toStart(); },
    'hero': () => { progress(-1); Flow.open('hero', { first: true }); },
    'hero-wide': () => { progress(4, { name: 'WWWWWWWWWWWWWWWW' }); Flow.open('hero', { first: false }); },
    'start': () => { progress(11); Flow.toStart(); },
    'start-wide': () => { progress(30, { name: 'ЩЩЩЩЩЩЩЩЩЩЩЩЩЩЩЩ' }); Flow.toStart(); },
    'help': () => { progress(3); Flow.open('help'); },
    'calendar-1': () => { progress(0); Flow.toCalendar(); },
    'calendar': () => { progress(11); Flow.toCalendar(); },
    'calendar-refuse': () => { progress(11); Flow.toCalendar(); Notify.refuse(tr('Win day {day} first', { day: 12 })); },
    'calendar-end': () => { progress(30); Flow.toCalendar(); },
    'briefing-1': () => { progress(0, { name: 'WWWWWWWWWWWWWWWW' }); Flow.toBriefing(1); },
    'briefing-8': () => { progress(7); Flow.toBriefing(8); }, 'briefing-11': () => { progress(10); Flow.toBriefing(11); },
    'briefing-12': () => { progress(11); Flow.toBriefing(12); BriefingScreen.args.look = 'big'; BriefingScreen.refresh(); },
    'briefing-16': () => { progress(15); Flow.toBriefing(16); },
    'briefing-5': () => { progress(4); Flow.toBriefing(5); },
    'briefing-29': () => { progress(28); Flow.toBriefing(29); BriefingScreen.args.look = 'strongman'; BriefingScreen.refresh(); },
    'briefing-28': () => { progress(27); Flow.toBriefing(28); },
    'briefing-30': () => { progress(29); Flow.toBriefing(30); },
    'briefing-24': () => { progress(23); Flow.toBriefing(24); BriefingScreen.args.look = 'foam'; BriefingScreen.refresh(); },
    'battle-ready': () => { battle(1); },
    'battle-wave': () => { battle(13, { wave: 2, posts: YARD, zombies: CROWD, set() { S.parts = 95; S.lives = 5; const t = Object.keys(S.teachers); if (t[0]) S.teachers[t[0]].cd = S.teachers[t[0]].cdMax * 0.4; } }); },
    'battle-break': () => { battle(13, { wave: 3, posts: YARD, zombies: CROWD.slice(0, 2), set() { S.phase = 'break'; S.breakLeft = 11.6; S.lives = S.livesMax = 12; S.barricades[1].hp = 60; S.barricades[3].hp = 0; S.barricades[3].broken = true; S.parts = 1240; } }); Bar.choose(0); View.mark.hover = { lane: 3, x: 4.5 }; Notify.banner(tr('Wave cleared: +{n} parts', { n: 25 }), { kind: 'good' }); Notify.tick(1); },
    'battle-refuse': () => { battle(13, { wave: 2, posts: YARD, zombies: CROWD, set() { S.parts = 20; } }); Bar.choose(4); Notify.hint({ id: 'x', text: tr('Tap a zombie: the hero on the roof throws a stone and it stumbles. Hold to keep throwing.'), art: 'slingshot' }); Notify.tick(0.01); },
    'battle-hint': () => { battle(13, { wave: 2, posts: YARD, zombies: CROWD, set() { S.parts = 30; } }); Notify.hint({ id: 'x', text: tr('The drone flies by itself over three lanes and sees in the dark'), art: 'drone' }); Notify.tick(0.01); },
    'battle-hint-bar': () => { battle(4, { wave: 2, posts: YARD.slice(0, 3), zombies: CROWD, set() { S.barricades[1].hp = 30; S.barricades[2].hp = 60; } }); Notify.hint({ id: 'x', text: tr('Tap the wrench: the barricade is repaired'), art: 'desk' }); Notify.tick(0.01); },
    'battle-sling': () => { battle(14, { wave: 1, posts: [], zombies: CROWD.slice(0, 3) }); },
    'battle-supplies': () => { battle(28); Notify.hint({ id: 'x', text: tr('The next boxes come after waves {a} and {b}. Zombies drop nothing today, but calling a wave early pays a little', { a: 3, b: 6 }), art: 'parts' }); Notify.tick(0.01); },
    'battle-supplies-box': () => { battle(28, { wave: 3, posts: YARD, zombies: CROWD, set() { S.supplies.shift(); S.parts = 1400; S.barricades[1].hp = 100; } }); GameEvents.emit('supplies', { n: 400, left: 1 }); Notify.tick(0.01); },
    'battle-belt': () => { battle(7, { wave: 2, posts: YARD.slice(0, 5), zombies: CROWD.slice(0, 3), set() { S.belt = ['chalk', 'desk', 'balloon', 'chalk', 'desk', 'balloon']; } }); },
    'battle-lanterns': () => { battle(21, { wave: 3, posts: YARD, zombies: CROWD, set() { S.lanterns = 5; S.phase = 'break'; S.breakLeft = 14; } }); },
    'battle-boss': () => { battle(5, { wave: 4, posts: YARD.slice(0, 7), zombies: CROWD.slice(0, 2), set() { const b = Z('strongman', 2, 7.2); b.hp *= 0.62; S.wave = S.waves; S.zombies.push(b); S.boss = b; Notify.banner(tr(ZOMBIES.strongman.name), { kind: 'boss', art: 'strongman', sub: tr('The boss is here!') }); } }); Notify.tick(1); },
    'battle-boss-door': () => { battle(5, { wave: 4, posts: YARD.slice(0, 7), zombies: CROWD.slice(0, 2), set() { const b = Z('strongman', 3, 1.7); S.wave = S.waves; S.zombies.push(b); S.boss = b; } }); },
    'battle-guest-door': () => { battle(29, { wave: 6, posts: YARD.slice(0, 7), zombies: CROWD.slice(0, 2), set() { const b = Z('bus', 2, 1.7); b.guest = b.flags.wide = true; S.zombies.push(b); S.boss = b; } }); },
    'battle-mayor': () => { battle(30, { wave: 10, posts: YARD, zombies: CROWD, set() { const b = Z('mayor', 1, 7); b.hp *= 0.3; S.wave = S.waves; S.zombies.push(b); S.boss = b; } }); },
    'battle-safe': () => { battle(12, { wave: 4, posts: YARD }); Prefs.progress.name = 'WWWWWWWWWWWWWWWW'; GameEvents.emit('dayEnd', { won: true, stars: 3 }); Notify.tick(1); },
    'card-1': cardOf('chalk', 1, 1, 1, null, 300), 'card-short': cardOf('books', 4, 7, 2, null, 40), 'card-top': cardOf('balloon', 0, 0, 1, null, 300, 1),
    'card-masteries': cardOf('chalk', 0, 7, 3, null, 60), 'card-masteries-left': cardOf('balloon', 4, 0, 3, null, 900), 'card-masteries-mid': cardOf('balloon', 2, 3, 3, null, 60), 'card-masteries-mid2': cardOf('balloon', 1, 4, 3, null, 900), 'card-mastered': cardOf('chalk', 2, 4, 3, 'b', 300), 'card-floor': cardOf('soap', 3, 5, 1, null, 300),
    'pause': () => { battle(12, { wave: 2, posts: YARD, zombies: CROWD }); Flow.pause(); },
    'won': result({}, 10), 'won-one': result({ stars: 1, livesLost: 5 }, 12), 'won-30': result({}, 30), 'won-cheated': result({ stars: 2 }, 8, { cheated: true }), 'won-joke': result({}, 14, { joke: 'Order of the Wet Trousers: 40 zombies soaked in one single day, and not one of them had a towel' }),
    'lost': result({ won: false, stars: 0, livesLost: 7, worstLane: 1, reward: null, why: why(1, [['bucket', 4], ['big', 2], ['runner', 1]]) }, 12), 'lost-joke': result({ won: false, stars: 0, livesLost: 7, worstLane: 4, reward: null, why: why(4, [['big', 5]]) }, 12, { joke: 'The zombies got in and are now doing homework. They hate it.' }),
    'lost-broken': result({ won: false, stars: 0, livesLost: 7, worstLane: 1, reward: null, get why() { return { kinds: [['runner', 3], ['big', 2], ['sign', 1]], lanes: [2, 1, 1, 1, 2], open: [0, 1, 2, 3, 4], worst: 0, text: tr('The zombies broke your posts here. Next time: a Desk Wall in front of them, a stone at the first zombie, and a repaired barricade.') }; } }, 12),
    'lost-boss': result({ won: false, stars: 0, livesLost: 7, worstLane: 1, reward: null, get why() { return { kinds: [['rockstar', 1]], lanes: [0, 1, 0, 2, 0], open: [0, 1, 2, 3, 4], worst: 1, text: Advice.of('rockstar', 15), boss: 'rockstar', left: 0.41, close: tr('More than half is done: this boss had only {n} % of its strength left.', { n: 41 }), hold: tr('Put desks in front of a boss, one after another: each one wins you time.') }; } }, 15),
    'lost-boss-close': result({ won: false, stars: 0, livesLost: 7, worstLane: 1, reward: null, get why() { return { kinds: [['strongman', 1]], lanes: [0, 1, 0, 2, 0], open: [0, 1, 2, 3, 4], worst: 1, text: tr('You stopped most of its moves, well done!') + ' ' + tr('Next time: keep the teachers for the moment when it stands at your posts.'), boss: 'strongman', left: 0.01, close: tr('So close! This boss had one spoonful of strength left.'), hold: tr('Put desks in front of a boss, one after another: each one wins you time.') }; } }, 20),
    'lost-bus': result({ won: false, stars: 0, livesLost: 7, worstLane: 1, reward: null, get why() { return { kinds: [['bus', 1]], lanes: [0, 1, 0, 2, 0], open: [0, 1, 2, 3, 4], worst: 1, wide: true, text: Advice.of('bus', 10), boss: 'bus', left: 0.8, close: tr('A good start: this boss is {n} % weaker than this morning.', { n: 20 }), hold: tr('Take the Desk Wall with you: each desk in front of a boss wins you time.') }; } }, 10),
    'upgrades-hero': () => { progress(6, { upgrades: { slingshot: true } }); Flow.open('upgrades', { from: 'calendar', tab: 'hero' }); },
    'upgrades-teachers': () => { progress(11); Flow.open('upgrades', { from: 'calendar', tab: 'teachers' }); },
    'upgrades-school': () => { progress(8, { upgrades: { planks: true, room1: true, slingshot: true, hands: true } }); Flow.open('upgrades', { from: 'calendar', tab: 'school' }); },
    'upgrades-bought': () => { progress(20, { upgrades: { planks: true, room1: true, slingshot: true, hands: true, chemistry1: true } }); Flow.open('upgrades', { from: 'calendar', tab: 'bought' }); },
    'cards-zombies': () => { progress(22); Flow.open('cards', { tab: 'zombies', id: 'big' }); },
    'cards-boss': () => { progress(30); Flow.open('cards', { tab: 'zombies', id: 'strongman' }); },
    'cards-posts': () => { progress(22); Flow.open('cards', { tab: 'posts', id: 'books' }); },
    'cards-teachers': () => { progress(26); Flow.open('cards', { tab: 'teachers', id: 'pe' }); }
  };
  W.Fixtures = {
    frozen: false, progress, battle, names: () => Object.keys(STATES),
    open(name) { this.frozen = false; Notify.clear(); STATES[name](); return name; },
    end(won, stars) { S.phase = won ? 'won' : 'lost'; S.result = { won, stars, livesLost: 7 - S.lives, worstLane: won ? null : 1, reward: won ? S.def.reward : null }; EMIT('dayEnd', { won, stars }); }
  };
  // the frozen day also stops the real rules
  document.addEventListener('DOMContentLoaded', () => { const real = W.simStep; if (real) try { W.simStep = (dt) => { if (!W.Fixtures.frozen) real(dt); }; } catch (e) { /* the real one stays */ } });
})();
