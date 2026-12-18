'use strict';

// Sky Hub — the New game panel in four steps with Back (SPEC.md › Starting the game): 1 the country (cards with the flag,
// a picture of its land from art/landscapes.js, the climate, what is special, the demand), 2 the site (a preview of
// the generated map drawn from above in the game's isometric angle, the airport's start plot and the highway marked,
// the pros and cons, Hard where it is meant to be, Another map = a new seed), 3 the difficulty (remembered, with the
// start money in this country), 4 the name (a suggested one, 🎲 for another) and the three-letter code. Start hands
// { country, site, seed, difficulty, name, code } to game.js (NewGame.onStart). The maps are generated one per
// frame so the panel never freezes. Shown by game.js through Screens.show('newGame').

const NewGame = (() => {
  const body = document.getElementById('ngBody');
  const STEPS = ['Country', 'Site', 'Difficulty', 'Name'];
  const st = { step: 0, country: 'se', site: null, seeds: {}, difficulty: 'medium', name: '', code: '', codeEdited: false, nameSeed: 0 };
  const maps = new Map();           // 'country.site.seed' → the generated map (for the previews and the start)
  let queue = [];

  function seedOf(site) {
    const k = st.country + '.' + site;
    if (!st.seeds[k]) st.seeds[k] = 1 + Math.floor(Math.random() * 999999);
    return st.seeds[k];
  }

  function open() {
    st.step = 0;
    st.difficulty = Settings.difficulty();
    render();
  }

  // ---------- the map preview ----------
  function previewColours(country) {
    const p = typeof PALETTES !== 'undefined' && PALETTES[country] ? PALETTES[country] : Ground.palette();
    const hex = (h) => [1, 3, 5].map((o) => parseInt(h.slice(o, o + 2), 16));
    const col = [];
    col[T_GRASS] = hex(p.grass); col[T_FIELD] = hex(p.field[0]); col[T_FOREST] = hex(p.forestFloor); col[T_WATER] = hex(p.water);
    col[T_SHORE] = hex(p.shore); col[T_HILL] = hex(p.hill); col[T_MOUNTAIN] = hex(p.mountain); col[T_TOWN] = hex(p.houseWalls ? p.houseWalls[0] : '#b0533c');
    col[T_ROCK] = hex(p.lava || p.rock);
    return { col, forest: hex(p.forestFloor).map((v) => v * 0.8), snow: hex(p.snowCap || '#f4f7fa') };
  }
  function drawPreview(cv, map, country) {
    const r = Math.min(window.devicePixelRatio || 1, 2);
    const cw = cv.clientWidth || 280, chh = cv.clientHeight || 150;
    cv.width = Math.round(cw * r); cv.height = Math.round(chh * r);
    const g = cv.getContext('2d');
    g.fillStyle = '#1b2d3c'; g.fillRect(0, 0, cv.width, cv.height);
    const off = document.createElement('canvas');
    off.width = map.W; off.height = map.H;
    const o = off.getContext('2d'), img = o.createImageData(map.W, map.H);
    const C = previewColours(country);
    for (let i = 0; i < map.W * map.H; i++) {
      let c = C.col[map.terrain[i]] || C.col[T_GRASS];
      if (map.terrain[i] === T_MOUNTAIN && map.elev[i] >= 3) c = C.snow;
      if (map.layer[i] === L_HIGHWAY) c = [60, 63, 69];
      if (map.owned[i]) c = c.map((v) => v + (255 - v) * 0.38);
      img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = 255;
    }
    o.putImageData(img, 0, 0);
    const span = map.W + map.H, k = Math.min(cv.width * 0.96 / span, cv.height * 0.96 * 2 / span);
    const ox = cv.width / 2 - (map.W - map.H) * k / 2, oy = cv.height / 2 - span * k / 4;
    g.imageSmoothingEnabled = false;
    g.setTransform(k, k / 2, -k, k / 2, ox, oy);
    g.drawImage(off, 0, 0);
    // the start plot outlined
    const P = map.plot;
    g.strokeStyle = '#ffffff'; g.lineWidth = 1.2 / k;
    g.strokeRect(P.x, P.y, P.w, P.h);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  function mapFor(site) {
    const key = st.country + '.' + site + '.' + seedOf(site);
    return maps.get(key) || null;
  }
  function makeMap(site) {
    const key = st.country + '.' + site + '.' + seedOf(site);
    if (!maps.has(key)) {
      if (maps.size > 24) maps.clear();
      maps.set(key, generateMap(st.country, site, seedOf(site)));
    }
    return maps.get(key);
  }
  // the previews one per frame
  function pump() {
    if (!queue.length) return;
    const { site, cv, key } = queue.shift();
    if (cv.isConnected && key === st.country + '.' + site + '.' + seedOf(site)) {
      try { drawPreview(cv, makeMap(site), st.country); } catch (e) { console.warn('Sky Hub: preview failed', e); }
    }
    if (queue.length) requestAnimationFrame(pump);
  }
  function queuePreview(site, cv) {
    const map = mapFor(site);
    if (map) { drawPreview(cv, map, st.country); return; }
    const g = cv.getContext('2d');
    cv.width = cv.clientWidth || 280; cv.height = cv.clientHeight || 150;
    g.fillStyle = '#1b2d3c'; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = '#9fb0c3'; g.font = '13px Segoe UI, Arial, sans-serif'; g.textAlign = 'center';
    g.fillText(tr('Drawing the map…'), cv.width / 2, cv.height / 2);
    queue.push({ site, cv, key: st.country + '.' + site + '.' + seedOf(site) });
    if (queue.length === 1) requestAnimationFrame(pump);
  }

  // ---------- the steps ----------
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  function siteName(country, site) {
    const n = COUNTRIES[country].siteNames && COUNTRIES[country].siteNames[site];
    return tr(n || siteDef(country, site).name);
  }
  function render() {
    document.getElementById('ngStep').textContent = tr('Step {n} of {total}', { n: st.step + 1, total: STEPS.length });
    document.getElementById('ngTitle').textContent = [tr('Choose a country'), tr('Choose a site'), tr('Choose the difficulty'), tr('Name your airport')][st.step];
    queue = [];
    if (st.step === 0) {
      body.innerHTML = '<div class="cards">' + COUNTRY_ORDER.map((c) => {
        const C = COUNTRIES[c];
        return '<button class="pick' + (c === st.country ? ' default' : '') + '" data-country="' + c + '">' +
          '<canvas width="320" height="150" data-land="' + c + '"></canvas>' +
          '<span class="title"><img src="art/flag-' + c + '.svg?v=1" alt="">' + esc(tr(C.name)) +
          (C.first ? '<span class="tag ' + C.first + '">' + esc(tr(C.first === 'easy' ? 'Good for a first game' : 'A tougher start')) + '</span>' : '') + '</span>' +
          '<span>' + esc(tr(C.climate)) + '</span><span class="muted">' + esc(tr(C.demandText)) + '</span>' +
          '<span class="pro">★ ' + esc(tr(C.special)) + '</span></button>';
      }).join('') + '</div>';
      body.querySelectorAll('canvas[data-land]').forEach((cv) => {
        try { if (typeof LandscapeArt !== 'undefined') LandscapeArt.draw(cv, cv.dataset.land); } catch (e) { /* the card keeps its text */ }
      });
    } else if (st.step === 1) {
      const sites = COUNTRIES[st.country].sites;
      if (!sites.includes(st.site)) st.site = sites[0];
      body.innerHTML = '<div class="cards">' + sites.map((s) => {
        const S = siteDef(st.country, s);
        return '<div class="pick' + (s === st.site ? ' default' : '') + '" data-site="' + s + '">' +
          '<canvas data-preview="' + s + '"></canvas>' +
          '<span class="title">' + esc(siteName(st.country, s)) + (S.hard ? '<span class="hard" title="' + esc(tr('A trickier map than the others, at any difficulty level')) + '">' + esc(tr('Tricky map')) + '</span>' : '') + '</span>' +
          '<span class="muted">' + esc(tr(SITES[s].name)) + '</span>' +
          '<span class="pro">+ ' + esc(tr(S.pros)) + '</span><span class="con">− ' + esc(tr(S.cons)) + '</span>' +
          '<span class="btnRow"></span>' +
          '</div>';
      }).join('') + '</div>' + '<p class="fine ngLegend">' + esc(tr('On each map the white outline is the land you start with')) + '</p>';    // (round 9 · 40)
      body.querySelectorAll('.pick[data-site]').forEach((card) => {
        const row = card.querySelector('.btnRow');
        const s = card.dataset.site;
        row.innerHTML = '<button class="btn' + (s === st.site ? ' default' : '') + '" data-choose="' + s + '">' + esc(tr('Choose')) + '</button>' +
          '<button class="btn secondary another" data-another="' + s + '">🎲 ' + esc(tr('Another map')) + '</button>';
      });
      body.querySelectorAll('canvas[data-preview]').forEach((cv) => queuePreview(cv.dataset.preview, cv));
    } else if (st.step === 2) {
      const price = COUNTRIES[st.country].price;
      body.innerHTML = '<div class="cards diffCards">' + DIFFICULTY_ORDER.map((d) => {
        // track C: where the start money is a little short of the smallest airport, say so and how much to borrow
        const need = startLoan(st.country, st.site || 'capital', d);
        return '<button class="pick' + (d === st.difficulty ? ' default' : '') + '" data-pickdiff="' + d + '">' +
          '<span class="title">' + esc(tr(DIFFICULTY_NAMES[d])) + '</span>' +
          '<span>' + esc(tr('Start money: 🪙 {money}', { money: fmtMoney(DIFFICULTY[d].budget * price * (st.site ? siteDef(st.country, st.site).startMul || 1 : 1)) })) + '</span>' +
          '<span class="muted">' + esc(tr(DIFFICULTY_TEXT[d])) + '</span>' +
          (need.loan > 0 ? '<span class="con">' + esc(tr('You will need a loan of about {money} before the first flight', { money: fmtMoney(need.loan) })) + '</span>' +
            // (round 4 · second pass, G6: the first loan is only the start — a bot borrows 190–200 M by rank 3)
            '<span class="muted">' + esc(tr('Later you will borrow much more for the next terminals: the bank lends by what the airport earns, up to {y} years of it', { y: fmtDec(DIFFICULTY[d].loanYears) })) + '</span>' : '') +
          '</button>';
      }).join('') + '</div>';
    } else {
      if (!st.name) suggest();
      body.innerHTML = '<div class="nameForm">' +
        '<label for="ngName">' + esc(tr('Airport name')) + '</label>' +
        '<div class="line"><input id="ngName" maxlength="40" autocomplete="off" value="' + esc(st.name) + '">' +
        '<button class="btn secondary" id="ngDice" title="' + esc(tr('Another name')) + '">🎲</button></div>' +
        '<label for="ngCode">' + esc(tr('Code for the boards')) + '</label>' +
        '<div class="line"><input id="ngCode" maxlength="3" autocomplete="off" value="' + esc(st.code) + '"></div>' +
        '<p class="summary">' + esc(tr(COUNTRIES[st.country].name) + ' · ' + siteName(st.country, st.site) + ' · ' + tr(DIFFICULTY_NAMES[st.difficulty])) + '</p>' +
        '<div class="btnRow"><button class="btn default big" id="ngStart">' + esc(tr('Start')) + '</button></div></div>';
      const nm = document.getElementById('ngName'), cd = document.getElementById('ngCode');
      nm.addEventListener('input', () => { st.name = nm.value; if (!st.codeEdited) { st.code = suggestCode(st.name, st.country); cd.value = st.code; } });
      cd.addEventListener('input', () => { cd.value = cd.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3); st.code = cd.value; st.codeEdited = true; });
    }
  }
  function suggest() {
    st.name = suggestName(st.country, st.site, seedOf(st.site) + st.nameSeed);
    st.code = suggestCode(st.name, st.country);
    st.codeEdited = false;
  }
  // (round 10) every step starts at its top: the scroll of the step before is not kept
  function toTop() {
    const panel = document.getElementById('newGamePanel'), overlay = document.getElementById('overlay');
    panel.scrollTop = 0;
    if (overlay) overlay.scrollTop = 0;
  }
  function go(step) {
    st.step = step;
    render();
    toTop();
    Sfx.click();
  }

  body.addEventListener('click', (e) => {
    const t = e.target;
    const c = t.closest('[data-country]');
    if (c) { if (st.country !== c.dataset.country) { st.country = c.dataset.country; st.site = null; st.name = ''; } go(1); return; }
    const an = t.closest('[data-another]');
    if (an) {
      const s = an.dataset.another;
      st.seeds[st.country + '.' + s] = 1 + Math.floor(Math.random() * 999999);
      if (s === st.site) st.name = '';
      const cv = body.querySelector('canvas[data-preview="' + s + '"]');
      if (cv) queuePreview(s, cv);
      Sfx.click();
      return;
    }
    const ch = t.closest('[data-choose]') || t.closest('.pick[data-site]');
    if (ch) { const s = ch.dataset.choose || ch.dataset.site; if (st.site !== s) st.name = ''; st.site = s; go(2); return; }
    const d = t.closest('[data-pickdiff]');
    if (d) { st.difficulty = d.dataset.pickdiff; Settings.setDifficulty(st.difficulty); go(3); return; }
    if (t.closest('#ngDice')) { st.nameSeed++; suggest(); render(); Sfx.click(); return; }
    if (t.closest('#ngStart')) start();
  });
  body.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' && (e.code === 'Enter' || e.code === 'NumpadEnter')) { e.preventDefault(); start(); }
  });
  document.getElementById('ngBack').addEventListener('click', () => {
    if (st.step > 0) go(st.step - 1);
    else NewGame.onCancel();
  });

  function start() {
    const name = (st.name || '').trim() || suggestName(st.country, st.site, seedOf(st.site));
    const code = (st.code || '').length === 3 ? st.code : suggestCode(name, st.country);
    NewGame.onStart({ country: st.country, site: st.site, seed: seedOf(st.site), difficulty: st.difficulty, name, code });
  }

  return { open, render, onStart: () => {}, onCancel: () => {}, get step() { return st.step; }, state: st };
})();
