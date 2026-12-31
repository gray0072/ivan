'use strict';

// Vesper Drive — the rules of the story: which scene belongs to which moment, the queue, the radio, the hints, the hidden things.
// Works only on save.story (and reads the career); nothing is drawn or emitted here. The words are in data/story.js and data/hints.js,
// texts are {key, params} for tr(). Who calls Story.on and when: spec/contracts.md, "Story".

const Story = {
  // fills what is missing or broken; call it after Career.start and, after every load, after Career.ready
  ready(save) {
    const st = save.story, list = (v) => (Array.isArray(v) ? v : []), obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
    st.seen = [...new Set(list(st.seen).filter((id) => STORY[id]))];
    const inLine = new Set();
    st.queue = list(st.queue).filter((id) => STORY[id] && !st.seen.includes(id) && !inLine.has(id) && inLine.add(id));
    const words = obj(st.words); st.words = {};               // what stands in the {…} of a scene: the name of a car, of a street
    for (const id in words) if (STORY[id]) { const p = st.words[id] = {}; for (const k in obj(words[id])) if (typeof words[id][k] === 'string') p[k] = words[id][k].slice(0, 40); }
    const hints = obj(st.hints); st.hints = {};
    for (const id of HINT_IDS) if (hints[id]) st.hints[id] = true;
    const r = obj(st.radio), num = (v) => (Number.isFinite(v) && v >= 0 ? v : 0);
    st.radio = { n: num(r.n) | 0, at: num(r.at), day: num(r.day) | 0, news: num(r.news) | 0, cut: num(r.cut) | 0, last: list(r.last).filter((i) => Number.isInteger(i) && RADIO[i]).slice(-STORY_RULES.radioMemory) };
    return save;
  },

  // ----- scenes -----
  had(save, id) { return save.story.seen.includes(id) || save.story.queue.includes(id); },

  fits(save, s, name, data) {
    const st = save.story, had = (id) => Story.had(save, id);
    if (Array.isArray(s.on) ? !s.on.includes(name) : s.on !== name) return false;
    for (const k of ['id', 'type']) if (s[k] !== undefined && s[k] !== data[k]) return false;
    for (const k of ['won', 'built']) if (s[k] !== undefined && s[k] !== !!data[k]) return false;
    if (s.need && !s.need.some(had)) return false;
    if (s.not && s.not.some(had)) return false;
    if (s.place && Career.place(save) > s.place) return false;
    if (s.leaders !== undefined && Career.leaders(save) !== s.leaders) return false;
    if (s.tapes && st.tapes.length < s.tapes) return false;
    if (s.crown && !save.board.crown) return false;
    if (s.full && Career.percent(save) < 100) return false;
    if (s.goals && Career.goals(save).some((g) => !g.ok)) return false;
    return !s.any || Career.place(save) <= s.any.place || st.tapes.includes(s.any.tape);
  },

  // something happened: puts the scenes that belong to it in the queue and returns them, in order. Each comes once in a game.
  // data.words = what stands in their {…}, for example { car: 'Tarn Civet' }
  on(save, name, data = {}) {
    const st = save.story;
    for (const id of st.queue.filter((q) => STORY[q].until === name)) Story.done(save, id);
    let add = STORY_IDS.filter((id) => !Story.had(save, id) && Story.fits(save, STORY[id], name, data));
    if (name === 'board') {                                    // several places at once: only the highest is told, the others go to the list
      const best = Math.min(...add.map((id) => STORY[id].place));
      for (const id of add) if (STORY[id].place !== best) st.seen.push(id);
      add = add.filter((id) => STORY[id].place === best);
    }
    for (const id of add) { st.queue.push(id); if (data.words && STORY[id].lines.some((l) => l[1].includes('{'))) st.words[id] = Object.assign({}, data.words); }
    return add.map((id) => Story.scene(save, id));
  },

  // the scene to show now, or null. live: false = a window, when nothing moves · true = the strip while driving
  next(save, live = false) {
    const id = save.story.queue.find((q) => !!STORY[q].live === live);
    return id ? Story.scene(save, id) : null;
  },
  // read or skipped: from now on it is in the list
  done(save, id) {
    const st = save.story, i = st.queue.indexOf(id);
    if (i < 0) return false;
    st.queue.splice(i, 1); st.seen.push(id);
    return true;
  },
  // everything to read again, the oldest first
  list(save) { return save.story.seen.map((id) => Story.scene(save, id)); },

  // {id, live, title:{key, params}, lines:[{who, name, role, key, params}]}; names stay as they are, role goes through tr()
  scene(save, id) {
    const s = STORY[id], params = save.story.words[id] || {};
    return { id, live: !!s.live, title: Story.title(id), lines: s.lines.map(([who, key]) => Object.assign({ who, key, params }, Story.person(who))) };
  },
  person(who) {
    if (!who) return { name: null, role: null };
    const p = CAST[who];
    return p ? { name: p.name, role: p.role } : { name: RIVAL_BY_ID[who].name, role: null };
  },
  // params.district is an English key for tr()
  title(id) {
    const s = STORY[id], key = STORY_TITLES[s.title];
    if (s.title === 'find') return { key: Career.item(s.id).name, params: {} };
    if (!key) return { key: s.title, params: {} };
    return { key, params: s.title === 'lap' ? { district: DISTRICTS[s.id].name } : { name: RIVAL_BY_ID[s.id].name } };
  },

  // ----- the radio -----
  // a street that carries the player's name, the newest one
  street(save) { const r = (save.routes || []).filter((x) => x.name && x.wins >= CAREER.route.wins).pop(); return r ? r.name : null; },

  // the power cut of this evening while it is still to come (now.cut, from Career.now)
  cutSoon(save, now) { const c = now.cut; return !now.dark && !!c && save.hour < c.from && c.from - save.hour <= CAREER.cut.warn; },

  // how well a line fits now: 0 = not at all; the closer it is tied to the moment, the more often it is chosen
  radioWeight(save, w, now) {
    const within = (v, [a, b]) => (a <= b ? v >= a && v <= b : v >= a || v <= b), seen = save.story.seen;
    let k = 1;
    if (w.hour) { if (!within(save.hour, w.hour)) return 0; k += 1.5; }
    if (w.weather) { if (now.weather !== w.weather) return 0; k += 2; }
    if (w.tide !== undefined) { if (now.tide !== w.tide) return 0; k += 0.5; }
    if (w.dark) { if (!now.dark) return 0; k += 8; }
    if (w.cut) { if (!Story.cutSoon(save, now)) return 0; k += 8; }
    if (w.place) { if (save.board.crown || !within(Career.place(save), w.place)) return 0; k += 2; }
    if (w.crown !== undefined) { if (save.board.crown !== w.crown) return 0; k += 1; }
    if (w.leaders && !within(Career.leaders(save), w.leaders)) return 0;
    if (w.district) { if (now.district !== w.district) return 0; k += 2; }
    if (w.street) { if (!Story.street(save)) return 0; k += 4; }
    if (w.shown) { if (!seen.includes(w.shown)) return 0; k += 2; }
    if (w.before && seen.includes(w.before)) return 0;
    return k;
  },

  // the next words of Dusk FM, or null: too soon, or nothing that is not still in everybody's ears.
  // now = {weather:'clear'|'overcast'|'rain'|'fog', tide: the Low Road is dry, dark: district without light|null, cut: {district, from}|null, district: where the player is},
  // which is Career.now(world). The warning of a power cut comes before everything else, once a day
  radio(save, now = {}) {
    const r = save.story.radio, h = save.day * 24 + save.hour, b = save.board;
    if (h >= r.at && h < r.at + STORY_RULES.radioGap) return null;
    const say = (id, key, params) => { r.at = h; r.n++; return { id, who: 'pelle', key, params }; };
    if (r.day !== b.day) { r.day = b.day; r.news = 0; }
    const warn = Story.cutSoon(save, now) && r.cut !== save.day;
    if (!warn && r.n % 2 === 0 && r.news < b.news.length) { const n = b.news[r.news++]; return say('news', n.key, Object.assign({}, n.params)); }
    const all = [];
    let sum = 0;
    RADIO.forEach(([w], i) => { const k = warn ? (w.cut && r.last[r.last.length - 1] !== i ? 1 : 0) : w.cut || r.last.includes(i) ? 0 : Story.radioWeight(save, w, now); if (k) { sum += k; all.push([i, k]); } });
    if (!all.length) return null;
    let x = Utils.hash(r.n, b.seed % 1e6) * sum, i = 0;
    while (i < all.length - 1 && (x -= all[i][1]) >= 0) i++;
    const k = all[i][0];
    r.last.push(k); if (r.last.length > STORY_RULES.radioMemory) r.last.shift();
    const params = {};
    if (warn) { r.cut = save.day; params.district = DISTRICTS[now.cut.district].name; }
    if (RADIO[k][0].dark) params.district = DISTRICTS[now.dark].name;
    if (RADIO[k][0].street) params.street = Story.street(save);
    if (RADIO[k][0].place) params.place = Career.place(save);
    return say(k, RADIO[k][1], params);
  },

  // ----- hints -----
  // {id, key, params} the first time, else null. input: 'keys' | 'pad' | 'touch' (Input.device); t = seconds of play: two hints never come together
  hint(save, name, { input = 'keys', t } = {}) {
    const st = save.story, h = HINTS[name];
    if (!h || st.hints[name]) return null;
    if (t !== undefined) { if (Story.hintT !== undefined && t >= Story.hintT && t < Story.hintT + STORY_RULES.hintGap) return null; Story.hintT = t; }
    st.hints[name] = true;
    return { id: name, key: typeof h === 'string' ? h : h[input] || h.keys, params: {} };
  },

  // ----- hidden things -----
  // the nearest thing that is open for this career and not found yet: {id, dist, here}; the hour, tide and light are asked by Career.canFind
  near(save, x, z, max = 150) {
    let best = null;
    for (const f of Career.findsOpen(save)) {
      const h = HIDES[f.id], dist = Math.hypot(h.x - x, h.z - z);
      if (dist <= max && (!best || dist < best.dist)) best = { id: f.id, dist, here: dist <= STORY_RULES.findRadius };
    }
    return best;
  },
};
