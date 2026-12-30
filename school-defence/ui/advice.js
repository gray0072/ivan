'use strict';

// School Defence — what stops a zombie, said for this player: Advice.of(kind, day) picks the first line of which everything
// can be had on that day (open, on the belt of day 7, nothing but stones on day 14), so nobody is sent for a thing that is
// locked; tools/advice-check.js reads every line on every day. The briefing says it before the day, the results
// after a lost one: Advice.lost() counts who got into the school today and says what stops the most frequent of them; a boss
// that ended the day by itself is the only one it speaks of. Advice.bossLine() says what a boss does when it gets in.
// ZOMBIES.*.stop (the Cards) is the full list; a new kind of zombie gets a line here.

const Advice = (() => {
  const STONE = 'stone';                 // the hero can always throw
  // the best answer first: [the posts and teachers it speaks of, the line]
  const LINES = {
    walker: [['balloon', () => tr('A water balloon hits a whole crowd at once.')], ['chalk', () => tr('Two Chalk Throwers in a lane stop twice as many. The maths teacher has checked.')], [STONE, () => tr('A stone makes anybody stumble.')]],
    runner: [['desk', () => tr('Runners run round your posts, but not through a Desk Wall.')], [STONE, () => tr('A stone trips a runner.')]],
    bucket: [['books', () => tr('Nothing dents a bucket like a heavy book.')], ['balloon', () => tr('Water balloons do not mind a bucket. Chalk does.')], [STONE, () => tr('A stone makes anybody stumble.')]],
    jumper: [['soap', () => tr('Nobody jumps from a Soapy Floor, and a stone knocks the pole away.')], [STONE, () => tr('A stone knocks the pole away.')]],
    sign: [['balloon', () => tr('Water balloons fly over the sign, and a stone makes it drop.')], [STONE, () => tr('A stone makes the sign drop: then the posts can hit')]],
    piggy: [['balloon', () => tr('A splash gets both of them at once.')], [STONE, () => tr('A stone stops the small one.')]],
    rider: [['desk', () => tr('The little one runs round your posts, but not through a Desk Wall.')], [STONE, () => tr('A stone stops the small one.')]],
    big: [['books desk', () => tr('Books are heavy enough for a Big Guy. A Desk Wall gives them time.')], ['chemistry desk', () => tr('A wall and the sticky solution hold a Big Guy while everybody shoots.')], [STONE, () => tr('A stone makes anybody stumble.')]],
    floater: [[STONE, () => tr('One stone pops the balloon. Straight shots only wave at it.')]],
    rubber: [['books chalk tennis', () => tr('Books, chalk and balls work on rubber. Water and zaps do not.')], ['chalk', () => tr('Chalk works on rubber. Water does not.')]],
    shouter: [[STONE, () => tr('A stone makes a Shouter quiet, and nobody hurries any more.')]],
    football: [['soap', () => tr('A stone or a Soapy Floor ends the charge')], [STONE, () => tr('A stone ends the charge.')]],
    cart: [['balloon', () => tr('Water balloons fly over the cart. Give it a cheap post to flatten.')], [STONE, () => tr('A stone makes anybody stumble.')]],
    strongman: [[STONE, () => tr('All the fire into his lane, and a stone each time the dumbbell goes up.')]],
    bus: [['balloon', () => tr('Posts in every lane, and water balloons for the crowd at the bus door.')]],
    rockstar: [[STONE, () => tr('The guitar goes up? A stone stops the chord')]],
    digger: [['books balloon', () => tr('Books and balloons fly over the bucket of the Digger.')]],
    circus: [[STONE, () => tr('A stone knocks the flying one down. Keep a post near every door.')]],
    mayor: [[STONE, () => tr('Stones for the balloons, and a stone for every speech.')]]
  };
  let gotIn = {}, last = null;             // how many of each kind; the one that came in last
  let guarded = [], broken = [];           // the lanes a post that shoots stood for today; … and where the zombies broke one
  // the lanes a post shoots into; none for a wall or a floor
  const reach = (q) => { const p = postStats(q.kind, q.level, q.mastery), n = p.sides || 0; return p.rate ? S.lanes.filter((l) => Math.abs(l - q.lane) <= n) : []; };
  const note = (list, q) => { for (const l of reach(q)) list[l] = true; };
  GameEvents.on('dayStart', () => { gotIn = {}; last = null; guarded = []; broken = []; for (const q of S.posts) note(guarded, q); });
  GameEvents.on('build', (d) => note(guarded, d.post));
  GameEvents.on('upgrade', (d) => note(guarded, d.post));
  GameEvents.on('postFall', (d) => note(broken, d.post));
  GameEvents.on('through', (d) => { gotIn[d.z.kind] = (gotIn[d.z.kind] || 0) + 1; last = { kind: d.z.kind, boss: d.z.boss, lane: d.lane, wide: !!d.z.flags.wide, ended: d.lives <= 0 }; });

  // can the player have it on that day: the belt brings only its boxes, on the day of the slingshot nothing is built
  function canHave(id, day) {
    const p = Prefs.progress, def = DAYS[day];
    if (id === STONE || Progress.openTeachers(p, day).includes(id)) return true;
    return def.special === 'slingshot' ? false : def.special === 'delivery' ? def.boxes.includes(id) : Progress.openPosts(p, day).includes(id);
  }
  // the line for a kind on a day, translated. took: the ids in the bag today; what was taken goes before what is only open
  function of(kind, day, took) {
    const list = LINES[kind];
    if (!list) return '';
    const can = list.map(([ids, line]) => [ids.split(' '), line]).filter(([ids]) => ids.every((id) => canHave(id, day))), l = (took && can.find(([ids]) => ids.every((id) => id === STONE || took.includes(id)))) || can[0];
    return l ? l[1]().replace(/([^.!?])$/, '$1.') : '';     // some lines are hints too, and a hint has no full stop
  }
  // what a boss does to the day when it gets in; guest: day 29, it takes only some lives
  const isGuest = (kind, day) => DAYS[day].waves.some((w) => w.some((g) => g.kind === kind && g.guest));
  const bossLine = (kind, day) => (day && isGuest(kind, day)
    ? tr('This boss is only a guest today: if it gets in, that costs {n} life.|This boss is only a guest today: if it gets in, that costs {n} lives.', { n: GUEST_LIVES })
    : tr('If this boss gets into the school, the day is lost at once.'));
  // how to hold a boss on its way: measured in the rules, a desk costs the Digger 2 s (9 with a stone for each dig), the Mayor 5,
  // the others 10 to 20
  function holdLine(kind) {
    if (S.curing) return '';
    if (kind === 'digger') return tr('A desk holds the Digger only if a stone stops the bucket each time.');
    if (S.loadout.posts.includes('desk')) return tr('Put desks in front of a boss, one after another: each one wins you time.');
    return Progress.openPosts(Prefs.progress, S.day).includes('desk') ? tr('Take the Desk Wall with you: each desk in front of a boss wins you time.') : '';
  }
  // of the day in S that was lost: { kinds: [[kind, n] …] the most frequent first, lanes: how many in each, open: the open lanes,
  // worst: the lane, wide: and the next one, text, boss: the kind of the boss that ended it, hold: how to hold it }
  function lost() {
    const lanes = S.stats.through.slice(), most = Math.max(...lanes), end = last && last.ended ? last : null;
    if (end && end.boss) {
      const text = S.curing ? tr('At dawn every tap is a dose, and every dose counts: do not stop tapping.') : of(end.kind, S.day);
      return { kinds: [[end.kind, 1]], lanes, open: S.lanes.slice(), worst: end.lane, wide: end.wide, text, boss: end.kind, hold: holdLine(end.kind) };
    }
    const late = (k) => (end && end.kind === k ? 1 : 0);
    const kinds = Object.entries(gotIn).sort((a, b) => b[1] - a[1] || late(b[0]) - late(a[0]) || ZOMBIES[b[0]].from - ZOMBIES[a[0]].from);
    // of lanes that let in as many, the one of the last life
    const worst = most > 0 ? (end && lanes[end.lane] === most ? end.lane : lanes.indexOf(most)) : null;
    if (worst === null) return { kinds, lanes, open: S.lanes.slice(), worst, text: '' };
    // a lane nobody guarded says more than who came along it: no post that shoots was built there all day, or all of them were broken
    const none = S.def.special !== 'slingshot' && !S.posts.some((q) => reach(q).includes(worst));
    const lane = !none ? '' : !guarded[worst] ? tr('Nobody was on guard here. Put a post into this lane first.') : !broken[worst] ? ''
      : canHave('desk', S.day) ? tr('The zombies broke your posts here. Next time: a Desk Wall in front of them, a stone at the first zombie, and a repaired barricade.')
        : tr('The zombies broke your posts here. Next time: a stone at the first zombie, and a repaired barricade.');
    const text = kinds.length && ZOMBIES[kinds[0][0]].boss ? of(kinds[0][0], S.day) : lane ? lane : kinds.length ? of(kinds[0][0], S.day, S.loadout.posts.concat(S.loadout.teachers)) : '';
    return { kinds, lanes, open: S.lanes.slice(), worst, text };
  }
  return { of, lost, bossLine, isGuest };
})();
