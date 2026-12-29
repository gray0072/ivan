'use strict';

// School Defence — the hints of the first days (SPEC › Hints): one short line for each new thing, when it is needed, with an
// arrow on the yard (View.mark.tip) or a card of the bar that jumps. Shown once in a campaign (progress.hints); a hint goes
// away as soon as the player does what it says, and one who does it unasked never sees it. Notify draws the box.
//
//   day: the days it may come on, from … to     when(): it is time     text(): already translated     art: a picture
//   tip(): what the arrow points at      look(): the id of a post, a teacher or 'go' in the bar that jumps
//   done: [event, test]                  stay: it waits for the player and does not leave by itself

const Hints = (() => {
  const CHECK = 0.2;                     // s between two looks at the conditions
  const picked = () => !!Bar.picked;
  const walking = (n = 1, x = 8.7) => S.zombies.filter((z) => !zombieOut(z) && z.x < x).length >= n;
  const has = (kind) => S.zombies.some((z) => z.kind === kind && !zombieOut(z) && z.x < 8.8);
  const free = (...cols) => { for (const col of cols) for (const lane of [2, 1, 3, 0, 4]) if (S.lanes.includes(lane) && !S.blocked[lane + ',' + col] && !postAt(lane, col)) return { lane, col }; return null; };
  const stronger = () => S.posts.find((p) => canUpgrade(p).ok);
  const teacher = () => S.loadout.teachers.find((id) => S.teachers[id].cd <= 0);

  const LIST = [
    { id: 'build', from: 1, to: 1, stay: true, when: () => S.phase === 'ready', text: () => tr('Pick the Chalk Thrower, then tap the yard'), art: 'chalk',
      look: () => (picked() ? null : 'chalk'), tip: () => (picked() ? free(1, 2) : null), done: ['build'] },
    { id: 'stone', from: 1, to: 1, stay: true, when: () => walking(1, 9.5), text: () => tr('Tap a zombie: {name} throws a stone', { name: Dom.name() }), art: 'slingshot', tip: () => 'zombie', done: ['stone'] },
    { id: 'call', from: 1, to: 2, when: () => S.phase === 'break' && S.breakLeft < 13, text: () => tr('Ready? Call the wave for more parts'), art: 'parts', look: () => 'go', done: ['waveStart'] },
    { id: 'hold', from: 1, to: 2, when: () => S.wave >= 2 && walking(3) && S.stats.stones > 2, text: () => tr('Keep your finger on a zombie to throw again and again'), art: 'slingshot', done: null },
    { id: 'repair', from: 2, to: 5, when: () => S.parts >= 10 && S.lanes.some((l) => S.barricades[l].hp < S.barricades[l].hpMax * 0.85), text: () => tr('Tap the barricade to repair it'), art: 'planks', tip: () => 'barricade', done: ['repair'] },
    { id: 'upgrade', from: 2, to: 6, when: () => !picked() && S.wave > 0 && !!stronger(), text: () => tr('Tap a post to make it stronger'), art: 'star', tip: () => { const p = PostCard.openId === null && stronger(); return p ? { lane: p.lane, col: p.col, post: true } : null; }, done: ['upgrade'] },
    { id: 'desk', from: 3, to: 4, when: () => S.phase !== 'ready' && S.parts >= POSTS.desk.price && (S.incoming.some((q) => q.kind === 'runner') || has('runner')), text: () => tr('Runners do not stop for chalk: put a Desk Wall in their way'), art: 'desk', look: () => (picked() ? null : 'desk'), done: ['build', (d) => d.post.kind === 'desk'] },
    { id: 'teacher', from: 4, to: 8, when: () => !!teacher() && walking(3, 7.5), text: () => tr('Tap the teacher, then a place among the zombies'), art: 'chemistry', look: () => (picked() ? null : teacher()), done: ['teacher'] },
    { id: 'strongman', from: 5, to: 5, when: () => has('strongman'), text: () => tr('He lifts a dumbbell? A stone makes him drop it'), art: 'strongman', done: ['bossCancel'] },
    { id: 'belt', from: 7, to: 7, when: () => S.phase === 'ready' && !!S.belt, text: () => tr('The boxes are free: take one, then tap the yard'), art: 'parts', look: () => (picked() || !S.belt.length ? null : S.belt[0]), done: ['build'] },
    { id: 'sign', from: 6, to: 12, when: () => has('sign'), text: () => tr('A stone makes the sign drop: then the posts can hit'), art: 'sign', done: ['stumble', (d) => d.z.kind === 'sign'] },
    { id: 'sling', from: 14, to: 14, when: () => walking(2), text: () => tr('Hold your finger down and lead it from zombie to zombie'), art: 'slingshot', done: null }
  ];
  let wait = 0, shown = null;
  const seen = (h) => Prefs.progress.hints[h.id];
  // what a hint asks for was done
  function did(id) { if (!Prefs.progress.hints[id]) Notify.dropHint(id); }

  for (const h of LIST) if (h.done) GameEvents.on(h.done[0], (d) => { if (S && S.day >= h.from && !seen(h) && (!h.done[1] || h.done[1](d)) && (h.id !== 'call' || S.wave > 1)) did(h.id); });

  function point(h) {
    const id = h && h.look ? h.look() : null, was = document.querySelector('#bar .look'), n = id ? Bar.node(id) : null;
    if (was && was !== n) was.classList.remove('look');
    if (n && n !== was) n.classList.add('look');
    View.mark.tip = h && h.tip ? h.tip() : null;
  }
  // every frame of a day
  function tick(dt) {
    if (!S || S.result) { if (shown) { shown = null; point(null); } return; }
    if ((wait -= dt) <= 0) {
      wait = CHECK;
      for (const h of LIST) if (S.day >= h.from && S.day <= h.to && !seen(h) && h.when()) Notify.hint({ id: h.id, text: h.text(), art: h.art, stay: h.stay });
    }
    const now = LIST.find((h) => h.id === Notify.hintId) || null;
    if (now || shown) point(now);
    shown = now;
  }
  return { tick, did, ids: LIST.map((h) => h.id) };
})();
