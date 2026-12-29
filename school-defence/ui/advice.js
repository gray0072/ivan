'use strict';

// School Defence — what stops a zombie, said for this player: Advice.of(kind, day) picks the first line whose post or teacher
// is open on that day, so nobody is sent for a thing that is still locked. The briefing says it before the day, the results
// after a lost one: Advice.lost() counts who got into the school today and says what stops the most frequent of them.
// ZOMBIES.*.stop (the Cards) is the full list; a new kind of zombie gets a line here.

const Advice = (() => {
  const STONE = 'stone';                 // the hero can always throw
  // the best answer first: [the post or the teacher it needs, the line]
  const LINES = {
    walker: [['balloon', () => tr('A water balloon hits a whole crowd at once.')], ['chalk', () => tr('Two Chalk Throwers in a lane stop twice as many. The maths teacher has checked.')]],
    runner: [['desk', () => tr('Runners run round your posts, but not through a Desk Wall.')], [STONE, () => tr('A stone trips a runner.')]],
    bucket: [['books', () => tr('Nothing dents a bucket like a heavy book.')], ['balloon', () => tr('Water balloons do not mind a bucket. Chalk does.')], [STONE, () => tr('A stone makes anybody stumble.')]],
    jumper: [['soap', () => tr('Nobody jumps from a Soapy Floor, and a stone knocks the pole away.')], [STONE, () => tr('A stone knocks the pole away.')]],
    sign: [['balloon', () => tr('Water balloons fly over the sign, and a stone makes it drop.')], [STONE, () => tr('A stone makes the sign drop: then the posts can hit')]],
    piggy: [['balloon', () => tr('A splash gets both of them at once.')], [STONE, () => tr('A stone stops the small one.')]],
    rider: [['desk', () => tr('The little one runs round your posts, but not through a Desk Wall.')], [STONE, () => tr('A stone stops the small one.')]],
    big: [['books', () => tr('Books are heavy enough for a Big Guy. A Desk Wall gives them time.')], ['chemistry', () => tr('A wall and the sticky solution hold a Big Guy while everybody shoots.')], [STONE, () => tr('A stone makes anybody stumble.')]],
    floater: [[STONE, () => tr('One stone pops the balloon. Straight shots only wave at it.')]],
    rubber: [['books', () => tr('Books, chalk and balls work on rubber. Water and zaps do not.')], ['chalk', () => tr('Chalk works on rubber. Water does not.')]],
    shouter: [[STONE, () => tr('A stone makes a Shouter quiet, and nobody hurries any more.')]],
    football: [['soap', () => tr('A stone or a Soapy Floor ends the charge')], [STONE, () => tr('A stone ends the charge.')]],
    cart: [['balloon', () => tr('Water balloons fly over the cart. Give it a cheap post to flatten.')], [STONE, () => tr('A stone makes anybody stumble.')]],
    strongman: [[STONE, () => tr('All the fire into his lane, and a stone each time the dumbbell goes up.')]],
    bus: [['balloon', () => tr('Posts in every lane, and water balloons for the crowd at the bus door.')]],
    rockstar: [[STONE, () => tr('The guitar goes up? A stone stops the chord')]],
    digger: [['books', () => tr('Books and balloons fly over the bucket of the Digger.')]],
    circus: [[STONE, () => tr('A stone knocks the flying one down. Keep a post near every door.')]],
    mayor: [[STONE, () => tr('Stones for the balloons, and a stone for every speech.')]]
  };
  let gotIn = {};
  GameEvents.on('dayStart', () => { gotIn = {}; });
  GameEvents.on('through', (d) => { gotIn[d.z.kind] = (gotIn[d.z.kind] || 0) + 1; });

  // the line for a kind on a day, translated. took: the ids in the bag today; what was taken goes before what is only open
  function of(kind, day, took) {
    const list = LINES[kind], p = Prefs.progress, open = Progress.openPosts(p, day).concat(Progress.openTeachers(p, day), STONE);
    if (!list) return '';
    const can = list.filter(([id]) => open.includes(id)), l = (took && can.find(([id]) => id === STONE || took.includes(id))) || can[0];
    return l ? l[1]() : '';
  }
  // of the day in S that was lost: { kinds: [[kind, n] …] the most frequent first, lanes: how many in each, open: the open lanes,
  // worst: the lane, text }
  function lost() {
    const kinds = Object.entries(gotIn).sort((a, b) => b[1] - a[1] || ZOMBIES[b[0]].from - ZOMBIES[a[0]].from), lanes = S.stats.through.slice(), most = Math.max(...lanes);
    const worst = most > 0 ? lanes.indexOf(most) : null;
    if (worst === null) return { kinds, lanes, open: S.lanes.slice(), worst, text: '' };
    // a lane nobody guarded says more than who came along it
    const bare = S.def.special !== 'slingshot' && !S.posts.some((q) => POSTS[q.kind].rate && Math.abs(q.lane - worst) <= (postStats(q.kind, q.level, q.mastery).sides || 0));
    const text = kinds.length && ZOMBIES[kinds[0][0]].boss ? of(kinds[0][0], S.day) : bare ? tr('Nobody was on guard here. Put a post into this lane first.') : kinds.length ? of(kinds[0][0], S.day, S.loadout.posts.concat(S.loadout.teachers)) : '';
    return { kinds, lanes, open: S.lanes.slice(), worst, text };
  }
  return { of, lost };
})();
