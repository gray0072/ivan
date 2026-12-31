'use strict';

// Vesper Drive — free driving in words and sounds: the line of the city score at the top (sim/flair.js), where something happens in the streets and what
// Dusk FM says about it (sim/surprise.js), the results of the dares (sim/dares.js). It reads the world and changes nothing in it.
//   Streets.frame(world, dt) from HUD.frame; Streets.clear() when the HUD stops; Streets.on: does the line show the score now (then hud.js leaves the drifts to it);
//   Streets.spots(world) what the small map shows: [{ x, z, glyph, color, keep }]; Streets.name(street) a street in the player's language
// The line is one line, never over the road: points × multiplier, the last trick, below it the seconds until it is banked; or what was banked; or the way to a surprise.
// Settings → City score hides the score, the surprises stay.

const Streets = (() => {
  const $ = (id) => document.getElementById(id), HERE = 'Not far from you', TRICK = { miss: 'Near miss', drift: 'A slide', jump: 'Jump', clean: 'Clean speed', draft: 'Slipstream', dare: 'A dare' };
  const WHAT = { light: ['A car at the lights', 'swords'], music: ['Street musician', 'star'], convoy: ['Slow Morning Club', 'loop'], bus: ['The last bus', 'box'], photo: ['Photographer', 'eye'] };
  // the tune of the street musician: an own small waltz, [half tones above A3, beats]; 0.21 s a beat
  const TUNE = [[3, 2], [7, 1], [10, 2], [7, 1], [12, 2], [10, 1], [7, 3], [5, 2], [8, 1], [12, 2], [8, 1], [10, 2], [8, 1], [7, 3], [3, 2], [7, 1], [10, 2], [12, 1], [15, 2], [14, 1], [12, 3], [10, 2], [8, 1], [5, 2], [2, 1], [3, 5], [null, 1]], BEAT = 0.21;
  let slow = 0, show = '', told = 0, tone = 0, beat = 0, ring = 0, arrow = 0, near = [], nearT = 0; const last = {};

  const open = (world) => { const F = world.flair, r = world.race; return !!F && Save.data.score && (r ? r.kind !== 'drift' && r.kind !== 'drag' && r.t > 1.4 /* after the big "Go!" */ : !!F.open); };
  const name = (street) => (street ? tr(String(street).split(':')[0]) : tr(HERE));
  const roadName = (d) => { const c = Flow.world.city, k = d.road !== undefined ? d.road : City.nearestRoad(c, d.x, d.z, null).road; return k >= 0 && c.roads[k].name ? name(c.roads[k].name) : tr(DISTRICTS[d.district].name); };
  const value = (d, v) => (d.kind === 'speed' ? Math.round(v) + ' ' + tr('km/h') : d.kind === 'jump' ? I18N.num(v, 1) + ' ' + tr('m') : UI.count(v));
  // a line of Dusk FM; the same thing is told in another way the next time
  function say(key, params, once) { const L = STREET_SAY[key]; if (!L || (once && Save.data.seen[once])) return; if (once) Save.data.seen[once] = true; Dialog.radio('pelle', L[told++ % L.length], params); }

  function set(html, cls) { if (last.html !== html) { last.html = html; $('flair').innerHTML = html; } if (last.cls !== cls) { last.cls = cls; $('flair').className = cls; } const on = !!html; if (last.on !== on) { last.on = on; $('flair').hidden = !on; } }
  function bar(k) { k = Math.round(k * 40) / 40; if (last.bar === k && last.bars === last.html) return; last.bar = k; last.bars = last.html; const b = $('flair').querySelector('i'); if (b) b.style.transform = 'scaleX(' + k + ')'; }

  function line(world, dt) {
    const F = world.flair, W = world.wonder, me = world.player.car, on = open(world);
    if (show && (last.t -= dt) <= 0) show = '';
    if (on && F.points > 0) { show = ''; set('<b>' + UI.count(F.points) + '</b>' + (F.mult > 1 ? '<em>×' + F.mult + '</em>' : '') + '<span>' + esc(tr(TRICK[F.last] || 'Jump')) + '</span><i></i>', F.share < 1 ? 'weak' : 'run'); bar(Utils.clamp(1 - F.calm / FLAIR.calm, 0, 1)); return; }
    if (show) { set(show, last.show); return; }
    if (W && W.now && !world.race) {
      const n = W.now, d = Math.hypot(n.x - me.x, n.z - me.z), K = WHAT[n.kind], S = SURPRISE[n.kind], need = S.listen || S.time || 0; arrow = Utils.angle(me.a - Math.atan2(n.x - me.x, n.z - me.z));
      set(Glyph.svg(K[1], 18) + '<b>' + esc(tr(K[0])) + '</b>' + (d > 30 ? '<span>' + Words.dist(d) + '</span>' : '') + Glyph.svg('way', 20) + (need ? '<i></i>' : ''), 'what'); if (need) bar(Utils.clamp(n.done / need, 0, 1));
      const g = $('flair').lastElementChild.nodeName === 'I' ? $('flair').lastElementChild.previousElementSibling : $('flair').lastElementChild, t = Math.round(arrow * 57.3 / 5) * 5; if (last.turn !== t || last.turned !== last.html) { last.turn = t; last.turned = last.html; g.style.transform = 'rotate(' + t + 'deg)'; } return;
    }
    set('', '');
  }
  const flash = (html, cls, s) => { show = html; last.show = cls; last.t = s; };

  // what is heard at the place of a surprise
  function sounds(world, dt) {
    const n = world.wonder && world.wonder.now; if (!n) { beat = 0; return; }
    if (n.kind === 'music') { if ((tone -= dt) <= 0) { const [h, b] = TUNE[beat++ % TUNE.length]; tone = b * BEAT; if (h !== null) Sounds.at('note', n.x, n.z, Math.pow(2, h / 12), b > 2 ? 1 : 0.8); } }
    else if (n.kind === 'light' && !n.busy) { if ((ring -= dt) <= 0) { ring = 1.1 + (told % 3) * 0.4; Sounds.at('rev', n.x, n.z, 1); } }
    else if (n.kind === 'bus' && n.busy) { if ((ring -= dt) <= 0) { ring = 4.5; Sounds.at('bus', n.x, n.z, 1); } }
  }

  function frame(world, dt) { if ((slow -= dt) <= 0) { line(world, 0.1 - slow); slow = 0.1; } sounds(world, dt); }
  function clear() { show = ''; for (const k in last) delete last[k]; slow = 0; near = []; nearT = 0; $('flair').hidden = true; }

  // dares the player has seen, and what happens now; the list is made anew twice a second
  const COLOR = '#c9a3ff', PINK = '#ff9ac0', GLYPH = { speed: 'next', jump: 'up', drift: 'slide' };
  function spots(world) {
    const t = performance.now(); if (t < nearT) return near; nearT = t + 500; near = []; if (world.race) return near; const c = world.player.car, s = Save.data;
    for (const d of Dares.ready(world.city)) if (Math.abs(d.x - c.x) < 420 && Math.abs(d.z - c.z) < 420 && s.flair && s.flair.seen[d.id]) near.push({ x: d.x, z: d.z, glyph: GLYPH[d.kind], color: COLOR });
    const n = world.wonder && world.wonder.now; if (n) { n.glyph = WHAT[n.kind][1]; n.color = PINK; n.keep = true; near.push(n); } return near;
  }

  // ---------- events ----------
  let first = false; const live = () => typeof HUD !== 'undefined' && HUD.live;
  Events.on('flairBank', (e) => {
    if (!live()) return; if (open(Flow.world)) { flash('<b>+' + UI.count(e.points) + '</b>' + (e.credits ? '<span class="pay">+' + UI.credits(e.credits) + '</span>' : '') + (e.nitro > 0.01 ? '<span class="gas">+' + Math.round(e.nitro * 100) + '% ' + Glyph.svg('nitro', 15) + '</span>' : ''), 'bank', 2.2); Sounds.at('bank'); }
    if (!e.race && Save.data.score && Save.data.hints && !first) { first = true; say('chain first', {}, 'flair'); }
  });
  Events.on('flairLost', (e) => { if (live() && open(Flow.world) && e.points > 150) flash('<b>−' + UI.count(e.points) + '</b>', 'lost', 1.4); });
  Events.on('dareSeen', (e) => { if (!live()) return; const d = Dares.get(Flow.world.city, e.id); nearT = 0; if (Flair.open(Save.data)) say('dare ' + d.kind, {}, 'dare-' + d.kind); });
  Events.on('dare', (e) => {
    if (!live()) return; const d = Dares.get(Flow.world.city, e.id), p = { value: value(d, e.value), n: e.mark, next: value(d, d.marks[Math.min(2, e.mark)]), best: value(d, Dares.state(Save.data, d).best) };
    HUD.message(e.mark > 2 ? tr('{value}: the highest mark!', p) : e.best && e.mark ? tr('{value}: mark {n} of 3', p) : e.best ? tr('{value}. The first mark: {next}', p) : tr('{value}. Your best: {best}', p), e.best && e.mark ? 'good' : '', 3);
    if (e.best && e.mark) Sounds.at(e.mark > e.was ? 'found' : 'gate'); if (e.best) Save.write(); if (e.set) say('dare set', { place: tr(DISTRICTS[e.set].name) });
  });
  Events.on('surprise', (e) => {
    if (!live()) return; nearT = 0; ring = 0; if (e.state === 'on') tone = beat = 0;
    if (e.state !== 'near' && e.state !== 'off') say(e.kind + ' ' + e.state, { place: name(e.street) });
    if (e.kind === 'photo' && e.state === 'won') for (let i = 0; i < 3; i++) setTimeout(() => Sounds.at('shutter', e.x, e.z), i * 160);
    if (e.kind === 'bus' && e.state !== 'off') Sounds.at('bus', e.x, e.z);
    if (e.state === 'won') flash('<b>' + esc(tr(WHAT[e.kind][0])) + '</b>' + (e.credits ? '<span class="pay">+' + UI.credits(e.credits) + '</span>' : '') + '<span class="gas">+30% ' + Glyph.svg('nitro', 15) + '</span>', 'bank', 3);
  });
  return { frame, clear, spots, name, roadName, value, GLYPH, COLOR, get on() { return !!Flow.world && open(Flow.world); } };
})();
