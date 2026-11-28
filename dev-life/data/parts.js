'use strict';

// Dev Life — data/parts.js: the computer's parts by year, real model names of the top brands (spec/computer.md ›
// The parts), the ready machines (laptops, Macs, a shop's builds) and the typical developer PC of each year (the
// "year's need" the performance bars are drawn against). Prices are NOMINAL kronor of their year (real shop prices,
// already historical: sim/computer.js does not inflate them). Owner: session 3 · track B; the integrator wrote the
// old 2006 laptop's parts (sim/state.js gives them to a new life; the fixtures use more ids, listed in
// spec/contracts.md › Fixtures, which session 3 · track B must define).
//
// A part: { id, kind, name (the real model name, shown as it is, never through tr()), brand, from: year in the shop, to: year out, price: [[year, kr], …] (linear, held),
//   tier: 'budget' | 'mid' | 'high', codex: a data/codex.js id, …kind fields }
//   kind fields — cpu: socket, gen, cores, threads, ghz, tdp, igpu, unlocked · board: socket, chipset, ram ('ddr2'…),
//   ramSlots, maxRamGB, m2: [pcie gens], pcie16, form ('atx' | 'matx' | 'itx' | 'laptop'), bios · ram: ram, gb, mhz,
//   form ('dimm' | 'sodimm') · storage: type ('hdd' | 'sata-ssd' | 'nvme'), gb, pcie, form ('3.5' | '2.5' | 'm2') ·
//   gpu: vramGB, lengthMm, slots, watts, power: ['8pin', …], score · psu: watts, rating ('80plus' | 'bronze' | 'gold'
//   …), modular, connectors · case: form, gpuMaxMm, coolerMaxMm, fans · cooler: sockets, tdp, heightMm, liquid ·
//   fans · monitor: inch, res, hz, panel · keyboard / mouse: style · headset / webcam / mic · ups: watts, minutes ·
//   backup: gb, type ('external' | 'nas' | 'cloud') · router: mbps · screen (a laptop's own): inch, res
// MACHINES = [{ id, kind: 'laptop' | 'desktop' | 'mac' | 'ready', name (through tr() when it is a description), brand, from, to, price, parts: { slot: id },
//   upgradable: ['ram', 'storage'] }]
// TYPICAL_PC = { 2010: { cpu: score, ramGB, storage: 'hdd', gpu: score }, … } — the year's need
// PRICE_SPIKES = [{ kinds: ['gpu'], from: 'YYYY-MM', to: 'YYYY-MM', x: 1.6 }]

const PARTS = [
  { id: 'core2duo-t5500', kind: 'cpu', name: 'Intel Core 2 Duo T5500', brand: 'Intel', from: 2006, to: 2008, price: [[2006, 2400]], tier: 'mid', codex: 'cpu',
    socket: 'mpga478', gen: 1, cores: 2, threads: 2, ghz: 1.66, tdp: 34, igpu: false, unlocked: false },
  { id: 'intel-945gm', kind: 'board', name: 'Intel 945GM', brand: 'Intel', from: 2006, to: 2008, price: [[2006, 0]], tier: 'mid', codex: 'board',
    socket: 'mpga478', chipset: '945GM', ram: 'ddr2', ramSlots: 2, maxRamGB: 4, m2: [], pcie16: 0, form: 'laptop', bios: 1 },
  { id: 'ddr2-667-so-1g', kind: 'ram', name: 'Kingston 1 GB DDR2-667 SO-DIMM', brand: 'Kingston', from: 2006, to: 2011, price: [[2006, 600], [2010, 250]], tier: 'mid', codex: 'ram',
    ram: 'ddr2', gb: 1, mhz: 667, form: 'sodimm' },
  { id: 'hdd-travelstar-160', kind: 'storage', name: 'Hitachi Travelstar 5K160 160 GB', brand: 'Hitachi', from: 2006, to: 2010, price: [[2006, 1100]], tier: 'mid', codex: 'hdd',
    type: 'hdd', gb: 160, pcie: 0, form: '2.5' },
  { id: 'gma-950', kind: 'gpu', name: 'Intel GMA 950', brand: 'Intel', from: 2006, to: 2008, price: [[2006, 0]], tier: 'budget', codex: 'gpu',
    vramGB: 0, lengthMm: 0, slots: 0, watts: 0, power: [], score: 1 },
  { id: 'screen-15-wxga', kind: 'screen', name: '15.4″ WXGA 1280 × 800', brand: '', from: 2006, to: 2009, price: [[2006, 0]], tier: 'budget', codex: 'monitor',
    inch: 15.4, res: [1280, 800] }
];

const MACHINES = [
  { id: 'old-laptop-2006', kind: 'laptop', name: 'Old 2006 laptop', brand: '', from: 2006, to: 2007, price: [[2006, 9000]], upgradable: ['ram', 'storage'],
    parts: { cpu: 'core2duo-t5500', board: 'intel-945gm', ram: ['ddr2-667-so-1g', 'ddr2-667-so-1g'], storage: ['hdd-travelstar-160'], gpu: 'gma-950', screen: 'screen-15-wxga' } }
];

const TYPICAL_PC = {};
const PRICE_SPIKES = [];
