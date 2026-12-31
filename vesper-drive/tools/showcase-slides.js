'use strict';

// The slides of docs/showcase.gif and the picture of the gallery card (node --experimental-websocket tools/showcase.js vesper-drive [slide …],
// see the header of tools/showcase.js): the real page on high quality. A race is brought to its moment by the bot; the save is set in the page.
// screenshot.png is the slide 04-old.

const url = 'file:///' + require('path').join(__dirname, '..', 'index.html').replace(/\\/g, '/');
const SEED = `try { if (!localStorage.getItem('vesperDrive.v1')) localStorage.setItem('vesperDrive.v1', JSON.stringify({ v: 1, lang: 'en', sound: 'off', music: 'off', quality: 'high' })); } catch (e) { }`;
const SETUP = `window.quiet = () => { for (let i = 0; i < 90 && UI.hasDialog; i++) UI.press('next'); Dialog.clear(); return !UI.hasDialog; };
window.toRace = (id, hour, seconds, weather) => {
  quiet(); const def = RACES.find((r) => r.id === id), w = Flow.world; Flow.race({ type: 'race', def, rule: Trips.rule(def), rivals: Trips.field(def) }); quiet(); Intro.stop(); if (Flow.state !== 'drive') Flow.drive();
  w.clock.hour = hour; const kind = weather || 'clear'; w.weather.kind = kind; w._plan = [{ from: 0, kind }]; w._planDay = w.clock.day;
  World.autopilot(w, 0.93); for (let i = 0; i < seconds * 120; i++) World.step(w, {}, PHYS.dt); Camera.reset(); return [w.race && w.race.state, w.race && w.race.me.place, w.clock.hour.toFixed(1)].join(' ');
}; 1`;
const open = async (h, car, colour) => {
  const until = async (js, s) => { for (let i = 0; i < s * 5; i++) { if (await h.ev(js) === true) return true; await h.sleep(200); } h.log('waited in vain: ' + js); return false; };
  await h.send('Page.addScriptToEvaluateOnNewDocument', { source: SEED }); await h.send('Page.navigate', { url });
  await until(`typeof UI === 'object' && UI.name === 'title' && !!CityLoad.city`, 60); await h.ev(SETUP); if (!car) return;
  await h.ev(`Flow.begin('${car}', '${colour}'); 1`); await until(`!Flow.loading && (Flow.state === 'talk' || Flow.state === 'drive')`, 60); await h.ev('quiet()'); await until(`Flow.state === 'drive'`, 20);
};
const race = (name, car, colour, id, hour, seconds, weather) => ({ name, take: async (h) => { await open(h, car, colour); h.log(name, await h.ev(`toRace('${id}', ${hour}, ${seconds}, ${JSON.stringify(weather || null)})`)); await h.sleep(5000); await h.ev('quiet()'); } });
const screen = (name, js) => ({ name, take: async (h) => { await open(h, js && 'civet', '#c01f3a'); if (js) await h.ev(js + '; 1'); await h.sleep(5000); } });

module.exports = {
  viewport: [1280, 720],
  limit: 240,
  slides: [
    screen('01-title'),
    screen('02-garage', `Save.data.credits = 9000; Flow.open('garage')`),
    race('03-glass', 'civet', '#c01f3a', 'glass-paper-round', 22.2, 7),
    race('04-old', 'civet', '#e0a21c', 'old-lamplighter', 20.2, 12),
    race('05-coast', 'civet', '#1f5fd0', 'coast-parasol', 14, 8),
    race('06-hills', 'civet', '#1f9a6a', 'hills-cedar-ring', 18.4, 14),
    race('07-harbour', 'civet', '#d8d8d2', 'harbour-crane-way', 22, 10, 'rain'),
    screen('08-map', `Flow.open('map')`),
    screen('09-board', `Flow.open('board')`)
  ]
};
