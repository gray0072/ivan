// The slides of docs/showcase.gif: the story from the first letter to the great storm (node --experimental-websocket
// tools/showcase.js flight-simulator [slide ...], see the header of tools/showcase.js and docs/testing.md). English,
// Medium, no cheats: the marker flies the plane headless into each moment, then the page draws it.

// the simulation goes on for `s` seconds at once, flown to the marker, firing at what is locked
const FLY = `window.flySome = (s) => { for (let i = 0; i < s * 30 && G.mode === 'play'; i++) {
  const n = Mission.nav(), g = n && (n.aim || n);
  if (g && P.state === 'fly') {
    CTRL.turn = clamp(angDiff(headingTo(P.x, P.z, g.x, g.z), P.heading) * 2.5, -1, 1);
    const low = Terrain.ground(P.x + Math.sin(P.heading) * 160, P.z - Math.cos(P.heading) * 160) + 45, y = n.low ? g.y : Math.max(g.y, low);
    CTRL.climb = clamp((Math.atan2(y - P.y, Math.max(60, Math.hypot(g.x - P.x, g.z - P.z))) - P.pitch) * 5, -1, 1);
  }
  CTRL.fire = !!P.lock && !G.noGuns;
  P.hp = P.hpMax;
  Sim.update(1 / 30); HUD.update(1 / 30);
} Input.release(); }; 1`;

async function boot(h) {
  await h.page('flight-simulator', 3000);
  await h.ev(`Lang.set('en'); Settings.set('difficulty', 'medium');
    MISSIONS.forEach((m, i) => { Progress.data.stars[m.id] = i < 8 ? 2 + i % 2 : 1; });
    Object.assign(Progress.data, { coins: 185, upgrades: { engine: 1, boost: 2 }, feathers: [1, 4, 7] });
    Flow.menu(); Scene3D.finish(); 1`);
  await h.ev(FLY);
}

// `step`: its index in the mission; `s`: seconds flown before the picture; `before`, `after`: JS then
async function mission(h, id, s, o = {}) {
  await boot(h);
  h.log(id, await h.ev(`(() => { Flow.mission('${id}', { read: true }); while (G.stepIndex < ${o.step || 0}) Mission.endStep();
    ${o.before || ''}; flySome(${s}); ${o.after || ''}; return [G.step.type, P.state, Math.round(P.x), Math.round(P.y), Math.round(P.z)].join(' '); })()`));
  await h.sleep(o.wait || 500);
}

module.exports = {
  viewport: [1280, 720],
  gif: ['--no-dither'],
  slides: [
    { name: '00-title', take: async (h) => { await boot(h); await h.ev(`Progress.data.stars = {}; Flow.menu(); 1`); await h.sleep(2500); } },
    { name: '01-first-mail', take: (h) => mission(h, 'first-mail', 10.5) },
    { name: '02-balloons', take: (h) => mission(h, 'balloons', 15) },
    { name: '03-parcels', take: (h) => mission(h, 'parcels', 13) },
    { name: '04-race', take: (h) => mission(h, 'race', 22, { after: `Settings.set('view', 'chase')`, wait: 700 }) },
    { name: '05-fire', take: (h) => mission(h, 'fire', 24) },
    { name: '07-night-mail', take: (h) => mission(h, 'night-mail', 16) },
    { name: '09-medicine', take: (h) => mission(h, 'medicine', 17) },
    { name: '10-slow-balloon', take: (h) => mission(h, 'slow-balloon', 20) },
    { name: '11-colossus', take: (h) => mission(h, 'colossus', 9) },
    { name: '12-great-storm', take: (h) => mission(h, 'great-storm', 12, { step: 2,   // on the ropes
      before: `{ const c = Colossus.get(); Plane.reset({ x: c.x + 260, y: 300, z: c.z, heading: 1.57 }); c.heading = 1.57; }`, wait: 3500 }) },
    { name: '13-map', take: async (h) => { await boot(h); await h.ev(`const book = (stars, score, time) => ({ stars, met: [stars > 1, stars > 2], score, time });
      MISSIONS.slice(0, 8).forEach((m, i) => { Progress.data.log[m.id] = { easy: book(3, 2400, 170), medium: book(2 + i % 2, 3150 + i * 40, 158) }; });
      Progress.data.log.balloons.hard = book(3, 4105, 128); UI.open('missions', { at: 1 }); 1`); await h.sleep(600); } },
    // endless mail: which letter next?
    { name: '14-letters', take: async (h) => { await boot(h);
      await h.ev(`Flow.other('endless'); flySome(3); Plane.onRunway('central'); { const o = (id, to, points) => ({ letter: LETTERS.find((l) => l.id === id), to, dist: 3000, seconds: id === 'storm' ? 58 : 66, points }), list = [o('honey', 'south', 1180), o('storm', 'north', 2350)]; G.s.choice = list; GameEvents.emit('letterChoice', { list, leg: 5, neat: 2 }); } 1`);
      await h.sleep(900); } }
  ]
};
