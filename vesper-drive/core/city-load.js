'use strict';

// Vesper Drive — builds the city behind the title screen. City.compile works for a second or two, too long for one frame, so it runs in a
// worker. The worker is made from the text of the functions that are already in the page: that works from file:// too, where a worker may not
// load a file. When there is no worker, or it fails, the page compiles by itself. The answer is the same city either way (tools/play-check.js).
//   CityLoad.start() → Promise of the city, may be called again · CityLoad.city, null until it is there · CityLoad.share 0…1, what is done
//   CityLoad.by 'worker' | 'page' · CityLoad.ms, how long it took · CityLoad.why, the reason when the worker was not used
// Used by game.js.

const CityLoad = (() => {
  // what has been done when a step of the compile ends, as a share of its time (measured in Node, tools/play-check.js prints the real ones)
  const STEPS = [['CityRoads', 'land', 0.22], ['CityRoads', 'lines', 0.38], ['CityRoads', 'nodes', 0.45], ['CityRoads', 'heights', 0.7], ['CityRoads', 'shape', 0.78], ['CityFill', 'run', 0.98]];
  const state = { city: null, share: 0, by: null, ms: 0, why: '' };
  let job = null;

  // an object of functions as source text again
  function source(name, o) {
    return 'const ' + name + ' = {\n' + Object.keys(o).map((k) => {
      if (typeof o[k] !== 'function') return JSON.stringify(k) + ': ' + JSON.stringify(o[k]);
      const s = o[k].toString();
      return new RegExp('^(async\\s+)?\\*?\\s*' + k.replace('$', '\\$') + '\\s*\\(').test(s) ? s : JSON.stringify(k) + ': ' + s;
    }).join(',\n') + '\n};\n';
  }
  function program() {
    const data = (name, v) => 'const ' + name + ' = ' + JSON.stringify(v) + ';\n';
    return "'use strict';\n" + data('ROAD_KINDS', ROAD_KINDS) + data('CITY_RULES', CITY_RULES) + data('BLOCK_STYLES', BLOCK_STYLES) +
      source('Utils', Utils) + CityPath.toString() + '\n' + source('CityRoads', CityRoads) + source('CityFill', CityFill) + source('City', City) +
      'const PARTS = { CityRoads, CityFill };\n' +
      'for (const [o, k, share] of ' + JSON.stringify(STEPS) + ') { const f = PARTS[o][k]; if (f) PARTS[o][k] = function (...a) { const r = f.apply(this, a); postMessage({ share }); return r; }; }\n' +
      'onmessage = (e) => { const c = City.compile(e.data); delete c.nodesNear; delete c.index.cx; delete c.index.cz; postMessage({ city: c }); };\n';
  }
  // three small functions of the city cannot travel between threads: here they are made again (as in City.indexRoads)
  function revive(c) {
    const S = c.size, { nx, nz, x0, z0, c: m, start, items } = c.index;
    // the index is written anew, with its fields in the order of City.indexRoads: a copy that only gets two fields more can end on a map of its own
    // that V8 gives up, and then nearestRoad, ground and hits lose their fast code (seen in Node: up to 5 times the garbage of a step)
    c.index = {
      nx, nz, x0, z0, c: m,
      cx: (x) => Utils.clamp(Math.floor((x - S.x0) / m), 0, nx - 1),
      cz: (z) => Utils.clamp(Math.floor((z - S.z0) / m), 0, nz - 1),
      start, items
    };
    c.nodesNear = (x, z, r) => {
      const out = [];
      for (let i = Math.floor((x - r) / 60); i <= Math.floor((x + r) / 60); i++) for (let j = Math.floor((z - r) / 60); j <= Math.floor((z + r) / 60); j++) for (const m of c.nodeCells.get(i * 4096 + j) || []) if (Math.hypot(m.x - x, m.z - z) < r) out.push(m);
      return out;
    };
    return c;
  }

  function byWorker() {
    return new Promise((done, fail) => {
      const url = URL.createObjectURL(new Blob([program()], { type: 'text/javascript' })), w = new Worker(url);
      const end = (then, v) => { w.terminate(); URL.revokeObjectURL(url); then(v); };
      w.onmessage = (e) => { if (e.data.city) end(done, revive(e.data.city)); else state.share = Math.max(state.share, e.data.share); };
      w.onerror = (e) => { if (e.preventDefault) e.preventDefault(); end(fail, new Error(e.message || 'the worker stopped')); };
      w.onmessageerror = () => end(fail, new Error('the city could not be passed on'));
      w.postMessage(CITY);
    });
  }
  // the page itself: a moment later, so that what is on the screen is painted first
  const byPage = () => new Promise((done, fail) => setTimeout(() => { try { done(City.compile(CITY)); } catch (e) { fail(e); } }, 60));

  function start() {
    if (job) return job;
    const t0 = performance.now(), ready = (by) => (city) => { Object.assign(state, { city, by, share: 1, ms: Math.round(performance.now() - t0) }); return city; };
    let first; try { first = byWorker(); } catch (e) { first = Promise.reject(e); }
    job = first.then(ready('worker'), (e) => { state.why = String((e && e.message) || e); return byPage().then(ready('page')); });
    return job;
  }
  return { start, revive, get city() { return state.city; }, get share() { return state.share; }, get by() { return state.by; }, get ms() { return state.ms; }, get why() { return state.why; } };
})();
