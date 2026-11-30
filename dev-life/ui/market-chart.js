'use strict';

// Dev Life — ui/market-chart.js: the 📈 Market chart (spec/career.md › The market), the 💼 tab's Market view: a line
// per skill of the demand (how much companies want it: 1 is usual, 2 twice as much) from 2010 to now, a quarter a
// point; up to three skills picked on the legend are drawn in colour and named at their line's end with the hero's
// level, the others stay as thin grey lines behind; the market's shocks are shaded bands, the forecast years (from
// MARKET.forecastFrom) are marked, and the history events that moved the market are small marks under the axis. A tap
// or a drag on the chart reads the values of that year below it (no hover-only information); a tap on a mark reads
// its news. Under it the legend with Hot / Cooling and the hero's levels, and the market's news lines. Canvas 2D,
// sized to its box × devicePixelRatio, drawn again on a resize. Owner: session 3 · track C (career UI). Contract:
// spec/contracts.md › UI; the data is sim/market.js's Market.chart() and tags(), data/eras.js HISTORY, data/market.js.
//
//   MarketChart.render(el)        the chart, its legend, its reading line and the news into el
//   MarketChart.draw()            the chart again (a resize, a pick)
//   MarketChart.focus(skill)      that skill drawn first (the Offers view's *Pay and skills by level* links here; the
//                                 chart links back to it: *What each level asks and pays*)

const MarketChart = {
  // the series' colours: the dataviz reference palette's first three dark slots, checked on the sheet's #2c3247
  // (all pairs pass the colour-blind and normal-vision floors); every other skill is a grey context line
  COLORS: ['#338ced', '#e76624', '#00a888'],
  INK: '#eef1f7', DIM: '#a7b0c4', GRID: 'rgba(255, 255, 255, 0.07)', BASE: 'rgba(255, 255, 255, 0.22)', CONTEXT: 'rgba(167, 176, 196, 0.26)',
  SHOCK: 'rgba(231, 135, 111, 0.12)', FORECAST: 'rgba(242, 177, 90, 0.08)', SURFACE: '#2c3247',
  sel: null,            // [skill | null] × 3: the picked skills keep their slot (their colour) while others change
  pick: null,           // { year } | { event: index } — what the reading line shows

  data: null,
  events() {
    if (this.evCache && this.evCache.at === S.hour) return this.evCache.list;
    const list = (typeof HISTORY !== 'undefined' ? HISTORY : []).filter((e) => e.market && Cal.parse(e.at) <= S.hour).map((e) => ({ e, y: Cal.yearF(Cal.parse(e.at)) }));
    this.evCache = { at: S.hour, list };
    return list;
  },
  eventTitle(e) {
    const c = typeof EVENT_CARDS !== 'undefined' && e.card ? EVENT_CARDS.find((x) => x.id === e.card) : null;
    return c ? Glossary.plain(tr(c.title)) : e.id;
  },
  name(id) { const s = SKILLS.find((x) => x.id === id); return s ? tr(s.name) : id; },
  lvl(id) { return S.skills[id] ? S.skills[id].lvl : 0; },

  // the picked skills: the hero's two best charted skills and the hottest one, until the player picks
  ensureSel(skills, tags) {
    if (this.sel && this.sel.every((s) => s === null || skills.indexOf(s) >= 0) && this.sel.some((s) => s)) return;
    const mine = skills.filter((s) => this.lvl(s) > 0).sort((a, b) => this.lvl(b) - this.lvl(a));
    const pick = mine.slice(0, 2);
    const hot = skills.filter((s) => tags[s] === 'hot' && pick.indexOf(s) < 0);
    pick.push(hot.length ? hot[0] : skills.find((s) => pick.indexOf(s) < 0));
    this.sel = [pick[0] || null, pick[1] || null, pick[2] || null];
  },
  focus(id) {
    if (!this.sel) this.sel = [null, null, null];
    if (this.sel.indexOf(id) >= 0) return;
    const j = this.sel.indexOf(null);
    this.sel[j >= 0 ? j : 0] = id;
    this.pick = null;
  },
  toggle(id) {
    const i = this.sel.indexOf(id);
    if (i >= 0) { if (this.sel.filter(Boolean).length > 1) this.sel[i] = null; }
    else {
      let j = this.sel.indexOf(null);
      if (j < 0) { j = this.oldest || 0; this.oldest = (j + 1) % 3; }
      this.sel[j] = id;
    }
  },

  render(el) {
    const data = Market.chart({ to: Cal.yearF(S.hour) });   // the years so far: the curve's rest of this year is the future
    this.data = data;
    const skills = Object.keys(data.series);
    const tags = data.tags || {};
    this.ensureSel(skills, tags);
    this.pick = this.pick && this.pick.year !== undefined && this.pick.year <= data.to ? this.pick : { year: data.now };
    const esc = Glossary.esc;
    const legend = skills.map((id) => {
      const slot = this.sel.indexOf(id);
      const sk = SKILLS.find((x) => x.id === id);
      const tag = tags[id];
      const lv = this.lvl(id);
      return '<button type="button" class="mcChip' + (slot >= 0 ? ' on s' + slot : '') + '" data-sk="' + id + '" aria-pressed="' + (slot >= 0) + '">' +
        '<i class="mcSw"></i>' + (sk ? sk.icon : '') + ' ' + esc(this.name(id)) +
        (tag ? ' <em class="' + tag + '">' + (tag === 'hot' ? '▲ ' + esc(tr('Hot')) : '▼ ' + esc(tr('Cooling'))) + '</em>' : '') +
        (lv ? ' <small>' + esc(tr('level {n}', { n: lv })) + '</small>' : '') + '</button>';
    }).join('');
    const news = (data.news || []).slice(-6).reverse().map((n) => '<li><span>' + esc(fmtMonth(n.h)) + '</span>' + trh(this.newsKey(n), Why.params({ skill: n.skill || '' })) + '</li>').join('');
    el.innerHTML = '<h3>' + trh('The job market') + '</h3>' +
      '<p class="hint">' + trh('Demand: how much companies want a skill. 1 is usual, 2 is twice as much. It moves salaries and the number of offers.') + '</p>' +
      '<div class="mcBox"><canvas class="mcCanvas" aria-label="' + esc(tr('Demand by skill over the years')) + '"></canvas></div>' +
      '<div class="mcRead"></div>' +
      '<div class="mcLegend">' + legend + '</div>' +
      '<p class="hint small">' + trh('Tap a skill to draw it (up to three). Tap the chart to read a year, a mark under it for the news.') + '</p>' +
      '<p class="hint small">' + trh('What a junior, a middle, a senior and a lead are asked for and paid now:') +
      ' <button type="button" class="link small" data-slices>' + trh('Pay and skills by level') + ' →</button></p>' +
      (news ? '<h3>' + trh('Market news') + '</h3><ul class="mcNews">' + news + '</ul>' : '');
    this.canvas = el.querySelector('canvas');
    this.readEl = el.querySelector('.mcRead');
    el.querySelectorAll('[data-sk]').forEach((b) => b.addEventListener('click', () => { this.toggle(b.dataset.sk); this.render(el); }));
    el.querySelectorAll('[data-slices]').forEach((b) => b.addEventListener('click', () => {
      CareerTab.open('offers');
      setTimeout(() => { const h = document.querySelector('.ckSlicesHead'); if (h) h.scrollIntoView({ block: 'start' }); }, 0);
    }));
    this.wire();
    this.draw();
    if (!this.resizeOn) {
      this.resizeOn = true;
      window.addEventListener('resize', () => { if (this.canvas && document.body.contains(this.canvas)) this.draw(); });
    }
  },
  newsKey(n) {
    if (n.k === 'hot') return 'Hot: companies want more {skill}';
    if (n.k === 'cooling') return 'Cooling: fewer jobs want {skill}';
    const sh = MARKET.shocks.find((s) => s.id === n.id);
    return sh && sh.news ? sh.news : 'The market is calm again';
  },

  // ---------- the geometry ----------

  box() {
    const c = this.canvas;
    const w = Math.max(240, c.parentElement.clientWidth || 320);
    const h = w < 520 ? 236 : 268;
    return { w, h, l: 34, r: w < 520 ? 92 : 112, t: 12, b: 40 };
  },
  x(yr, B) { const d = this.data; return B.l + (yr - d.from) / Math.max(0.25, d.to - d.from) * (B.w - B.l - B.r); },
  y(v, B) { return B.t + (MARKET_MAX - v) / (MARKET_MAX - MARKET_MIN) * (B.h - B.t - B.b); },
  yearAt(px, B) { const d = this.data; return d.from + (px - B.l) / (B.w - B.l - B.r) * (d.to - d.from); },
  valueAt(id, yr) {
    const s = this.data.series[id];
    if (!s || !s.length) return null;
    let best = s[0];
    for (const p of s) if (Math.abs(p[0] - yr) < Math.abs(best[0] - yr)) best = p;
    return best;
  },

  draw() {
    const c = this.canvas;
    if (!c || !this.data) return;
    const B = this.box();
    const dpr = window.devicePixelRatio || 1;
    c.style.height = B.h + 'px';
    c.width = Math.round(B.w * dpr);
    c.height = Math.round(B.h * dpr);
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, B.w, B.h);
    const d = this.data;
    const pb = B.h - B.b;
    g.font = '11px ' + getComputedStyle(document.body).fontFamily;
    g.textBaseline = 'middle';
    // the shocks and the forecast
    for (const s of MARKET.shocks) {
      const a = Cal.yearF(Cal.parse(s.from));
      if (a > d.to) continue;
      const x1 = this.x(Math.max(d.from, a), B), x2 = this.x(Math.min(d.to, a + s.months / 12), B);
      g.fillStyle = this.SHOCK;
      g.fillRect(x1, B.t, Math.max(2, x2 - x1), pb - B.t);
    }
    if (d.to > d.forecastFrom) {
      const x1 = this.x(Math.max(d.from, d.forecastFrom), B);
      g.fillStyle = this.FORECAST;
      g.fillRect(x1, B.t, this.x(d.to, B) - x1, pb - B.t);
    }
    // the grid: ×0.5 … ×2, the usual demand (1) stronger and dashed
    g.textAlign = 'right';
    for (let v = MARKET_MIN; v <= MARKET_MAX + 1e-6; v += 0.5) {
      const y = Math.round(this.y(v, B)) + 0.5;
      g.strokeStyle = v === 1 ? this.BASE : this.GRID;
      g.setLineDash(v === 1 ? [4, 4] : []);
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(B.l, y); g.lineTo(B.w - B.r + 4, y); g.stroke();
      g.fillStyle = this.DIM;
      g.fillText('×' + fmtNum(v, v % 1 ? 1 : 0), B.l - 5, y);
    }
    g.setLineDash([]);
    // the years
    const span = d.to - d.from;
    const step = span > 14 ? 4 : span > 7 ? 2 : 1;
    g.textAlign = 'center';
    g.textBaseline = 'top';
    for (let yr = Math.ceil(d.from); yr <= d.to + 1e-6; yr += step) {
      const x = this.x(yr, B);
      g.fillStyle = this.DIM;
      g.fillText(String(yr), x, pb + 18);
      g.fillStyle = this.GRID;
      g.fillRect(Math.round(x), pb, 1, 4);
    }
    // the history marks under the axis
    const ev = this.events();
    ev.forEach((m, i) => {
      if (m.y < d.from || m.y > d.to) return;
      const x = this.x(m.y, B), on = this.pick && this.pick.event === i;
      g.fillStyle = on ? '#f2b15a' : this.DIM;
      g.beginPath(); g.moveTo(x, pb + 3); g.lineTo(x - (on ? 5 : 3.5), pb + (on ? 13 : 10)); g.lineTo(x + (on ? 5 : 3.5), pb + (on ? 13 : 10)); g.closePath(); g.fill();
    });
    // the lines: the others grey behind, the picked ones in colour on top
    const line = (id, color, width) => {
      const s = d.series[id];
      if (!s || !s.length) return;
      g.strokeStyle = color; g.lineWidth = width; g.lineJoin = 'round'; g.lineCap = 'round';
      g.beginPath();
      s.forEach((p, i) => { const x = this.x(p[0], B), y = this.y(p[1], B); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
      g.stroke();
    };
    for (const id of Object.keys(d.series)) if (this.sel.indexOf(id) < 0) line(id, this.CONTEXT, 1);
    const ends = [];
    this.sel.forEach((id, slot) => {
      if (!id || !d.series[id]) return;
      line(id, this.COLORS[slot], 2);
      const last = d.series[id][d.series[id].length - 1];
      ends.push({ id, slot, x: this.x(last[0], B), y: this.y(last[1], B) });
    });
    // the picked year: a line and its points
    if (this.pick && this.pick.year !== undefined) {
      const x = Math.round(this.x(this.pick.year, B)) + 0.5;
      g.strokeStyle = 'rgba(255, 255, 255, 0.35)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, B.t); g.lineTo(x, pb); g.stroke();
      this.sel.forEach((id, slot) => {
        if (!id) return;
        const p = this.valueAt(id, this.pick.year);
        if (p) this.dot(g, this.x(p[0], B), this.y(p[1], B), this.COLORS[slot]);
      });
    }
    // the ends: a dot with a ring, the skill's name and the hero's level beside it, pushed apart so they never touch
    ends.sort((a, b) => a.y - b.y);
    let prev = -1e9;
    for (const e of ends) { e.ly = Math.max(e.y, prev + 14); prev = e.ly; }
    const over = prev - (pb - 4);
    if (over > 0) for (const e of ends) e.ly -= over;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.font = '600 11px ' + getComputedStyle(document.body).fontFamily;
    for (const e of ends) {
      this.dot(g, e.x, e.y, this.COLORS[e.slot]);
      const lv = this.lvl(e.id);
      let label = this.name(e.id) + (lv ? ' · ' + lv : '');
      const maxW = B.r - 12;
      while (g.measureText(label).width > maxW && label.length > 4) label = label.slice(0, -2) + '…';
      g.fillStyle = this.INK;
      g.fillText(label, e.x + 8, e.ly);
    }
    this.B = B;
    this.read();
  },
  dot(g, x, y, color) {
    g.beginPath(); g.arc(x, y, 4.5, 0, Math.PI * 2);
    g.fillStyle = color; g.fill();
    g.lineWidth = 2; g.strokeStyle = this.SURFACE; g.stroke();
  },

  // ---------- reading: a tap or a drag on the chart ----------

  wire() {
    const c = this.canvas;
    const at = (e) => {
      const r = c.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      const B = this.B || this.box();
      const pb = B.h - B.b;
      if (py > pb - 2) {
        let best = -1, bd = 14;
        this.events().forEach((m, i) => { const dx = Math.abs(this.x(m.y, B) - px); if (dx < bd) { bd = dx; best = i; } });
        if (best >= 0) { this.pick = { event: best }; this.draw(); return; }
      }
      const d = this.data;
      this.pick = { year: Math.max(d.from, Math.min(d.to, this.yearAt(px, B))) };
      this.draw();
    };
    c.addEventListener('pointerdown', (e) => { this.down = true; at(e); });
    c.addEventListener('pointermove', (e) => { if (this.down || e.pointerType === 'mouse') at(e); });
    const up = () => { this.down = false; };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener('pointerleave', up);
  },
  read() {
    const el = this.readEl;
    if (!el) return;
    const esc = Glossary.esc;
    const p = this.pick || {};
    if (p.event !== undefined) {
      const m = this.events()[p.event];
      if (!m) { el.innerHTML = ''; return; }
      const moves = Object.keys(m.e.market).map((k) => '<span class="mcMove ' + (m.e.market[k] > 0 ? 'up' : 'down') + '">' + esc(this.name(k)) + ' ' + (m.e.market[k] > 0 ? '▲' : '▼') + '</span>').join(' ');
      el.innerHTML = '<b>' + esc(fmtMonth(Cal.parse(m.e.at))) + '</b> · ' + esc(this.eventTitle(m.e)) + (moves ? '<div class="mcMoves">' + moves + '</div>' : '');
      return;
    }
    const yr = p.year !== undefined ? p.year : this.data.now;
    const rows = this.sel.map((id, slot) => {
      if (!id) return '';
      const v = this.valueAt(id, yr);
      return v ? '<span class="mcVal s' + slot + '"><i class="mcSw"></i>' + esc(this.name(id)) + ' <b>×' + esc(fmtNum(v[1], 2)) + '</b></span>' : '';
    }).join('');
    const y = Math.floor(yr + 1e-6);
    const forecast = Market.forecast(yr);
    el.innerHTML = '<b>' + (Math.abs(yr - this.data.now) < 0.13 ? trh('Now, {y}', { y }) : esc(String(y))) + '</b>' + (forecast ? ' <em>' + trh('forecast') + '</em>' : '') +
      '<div class="mcVals">' + rows + '</div>';
  }
};
