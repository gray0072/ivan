'use strict';

// Kingdoms of Life — the finale "Life on the whole Earth" (session 16i; spec/chapter6.md › 15.1, decision 13; spec/world.md
// › The goal of the game). One window, `finale` ({ part, pick, back }), opened once the last chapter is passed with ★
// (ui/results.js: the result's first button; Progress.finaleDue / markFinale, sim/save.js) and again from the Earth
// screen once the campaign is complete. It plays five parts in order; each goes on by itself after its time
// (FINALE_* in constants.js), and a tap on the stage or Next skips to the next one:
//   1. the thaw on chapter 6's map (FINALE_THAW_MS), drawn on a canvas of its own from MAPS.ch6 with the map's tile
//      drawings (Render.tileArt: 16e's ice sheet and hard frost, the bare sea floor): the ice sheet melts from Skåne north
//      to the mountains, the sea comes back over Doggerland, Höga Kusten rises, the giants fade, reindeer walk north and
//      a reindeer hunters' camp appears (a picture, not a creature); the steps one by one beside it, then the line
//      "The ice melted. The giants died out: scientists argue why. People came to Sweden.";
//   2. the Earth screen's globe (Art.globe `fill`) fills with the six eras' colours, one after another (ERAS `globe`:
//      all six kingdoms);
//   3. the path of life: six pictures in a row (one cell → the coasts → the forests → the deserts → the continents →
//      the poles), each with the child's best stars of that chapter and the kingdom that last passed it (Progress);
//   4. the last atlas card "Life on the whole Earth" (data/atlas.js `wholeEarth`, opened into the progress here);
//   5. the buttons above the card: the Atlas, Replay a chapter (the six chapters with their stars → a start card) and
//      the Earth screen (Space / Enter).
// The ✕ goes to the Earth screen (data.back). Frames are drawn only while a part plays; a part that is replaced or
// closed stops its timer and its frames. Used by ui/results.js (the result, the Earth screen) and the tools.

const FinaleUI = (() => {
  let timer = 0, raf = 0, token = 0;
  // the thaw's part of chapter 6's map (MAPS.ch6 tiles): the Polar Sea, Scandinavia, Doggerland, Europe, the Steppe's west
  const VIEW = { x0: 1, y0: 1, w: 22, h: 13 };
  const SKANE = { x: 8.5, y: 7.6 }, DOGGER = { x: 3, y: 8 }, HOGA = { x: 11.5, y: 4 }, CAMP = { x: 6.9, y: 7.3 };
  const GIANTS = [{ u: 'mammoth', x: 19.2, y: 9.2 }, { u: 'woollyRhino', x: 20.6, y: 12.1 }];
  const DEER = [{ x: 9.4, y: 12.2 }, { x: 10.3, y: 12.6 }, { x: 8.7, y: 12.8 }];
  // when each thing happens, as a share of the thaw (the steps beside the map come at the same moments)
  const AT = { ice: [0.08, 0.68], frost: [0.03, 0.4], sea: [0.4, 0.62], hoga: [0.55, 0.8], giants: [0.3, 0.62], deer: [0.5, 0.95], camp: [0.8, 0.92], line: 0.92 };
  const MELT = '120,190,110', WATER = '90,170,225', THAW = '250,253,255';

  function stop() { clearTimeout(timer); cancelAnimationFrame(raf); timer = 0; raf = 0; token++; }
  // a canvas of the given CSS size, sharp on the device's pixels → its context in CSS pixels
  function sized(cv, w, h) {
    const d = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
    return c;
  }
  // the part played by frames: draw(t) with t 0–1 over `ms`, then the part's hold, then the next part
  function play(ms, hold, draw, go) {
    const my = token, t0 = performance.now();
    const frame = (now) => {
      if (my !== token) return;
      const t = clamp((now - t0) / ms, 0, 1);
      draw(t, now);
      if (t < 1) raf = requestAnimationFrame(frame);
      else timer = setTimeout(() => { if (my === token && UI.name === 'finale') go(); }, hold);
    };
    raf = requestAnimationFrame(frame);
  }
  const ramp = (t, [a, b]) => smoothstep((t - a) / (b - a));

  // ── part 1: the thaw ──
  const tileId = (x, y) => MAPS.ch6.legend[MAPS.ch6.rows[y][x]] || 'rock';
  // the map at the Last Glacial Maximum (as chapter 6 ends) and today, each tile drawn as the adventure map draws it
  function thawGrounds(P) {
    const A = Render.tileArt, W = VIEW.w * P, H = VIEW.h * P;
    const make = (cold) => {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d');
      g.translate(-VIEW.x0 * P, -VIEW.y0 * P);
      for (let y = VIEW.y0; y < VIEW.y0 + VIEW.h; y++) for (let x = VIEW.x0; x < VIEW.x0 + VIEW.w; x++) {
        const id = tileId(x, y);
        if (!cold) { A.paint(g, id, x, y, P); continue; }
        if (id === 'scandia') { A.iceSheet(g, x, y, P); continue; }
        if (id === 'shelf6') { A.dry(g, x, y, P, id); A.hardFrost(g, x, y, P, false); continue; }
        A.paint(g, id, x, y, P);
        if (id === 'lakeForest' || id === 'steppe') A.hardFrost(g, x, y, P, false);
        else if (id === 'polar6' || id === 'river' || id === 'ford') A.hardFrost(g, x, y, P, true);
        else if (id === 'coast6') A.frost(g, x, y, P);
      }
      return cv;
    };
    return { cold: make(true), warm: make(false) };
  }
  // when each tile turns from the cold map to today's (a share of the thaw; −1: it does not change) and its flash
  function thawTimes() {
    const n = VIEW.w * VIEW.h, thr = new Float32Array(n).fill(-1), tint = [];
    for (let j = 0; j < VIEW.h; j++) for (let i = 0; i < VIEW.w; i++) {
      const x = VIEW.x0 + i, y = VIEW.y0 + j, id = tileId(x, y), k = j * VIEW.w + i, h = hash2(x, y, 9);
      // (the ice melts from Skåne, row 7, north; the tiles beside the mountains last)
      const nearRock = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => (MAPS.ch6.rows[y + dy] || '')[x + dx] === '#') && y < 7;
      if (id === 'scandia') { thr[k] = clamp(0.1 + (7 - y) / 5 * 0.46 + (nearRock ? 0.06 : 0) + h * 0.04, 0, 0.98); tint[k] = MELT; }
      else if (id === 'shelf6') { thr[k] = clamp(AT.sea[0] + (x - 2) / 2 * 0.14 + h * 0.05, 0, 0.98); tint[k] = WATER; }
      else if (id === 'lakeForest' || id === 'steppe' || id === 'river' || id === 'ford') { thr[k] = clamp(AT.frost[0] + (13 - y) / 12 * 0.28 + h * 0.06, 0, 0.98); tint[k] = THAW; }
      else if (id === 'polar6' || id === 'coast6') { thr[k] = clamp(0.15 + (13 - y) / 12 * 0.3 + h * 0.06, 0, 0.98); tint[k] = THAW; }
    }
    return { thr, tint };
  }
  // the reindeer hunters' camp: a tent of hides on poles, a small fire with smoke
  function camp(c, x, y, T, a, now) {
    c.save(); c.globalAlpha = a;
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(x, y + T * 0.42, T * 0.62, T * 0.14, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#9a6b3f'; c.strokeStyle = '#4a3220'; c.lineWidth = Math.max(1, T * 0.05);
    c.beginPath(); c.moveTo(x - T * 0.5, y + T * 0.42); c.lineTo(x - T * 0.05, y - T * 0.45); c.lineTo(x + T * 0.4, y + T * 0.42); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#3a2614'; c.beginPath(); c.moveTo(x - T * 0.14, y + T * 0.42); c.lineTo(x - T * 0.04, y + T * 0.05); c.lineTo(x + T * 0.08, y + T * 0.42); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(x - T * 0.18, y - T * 0.62); c.lineTo(x - T * 0.02, y - T * 0.35); c.moveTo(x + T * 0.1, y - T * 0.62); c.lineTo(x - T * 0.08, y - T * 0.35); c.stroke();
    const fx = x + T * 0.62, fy = y + T * 0.34, fl = 0.8 + 0.2 * Math.sin(now / 90);
    c.fillStyle = '#ff9a2a'; c.beginPath(); c.moveTo(fx - T * 0.13, fy); c.quadraticCurveTo(fx, fy - T * 0.42 * fl, fx + T * 0.13, fy); c.closePath(); c.fill();
    c.fillStyle = '#ffe07a'; c.beginPath(); c.moveTo(fx - T * 0.06, fy); c.quadraticCurveTo(fx, fy - T * 0.22 * fl, fx + T * 0.06, fy); c.closePath(); c.fill();
    c.fillStyle = 'rgba(220,225,230,0.5)';
    for (let i = 0; i < 3; i++) { const k = ((now / 1400) + i / 3) % 1; c.beginPath(); c.arc(fx + Math.sin(k * 6 + i) * T * 0.08, fy - T * (0.45 + k * 0.9), T * (0.07 + k * 0.1), 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
  // an arrow up drawn with lines (never a font glyph): the land of Höga Kusten rising
  function arrowUp(c, x, y, T, a) {
    c.save(); c.globalAlpha = a; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [col, w] of [['rgba(10,20,30,0.7)', 0.22], ['#ffd25a', 0.12]]) {
      c.strokeStyle = col; c.lineWidth = Math.max(2, T * w);
      c.beginPath(); c.moveTo(x, y + T * 0.5); c.lineTo(x, y - T * 0.5); c.moveTo(x - T * 0.28, y - T * 0.2); c.lineTo(x, y - T * 0.52); c.lineTo(x + T * 0.28, y - T * 0.2); c.stroke();
    }
    c.restore();
  }
  function label(c, text, x, y, T, a) {
    if (a <= 0) return;
    c.save(); c.globalAlpha = a;
    c.font = '600 ' + Math.max(11, Math.round(T * 0.62)) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 3; c.strokeStyle = 'rgba(8,16,26,0.85)'; c.strokeText(text, x, y); c.fillStyle = '#fff'; c.fillText(text, x, y);
    c.restore();
  }
  function thawPart(win, go) {
    const cv = win.querySelector('.fnMap');
    if (!cv) return;
    const room = win.querySelector('.fnThaw'), side = win.querySelector('.fnSide');
    const availW = Math.max(200, room.clientWidth - Math.max(190, Math.min(300, room.clientWidth * 0.36)) - 12);
    const availH = Math.max(120, window.innerHeight - 160);
    const P = clamp(Math.floor(Math.min(availW / VIEW.w, availH / VIEW.h)), 9, 26), W = VIEW.w * P, H = VIEW.h * P;
    if (side) side.style.maxWidth = Math.max(180, room.clientWidth - W - 12) + 'px';
    const c = sized(cv, W, H), grounds = thawGrounds(P), times = thawTimes();
    const comp = document.createElement('canvas'); comp.width = W; comp.height = H;
    const cg = comp.getContext('2d'); cg.drawImage(grounds.cold, 0, 0);
    const turned = new Uint8Array(times.thr.length);
    const at = (x, y) => ({ x: (x - VIEW.x0) * P, y: (y - VIEW.y0) * P });
    play(FINALE_THAW_MS, FINALE_HOLD_MS[0], (t, now) => {
      for (let k = 0; k < times.thr.length; k++) if (!turned[k] && times.thr[k] >= 0 && times.thr[k] <= t) {
        const i = k % VIEW.w, j = (k - i) / VIEW.w;
        cg.drawImage(grounds.warm, i * P, j * P, P, P, i * P, j * P, P, P); turned[k] = 1;
      }
      c.clearRect(0, 0, W, H);
      c.drawImage(comp, 0, 0, W, H);
      // each tile flashes the colour of what it becomes (16e's way), as it turns
      for (let k = 0; k < times.thr.length; k++) {
        const d = t - times.thr[k];
        if (times.thr[k] < 0 || d < 0 || d > 0.06) continue;
        const i = k % VIEW.w, j = (k - i) / VIEW.w;
        c.fillStyle = 'rgba(' + times.tint[k] + ',' + (0.75 * (1 - d / 0.06)) + ')'; c.fillRect(i * P, j * P, P, P);
      }
      // the ice's front: a glinting band over Scandinavia going north
      const ice = ramp(t, AT.ice);
      if (ice > 0 && ice < 1) {
        const fy = at(0, 7.9 - ice * 6).y, l = at(5, 0).x, r = at(12, 0).x, g = c.createLinearGradient(0, fy - P, 0, fy + P);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(l, fy - P, r - l, P * 2);
      }
      // the sea coming back over Doggerland: rings on its tiles that are still dry
      const sea = ramp(t, [AT.sea[0] - 0.05, AT.sea[1]]);
      if (sea > 0 && sea < 1) {
        c.strokeStyle = 'rgba(235,245,255,0.75)'; c.lineWidth = Math.max(1.2, P * 0.06);
        for (let k = 0; k < times.thr.length; k++) {
          if (turned[k] || times.tint[k] !== WATER) continue;
          const i = k % VIEW.w, j = (k - i) / VIEW.w, ph = ((now / 600) + hash2(i, j, 51)) % 1;
          c.beginPath(); c.arc(i * P + P / 2, j * P + P / 2, P * (0.12 + 0.36 * ph), 0, Math.PI * 2); c.stroke();
        }
      }
      // the giants fade away
      const fade = 1 - ramp(t, AT.giants);
      if (fade > 0) for (const gi of GIANTS) { const p = at(gi.x, gi.y); c.save(); c.globalAlpha = fade; Art.unit(gi.u, c, p.x, p.y, P * 2.1); c.restore(); }
      // Höga Kusten rises: an arrow going up on the east coast
      const hg = ramp(t, AT.hoga);
      if (hg > 0) { const p = at(HOGA.x, HOGA.y); arrowUp(c, p.x, p.y + P * 0.6 * (1 - hg), P * 1.1, Math.min(1, hg * 2)); }
      // reindeer walk north into the land the ice has left, the camp of their hunters follows
      const dr = ramp(t, AT.deer);
      if (t >= AT.deer[0]) DEER.forEach((d, n) => { const p = at(lerp(d.x, d.x - 1.6 - n * 0.3, dr), lerp(d.y, 4.4 + n * 0.7, dr)); c.save(); c.globalAlpha = clamp((t - AT.deer[0]) / 0.05, 0, 1); Art.unit('reindeer', c, p.x, p.y, P * 1.3, { flip: true }); c.restore(); });
      const cp = ramp(t, AT.camp);
      if (cp > 0) { const p = at(CAMP.x, CAMP.y); camp(c, p.x, p.y, P * 1.4, cp, now); }
      // the places' names
      label(c, tr('Skåne'), at(SKANE.x, 0).x, at(0, SKANE.y + 0.7).y, P, 1);
      label(c, tr('Doggerland'), at(DOGGER.x + 0.5, 0).x, at(0, DOGGER.y + 1.3).y, P, 1);
      label(c, tr('Höga Kusten'), at(HOGA.x + 1.8, 0).x, at(0, HOGA.y - 1.4).y, P, Math.min(1, hg * 2));
    }, go);
  }

  // ── part 2: the globe fills ──
  function globePart(win, go) {
    const cv = win.querySelector('.fnGlobeCv');
    if (!cv) return;
    const s = clamp(Math.floor(Math.min(window.innerHeight - 170, 300)), 120, 300), c = sized(cv, s, s);
    const n = ERAS.length, ms = FINALE_GLOBE_STEP_MS * n;
    play(ms, FINALE_HOLD_MS[1], (t) => {
      const fill = ERAS.map((e, i) => clamp(t * n - i, 0, 1));
      c.clearRect(0, 0, s, s);
      Art.globe(c, s / 2, s / 2, s / 2 - 3, { ice: true, fill });
    }, go);
  }

  // ── part 3: the path of life — a picture for each chapter ──
  const PATH_ART = [
    (c, s) => { const g = c.createLinearGradient(0, 0, 0, s); g.addColorStop(0, '#4aa3d8'); g.addColorStop(1, '#123e66'); c.fillStyle = g; c.fillRect(0, 0, s, s); Art.unit('chlamydomonas', c, s / 2, s / 2, s * 0.72); },
    (c, s) => {
      c.fillStyle = '#9fd0ef'; c.fillRect(0, 0, s, s); c.fillStyle = '#2f6f9f'; c.fillRect(0, s * 0.55, s, s * 0.45);
      c.fillStyle = '#c8b07a'; c.beginPath(); c.moveTo(s * 0.35, s); c.quadraticCurveTo(s * 0.45, s * 0.6, s * 0.62, s * 0.55); c.lineTo(s, s * 0.52); c.lineTo(s, s); c.closePath(); c.fill();
      Art.unit('tiktaalik', c, s * 0.52, s * 0.62, s * 0.62);
    },
    (c, s) => { ResultsUI.chainArt.forest(c, s); Art.unit('meganeura', c, s * 0.55, s * 0.62, s * 0.5); },
    (c, s) => {
      c.fillStyle = '#f2d9a6'; c.fillRect(0, 0, s, s); c.fillStyle = '#ffd25a'; c.beginPath(); c.arc(s * 0.8, s * 0.2, s * 0.1, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#d29a52'; c.beginPath(); c.moveTo(0, s * 0.7); c.quadraticCurveTo(s * 0.3, s * 0.5, s * 0.6, s * 0.68); c.quadraticCurveTo(s * 0.8, s * 0.6, s, s * 0.66); c.lineTo(s, s); c.lineTo(0, s); c.closePath(); c.fill();
      Art.unit('megachirella', c, s * 0.48, s * 0.68, s * 0.58);
    },
    (c, s) => { c.fillStyle = '#a9d8f0'; c.fillRect(0, 0, s, s); c.fillStyle = '#6fa24f'; c.fillRect(0, s * 0.7, s, s * 0.3); Art.unit('brachiosaurus', c, s / 2, s * 0.5, s * 0.82); },
    (c, s) => ResultsUI.chainArt.furLives(c, s)
  ];
  const PATH_TEXT = () => [tr('One cell'), tr('The coasts'), tr('The forests'), tr('The deserts'), tr('The continents'), tr('The poles')];
  const GLOBE_TEXT = () => [tr('The seas'), tr('The coasts'), tr('The forests'), tr('The deserts'), tr('The continents'), tr('The poles')];
  const eraColor = (e) => (KINGDOMS[e.globe] || {}).color || '#5fe0a0';

  function partHtml(part, data) {
    if (part === 1) {
      const steps = [[AT.ice[0], tr('The ice melts, from Skåne to the mountains.')], [AT.giants[0], tr('The giants fade away.')], [AT.sea[0], tr('The sea covers Doggerland.')],
        [AT.hoga[0], tr('Höga Kusten rises: the land the ice pressed down comes up again.')], [AT.deer[0], tr('Reindeer go north, and people follow them.')]];
      const d = (t) => 'animation-delay:' + (t * FINALE_THAW_MS / 1000).toFixed(2) + 's';
      return '<div class="fnThaw"><canvas class="fnMap"></canvas><div class="fnSide"><ul class="fnSteps">' + steps.map(([t, s]) => '<li style="' + d(t) + '">' + s + '</li>').join('') + '</ul>' +
        '<p class="fnLine" style="' + d(AT.line) + '">' + tr('The ice melted. The giants died out: scientists argue why. People came to Sweden.') + '</p></div></div>';
    }
    if (part === 2) {
      const names = GLOBE_TEXT();
      return '<div class="fnGlobe"><canvas class="fnGlobeCv"></canvas><div class="fnSide"><p>' + tr('Life filled the Earth, era after era: six kingdoms, one planet.') + '</p><ol class="fnLayers">' +
        ERAS.map((e, i) => '<li style="--c:' + eraColor(e) + ';animation-delay:' + (i * FINALE_GLOBE_STEP_MS / 1000).toFixed(2) + 's"><i></i><b>' + names[i] + '</b><small>' + tr(KINGDOMS[e.globe].name) + '</small></li>').join('') + '</ol></div></div>';
    }
    if (part === 3) {
      const names = PATH_TEXT(), prog = Progress.get().chapters;
      return '<p>' + tr('Your path of life, chapter by chapter:') + '</p><div class="fnPath">' + ERAS.map((e, i) => {
        const st = Progress.stars(e.n).stars, k = (prog[e.n] || {}).last, delay = 'animation-delay:' + (i * FINALE_PATH_STEP_MS / 1000).toFixed(2) + 's';
        const king = k && KINGDOMS[k] ? Cards.pic((c, s) => Art.leader(k, c, s / 2, s / 2 + 1, s * 0.95), 22) + '<small>' + tr(KINGDOMS[k].name) + '</small>' : '<small class="grey">—</small>';
        return (i ? '<span class="chArrow" style="' + delay + '">→</span>' : '') + '<div class="fnStep" style="--c:' + eraColor(e) + ';' + delay + '">' +
          Cards.pic((c, s) => PATH_ART[i](c, s), 56) + '<b>' + names[i] + '</b>' + ResultsUI.starsHtml(st) + '<span class="fnKing">' + king + '</span></div>';
      }).join('') + '</div>';
    }
    const card = '<div class="fnCard">' + AtlasUI.picture('wholeEarth', 92) + '<div><small class="grey">' + tr('The last atlas card') + '</small><h3>' + tr(ATLAS.wholeEarth.title) + '</h3><p>' + tr(ATLAS.wholeEarth.fact) + '</p></div></div>';
    if (part === 4) return card;
    // part 5: the decision first — the Earth screen (Space / Enter), the Atlas, a chapter to play again
    let html = '<div class="decide fnBtns"><button class="btn primary" data-act="earth" data-default>🌍 ' + tr('Earth screen') + '</button>' +
      '<button class="btn" data-act="atlas">📖 ' + tr('Atlas of Life') + '</button><button class="btn" data-act="pick" aria-pressed="' + !!data.pick + '">' + tr('Replay a chapter') + '</button></div>';
    if (data.pick) html += '<div class="fnPick">' + ERAS.map((e) => '<button class="btn" data-act="ch" data-n="' + e.n + '"' + (CHAPTERS[e.n] ? '' : ' disabled') + '><b>' + e.n + '</b><span>' + tr(e.name) + '</span>' + ResultsUI.starsHtml(Progress.stars(e.n).stars) + '</button>').join('') + '</div>';
    else html += card;
    return html;
  }

  UI.views.finale = (data) => {
    stop();
    const part = clamp(Math.round(data.part || 1), 1, 5), my = token;
    // (the last atlas card opens with its part: into the progress, and into the game when there is one)
    if (part >= 4) { Progress.addAtlas({ wholeEarth: 1 }); if (G && G.atlas && !G.atlas.wholeEarth) atlasOpen('wholeEarth'); }
    const back = data.back || { name: 'earth', data: {} };
    const to = (p) => UI.open('finale', { part: p, back });
    const dots = '<span class="fnDots" aria-hidden="true">' + [1, 2, 3, 4, 5].map((i) => '<i class="' + (i <= part ? 'on' : '') + '"></i>').join('') + '</span>';
    let html = '<h2>🌍 ' + tr('Life on the whole Earth') + ' ' + dots + '</h2>';
    if (part < 5) html += '<div class="fnStage" data-act="cont">' + partHtml(part, data) + '</div><div class="fnFoot"><small class="grey">' + tr('Tap to continue') + '</small>' +
      '<button class="btn primary" data-act="cont" data-default>' + tr('Next') + ' →</button></div>';
    else html += partHtml(5, data);
    const next = () => { if (my === token && UI.name === 'finale') to(part + 1); };
    return {
      html, cls: 'wide finaleWin finale' + part,
      onOpen: (win) => {
        Cards.drawPics(win);
        if (part === 1) thawPart(win, next);
        else if (part === 2) globePart(win, next);
        else if (part === 3) { const my2 = token; timer = setTimeout(() => { if (my2 === token) next(); }, ERAS.length * FINALE_PATH_STEP_MS + FINALE_HOLD_MS[2]); }
        else if (part === 4) { const my2 = token; timer = setTimeout(() => { if (my2 === token) next(); }, FINALE_HOLD_MS[3]); }
      },
      onClose: stop,
      actions: {
        cont: () => to(part + 1),
        earth: () => { stop(); UI.open(back.name, back.data); },
        atlas: () => { stop(); UI.open('atlas', { back: { name: 'finale', data: { part: 5, back } } }); },
        pick: () => UI.open('finale', { part: 5, back, pick: !data.pick }),
        ch: (b) => { stop(); UI.open('chapterStart', { n: +b.dataset.n, back: { name: 'finale', data: { part: 5, back, pick: true } } }); }
      }
    };
  };

  return { stop, get playing() { return !!(raf || timer); } };
})();
