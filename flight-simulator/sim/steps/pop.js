'use strict';

// Step `pop`: balloons in shapes, one group after another; all of them hang there from the start.
// groups: [{ shape, at: [x, y, z], h: heading one flies in, n, r: size of the shape, gap, gold: [indexes], prize: { index: 'coins' | 'boost' | 'heart' } }]
// flee: { path, v }: one golden balloon that runs away along a loop (instead of groups).
// A group is done when POP_NEED of it is popped; the rest may stay. All of it without a break is a chain: extra points, G.stats.chains.
Steps.pop = {
  // each shape: the places of its balloons as [right, up, forward]
  shapes: {
    line: (n, r, gap) => Array.from({ length: n }, (_, i) => [0, 0, (i - (n - 1) / 2) * gap]),
    snake: (n, r, gap) => Array.from({ length: n }, (_, i) => [Math.sin(i / (n - 1) * TAU) * r, Math.sin(i / (n - 1) * TAU * 2) * r * 0.3, (i - (n - 1) / 2) * gap]),
    spiral: (n, r, gap) => Array.from({ length: n }, (_, i) => [Math.cos(i * 0.9) * r, Math.sin(i * 0.9) * r, (i - (n - 1) / 2) * gap]),
    ring: (n, r) => Array.from({ length: n }, (_, i) => [Math.sin(i / n * TAU) * r, Math.cos(i / n * TAU) * r, 0]),
    wall: (n, r, gap) => Array.from({ length: n }, (_, i) => { const w = Math.ceil(n / 3); return [(i % w - (w - 1) / 2) * gap, (Math.floor(i / w) - 1) * gap, 0]; }),
    // evenly along the outline, from the notch on top
    heart: (n, r) => {
      const line = [], out = [];
      let len = 0;
      for (let i = 0; i <= 240; i++) {
        const a = i / 240 * TAU, x = r * Math.pow(Math.sin(a), 3), y = r * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16;
        if (i) len += Math.hypot(x - line[i - 1][0], y - line[i - 1][1]);
        line.push([x, y, len]);
      }
      for (let i = 0, k = 0; i < n; i++) { while (line[k][2] < len * i / n) k++; out.push([line[k][0], line[k][1], 0]); }
      return out;
    },
    // a face: two eyes, the rest is the smile
    smile: (n, r) => Array.from({ length: n }, (_, i) => {
      if (i < 2) return [(i ? 0.45 : -0.45) * r, 0.45 * r, 0];
      const a = -1.2 + 2.4 * (i - 2) / (n - 3);
      return [Math.sin(a) * r, 0.35 * r - Math.cos(a) * r, 0];
    })
  },

  place(g) {
    const s = Math.sin(g.h || 0), c = Math.cos(g.h || 0);
    return this.shapes[g.shape](g.n, g.r || 60, g.gap || 45).map(([a, u, f]) => [g.at[0] + a * c + f * s, g.at[1] + u, g.at[2] + a * s - f * c]);
  },

  start(s, step) {
    s.i = s.n = 0;
    if (step.flee) {
      const track = makeTrack(step.flee.path, true), q = track.at(0);
      const t = Targets.add('gold', q.x, q.y, q.z, { flee: { track, d: 0, v: step.flee.v * lerp(FLEE_HARD, 1, G.D.assist), t: 0 }, prize: 'coins' });
      s.groups = [{ list: [t], at: q, popped: 0, need: 1 }];
    } else {
      s.groups = step.groups.map((g) => {
        const list = this.place(g).map(([x, y, z], i) => {
          const gold = (g.gold || []).includes(i);
          return Targets.add(gold ? 'gold' : 'balloon', x, y, z, { group: true, prize: g.prize && g.prize[i], color: (g.color || 0) + i % (g.colors || 2) });
        });
        return { list, at: { x: g.at[0], y: g.at[1], z: g.at[2] }, popped: 0, need: Math.ceil(list.length * POP_NEED) };
      });
    }
    s.of = s.groups.reduce((a, g) => a + g.list.length, 0);
  },

  update(s, dt) {
    s.n = 0;
    for (const g of s.groups) {
      const n = g.list.filter((t) => t.dead).length;
      if (n > g.popped) {
        // the chain of this group breaks when the combo ran out between two of its balloons
        if (g.popped && G.chain <= n - g.popped) g.broken = true;
        g.popped = n;
      }
      s.n += n;
      const all = n === g.list.length, first = !g.done;
      if (first && (all || (n >= g.need && !G.comboT))) {
        g.done = true;
        s.i++;
        const chain = all && !g.broken && n > 1, points = chain ? CHAIN_POINTS * n : 0;
        if (chain) { G.stats.chains++; G.score += points; }
        GameEvents.emit('group', { x: g.at.x, y: g.at.y, z: g.at.z, n: s.i, of: s.groups.length, chain, points });
        Mission.checkpoint();
        Mission.note(s.i);
      }
    }
    return s.i >= s.groups.length;
  },

  // the nearest balloon of the group in hand, then the nearest group
  nav(s) {
    if (!s.g || s.g.done) s.g = s.groups.reduce((a, g) => (!g.done && (!a || dist3(g.at, P) < dist3(a.at, P)) ? g : a), null);
    const g = s.g;
    if (!g) return null;
    let best = null, bd = Infinity;
    for (const t of g.list) { const d = dist3(t, P); if (!t.dead && d < bd) { bd = d; best = t; } }
    return best && { x: best.x, y: best.y, z: best.z, kind: best.kind, target: best };
  },
  progress(s, step) { return step.flee ? { text: 'Catch the golden balloon' } : { text: 'Balloons: {n} of {of}', n: s.n, of: s.of }; },
  // what is left flies away into the sky
  clear(s) { for (const g of s.groups) for (const t of g.list) if (!t.dead) t.rise = true; }
};
