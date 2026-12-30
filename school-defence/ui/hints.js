'use strict';

// School Defence — the hints (SPEC › Hints): one short line for each new thing of a day, when it is needed, with an
// arrow on the yard (View.mark.tip) or a card of the bar that jumps. Shown once in a campaign (progress.hints); a hint goes
// away as soon as the player does what it says, and one who does it unasked never sees it. Notify draws the box.
//
//   day: the days it may come on, from … to     when(): it is time     text(): already translated     art: a picture
//   tip(): what the arrow points at      look(): the id of a post, a teacher or 'go' in the bar that jumps
//   done: [event, test]                  stay: it waits for the player and does not leave by itself
//
// A hint comes once; what it taught can be forgotten. So a thing that lies unused for long jumps again without a word, at
// most once in CALL_AGAIN: a teacher who is ready while a lane is in danger, a card when there are parts for RICH posts.

const Hints = (() => {
  const CHECK = 0.2;                     // s between two looks at the conditions
  const RICH = 3, RICH_WAIT = 20, CALL_AGAIN = 30;      // posts; s with parts for so many and nothing built; s
  const CURE_READ = 8;                   // doses: then the hint makes room for the counter of the doses
  const picked = () => !!Bar.picked;
  const walking = (n = 1, x = 8.7) => S.zombies.filter((z) => !zombieOut(z) && z.x < x).length >= n;
  const has = (kind) => S.zombies.some((z) => z.kind === kind && !zombieOut(z) && z.x < 8.8 && (z.boss || zombieVisible(z)));
  const free = (...cols) => { for (const col of cols) for (const lane of [2, 1, 3, 0, 4]) if (S.lanes.includes(lane) && !S.blocked[lane + ',' + col] && !postAt(lane, col)) return { lane, col }; return null; };
  const at = (z) => (z ? { z } : null);
  // the first of a kind in the yard; the first one in the dark
  const one = (kind) => at(S.zombies.filter((z) => z.kind === kind && !zombieOut(z) && z.x < 9.3).sort((a, b) => a.x - b.x)[0]);
  const inDark = () => S.weather.night && S.zombies.filter((z) => !zombieOut(z) && z.x < 8.9 && !zombieVisible(z)).sort((a, b) => a.x - b.x)[0];
  const master = () => S.posts.find((p) => p.level === 3 && !p.mastery && canUpgrade(p, 'a').ok);
  const affords = (kind) => S.loadout.posts.includes(kind) && S.parts >= POSTS[kind].price && !S.posts.some((p) => p.kind === kind);
  const ready = (id) => S.teachers[id] && S.teachers[id].cd <= 0;
  const stronger = () => S.posts.find((p) => canUpgrade(p).ok);
  // a boss on its way in the school's half of the yard with no post before it (the Digger only throws a desk away)
  const ahead = (z) => S.posts.some((p) => !POSTS[p.kind].floor && inLane(z, p.lane) && p.col < z.x);
  const freeBoss = () => !S.curing && S.zombies.find((z) => z.boss && z.kind !== 'digger' && !zombieOut(z) && z.x < 4.5 && z.x > 1.2 && !ahead(z));
  const before = (z) => { for (let col = Math.min(BUILD_COLS, Math.floor(z.x)) - 1; col >= 0; col--) if (!S.blocked[z.lane + ',' + col] && !postAt(z.lane, col)) return { lane: z.lane, col }; return null; };
  const teacher = () => S.loadout.teachers.find((id) => S.teachers[id].cd <= 0);

  const LIST = [
    { id: 'build', from: 1, to: 1, stay: true, when: () => S.phase === 'ready', text: () => tr('Pick the Chalk Thrower, then tap the yard'), art: 'chalk',
      look: () => (picked() ? null : 'chalk'), tip: () => (picked() ? free(1, 2) : null), done: ['build'] },
    { id: 'stone', from: 1, to: 1, stay: true, when: () => walking(1, 9.5), text: () => tr('Tap a zombie: {name} throws a stone', { name: Dom.name() }), art: 'slingshot', tip: () => 'zombie', done: ['stone'] },
    { id: 'call', from: 1, to: 2, when: () => S.phase === 'break' && S.breakLeft < 13, text: () => tr('Ready? Call the wave for more parts'), art: 'parts', look: () => 'go', done: ['waveStart'] },
    { id: 'hold', from: 1, to: 2, when: () => S.wave >= 2 && walking(3) && S.stats.stones > 2, text: () => tr('Keep your finger on a zombie to throw again and again'), art: 'slingshot', done: null },
    { id: 'repair', from: 2, to: 5, when: () => S.parts >= 10 && S.lanes.some((l) => S.barricades[l].hp < S.barricades[l].hpMax * 0.85), text: () => tr('Tap the wrench: the barricade is repaired'), art: 'planks', tip: () => 'barricade', done: ['repair'] },
    { id: 'upgrade', from: 2, to: 6, when: () => !picked() && S.wave > 0 && !!stronger(), text: () => tr('Tap a post to make it stronger'), art: 'star', tip: () => { const p = PostCard.openId === null && stronger(); return p ? { lane: p.lane, col: p.col, post: true } : null; }, done: ['upgrade'] },
    { id: 'desk', from: 3, to: 4, when: () => S.phase !== 'ready' && S.parts >= POSTS.desk.price && (S.incoming.some((q) => q.kind === 'runner') || has('runner')), text: () => tr('Runners do not stop for chalk: put a Desk Wall in their way'), art: 'desk', look: () => (picked() ? null : 'desk'), done: ['build', (d) => d.post.kind === 'desk'] },
    { id: 'teacher', from: 4, to: 8, when: () => !!teacher() && walking(3, 7.5), text: () => tr('Tap the teacher, then a place among the zombies'), art: 'chemistry', look: () => (picked() ? null : teacher()), done: ['teacher'] },
    { id: 'strongman', from: 5, to: 5, when: () => has('strongman'), text: () => tr('He lifts a dumbbell? A stone makes him drop it'), art: 'strongman', done: ['bossCancel'] },
    { id: 'bossdesk', from: 5, to: 30, when: () => S.loadout.posts.includes('desk') && !S.belt && S.parts >= POSTS.desk.price && !!freeBoss(), text: () => tr('The way is free for the boss: a desk in front of it holds it up'), art: 'desk',
      look: () => (picked() ? null : 'desk'), tip: () => { const z = freeBoss(); return z ? before(z) : null; }, done: ['build', (d) => d.post.kind === 'desk' && S.zombies.some((z) => z.boss && !zombieOut(z) && inLane(z, d.post.lane) && d.post.col < z.x)] },
    { id: 'belt', from: 7, to: 7, when: () => S.phase === 'ready' && !!S.belt, text: () => tr('The boxes are free: take one, then tap the yard'), art: 'parts', look: () => (picked() || !S.belt.length ? null : S.belt[0]), done: ['build'] },
    { id: 'sign', from: 6, to: 12, when: () => has('sign'), text: () => tr('A stone makes the sign drop: then the posts can hit'), art: 'sign', done: ['stumble', (d) => d.z.kind === 'sign'] },
    { id: 'sling', from: 14, to: 14, when: () => walking(1, 9.5), text: () => tr('Hold your finger down and lead it from zombie to zombie'), art: 'slingshot', done: null },

    // the last two weeks
    { id: 'guitar', from: 15, to: 15, when: () => has('rockstar'), text: () => tr('The guitar goes up? A stone stops the chord'), art: 'rockstar', tip: () => one('rockstar'), done: ['bossCancel'] },
    { id: 'eyes', from: 16, to: 19, when: () => !!inDark(), text: () => tr('Posts shoot only at what is lit. {name} can hit the eyes!', { name: Dom.name() }), art: 'slingshot', tip: () => at(inDark()), done: ['stone', (d) => d.shot && !isLit(d.shot.tlane, d.shot.tx)] },
    { id: 'glow', from: 16, to: 19, when: () => S.weather.night && S.phase === 'break', text: () => tr('A post gives light around it: one put further out sees further'), art: 'lantern', tip: () => free(5, 4, 6), done: ['build', (d) => S.weather.night && d.post.col > 3] },
    { id: 'mastery', from: 16, to: 22, when: () => !picked() && !!master(), text: () => tr('This post can learn a special skill: tap it and choose'), art: 'star', tip: () => { const p = PostCard.openId === null && master(); return p ? { lane: p.lane, col: p.col, post: true } : null; }, done: ['upgrade', (d) => !!d.post.mastery] },
    { id: 'static', from: 16, to: 18, when: () => S.wave > 1 && affords('static'), text: () => tr('The zap jumps from zombie to zombie, and the generator gives light'), art: 'static', look: () => (picked() ? null : 'static'), done: ['build', (d) => d.post.kind === 'static'] },
    { id: 'floater', from: 17, to: 19, when: () => has('floater'), text: () => tr('A balloon flies over every post: pop it with a stone'), art: 'floater', tip: () => one('floater'), done: ['interrupt', (d) => d.what === 'balloon'] },
    { id: 'rubber', from: 18, to: 20, when: () => has('rubber'), text: () => tr('Rubber laughs at water, soap and zaps: use chalk, balls and books'), art: 'rubber', tip: () => one('rubber'), done: null },
    { id: 'band', from: 18, to: 20, when: () => S.wave > 1 && affords('band'), text: () => tr('The School Band pushes back three lanes: put it in the middle one'), art: 'band', look: () => (picked() ? null : 'band'), done: ['build', (d) => d.post.kind === 'band'] },
    { id: 'shouter', from: 19, to: 21, when: () => has('shouter'), text: () => tr('The megaphone makes the others run: a stone makes it quiet'), art: 'shouter', tip: () => one('shouter'), done: ['interrupt', (d) => d.what === 'megaphone'] },
    { id: 'digger', from: 20, to: 20, when: () => has('digger'), text: () => tr('Books and balloons fly over its bucket. A stone saves the post it digs out'), art: 'digger', tip: () => one('digger'), done: ['bossCancel'] },
    { id: 'lantern', from: 21, to: 21, stay: true, when: () => S.phase === 'ready' && S.lanterns > 0, text: () => tr('The school is dark: put your lanterns where you want to see'), art: 'lantern', look: () => (picked() ? null : 'lantern'), tip: () => (picked() ? free(6, 5) : null), done: ['build', (d) => d.post.kind === 'lantern'] },
    { id: 'physics', from: 21, to: 24, when: () => ready('physics') && S.posts.length > 3 && walking(4, 7.5), text: () => tr('The Physics teacher makes the posts around a place twice as fast'), art: 'physics', look: () => (picked() ? null : 'physics'), done: ['teacher', (d) => d.id === 'physics'] },
    { id: 'football', from: 22, to: 24, when: () => has('football'), text: () => tr('A stone or a Soapy Floor ends the charge'), art: 'football', tip: () => at(S.zombies.find((z) => z.flags.charge && !zombieOut(z) && z.x < 9.3)), done: ['interrupt', (d) => d.what === 'charge'] },
    { id: 'drone', from: 22, to: 24, when: () => S.wave > 1 && affords('drone'), text: () => tr('The drone flies by itself over three lanes and sees in the dark'), art: 'drone', look: () => (picked() ? null : 'drone'), done: ['build', (d) => d.post.kind === 'drone'] },
    { id: 'cart', from: 23, to: 25, when: () => has('cart'), text: () => tr('A cart flattens the first post it meets: put a cheap one in front'), art: 'cart', tip: () => one('cart'), done: null },
    { id: 'foam', from: 24, to: 26, when: () => S.wave > 0 && affords('foam'), text: () => tr('The Foam Volcano hits everybody just ahead: put it close to the crowd'), art: 'foam', look: () => (picked() ? null : 'foam'), done: ['build', (d) => d.post.kind === 'foam'] },
    { id: 'circus', from: 25, to: 25, when: () => S.zones.some((z) => z.kind === 'aim'), text: () => tr('A zombie from the cannon lands on the target: hit it in the air'), art: 'circus', tip: () => at(S.zombies.find((z) => z.flight)), done: ['interrupt', (d) => d.what === 'flight'] },
    { id: 'bell', from: 26, to: 28, when: () => ready('head') && walking(9), text: () => tr('The bell makes every zombie step back: keep it for a bad moment'), art: 'head', look: () => (picked() ? null : 'head'), done: ['teacher', (d) => d.id === 'head'] },
    { id: 'supplies', from: 28, to: 28, when: () => S.phase === 'ready' && S.supplies.length > 1, text: () => tr('The next boxes come after waves {a} and {b}. Zombies drop nothing today, but calling a wave early pays a little', { a: S.supplies[0].after, b: S.supplies[1].after }), art: 'parts', done: null },
    { id: 'balloons', from: 30, to: 30, when: () => S.boss && S.boss.kind === 'mayor' && !zombieOut(S.boss) && S.boss.phase === 1 && S.boss.x < 8.5 && S.boss.flags.balloons > 0, text: () => tr('His balloons stop straight shots: a stone pops one at once'), art: 'mayor', tip: () => at(S.boss), done: ['bossPart'] },
    { id: 'cure', from: 30, to: 30, stay: true, when: () => S.curing, text: () => tr('Tap everybody: every stone is a dose. The town needs {n}', { n: ZOMBIES.mayor.doses }), art: 'vaccine', tip: () => at(S.boss), done: ['dose', (d) => d.left <= ZOMBIES.mayor.doses - CURE_READ] }
  ];
  let wait = 0, shown = null;
  const seen = (h) => Prefs.progress.hints[h.id];
  // what a hint asks for was done
  function did(id) { if (!Prefs.progress.hints[id]) Notify.dropHint(id); }

  for (const h of LIST) if (h.done) GameEvents.on(h.done[0], (d) => { if (S && S.day >= h.from && !seen(h) && (!h.done[1] || h.done[1](d)) && (h.id !== 'call' || S.wave > 1)) did(h.id); });

  // every dose counts for the town, whoever gets it
  GameEvents.on('cured', () => { if (S && S.curing && S.boss && S.boss.hp <= ZOMBIES.mayor.doses - CURE_READ) did('cure'); });

  function point(h) {
    const id = h && h.look ? h.look() : null, was = document.querySelector('#bar .look'), n = id ? Bar.node(id) : null;
    if (was && was !== n) was.classList.remove('look');
    if (n && n !== was) n.classList.add('look');
    View.mark.tip = h && h.tip ? h.tip() : null;
  }
  let rich = 0, calm = 0;
  const danger = (l) => { const b = S.barricades[l]; return (b.broken || b.hp / b.hpMax <= BARRICADE_DANGER) && S.zombies.some((z) => !zombieOut(z) && inLane(z, l) && z.x < 2.5); };
  function remind() {
    calm -= CHECK;
    const cards = S.belt || S.def.special === 'slingshot' || S.def.special === 'supplies' ? [] : S.loadout.posts, sum = cards.reduce((n, k) => n + POSTS[k].price, 0);
    rich = cards.length && S.parts >= (sum / cards.length) * RICH && free(1, 2, 3, 4, 5) ? rich + CHECK : 0;
    if (calm > 0 || S.phase === 'ready' || S.curing || Prefs.progress.hintsOff || picked() || Notify.hintId || PostCard.openId !== null) return;
    const ready = S.lanes.some(danger) ? S.loadout.teachers.filter((id) => S.teachers[id].cd <= 0) : [], used = S.stats.usedTeachers || {};
    const id = ready.find((t) => !used[t]) || ready[0] || (rich >= RICH_WAIT && cards.filter((k) => POSTS[k].rate && POSTS[k].price <= S.parts).sort((a, b) => POSTS[b].price - POSTS[a].price)[0]);
    if (!id || !Bar.node(id)) return;
    calm = CALL_AGAIN; rich = 0;
    Bar.call(Bar.node(id));
  }
  for (const e of ['build', 'upgrade']) GameEvents.on(e, () => { rich = 0; });
  GameEvents.on('dayStart', () => { rich = calm = 0; });
  // every frame of a day
  function tick(dt) {
    if (!S || S.result) { if (shown) { shown = null; point(null); } return; }
    if ((wait -= dt) <= 0) {
      wait = CHECK;
      for (const h of LIST) if (S.day >= h.from && S.day <= h.to && !seen(h) && h.when()) Notify.hint({ id: h.id, text: h.text(), art: h.art, stay: h.stay });
      remind();
    }
    const now = LIST.find((h) => h.id === Notify.hintId) || null;
    if (now || shown) point(now);
    shown = now;
  }
  return { tick, did, ids: LIST.map((h) => h.id) };
})();
