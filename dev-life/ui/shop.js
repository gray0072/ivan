'use strict';

// Dev Life — ui/shop.js: the shop (spec/computer.md › The shop), a full screen in #screen: the year's parts by kind
// with their real model names and a translated plain line of their numbers, the price (a price spike marked with its
// reason), the fit mark against the computer being changed — ✓ fits / ⚠ fits with a condition / ✗ does not fit, with
// the reason from Computer.fits — and the effect ▲▼ on the five numbers and on Focus, Calm and Mood before buying;
// the sensible build in three budgets (Computer.recommend), ready PCs and laptops, the desk's items (with their
// effects on Back & Eyes, Mood, Focus …), the UPS and the backups. Parts go into a cart for the main computer (an
// upgrade) or for a new PC; ordering goes through Computer.order (the box arrives in a few days and waits for the
// assembly); desk items, a UPS and a backup are bought at once. The cart and the place are kept in S.ui.shop, so a
// reload comes back to them. Owner: session 4 · track C (PC building). Contract: spec/contracts.md › UI (#screen),
// The state › computer, desk; uses Computer.shop / price / spike / fits / perf / recommend / order / buyMachine /
// buyDesk / buyUps / buyBackup / deskShop / workplace.
//
//   Shop.open(filter)   filter: null (the last place), a part kind ('gpu'), 'upgrade' (the main computer), 'build'
//                       (a new PC: the recommended builds), 'ready', 'laptop', 'desk', 'desk:chair' or a desk slot
//                       ('keyboard': fx.open 'shop:keyboard'), 'ups', 'backup'
//   Shop.close() · Shop.isOpen() · Shop.render()

const Shop = {
  PART_CATS: ['cpu', 'board', 'ram', 'storage', 'gpu', 'psu', 'case', 'cooler', 'fans'],
  CAT_ICONS: { build: '🧰', cpu: '⚙️', board: '🔌', ram: '🧠', storage: '💾', gpu: '🎨', psu: '⚡', case: '🗄️', cooler: '❄️', fans: '🌀',
    ready: '🖥️', laptop: '💻', desk: '🪑', ups: '🔋', backup: '💽' },
  EXTRA_SLOTS: ['plant', 'shelf', 'whiteboard', 'panels', 'rug', 'decor', 'mic'],
  LIST_KINDS: ['ram', 'storage', 'fans'],
  // the build's gaps a new PC has while its cart fills: not a reason to call a part unfit
  MISSING: ['Needs a power supply', 'Needs a CPU', 'Needs a motherboard', 'Needs memory (RAM)', 'Needs a drive to start from', 'Needs a case',
    'No picture: this CPU has no built-in graphics, add a graphics card', 'Needs a CPU cooler: this CPU comes without one'],

  catName(id) {
    const f = { build: () => tr('Recommended'), ready: () => tr('Ready PCs'), laptop: () => tr('Laptops'), desk: () => tr('Desk'),
      ups: () => tr('UPS'), backup: () => tr('Backups') }[id];
    if (f) return f();
    return ({ cpu: () => tr('Processors'), board: () => tr('Motherboards'), ram: () => tr('Memory'), storage: () => tr('Drives'),
      gpu: () => tr('Graphics cards'), psu: () => tr('Power supplies'), case: () => tr('Cases'), cooler: () => tr('Coolers'), fans: () => tr('Fans') })[id]();
  },
  // why a price is up now (data/parts.js PRICE_SPIKES ids)
  spikeWhy(id) {
    const f = {
      'thai-floods': () => tr('Floods in Thailand closed the hard disk factories.'),
      'dram-fire': () => tr('A fire at a memory factory made memory dearer.'),
      'dram-2017': () => tr('Phones take most of the memory chips: memory is dear.'),
      'mining-2017': () => tr('People buy graphics cards to mine crypto.'),
      'shortage-gpu': () => tr('Too few chips and crypto mining: graphics cards are scarce.'),
      'shortage-chips': () => tr('Too few chips in the world: many parts are late and dearer.'),
      'ai-memory': () => tr('AI data centres buy most of the memory chips.'),
      'ai-flash': () => tr('AI data centres buy most of the flash chips.'),
      'ai-gpu': () => tr('AI work makes graphics cards dearer.'),
      'ai-gpu-2031': () => tr('A new AI rush makes cards and memory dearer (forecast).')
    }[id];
    return f ? f() : tr('Prices are up this year.');
  },

  // ---------- the state of the screen (S.ui.shop) ----------

  st() {
    // CONTRACT: S.ui.shop = { cat, target: 'main' | 'new', cart: [ids], slot } (the contract lists S.ui.shop, not its shape)
    if (!S.ui.shop || typeof S.ui.shop !== 'object') S.ui.shop = { cat: 'build', target: 'new', cart: [], slot: null };
    const s = S.ui.shop;
    if (!Array.isArray(s.cart)) s.cart = [];
    return s;
  },
  isOpen() { return PcTab.screenOpen() && PcTab.screenEl().classList.contains('pcShop'); },

  open(filter) {
    if (!S) return;
    const s = this.st();
    const main = Computer.main();
    const f = filter === undefined ? null : filter;
    if (f === 'upgrade') { s.target = 'main'; s.cat = this.weakKind(main); }
    else if (f === 'build') { s.target = 'new'; s.cat = 'build'; }
    else if (f && String(f).indexOf('desk') === 0) { s.cat = 'desk'; s.slot = String(f).split(':')[1] || null; }
    else if (f && (Computer.DESK_SLOTS.indexOf(f) >= 0 || this.EXTRA_SLOTS.indexOf(f) >= 0)) { s.cat = 'desk'; s.slot = f; }
    else if (f && (this.PART_CATS.indexOf(f) >= 0 || ['ready', 'laptop', 'ups', 'backup'].indexOf(f) >= 0)) {
      s.cat = f;
      if (this.PART_CATS.indexOf(f) >= 0 && !s.cart.length) s.target = this.canUpgrade(main) ? 'main' : 'new';
    }
    if (s.target === 'main' && !this.canUpgrade(main)) s.target = 'new';
    S.ui.screen = 'shop';
    this.render();
  },
  close() { PcTab.closeScreen(); },
  // the kind that holds the main computer back most (Upgrade opens there)
  weakKind(m) {
    if (!m) return 'cpu';
    const ex = Computer.explain(m);
    let worst = null;
    for (const n of PcTab.NUMS) if (!worst || (ex.perf[n.id] || 0) < (ex.perf[worst.id] || 0)) worst = n;
    const by = worst && ex.by[worst.id] && Computer.part(ex.by[worst.id]);
    const kind = by ? by.kind : worst ? worst.kind : 'cpu';
    return this.PART_CATS.indexOf(kind) >= 0 ? kind : 'ram';
  },
  // a machine that takes new parts: a desktop, or a laptop with upgradable slots
  canUpgrade(m) {
    if (!m) return false;
    const def = Computer.machineDef(m.model);
    return !def || !def.upgradable || def.upgradable.length > 0;
  },

  // ---------- the build being changed: the main computer or the new PC, with the cart's parts in ----------

  baseBuild() {
    const s = this.st();
    const main = Computer.main();
    if (s.target === 'main' && main) {
      const b = JSON.parse(JSON.stringify({ id: main.id, model: main.model, kind: main.kind, parts: main.parts, wear: {} }));
      // a broken part is as good as gone: the new one takes its place (the old one goes to the bin)
      const dead = Computer.broken(main);
      for (const k of Object.keys(b.parts)) {
        if (Array.isArray(b.parts[k])) b.parts[k] = b.parts[k].filter((id) => dead.indexOf(id) < 0);
        else if (dead.indexOf(b.parts[k]) >= 0) b.parts[k] = null;
      }
      return this.withCart(b, s.cart);
    }
    return this.withCart({ cpu: null, board: null, ram: [], storage: [], gpu: null, psu: null, case: null, cooler: null, fans: [] }, s.cart);
  },
  slots(b) { return b.parts ? b.parts : b; },
  withCart(b, cart) {
    const m = this.slots(b);
    const ramIn = cart.filter((id) => (Computer.part(id) || {}).kind === 'ram');
    if (ramIn.length) m.ram = [];
    for (const id of cart) {
      const p = Computer.part(id);
      if (!p || Computer.SLOTS.indexOf(p.kind) < 0) continue;
      if (this.LIST_KINDS.indexOf(p.kind) >= 0) m[p.kind] = [].concat(m[p.kind] || [], [id]);
      else m[p.kind] = id;
    }
    return b;
  },
  // how a part goes in: two memory sticks replace the old ones (dual channel); a drive or a fan is added
  fitOpts(p) { return p.kind === 'ram' ? { replace: 'all', count: 2 } : {}; },
  count(p) { return p.kind === 'ram' ? 2 : 1; },
  fit(build, p) {
    const s = this.st();
    const r = Computer.fits(build, p.id, this.fitOpts(p));
    if (s.target !== 'new') return r;
    const issues = r.issues.filter((i) => this.MISSING.indexOf(i.why) < 0);
    const rank = { yes: 0, cond: 1, no: 2 };
    let ok = 'yes';
    for (const i of issues) if (rank[i.ok] > rank[ok]) ok = i.ok;
    const worst = issues.filter((i) => i.ok === ok)[0] || null;
    return { ok, why: worst ? worst.why : null, params: worst ? worst.params : {}, issues };
  },
  // the main computer with the part put in (for the ▲▼ effects), fit or not
  swapped(main, p) {
    const b = JSON.parse(JSON.stringify({ id: main.id, model: main.model, kind: main.kind, parts: main.parts, wear: main.wear || {} }));
    if (this.LIST_KINDS.indexOf(p.kind) >= 0) b.parts[p.kind] = p.kind === 'ram' ? [p.id, p.id] : [].concat(b.parts[p.kind] || [], [p.id]);
    else b.parts[p.kind] = p.id;
    return b;
  },

  // ---------- the screen ----------

  // the list's scroll survives a redraw of the same place (a purchase, the cart, a sale, the Codex and back), so a buy
  // far down the list does not jump to the top; another category, slot or target starts at the top
  viewKey() { const s = this.st(); return s.cat + '|' + (s.slot || '') + '|' + s.target; },
  scrollNow() {
    const list = this.isOpen() ? PcTab.screenEl().querySelector('.shList') : null;
    return list && this.drawnView === this.viewKey() ? list.scrollTop : 0;
  },

  render() {
    const s = this.st();
    const esc = Glossary.esc;
    const y = PcTab.year();
    const main = Computer.main();
    const back = this.back;
    this.back = null;
    const top = this.isOpen() ? this.scrollNow() : back && back.view === this.viewKey() ? back.top : 0;
    const cats = ['desk', 'build', 'ready', 'laptop'].concat(this.PART_CATS, ['ups', 'backup']);   // the desk, the advice and the whole machines first
    const tgt = this.canUpgrade(main)
      ? '<div class="seg shFor" role="group"><button type="button" data-target="main" aria-pressed="' + (s.target === 'main') + '">' + esc(tr('For: {pc}', { pc: PcTab.machineName(main) })) + '</button>' +
        '<button type="button" data-target="new" aria-pressed="' + (s.target === 'new') + '">' + esc(tr('For: a new PC')) + '</button></div>'
      : '<p class="hint small">' + esc(tr('Your computer takes no new parts: a new PC is built from them.')) + '</p>';
    const html = '<div class="scrHead"><h2>🛒 ' + esc(tr('Shop')) + ' · ' + y + '</h2><span class="scrMoney">🪙 ' + esc(fmtMoney(S.money.cash)) + '</span>' +
      '<button type="button" class="x" data-close aria-label="' + esc(tr('Close')) + '">×</button></div>' +
      '<nav class="shCats">' + cats.map((c) => '<button type="button" class="chip" data-cat="' + c + '" aria-pressed="' + (s.cat === c) + '">' +
        this.CAT_ICONS[c] + ' ' + esc(this.catName(c)) + '</button>').join('') + '</nav>' +
      (this.PART_CATS.indexOf(s.cat) >= 0 || s.cat === 'build' ? '<div class="shTarget">' + tgt + '</div>' : '') +
      '<div class="scrBody shList">' + this.body() + '</div>' + this.cartHtml();
    const el = PcTab.screen('pcShop', html);
    el.querySelector('[data-close]').addEventListener('click', () => this.close());
    el.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => { s.cat = b.dataset.cat; s.slot = null; this.render(); }));
    el.querySelectorAll('[data-target]').forEach((b) => b.addEventListener('click', () => {
      if (s.target === b.dataset.target) return;
      s.target = b.dataset.target;
      s.cart = [];
      this.render();
    }));
    el.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => this.add(b.dataset.add)));
    el.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => this.remove(b.dataset.del)));
    el.querySelectorAll('[data-rec]').forEach((b) => b.addEventListener('click', () => this.takeBuild(b.dataset.rec, b.dataset.now === '1')));
    el.querySelectorAll('[data-machine]').forEach((b) => b.addEventListener('click', () => this.buyMachine(b.dataset.machine)));
    el.querySelectorAll('[data-desk]').forEach((b) => b.addEventListener('click', () => this.buyDesk(b.dataset.desk)));
    el.querySelectorAll('[data-sell-desk]').forEach((b) => b.addEventListener('click', () => this.sellDesk(b.dataset.sellDesk)));
    el.querySelectorAll('[data-safe]').forEach((b) => b.addEventListener('click', () => this.buySafe(b.dataset.safe)));
    el.querySelectorAll('[data-slot]').forEach((b) => b.addEventListener('click', () => { s.slot = b.dataset.slot || null; this.render(); }));
    el.querySelectorAll('[data-codex]').forEach((b) => b.addEventListener('click', () => {
      const keep = { view: this.viewKey(), top: this.scrollNow() };
      CodexUI.open(b.dataset.codex, { back: () => { this.back = keep; this.render(); } });
    }));
    const order = el.querySelector('[data-order]');
    if (order) order.addEventListener('click', () => this.order());
    const clear = el.querySelector('[data-clear]');
    if (clear) clear.addEventListener('click', () => { s.cart = []; this.render(); });
    el.querySelectorAll('canvas[data-pic]').forEach((cv) => PcTab.thumb(cv, cv.dataset.pic, 'shop'));
    const act = el.querySelector('.shCats [aria-pressed="true"]');
    if (act && act.scrollIntoView) act.scrollIntoView({ block: 'nearest', inline: 'center' });
    this.drawnView = this.viewKey();
    const list = el.querySelector('.shList');
    if (list && top) list.scrollTop = top;
  },
  body() {
    const s = this.st();
    if (s.cat === 'build') return this.builds();
    if (s.cat === 'ready' || s.cat === 'laptop') return this.machines(s.cat);
    if (s.cat === 'desk') return this.desk();
    if (s.cat === 'ups' || s.cat === 'backup') return this.safety(s.cat);
    return this.parts(s.cat);
  },
  intro(text, params) { return '<p class="hint shIntro">' + trh(text, params) + '</p>'; },

  // the year's parts of a kind
  parts(kind) {
    const s = this.st();
    const esc = Glossary.esc;
    const y = Computer.year();
    const main = Computer.main();
    const build = this.baseBuild();
    const list = Computer.shop(kind, y);
    if (!list.length) return this.intro('Nothing of this kind in the shop this year.');
    const before = main ? Computer.perf(main, y) : null;
    const spike = this.spikeOf(kind, y);
    const intro = {
      cpu: () => this.intro('The {cpu} does the thinking. More cores and more GHz build code faster. It must match the board\'s {socket}.',
        { cpu: PcTab.term('cpu', tr('processor (CPU)')), socket: PcTab.term('socket', tr('socket')) }),
      board: () => this.intro('The {board} connects every part. Its socket picks the processor, its slots pick the memory.', { board: PcTab.term(['motherboard', 'board'], tr('motherboard')) }),
      ram: () => this.intro('{ram} holds what is open right now. Sold here in pairs: two sticks work faster together ({dual}).',
        { ram: PcTab.term('ram', tr('Memory (RAM)')), dual: PcTab.term('dual-channel', tr('dual channel')) }),
      storage: () => this.intro('A drive keeps your files. A hard disk ({hdd}) is big and slow; a flash drive ({ssd}) starts the computer in seconds.',
        { hdd: PcTab.term('hdd', 'HDD'), ssd: PcTab.term('ssd', 'SSD') }),
      gpu: () => this.intro('The {gpu} draws the picture: games, more monitors, and later AI. It needs power cables of its own.', { gpu: PcTab.term('gpu', tr('graphics card (GPU)')) }),
      psu: () => this.intro('The {psu} feeds every part. Take a little more {watt} than the build needs.', { psu: PcTab.term('psu', tr('power supply (PSU)')), watt: PcTab.term('watt', tr('watts')) }),
      case: () => this.intro('The case holds it all: the board, the card\'s length and the cooler\'s height must fit.'),
      cooler: () => this.intro('A {cooler} carries the heat away from the processor. A bigger one is quieter.', { cooler: PcTab.term('cooler', tr('cooler')) }),
      fans: () => this.intro('More fans move more air: cooler parts, and quieter when they turn slowly.')
    }[kind];
    let html = intro ? intro() : '';
    const dead = s.target === 'main' && main ? Computer.broken(main).filter((id) => Computer.part(id).kind === kind) : [];
    for (const id of dead) html += '<p class="note warm">' + esc(tr('Broken: {part}. A new one takes its place, and the old one goes to the bin.', { part: PcTab.partName(id) })) + '</p>';
    if (spike) html += '<p class="note warm shSpikeNote">▲ ' + esc(tr('Prices up {n} %: {why}', { n: Math.round((spike.x - 1) * 100), why: this.spikeWhy(spike.id) })) + '</p>';
    for (const p of list) {
      const f = this.fit(build, p);
      const inCart = s.cart.filter((id) => id === p.id).length;
      const price = Computer.price(p.id, y);
      const fitTxt = f.ok === 'yes' ? '✓ ' + esc(tr('Fits')) + (f.why ? ' · ' + esc(tr(f.why, Why.params(f.params))) : '')
        : f.ok === 'cond' ? '⚠ ' + esc(tr('Fits, but: {why}', { why: tr(f.why, Why.params(f.params)) }))
          : '✗ ' + esc(tr('Does not fit: {why}', { why: tr(f.why, Why.params(f.params)) }));
      const after = main && before ? Computer.perf(this.swapped(main, p), y) : null;
      const fx = after ? PcTab.deltas(before, after) + PcTab.meterFx(before, after) : '';
      const n = this.count(p);
      html += '<div class="shRow fit-' + f.ok + (inCart ? ' inCart' : '') + '">' +
        '<canvas class="shPic" data-pic="' + esc(p.id) + '"></canvas>' +
        '<div class="shMain"><div class="shName">' + esc(p.name) + (p.forecast ? ' <span class="pill">' + esc(tr('forecast')) + '</span>' : '') + '</div>' +
          '<div class="shSpec">' + esc(PcTab.specs(p)) + '</div>' +
          '<div class="shFit ' + f.ok + '">' + fitTxt + '</div>' +
          (fx ? '<div class="fx shFx"><span class="hint small">' + esc(tr('vs your PC:')) + '</span> ' + fx + '</div>' : '') + '</div>' +
        '<div class="shBuy"><b>🪙 ' + esc(fmtMoney(price * n)) + '</b>' + (n > 1 ? '<small class="hint">' + esc(tr('{n} sticks', { n })) + '</small>' : '') +
          (inCart ? '<button type="button" class="ghost small" data-del="' + esc(p.id) + '">' + esc(tr('Remove')) + '</button>'
            : '<button type="button" class="ghost small" data-add="' + esc(p.id) + '"' + (f.ok === 'no' ? ' disabled' : '') + '>' + esc(tr('Add')) + '</button>') +
          (p.codex ? '<button type="button" class="link small" data-codex="' + esc(p.codex) + '">' + esc(tr('What is it?')) + '</button>' : '') + '</div>' +
        '</div>';
    }
    return html;
  },
  // the spike on a kind now, the biggest one (data/parts.js PRICE_SPIKES)
  spikeOf(kind, y) {
    const ym = (t, end) => { const [a, b] = t.split('-').map(Number); return a + ((b || 1) - (end ? 0 : 1)) / 12; };
    let best = null;
    for (const sp of PRICE_SPIKES) {
      if (sp.kinds.indexOf(kind) < 0 || y < ym(sp.from) || y > ym(sp.to, true)) continue;
      const x = Computer.spike(kind, y, sp.type || null);
      if (x > 1.04 && (!best || x > best.x)) best = { id: sp.id, x };
    }
    return best;
  },

  // the sensible builds for three budgets
  builds() {
    const esc = Glossary.esc;
    const y = Computer.year();
    const main = Computer.main();
    const before = main ? Computer.perf(main, y) : null;
    let html = this.intro('Three sensible builds for this year: every part is chosen so they fit together. Put one in the cart and change what you like.');
    for (const b of ['budget', 'mid', 'high']) {
      const r = Computer.recommend(y, b);
      if (!r) continue;
      const ids = [];
      for (const k of Object.keys(r.parts)) for (const id of [].concat(r.parts[k] || [])) if (id) ids.push(id);
      const name = { budget: () => tr('Thrifty build'), mid: () => tr('Sensible build'), high: () => tr('Strong build') }[b]();
      const rows = Object.keys(r.parts).filter((k) => r.parts[k] && [].concat(r.parts[k]).length).map((k) => {
        const l = [].concat(r.parts[k]);
        return '<div class="tRow"><span class="hint small">' + esc(PcTab.kindName(k)) + '</span><span>' + esc((l.length > 1 ? l.length + ' × ' : '') + Computer.part(l[0]).name) + '</span></div>';
      }).join('');
      html += '<div class="tCard shBuild"><div class="shBuildHead"><canvas class="shPic" data-pic="' + esc(r.parts.case || '') + '"></canvas>' +
        '<div><b>' + esc(name) + '</b><div class="shPrice">🪙 ' + esc(fmtMoney(r.price)) + '</div></div></div>' +
        PcTab.bars(r.perf, { before }) + (before ? '<p class="hint small">' + esc(tr('The pale bar is your PC now.')) + '</p>' : '') +
        '<details><summary>' + esc(tr('The parts')) + '</summary>' + rows + '</details>' +
        '<div class="btnRow"><button type="button" class="ghost" data-rec="' + b + '">' + esc(tr('Put it in the cart')) + '</button>' +
        '<button type="button" class="primary" data-rec="' + b + '" data-now="1"' + (r.price > S.money.cash ? ' disabled' : '') + '>' + esc(tr('Order it all')) + '</button></div></div>';
    }
    return html;
  },
  takeBuild(budget, now) {
    const s = this.st();
    const r = Computer.recommend(Computer.year(), budget);
    if (!r) return;
    const ids = [];
    for (const k of Object.keys(r.parts)) for (const id of [].concat(r.parts[k] || [])) if (id) ids.push(id);
    s.target = 'new';
    s.cart = ids;
    if (now) this.order();
    else { s.cat = 'cpu'; this.render(); }
  },

  // ready PCs and laptops: one price, no assembly
  machines(kind) {
    const esc = Glossary.esc;
    const y = Computer.year();
    const main = Computer.main();
    const before = main ? Computer.perf(main, y) : null;
    const list = MACHINES.filter((m) => (kind === 'ready' ? m.kind === 'ready' || m.kind === 'desktop' : m.kind === 'laptop' || m.kind === 'mac') && Computer.inShop(m.id, y))
      .sort((a, b) => Computer.price(a.id, y) - Computer.price(b.id, y));
    let html = this.intro(kind === 'ready' ? 'A ready PC: one price, no assembly, a little dearer than the same parts.' : 'A laptop goes with you: to a café, a trip or the office. Most cannot take new parts.');
    if (!list.length) return html + this.intro('Nothing of this kind in the shop this year.');
    for (const m of list) {
      const price = Computer.price(m.id, y);
      const perf = Computer.perf(m, y);
      const fx = before ? PcTab.deltas(before, perf) + PcTab.meterFx(before, perf) : '';
      html += '<div class="shRow fit-yes"><canvas class="shPic" data-pic="' + esc(m.id) + '"></canvas>' +
        '<div class="shMain"><div class="shName">' + esc(m.model || tr(m.name)) + (m.forecast ? ' <span class="pill">' + esc(tr('forecast')) + '</span>' : '') + '</div>' +
        '<div class="shSpec">' + esc(tr(m.name)) + (m.parts.cpu ? ' · ' + esc(PcTab.specs(Computer.part(m.parts.cpu))) : '') + '</div>' +
        (fx ? '<div class="fx shFx"><span class="hint small">' + esc(tr('vs your PC:')) + '</span> ' + fx + '</div>' : '') + '</div>' +
        '<div class="shBuy"><b>🪙 ' + esc(fmtMoney(price)) + '</b><button type="button" class="ghost small" data-machine="' + esc(m.id) + '"' + (price > S.money.cash ? ' disabled' : '') + '>' +
        esc(tr('Buy')) + '</button></div></div>';
    }
    return html;
  },
  buyMachine(id) {
    const r = Computer.buyMachine(id);
    this.after(r);
  },

  // the desk's items by slot, with what they do against the one there now
  desk() {
    const s = this.st();
    const esc = Glossary.esc;
    const y = Computer.year();
    const slots = Computer.DESK_SLOTS.concat(['extras']);
    let html = '<nav class="shSlots">' + ['', ...slots].map((sl) => '<button type="button" class="chip" data-slot="' + sl + '" aria-pressed="' + ((s.slot || '') === sl) + '">' +
      esc(sl ? PcTab.deskSlotName(sl) : tr('All')) + '</button>').join('') + '</nav>';
    const wp = Computer.workplace(y);
    if (wp.tip && !s.slot) {
      const it = Computer.item(wp.tip.item);
      html += '<p class="note warm">💡 ' + esc(tr('Best value now: {item}, for {n}', { item: tr(it.name), n: fmtMoney(wp.tip.kr) })) + '</p>';
    }
    html += this.intro('Your desk works on you every hour you sit there: a good chair is the best value for your back ([[posture]]).');
    const show = s.slot ? (s.slot === 'extras' ? this.EXTRA_SLOTS : [s.slot]) : Computer.DESK_SLOTS.concat(this.EXTRA_SLOTS);
    for (const slot of show) {
      const list = Computer.deskShop(slot, y);
      if (!list.length) continue;
      const extra = Computer.DESK_SLOTS.indexOf(slot) < 0;
      const cur = extra ? null : Computer.item(S.desk.items[slot]);
      html += '<h3>' + esc(extra ? tr('Plants and decor') : PcTab.deskSlotName(slot)) + (cur ? ' <small class="hint">' + esc(tr('now: {item}', { item: tr(cur.name) })) + '</small>' : '') + '</h3>';
      for (const d of list) {
        const have = extra ? (S.desk.extras || []).indexOf(d.id) >= 0 : S.desk.items[slot] === d.id;
        const stored = !have && (S.desk.stored || []).indexOf(d.id) >= 0;
        const price = Computer.price(d.id, y);
        const fx = PcTab.deskFx(d, cur);
        const sell = (have && extra) || stored
          ? '<button type="button" class="ghost small" data-sell-desk="' + esc(d.id) + '">' + esc(tr('Sell for {n}', { n: fmtMoney(Computer.deskResale(d.id)) })) + '</button>' : '';
        html += '<div class="shRow' + (have ? ' have' : '') + '"><canvas class="shPic" data-pic="' + esc(d.id) + '"></canvas>' +
          '<div class="shMain"><div class="shName">' + esc(tr(d.name)) + (d.forecast ? ' <span class="pill">' + esc(tr('forecast')) + '</span>' : '') + '</div>' +
          (d.model ? '<div class="shSpec">' + esc(d.model) + '</div>' : '') +
          (stored ? '<div class="hint small">' + esc(tr('Yours: kept at home')) + '</div>' : '') +
          (fx ? '<div class="fx shFx">' + fx + '</div>' : '<div class="hint small">' + esc(tr('No change for you')) + '</div>') + '</div>' +
          '<div class="shBuy">' + (stored ? '' : '<b>🪙 ' + esc(fmtMoney(price)) + '</b>') +
          (have ? '<span class="pill">' + esc(tr('You have it')) + '</span>'
            : stored ? '<button type="button" class="ghost small" data-desk="' + esc(d.id) + '">' + esc(tr('Put it back')) + '</button>'
              : '<button type="button" class="ghost small" data-desk="' + esc(d.id) + '"' + (price > S.money.cash ? ' disabled' : '') + '>' + esc(tr('Buy')) + '</button>') +
          sell + '</div></div>';
      }
    }
    return html;
  },
  buyDesk(id) {
    const back = (S.desk.stored || []).indexOf(id) >= 0;
    const r = Computer.buyDesk(id);
    if (r.ok) HUD.banner(back ? 'Back on your desk: {item}.' : 'Bought: {item}. It is on your desk now.', { item: PcTab.partName(id) });
    else HUD.banner(r.why || 'Not enough money');
    this.render();
  },
  sellDesk(id) {
    const r = Computer.sellDesk(id);
    if (r.ok) HUD.banner('Sold: {item}, for {n}.', { item: PcTab.partName(id), n: fmtMoney(r.kr) });
    else HUD.banner(r.why || 'Not at home');
    this.render();
  },

  // a UPS and the backups: bought at once
  safety(kind) {
    const esc = Glossary.esc;
    const y = Computer.year();
    const list = Computer.shop(kind, y);
    let html = kind === 'ups' ? this.intro('A UPS is a battery between the wall and the PC: a power cut does not lose your work.')
      : this.intro('A backup is a second copy of your files. A dying disk is then just a bad day, not a lost year.');
    if (!list.length) return html + this.intro('Nothing of this kind in the shop this year.');
    const have = kind === 'ups' ? S.computer.ups : S.computer.backup;
    for (const p of list) {
      const cloud = p.type === 'cloud';
      const price = cloud ? Math.round(Computer.curve(p.monthly, y)) : Computer.price(p.id, y);
      const mine = kind === 'ups' ? have : have === p.type;
      html += '<div class="shRow' + (mine ? ' have' : '') + '"><canvas class="shPic" data-pic="' + esc(p.id) + '"></canvas>' +
        '<div class="shMain"><div class="shName">' + esc(p.name) + '</div><div class="shSpec">' + esc(PcTab.specs(p)) + '</div></div>' +
        '<div class="shBuy"><b>🪙 ' + esc(fmtMoney(price)) + (cloud ? ' <small>' + esc(tr('a month')) + '</small>' : '') + '</b>' +
        (mine ? '<span class="pill">' + esc(tr('You have it')) + '</span>'
          : '<button type="button" class="ghost small" data-safe="' + esc(p.id) + '"' + (!cloud && price > S.money.cash ? ' disabled' : '') + '>' + esc(tr('Buy')) + '</button>') + '</div></div>';
    }
    return html;
  },
  buySafe(id) {
    const p = Computer.part(id);
    const r = p.kind === 'ups' ? Computer.buyUps(id) : Computer.buyBackup(id);
    if (r.ok) HUD.banner('Bought: {item}.', { item: p.name });
    else HUD.banner(r.why || 'Not enough money');
    this.render();
  },

  // ---------- the cart ----------

  add(id) {
    const s = this.st();
    const p = Computer.part(id);
    if (!p) return;
    // one part per single slot: a new CPU takes the old one's place in the cart; memory comes in pairs and replaces
    if (this.LIST_KINDS.indexOf(p.kind) < 0) s.cart = s.cart.filter((x) => (Computer.part(x) || {}).kind !== p.kind);
    if (p.kind === 'ram') s.cart = s.cart.filter((x) => (Computer.part(x) || {}).kind !== 'ram');
    for (let i = 0; i < this.count(p); i++) s.cart.push(id);
    this.render();
  },
  remove(id) {
    const s = this.st();
    s.cart = s.cart.filter((x) => x !== id);
    this.render();
  },
  cartTotal() { const y = Computer.year(); return this.st().cart.reduce((a, id) => a + Computer.price(id, y), 0); },
  cartHtml() {
    const s = this.st();
    const esc = Glossary.esc;
    if (!s.cart.length) return '';
    const total = this.cartTotal();
    const build = this.baseBuild();
    const c = Computer.check(build);
    const stop = c.issues.find((i) => i.ok === 'no');
    const state = c.ok === 'no' ? '<span class="shFit no">✗ ' + esc(tr(stop.why, Why.params(stop.params))) + '</span>'
      : c.ok === 'cond' ? '<span class="shFit cond">⚠ ' + esc(tr('Works, but: {why}', { why: tr(c.issues.find((i) => i.ok === 'cond').why, Why.params(c.issues.find((i) => i.ok === 'cond').params)) })) + '</span>'
        : '<span class="shFit yes">✓ ' + esc(tr('Everything fits')) + '</span>';
    return '<div class="shCart"><div class="shCartInfo"><b>🛒 ' + esc(s.cart.length === 1 ? tr('1 part') : tr('{n} parts', { n: s.cart.length })) + ' · 🪙 ' + esc(fmtMoney(total)) + '</b>' +
      '<span class="hint small">' + esc(s.target === 'new' ? tr('For a new PC') : tr('For: {pc}', { pc: PcTab.machineName(Computer.main()) })) + '</span>' + state + '</div>' +
      '<div class="btnRow"><button type="button" class="ghost small" data-clear>' + esc(tr('Empty the cart')) + '</button>' +
      '<button type="button" class="primary" data-order' + (total > S.money.cash ? ' disabled' : '') + '>' + esc(total > S.money.cash ? tr('Not enough money') : tr('Order')) + '</button></div></div>';
  },
  order() {
    const s = this.st();
    if (!s.cart.length) return;
    const main = Computer.main();
    const r = Computer.order(s.cart.slice(), { for: s.target === 'main' && main ? main.id : 'new' });
    if (r.ok) s.cart = [];
    this.after(r);
  },
  after(r) {
    if (r && r.ok) HUD.banner(r.days === 1 ? 'Ordered: the box arrives tomorrow.' : 'Ordered: the box arrives in {n} days.', { n: r.days });
    else HUD.banner((r && r.why) || 'Not enough money');
    this.render();
  }
};
