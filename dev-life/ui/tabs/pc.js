'use strict';

// Dev Life — ui/tabs/pc.js: the 🛒 Purchases tab (the computer and the desk; spec/computer.md, spec/screens.md › The tabs): the main computer
// with its five numbers as bars against the year's need (a tap on a bar: Why?, from Computer.explain, with the part
// that limits it), its age and wear, its broken parts (a button to a new one in the shop), the boxes waiting to be
// assembled and the parcels on the way, the other machines (use one at home, or sell it after a question),
// the desk close-up (render/desk.js) with the workplace's Comfort and Focus stars and the best buy for the money, the
// backup and the UPS; buttons into the shop (ui/shop.js), the assembly (ui/assembly.js), selling spare parts and the
// 📘 Hardware Codex (ui/codex.js). It also holds the small helpers the other PC screens share (kind names, a part's
// numbers in plain words, the bars, the ▲▼ effects, the #screen host), so a part reads the same in the tab, the shop,
// the assembly and the Codex. Owner: session 4 · track C (PC building). Contract: spec/contracts.md › UI › Tabs, Why?;
// The state › computer, desk.
//
//   registers the tab "pc" (order 40) and the Why? kind "part" (arg { num, machine }: a number; { id }: a part)
//   PcTab.NUMS · numName(id) · kindName(kind) · deskSlotName(slot) · partName(id) · specs(part) · term(ids, words)
//   PcTab.bars(perf, { before, why }) → html · deltas(before, after) · meterFx(before, after) · deskFx(item, cur)
//   PcTab.screen(cls, html) → #screen filled · closeScreen() · screenOpen() · thumb(canvas, partOrId, view)
//   PcTab.machineName(m) · PcTab.year() · PcTab.reopen() (the screen of S.ui.screen again, after a load)
// CONTRACT: S.ui.screen ('shop' | 'assembly' | 'codex' | null) and S.ui.asm (the assembly's progress) are new S.ui
// fields written by the PC screens, so a reload can come back to them (game.js reopens them: see the report).

const PcTab = {
  // the five numbers (spec/computer.md › What the computer does); kind: where a better one comes from
  NUMS: [
    { id: 'build', icon: '⚙️', kind: 'cpu' },
    { id: 'multi', icon: '🧠', kind: 'ram' },
    { id: 'load', icon: '💾', kind: 'storage' },
    { id: 'gfx', icon: '🎨', kind: 'gpu' },
    { id: 'quiet', icon: '🔇', kind: 'cooler' }
  ],
  numName(id) {
    const f = { build: () => tr('Build speed'), multi: () => tr('Multitasking'), load: () => tr('Load speed'), gfx: () => tr('Graphics'),
      quiet: () => tr('Quiet & cool') }[id];
    return f ? f() : id;
  },
  numDesc(id) {
    const f = { build: () => tr('How fast your code is built and tested. It comes from the processor, and a little from the drive.'),
      multi: () => tr('How many programs run at once without slowing down: the editor, a browser, containers. It comes from the memory.'),
      load: () => tr('How fast the computer starts and opens projects. It comes from the drive.'),
      gfx: () => tr('Games, more monitors, and later AI on your own computer. It comes from the graphics card.'),
      quiet: () => tr('A quiet, cool computer keeps you calm and lives longer. It comes from the cooler, the case, the fans and the power supply.') }[id];
    return f ? f() : '';
  },
  // a part kind's generic name (the model's own name is never translated)
  kindName(kind) {
    const f = {
      cpu: () => tr('Processor (CPU)'), board: () => tr('Motherboard'), ram: () => tr('Memory (RAM)'), storage: () => tr('Drive'),
      gpu: () => tr('Graphics card (GPU)'), psu: () => tr('Power supply (PSU)'), case: () => tr('Case'), cooler: () => tr('CPU cooler'),
      fans: () => tr('Case fan'), ups: () => tr('UPS: a battery for power cuts'), backup: () => tr('Backup'), screen: () => tr('Screen'),
      router: () => tr('Router'), laptop: () => tr('Laptop'), mac: () => tr('Mac'), ready: () => tr('Ready PC from the shop'), desktop: () => tr('Desktop PC')
    }[kind];
    return f ? f() : tr('Part');
  },
  deskSlotName(slot) {
    const f = {
      desk: () => tr('Desk'), chair: () => tr('Chair'), monitor: () => tr('Monitor'), arm: () => tr('Monitor arm or stand'), keyboard: () => tr('Keyboard'),
      mouse: () => tr('Mouse'), lamp: () => tr('Lamp'), headphones: () => tr('Headphones'), webcam: () => tr('Webcam'), extras: () => tr('Plants and decor')
    }[slot];
    return f ? f() : tr('Desk item');
  },
  // a part, a machine or a desk item by id: its shown name (a real model's name as it is, a plain one through tr)
  partName(id) {
    const p = Computer.part(id);
    if (p) return p.name;
    const m = Computer.machineDef(id);
    if (m) return m.model || tr(m.name);
    const d = Computer.item(id);
    if (d) return tr(d.name);
    return id || '';
  },
  // the part's numbers as a short line in plain words (the shop's row, the assembly's tray, the Codex)
  specs(p) {
    if (!p) return '';
    const out = [];
    const size = (gb) => (gb >= 1000 ? tr('{n} TB', { n: fmtNum(gb / 1000, gb % 1000 ? 1 : 0) }) : tr('{n} GB', { n: gb }));
    switch (p.kind) {
      case 'cpu': out.push(tr('{n} cores', { n: p.cores }), tr('{n} GHz', { n: fmtNum(p.ghz, 1) }), p.socket); if (p.igpu) out.push(tr('built-in graphics')); break;
      case 'board': out.push(p.socket, String(p.ram || '').toUpperCase(), String(p.form || '').toUpperCase()); if (p.m2 && p.m2.length) out.push('M.2 × ' + p.m2.length); break;
      case 'ram': out.push(size(p.gb), String(p.ram || '').toUpperCase(), tr('{n} MHz', { n: p.mhz })); break;
      case 'storage': out.push(size(p.gb), p.type === 'hdd' ? tr('a hard disk (HDD)') : p.type === 'nvme' ? tr('a fast flash drive (NVMe)') : tr('a flash drive (SSD)')); break;
      case 'gpu': out.push(tr('{n} GB of its own memory', { n: p.vramGB }), tr('{n} W', { n: p.watts })); break;
      case 'psu': out.push(tr('{n} W', { n: p.watts }), String(p.rating || '').replace('80plus', '80 Plus')); break;
      case 'case': out.push(String(p.form || '').toUpperCase(), tr('cards up to {n} mm', { n: p.gpuMaxMm })); break;
      case 'cooler': out.push(p.liquid ? tr('water cooling, {n} mm', { n: p.liquid }) : tr('{n} mm tall', { n: p.heightMm }), tr('up to {n} W', { n: p.tdp })); break;
      case 'fans': out.push(tr('{n} mm', { n: p.mm })); break;
      case 'ups': out.push(tr('{n} W', { n: p.watts }), tr('{n} min', { n: p.minutes })); break;
      case 'backup': if (p.gb) out.push(size(p.gb)); break;
      default: break;
    }
    return out.filter(Boolean).join(' · ');
  },
  // a term of the trade for a param: its glossary mark when data/glossary.js has one of the ids, else the plain words
  // (the computer's terms come with session 4 · track B; until they are there the words stay plain)
  term(ids, words) {
    const g = typeof GLOSSARY !== 'undefined' ? GLOSSARY : {};
    for (const id of [].concat(ids)) if (g[id]) return '[[' + words + '|' + id + ']]';
    return words;
  },
  year() { return S ? Cal.date(Cal.dayOfHour(S.hour)).y : 2010; },
  // a machine's name: a ready one by its model, the hero's own build plainly
  machineName(m) {
    if (!m) return '';
    const def = Computer.machineDef(m.model);
    if (def) return def.model ? def.model : tr(def.name);
    return m.built ? tr('Your own PC') : this.kindName(m.kind);
  },

  // ---------- bars and effects (the tab, the shop, the assembly's last step) ----------

  pct(v) { return fmtNum(Math.round((v || 0) * 100)) + ' %'; },
  // the five numbers as bars; the line is the year's need (1); o.before draws the old value as a ghost; o.why makes
  // each bar a Why? button
  bars(perf, o) {
    const opts = o || {};
    const esc = Glossary.esc;
    const p = perf || {};
    const w = (x) => Math.round(Math.min(1.5, x || 0) / 1.5 * 100);
    return '<div class="pcBars">' + this.NUMS.map((n) => {
      const v = p[n.id] || 0, b = opts.before ? opts.before[n.id] || 0 : null;
      const cls = v >= 0.95 ? 'ok' : v >= 0.6 ? 'mid' : 'low';
      const open = opts.why ? '<button type="button" class="pcBar ' + cls + '" data-num="' + n.id + '">' : '<div class="pcBar ' + cls + '">';
      const delta = b !== null && Math.abs(v - b) >= 0.01 ? ' <small class="' + (v > b ? 'up' : 'down') + '">' + (v > b ? '▲' : '▼') + '</small>' : '';
      return open + '<span class="pbName">' + n.icon + ' ' + esc(this.numName(n.id)) + '</span>' +
        '<span class="pbTrack">' + (b !== null ? '<s style="width:' + w(b) + '%"></s>' : '') + '<i style="width:' + w(v) + '%"></i><em></em></span>' +
        '<b>' + esc(this.pct(v)) + delta + '</b>' + (opts.why ? '</button>' : '</div>');
    }).join('') + '</div>';
  },
  arrow(d, big) { return d > 0 ? (Math.abs(d) >= big ? '▲▲' : '▲') : (Math.abs(d) >= big ? '▼▼' : '▼'); },
  fxi(d, icon, title, big) {
    return '<span class="fxi ' + (d > 0 ? 'up' : 'down') + '" title="' + Glossary.esc(title) + '">' + icon + '<b>' + this.arrow(d, big) + '</b></span>';
  },
  // ▲▼ on the five numbers between two perfs (the shop's rows)
  deltas(before, after) {
    return this.NUMS.map((n) => {
      const a = before[n.id] || 0, b = after[n.id] || 0;
      return Math.abs(b - a) < 0.02 ? '' : this.fxi(b - a, n.icon, this.numName(n.id) + ' ' + this.pct(a) + ' → ' + this.pct(b), 0.25);
    }).join('');
  },
  // what the main computer's numbers do at home (the formulas of Computer.pcMods): Focus, Calm and Mood a day
  homeFx(p) {
    const F = PC_FOCUS, D = PC_DAY;
    return {
      focus: Math.max(F.min, Math.min(F.max, F.build * (Math.min(p.build, 1.5) - 1) + F.multi * (Math.min(p.multi, 1.5) - 1) + F.load * (Math.min(p.load, 1.5) - 1))),
      calm: D.calm * (Math.min(p.quiet, 1.2) - 1), mood: D.mood * (Math.min(p.load, 1.5) - 1)
    };
  },
  meterIcon(id) { const m = METERS.find((x) => x.id === id); return m ? m.icon : ''; },
  meterName(id) { const m = METERS.find((x) => x.id === id); return m ? tr(m.name) : id; },
  // ▲▼ on Focus and the meters (a week at home) between two perfs
  meterFx(before, after) {
    const a = this.homeFx(before), b = this.homeFx(after);
    let out = '';
    const df = b.focus - a.focus;
    if (Math.abs(df) >= 0.005) out += this.fxi(df, '🎯', tr('Focus'), 0.04);
    for (const id of ['calm', 'mood']) {
      const d = b[id] - a[id];
      if (Math.abs(d * 7) >= 0.1) out += this.fxi(d, this.meterIcon(id), this.meterName(id) + ': ' + tr('{n} a week', { n: fmtDelta(d * 7, 1) }), 0.15);
    }
    return out;
  },
  // a desk item's effects against the one in its slot: the meters a week at the desk, Focus
  deskFx(item, cur) {
    const a = (cur && cur.mods) || {}, b = (item && item.mods) || {};
    const day = (m, k) => ((m.day && m.day[k]) || 0) + (k === 'fitness' ? m.fitnessAtWork || 0 : 0);
    let out = '';
    for (const id of ['back', 'mood', 'calm', 'spark', 'fitness']) {
      const d = day(b, id) - day(a, id);
      if (Math.abs(d) >= 0.01) out += this.fxi(d, this.meterIcon(id), this.meterName(id) + ': ' + tr('{n} a week', { n: fmtDelta(d * 7, 1) }), 0.2);
    }
    const wa = (a.winter && a.winter.mood) || 0, wb = (b.winter && b.winter.mood) || 0;
    if (Math.abs(wb - wa) >= 0.01) out += this.fxi(wb - wa, this.meterIcon('mood'), tr('Mood in winter'), 0.2);
    const df = (b.focus || 0) - (a.focus || 0);
    if (Math.abs(df) >= 0.005) out += this.fxi(df, '🎯', tr('Focus'), 0.04);
    return out;
  },
  stars(n) {
    let s = '';
    for (let i = 0; i < 5; i++) s += '<i' + (i < n ? '' : ' class="off"') + '>⭐</i>';
    return '<span class="stars" title="' + n + ' / 5">' + s + '</span>';
  },

  // ---------- the full screens (#screen: the shop, the assembly, the Codex — one at a time) ----------

  screenEl() { return document.getElementById('screen'); },
  screen(cls, html) {
    const el = this.screenEl();
    if (typeof Glossary !== 'undefined') Glossary.closeBubble();
    if (Why.isOpen()) Why.close();
    el.className = 'pcScreen ' + cls;
    el.innerHTML = html;
    el.hidden = false;
    el.scrollTop = 0;
    document.body.classList.add('screenOpen');
    return el;
  },
  closeScreen() {
    const el = this.screenEl();
    if (!el) return;
    el.hidden = true;
    el.innerHTML = '';
    el.className = '';
    document.body.classList.remove('screenOpen');
    if (S && S.ui) S.ui.screen = null;
    if (Tabs.current === 'pc') Tabs.rerender();
  },
  screenOpen() { const el = this.screenEl(); return !!el && !el.hidden; },
  // a loaded life: the screen it was on comes back (game.js calls it after Game.continueLife)
  reopen() {
    const w = S && S.ui ? S.ui.screen : null;
    if (w === 'shop') Shop.open(null);
    else if (w === 'assembly') AssemblyUI.open();
    else if (w === 'codex') CodexUI.open();
  },
  // a part drawn into a small canvas, sharp on any screen
  thumb(cv, partOrId, view, opts) {
    if (!cv || typeof PartsArt === 'undefined' || !partOrId) return;
    const dpr = window.devicePixelRatio || 1;
    const w = cv.clientWidth || +cv.getAttribute('width') || 64, h = cv.clientHeight || +cv.getAttribute('height') || 48;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    try { PartsArt.draw(ctx, partOrId, 0, 0, w, h, Object.assign({ view: view || 'shop' }, opts || {})); } catch (e) { console.warn('PcTab: no drawing for', partOrId, e); }
  },
  // Esc closes the open screen (before the HUD's Esc, which would open the pause menu)
  escKey(e) {
    if (e.key !== 'Escape' || !this.screenOpen()) return;
    if (Why.isOpen() || Glossary.isOpen() || Glossary.bubbleOpen() || (typeof Cards !== 'undefined' && Cards.isOpen())) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const el = this.screenEl();
    const back = el.querySelector('[data-close]');
    if (back) back.click(); else this.closeScreen();
  },

  // ---------- the tab ----------

  key() {
    const c = S.computer;
    return JSON.stringify([c.main, c.machines.map((m) => [m.id, m.parts, m.perf, Math.round(Object.values(m.wear || {}).reduce((a, b) => a + b, 0) * 20)]),
      (c.orders || []).map((o) => Math.ceil((o.arrives - S.hour) / 24)), (c.boxes || []).length, (c.spares || []).length, c.backup, c.ups, S.desk,
      Math.floor(S.hour / 24), I18N.lang]);
  },

  render(el) {
    this.drawn = this.key();
    const esc = Glossary.esc;
    const c = S.computer, m = Computer.main();
    const y = this.year();
    let html = '';
    if (m) {
      const ex = Computer.explain(m);
      const age = Computer.age(m);
      const worn = Object.entries(m.wear || {}).filter(([id]) => Computer.part(id)).sort((a, b) => b[1] - a[1])[0];
      const stop = ex.off ? ex.rows.find((r) => r.ok === 'no') : null;
      const origin = m.origin === 'built' ? tr('Built by you') : m.origin === 'parents' ? tr('From your parents') : tr('Bought');
      html += '<div class="tCard pcMain">' +
        '<div class="pcHead"><canvas class="pcThumb"></canvas><div class="pcTitle"><b>' + esc(this.machineName(m)) + '</b>' +
        '<div class="hint small">' + esc(origin) + ' · ' +
          esc(age < 1 ? tr('less than a year with you') : tr('{n} years with you', { n: fmtNum(Math.floor(age)) })) + '</div></div></div>' +
        (stop ? '<p class="note warm">' + esc(tr('It does not start: {why}', { why: tr(stop.why, Why.params(stop.params)) })) + '</p>' : '') +
        Computer.broken(m).map((id) => '<div class="tRow pcBroken"><span>' + esc(tr('Broken: {part}', { part: this.partName(id) })) + '</span>' +
          '<button type="button" class="ghost small" data-shop="' + esc(Computer.part(id).kind) + '">' + esc(tr('A new one')) + '</button></div>').join('') +
        this.bars(ex.perf, { why: true }) +
        '<p class="hint small">' + esc(tr('The line is what a developer needs in {y}. Tap a bar: why?', { y })) + '</p>' +
        (worn && worn[1] >= 0.25 ? '<div class="tRow"><span>' + esc(tr('Most worn: {part}', { part: this.partName(worn[0]) })) + '</span><b class="' + (worn[1] >= 0.6 ? 'down' : '') + '">' +
          esc(worn[1] >= 1 ? tr('broken') : this.pct(worn[1])) + '</b></div>' : '') +
        '</div>';
    }
    // the boxes waiting, the parcels on the way
    for (const b of c.boxes || []) {
      const names = b.machine ? [this.partName(b.machine)] : b.parts.map((id) => this.partName(id));
      html += '<div class="note warm pcBox"><span>📦 ' + esc(tr('A box is waiting: {what}', { what: names.slice(0, 3).join(', ') + (names.length > 3 ? ' …' : '') })) + '</span>' +
        '<button type="button" class="ghost small" data-box="' + esc(b.id) + '">' + esc(b.machine ? tr('Unpack') : tr('Assemble')) + '</button></div>';
    }
    for (const o of c.orders || []) {
      const days = Math.max(1, Math.ceil((o.arrives - S.hour) / 24));
      html += '<div class="tRow pcOrder"><span>🚚 ' + esc(o.machine ? this.partName(o.machine) : (o.parts.length === 1 ? tr('1 part') : tr('{n} parts', { n: o.parts.length }))) + '</span><b>' +
        esc(days === 1 ? tr('arrives tomorrow') : tr('arrives in {n} days', { n: days })) + '</b></div>';
    }
    html += '<div class="btnRow pcBtns">' +
      '<button type="button" class="ghost" data-go="shop">🛒 ' + esc(tr('Shop')) + '</button>' +
      '<button type="button" class="ghost" data-go="upgrade">🔧 ' + esc(tr('Upgrade')) + '</button>' +
      '<button type="button" class="ghost" data-go="build">🧰 ' + esc(tr('Build new')) + '</button>' +
      '<button type="button" class="ghost" data-go="sell">🪙 ' + esc(tr('Sell')) + '</button>' +
      '<button type="button" class="ghost" data-go="codex">📘 ' + esc(tr('Codex')) + '</button></div>';
    // the other machines
    const others = c.machines.filter((x) => x !== m);
    if (others.length) {
      html += '<h3>' + esc(tr('Other computers')) + '</h3>';
      for (const o of others) {
        const p = o.perf || Computer.perf(o);
        html += '<div class="tRow pcOther"><span>' + esc(this.machineName(o)) + '<small class="hint"> ' + esc(this.NUMS.map((n) => n.icon + ' ' + this.pct(p[n.id])).join('  ')) + '</small></span>' +
          '<span class="btnRow"><button type="button" class="ghost small" data-main="' + esc(o.id) + '">' + esc(tr('Use at home')) + '</button>' +
          '<button type="button" class="ghost small" data-sell-pc="' + esc(o.id) + '">' + esc(tr('Sell for {n}', { n: fmtMoney(Computer.machineResale(o)) })) + '</button></span></div>';
      }
    }
    // the desk
    const wp = Computer.workplace();
    html += '<h3>' + esc(tr('The desk')) + '</h3>' +
      '<button type="button" class="pcDeskBtn" data-go="desk" aria-label="' + esc(tr('Desk items in the shop')) + '"><canvas class="pcDesk"></canvas></button>' +
      '<div class="tCard pcWork"><div class="tRow"><span>' + trh('Comfort for your back and eyes ([[ergonomics]])') + '</span>' + this.stars(wp.stars.comfort) + '</div>' +
      '<div class="tRow"><span>' + esc(tr('Focus at the desk')) + '</span>' + this.stars(wp.stars.focus) + '</div></div>';
    if (wp.tip) {
      const it = Computer.item(wp.tip.item);
      const text = wp.tip.meter === 'back'
        ? tr('{item} would help your back most: {arrows} {meter} for {n}', { item: tr(it.name), arrows: wp.tip.gain >= 20 ? '▲▲' : '▲', meter: this.meterName('back'), n: fmtMoney(wp.tip.kr) })
        : tr('{item} would help your focus most, for {n}', { item: tr(it.name), n: fmtMoney(wp.tip.kr) });
      html += '<button type="button" class="tCard pcTip" data-tip="' + esc(wp.tip.slot) + '"><span class="pill">' + esc(tr('Best buy')) + '</span> ' + esc(text) + ' 🪙</button>';
    }
    // safety: the backup and the UPS
    const bk = { external: () => tr('Backup on an external drive'), nas: () => tr('Backup on a home server (NAS)'), cloud: () => tr('Backup in the cloud') }[c.backup];
    html += '<h3>' + esc(tr('Safety')) + '</h3><div class="tCard">' +
      '<div class="tRow"><span>💽 ' + esc(bk ? bk() : tr('No backup yet')) + '</span>' +
        (bk ? '<b class="up">✓</b>' : '<button type="button" class="ghost small" data-shop="backup">' + esc(tr('Shop')) + '</button>') + '</div>' +
      '<div class="tRow"><span>🔋 ' + esc(c.ups ? tr('A UPS keeps the PC on in a power cut') : tr('No UPS: a power cut turns the PC off')) + '</span>' +
        (c.ups ? '<b class="up">✓</b>' : '<button type="button" class="ghost small" data-shop="ups">' + esc(tr('Shop')) + '</button>') + '</div></div>';
    el.innerHTML = html;
    if (m) this.thumb(el.querySelector('.pcThumb'), m.parts.case || m.model || 'old-laptop-2006', 'shop');
    this.drawDesk(el.querySelector('.pcDesk'));
    el.querySelectorAll('[data-num]').forEach((b) => b.addEventListener('click', () => Why.open('part', { num: b.dataset.num })));
    el.querySelectorAll('[data-box]').forEach((b) => b.addEventListener('click', () => this.openBox(b.dataset.box)));
    el.querySelectorAll('[data-main]').forEach((b) => b.addEventListener('click', () => { Computer.setMain(b.dataset.main); this.render(el); }));
    el.querySelectorAll('[data-sell-pc]').forEach((b) => b.addEventListener('click', () => this.sellPc(b.dataset.sellPc)));
    el.querySelectorAll('[data-shop]').forEach((b) => b.addEventListener('click', () => Shop.open(b.dataset.shop)));
    el.querySelectorAll('[data-tip]').forEach((b) => b.addEventListener('click', () => Shop.open('desk:' + b.dataset.tip)));
    el.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => this.go(b.dataset.go)));
  },
  drawDesk(cv) {
    if (!cv || typeof DeskView === 'undefined' || typeof DeskView.draw !== 'function') return;
    const dpr = window.devicePixelRatio || 1;
    const w = cv.clientWidth || 380, h = cv.clientHeight || 200;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    try { DeskView.draw(ctx, { x: 0, y: 0, w, h }, S, 0); } catch (e) { console.error('DeskView.draw', e); }
  },
  go(what) {
    if (what === 'shop') Shop.open(null);
    else if (what === 'upgrade') Shop.open('upgrade');
    else if (what === 'build') Shop.open('build');
    else if (what === 'desk') Shop.open('desk');
    else if (what === 'codex') CodexUI.open();
    else if (what === 'sell') this.sellCard();
  },
  // a box: a ready machine is unpacked at once, parts go to the assembly
  openBox(id) {
    const box = (S.computer.boxes || []).find((b) => b.id === id);
    if (!box) return;
    if (box.machine) {
      const r = Computer.install(box.id);
      if (r && r.machine) HUD.banner('The new computer is on the desk.');
      if (Tabs.current === 'pc') Tabs.rerender();
      return;
    }
    AssemblyUI.open(id);
  },
  // selling a computer not in use, after a question (it cannot be undone)
  sellPc(id) {
    const m = S.computer.machines.find((x) => x.id === id);
    if (!m) return;
    const kr = Computer.machineResale(m);
    const params = { pc: this.machineName(m), n: fmtMoney(kr) };
    Cards.open({ icon: '🪙', title: 'Sell this computer?', params,
      text: '{pc} goes to a new owner for {n}. A used computer sells for much less than it cost.',
      choices: [
        { label: 'Sell for {n}', params, onPick: () => {
          const r = Computer.sellMachine(id);
          if (r.ok) HUD.banner('Sold: {item}, for {n}.', { item: params.pc, n: fmtMoney(r.kr) });
          else HUD.banner(r.why || 'Not at home');
          if (Tabs.current === 'pc') Tabs.rerender();
        } },
        { label: 'Keep it', primary: true, onPick() {} }] });
  },
  // selling the spare parts (the ones taken out of a machine)
  sellCard() {
    const spares = S.computer.spares || [];
    const y = Computer.year();
    const choices = [...new Set(spares)].slice(0, 3).map((id) => ({
      label: 'Sell the {part} for {n}', params: { part: this.partName(id), n: fmtMoney(Computer.resale(id, y, 0)) },
      onPick: () => {
        const kr = Computer.sell(id);
        if (kr) HUD.banner('Sold for {n}.', { n: fmtMoney(kr) });
        if (Tabs.current === 'pc') Tabs.rerender();
      }
    }));
    choices.push({ label: 'Keep them', primary: true, onPick() {} });
    Cards.open({ icon: '🪙', title: 'Sell old parts',
      text: spares.length ? 'Parts you took out of a computer wait here. A used part sells for less than it cost.' : 'No spare parts yet. A part you replace waits here, to keep or to sell.',
      choices: spares.length ? choices : [{ label: 'OK', primary: true, onPick() {} }] });
  },
  refresh(el) { if (S && this.key() !== this.drawn) this.render(el); },

  // ---------- Why? for a number (and a part) ----------

  why(arg) {
    const a = arg || {};
    if (a.id) return this.whyPart(a.id);
    const m = a.machine ? S.computer.machines.find((x) => x.id === a.machine) : Computer.main();
    if (!m) return null;
    const n = this.NUMS.find((x) => x.id === a.num) || this.NUMS[0];
    const ex = Computer.explain(m);
    const v = ex.perf[n.id] || 0;
    const need = Computer.need();
    const y = this.year();
    const r = Computer.resolve(m);
    const rows = [];
    const by = ex.by[n.id];
    if (by) rows.push({ text: 'Held back most by: {what}', params: { what: this.partName(by) } });
    const spec = (p) => ({ text: '{part}: {spec}', params: { part: p.name, spec: this.specs(p) } });
    if (n.id === 'build' && r.cpu) rows.push(spec(r.cpu));
    if (n.id === 'multi') {
      rows.push({ text: 'Memory: {have} GB, the year needs about {need} GB', params: { have: r.ram.reduce((s, x) => s + x.gb, 0), need: Math.round(need.ramGB) } });
    }
    if (n.id === 'load' && r.storage.length) rows.push(spec(r.storage[0]));
    if (n.id === 'gfx') rows.push(r.gpu ? spec(r.gpu) : { text: 'No graphics card: the processor draws the picture', params: {} });
    if (n.id === 'quiet' && r.cooler) rows.push(spec(r.cooler));
    const mine = { multi: ['ram'], quiet: ['psu', 'cooler', 'fans'], load: ['storage'], build: ['cpu', 'cooler'], gfx: ['gpu'] }[n.id];
    for (const i of ex.rows) {
      if (i.ok === 'no' || !i.why || mine.indexOf(i.slot) < 0 || rows.some((x) => x.text === i.why)) continue;
      rows.push({ text: i.why, params: i.params });
    }
    const verdict = v >= 1.2 ? 'More than enough for this year.' : v >= 0.95 ? 'Enough for this year.'
      : v >= 0.6 ? 'A little slow for this year: you wait now and then.' : 'Too slow for this year: the waiting costs Focus and Calm.';
    const big = '<b>' + Glossary.esc(this.pct(v)) + '</b> <span class="of">' + Glossary.esc(tr('of what {y} needs', { y })) + '</span>';
    const kind = by && Computer.part(by) ? Computer.part(by).kind : n.kind;
    return { icon: n.icon, title: this.numName(n.id), desc: this.numDesc(n.id), big, rows, note: verdict,
      fix: v < 1.2 ? { label: 'Find a better part in the shop', run: () => Shop.open(kind) } : null };
  },
  whyPart(id) {
    const p = Computer.part(id);
    if (!p) return null;
    const rows = [{ text: '{part}: {spec}', params: { part: p.name, spec: this.specs(p) } }];
    if (p.forecast) rows.push({ text: 'An invented model of the future (forecast).', params: {} });
    return { icon: '🔧', title: this.kindName(p.kind), rows, fix: p.codex ? { label: 'Open its Codex card', run: () => CodexUI.open(p.codex) } : null };
  }
};

Tabs.register({
  id: 'pc', icon: '🛒', title: 'Purchases', order: 40,
  visible: () => !!S,
  render: (el) => PcTab.render(el),
  refresh: (el) => PcTab.refresh(el)
});
Why.register('part', (arg) => PcTab.why(arg));
window.addEventListener('keydown', (e) => PcTab.escKey(e), true);
Bus.on('lifeStart', () => { if (PcTab.screenOpen()) PcTab.closeScreen(); });
