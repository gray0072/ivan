'use strict';

// Dev Life — sim/computer.js: the computers and the desk (spec/computer.md): the compatibility rules of a build (socket,
// memory kind and slots, M.2 and SATA, the power supply's watts and cables, the case's board size, graphics card
// length, cooler height and radiator, the cooler's bracket and TDP), the POST result of a first boot, the five
// performance numbers against the year's need (data/parts.js TYPICAL_PC), the sensible build for a budget, prices by
// year with the spikes, used parts and resale, orders and deliveries, installing parts, wear and breakdowns (seeded
// through Rng), mining, backups and the UPS, the desk items' effects and the workplace's score. Reasons and hints
// are English keys with params (the `computer` sections of the language tables translate them; ui/ calls tr()).
// Pure functions take explicit inputs (a machine or a slot map, a year) and run in Node; the ones that change the
// life work on S. Owner: session 3 · track B (computer sim and parts). Contract: spec/contracts.md › The state ›
// computer, desk; Data formats (PARTS, MACHINES, TYPICAL_PC, PRICE_SPIKES, DESK_ITEMS); Effects › mods.
//
// The API (y = a fractional year like 2016.2, default the current hour's; a "build" = a machine of S, a MACHINES
// entry or a slot map { cpu, board, ram: [ids], storage: [ids], gpu, psu, case, cooler, fans: [ids], screen }):
//   lookups   Computer.part(id) · machineDef(id) · item(id) · year(hour) · need(y) → TYPICAL_PC for y
//   prices    price(id, y) (parts, machines, desk items; spikes in) · basePrice(id, y) · spike(kind, y, type) ·
//             inShop(id, y) · shop(kind, y) · usedPrice(id, y) · resale(id, y, wear) · shortage(y)
//   fit       check(build) → { ok: 'yes'|'cond'|'no', post, issues: [{ ok, slot, part, why, params, post }] } ·
//             fits(build, partId, opts) → { ok, why, params, issues } · draw(build) → W · psuNeed(build) → W
//   numbers   perf(build, y) → { build, multi, load, gfx, quiet } · explain(build, y) → { perf, by, rows, off } ·
//             recommend(y, 'budget'|'mid'|'high', { with: partId }) → { parts, price, perf, ok, issues }
//   the life  refresh() · main() · hour() · day() · month() · order(ids, opts) · buyMachine(id) · deliver() ·
//             install(boxId, target, opts) · sell(partId, machineId) · setMain(id) · mine(on) · buyBackup(id) ·
//             buyUps(id) · repair(machine, partId) · breakPart(machine, partId) (a breakdown now; tests, recipes) ·
//             learnFit(skill) (sim/skills.js) · age(machine) · partAge(id, y) · oldLaptop(hour) · broken(machine) → [part ids] · portable(machine) · machineResale(machine, y) ·
//             sellMachine(id) → { ok, kr } (not the one in use) · loseLaptop() → bool (fx loses: the main laptop)
//   the desk  deskShop(slot, y) · buyDesk(id) · useDesk(id) (a stored one back, free) · sellDesk(id) → { ok, kr } ·
//             deskResale(id) · deskEnsure() · deskBreak(slot) → id | null (fx deskBroke: to the bin) · deskGive(id)
//             (fx gets: paid by the card) · deskMods(hour) · pcMods() · mods(hour) · workplace(y)
// A broken part (wear 1) stays in its machine until it is replaced or repaired: the shop and the assembly treat it as
// gone, and the part that takes its place sends it to the bin (never to the spares); a broken part that stops the main
// computer with nothing ordered for it is repaired after PC_BROKEN_REPAIR_DAYS (never stuck without a PC).
// Hooks: sim/clock.js calls Computer.hour() every hour (parcels), Computer.day() at 00:00 (wear, breakdowns, the
// numbers), Computer.month() on the 1st (mining); sim/meters.js sums deskMods() and pcMods(); sim/skills.js asks learnFit().

const Computer = (() => {
  const SLOT = { cpu: 'cpu', board: 'board', ram: 'ram', storage: 'storage', gpu: 'gpu', psu: 'psu', case: 'case', cooler: 'cooler', fans: 'fans', screen: 'screen' };
  const LIST_SLOTS = ['ram', 'storage', 'fans'];
  const DESK_SLOTS = ['desk', 'chair', 'monitor', 'arm', 'keyboard', 'mouse', 'lamp', 'headphones', 'webcam'];
  const TIER_RANK = { budget: 0, mid: 1, high: 2 };
  const FORM_RANK = { itx: 1, matx: 2, atx: 3 };
  const RANK = { yes: 0, cond: 1, no: 2 };
  const HOUR_YEAR = 24 * 365.25;

  let P = null, M = null, D = null;
  function index() {
    if (P) return;
    P = new Map(); M = new Map(); D = new Map();
    for (const p of PARTS) P.set(p.id, p);
    for (const m of MACHINES) M.set(m.id, m);
    for (const d of DESK_ITEMS) D.set(d.id, d);
  }
  const part = (id) => { index(); return (id && P.get(id)) || null; };
  const machineDef = (id) => { index(); return (id && M.get(id)) || null; };
  const item = (id) => { index(); return (id && D.get(id)) || null; };
  const entry = (id) => part(id) || machineDef(id) || item(id);
  const ids = (v) => [].concat(v === undefined || v === null ? [] : v);

  // ── time ──
  function year(hour) {
    const h = hour !== undefined ? hour : (typeof S !== 'undefined' && S ? S.hour : 0);
    return typeof Cal !== 'undefined' && Cal.yearF ? Cal.yearF(h) : 2010 + h / HOUR_YEAR;
  }
  const yOf = (y) => (y === undefined || y === null ? year() : y);
  const ymF = (s, end) => { const [a, b] = s.split('-').map(Number); return a + ((b || 1) - (end ? 0 : 1)) / 12; };

  // a curve [[year, value], …]: linear between the years, held before the first and after the last
  function curve(list, y) {
    if (!list || !list.length) return 0;
    if (y <= list[0][0]) return list[0][1];
    for (let i = 1; i < list.length; i++) {
      if (y <= list[i][0]) { const [a, va] = list[i - 1], [b, vb] = list[i]; return va + (vb - va) * (y - a) / (b - a); }
    }
    return list[list.length - 1][1];
  }

  // the year's need, interpolated between the years of TYPICAL_PC
  let NEED_YEARS = null;
  function need(y) {
    if (!NEED_YEARS) NEED_YEARS = Object.keys(TYPICAL_PC).map(Number);
    const lo = Math.min(...NEED_YEARS), hi = Math.max(...NEED_YEARS);
    const yy = Math.max(lo, Math.min(hi, yOf(y)));
    const a = Math.floor(yy), b = Math.min(hi, a + 1), t = yy - a;
    const A = TYPICAL_PC[a], B = TYPICAL_PC[b];
    const out = {};
    for (const k of Object.keys(A)) out[k] = typeof A[k] === 'number' ? A[k] + (B[k] - A[k]) * t : A[k];
    return out;
  }

  // ── prices ──
  // the product of the spikes on a kind at y (a storage spike may name 'hdd' or 'ssd')
  function spike(kind, y, type) {
    let x = 1;
    const yy = yOf(y);
    for (const s of PRICE_SPIKES) {
      if (!s.kinds.includes(kind)) continue;
      if (s.type && s.type !== type) continue;
      const a = ymF(s.from), b = ymF(s.to, true);
      if (yy < a || yy > b) continue;
      const r = (s.ramp || 0) / 12;
      const f = r > 0 ? Math.min(1, (yy - a) / r, (b - yy) / r) : 1;
      x *= 1 + (s.x - 1) * Math.max(0, f);
    }
    return x;
  }
  const spikeType = (p) => (p.kind === 'storage' ? (p.type === 'hdd' ? 'hdd' : 'ssd') : null);
  function shortage(y) {
    const yy = yOf(y);
    return PRICE_SPIKES.some((s) => s.shortage && yy >= ymF(s.from) && yy <= ymF(s.to, true));
  }
  function basePrice(id, y) {
    const e = entry(id);
    if (!e || e.machine) return 0;
    return curve(e.price, yOf(y));
  }
  // the shop's price at y: the base curve × the spikes, rounded to 10
  function price(id, y) {
    const e = entry(id);
    if (!e || e.machine) return 0;
    const yy = yOf(y);
    const p = part(id);
    const kind = p ? p.kind : machineDef(id) ? e.kind : 'desk';
    return Math.round(curve(e.price, yy) * spike(kind, yy, p ? spikeType(p) : null) / 10) * 10;
  }
  function inShop(id, y) {
    const e = entry(id);
    if (!e || e.machine) return false;
    const yi = Math.floor(yOf(y));
    return e.from <= yi && (e.to === null || e.to === undefined || yi <= e.to);
  }
  function shop(kind, y) {
    const yy = yOf(y);
    return PARTS.filter((p) => p.kind === kind && inShop(p.id, yy)).sort((a, b) => price(a.id, yy) - price(b.id, yy));
  }
  // what a used part brings: its price now (or its last shop price) × the age curve × the wear
  function resale(id, y, wear) {
    const p = part(id);
    if (!p || p.machine) return 0;
    const yy = yOf(y);
    const age = Math.max(0, yy - p.from);
    const now = inShop(id, yy) ? price(id, yy) : Math.round(curve(p.price, Math.min(yy, p.to + 1)));
    const f = Math.max(PC_RESALE.min, PC_RESALE.first * Math.pow(PC_RESALE.perYear, Math.max(0, age - 1)));
    return Math.max(0, Math.round(now * f * (1 - (wear || 0) * PC_RESALE.wear) / 10) * 10);
  }
  // a used part in the shop (from PC_USED_FROM, a year after its release): null when there is none
  function usedPrice(id, y) {
    const yy = yOf(y);
    const p = part(id);
    if (!p || p.machine || yy < PC_USED_FROM || yy < p.from + 1) return null;
    return Math.round(resale(id, yy, 0.2) * PC_RESALE.used / 10) * 10;
  }

  // ── builds ──
  const isMachine = (b) => !!(b && b.parts && typeof b.parts === 'object');
  const slotMap = (b) => (isMachine(b) ? b.parts : b || {});
  const wearOf = (b) => (isMachine(b) && b.wear) || {};
  function defOf(b) {
    if (!isMachine(b)) return null;
    if (b.upgradable && b.price) return b;           // a MACHINES entry itself
    return machineDef(b.model);
  }
  // the parts of a build as entries; broken parts (wear 1) and unknown ids are left out and listed
  function resolve(b) {
    const m = slotMap(b), w = wearOf(b);
    const r = { cpu: null, board: null, ram: [], storage: [], gpu: null, psu: null, case: null, cooler: null, fans: [], screen: null, broken: [], unknown: [] };
    for (const slot of Object.keys(SLOT)) {
      for (const id of ids(m[slot])) {
        const p = part(id);
        if (!p) { r.unknown.push(id); continue; }
        if (w[id] >= 1) { r.broken.push(id); continue; }
        if (LIST_SLOTS.includes(slot)) r[slot].push(p); else r[slot] = p;
      }
    }
    r.def = defOf(b);
    r.laptop = !!(r.board && r.board.form === 'laptop');
    return r;
  }
  const resolved = (b) => (b && b.broken && b.unknown ? b : resolve(b));
  // the watts a build draws under load
  function draw(b) {
    const r = resolved(b);
    return Math.round((r.cpu ? r.cpu.tdp * PC_CPU_LOAD : 0) + (r.gpu ? r.gpu.watts : 0) + PC_DRAW_BASE_W);
  }
  // the safe size of its power supply, rounded up to 50 W
  const psuNeed = (b) => Math.ceil(draw(b) * PC_PSU_HEADROOM / 50) * 50;
  const UP = (s) => String(s).toUpperCase();

  // where each M.2 drive sits: the fastest drives get the fastest slots
  function m2Plan(r) {
    const slots = (r.board && r.board.m2 ? r.board.m2.slice() : []).sort((a, b) => b - a);
    const drives = r.storage.filter((d) => d.form === 'm2').sort((a, b) => b.speed - a.speed);
    return drives.map((d, i) => ({ d, gen: i < slots.length ? slots[i] : null }));
  }
  // a drive's speed in this build (an old SATA port or a slower M.2 slot holds it back)
  function driveSpeed(d, r, plan) {
    if (d.form === 'm2') {
      const s = (plan || m2Plan(r)).find((x) => x.d === d);
      if (!s || s.gen === null) return 0;
      return d.type === 'nvme' ? Math.min(d.speed, PC_SLOT_SPEED[s.gen] || d.speed) : Math.min(d.speed, PC_SATA_SPEED[3]);
    }
    if (d.type === 'hdd' || d.form === 'blade' || d.form === 'soldered') return d.speed;
    const sata = r.board ? r.board.sata : 3;
    return Math.min(d.speed, PC_SATA_SPEED[sata] !== undefined ? PC_SATA_SPEED[sata] : d.speed);
  }
  function postOf(kind) { return { cpu: 'CPU', board: 'CPU', cooler: 'CPU', ram: 'DRAM', gpu: 'VGA', storage: 'BOOT' }[kind] || null; }

  // every rule of a build; the worst one decides. post: the board's debug light of the first "no" (CPU, DRAM, VGA,
  // BOOT; null = no power at all)
  function check(b) {
    const r = resolve(b);
    const issues = [];
    const add = (ok, slot, p, why, params, post) => issues.push({ ok, slot, part: p ? p.id : null, why, params: params || {}, post: post || null });
    for (const id of r.unknown) add('no', null, null, 'Unknown part', { id });
    // a broken part stops the PC, unless the build does without it (built-in graphics, another drive, a case fan)
    for (const id of r.broken) {
      const k = part(id).kind;
      const spare = (k === 'gpu' && r.cpu && r.cpu.igpu) || (k === 'storage' && r.storage.length) || k === 'fans' || k === 'case';
      add(spare ? 'cond' : 'no', k, part(id), 'Broken: needs a replacement', { part: id }, spare ? null : postOf(k));
    }
    const { cpu, board, gpu, psu, cooler } = r;
    const kase = r.case;

    if (!psu && !r.laptop) add('no', 'psu', null, 'Needs a power supply', {}, null);
    if (!cpu) add('no', 'cpu', null, 'Needs a CPU', {}, 'CPU');
    if (!board) add('no', 'board', null, 'Needs a motherboard', {}, 'CPU');
    if (!r.ram.length) add('no', 'ram', null, 'Needs memory (RAM)', {}, 'DRAM');
    if (!r.storage.length) add('no', 'storage', null, 'Needs a drive to start from', {}, 'BOOT');
    if (!kase && !r.laptop) add('no', 'case', null, 'Needs a case', {});

    if (cpu && board) {
      if (cpu.socket !== board.socket) add('no', 'cpu', cpu, 'This CPU needs socket {need}; the board has {have}', { need: cpu.socket, have: board.socket }, 'CPU');
      else if (board.gens && board.gens.length && !board.gens.includes(cpu.gen)) {
        if ((board.biosGens || []).includes(cpu.gen)) add('cond', 'board', board, 'Needs a BIOS update for this CPU', {}, 'CPU');
        else add('no', 'cpu', cpu, 'The board does not support this CPU generation', {}, 'CPU');
      }
    }
    if (board && r.ram.length) {
      let sticks = 0, gb = 0;
      for (const s of r.ram) {
        gb += s.gb;
        if (s.ram !== board.ram) { add('no', 'ram', s, '{need} memory: the board takes {have}', { need: UP(s.ram), have: UP(board.ram) }, 'DRAM'); continue; }
        if (s.form === 'soldered') { if (board.ramSlots > 0) add('no', 'ram', s, 'This memory is soldered to another board', {}, 'DRAM'); continue; }
        sticks++;
        if (board.form === 'laptop' && s.form === 'dimm') add('no', 'ram', s, 'Desktop memory does not fit a laptop', {}, 'DRAM');
        if (board.form !== 'laptop' && s.form !== 'dimm') add('no', 'ram', s, 'Laptop memory (SO-DIMM) does not fit a desktop board', {}, 'DRAM');
      }
      if (sticks > board.ramSlots) add('no', 'ram', null, board.ramSlots ? 'No free memory slot: the board has {n}' : 'Soldered to the board: this part cannot be changed', { n: board.ramSlots }, 'DRAM');
      if (gb > board.maxRamGB) add('no', 'ram', null, 'Too much memory: the board takes at most {n} GB', { n: board.maxRamGB }, 'DRAM');
      if (sticks === 1 && board.ramSlots >= 2 && r.ram[0].form === 'dimm') add('yes', 'ram', r.ram[0], 'One stick runs in single channel: two are faster', {});
      if (new Set(r.ram.map((s) => s.id)).size > 1 && sticks > 1) add('yes', 'ram', null, "Mixed memory sticks run at the slowest one's speed", {});
    }
    if (board && r.storage.length) {
      const plan = m2Plan(r);
      const bays = board.bays || null;
      const used = {};
      let sata = 0;
      for (const d of r.storage) {
        if (d.form === 'm2') {
          const s = plan.find((x) => x.d === d);
          if (!s || s.gen === null) add('no', 'storage', d, 'No free M.2 slot', {}, 'BOOT');
          else if (d.type === 'nvme' && d.pcie > s.gen) add('yes', 'storage', d, 'Runs slower: the M.2 slot is PCIe {have}, the drive is PCIe {need}', { have: s.gen, need: d.pcie });
          continue;
        }
        if (bays) {
          used[d.form] = (used[d.form] || 0) + 1;
          if (!bays[d.form] || used[d.form] > bays[d.form]) add('no', 'storage', d, r.laptop ? 'This drive does not fit a laptop' : 'This drive does not fit here', {}, 'BOOT');
          continue;
        }
        if (d.form === 'blade' || d.form === 'soldered') { add('no', 'storage', d, 'This drive does not fit here', {}, 'BOOT'); continue; }
        sata++;
        if (d.type === 'sata-ssd' && board.sata < 3) add('yes', 'storage', d, "Runs slower: the board's SATA is older", {});
      }
      if (sata > PC_SATA_PORTS) add('no', 'storage', null, 'No free SATA port', {}, 'BOOT');
    }
    if (gpu) {
      if (gpu.machine && !r.laptop && !r.def) add('no', 'gpu', gpu, 'This part does not fit a desktop', {}, 'VGA');
      if (!gpu.machine && r.laptop) add('no', 'gpu', gpu, 'This part does not fit a laptop', {}, 'VGA');
      if (!r.laptop && board && !board.pcie16 && !gpu.machine) add('no', 'gpu', gpu, 'No PCIe x16 slot for a graphics card', {}, 'VGA');
      if (kase && gpu.lengthMm > kase.gpuMaxMm) add('no', 'gpu', gpu, 'The graphics card is {need} mm long; the case fits {have} mm', { need: gpu.lengthMm, have: kase.gpuMaxMm }, 'VGA');
    } else if (cpu && !cpu.igpu && !r.laptop) add('no', 'gpu', null, 'No picture: this CPU has no built-in graphics, add a graphics card', {}, 'VGA');
    if (psu) {
      const d = draw(r);
      if (psu.watts < d) add('cond', 'psu', psu, 'Needs a bigger power supply: about {need} W, this one gives {have} W', { need: psuNeed(r), have: psu.watts });
      else if (psu.watts < d * PC_PSU_HEADROOM) add('yes', 'psu', psu, 'Little headroom: a power supply of {need} W would be safer', { need: psuNeed(r) });
      if (gpu && gpu.power.length) {
        const hpwr = !!(psu.connectors && psu.connectors.hpwr);
        const hp = gpu.power.includes('16pin');
        const cables = psu.connectors ? psu.connectors.pcie : 0;
        const needCables = gpu.power.filter((x) => x !== '16pin').length + (hp && !hpwr ? 2 : 0);
        if (needCables > cables) add('cond', 'psu', psu, 'Needs more PCIe power cables: {need}, the power supply has {have}', { need: needCables, have: cables });
        else if (hp && !hpwr) add('yes', 'psu', psu, "Uses the 16-pin adapter from the graphics card's box", {});
      }
    }
    if (kase && board && FORM_RANK[board.form] > FORM_RANK[kase.form]) add('no', 'case', kase, 'The board ({need}) does not fit this case ({have})', { need: UP(board.form), have: UP(kase.form) });
    if (cooler) {
      if (cpu && !cooler.sockets.includes(cpu.socket)) add('no', 'cooler', cooler, 'The cooler has no bracket for socket {need}', { need: cpu.socket }, 'CPU');
      if (kase && cooler.liquid) {
        if (!kase.radMm) add('no', 'cooler', cooler, 'No radiator place in this case', {});
        else if (cooler.liquid > kase.radMm) add('no', 'cooler', cooler, 'The radiator ({need} mm) does not fit this case (up to {have} mm)', { need: cooler.liquid, have: kase.radMm });
      } else if (kase && cooler.heightMm > kase.coolerMaxMm) add('no', 'cooler', cooler, 'The cooler is {need} mm tall; the case fits {have} mm', { need: cooler.heightMm, have: kase.coolerMaxMm });
      if (cpu && cooler.tdp < cpu.tdp) add('cond', 'cooler', cooler, 'The cooler is too weak for this CPU: it will run hot and loud', {});
    } else if (cpu && !cpu.box && !r.laptop && !cpu.machine) add('no', 'cooler', null, 'Needs a CPU cooler: this CPU comes without one', {}, 'CPU');
    if (r.fans.length > PC_FANS_MAX) add('no', 'fans', null, 'No room for more fans', {});

    let ok = 'yes';
    for (const i of issues) if (RANK[i.ok] > RANK[ok]) ok = i.ok;
    const first = issues.find((i) => i.ok === 'no');
    return { ok, post: first ? first.post : null, issues };
  }

  // would this part fit into the build? opts: { replace: an id to take out | 'all' (all of its slot), count: how many }
  // → the issues the part brings (the build's old ones left out), the worst deciding
  function fits(b, partId, opts) {
    const o = opts || {};
    const p = part(partId);
    if (!p) return { ok: 'no', why: 'Unknown part', params: { id: partId }, issues: [] };
    const slot = SLOT[p.kind];
    if (!slot) return { ok: 'yes', why: null, params: {}, issues: [] };   // a UPS, a backup: anything goes
    const def = defOf(b);
    if (def && def.upgradable && !def.upgradable.includes(slot)) {
      const soldered = slot === 'ram' || slot === 'storage';
      return { ok: 'no', why: soldered ? 'Soldered to the board: this part cannot be changed' : 'This part cannot be changed in this machine', params: {}, issues: [] };
    }
    const before = check(b);
    const m = JSON.parse(JSON.stringify(slotMap(b)));
    if (LIST_SLOTS.includes(slot)) {
      let list = ids(m[slot]);
      if (o.replace === 'all') list = [];
      else if (o.replace) { const i = list.indexOf(o.replace); if (i >= 0) list.splice(i, 1); }
      for (let i = 0; i < (o.count || 1); i++) list.push(partId);
      m[slot] = list;
    } else m[slot] = partId;
    const after = check(isMachine(b) ? Object.assign({}, b, { parts: m, wear: {} }) : m);
    const old = new Set(before.issues.map((i) => i.why + '|' + i.slot));
    const fresh = after.issues.filter((i) => !old.has(i.why + '|' + i.slot) || i.part === partId);
    let ok = 'yes';
    for (const i of fresh) if (RANK[i.ok] > RANK[ok]) ok = i.ok;
    const worst = fresh.filter((i) => i.ok === ok)[0] || null;
    return { ok, why: worst ? worst.why : null, params: worst ? worst.params : {}, issues: fresh };
  }

  // ── the five numbers (1 = the year's need; quiet is absolute: 1 = quiet enough) ──
  const cap = (x) => Math.round(Math.max(0, Math.min(PC_PERF_CAP, x)) * 100) / 100;
  // → { perf, by: { number: the part id that limits it }, rows: the check's issues, off: true when it does not start }
  function explain(b, y) {
    const yy = yOf(y);
    const n = need(yy);
    const r = resolve(b);
    const c = check(b);
    if (c.ok === 'no') return { perf: { build: 0, multi: 0, load: 0, gfx: 0, quiet: 0 }, by: {}, rows: c.issues, off: true };
    const by = {};
    const plan = m2Plan(r);
    let disk = 0, sys = r.storage[0];
    for (const d of r.storage) { const s = driveSpeed(d, r, plan); if (s > disk) { disk = s; sys = d; } }
    const diskR = disk / n.disk;
    // build speed: the CPU, a little the drive; a cooler too weak throttles
    const cool = r.cooler ? r.cooler.tdp : r.cpu.tdp;
    const hot = !r.laptop && cool < r.cpu.tdp;
    const cpuR = r.cpu.score / n.cpu;
    const build = cpuR * (1 - PC_BUILD_DISK + PC_BUILD_DISK * Math.min(1, diskR)) * (hot ? PC_HOT_THROTTLE : 1);
    by.build = hot ? r.cooler.id : diskR < 1 && diskR < cpuR ? sys.id : r.cpu.id;
    // multitasking: the memory's size, dual channel, its speed
    const gb = r.ram.reduce((a, s) => a + s.gb, 0);
    const mhz = Math.min(...r.ram.map((s) => s.mhz));
    const dual = r.ram.length >= 2 || r.ram.some((s) => s.form !== 'dimm' && s.form !== 'sodimm');
    const multi = (gb / n.ramGB) * (dual ? 1 : PC_SINGLE_CHANNEL) * Math.pow(Math.max(0.5, Math.min(1.5, mhz / n.ramMhz)), PC_RAM_SPEED_EXP);
    by.multi = r.ram[0].id;
    // load speed: the system drive (the fastest one)
    const load = Math.pow(diskR, PC_LOAD_EXP);
    by.load = sys.id;
    // graphics: the card, or the CPU's built-in graphics; memory (VRAM) below the year's need holds it back
    let score, vram;
    if (r.gpu) { score = r.gpu.score; vram = r.gpu.vramGB; by.gfx = r.gpu.id; }
    else { score = r.cpu.igpu || 0; vram = r.board.ram === 'unified' ? gb * PC_UNIFIED_VRAM : PC_IGPU_VRAM_GB; by.gfx = r.cpu.id; }
    const gfx = (score / n.gpu) * Math.pow(Math.min(1, vram / n.vramGB), 0.5);
    // quiet & cool: a machine bought whole has its own number; a built PC's comes from its cooler, case, fans, PSU, GPU
    let quiet;
    if (r.def && r.def.quiet !== undefined && r.def.kind !== 'ready') { quiet = r.def.quiet; by.quiet = null; }
    else {
      const Q = PC_QUIET;
      const head = Math.max(0, Math.min(1, (Math.max(0.5, Math.min(2, cool / r.cpu.tdp)) - 0.5) / 1.5)) * (r.cooler ? 1 : Q.box);
      const fanQ = r.fans.length ? r.fans.reduce((a, f) => a + f.quiet, 0) / r.fans.length : 0.6;
      const air = Math.min(1, ((r.case ? r.case.fans : 0) + r.fans.length) / Q.fansFull) * (0.7 + 0.3 * fanQ);
      const eff = PC_PSU_EFFICIENCY[r.psu.rating] || 0.8;
      const psuPart = Math.min(1, Math.max(0, Math.min(1, 1.4 - draw(r) / r.psu.watts)) * eff / 0.9);
      const gpuPart = 1 - Math.min(Q.gpuMax, (r.gpu ? r.gpu.watts : 0) / Q.gpuW);
      quiet = (Q.base + Q.cooler * head + Q.case * (r.case ? r.case.quiet : 0) + Q.air * air + Q.psu * psuPart) * gpuPart;
      const weak = [[head, r.cooler ? r.cooler.id : r.cpu.id], [r.case ? r.case.quiet : 1, r.case ? r.case.id : null],
        [air, r.case ? r.case.id : null], [psuPart, r.psu.id], [gpuPart * gpuPart, r.gpu ? r.gpu.id : null]];
      weak.sort((a, b2) => a[0] - b2[0]);
      by.quiet = weak[0][1];
    }
    return { perf: { build: cap(build), multi: cap(multi), load: cap(load), gfx: cap(gfx), quiet: cap(quiet) }, by, rows: c.issues, off: false };
  }
  const perf = (b, y) => explain(b, y).perf;

  // ── the sensible build for a budget: the shop's "Recommended for my budget", the checker's builds, the ready PCs.
  // opts.with: a part the build must hold (the rest is chosen around it). → null when nothing fits
  const RAM_TARGET = { budget: 1.0, mid: 1.4, high: 2.0 };
  function recommend(y, budget, opts) {
    const o = opts || {};
    const yy = yOf(y), yi = Math.floor(yy);
    const n = need(yy);
    const forced = part(o.with);
    const fk = forced ? forced.kind : null;
    const tierOrder = { budget: ['budget', 'mid', 'high'], mid: ['mid', 'high', 'budget'], high: ['high', 'mid', 'budget'] }[budget] || ['mid', 'budget', 'high'];
    const prices = new Map();
    const pr = (p) => { if (!prices.has(p.id)) prices.set(p.id, price(p.id, yy)); return prices.get(p.id); };
    const avail = (kind, f) => PARTS.filter((p) => p.kind === kind && !p.machine && p.from <= yi && yi <= p.to && (!f || f(p)));
    const merit = (p) => p.score || p.speed || p.tdp || 0;
    // the part of the first tier that has one, chosen as a sensible buyer would: the cheapest, the best, the most for
    // the money (ratio), or the best of the cheaper half (value)
    function choose(list, how) {
      for (const t of tierOrder) {
        const l = list.filter((p) => p.tier === t).sort((a, b) => pr(a) - pr(b));
        if (!l.length) continue;
        if (how === 'cheap') return l[0];
        if (how === 'best') return l.slice().sort((a, b) => merit(b) - merit(a) || pr(a) - pr(b))[0];
        if (how === 'ratio') return l.slice().sort((a, b) => merit(b) / Math.max(1, pr(b)) - merit(a) / Math.max(1, pr(a)))[0];
        return l.slice(0, Math.ceil(l.length / 2)).sort((a, b) => merit(b) - merit(a) || pr(a) - pr(b))[0];
      }
      return null;
    }
    let cpus = fk === 'cpu' ? [forced] : avail('cpu');
    if (fk === 'cooler') cpus = cpus.filter((c) => forced.sockets.includes(c.socket));
    if (fk === 'board') cpus = cpus.filter((c) => c.socket === forced.socket && (!forced.gens.length || forced.gens.includes(c.gen) || forced.biosGens.includes(c.gen)));
    const ordered = [];
    for (const t of tierOrder) {
      // a cheap build: the most speed for the money; a mid one: speed weighed more than the price; a high one: speed
      const key = (c) => budget === 'budget' ? c.score / pr(c) : budget === 'mid' ? c.score / Math.sqrt(pr(c)) : c.score;
      ordered.push(...cpus.filter((c) => c.tier === t).sort((a, b) => key(b) - key(a)));
    }
    let best = null;
    for (const cpu of ordered.slice(0, 16)) {
      const res = around(cpu);
      if (res && res.ok !== 'no') return res;
      if (res && !best) best = res;
    }
    return best;

    function around(cpu) {
      const boards = fk === 'board' ? [forced] : avail('board', (b) => b.socket === cpu.socket &&
        (!b.gens.length || b.gens.includes(cpu.gen) || b.biosGens.includes(cpu.gen)) &&
        (fk !== 'ram' || (b.ram === forced.ram && forced.form === 'dimm')) &&
        (fk !== 'case' || FORM_RANK[b.form] <= FORM_RANK[forced.form]));
      if (!boards.length) return null;
      const native = boards.filter((b) => !b.gens.length || b.gens.includes(cpu.gen));
      const board = fk === 'board' ? forced : choose(native.length ? native : boards, budget === 'high' ? 'value' : 'cheap');
      if (!board) return null;
      // memory: the cheapest way to the target size in two or four sticks
      const target = n.ramGB * RAM_TARGET[budget];
      const sticks = fk === 'ram' ? [forced] : avail('ram', (s) => s.ram === board.ram && s.form === 'dimm');
      let ram = null;
      for (const s of sticks) for (const count of [2, 4]) {
        if (count > board.ramSlots || s.gb * count > board.maxRamGB) continue;
        const cand = { s, count, gb: s.gb * count, cost: pr(s) * count, tierOk: fk === 'ram' || TIER_RANK[s.tier] <= TIER_RANK[budget] + 1 };
        cand.reach = cand.gb >= target;
        if (!ram || better(cand, ram)) ram = cand;
      }
      if (!ram) return null;
      // the system drive (an SSD once they are affordable) and, next to a small SSD, an HDD for the data
      const drives = avail('storage', (d) => d.form !== 'm2' || board.m2.length > 0);
      let sys;
      if (fk === 'storage') sys = forced;
      else {
        const ssd = drives.filter((d) => d.type !== 'hdd');
        sys = choose(ssd.length && (budget !== 'budget' || yi >= 2014) ? ssd : drives, budget === 'budget' ? (yi >= 2014 ? 'ratio' : 'cheap') : 'best');
      }
      if (!sys) return null;
      const storage = [sys];
      if (budget !== 'budget' && sys.type !== 'hdd' && sys.gb < 500 && fk !== 'storage') {
        const hdd = choose(drives.filter((d) => d.type === 'hdd' && d.form === '3.5'), 'cheap');
        if (hdd) storage.push(hdd);
      }
      // graphics: none on a cheap build whose CPU has good built-in graphics
      let gpu = null;
      if (fk === 'gpu') gpu = forced;
      else if (!(budget === 'budget' && cpu.igpu >= n.gpu * 0.5)) gpu = choose(avail('gpu'), budget === 'budget' ? 'cheap' : 'value');
      if (!gpu && !cpu.igpu) return null;
      // the cooler (the boxed one on a cheap build when there is one)
      let cooler = null;
      if (fk === 'cooler') cooler = forced;
      else if (!(cpu.box && budget === 'budget')) {
        const cs = avail('cooler', (c) => c.sockets.includes(cpu.socket) && c.tdp >= cpu.tdp);
        const air = cs.filter((c) => !c.liquid);
        cooler = choose(air.length ? air : cs, 'cheap');
        if (!cooler && !cpu.box) return null;
      }
      // the power supply: enough watts and cables, the cheapest of the tier
      const want = psuNeed({ cpu, gpu, ram: [], storage: [], broken: [], unknown: [] });
      const cablesOk = (p) => !gpu || !gpu.power.length ||
        p.connectors.pcie >= gpu.power.filter((x) => x !== '16pin').length + (gpu.power.includes('16pin') && !p.connectors.hpwr ? 2 : 0);
      let psu = fk === 'psu' ? forced : choose(avail('psu', (p) => p.watts >= want && cablesOk(p)), 'cheap');
      if (!psu) psu = avail('psu').sort((a, b) => b.watts - a.watts)[0];
      if (!psu) return null;
      // the case: the board's size, the card's length, the cooler's height or radiator
      const caseOk = (k) => FORM_RANK[board.form] <= FORM_RANK[k.form] && (!gpu || gpu.lengthMm <= k.gpuMaxMm) &&
        (!cooler || (cooler.liquid ? cooler.liquid <= k.radMm : cooler.heightMm <= k.coolerMaxMm));
      const kase = fk === 'case' ? forced : choose(avail('case', caseOk), 'cheap');
      if (!kase) return null;
      // two more fans in a case that comes with fewer
      const fans = [];
      if (fk === 'fans') fans.push(forced.id, forced.id);
      else if (budget !== 'budget' && kase.fans < 2) {
        const f = choose(avail('fans'), 'cheap');
        if (f) for (let i = kase.fans; i < 2; i++) fans.push(f.id);
      }
      const parts = { cpu: cpu.id, board: board.id, ram: Array(ram.count).fill(ram.s.id), storage: storage.map((d) => d.id), gpu: gpu ? gpu.id : null,
        psu: psu.id, case: kase.id, cooler: cooler ? cooler.id : null, fans };
      const c = check(parts);
      let total = 0;
      for (const slot of Object.keys(parts)) for (const id of ids(parts[slot])) total += price(id, yy);
      return { parts, price: total, perf: perf(parts, yy), ok: c.ok, issues: c.issues };
    }
    function better(a, b) {
      if (a.tierOk !== b.tierOk) return a.tierOk;
      if (a.reach !== b.reach) return a.reach;
      if (a.reach) return a.cost < b.cost || (a.cost === b.cost && a.gb > b.gb);
      return a.gb > b.gb || (a.gb === b.gb && a.cost < b.cost);
    }
  }

  // ── the life (S.computer, S.desk) ──
  function ensure() {
    const c = S.computer;
    if (!c.spares) c.spares = [];          // CONTRACT: S.computer.spares — parts taken out of a machine, kept to reuse or sell
    if (!c.orders) c.orders = [];
    if (!c.boxes) c.boxes = [];
    return c;
  }
  const emit = (type, data) => { if (typeof Bus !== 'undefined' && Bus.emit) Bus.emit(type, data); };
  const feed = (k, t, p) => { if (typeof Events !== 'undefined' && typeof Events.feed === 'function') Events.feed(k, t, p || {}); };
  const nextId = (prefix) => (typeof State !== 'undefined' && State.id ? State.id(prefix) : prefix + (S.nextId++));
  function spend(kr, line) {
    if (kr <= 0) return true;
    if (typeof Money !== 'undefined' && typeof Money.spend === 'function') return Money.spend(line, kr);
    if (S.money.cash < kr) return false;                       // until sim/money.js exists: the account directly
    S.money.cash -= kr;
    S.money.month.out[line] = (S.money.month.out[line] || 0) + kr;
    return true;
  }
  function earn(kr, line) {
    if (kr <= 0) return;
    if (typeof Money !== 'undefined' && typeof Money.add === 'function') { Money.add(line, kr); return; }
    S.money.cash += kr;
    S.money.month.in[line] = (S.money.month.in[line] || 0) + kr;
  }

  const main = () => S.computer.machines.find((m) => m.id === S.computer.main) || S.computer.machines[0] || null;
  // the cached numbers of every machine, for now
  function refresh() {
    const y = year();
    for (const m of S.computer.machines) m.perf = perf(m, y);
  }
  function setMain(id) { if (S.computer.machines.some((m) => m.id === id)) S.computer.main = id; }
  // years since the hero got the machine · years since a part came out
  const age = (m, hour) => Math.max(0, ((hour !== undefined ? hour : S.hour) - m.since) / HOUR_YEAR);
  const partAge = (id, y) => { const p = part(id); return p ? Math.max(0, yOf(y) - p.from) : 0; };

  // the old 2006 laptop of a new life (sim/state.js writes the same shape), its numbers for the hour
  function oldLaptop(hour) {
    const def = machineDef('old-laptop-2006');
    const m = { id: 'm1', model: def.id, kind: 'laptop', origin: 'parents', since: hour, built: false, parts: JSON.parse(JSON.stringify(def.parts)),
      wear: { 'hdd-travelstar-160': 0.55 }, perf: null };
    m.perf = perf(m, year(hour));
    return m;
  }

  // an order of parts (or of a ready machine: opts.machine): pays now, arrives in a few days (weeks in a shortage).
  // opts: { used, machine, for: a machine id | 'new', discount: 0..1 (a quiz) } → { ok, order, kr, days } | { ok: false, why }
  function order(partIds, opts) {
    const o = opts || {};
    const c = ensure();
    const y = year();
    let kr = 0;
    if (o.machine) {
      if (!inShop(o.machine, y)) return { ok: false, why: 'Not in the shop this year' };
      kr = price(o.machine, y);
    }
    for (const id of partIds || []) {
      if (o.used) { const u = usedPrice(id, y); if (u === null) return { ok: false, why: 'Not in the shop this year' }; kr += u; }
      else { if (!inShop(id, y)) return { ok: false, why: 'Not in the shop this year' }; kr += price(id, y); }
    }
    if (o.discount) kr = Math.round(kr * (1 - o.discount));
    if (!spend(kr, 'purchase')) return { ok: false, why: 'Not enough money', kr };
    const range = shortage(y) ? PC_DELIVERY_SHORTAGE_DAYS : PC_DELIVERY_DAYS;
    const days = Rng.int(range[0], range[1]);
    const ord = { id: nextId('o'), parts: (partIds || []).slice(), arrives: S.hour + days * 24, for: o.for || 'new', machine: o.machine || null, used: !!o.used };
    c.orders.push(ord);
    emit('purchase', { kind: o.machine ? 'machine' : 'parts', id: o.machine || (partIds || [])[0] || null, kr });
    return { ok: true, order: ord, kr, days };
  }
  const buyMachine = (id, opts) => order([], Object.assign({}, opts || {}, { machine: id }));

  // the parcels that arrived become boxes in the room (the assembly view opens them)
  function deliver() {
    const c = ensure();
    const due = c.orders.filter((o) => o.arrives <= S.hour);
    if (!due.length) return;
    c.orders = c.orders.filter((o) => o.arrives > S.hour);
    for (const o of due) {
      const box = { id: 'b' + o.id, parts: o.parts, for: o.for, machine: o.machine, used: o.used };
      c.boxes.push(box);
      emit('delivery', { box });
      feed('life', o.machine ? 'The new computer arrived' : 'The parts arrived', {});
    }
  }

  // a box's parts go into a machine (target: a machine id, 'new', default the box's `for`); what they replace goes
  // to the spares (opts.replace: { slot: [ids to take out] } for the list slots). A ready machine's box becomes a
  // machine. Emits boot. → { machine, boot: { ok, post } }
  function install(boxId, target, opts) {
    const o = opts || {};
    const c = ensure();
    const box = c.boxes.find((b) => b.id === boxId);
    if (!box) return null;
    c.boxes = c.boxes.filter((b) => b !== box);
    let m;
    if (box.machine) {
      const def = machineDef(box.machine);
      m = { id: nextId('m'), model: def.id, kind: def.kind === 'ready' ? 'desktop' : def.kind, origin: 'bought', since: S.hour, built: false,
        parts: JSON.parse(JSON.stringify(def.parts)), wear: {}, perf: null };
      c.machines.push(m);
    } else {
      const to = target || box.for;
      m = to && to !== 'new' ? c.machines.find((x) => x.id === to) : null;
      if (!m) {
        m = { id: nextId('m'), model: null, kind: 'desktop', origin: 'built', since: S.hour, built: true,
          parts: { cpu: null, board: null, ram: [], storage: [], gpu: null, psu: null, case: null, cooler: null, fans: [] }, wear: {}, perf: null };
        c.machines.push(m);
      }
      for (const id of box.parts) {
        const p = part(id);
        const slot = p && SLOT[p.kind];
        if (!slot) continue;
        if (LIST_SLOTS.includes(slot)) {
          // a broken part of the kind goes to the bin when a new one comes; what is replaced goes to the spares
          let list = ids(m.parts[slot]);
          const dead = list.filter((x) => isBroken(m, x));
          list = list.filter((x) => dead.indexOf(x) < 0);
          dead.forEach((x) => toBin(m, x));
          for (const x of (o.replace && o.replace[slot]) || []) { const i = list.indexOf(x); if (i >= 0) { list.splice(i, 1); c.spares.push(x); } }
          const b = part(m.parts.board);
          if (slot === 'ram' && b && b.ramSlots && list.length >= b.ramSlots) c.spares.push(...list.splice(0));
          list.push(id);
          m.parts[slot] = list;
        } else {
          const old = m.parts[slot];
          if (old && isBroken(m, old)) toBin(m, old);
          else if (old) c.spares.push(old);
          m.parts[slot] = id;
        }
        if (box.used) m.wear[id] = Math.max(m.wear[id] || 0, 0.2);
        else delete m.wear[id];
      }
      if (m.built && m.kind === 'desktop') S.flags.firstPc = true;
    }
    const k = check(m);
    const boot = { ok: k.ok !== 'no', post: k.post };
    m.perf = perf(m);
    const cur = main();
    if (boot.ok && (!cur || cur === m || cur.kind !== 'desktop' || m.perf.build >= (cur.perf ? cur.perf.build : 0))) S.computer.main = m.id;
    emit('boot', boot);
    return { machine: m, boot };
  }

  // the broken parts (wear 1) in a machine, and one going to the bin (its wear and its hour forgotten)
  const isBroken = (m, id) => ((m.wear || {})[id] || 0) >= 1;
  function broken(m) {
    if (!m) return [];
    return [...new Set(Object.values(m.parts || {}).flatMap(ids))].filter((id) => part(id) && isBroken(m, id));
  }
  function toBin(m, id) {
    delete m.wear[id];
    if (m.broke) delete m.broke[id];
  }
  // a laptop goes with the hero (a train, a café): a laptop, or a Mac that is a MacBook
  const portable = (m) => !!m && (m.kind === 'laptop' || (m.kind === 'mac' && /macbook/i.test(m.model || '')));
  // can this machine take a new part of the kind? (a soldered drive cannot: a repair shop fixes it instead)
  function replaceable(m, kind) {
    const def = defOf(m), slot = SLOT[kind];
    return !!slot && !(def && def.upgradable && !def.upgradable.includes(slot));
  }

  // what a whole used computer brings: a bought one by its model's price and age (its wear and the parts added to it
  // in), a built one by its parts' used prices; × PC_MACHINE_RESALE → kr
  function machineResale(m, y) {
    if (!m) return 0;
    const yy = yOf(y);
    const w = m.wear || {};
    const all = [...new Set(Object.values(m.parts || {}).flatMap(ids))].filter((id) => part(id));
    const used = (id) => ((w[id] || 0) >= 1 ? 0 : resale(id, yy, w[id] || 0));
    const def = m.model ? machineDef(m.model) : null;
    let kr = 0;
    if (def) {
      const own = new Set(Object.values(def.parts || {}).flatMap(ids));
      const now = inShop(def.id, yy) ? price(def.id, yy) : Math.round(curve(def.price, def.to === null || def.to === undefined ? yy : Math.min(yy, def.to + 1)));
      const f = Math.max(PC_RESALE.min, PC_RESALE.first * Math.pow(PC_RESALE.perYear, Math.max(0, yy - def.from - 1)));
      const mine = all.filter((id) => own.has(id));
      const wear = mine.length ? mine.reduce((a, id) => a + Math.min(1, w[id] || 0), 0) / mine.length : 0;
      kr = now * f * (1 - wear * PC_RESALE.wear) + all.filter((id) => !own.has(id)).reduce((a, id) => a + used(id), 0);
    } else kr = all.reduce((a, id) => a + used(id), 0);
    return Math.max(0, Math.round(kr * PC_MACHINE_RESALE / 10) * 10);
  }
  // a machine leaves the life: the main one passes to the best one left, its parcels become a new PC's
  function dropMachine(m) {
    const c = ensure();
    c.machines = c.machines.filter((x) => x !== m);
    if (c.mining && c.mining.machine === m.id) c.mining = null;
    for (const o of c.orders) if (o.for === m.id) o.for = 'new';
    for (const b of c.boxes) if (b.for === m.id) b.for = 'new';
    if (typeof S.ui === 'object' && S.ui && S.ui.asm && S.ui.asm.target === m.id) S.ui.asm = null;
    // a PC the hero built still counts as built (sim/goals.js keeps their ids)
    if (m.built && S.goals && S.goals.records && typeof S.goals.records === 'object') {
      const R = S.goals.records;
      if (!Array.isArray(R.built)) R.built = [];
      if (R.built.indexOf(m.id) < 0) R.built.push(m.id);
    }
    if (c.main === m.id || !c.machines.some((x) => x.id === c.main)) {
      let best = null;
      for (const x of c.machines) if (!best || ((x.perf && x.perf.build) || 0) > ((best.perf && best.perf.build) || 0)) best = x;
      c.main = best ? best.id : null;
    }
  }
  // sell a whole computer that is not the one in use → { ok, kr } | { ok: false, why }
  function sellMachine(id) {
    const c = ensure();
    const m = c.machines.find((x) => x.id === id);
    if (!m) return { ok: false, why: 'Not at home' };
    if (m === main()) return { ok: false, why: 'You use it at home' };
    if (c.orders.some((o) => o.for === m.id) || c.boxes.some((b) => b.for === m.id)) return { ok: false, why: 'Parts are on the way for it' };
    const kr = machineResale(m);
    dropMachine(m);
    earn(kr, 'sale');
    feed('money', 'Sold a computer for {n}', { n: kr });
    return { ok: true, kr };
  }
  // the main computer is lost (a laptop left on a train): it is gone → true; false when it is not a laptop
  function loseLaptop() {
    const m = main();
    if (!portable(m)) return false;
    dropMachine(m);
    feed('life', 'The laptop is gone', {});
    return true;
  }

  // sell a part (out of a machine, or a spare) for its resale value → kr
  function sell(partId, machineId) {
    const c = ensure();
    let wear = 0;
    if (machineId) {
      const m = c.machines.find((x) => x.id === machineId);
      const slot = m && SLOT[(part(partId) || {}).kind];
      if (!slot) return 0;
      if (LIST_SLOTS.includes(slot)) { const l = ids(m.parts[slot]); const i = l.indexOf(partId); if (i < 0) return 0; l.splice(i, 1); m.parts[slot] = l; }
      else if (m.parts[slot] === partId) m.parts[slot] = null; else return 0;
      wear = m.wear[partId] || 0;
      m.perf = perf(m);
    } else {
      const i = c.spares.indexOf(partId);
      if (i < 0) return 0;
      c.spares.splice(i, 1);
    }
    const kr = wear >= 1 ? 0 : resale(partId, year(), wear);
    earn(kr, 'sale');
    if (kr) feed('money', 'Sold the {part} for {n}', { part: partId, n: kr });
    return kr;
  }

  // a backup (an external drive, a NAS, or a cloud plan as a monthly line) and a UPS
  function buyBackup(id) {
    const p = part(id);
    if (!p || p.kind !== 'backup' || !inShop(id)) return { ok: false, why: 'Not in the shop this year' };
    if (p.type === 'cloud') {
      const kr = Math.round(curve(p.monthly, year()));
      S.money.fixed = S.money.fixed.filter((f) => f.id !== 'backup');
      S.money.fixed.push({ id: 'backup', kind: 'sub', amount: kr, ref: id });
      S.computer.backup = 'cloud';
      return { ok: true, kr };
    }
    const kr = price(id);
    if (!spend(kr, 'purchase')) return { ok: false, why: 'Not enough money', kr };
    S.computer.backup = p.type;
    emit('purchase', { kind: 'backup', id, kr });
    return { ok: true, kr };
  }
  function buyUps(id) {
    const p = part(id);
    if (!p || p.kind !== 'ups' || !inShop(id)) return { ok: false, why: 'Not in the shop this year' };
    const kr = price(id);
    if (!spend(kr, 'purchase')) return { ok: false, why: 'Not enough money', kr };
    S.computer.ups = true;
    emit('purchase', { kind: 'ups', id, kr });
    return { ok: true, kr };
  }

  // mining (spec/computer.md › Mining): the main machine's GPU works at night from PC_MINING.from to the crash
  function mine(on) {
    if (!on) { S.computer.mining = null; return true; }
    const y = year();
    const m = main();
    const r = m ? resolve(m) : null;
    if (!r || !r.gpu || y < ymF(PC_MINING.from) || y >= ymF(PC_MINING.crash)) return false;
    S.computer.mining = { since: S.hour, machine: m.id, earned: 0 };
    return true;
  }

  const wearKind = (p) => (p.kind === 'storage' ? (p.type === 'hdd' ? 'hdd' : 'ssd') : p.kind);
  // a part breaks: wear 1, a feed line, the breakdown event, the mishap card; a cheap PSU may take a part with it
  function fail(m, id) {
    const p = part(id);
    breakPart(m, id);
    if (p.kind === 'psu' && p.tier === 'budget' && !S.computer.ups && Rng.chance(PC_CHEAP_PSU_TAKES_PART)) {
      const others = [...new Set(Object.values(m.parts).flatMap(ids))].filter((x) => x !== id && part(x) && part(x).afr > 0 && (m.wear[x] || 0) < 1);
      const victim = Rng.pick(others);
      if (victim) breakPart(m, victim);
    }
  }
  // the mishap card of a broken part: the lucky twin when a backup exists; null when data/events.js has none
  function mishapCard(p) {
    if (typeof EVENT_CARDS === 'undefined' || typeof Events === 'undefined' || typeof Events.offer !== 'function') return null;
    const k = wearKind(p);
    const twin = S.computer.backup && S.computer.backup !== 'none' ? PC_MISHAP_BACKUP_CARDS[k] : null;
    for (const id of [twin, PC_MISHAP_CARDS[k]]) if (id && EVENT_CARDS.some((x) => x.id === id)) return id;
    return null;
  }
  // a part breaks: wear 1 and the hour (CONTRACT: S.computer.machines[].broke { partId: hour }, added here), a feed
  // line, the breakdown event; in the main computer the mishap card (the shop opens for a new one, which takes its
  // place), or a repair shop at once when there is no card or the part cannot be changed (a soldered drive)
  function breakPart(m, id) {
    const p = part(id);
    m.wear[id] = 1;
    if (!m.broke || typeof m.broke !== 'object') m.broke = {};
    m.broke[id] = S.hour;
    feed('life', 'The {part} broke', { part: id });
    emit('breakdown', { machine: m.id, part: id, kind: p.kind });   // CONTRACT: a new Bus event (the mishap cards, the sounds)
    if (m !== main()) return;                                       // a computer not in use waits broken (to sell or fix)
    const card = replaceable(m, p.kind) ? mishapCard(p) : null;
    if (card) Events.offer(card, { part: id });
    else repair(m, id);
  }
  // a repair shop fixes a broken part: its resale value plus the work, if the money is there → kr | null
  function repair(m, id) {
    if ((m.wear[id] || 0) < 1) return 0;
    const kr = resale(id, year(), 0) + PC_REPAIR_WORK;
    if (!spend(kr, 'purchase')) return null;
    m.wear[id] = PC_REPAIR_WEAR;
    if (m.broke) delete m.broke[id];
    feed('money', 'Repaired the {part} for {n}', { part: id, n: kr });
    m.perf = perf(m);
    return kr;
  }
  // how fast a skill is learned on the main computer (sim/skills.js): × PC_LEARN_SLOW when the machine is too weak
  function learnFit(skill) {
    const by = pcMods().learnBy;
    return by[skill] !== undefined ? by[skill] : 1;
  }

  // every hour (sim/clock.js): the parcels
  function hour() { if (S.computer.orders && S.computer.orders.length) deliver(); }

  // every day (sim/clock.js): wear, now and then a breakdown (one draw a machine a day), an overloaded PSU, the numbers
  function day() {
    ensure();
    const y = year();
    const mining = S.computer.mining;
    for (const m of S.computer.machines) {
      const isMain = m.id === S.computer.main;
      const use = isMain ? 1 : PC_WEAR_SPARE;
      const hot = m.perf && m.perf.quiet < PC_HOT_BELOW ? PC_WEAR_HOT : 1;
      const hazards = [];
      let total = 0;
      for (const id of new Set(Object.values(m.parts).flatMap(ids))) {
        const p = part(id);
        if (!p || (m.wear[id] || 0) >= 1) continue;
        let rate = (PC_WEAR_YEAR[wearKind(p)] || 0) / 365 * use * hot;
        if (mining && mining.machine === m.id && p.kind === 'gpu') rate *= PC_MINING.gpuWear;
        const w = Math.min(0.99, (m.wear[id] || 0) + rate);
        if (w > 0) m.wear[id] = Math.round(w * 10000) / 10000;
        const hz = (p.afr || 0) / 365 * (1 + PC_FAIL_WEAR * w * w) * use;
        if (hz > 0) { hazards.push([id, hz]); total += hz; }
      }
      if (total > 0 && Rng.float() < total) fail(m, Rng.weighted(hazards, (h) => h[1])[0]);
      if (isMain) unstick(m);
      if (isMain && !m.model) {
        const r = resolve(m);
        if (r.psu && r.cpu && draw(r) > r.psu.watts && Rng.chance(PC_OVERLOAD_SHUTDOWN)) {
          feed('life', 'The PC shut down under load: the power supply is too weak', {});
          emit('pcShutdown', { machine: m.id });                          // CONTRACT: a new Bus event
        }
      }
      m.perf = perf(m, y);
    }
  }

  // the main computer does not start for a broken part and nothing is ordered for it: after PC_BROKEN_REPAIR_DAYS the
  // hero takes it to a repair shop (a feed line, the money) — never stuck without a PC
  function unstick(m) {
    const dead = broken(m);
    if (!dead.length) return;
    if (!m.broke || typeof m.broke !== 'object') m.broke = {};
    for (const id of dead) if (typeof m.broke[id] !== 'number') m.broke[id] = S.hour;   // a part broken in an older save: from today
    const c = S.computer;
    if ((c.orders || []).some((o) => o.for === m.id) || (c.boxes || []).some((b) => b.for === m.id)) return;
    if (check(m).ok !== 'no') return;
    for (const id of dead) if (S.hour - m.broke[id] >= PC_BROKEN_REPAIR_DAYS * 24) repair(m, id);
  }

  // every month (sim/clock.js): the mining income, and its end at the crash
  function month() {
    const mn = S.computer.mining;
    if (!mn) return;
    const y = year();
    const m = S.computer.machines.find((x) => x.id === mn.machine);
    const r = m ? resolve(m) : null;
    if (y >= ymF(PC_MINING.crash) || !r || !r.gpu) {
      S.computer.mining = null;
      feed('money', 'Mining stopped paying: the crypto prices crashed', {});
      return;
    }
    const kr = Math.round(r.gpu.score * PC_MINING.perScore / 10) * 10;
    mn.earned += kr;
    earn(kr, 'mining');
  }

  // ── the desk ──
  function deskShop(slot, y) {
    const yy = yOf(y);
    return DESK_ITEMS.filter((d) => d.slot === slot && !d.hidden && inShop(d.id, yy)).sort((a, b) => price(a.id, yy) - price(b.id, yy));
  }
  // the things taken off the desk and kept at home (S.desk.stored: ids), to put back or sell
  // CONTRACT: S.desk.stored is added here (deskEnsure), for State.newLife to take in with the next state version
  function deskEnsure() {
    if (!Array.isArray(S.desk.stored)) S.desk.stored = [];
    return S.desk;
  }
  // an item in a slot makes room: one that cost money is kept at home (stored), a free one just goes
  function storeOld(slot) {
    const old = S.desk.items[slot];
    if (old && S.desk.stored.indexOf(old) < 0 && deskResale(old) > 0) S.desk.stored.push(old);
  }
  // buys an item: it takes its slot (the old one is kept at home to put back or sell), or joins the extras
  function buyDesk(id) {
    const d = item(id);
    if (!d || d.hidden || !inShop(id)) return { ok: false, why: 'Not in the shop this year' };
    deskEnsure();
    if (S.desk.stored.indexOf(id) >= 0) return useDesk(id);
    const extra = !DESK_SLOTS.includes(d.slot);
    if (extra ? S.desk.extras.indexOf(id) >= 0 : S.desk.items[d.slot] === id) return { ok: false, why: 'You have it' };
    if (extra && S.desk.extras.length >= DESK_EXTRAS_MAX) return { ok: false, why: 'No more room on the desk' };
    const kr = price(id);
    if (!spend(kr, 'purchase')) return { ok: false, why: 'Not enough money', kr };
    if (extra) S.desk.extras.push(id); else { storeOld(d.slot); S.desk.items[d.slot] = id; }
    emit('purchase', { kind: 'desk', id, kr });
    return { ok: true, kr };
  }
  // puts a stored item back in its slot, for free (the one there now is stored instead)
  function useDesk(id) {
    const d = item(id);
    deskEnsure();
    const i = S.desk.stored.indexOf(id);
    if (!d || i < 0 || !DESK_SLOTS.includes(d.slot)) return { ok: false, why: 'Not at home' };
    S.desk.stored.splice(i, 1);
    storeOld(d.slot);
    S.desk.items[d.slot] = id;
    return { ok: true, kr: 0 };
  }
  // what a used desk item brings: its price now × DESK_RESALE (a free one, none)
  function deskResale(id) {
    const d = item(id);
    if (!d) return 0;
    const now = inShop(id) ? price(id) : Math.round(curve(d.price, Math.min(year(), (d.to || year()) + 1)));
    return Math.max(0, Math.round(now * DESK_RESALE / 10) * 10);
  }
  // sells a stored item or an extra on the desk → { ok, kr }
  function sellDesk(id) {
    deskEnsure();
    const kr = deskResale(id);
    let i = S.desk.stored.indexOf(id);
    if (i >= 0) S.desk.stored.splice(i, 1);
    else if ((i = S.desk.extras.indexOf(id)) >= 0) S.desk.extras.splice(i, 1);
    else return { ok: false, why: 'Not at home' };
    earn(kr, 'sale');
    if (kr) feed('money', 'Sold the {part} for {n}', { part: id, n: kr });
    return { ok: true, kr };
  }
  // a desk item breaks (coffee on the keyboard): it goes to the bin and its slot is empty (the laptop's own) → its id
  function deskBreak(slot) {
    const id = S.desk.items[slot];
    if (!id || !DESK_SLOTS.includes(slot)) return null;
    S.desk.items[slot] = null;
    feed('life', 'The {part} broke', { part: id });
    return id;
  }
  // an item a card has paid for (the cat's bed): into its slot (the old one kept at home) or the extras → bool
  function deskGive(id) {
    const d = item(id);
    if (!d) return false;
    deskEnsure();
    if (!DESK_SLOTS.includes(d.slot)) {
      if (S.desk.extras.indexOf(id) >= 0 || S.desk.extras.length >= DESK_EXTRAS_MAX) return false;
      S.desk.extras.push(id);
      return true;
    }
    if (S.desk.items[d.slot] === id) return false;
    const i = S.desk.stored.indexOf(id);
    if (i >= 0) S.desk.stored.splice(i, 1);
    storeOld(d.slot);
    S.desk.items[d.slot] = id;
    return true;
  }
  // sums mods: numbers add, objects add key by key
  function addMods(to, from) {
    for (const key of Object.keys(from || {})) {
      const v = from[key];
      if (typeof v === 'number') to[key] = Math.round(((to[key] || 0) + v) * 1000) / 1000;
      else if (v && typeof v === 'object') { to[key] = to[key] || {}; addMods(to[key], v); }
    }
    return to;
  }
  // what the desk does while the hero sits at it (contract › Effects › mods); a lamp's `winter` joins `day` in winter
  function deskMods(hour) {
    const h = hour !== undefined ? hour : S.hour;
    const month = typeof Cal !== 'undefined' && Cal.date && Cal.dayOfHour ? Cal.date(Cal.dayOfHour(h)).m : 1;
    const winter = DESK_WINTER_MONTHS.includes(month);
    const out = {};
    for (const id of Object.values(S.desk.items).filter(Boolean).concat(S.desk.extras || [])) {
      const d = item(id);
      if (!d) continue;
      const m = Object.assign({}, d.mods);
      const w = m.winter;
      delete m.winter;
      addMods(out, m);
      if (winter && w) addMods(out, { day: w });
    }
    return out;
  }
  // what the main computer does at home: Focus (fast is good), Calm (noise), Mood (waiting), the games hobby, the
  // learning of skills that need a strong machine, and mining's noisy nights
  function pcMods() {
    const m = main();
    // no numbers yet: as the year needs; no computer at all (a lost laptop): nothing to work on
    const p = m && m.perf ? m.perf : m ? { build: 1, multi: 1, load: 1, gfx: 1, quiet: 1 } : { build: 0, multi: 0, load: 0, gfx: 0, quiet: 1 };
    const F = PC_FOCUS;
    const r3 = (x) => Math.round(x * 1000) / 1000;
    const focus = Math.max(F.min, Math.min(F.max, F.build * (Math.min(p.build, 1.5) - 1) + F.multi * (Math.min(p.multi, 1.5) - 1) + F.load * (Math.min(p.load, 1.5) - 1)));
    const out = { focus: r3(focus),
      day: { calm: r3(PC_DAY.calm * (Math.min(p.quiet, 1.2) - 1)), mood: r3(PC_DAY.mood * (Math.min(p.load, 1.5) - 1)) },
      hobbyGames: r3(PC_DAY.gamesMood * (Math.min(p.gfx, 2) - 1)),   // CONTRACT: a new mods key — Mood a day when the hobby is games
      learnBy: {} };                                                    // CONTRACT: a new mods key — skill id → learning speed ×
    const y = year();
    for (const skill of Object.keys(PC_LEARN_SLOW)) {
      const k = PC_LEARN_NEEDS[skill];
      if (k === 'gfx' && y < PC_DATA_GPU_FROM) continue;
      if (p[k] < 1) out.learnBy[skill] = PC_LEARN_SLOW[skill];
    }
    if (S.computer.mining) out.day.rest = PC_MINING.rest;
    return out;
  }
  const mods = (hour) => addMods(deskMods(hour), pcMods());

  // the workplace's score (comfort, focus 0..100 and 0–5 stars) and the best thing to buy next for the money:
  // tip = { slot, item, meter: 'back' | 'focus', gain, kr } (spec/computer.md › The desk: "A chair would help …")
  function scoreOf(mm) {
    const back = (mm.day && mm.day.back) || 0, focus = mm.focus || 0;
    return { comfort: Math.max(0, Math.min(100, Math.round(DESK_COMFORT.base + DESK_COMFORT.back * back))),
      focus: Math.max(0, Math.min(100, Math.round(DESK_COMFORT.base + DESK_COMFORT.focus * focus))) };
  }
  const stars = (v) => DESK_STARS.filter((s) => v >= s).length;
  function workplace(y) {
    const yy = yOf(y);
    const now = scoreOf(deskMods());
    let tip = null;
    for (const slot of DESK_SLOTS) {
      const cur = item(S.desk.items[slot]);
      const cm = cur ? cur.mods : {};
      for (const d of deskShop(slot, yy)) {
        const kr = price(d.id, yy);
        const db = DESK_COMFORT.back * (((d.mods.day && d.mods.day.back) || 0) - ((cm.day && cm.day.back) || 0));
        const df = DESK_COMFORT.focus * ((d.mods.focus || 0) - (cm.focus || 0));
        if (db + df <= 0.5) continue;
        const value = (db + df) / Math.max(100, kr);
        if (!tip || value > tip.value) tip = { slot, item: d.id, meter: db >= df ? 'back' : 'focus', gain: Math.round(db + df), kr, value };
      }
    }
    if (tip) delete tip.value;
    return { comfort: now.comfort, focus: now.focus, stars: { comfort: stars(now.comfort), focus: stars(now.focus) }, tip };
  }

  return { part, machineDef, item, year, need, curve, spike, shortage, basePrice, price, inShop, shop, resale, usedPrice,
    resolve, check, fits, draw, psuNeed, perf, explain, recommend,
    ensure, main, refresh, setMain, age, partAge, oldLaptop, order, buyMachine, deliver, install, sell, buyBackup, buyUps, mine,
    hour, day, month, repair, breakPart, learnFit, broken, portable, machineResale, sellMachine, loseLaptop,
    deskShop, buyDesk, useDesk, sellDesk, deskResale, deskEnsure, deskBreak, deskGive, deskMods, pcMods, mods, workplace, SLOTS: Object.keys(SLOT), DESK_SLOTS };
})();
