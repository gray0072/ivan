'use strict';

// School Defence — the strip at the top of a day: the day, the lives as hearts, the parts, the wave bar with its flags (the
// boss's health bar takes its place once the boss is in the yard), the speed and the pause. Hud.update() is called every
// frame and touches the page only where something changed. On day 28 the counter of the parts also shows how much is
// left since the last box came and how many boxes are still to come, and the plan of all waves with the boxes hangs at the
// gate until the day begins (Plan). Hud.field() is the free
// rectangle between the strip and the bottom bar: what render/ has for the yard.

const NUT = '<span class="nut art" data-art="parts" data-size="1.35"></span>';

const Hud = (() => {
  let last = {}, parts = 0, bumpT = 0, box = 0;
  const supplies = () => S.def.special === 'supplies';
  const toCome = () => (S.supplies || []).length;
  GameEvents.on('dayStart', () => { box = S.parts; });
  GameEvents.on('supplies', (d) => { box = S.parts; plus(d.n); });
  const $ = Dom.$;
  // runs fn only when the value under this key is a new one
  function on(key, v, fn) { if (last[key] !== v) { last[key] = v; fn(v); } }

  function show(v) {
    document.body.classList.toggle('inBattle', v);
    $('hud').hidden = !v; $('bar').hidden = !v;
    if (v) build(); else { Repairs.clear(); PostCard.hide(); Plan.hide(); }
  }
  function build() {
    last = {};
    $('hud').innerHTML = '<div class="hudDay" id="hDay"></div><div class="hearts" id="hHearts"></div>' +
      '<div class="partsBox' + (supplies() ? ' only' : '') + '" id="hParts">' + NUT + '<b id="hPartsN"></b>' + (supplies() ? '<small id="hBoxes"></small><span class="boxLeft"><i id="hBox"></i></span>' : '') + '</div>' +
      '<div class="waveBox"><div id="hWave"><span class="waveText" id="hWaveText"></span><div class="track"><div class="fill" id="hFill"></div><div class="flags" id="hFlags"></div></div></div>' +
        '<div id="hBoss" hidden><span class="art" id="hBossPic"></span><div><span class="waveText" id="hBossName"></span><div class="track bossTrack"><div class="fill" id="hBossFill"></div><i></i><i></i></div></div></div></div>' +
      '<button type="button" class="btn soft icon" id="hSpeed" title="' + tr('Speed (F)') + '" aria-label="' + tr('Speed (F)') + '"></button>' +
      '<button type="button" class="btn soft icon" id="hPause" title="' + tr('Pause (P)') + '" aria-label="' + tr('Pause (P)') + '">⏸</button>';
    $('hSpeed').onclick = (e) => { Flow.toggleSpeed(); e.currentTarget.blur(); };
    $('hPause').onclick = (e) => { e.currentTarget.blur(); Flow.pause(); };
    Dom.paint($('hud'));
    Bar.build();
  }
  const FLAG = '<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M4 2v21" stroke="#2b2a3d" stroke-width="3" stroke-linecap="round"/><path class="cloth" d="M5.5 3 18 7.5 5.5 13z" stroke="#2b2a3d" stroke-width="1.6" stroke-linejoin="round"/></svg>';

  function update(dt) {
    if (typeof S === 'undefined' || !S || $('hud').hidden) return;
    on('day', S.day, (d) => { $('hDay').innerHTML = '<b>' + tr('Day {day}', { day: d }) + '</b><small>/ 30</small>'; });
    on('lives', S.lives + '/' + S.livesMax, () => {
      let h = '';
      for (let i = 0; i < S.livesMax; i++) h += '<span class="hrt' + (i < S.lives ? '' : ' lost') + '">❤</span>';
      const n = $('hHearts'), was = last.livesN;
      n.innerHTML = '<span class="hrts">' + h + '</span><b>' + S.lives + '</b>';
      n.title = tr('{n} life|{n} lives', { n: S.lives });
      if (was !== undefined && S.lives < was) { n.classList.remove('ouch'); void n.offsetWidth; n.classList.add('ouch'); }
      last.livesN = S.lives;
    });
    // the counter runs after the real figure, so that a gain is seen
    if (last.partsN === undefined) parts = S.parts;
    parts = Math.abs(S.parts - parts) < 1 ? S.parts : Util.lerp(parts, S.parts, Math.min(1, dt * 12));
    on('partsN', Math.round(parts), (n) => { $('hPartsN').textContent = I18N.num(n); });
    if (supplies()) on('box', Math.min(100, Math.round((100 * S.parts) / Math.max(1, box))), (v) => { $('hBox').style.transform = 'scaleX(' + v / 100 + ')'; $('hParts').classList.toggle('low', v < 25); });
    if (supplies()) on('boxes', toCome(), (n) => { const b = $('hBoxes'); b.textContent = n ? '📦 × ' + n : ''; b.title = n ? tr('The next box: +{n} after wave {wave}', { n: S.supplies[0].parts, wave: S.supplies[0].after }) : ''; });
    bumpT -= dt;
    on('partsReal', S.parts, (n) => { if (last.partsWas !== undefined && n > last.partsWas && bumpT <= 0) { bumpT = 0.3; const b = $('hParts'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } last.partsWas = n; });

    const boss = S.boss && !S.boss.gone && S.boss.act !== 'ko' && S.boss.act !== 'cured' ? S.boss : null;
    on('bossOn', boss ? boss.kind : '', (k) => {
      $('hBoss').hidden = !k; $('hWave').hidden = !!k;
      if (!k) return;
      const pic = $('hBossPic');
      pic.dataset.art = k; pic.dataset.size = 2.3; pic.style.width = pic.style.height = '2.3rem';
      $('hBossName').textContent = tr(ZOMBIES[k] ? ZOMBIES[k].name : k);
      $('hBoss').classList.toggle('three', k === 'mayor');
      Dom.paint($('hud'));
    });
    if (boss) on('bossHp', Math.round(bossLeft(boss) * 200), (v) => { $('hBossFill').style.transform = 'scaleX(' + v / 200 + ')'; });
    // the last morning: the bar counts the doses
    on('doses', boss && S.curing && boss.def.doses ? boss.hp : 0, (n) => { $('hBoss').classList.toggle('cure', n > 0); if (n) $('hBossName').textContent = tr('One more dose|{n} more doses', { n }); });
    on('waves', S.waves, (n) => {
      let f = '';
      for (let i = 1; i <= n; i++) f += '<span class="flag' + (i === n ? ' big' : '') + '" style="left:' + (i / n) * 100 + '%">' + FLAG + '</span>';
      $('hFlags').innerHTML = f;
    });
    on('wave', S.wave + '/' + S.waves + S.phase, () => {
      $('hWaveText').textContent = S.wave === 0 ? tr('Get ready') : S.wave >= S.waves ? tr('The last wave!') : tr('Wave {n} / {of}', { n: S.wave, of: S.waves });
      $('hFill').style.transform = 'scaleX(' + S.wave / S.waves + ')';
      [...$('hFlags').children].forEach((n, i) => n.classList.toggle('up', i < S.wave));
    });
    // the wide card of the masteries slows the clock: the button says so
    on('speed', PostCard.pace() < 1 ? '¼' : Prefs.speed, (v) => { $('hSpeed').textContent = '× ' + v; $('hSpeed').classList.toggle('fast', v === 2); $('hSpeed').classList.toggle('slow', v === '¼'); });
    Bar.update();
    Repairs.update();
    PostCard.update();
    Plan.update();
  }
  // the Mayor's bar has three parts: the float, on foot, the cure
  function bossLeft(z) {
    const k = Util.clamp(z.hp / z.hpMax, 0, 1), from = ZOMBIES[z.kind].walkFrom;
    if (!from) return k;
    return z.phase === 1 ? 2 / 3 + Math.max(0, k - from) / (1 - from) / 3 : z.phase === 2 ? 1 / 3 + Math.min(1, k / from) / 3 : k / 3;
  }
  // the parts are short: the counter shakes where the player has to look
  function shakeParts() { const b = $('hParts'); if (!b) return; b.classList.remove('short'); void b.offsetWidth; b.classList.add('short'); clearTimeout(shakeParts.t); shakeParts.t = setTimeout(() => b.classList.remove('short'), 600); }
  function field() {
    const h = $('hud'), b = $('bar'), W = window.innerWidth, H = window.innerHeight;
    const top = h && !h.hidden ? h.getBoundingClientRect().bottom : 0, bottom = b && !b.hidden ? b.getBoundingClientRect().top : H;
    return { x: 0, y: top, w: W, h: bottom - top };
  }
  // the wave bar's place in the strip: short news stand there for a moment and hide nothing of the yard (ui/notify.js)
  const strip = () => { const r = document.querySelector('#hud .waveBox').getBoundingClientRect(), h = $('hud').getBoundingClientRect(); return { x: r.left, y: h.top + 3, w: r.width - 4, h: h.height - 9 }; };
  // parts that came all at once (a wave cleared): a small "+25" at the counter
  function plus(n) {
    const b = $('hParts');
    if (!b) return;
    const s = document.createElement('i');
    s.className = 'plus'; s.textContent = '+' + n;
    b.appendChild(s);
    setTimeout(() => s.remove(), 1600);      // not at the end of the animation: with reduced motion that is at once
  }
  function relabel() { if ($('hud') && !$('hud').hidden) { build(); PostCard.refresh(); Plan.hide(); } }
  return { show, update, field, strip, plus, shakeParts, relabel };
})();

// Day 28: every wave of the day on a sheet at the gate, while the player plans where the boxes of parts go. It takes no
// taps and goes away with the first wave.
const Plan = (() => {
  let n = null;
  function hide() { if (n) { n.remove(); n = null; } }
  function update() {
    const want = S.def.special === 'supplies' && S.phase === 'ready';
    if (!want) { hide(); return; }
    if (!n) {
      n = document.createElement('div');
      n.className = 'dayPlan';
      n.innerHTML = '<b>' + tr('The plan for today') + '</b><ol>' + S.def.waves.map((w, i) => '<li><span>' + (i + 1) + '</span>' + [...new Set(w.map((g) => g.kind))].map((k) => Dom.art(k, 1.7)).join('') + S.supplies.filter((b) => b.after === i + 1).map((b) => '<b class="boxAt">📦 +' + b.parts + '</b>').join('') + '</li>').join('') + '</ol>';
      Dom.$('overYard').appendChild(n);
      Dom.paint(n);
    }
    const f = Hud.field(), y = Math.round(f.y + Math.max(4, (f.h - n.offsetHeight) / 2)) + 'px';
    if (n.style.top !== y) n.style.top = y;
  }
  return { update, hide };
})();

// The repair buttons: one for every barricade that lost some of its health (and for every broken one), with the price. They
// stand on the school's wall, left of the doors, where no zombie comes: a tap on a zombie is always a stone (View.mendRect).
// A tap on the barricade itself repairs it, too, while no zombie is near the finger (ui/field.js).
const Repairs = (() => {
  const SHOW_BELOW = 0.85;      // of the full health
  const on = {};
  function clear() { for (const k of Object.keys(on)) { on[k].remove(); delete on[k]; } }
  function mend(lane) {
    const r = repair(lane);
    if (Notify.why(r) && S.parts < 1) Hud.shakeParts();
    return r;
  }
  function update() {
    if (typeof View === 'undefined' || typeof repairPrice === 'undefined') return;
    for (const b of S.barricades) {
      const want = S.lanes.includes(b.lane) && (b.broken || b.hp / b.hpMax < SHOW_BELOW) && S.phase !== 'won' && S.phase !== 'lost';
      let n = on[b.lane];
      if (!want) { if (n) { n.remove(); delete on[b.lane]; } continue; }
      if (!n) {
        n = on[b.lane] = document.createElement('button');
        n.type = 'button'; n.className = 'repair'; n.dataset.spend = '';
        n.innerHTML = '<span class="rI">🔧' + NUT + '</span><b></b>';
        n.title = tr('Repair the barricade');
        n.setAttribute('aria-label', n.title);
        n.onclick = () => { mend(b.lane); n.blur(); };
        Dom.$('overYard').appendChild(n);
        Dom.paint(n);
      }
      const price = repairPrice(b.lane), bad = !b.broken && b.hp / b.hpMax < BARRICADE_DANGER, m = View.mendRect(b.lane);
      const key = [price, b.broken, bad, S.parts > 0, m.x, m.y, m.w].join(':');
      if (n.dataset.key === key) continue;
      n.dataset.key = key;
      n.querySelector('b').textContent = price;
      n.classList.toggle('broken', !!b.broken); n.classList.toggle('bad', bad); n.classList.toggle('poor', S.parts < 1);
      Object.assign(n.style, { left: m.x + 'px', top: m.y + 'px', width: m.w + 'px', height: m.h + 'px' });
    }
  }
  return { update, clear, mend };
})();
