'use strict';

// Starglass — the pieces the screens are made of: our own drawn signs, prices, portraits, lamps, the row of an army with moving
// and splitting (UiTroops), a refusal with its way out (UiGo). Everything returns HTML; pictures are canvases that
// UiParts.paint fills. Used by every file of ui/.

const UiParts = (() => {
  // one-colour signs, 24 × 24, lines
  const SIGN = {
    close: 'M6 6l12 12M18 6 6 18', menu: 'M5 7h14M5 12h14M5 17h9', music: 'M9 17.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM9 17.500V6l10-2v11.500M19 15.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z', sound: 'M4 10v4h4l5 4V6l-5 4zM16.5 9a4 4 0 0 1 0 6M18.800 6.500a8 8 0 0 1 0 11', mute: 'M4 10v4h4l5 4V6l-5 4zM17 10l4 4M21 10l-4 4',
    oil: 'M12 3c3 4.500 5.500 7 5.500 10.500a5.500 5.500 0 0 1-11 0C6.500 10 9 7.500 12 3z', build: 'M4 20h16M6 20v-8l6-5 6 5v8M12 7V3M10 20v-5h4v5', hire: 'M9 8a3 3 0 1 0 .01 0zM3.500 20c0-4 2.500-6.500 5.500-6.500s5.500 2.500 5.500 6.500M18 7v6M15 10h6',
    go: 'M4 12h14M13 7l5 5-5 5', back: 'M20 12H6M11 7l-5 5 5 5', plan: 'M12 5c-5 0-8.500 4.500-9.500 7 1 2.500 4.500 7 9.500 7s8.500-4.500 9.500-7c-1-2.500-4.500-7-9.500-7zM12 9.500a2.500 2.500 0 1 0 .01 0z',
    heroes: 'M9.500 9a3 3 0 1 0 .01 0zM3.500 21c0-4 2.500-6 6-6s6 2 6 6M18.500 21V4M18.500 4c2 1 2 3.500 0 4.500', troops: 'M12 3l7 3v5.500c0 4.500-3 7.500-7 9.500-4-2-7-5-7-9.500V6zM12 7.500v8.500M8.500 11h7', market: 'M12 4v16M8 20h8M5 7h14M5 7l-2.500 6h5zM19 7l-2.500 6h5z', lens: 'M10.500 4.500a6 6 0 1 0 .01 0zM15 15l5.500 5.500M7.500 10a3 3 0 0 1 2.500-2.500',
    find: 'M10.500 4a6.500 6.500 0 1 0 .01 0zM15.500 15.500 21 21', warn: 'M12 4 2.500 20h19zM12 10v4.500M12 17v.5', tick: 'M5 12.500 10 18 19.500 6.500', hint: 'M9 18h6M10 21h4M8.500 15C6.500 13.500 6 11.500 6 10a6 6 0 0 1 12 0c0 1.500-.5 3.500-2.500 5z', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
    below: 'M3 8.500h4.500M16.500 8.500H21M12 3v17M7 15l5 5 5-5', above: 'M3 15.500h4.500M16.500 15.500H21M12 21V4M7 9l5-5 5 5', link: 'M12 3a2.800 2.800 0 1 0 .01 0zM12 15.400a2.800 2.800 0 1 0 .01 0zM12 8.600v6.800M3 12h5M16 12h5',
    frost: 'M12 2.500a3.400 3.400 0 1 0 .01 0zM12 9.300a6 6 0 1 0 .01 0zM6.500 13 3 9.500M17.500 13 21 9.500',
    fold: 'M6 9.500l6 6 6-6', ship: 'M2.500 14l6 2.500h7l6-2.500-3.500 6h-12zM12 3.500v12M12 3.500l5.500 9H12M12 6l-4.500 7H12', wave: 'M2.500 9c2-2.500 4.500-2.500 6.300 0s4.300 2.500 6.300 0 4.300-2.500 6.400 0M2.500 15.500c2-2.500 4.500-2.500 6.300 0s4.300 2.500 6.300 0 4.300-2.500 6.400 0', task: 'M7 4h10v16H7zM10 9h4M10 13h4M9 3.500h6', dawn: 'M3 18h18M6.500 18a5.500 5.500 0 0 1 11 0M12 4v4M4.500 9.500l2.500 2M19.500 9.500l-2.500 2', noon: 'M12 8a4 4 0 1 0 .01 0zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2', eclipse: 'M12 4a8 8 0 1 0 .01 0zM15.500 5.500a7 7 0 0 0 0 13',
    attack: 'M20 4l-1.500 5-7.500 7.500-3.500-3.500L15 5.500zM5.500 11.500l7 7M8.500 15.500 4 20', defence: 'M12 3l7 3v5.500c0 4.500-3 7.500-7 9.500-4-2-7-5-7-9.500V6z', damage: 'M12 2.500l2 5.100 5-2.200-2.200 5 5.100 2-5.100 2 2.200 5-5-2.200-2 5.100-2-5.100-5 2.200 2.200-5-5.100-2 5.100-2-2.200-5 5 2.200z', health: 'M12 20C5.500 15.500 3 12 3 8.500a4.500 4.500 0 0 1 9-1.200 4.500 4.500 0 0 1 9 1.200c0 3.500-2.500 7-9 11.500z', speed: 'M5 6l6 6-6 6M12.500 6l6 6-6 6', shots: 'M4 20 19 5M12.500 5H19v6.500M4 15v5h5',
    drill: 'M5 19 17 7V4h3v3L8 19M5 15l4 4', cover: 'M12 3l7 3v5.500c0 4.500-3 7.500-7 9.500-4-2-7-5-7-9.500V6z', focus: 'M12 7a5 5 0 1 0 .01 0zM12 2v5M12 17v5M2 12h5M17 12h5', breath: 'M12 3c1 4 5 5.500 5 10a5 5 0 0 1-10 0c0-2 1-3.500 2-4.500.5 1.500 1.500 2 2 2C11 8 11 5.500 12 3z'
  };
  const icon = (k) => '<svg class="sign" viewBox="0 0 24 24" aria-hidden="true"><path d="' + SIGN[k] + '"/></svg>';

  // the seven stores, in colour
  const STORE = {
    gold: '<ellipse cx="11" cy="17" rx="8" ry="3.6" fill="#a8742c"/><ellipse cx="11" cy="15.5" rx="8" ry="3.6" fill="#f2bd57"/><ellipse cx="13.5" cy="10.5" rx="7" ry="3.2" fill="#a8742c"/><ellipse cx="13.5" cy="9" rx="7" ry="3.2" fill="#ffd98a"/><path d="M10.5 9h6" stroke="#a8742c" stroke-width="1.4"/>',
    timber: '<path d="M4 15 15 9l5 3-11 6.5z" fill="#8a5a3c"/><path d="M4 10 14 5l5 3-10 5.5z" fill="#a9724c"/><ellipse cx="6.5" cy="16.7" rx="3" ry="3.3" fill="#e2b483"/><ellipse cx="6.5" cy="11.7" rx="3" ry="3.3" fill="#f0c897"/><circle cx="6.5" cy="11.7" r="1.2" fill="none" stroke="#a9724c"/>',
    stone: '<path d="M3 17l3-7 6-2 3 5-1 6-8 1z" fill="#8f97b0"/><path d="M6 10l6-2 3 5-5 1z" fill="#c3cadd"/><path d="M14 19l1-5 4-1 2.500 4-2 3z" fill="#757d98"/><path d="M15 14l4-1 2.500 4h-4z" fill="#aab2ca"/>',
    glass: '<path d="M11 2l5 8-3 12-6-5z" fill="#7fd0d6"/><path d="M11 2l1 9 1 11 3-12z" fill="#d2f5f2"/><path d="M17 12l4 3-3 6-3-2z" fill="#9fe0dc"/>',
    copper: '<path d="M3 18l2-6h14l2 6z" fill="#b5643c"/><path d="M5 12l2-3h10l2 3z" fill="#f0a271"/><path d="M8 9l1.500-4h6L17 9z" fill="#c9774a"/><path d="M9.500 5l1-1.500h4l1 1.500z" fill="#f7bd92"/>',
    stardust: '<path d="M12 9c4 0 7 3 7 6.500S16 21 12 21s-7-2-7-5.500S8 9 12 9z" fill="#6d5aa8"/><path d="M8.500 9.500 7 6l5 1.500L17 6l-1.500 3.500z" fill="#8f7bd0"/><path d="M12 11.500l1.200 2.600 2.800.4-2 1.900.5 2.700-2.500-1.300-2.500 1.300.5-2.700-2-1.900 2.800-.4z" fill="#fff0c0"/><circle cx="19" cy="4.5" r="1.200" fill="#fff0c0"/><circle cx="5" cy="4" r=".9" fill="#d9ccff"/>',
    frostsalt: '<path d="M6 20 4 12l3-5 3 6v7z" fill="#8fbcea"/><path d="M10 21V8l3-5 3 5v13z" fill="#cfe8ff"/><path d="M13 3l3 5v13h-3z" fill="#a4cdf2"/><path d="M16 20l1-8 3-2 1 5-2 5z" fill="#e8f5ff"/>'
  };
  const res = (r) => '<svg class="res" viewBox="0 0 24 24" role="img" aria-label="' + esc(tr(RES[r].name)) + '">' + STORE[r] + '</svg>';
  // a price: what is short is marked
  function cost(price, times = 1) {
    const list = RESOURCES.filter((r) => price[r]);
    if (!list.length) return '<span class="cost">' + esc(tr('free')) + '</span>';
    return '<span class="cost">' + list.map((r) => '<span class="' + (G && Economy.stock('you')[r] < price[r] * times ? 'short' : '') + '">' + res(r) + fmtNum(price[r] * times) + '</span>').join('') + '</span>';
  }

  // a button. o: { id, cls, spend, safe, why (greyed; the reason is its title), data: {…} }
  function btn(label, what, o = {}) {
    const data = Object.entries({ id: o.id, ...(o.data || {}) }).filter(([, v]) => v !== undefined).map(([k, v]) => ' data-' + k + '="' + esc(v) + '"').join('');
    return '<button type="button" class="btn ' + (o.cls || '') + '" data-do="' + what + '"' + data + (o.spend ? ' data-spend' : '') + (o.safe ? ' data-safe' : '') +
      (o.why ? ' aria-disabled="true" title="' + esc(o.why) + '"' : o.title ? ' title="' + esc(o.title) + '"' : '') + '>' + label + '</button>';
  }
  // `also` = one more sentence with parameters of its own { say, params }
  const say = (r) => tr(r.why || r.say || '', trParams(r.params)) + (r.also ? ' ' + say(r.also) : '');
  // creatures in a sentence are always many: "a band of Dusk Pages", "Home of the Paper Kites"; the tables hold "Name [many]"
  let byName = null;
  const many = (name) => { const s = trIn('many', name); return I18N.lang === 'en' ? s.replace(/us$/, '') + (/us$/.test(s) ? 'i' : 's') : s; };
  function word(s) { byName = byName || new Set(Object.values(UNITS).map((u) => u.name)); return byName.has(s) ? many(s) : tr(s); }
  // names inside params are texts too
  function trParams(p) { const o = {}; for (const k in p || {}) o[k] = typeof p[k] === 'string' ? word(p[k]) : typeof p[k] === 'number' ? fmtNum(p[k]) : p[k]; return o; }
  const news = (n) => tr(n.text, trParams(n.params));
  // why not, and the way out
  function refusal(r) {
    const w = r.go && UiGo.label(r.go);
    return '<p class="why">' + esc(say(r)) + (w ? ' <button type="button" class="link" data-do="go" data-go="' + esc(JSON.stringify(r.go)) + '">' + esc(w) + '</button>' : '') + '</p>';
  }
  const name = (h) => tr(Heroes.name(h));
  const lamps = (n, of = 3) => '<span class="lamps" role="img" aria-label="' + esc(tr('{n} of {of} lamps', { n, of })) + '">' + Array.from({ length: of }, (_, i) => '<i class="' + (i < n ? 'lit' : '') + '"></i>').join('') + '</span>';
  const pic = (kind, id, w, h) => '<canvas class="pic" data-' + kind + '="' + id + '" data-w="' + w + '" data-h="' + h + '" style="width:' + w + 'px;height:' + h + 'px"></canvas>';
  const unit = (u, w = 56, h = 56) => pic('unit', u, w, h);
  const hero = (who, w = 56, h = 56) => pic('hero', who, w, h);
  // a thing of the map as it stands there: a person, a grove, the Moot
  const thing = (id, w = 96, h = 96) => pic('thing', id, w, h);
  // a kind of thing that need not stand on the map any more: the chest just opened
  const kind = (t, w = 96, h = 96) => pic('kind', t, w, h);
  // the hero and what a deed brings him: + n experience, the bar before and after, what is left to the next level
  function gain(h, n) {
    const from = Heroes.xpFor(h.level), next = Heroes.xpFor(h.level + 1), at = (x) => clamp((x - from) / (next - from) * 100, 0, 100), up = h.xp + n >= next;
    return '<div class="gain' + (up ? ' up' : '') + '">' + hero(h.who, 56, 56) + '<div><b>' + esc(tr('+{n} experience', { n: fmtNum(n) })) + '</b><div class="bar"><i style="width:' + at(h.xp + n) + '%"></i><i class="had" style="width:' + at(h.xp) + '%"></i></div><small>' +
      esc(up ? tr('{name} reaches level {n}!', { name: name(h), n: h.level + 1 }) : tr('{n} experience to the next level', { n: fmtNum(next - h.xp - n) })) + '</small></div></div>';
  }
  // a hero in his paper ship (art/sea.js)
  const ship = (who, w = 120, h = 110) => pic('ship', who, w, h);

  // ---- the pictures ----
  function canvas(cv) {
    const w = +cv.dataset.w, h = +cv.dataset.h, k = Math.min(2, window.devicePixelRatio || 1);
    cv.width = w * k; cv.height = h * k;
    const c = cv.getContext('2d');
    c.scale(k, k);
    return [c, w, h];
  }
  function drawUnit(cv) {
    const [c, w, h] = canvas(cv), id = cv.dataset.unit;
    if (typeof UNIT_ART === 'undefined' || !UNIT_ART[id]) { letter(c, w, h, tr(UNITS[id].name)); return; }
    const A = UNIT_ART[id], fly = A.fly || 0, k = Math.min((h * 0.9) / A.h, (w * 0.8) / A.w);      // a wide body reaches over its measure on one side
    c.translate(w / 2, h * 0.95 + fly * k);
    Art.unit(c, id, { pose: 'idle', t: 0, size: k * 100, facing: 1, side: UNITS[id].people === 'regency' ? 'regent' : 'you', bare: true });
  }
  function drawHero(cv) {
    const [c, w, h] = canvas(cv), who = cv.dataset.hero;
    if (typeof Art === 'undefined' || !Art.hero) { letter(c, w, h, (HEROES[who] || CAPTAINS[who]).name.replace('Captain ', '')); return; }
    const k = h / FACE_PX;           // the upper part of the figure of the map
    c.translate(w / 2, h + FACE_CUT * k); c.scale(k, k);
    Art.hero(c, who, { side: CAPTAINS[who] ? 'regent' : 'you' });
  }
  function drawThing(cv) {
    const o = cv.dataset.kind ? { t: cv.dataset.kind } : G && G.objects[cv.dataset.thing];
    if (!o) return;
    const [c, w, h] = canvas(cv), S = (OBJECTS[o.t] || OBJECTS.sign).size, k = Math.min(w / (S[0] * TILE), h * 0.92 / (S[1] * TILE)) * (o.look === 'oldoak' ? 0.8 : 0.98);
    c.translate(w / 2, h * 0.93); c.scale(k, k);
    Art.object(c, o.t, { ...o, t: 0 });
  }
  function drawShip(cv) { const [c, w, h] = canvas(cv), k = Math.min(w / 132, h / 84); c.translate(w * 0.47, h * 0.86); c.scale(k, k); SeaArt.ship(c, cv.dataset.ship, { t: 0 }); }
  // a plain lamp with a letter where there is no picture
  function letter(c, w, h, name) {
    c.fillStyle = '#ffc76b'; c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.34, h * 0.38, 0, 0, 7); c.fill();
    c.fillStyle = '#131a2b'; c.font = '700 ' + Math.round(h * 0.4) + 'px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name[0], w / 2, h / 2);
  }
  function paint(root) {
    root.querySelectorAll('canvas[data-unit]').forEach(drawUnit);
    root.querySelectorAll('canvas[data-hero]').forEach(drawHero);
    root.querySelectorAll('canvas[data-thing], canvas[data-kind]').forEach(drawThing);
    root.querySelectorAll('canvas[data-ship]').forEach(drawShip);
    root.querySelectorAll('canvas[data-gear]').forEach(UiGear.paint);      // artifacts and what stands on the shelf (ui/gear.js)
  }

  return { name, many, icon, res, cost, btn, say, news, trParams, refusal, lamps, unit, hero, thing, kind, gain, ship, paint, canvas };
})();

// ---- the figures of a creature in one line of signs, and what an upgrade changes ----
const UiUnit = {
  rows(u) { const U = UNITS[u]; return [['attack', 'Attack', U.att], ['defence', 'Defence', U.def], ['damage', 'Damage', U.min === U.max ? U.min : U.min + '–' + U.max], ['health', 'Health', U.hp], ['speed', 'Speed', U.speed]].concat(U.shots ? [['shots', 'Shots', U.shots]] : []); },
  base: (u) => Object.keys(UNITS).find((k) => UNITS[k].up === u) || null,
  // 1 better, −1 worse, 0 the same
  turn(k, a, b) { const v = (u) => (k === 'damage' ? UNITS[u].min + UNITS[u].max : { attack: UNITS[u].att, defence: UNITS[u].def, health: UNITS[u].hp, speed: UNITS[u].speed, shots: UNITS[u].shots || 0 }[k]); return Math.sign(v(b) - v(a)); },
  figure: (k, n, v, cls, was) => '<span role="img" class="' + (cls || '') + '" title="' + esc(tr(n)) + '" aria-label="' + esc(tr(n) + ': ' + (was === undefined ? '' : was + ' → ') + v) + '">' + UiParts.icon(k) + (was === undefined ? '' : '<i>' + was + '</i>' + UiParts.icon('go')) + v + '</span>',
  line(u) { return '<span class="stats">' + this.rows(u).map(([k, n, v]) => this.figure(k, n, v)).join('') + '</span>'; },
  // only what the better one `UNITS[u].up` has otherwise: old → new, then its new abilities by name
  gain(u) {
    const up = UNITS[u].up, was = Object.fromEntries(this.rows(u).map((r) => [r[0], r[2]]));
    return '<span class="stats">' + this.rows(up).filter(([k, , v]) => was[k] !== v).map(([k, n, v]) => this.figure(k, n, v, this.turn(k, u, up) < 0 ? 'down' : 'up', was[k])).join('') +
      this.news(u).map((k) => '<span class="up">+ ' + esc(tr(ABILITIES[k].name)) + '</span>').join('') + '</span>';
  },
  news(u) { const up = UNITS[u].up; return UNITS[up].abilities.filter((k) => !UNITS[u].abilities.includes(k)); },
  worth(u) { return tr('{name}: 10 of them fight like {n} of the old ones.', { name: tr(UNITS[UNITS[u].up].name), n: UP_WORTH[u] }); }
};

// ---- a refusal's way out: { screen, … } of sim/ → the place of the act ----
const UiGo = {
  label(go) {
    if (go.screen === 'castle') return go.build ? tr('Show {name}', { name: tr(BUILDINGS[go.build].name) }) : go.troops ? tr('Make room') : null;
    if (go.screen === 'market') return tr('To the market');
    if (go.screen === 'map') return go.find ? tr('Where is it?') : go.x !== undefined || go.hero ? tr('Show on the map') : null;
    if (go.screen === 'hero' && go.hero) return tr('Open the hero');
    if (go.screen === 'saves') return tr('Saved games');
    return null;
  },
  run(go) {
    if (go.screen === 'castle' || go.screen === 'market') {
      const c = go.castle || (G.castles.find((k) => k.side === 'you') || {}).id;
      if (c) UI.open('castle', { castle: c, tab: go.screen === 'market' ? 'market' : go.build ? 'build' : go.troops ? 'troops' : 'hire', show: go.build || go.unit || null, want: go.res });
    } else if (go.screen === 'hero' && go.hero) UI.open('hero', { hero: go.hero });
    else if (go.screen === 'saves') UI.open('saves', { load: false });
    else if (go.screen === 'map') {
      UI.clear();
      if (go.find === 'mine') Play.findMine(go.res);
      else if (go.hero) Play.select(go.hero, true);
      else Play.look(go.x, go.y, go.l || 0, true);
    }
  }
};

// ---- armies: pick a stack, then a place. ref = 'hero:<id>' | 'castle:<id>' ----
const UiTroops = {
  pick: null,                        // { ref, i, n }
  army(ref) { const [k, id] = ref.split(':'); return k === 'hero' ? World.hero(id).army : World.castle(id).garrison; },
  owner(ref) { const [k, id] = ref.split(':'); return k === 'hero' ? World.hero(id) : null; },
  row(ref) {
    return '<div class="army">' + this.army(ref).map((s, i) => {
      const on = this.pick && this.pick.ref === ref && this.pick.i === i;
      return '<button type="button" class="slot' + (on ? ' on' : '') + (s ? '' : ' empty') + '" data-do="stack" data-ref="' + ref + '" data-i="' + i + '" aria-label="' + esc(s ? tr(UNITS[s.u].name) + ' ' + fmtNum(s.n) : tr('Empty place')) + '">' +
        (s ? UiParts.unit(s.u, 52, 50) + '<b>' + fmtStack(s.n) + '</b>' : '') + '</button>';
    }).join('') + '</div>';
  },
  head(s, n) { return '<b>' + esc(tr(UNITS[s.u].name)) + '</b> ' + esc(tr('{n} of {all} go', { n: fmtNum(n), all: fmtNum(s.n) })); },
  // the line under the rows: what the picked stack is and how many of it move
  line(castle) {
    const p = this.pick, s = p && (p.ref.startsWith('castle') ? World.castle(p.ref.slice(7)) : World.hero(p.ref.slice(5))) && this.army(p.ref)[p.i];
    if (!s) { this.pick = null; return '<p class="muted">' + esc(tr('Tap a stack, then the place where it should go.')) + '</p>'; }
    const part = (label, n) => UiParts.btn(esc(tr(label)), 'part', { data: { n } });
    return '<div class="moving"><p>' + this.head(s, p.n) + '</p>' + UiUnit.line(s.u) +
      (s.n > 1 ? '<input type="range" min="1" max="' + s.n + '" value="' + p.n + '" data-input="many" aria-label="' + esc(tr('How many')) + '">' : '') +
      '<div class="acts">' + (s.n > 1 ? part('One', 1) + part('Half', Math.floor(s.n / 2)) + part('All', s.n) : '') + UiParts.btn(esc(tr('About')), 'about', { id: s.u }) + (castle ? this.lesson(castle, s) : '') + '</div>' + (castle && this.learns(castle, s) ? '<p class="better"><small>' + esc(UiUnit.worth(s.u)) + '</small>' + UiUnit.gain(s.u) + '</p>' : '') + '</div>';
  },
  learns: (c, s) => !!UNITS[s.u].up && !!c.built['home' + UNITS[s.u].tier + 'b'],
  lesson(c, s) {
    const up = UNITS[s.u].up, price = {};
    if (!this.learns(c, s)) return '';
    for (const r in UNITS[up].cost) price[r] = Math.max(0, Math.round((UNITS[up].cost[r] - (UNITS[s.u].cost[r] || 0)) * UPGRADE_FEE));
    const short = Economy.short('you', price, s.n);
    return UiParts.btn(esc(tr('Teach: {name}', { name: tr(UNITS[up].name) })) + ' ' + UiParts.cost(price, s.n), 'teach', { spend: true, why: short ? UiParts.say(Economy.refuse('you', short)) : '' });
  },
  on: {
    stack(d) {
      const p = UiTroops.pick, i = +d.i, here = UiTroops.army(d.ref);
      if (!p || !UiTroops.army(p.ref)[p.i]) { UiTroops.pick = here[i] ? { ref: d.ref, i, n: here[i].n } : null; return true; }
      UiTroops.pick = null;
      if (p.ref === d.ref && p.i === i) return true;
      const r = Castles.swap(UiTroops.army(p.ref), p.i, here, i, p.n, UiTroops.owner(p.ref));
      if (!r.ok) UI.toast(UiParts.say(r), 'no');
      return true;
    },
    part(d) { if (UiTroops.pick) UiTroops.pick.n = Math.max(1, +d.n); },
    many(d, a, el) { const p = UiTroops.pick; if (p) { p.n = +el.value; el.closest('.moving').querySelector('p').innerHTML = UiTroops.head(UiTroops.army(p.ref)[p.i], p.n); } return false; },
    about(d) { UI.open('unit', { unit: d.id }); return false; },
    teach(d, a) { const p = UiTroops.pick, r = Castles.upgrade(World.castle(a.castle), UiTroops.army(p.ref), p.i); if (!r.ok) UI.toast(UiParts.say(r), 'no'); UiTroops.pick = null; }
  }
};

// ---- the card of a creature ----
UI.def('unit', {
  title: (a) => tr(UNITS[a.unit].name),
  html(a) {
    // a better one stands beside the one it was: what it had before is grey
    const U = UNITS[a.unit], base = UiUnit.base(a.unit), was = base ? UiUnit.rows(base) : [];
    const cell = ([k, n, v]) => { const o = (was.find((r) => r[0] === k) || [])[2]; return '<dt>' + UiParts.icon(k) + esc(tr(n)) + '</dt><dd>' + (o !== undefined && o !== v ? '<i>' + esc(o) + '</i>' + UiParts.icon('go') + '<span class="' + (UiUnit.turn(k, base, a.unit) < 0 ? 'down' : 'up') + '">' + esc(v) + '</span>' : esc(v)) + '</dd>'; };
    return '<div class="unitcard">' + UiParts.unit(a.unit, 130, 140) + '<div>' + (base ? '<p class="better">' + esc(UiUnit.worth(base)) + '</p>' : '') + '<dl class="figures">' + UiUnit.rows(a.unit).map(cell).join('') + '</dl>' +
      '<ul class="abilities">' + (U.fly ? '<li><b>' + esc(tr('Flies')) + '</b></li>' : '') + (U.abilities || []).map((k) => {
        const A = typeof ABILITIES === 'undefined' ? null : ABILITIES[k];
        return A ? '<li><b>' + esc(tr(A.name)) + '</b> ' + esc(tr(A.text, { n: A.pct ? fmtNum(A.n * 100) + ' %' : A.n, max: A.max, per: A.per, rounds: A.rounds })) + '</li>' : '';
      }).join('') + '</ul></div></div><div class="foot">' + (U.up ? UiParts.btn(esc(tr('Better: {name}', { name: tr(UNITS[U.up].name) })), 'better', { id: U.up }) : base && a.back ? UiParts.btn(esc(tr(UNITS[base].name)), 'better', { id: base }) : '') + UiParts.btn(esc(tr('Close')), 'close', { safe: true }) + '</div>';
  },
  on: { better(d, a) { a.back = a.unit; a.unit = d.id; } }
});
