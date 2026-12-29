'use strict';

// School Defence — the strip at the top of a day: the day, the lives as hearts, the parts, the wave bar with its flags (the
// boss's health bar takes its place once the boss is in the yard), the speed and the pause. Hud.update() is called every
// frame and touches the page only where something changed. Hud.field() is the free rectangle between the strip and the
// bottom bar: what render/ has for the yard.

const NUT = '<span class="nut art" data-art="parts" data-size="1.35"></span>';

const Hud = (() => {
  let last = {}, parts = 0, bumpT = 0;
  const $ = Dom.$;
  // runs fn only when the value under this key is a new one
  function on(key, v, fn) { if (last[key] !== v) { last[key] = v; fn(v); } }

  function show(v) {
    document.body.classList.toggle('inBattle', v);
    $('hud').hidden = !v; $('bar').hidden = !v;
    if (v) build(); else { Repairs.clear(); PostCard.hide(); }
  }
  function build() {
    last = {};
    $('hud').innerHTML = '<div class="hudDay" id="hDay"></div><div class="hearts" id="hHearts"></div>' +
      '<div class="partsBox" id="hParts">' + NUT + '<b id="hPartsN"></b></div>' +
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
    if (boss) on('bossHp', Math.round(Util.clamp(boss.hp / boss.hpMax, 0, 1) * 200), (v) => { $('hBossFill').style.transform = 'scaleX(' + v / 200 + ')'; });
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
    on('speed', Prefs.speed, (v) => { $('hSpeed').textContent = '× ' + v; $('hSpeed').classList.toggle('fast', v === 2); });
    Bar.update();
    Repairs.update();
    PostCard.update();
  }
  // the parts are short: the counter shakes where the player has to look
  function shakeParts() { const b = $('hParts'); if (!b) return; b.classList.remove('short'); void b.offsetWidth; b.classList.add('short'); clearTimeout(shakeParts.t); shakeParts.t = setTimeout(() => b.classList.remove('short'), 600); }
  function field() {
    const h = $('hud'), b = $('bar'), W = window.innerWidth, H = window.innerHeight;
    const top = h && !h.hidden ? h.getBoundingClientRect().bottom : 0, bottom = b && !b.hidden ? b.getBoundingClientRect().top : H;
    return { x: 0, y: top, w: W, h: bottom - top };
  }
  function relabel() { if ($('hud') && !$('hud').hidden) { build(); PostCard.refresh(); } }
  return { show, update, field, shakeParts, relabel };
})();

// The repair buttons: one beside every barricade that lost a good part of its health (and beside every broken one), with
// the price. A tap on the barricade itself repairs it at any damage (ui/field.js).
const Repairs = (() => {
  const SHOW_BELOW = 0.7;       // of the full health
  const on = {};
  function clear() { for (const k of Object.keys(on)) { on[k].remove(); delete on[k]; } }
  function mend(lane) {
    const r = repair(lane);
    if (Notify.why(r)) Hud.shakeParts();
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
        n.innerHTML = '<span class="rI">🔧</span><span>' + NUT + '<b></b></span>';
        n.title = tr('Repair the barricade');
        n.setAttribute('aria-label', n.title);
        n.onclick = () => { mend(b.lane); n.blur(); };
        Dom.$('overYard').appendChild(n);
        Dom.paint(n);
      }
      const price = repairPrice(b.lane), key = price + ':' + b.broken + ':' + (S.parts > 0);
      if (n.dataset.key !== key) { n.dataset.key = key; n.querySelector('b').textContent = price; n.classList.toggle('broken', !!b.broken); n.classList.toggle('poor', S.parts < 1); }
      // over the barricade itself, so that the hero on the roof stays in sight
      const p = View.toPx(b.lane, 0), c = View.cellRect(b.lane, 0), x = Math.max(4, p.x + 5 - n.offsetWidth) + 'px', y = c.y + c.h / 2 - n.offsetHeight / 2 + 'px';
      if (n.style.left !== x) n.style.left = x;
      if (n.style.top !== y) n.style.top = y;
    }
  }
  return { update, clear, mend };
})();
