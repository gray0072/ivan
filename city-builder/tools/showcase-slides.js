// The slides of docs/showcase.gif, one city from its first cottages to the Capital (node --experimental-websocket
// tools/showcase.js city-builder [slide ...], see the header of tools/showcase.js and docs/testing.md). Every picture is the
// same city of the balance bot (tools/bot.js, saveAt) in another month, put into the page as a saved game, so no cheat is used
// and what stands there was paid for. `see` puts the moment on: it runs in the page and returns [u, v, zoom] for the camera.
// The last slide is also screenshot.png, the picture of the gallery's card.

const { saveAt } = require('./bot');

const PROFILE = 'stars', LEVEL = 'medium', SEED = 3;
// the camera on the last building of a type; and a festival held there today, whatever was held before
const HELPERS = `
  const spot = (type) => city.buildings.filter((b) => b.type === type && !b.ruin).pop();
  const at = (type, zoom) => { const b = spot(type), d = def(b); return [b.x + d.w / 2, b.y + d.h / 2, zoom]; };
  const hold = (kind, type, zoom) => {
    city.money = Math.max(city.money, 2 * festivalPrice(festivalKind(kind)));
    const all = festivalKind(kind).at, before = spot(all[(all.indexOf(type) + all.length - 1) % all.length]);
    city.festival = { kind, b: before.id, from: city.month - 100, came: 0, over: true };
    holdFestival(kind);
    return at(type, zoom);
  };`;

// the city stopped at the moment when two rockets of City Day stand in the sky (render/festival.js)
const ROCKETS = `run.speed = 0; run.time = Math.ceil(run.time / 2.6) * 2.6 + 0.5 * 2.6;`;

// `wait` ms go by (the banner has gone then), `last` runs before the picture
function moment(name, months, wait, see, last) {
  return { name, take: async (h) => {
    const save = saveAt(PROFILE, LEVEL, SEED, months).save;
    await h.page('city-builder', 800);
    await h.ev(`state = 'menu'; preview = true; localStorage.setItem('cityBuilder.lang', 'en'); localStorage.setItem('cityBuilder.save.v1', ${JSON.stringify(save)}); 1`);
    await h.page('city-builder', 1500);
    h.log(name, await h.ev(`(() => {
      I18N.set('en');
      document.getElementById('continueBtn').click();
      ${HELPERS}
      Renderer.centerOn(...(() => { ${see} })());
      return city.name + ', ' + city.stats.population + ' residents, month ' + city.month;
    })()`));
    await h.sleep(wait);
    if (last) { await h.ev(last + ' 1'); await h.sleep(1200); }
  } };
}

module.exports = {
  viewport: [1280, 720],
  gif: ['--no-dither'],
  slides: [
    moment('1-hamlet', 2, 2500, `return at('house', 1.4);`),
    moment('2-village', 18, 2500, `return at('school', 1.1);`),
    moment('3-fire', 40, 2500, `const b = city.buildings.find((q) => q.fire); return [b.x + 1, b.y + 1, 1.3];`),
    moment('4-street-fair', 72, 7000, `return hold('fair', 'hall', 1.5);`),
    moment('5-old-town', 150, 3000, `return at('oldTown', 1.1);`),
    moment('6-station', 260, 4000, `return at('station', 1.3);`),
    moment('7-world-fair', 300, 4000, `return at('worldFair', 1.3);`),
    moment('8-city-day', 300, 7000, `hold('cityDay', 'zoo'); return at('amusement', 1);`, ROCKETS)
  ]
};
