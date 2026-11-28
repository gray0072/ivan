#!/usr/bin/env node
'use strict';

// Dev Life — tools/parts-gen/gen-parts.js: writes data/parts.js (PARTS, MACHINES, TYPICAL_PC, PRICE_SPIKES) as plain
// data from the compact tables below — the source of the parts list: change a part HERE, then run it. Two passes:
// the tables are written, then sim/computer.js is loaded from the fresh file and Computer.recommend() picks the
// shop's ready PCs (MACHINES kind 'ready', every PC_READY_YEARS × budget at the parts' base prices × the shop's
// markup), and the file is written again with them. The file's header comment is head.txt next to this script.
// Owner: session 3 · track B (computer sim and parts).
// Usage (from the repo's root):  node dev-life/tools/parts-gen/gen-parts.js     — OVERWRITES dev-life/data/parts.js
//   then run node dev-life/tools/parts-check.js. Nothing in data/parts.js is edited by hand.
const fs = require('fs'), path = require('path');
const out = path.join(__dirname, '..', '..', 'data', 'parts.js');
const READY_YEARS = [2011, 2013, 2015, 2017, 2019, 2021, 2023, 2025, 2028, 2031, 2034, 2037, 2040];

// ── the year's need (TYPICAL_PC keyframes) ──
const K = {
  cpu:  { 2006: 0.9, 2007: 1.2, 2008: 1.5, 2009: 1.9, 2010: 2.2, 2011: 3.0, 2012: 3.4, 2013: 3.8, 2014: 4.2, 2015: 4.5, 2016: 4.9, 2017: 6.0, 2018: 8.0, 2019: 10.5, 2020: 13, 2021: 15.5, 2022: 18, 2023: 20, 2024: 22.5, 2025: 25, 2026: 28 },
  ramGB: { 2006: 1, 2007: 1.5, 2008: 2, 2009: 3, 2010: 3, 2011: 4, 2012: 6, 2013: 8, 2014: 8, 2015: 10, 2016: 12, 2017: 14, 2018: 16, 2019: 18, 2020: 22, 2021: 26, 2022: 28, 2023: 32, 2024: 36, 2025: 40, 2026: 44, 2027: 46, 2028: 48, 2029: 56, 2030: 64, 2031: 68, 2032: 72, 2033: 80, 2034: 86, 2035: 90, 2036: 96, 2037: 104, 2038: 112, 2039: 128, 2040: 136, 2041: 144, 2042: 160, 2050: 224 },
  ramMhz: { 2006: 667, 2008: 800, 2010: 1333, 2012: 1600, 2015: 2133, 2017: 2400, 2019: 3200, 2021: 3200, 2023: 5200, 2025: 6000, 2027: 6400, 2030: 7200, 2031: 9600, 2034: 11200, 2037: 12800, 2040: 14400, 2042: 16000, 2050: 19200 },
  disk: { 2006: 0.1, 2008: 0.12, 2010: 0.15, 2011: 0.17, 2012: 0.22, 2013: 0.3, 2014: 0.42, 2015: 0.55, 2016: 0.7, 2017: 0.85, 2018: 1.0, 2019: 1.2, 2020: 1.5, 2021: 1.8, 2022: 2.1, 2023: 2.5, 2024: 2.9, 2025: 3.3, 2026: 3.7 },
  gpu: { 2006: 0.5, 2008: 0.9, 2010: 1.5, 2011: 2.2, 2012: 2.8, 2013: 3.4, 2014: 4.2, 2015: 5.0, 2016: 6.5, 2017: 7.5, 2018: 8.5, 2019: 10, 2020: 12, 2021: 13.5, 2022: 15, 2023: 17, 2024: 19, 2025: 22, 2026: 25 },
  vramGB: { 2006: 0.25, 2010: 0.5, 2012: 1, 2015: 2, 2016: 3, 2018: 4, 2020: 6, 2023: 8, 2024: 10, 2025: 12, 2027: 14, 2028: 16, 2031: 24, 2034: 32, 2037: 48, 2040: 64, 2050: 96 }
};
const GROW = { cpu: 1.11, disk: 1.12, gpu: 1.12 };   // a year after 2026
function lerpTable(t, y) {
  const ks = Object.keys(t).map(Number).sort((a, b) => a - b);
  if (y <= ks[0]) return t[ks[0]];
  for (let i = 1; i < ks.length; i++) if (y <= ks[i]) { const a = ks[i - 1], b = ks[i]; return t[a] + (t[b] - t[a]) * (y - a) / (b - a); }
  return t[ks[ks.length - 1]];
}
function need(kind, y) {
  const t = K[kind];
  const last = Math.max(...Object.keys(t).map(Number));
  if (GROW[kind] && y > last) return t[last] * Math.pow(GROW[kind], y - last);
  return lerpTable(t, y);
}
const r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100;

const TYPICAL = {};
for (let y = 2006; y <= 2050; y++) {
  TYPICAL[y] = { cpu: r1(need('cpu', y)), ramGB: Math.round(need('ramGB', y)), ramMhz: Math.round(need('ramMhz', y) / 10) * 10,
    storage: y < 2014 ? 'hdd' : y < 2019 ? 'sata-ssd' : 'nvme', disk: r2(need('disk', y)), gpu: r1(need('gpu', y)), vramGB: r1(need('vramGB', y)) };
}

// ── helpers ──
const BRANDS = ['be quiet!', 'Cooler Master', 'Fractal Design', 'G.Skill', 'Lian Li', 'Thermalright', 'DeepCool', 'Arctic', 'NZXT', 'Corsair',
  'Seasonic', 'Kingston', 'Crucial', 'Samsung', 'Seagate', 'Hitachi', 'Intel', 'AMD', 'NVIDIA', 'ASUS', 'MSI', 'Gigabyte', 'ASRock', 'Noctua',
  'APC', 'Eaton', 'CyberPower', 'Synology', 'Backblaze', 'Apple', 'WD', 'Lenovo', 'Dell', 'Acer', 'Framework'];
const brandOf = (name) => BRANDS.find((b) => name.startsWith(b)) || '';
const END = { cpu: 0.8, board: 0.85, ram: 0.75, storage: 0.65, gpu: 0.75, psu: 0.9, case: 0.9, cooler: 0.9, fans: 0.9, ups: 0.9, backup: 0.75 };
function curve(kind, p, from, to) {
  if (Array.isArray(p)) return p;
  if (typeof p === 'number') return from === to ? [[from, p]] : [[from, p], [to, Math.round(p * END[kind] / 10) * 10]];
  return p.split(',').map((s) => s.split(':').map(Number));
}
function score(s, from, kind) {
  if (typeof s === 'string' && s[0] === 'x') return r1(need(kind, from) * Number(s.slice(1)));
  return s;
}
const AFR = {
  cpu: () => 0.003, board: (t) => (t === 'budget' ? 0.02 : 0.012), ram: () => 0.004, gpu: (t) => (t === 'budget' ? 0.015 : 0.012),
  psu: (t) => (t === 'budget' ? 0.03 : t === 'mid' ? 0.012 : 0.006), case: () => 0, fans: () => 0.015, ups: () => 0.02, screen: () => 0.004
};
const parts = [];
function add(kind, id, name, from, to, tier, price, fields, extra) {
  const p = { id, kind, name, brand: brandOf(name), from, to, price: curve(kind, price, from, to), tier, codex: null };
  Object.assign(p, fields);
  Object.assign(p, extra || {});
  if (p.codex === null) p.codex = { storage: p.type === 'hdd' ? 'hdd' : p.type === 'nvme' ? 'nvme' : 'ssd', fans: 'cooler', ups: 'ups', backup: 'backups', screen: 'monitor' }[kind] || kind;
  if (p.afr === undefined) {
    if (kind === 'storage') p.afr = p.type === 'hdd' ? 0.035 : 0.008;
    else if (kind === 'cooler') p.afr = p.liquid ? 0.03 : 0.01;
    else if (kind === 'backup') p.afr = p.type === 'cloud' ? 0 : p.type === 'nas' ? 0.02 : 0.03;
    else p.afr = (AFR[kind] || (() => 0.01))(tier);
  }
  if (from >= 2027) p.forecast = true;
  // key order: common first
  const order = ['id', 'kind', 'name', 'brand', 'from', 'to', 'price', 'tier', 'codex', 'afr'];
  const o = {};
  for (const k of order) o[k] = p[k];
  for (const k of Object.keys(p)) if (!(k in o)) o[k] = p[k];
  if (o.forecast) { delete o.forecast; o.forecast = true; }
  if (o.machine) { delete o.machine; o.machine = true; }
  parts.push(o);
  return o;
}

// ── CPUs: [id, name, from, to, tier, price, socket, gen, cores, threads, ghz, tdp, igpu, unlocked, box, score] ──
const CPUS = [
  ['i3-530', 'Intel Core i3-530', 2010, 2011, 'budget', '2010:1100,2011:900', 'LGA1156', 1, 2, 4, 2.93, 73, 0.3, 0, 1, 1.4],
  ['i5-750', 'Intel Core i5-750', 2010, 2011, 'mid', '2010:1800,2011:1500', 'LGA1156', 1, 4, 4, 2.66, 95, 0, 0, 1, 2.6],
  ['i7-870', 'Intel Core i7-870', 2010, 2011, 'high', '2010:3000,2011:2500', 'LGA1156', 1, 4, 8, 2.93, 95, 0, 0, 1, 3.3],
  ['athlon2-x2-250', 'AMD Athlon II X2 250', 2010, 2011, 'budget', '2010:550,2011:450', 'AM3', 1, 2, 2, 3.0, 65, 0, 0, 1, 1.5],
  ['athlon2-x4-640', 'AMD Athlon II X4 640', 2010, 2011, 'budget', '2010:850,2011:700', 'AM3', 1, 4, 4, 3.0, 95, 0, 0, 1, 2.6],
  ['phenom2-x4-955', 'AMD Phenom II X4 955 Black Edition', 2010, 2011, 'mid', '2010:1300,2011:1000', 'AM3', 1, 4, 4, 3.2, 125, 0, 1, 1, 3.0],
  ['phenom2-x6-1090t', 'AMD Phenom II X6 1090T Black Edition', 2010, 2011, 'high', '2010:2100,2011:1600', 'AM3', 1, 6, 6, 3.2, 125, 0, 1, 1, 4.4],
  ['pentium-g620', 'Intel Pentium G620', 2011, 2012, 'budget', '2011:650,2012:550', 'LGA1155', 2, 2, 2, 2.6, 65, 0.4, 0, 1, 1.45],
  ['i3-2100', 'Intel Core i3-2100', 2011, 2012, 'budget', '2011:1000,2012:850', 'LGA1155', 2, 2, 4, 3.1, 65, 0.5, 0, 1, 1.8],
  ['i5-2400', 'Intel Core i5-2400', 2011, 2012, 'mid', '2011:1500,2012:1300', 'LGA1155', 2, 4, 4, 3.1, 95, 0.5, 0, 1, 3.8],
  ['i5-2500k', 'Intel Core i5-2500K', 2011, 2012, 'mid', '2011:1700,2012:1500', 'LGA1155', 2, 4, 4, 3.3, 95, 0.6, 1, 1, 4.1],
  ['i7-2600k', 'Intel Core i7-2600K', 2011, 2012, 'high', '2011:2600,2012:2300', 'LGA1155', 2, 4, 8, 3.4, 95, 0.6, 1, 1, 5.3],
  ['fx-6300', 'AMD FX-6300', 2012, 2016, 'budget', '2012:900,2016:650', 'AM3+', 1, 6, 6, 3.5, 95, 0, 1, 1, 4.0],
  ['fx-8350', 'AMD FX-8350', 2012, 2015, 'mid', '2012:1600,2015:1300', 'AM3+', 1, 8, 8, 4.0, 125, 0, 1, 1, 5.9],
  ['i3-3220', 'Intel Core i3-3220', 2012, 2013, 'budget', '2012:950,2013:850', 'LGA1155', 3, 2, 4, 3.3, 55, 0.7, 0, 1, 2.0],
  ['i5-3470', 'Intel Core i5-3470', 2012, 2013, 'mid', '2012:1500,2013:1350', 'LGA1155', 3, 4, 4, 3.2, 77, 0.7, 0, 1, 4.6],
  ['i5-3570k', 'Intel Core i5-3570K', 2012, 2013, 'mid', '2012:1700,2013:1550', 'LGA1155', 3, 4, 4, 3.4, 77, 0.8, 1, 1, 4.9],
  ['i7-3770k', 'Intel Core i7-3770K', 2012, 2013, 'high', '2012:2600,2013:2400', 'LGA1155', 3, 4, 8, 3.5, 77, 0.8, 1, 1, 6.3],
  ['pentium-g3220', 'Intel Pentium G3220', 2013, 2014, 'budget', '2013:550,2014:480', 'LGA1150', 4, 2, 2, 3.0, 54, 0.7, 0, 1, 1.8],
  ['i3-4130', 'Intel Core i3-4130', 2013, 2014, 'budget', '2013:950,2014:850', 'LGA1150', 4, 2, 4, 3.4, 54, 0.9, 0, 1, 2.3],
  ['i5-4570', 'Intel Core i5-4570', 2013, 2014, 'mid', '2013:1600,2014:1500', 'LGA1150', 4, 4, 4, 3.2, 84, 1.0, 0, 1, 5.0],
  ['i5-4670k', 'Intel Core i5-4670K', 2013, 2013, 'mid', 1800, 'LGA1150', 4, 4, 4, 3.4, 84, 1.0, 1, 1, 5.2],
  ['i7-4770k', 'Intel Core i7-4770K', 2013, 2013, 'high', 2700, 'LGA1150', 4, 4, 8, 3.5, 84, 1.0, 1, 1, 7.1],
  ['i5-4690k', 'Intel Core i5-4690K', 2014, 2015, 'mid', '2014:1900,2015:1800', 'LGA1150', 4, 4, 4, 3.5, 88, 1.0, 1, 1, 5.5],
  ['i7-4790k', 'Intel Core i7-4790K', 2014, 2015, 'high', '2014:2900,2015:2800', 'LGA1150', 4, 4, 8, 4.0, 88, 1.0, 1, 1, 8.0],
  ['pentium-g4400', 'Intel Pentium G4400', 2015, 2016, 'budget', '2015:600,2016:550', 'LGA1151', 6, 2, 2, 3.3, 54, 1.0, 0, 1, 2.3],
  ['i3-6100', 'Intel Core i3-6100', 2015, 2016, 'budget', '2015:1100,2016:1050', 'LGA1151', 6, 2, 4, 3.7, 51, 1.3, 0, 1, 3.5],
  ['i5-6500', 'Intel Core i5-6500', 2015, 2016, 'mid', '2015:1800,2016:1700', 'LGA1151', 6, 4, 4, 3.2, 65, 1.3, 0, 1, 5.6],
  ['i5-6600k', 'Intel Core i5-6600K', 2015, 2016, 'mid', '2015:2200,2016:2100', 'LGA1151', 6, 4, 4, 3.5, 91, 1.3, 1, 0, 6.3],
  ['i7-6700k', 'Intel Core i7-6700K', 2015, 2016, 'high', '2015:3300,2016:3100', 'LGA1151', 6, 4, 8, 4.0, 91, 1.3, 1, 0, 8.9],
  ['i3-7100', 'Intel Core i3-7100', 2017, 2017, 'budget', 1100, 'LGA1151', 7, 2, 4, 3.9, 51, 1.4, 0, 1, 3.7],
  ['i5-7400', 'Intel Core i5-7400', 2017, 2017, 'mid', 1800, 'LGA1151', 7, 4, 4, 3.0, 65, 1.4, 0, 1, 5.8],
  ['i5-7600k', 'Intel Core i5-7600K', 2017, 2017, 'mid', 2300, 'LGA1151', 7, 4, 4, 3.8, 91, 1.4, 1, 0, 6.8],
  ['i7-7700k', 'Intel Core i7-7700K', 2017, 2017, 'high', 3300, 'LGA1151', 7, 4, 8, 4.2, 91, 1.4, 1, 0, 9.7],
  ['ryzen3-1200', 'AMD Ryzen 3 1200', 2017, 2018, 'budget', '2017:950,2018:800', 'AM4', 1, 4, 4, 3.1, 65, 0, 1, 1, 6.3],
  ['ryzen5-1600', 'AMD Ryzen 5 1600', 2017, 2018, 'mid', '2017:1900,2018:1500', 'AM4', 1, 6, 12, 3.2, 65, 0, 1, 1, 12.3],
  ['ryzen7-1700', 'AMD Ryzen 7 1700', 2017, 2018, 'mid', '2017:2700,2018:2200', 'AM4', 1, 8, 16, 3.0, 65, 0, 1, 1, 13.7],
  ['ryzen7-1800x', 'AMD Ryzen 7 1800X', 2017, 2017, 'high', 4200, 'AM4', 1, 8, 16, 3.6, 95, 0, 1, 0, 15.5],
  ['i3-8100', 'Intel Core i3-8100', 2018, 2019, 'budget', '2018:1100,2019:1050', 'LGA1151 v2', 8, 4, 4, 3.6, 65, 1.4, 0, 1, 6.0],
  ['i5-8400', 'Intel Core i5-8400', 2018, 2019, 'mid', '2018:1900,2019:1750', 'LGA1151 v2', 8, 6, 6, 2.8, 65, 1.4, 0, 1, 9.2],
  ['i7-8700k', 'Intel Core i7-8700K', 2018, 2019, 'high', '2018:3600,2019:3300', 'LGA1151 v2', 8, 6, 12, 3.7, 95, 1.4, 1, 0, 13.8],
  ['i5-9600k', 'Intel Core i5-9600K', 2019, 2019, 'mid', 2400, 'LGA1151 v2', 9, 6, 6, 3.7, 95, 1.4, 1, 0, 10.6],
  ['i9-9900k', 'Intel Core i9-9900K', 2019, 2019, 'high', 5000, 'LGA1151 v2', 9, 8, 16, 3.6, 95, 1.4, 1, 0, 18.0],
  ['ryzen3-2200g', 'AMD Ryzen 3 2200G', 2018, 2019, 'budget', '2018:950,2019:850', 'AM4', 2, 4, 4, 3.5, 65, 2.5, 1, 1, 7.0],
  ['ryzen5-2600', 'AMD Ryzen 5 2600', 2018, 2019, 'mid', '2018:1700,2019:1300', 'AM4', 2, 6, 12, 3.4, 65, 0, 1, 1, 13.2],
  ['ryzen7-2700x', 'AMD Ryzen 7 2700X', 2018, 2019, 'high', '2018:3100,2019:2400', 'AM4', 2, 8, 16, 3.7, 105, 0, 1, 1, 17.5],
  ['ryzen5-3600', 'AMD Ryzen 5 3600', 2019, 2021, 'mid', '2019:2100,2021:1700', 'AM4', 3, 6, 12, 3.6, 65, 0, 1, 1, 17.8],
  ['ryzen7-3700x', 'AMD Ryzen 7 3700X', 2019, 2021, 'mid', '2019:3500,2021:2800', 'AM4', 3, 8, 16, 3.6, 65, 0, 1, 1, 22.7],
  ['ryzen9-3900x', 'AMD Ryzen 9 3900X', 2019, 2021, 'high', '2019:5200,2021:4300', 'AM4', 3, 12, 24, 3.8, 105, 0, 1, 1, 31.0],
  ['ryzen3-3100', 'AMD Ryzen 3 3100', 2020, 2021, 'budget', '2020:1100,2021:1000', 'AM4', 3, 4, 8, 3.6, 65, 0, 1, 1, 11.6],
  ['i3-10100', 'Intel Core i3-10100', 2020, 2021, 'budget', '2020:1300,2021:1200', 'LGA1200', 10, 4, 8, 3.6, 65, 1.5, 0, 1, 8.7],
  ['i5-10400', 'Intel Core i5-10400', 2020, 2021, 'mid', '2020:1900,2021:1700', 'LGA1200', 10, 6, 12, 2.9, 65, 1.5, 0, 1, 12.1],
  ['i7-10700k', 'Intel Core i7-10700K', 2020, 2021, 'high', '2020:4200,2021:3700', 'LGA1200', 10, 8, 16, 3.8, 125, 1.5, 1, 0, 19.2],
  ['ryzen5-5600x', 'AMD Ryzen 5 5600X', 2020, 2022, 'mid', '2020:3300,2022:2300', 'AM4', 5, 6, 12, 3.7, 65, 0, 1, 1, 21.9],
  ['ryzen7-5800x', 'AMD Ryzen 7 5800X', 2020, 2022, 'high', '2020:4700,2022:3200', 'AM4', 5, 8, 16, 3.8, 105, 0, 1, 0, 28.0],
  ['ryzen9-5900x', 'AMD Ryzen 9 5900X', 2020, 2022, 'high', '2020:6000,2022:4200', 'AM4', 5, 12, 24, 3.7, 105, 0, 1, 0, 39.0],
  ['i5-11400f', 'Intel Core i5-11400F', 2021, 2021, 'mid', 1800, 'LGA1200', 11, 6, 12, 2.6, 65, 0, 0, 1, 17.1],
  ['i3-12100', 'Intel Core i3-12100', 2022, 2023, 'budget', '2022:1400,2023:1300', 'LGA1700', 12, 4, 8, 3.3, 60, 2.0, 0, 1, 14.0],
  ['i5-12400', 'Intel Core i5-12400', 2022, 2023, 'mid', '2022:2300,2023:2000', 'LGA1700', 12, 6, 12, 2.5, 65, 2.0, 0, 1, 19.5],
  ['i5-12600k', 'Intel Core i5-12600K', 2022, 2023, 'mid', '2022:3400,2023:2900', 'LGA1700', 12, 10, 16, 3.7, 125, 2.0, 1, 0, 27.5],
  ['i7-12700k', 'Intel Core i7-12700K', 2022, 2023, 'high', '2022:4700,2023:4000', 'LGA1700', 12, 12, 20, 3.6, 125, 2.0, 1, 0, 34.5],
  ['ryzen5-5600', 'AMD Ryzen 5 5600', 2022, 2024, 'budget', '2022:1900,2024:1300', 'AM4', 5, 6, 12, 3.5, 65, 0, 1, 1, 21.5],
  ['ryzen7-5700x', 'AMD Ryzen 7 5700X', 2022, 2024, 'mid', '2022:2600,2024:1800', 'AM4', 5, 8, 16, 3.4, 65, 0, 1, 0, 26.5],
  ['ryzen7-5800x3d', 'AMD Ryzen 7 5800X3D', 2022, 2023, 'high', '2022:4800,2023:3800', 'AM4', 5, 8, 16, 3.4, 105, 0, 0, 0, 28.0],
  ['ryzen7-7700x', 'AMD Ryzen 7 7700X', 2022, 2024, 'high', '2022:4400,2024:3300', 'AM5', 7, 8, 16, 4.5, 105, 1.0, 1, 0, 35.8],
  ['ryzen9-7900x', 'AMD Ryzen 9 7900X', 2022, 2024, 'high', '2022:6500,2024:4500', 'AM5', 7, 12, 24, 4.7, 170, 1.0, 1, 0, 51.5],
  ['ryzen9-7950x', 'AMD Ryzen 9 7950X', 2022, 2024, 'high', '2022:8500,2024:6200', 'AM5', 7, 16, 32, 4.5, 170, 1.0, 1, 0, 63.0],
  ['i5-13400', 'Intel Core i5-13400', 2023, 2024, 'mid', '2023:2700,2024:2500', 'LGA1700', 13, 10, 16, 2.5, 65, 2.0, 0, 1, 25.0],
  ['i5-13600k', 'Intel Core i5-13600K', 2023, 2024, 'mid', '2023:3800,2024:3400', 'LGA1700', 13, 14, 20, 3.5, 125, 2.0, 1, 0, 38.0],
  ['i7-13700k', 'Intel Core i7-13700K', 2023, 2024, 'high', '2023:4900,2024:4400', 'LGA1700', 13, 16, 24, 3.4, 125, 2.0, 1, 0, 46.5],
  ['i9-13900k', 'Intel Core i9-13900K', 2023, 2023, 'high', 6900, 'LGA1700', 13, 24, 32, 3.0, 125, 2.0, 1, 0, 59.0],
  ['ryzen5-7600', 'AMD Ryzen 5 7600', 2023, 2025, 'mid', '2023:2600,2025:2100', 'AM5', 7, 6, 12, 3.8, 65, 1.0, 1, 1, 27.0],
  ['ryzen7-7800x3d', 'AMD Ryzen 7 7800X3D', 2023, 2025, 'high', '2023:5200,2025:4400', 'AM5', 7, 8, 16, 4.2, 120, 1.0, 0, 0, 34.5],
  ['i3-14100', 'Intel Core i3-14100', 2024, 2025, 'budget', '2024:1600,2025:1500', 'LGA1700', 14, 4, 8, 3.5, 60, 2.0, 0, 1, 15.0],
  ['i5-14400', 'Intel Core i5-14400', 2024, 2025, 'mid', '2024:2800,2025:2500', 'LGA1700', 14, 10, 16, 2.5, 65, 2.0, 0, 1, 26.0],
  ['i7-14700k', 'Intel Core i7-14700K', 2024, 2025, 'high', '2024:5000,2025:4300', 'LGA1700', 14, 20, 28, 3.4, 125, 2.0, 1, 0, 53.0],
  ['ryzen5-8500g', 'AMD Ryzen 5 8500G', 2024, 2026, 'budget', '2024:2000,2026:1600', 'AM5', 8, 6, 12, 3.5, 65, 4.5, 1, 1, 19.5],
  ['ryzen5-8600g', 'AMD Ryzen 5 8600G', 2024, 2026, 'mid', '2024:2600,2026:2100', 'AM5', 8, 6, 12, 4.3, 65, 6.0, 1, 1, 23.0],
  ['ryzen5-9600x', 'AMD Ryzen 5 9600X', 2024, 2026, 'mid', '2024:3200,2026:2600', 'AM5', 9, 6, 12, 3.9, 65, 1.0, 1, 0, 30.0],
  ['ryzen7-9700x', 'AMD Ryzen 7 9700X', 2024, 2026, 'mid', '2024:4000,2026:3300', 'AM5', 9, 8, 16, 3.8, 65, 1.0, 1, 0, 37.0],
  ['ryzen9-9900x', 'AMD Ryzen 9 9900X', 2024, 2026, 'high', '2024:5300,2026:4300', 'AM5', 9, 12, 24, 4.4, 120, 1.0, 1, 0, 54.0],
  ['ryzen9-9950x', 'AMD Ryzen 9 9950X', 2024, 2026, 'high', '2024:7500,2026:6300', 'AM5', 9, 16, 32, 4.3, 170, 1.0, 1, 0, 66.0],
  ['ryzen7-9800x3d', 'AMD Ryzen 7 9800X3D', 2025, 2026, 'high', '2025:5900,2026:5300', 'AM5', 9, 8, 16, 4.7, 120, 1.0, 1, 0, 40.0],
  ['core-ultra5-225', 'Intel Core Ultra 5 225', 2025, 2026, 'mid', '2025:2700,2026:2400', 'LGA1851', 15, 10, 10, 3.3, 65, 2.5, 0, 1, 33.0],
  ['core-ultra5-245k', 'Intel Core Ultra 5 245K', 2025, 2026, 'mid', '2025:3600,2026:3100', 'LGA1851', 15, 14, 14, 4.2, 125, 2.5, 1, 0, 43.0],
  ['core-ultra7-265k', 'Intel Core Ultra 7 265K', 2025, 2026, 'high', '2025:4600,2026:3800', 'LGA1851', 15, 20, 20, 3.9, 125, 2.5, 1, 0, 58.0],
  ['core-ultra9-285k', 'Intel Core Ultra 9 285K', 2025, 2026, 'high', '2025:6900,2026:6000', 'LGA1851', 15, 24, 24, 3.7, 125, 2.5, 1, 0, 67.0],
  // forecast (invented models in the brands' naming style)
  ['ryzen5-10500', 'AMD Ryzen 5 10500', 2027, 2028, 'budget', '2027:2100,2028:1900', 'AM5', 10, 8, 16, 4.2, 65, 2.0, 0, 1, 'x0.95'],
  ['ryzen5-10600x', 'AMD Ryzen 5 10600X', 2027, 2028, 'mid', '2027:3300,2028:2900', 'AM5', 10, 10, 20, 4.4, 65, 2.0, 1, 0, 'x1.35'],
  ['ryzen7-10700x', 'AMD Ryzen 7 10700X', 2027, 2028, 'mid', '2027:4200,2028:3700', 'AM5', 10, 12, 24, 4.3, 105, 2.0, 1, 0, 'x1.6'],
  ['ryzen9-10950x', 'AMD Ryzen 9 10950X', 2027, 2028, 'high', '2027:7700,2028:6800', 'AM5', 10, 24, 48, 4.4, 170, 2.0, 1, 0, 'x2.4'],
  ['ryzen5-11500', 'AMD Ryzen 5 11500', 2029, 2030, 'budget', '2029:2200,2030:2000', 'AM5', 11, 8, 16, 4.4, 65, 2.5, 0, 1, 'x0.95'],
  ['ryzen5-11600x', 'AMD Ryzen 5 11600X', 2029, 2030, 'mid', '2029:3400,2030:3000', 'AM5', 11, 10, 20, 4.6, 65, 2.5, 1, 0, 'x1.35'],
  ['ryzen9-11950x', 'AMD Ryzen 9 11950X', 2029, 2030, 'high', '2029:7900,2030:7000', 'AM5', 11, 24, 48, 4.6, 170, 2.5, 1, 0, 'x2.4'],
  ['ryzen5-12500', 'AMD Ryzen 5 12500', 2031, 2033, 'budget', '2031:2300,2033:2000', 'AM6', 12, 10, 20, 4.5, 65, 3.0, 0, 1, 'x0.95'],
  ['ryzen5-12600x', 'AMD Ryzen 5 12600X', 2031, 2033, 'mid', '2031:3500,2033:3000', 'AM6', 12, 12, 24, 4.8, 65, 3.0, 1, 0, 'x1.35'],
  ['ryzen7-12700x', 'AMD Ryzen 7 12700X', 2031, 2033, 'mid', '2031:4500,2033:3900', 'AM6', 12, 16, 32, 4.7, 105, 3.0, 1, 0, 'x1.6'],
  ['ryzen9-12950x', 'AMD Ryzen 9 12950X', 2031, 2033, 'high', '2031:8000,2033:7000', 'AM6', 12, 24, 48, 4.8, 170, 3.0, 1, 0, 'x2.4'],
  ['ryzen5-13500', 'AMD Ryzen 5 13500', 2034, 2037, 'budget', '2034:2400,2037:2100', 'AM6', 13, 12, 24, 4.6, 65, 3.5, 0, 1, 'x0.95'],
  ['ryzen5-13600x', 'AMD Ryzen 5 13600X', 2034, 2037, 'mid', '2034:3600,2037:3100', 'AM6', 13, 14, 28, 5.0, 65, 3.5, 1, 0, 'x1.35'],
  ['ryzen7-13700x', 'AMD Ryzen 7 13700X', 2034, 2037, 'mid', '2034:4600,2037:4000', 'AM6', 13, 16, 32, 4.9, 105, 3.5, 1, 0, 'x1.6'],
  ['ryzen9-13950x', 'AMD Ryzen 9 13950X', 2034, 2037, 'high', '2034:8500,2037:7300', 'AM6', 13, 24, 48, 5.0, 170, 3.5, 1, 0, 'x2.4'],
  ['ryzen5-14500', 'AMD Ryzen 5 14500', 2038, 2040, 'budget', '2038:2500,2040:2300', 'AM7', 14, 12, 24, 4.8, 65, 4.0, 0, 1, 'x0.95'],
  ['ryzen5-14600x', 'AMD Ryzen 5 14600X', 2038, 2040, 'mid', '2038:3700,2040:3300', 'AM7', 14, 16, 32, 5.1, 65, 4.0, 1, 0, 'x1.35'],
  ['ryzen9-14950x', 'AMD Ryzen 9 14950X', 2038, 2040, 'high', '2038:8800,2040:7800', 'AM7', 14, 32, 64, 5.1, 150, 4.0, 1, 0, 'x2.4'],
  ['ryzen5-15500', 'AMD Ryzen 5 15500', 2040, 2042, 'budget', '2040:2600,2042:2400', 'AM7', 15, 12, 24, 5.0, 65, 4.5, 0, 1, 'x0.95'],
  ['ryzen7-15700x', 'AMD Ryzen 7 15700X', 2040, 2042, 'mid', '2040:4800,2042:4300', 'AM7', 15, 20, 40, 5.2, 90, 4.5, 1, 0, 'x1.45'],
  ['ryzen9-15950x', 'AMD Ryzen 9 15950X', 2040, 2042, 'high', '2040:9000,2042:8200', 'AM7', 15, 32, 64, 5.3, 150, 4.5, 1, 0, 'x2.4'],
  ['core-ultra3-405', 'Intel Core Ultra 3 405', 2027, 2028, 'budget', '2027:1900,2028:1700', 'LGA1954', 16, 8, 8, 3.6, 65, 3.0, 0, 1, 'x0.9'],
  ['core-ultra5-445k', 'Intel Core Ultra 5 445K', 2027, 2028, 'mid', '2027:3500,2028:3100', 'LGA1954', 16, 18, 18, 4.4, 125, 3.0, 1, 0, 'x1.45'],
  ['core-ultra9-485k', 'Intel Core Ultra 9 485K', 2027, 2028, 'high', '2027:7200,2028:6400', 'LGA1954', 16, 40, 40, 4.2, 150, 3.0, 1, 0, 'x2.5'],
  ['core-ultra3-505', 'Intel Core Ultra 3 505', 2029, 2030, 'budget', '2029:2000,2030:1800', 'LGA1954', 17, 8, 8, 3.8, 65, 3.5, 0, 1, 'x0.9'],
  ['core-ultra5-545k', 'Intel Core Ultra 5 545K', 2029, 2030, 'mid', '2029:3600,2030:3200', 'LGA1954', 17, 20, 20, 4.6, 125, 3.5, 1, 0, 'x1.45'],
  ['core-ultra9-585k', 'Intel Core Ultra 9 585K', 2029, 2030, 'high', '2029:7400,2030:6600', 'LGA1954', 17, 40, 40, 4.4, 150, 3.5, 1, 0, 'x2.5'],
  ['core-ultra5-625', 'Intel Core Ultra 5 625', 2031, 2032, 'budget', '2031:2100,2032:1900', 'LGA2551', 18, 12, 12, 3.8, 65, 4.0, 0, 1, 'x0.95'],
  ['core-ultra5-645k', 'Intel Core Ultra 5 645K', 2031, 2032, 'mid', '2031:3700,2032:3300', 'LGA2551', 18, 20, 20, 4.8, 125, 4.0, 1, 0, 'x1.45'],
  ['core-ultra9-685k', 'Intel Core Ultra 9 685K', 2031, 2032, 'high', '2031:7600,2032:6800', 'LGA2551', 18, 48, 48, 4.6, 150, 4.0, 1, 0, 'x2.5'],
  ['core-ultra5-725', 'Intel Core Ultra 5 725', 2033, 2035, 'budget', '2033:2200,2035:1900', 'LGA2551', 19, 12, 12, 4.0, 65, 4.5, 0, 1, 'x0.95'],
  ['core-ultra5-745k', 'Intel Core Ultra 5 745K', 2033, 2035, 'mid', '2033:3800,2035:3300', 'LGA2551', 19, 24, 24, 4.9, 125, 4.5, 1, 0, 'x1.45'],
  ['core-ultra9-790k', 'Intel Core Ultra 9 790K', 2033, 2035, 'high', '2033:7800,2035:6800', 'LGA2551', 19, 48, 48, 4.8, 150, 4.5, 1, 0, 'x2.5'],
  ['core-ultra5-825', 'Intel Core Ultra 5 825', 2036, 2038, 'budget', '2036:2300,2038:2000', 'LGA2896', 20, 16, 16, 4.0, 55, 5.0, 0, 1, 'x0.95'],
  ['core-ultra7-865k', 'Intel Core Ultra 7 865K', 2036, 2038, 'mid', '2036:4500,2038:3900', 'LGA2896', 20, 28, 28, 5.0, 105, 5.0, 1, 0, 'x1.5'],
  ['core-ultra9-890k', 'Intel Core Ultra 9 890K', 2036, 2038, 'high', '2036:8000,2038:7000', 'LGA2896', 20, 52, 52, 4.9, 140, 5.0, 1, 0, 'x2.5'],
  ['core-ultra5-925', 'Intel Core Ultra 5 925', 2039, 2042, 'budget', '2039:2400,2042:2100', 'LGA2896', 21, 16, 16, 4.2, 55, 5.5, 0, 1, 'x0.95'],
  ['core-ultra7-965k', 'Intel Core Ultra 7 965K', 2039, 2042, 'mid', '2039:4700,2042:4100', 'LGA2896', 21, 32, 32, 5.1, 105, 5.5, 1, 0, 'x1.5'],
  ['core-ultra9-990k', 'Intel Core Ultra 9 990K', 2039, 2042, 'high', '2039:8300,2042:7400', 'LGA2896', 21, 56, 56, 5.0, 140, 5.5, 1, 0, 'x2.5']
];
for (const c of CPUS) {
  const [id, name, from, to, tier, price, socket, gen, cores, threads, ghz, tdp, igpu, unlocked, box, sc] = c;
  add('cpu', id, name, from, to, tier, price, { socket, gen, cores, threads, ghz, tdp, igpu, unlocked: !!unlocked, box: !!box, score: score(sc, from, 'cpu') });
}
// laptop and Mac processors: only inside a machine
const MCPUS = [
  ['core2duo-t5500', 'Intel Core 2 Duo T5500', 2006, 2008, 2, 2, 1.66, 34, 0, 0.75],
  ['i5-520m', 'Intel Core i5-520M', 2010, 2011, 2, 4, 2.4, 35, 0.3, 2.1],
  ['i5-2410m', 'Intel Core i5-2410M', 2011, 2012, 2, 4, 2.3, 35, 0.5, 2.6],
  ['i5-3210m', 'Intel Core i5-3210M', 2012, 2013, 2, 4, 2.5, 35, 0.8, 3.4],
  ['i5-4250u', 'Intel Core i5-4250U', 2013, 2014, 2, 4, 1.3, 15, 1.1, 2.9],
  ['i5-5200u', 'Intel Core i5-5200U', 2015, 2016, 2, 4, 2.2, 15, 1.1, 3.1],
  ['i5-5257u', 'Intel Core i5-5257U', 2015, 2016, 2, 4, 2.7, 28, 1.6, 3.6],
  ['i5-6200u', 'Intel Core i5-6200U', 2016, 2017, 2, 4, 2.3, 15, 1.3, 3.3],
  ['i7-7700hq', 'Intel Core i7-7700HQ', 2017, 2018, 4, 8, 2.8, 45, 1.3, 6.9],
  ['i5-8250u', 'Intel Core i5-8250U', 2018, 2019, 4, 8, 1.6, 15, 1.4, 6.1],
  ['i7-8750h', 'Intel Core i7-8750H', 2018, 2019, 6, 12, 2.2, 45, 1.4, 10.3],
  ['i7-1165g7', 'Intel Core i7-1165G7', 2020, 2021, 4, 8, 2.8, 28, 4.0, 10.5],
  ['ryzen7-5800u', 'AMD Ryzen 7 5800U', 2021, 2022, 8, 16, 1.9, 15, 3.0, 18.5],
  ['i7-1260p', 'Intel Core i7-1260P', 2022, 2023, 12, 16, 2.1, 28, 4.2, 17.5],
  ['ryzen9-7940hs', 'AMD Ryzen 9 7940HS', 2023, 2024, 8, 16, 4.0, 45, 6.5, 30.0],
  ['core-ultra7-155h', 'Intel Core Ultra 7 155H', 2024, 2025, 16, 22, 1.4, 28, 6.0, 25.0],
  ['ryzen-ai9-hx370', 'AMD Ryzen AI 9 HX 370', 2025, 2026, 12, 24, 2.0, 28, 8.0, 35.0],
  ['core-ultra9-275hx', 'Intel Core Ultra 9 275HX', 2025, 2026, 24, 24, 2.7, 55, 1.5, 58.0],
  ['apple-m1', 'Apple M1', 2020, 2022, 8, 8, 3.2, 15, 5.0, 14.5],
  ['apple-m1-pro', 'Apple M1 Pro', 2021, 2023, 10, 10, 3.2, 30, 11.0, 22.0],
  ['apple-m2', 'Apple M2', 2022, 2024, 8, 8, 3.5, 15, 6.5, 15.5],
  ['apple-m3', 'Apple M3', 2023, 2024, 8, 8, 4.05, 15, 8.5, 19.0],
  ['apple-m4', 'Apple M4', 2024, 2026, 10, 10, 4.4, 20, 10.0, 25.0],
  ['apple-m4-pro', 'Apple M4 Pro', 2024, 2026, 14, 14, 4.5, 40, 18.0, 38.0],
  ['apple-m5', 'Apple M5', 2025, 2026, 10, 10, 4.6, 20, 14.0, 29.0],
  ['nvidia-gb10', 'NVIDIA GB10 Grace Blackwell', 2025, 2026, 20, 20, 3.9, 140, 40.0, 30.0],
  ['apple-m6', 'Apple M6', 2027, 2029, 12, 12, 4.8, 20, 'x0.75', 'x1.0'],
  ['ryzen-ai9-hx570', 'AMD Ryzen AI 9 HX 570', 2027, 2029, 16, 32, 2.2, 28, 'x0.6', 'x1.2'],
  ['core-ultra7-465h', 'Intel Core Ultra 7 465H', 2027, 2029, 16, 22, 2.0, 28, 'x0.5', 'x1.0'],
  ['apple-m8', 'Apple M8', 2030, 2032, 12, 12, 5.0, 20, 'x0.75', 'x1.0'],
  ['apple-m8-max', 'Apple M8 Max', 2030, 2032, 18, 18, 5.0, 60, 'x2.0', 'x1.8'],
  ['ryzen-ai9-hx770', 'AMD Ryzen AI 9 HX 770', 2030, 2032, 16, 32, 2.4, 28, 'x0.6', 'x1.2'],
  ['nvidia-gx20', 'NVIDIA GX20 Grace Rubin', 2030, 2032, 24, 24, 4.0, 160, 'x2.0', 'x1.3'],
  ['apple-m10', 'Apple M10', 2033, 2035, 14, 14, 5.2, 20, 'x0.75', 'x1.0'],
  ['core-ultra7-665h', 'Intel Core Ultra 7 665H', 2033, 2035, 20, 26, 2.2, 28, 'x0.5', 'x1.0'],
  ['apple-m12', 'Apple M12', 2036, 2038, 16, 16, 5.4, 20, 'x0.75', 'x1.0'],
  ['ryzen-ai9-hx1170', 'AMD Ryzen AI 9 HX 1170', 2036, 2038, 20, 40, 2.6, 28, 'x0.6', 'x1.2'],
  ['apple-m14', 'Apple M14', 2039, 2042, 16, 16, 5.6, 20, 'x0.75', 'x1.0'],
  ['core-ultra7-965h', 'Intel Core Ultra 7 965H', 2039, 2042, 24, 30, 2.4, 25, 'x0.5', 'x1.0']
];
for (const c of MCPUS) {
  const [id, name, from, to, cores, threads, ghz, tdp, ig, sc] = c;
  add('cpu', id, name, from, to, 'mid', [[from, 0]], { socket: name.startsWith('Apple') ? 'Apple' : id === 'core2duo-t5500' ? 'mPGA478' : 'BGA', gen: 0, cores, threads, ghz, tdp,
    igpu: score(ig, from, 'gpu'), unlocked: false, box: true, score: score(sc, from, 'cpu') }, { machine: true });
}

// ── boards: [id, name, from, to, tier, price, socket, chipset, ram, slots, maxGB, m2, pcie16, form, sata, gens, biosGens] ──
const BOARDS = [
  ['asus-p7h55-m', 'ASUS P7H55-M', 2010, 2011, 'budget', '2010:900,2011:750', 'LGA1156', 'H55', 'ddr3', 4, 16, '', 1, 'matx', 2, [1], []],
  ['gigabyte-p55-ud3', 'Gigabyte GA-P55-UD3', 2010, 2011, 'mid', '2010:1300,2011:1100', 'LGA1156', 'P55', 'ddr3', 4, 16, '', 2, 'atx', 2, [1], []],
  ['asus-p7p55d-e-pro', 'ASUS P7P55D-E Pro', 2010, 2011, 'high', '2010:2000,2011:1700', 'LGA1156', 'P55', 'ddr3', 4, 16, '', 2, 'atx', 3, [1], []],
  ['asrock-870-extreme3', 'ASRock 870 Extreme3', 2010, 2011, 'budget', '2010:800,2011:700', 'AM3', '870', 'ddr3', 4, 16, '', 1, 'atx', 3, [1], []],
  ['asus-m4a87td-evo', 'ASUS M4A87TD EVO', 2010, 2011, 'mid', '2010:1200,2011:1000', 'AM3', '870', 'ddr3', 4, 16, '', 2, 'atx', 3, [1], []],
  ['asus-crosshair-iv-formula', 'ASUS Crosshair IV Formula', 2010, 2011, 'high', '2010:2300,2011:2000', 'AM3', '890FX', 'ddr3', 4, 16, '', 2, 'atx', 3, [1], []],
  ['asrock-h61m-dgs', 'ASRock H61M-DGS', 2011, 2013, 'budget', '2011:550,2013:480', 'LGA1155', 'H61', 'ddr3', 2, 16, '', 1, 'matx', 2, [2], [3]],
  ['asus-p8h67-m', 'ASUS P8H67-M', 2011, 2012, 'mid', '2011:1000,2012:900', 'LGA1155', 'H67', 'ddr3', 4, 32, '', 1, 'matx', 3, [2], [3]],
  ['asus-p8z68-v', 'ASUS P8Z68-V', 2011, 2013, 'mid', '2011:1500,2013:1300', 'LGA1155', 'Z68', 'ddr3', 4, 32, '', 2, 'atx', 3, [2], [3]],
  ['msi-z68a-gd65', 'MSI Z68A-GD65', 2011, 2012, 'high', '2011:1800,2012:1600', 'LGA1155', 'Z68', 'ddr3', 4, 32, '', 2, 'atx', 3, [2], [3]],
  ['asus-p8z77-v-lx', 'ASUS P8Z77-V LX', 2012, 2013, 'mid', '2012:1200,2013:1100', 'LGA1155', 'Z77', 'ddr3', 4, 32, '', 2, 'atx', 3, [2, 3], []],
  ['asus-p8z77-v-deluxe', 'ASUS P8Z77-V Deluxe', 2012, 2013, 'high', '2012:2500,2013:2200', 'LGA1155', 'Z77', 'ddr3', 4, 32, '', 3, 'atx', 3, [2, 3], []],
  ['msi-760gm-p23', 'MSI 760GM-P23', 2012, 2016, 'budget', '2012:600,2016:500', 'AM3+', '760G', 'ddr3', 2, 16, '', 1, 'matx', 2, [1], []],
  ['asus-m5a97', 'ASUS M5A97', 2012, 2015, 'mid', '2012:1000,2015:900', 'AM3+', '970', 'ddr3', 4, 32, '', 2, 'atx', 3, [1], []],
  ['gigabyte-990fxa-ud3', 'Gigabyte GA-990FXA-UD3', 2012, 2015, 'high', '2012:1600,2015:1400', 'AM3+', '990FX', 'ddr3', 4, 32, '', 2, 'atx', 3, [1], []],
  ['asrock-h81m-dgs', 'ASRock H81M-DGS', 2013, 2015, 'budget', '2013:500,2015:450', 'LGA1150', 'H81', 'ddr3', 2, 16, '', 1, 'matx', 3, [4], []],
  ['msi-h87-g43', 'MSI H87-G43', 2013, 2014, 'mid', '2013:1100,2014:1000', 'LGA1150', 'H87', 'ddr3', 4, 32, '', 1, 'atx', 3, [4], []],
  ['asus-z87-a', 'ASUS Z87-A', 2013, 2014, 'mid', '2013:1500,2014:1350', 'LGA1150', 'Z87', 'ddr3', 4, 32, '', 2, 'atx', 3, [4], []],
  ['asus-maximus-vi-hero', 'ASUS Maximus VI Hero', 2013, 2014, 'high', '2013:2200,2014:2000', 'LGA1150', 'Z87', 'ddr3', 4, 32, '', 2, 'atx', 3, [4], []],
  ['asus-z97-a', 'ASUS Z97-A', 2014, 2015, 'mid', '2014:1500,2015:1400', 'LGA1150', 'Z97', 'ddr3', 4, 32, '2', 2, 'atx', 3, [4], []],
  ['gigabyte-z97x-gaming-5', 'Gigabyte GA-Z97X-Gaming 5', 2014, 2015, 'high', '2014:1900,2015:1700', 'LGA1150', 'Z97', 'ddr3', 4, 32, '2', 2, 'atx', 3, [4], []],
  ['asrock-h110m-hds', 'ASRock H110M-HDS', 2015, 2017, 'budget', '2015:600,2017:550', 'LGA1151', 'H110', 'ddr4', 2, 32, '', 1, 'matx', 3, [6], [7]],
  ['msi-b150m-mortar', 'MSI B150M MORTAR', 2015, 2016, 'mid', '2015:1000,2016:950', 'LGA1151', 'B150', 'ddr4', 4, 64, '3', 1, 'matx', 3, [6], [7]],
  ['asus-z170-a', 'ASUS Z170-A', 2015, 2016, 'mid', '2015:1600,2016:1500', 'LGA1151', 'Z170', 'ddr4', 4, 64, '3', 2, 'atx', 3, [6], [7]],
  ['gigabyte-z170x-gaming-7', 'Gigabyte GA-Z170X-Gaming 7', 2015, 2016, 'high', '2015:2600,2016:2300', 'LGA1151', 'Z170', 'ddr4', 4, 64, '3,3', 3, 'atx', 3, [6], [7]],
  ['msi-b250m-pro-vdh', 'MSI B250M PRO-VDH', 2017, 2017, 'mid', 900, 'LGA1151', 'B250', 'ddr4', 4, 64, '3', 1, 'matx', 3, [6, 7], []],
  ['asus-prime-z270-a', 'ASUS PRIME Z270-A', 2017, 2017, 'high', 1800, 'LGA1151', 'Z270', 'ddr4', 4, 64, '3,3', 2, 'atx', 3, [6, 7], []],
  ['asrock-a320m-hdv', 'ASRock A320M-HDV', 2017, 2019, 'budget', '2017:550,2019:500', 'AM4', 'A320', 'ddr4', 2, 32, '3', 1, 'matx', 3, [1, 2], [3]],
  ['asus-prime-b350-plus', 'ASUS PRIME B350-PLUS', 2017, 2018, 'mid', '2017:1100,2018:1000', 'AM4', 'B350', 'ddr4', 4, 64, '3', 2, 'atx', 3, [1], [2, 3, 5]],
  ['asus-crosshair-vi-hero', 'ASUS ROG Crosshair VI Hero', 2017, 2018, 'high', '2017:2900,2018:2500', 'AM4', 'X370', 'ddr4', 4, 64, '3', 2, 'atx', 3, [1], [2, 3, 5]],
  ['asrock-h310m-hdv', 'ASRock H310M-HDV', 2018, 2019, 'budget', '2018:650,2019:600', 'LGA1151 v2', 'H310', 'ddr4', 2, 32, '', 1, 'matx', 3, [8], [9]],
  ['msi-b360m-mortar', 'MSI B360M MORTAR', 2018, 2019, 'mid', '2018:1000,2019:950', 'LGA1151 v2', 'B360', 'ddr4', 4, 64, '3,3', 1, 'matx', 3, [8], [9]],
  ['asus-prime-z370-a', 'ASUS PRIME Z370-A', 2018, 2018, 'high', 1800, 'LGA1151 v2', 'Z370', 'ddr4', 4, 64, '3,3', 2, 'atx', 3, [8], [9]],
  ['msi-z390-a-pro', 'MSI Z390-A PRO', 2019, 2019, 'mid', 1500, 'LGA1151 v2', 'Z390', 'ddr4', 4, 64, '3,3', 2, 'atx', 3, [8, 9], []],
  ['asus-rog-strix-z390-e', 'ASUS ROG STRIX Z390-E GAMING', 2019, 2019, 'high', 2800, 'LGA1151 v2', 'Z390', 'ddr4', 4, 64, '3,3', 2, 'atx', 3, [8, 9], []],
  ['msi-b450-tomahawk', 'MSI B450 TOMAHAWK', 2018, 2021, 'mid', '2018:1100,2021:1000', 'AM4', 'B450', 'ddr4', 4, 64, '3', 1, 'atx', 3, [1, 2], [3, 5]],
  ['asus-rog-strix-x470-f', 'ASUS ROG STRIX X470-F GAMING', 2018, 2019, 'high', '2018:2300,2019:2000', 'AM4', 'X470', 'ddr4', 4, 64, '3,3', 2, 'atx', 3, [1, 2], [3, 5]],
  ['asus-rog-strix-x570-e', 'ASUS ROG STRIX X570-E GAMING', 2019, 2022, 'high', '2019:3400,2022:2800', 'AM4', 'X570', 'ddr4', 4, 128, '4,4', 2, 'atx', 3, [2, 3], [5]],
  ['gigabyte-b550m-ds3h', 'Gigabyte B550M DS3H', 2020, 2023, 'budget', '2020:1000,2023:900', 'AM4', 'B550', 'ddr4', 4, 128, '4,3', 1, 'matx', 3, [3, 5], []],
  ['msi-b550-tomahawk', 'MSI MAG B550 TOMAHAWK', 2020, 2023, 'mid', '2020:1900,2023:1500', 'AM4', 'B550', 'ddr4', 4, 128, '4,3', 2, 'atx', 3, [3, 5], []],
  ['asrock-a520m-hdv', 'ASRock A520M-HDV', 2020, 2024, 'budget', '2020:800,2024:700', 'AM4', 'A520', 'ddr4', 2, 64, '3', 1, 'matx', 3, [3, 5], []],
  ['asrock-h410m-hdv', 'ASRock H410M-HDV', 2020, 2021, 'budget', '2020:750,2021:700', 'LGA1200', 'H410', 'ddr4', 2, 64, '', 1, 'matx', 3, [10], []],
  ['msi-mag-b460-tomahawk', 'MSI MAG B460 TOMAHAWK', 2020, 2020, 'mid', 1400, 'LGA1200', 'B460', 'ddr4', 4, 128, '3,3', 2, 'atx', 3, [10], []],
  ['msi-b560m-pro', 'MSI B560M PRO', 2021, 2021, 'mid', 1200, 'LGA1200', 'B560', 'ddr4', 4, 128, '4,3', 1, 'matx', 3, [10, 11], []],
  ['asus-rog-strix-z490-e', 'ASUS ROG STRIX Z490-E GAMING', 2020, 2021, 'high', '2020:3300,2021:3000', 'LGA1200', 'Z490', 'ddr4', 4, 128, '3,3', 2, 'atx', 3, [10], [11]],
  ['asus-prime-h610m-e-d4', 'ASUS PRIME H610M-E D4', 2022, 2024, 'budget', '2022:950,2024:850', 'LGA1700', 'H610', 'ddr4', 2, 64, '4', 1, 'matx', 3, [12], [13, 14]],
  ['msi-pro-b660m-a-ddr4', 'MSI PRO B660M-A DDR4', 2022, 2023, 'mid', '2022:1600,2023:1400', 'LGA1700', 'B660', 'ddr4', 4, 128, '4,4', 1, 'matx', 3, [12], [13, 14]],
  ['asus-prime-z690-p', 'ASUS PRIME Z690-P', 2022, 2023, 'high', '2022:2400,2023:2100', 'LGA1700', 'Z690', 'ddr5', 4, 128, '4,4,4', 2, 'atx', 3, [12], [13, 14]],
  ['msi-pro-b760m-a-ddr4', 'MSI PRO B760M-A DDR4', 2023, 2025, 'mid', '2023:1500,2025:1300', 'LGA1700', 'B760', 'ddr4', 4, 128, '4,4', 1, 'matx', 3, [12, 13, 14], []],
  ['gigabyte-b760-gaming-x-ddr5', 'Gigabyte B760 GAMING X DDR5', 2023, 2025, 'mid', '2023:1900,2025:1700', 'LGA1700', 'B760', 'ddr5', 4, 192, '4,4', 1, 'atx', 3, [12, 13, 14], []],
  ['asus-tuf-z790-plus', 'ASUS TUF GAMING Z790-PLUS WIFI', 2023, 2025, 'high', '2023:3100,2025:2700', 'LGA1700', 'Z790', 'ddr5', 4, 192, '4,4,4,4', 2, 'atx', 3, [12, 13, 14], []],
  ['gigabyte-a620m-s2h', 'Gigabyte A620M S2H', 2023, 2026, 'budget', '2023:1200,2026:1050', 'AM5', 'A620', 'ddr5', 2, 96, '4', 1, 'matx', 3, [7, 8, 9], []],
  ['msi-pro-b650m-a', 'MSI PRO B650M-A WIFI', 2023, 2026, 'budget', '2023:1800,2026:1500', 'AM5', 'B650', 'ddr5', 4, 192, '4,4', 1, 'matx', 3, [7, 8, 9], []],
  ['asus-tuf-b650-plus', 'ASUS TUF GAMING B650-PLUS WIFI', 2023, 2025, 'mid', '2023:2300,2025:2000', 'AM5', 'B650', 'ddr5', 4, 192, '5,4', 2, 'atx', 3, [7], [8, 9]],
  ['asus-rog-strix-x670e-e', 'ASUS ROG STRIX X670E-E GAMING WIFI', 2022, 2024, 'high', '2022:6200,2024:5000', 'AM5', 'X670E', 'ddr5', 4, 192, '5,5,4,4', 2, 'atx', 3, [7], [8, 9]],
  ['asus-tuf-b850-plus', 'ASUS TUF GAMING B850-PLUS WIFI', 2025, 2026, 'mid', '2025:2600,2026:2400', 'AM5', 'B850', 'ddr5', 4, 256, '5,4,4', 2, 'atx', 3, [7, 8, 9], []],
  ['msi-mag-x870e-tomahawk', 'MSI MAG X870E TOMAHAWK WIFI', 2025, 2026, 'high', '2025:4000,2026:3600', 'AM5', 'X870E', 'ddr5', 4, 256, '5,5,4,4', 2, 'atx', 3, [7, 8, 9], []],
  ['msi-pro-b860m-a', 'MSI PRO B860M-A WIFI', 2025, 2026, 'budget', '2025:1800,2026:1600', 'LGA1851', 'B860', 'ddr5', 4, 256, '5,4', 1, 'matx', 3, [15], []],
  ['asus-prime-z890-p', 'ASUS PRIME Z890-P WIFI', 2025, 2026, 'mid', '2025:2800,2026:2500', 'LGA1851', 'Z890', 'ddr5', 4, 256, '5,4,4', 2, 'atx', 3, [15], []],
  ['asus-rog-maximus-z890-hero', 'ASUS ROG MAXIMUS Z890 HERO', 2025, 2026, 'high', '2025:7200,2026:6500', 'LGA1851', 'Z890', 'ddr5', 4, 256, '5,5,4,4,4', 2, 'atx', 3, [15], []],
  // forecast
  ['gigabyte-b950m-ds3h', 'Gigabyte B950M DS3H', 2027, 2030, 'budget', '2027:1700,2030:1500', 'AM5', 'B950', 'ddr5', 4, 256, '5,4', 1, 'matx', 3, [7, 8, 9, 10, 11], []],
  ['asus-tuf-b950-plus', 'ASUS TUF GAMING B950-PLUS WIFI', 2027, 2030, 'mid', '2027:2700,2030:2400', 'AM5', 'B950', 'ddr5', 4, 256, '5,5,4', 2, 'atx', 3, [9, 10, 11], []],
  ['asus-rog-crosshair-x970-hero', 'ASUS ROG CROSSHAIR X970 HERO', 2027, 2030, 'high', '2027:6800,2030:6000', 'AM5', 'X970', 'ddr5', 4, 256, '5,5,5,4', 2, 'atx', 3, [9, 10, 11], []],
  ['msi-pro-b960m-a', 'MSI PRO B960M-A WIFI', 2027, 2030, 'budget', '2027:1800,2030:1600', 'LGA1954', 'B960', 'ddr5', 4, 256, '5,4', 1, 'matx', 3, [16, 17], []],
  ['asus-prime-z990-p', 'ASUS PRIME Z990-P WIFI', 2027, 2030, 'mid', '2027:2900,2030:2600', 'LGA1954', 'Z990', 'ddr5', 4, 256, '5,5,4', 2, 'atx', 3, [16, 17], []],
  ['asus-rog-maximus-z990-hero', 'ASUS ROG MAXIMUS Z990 HERO', 2027, 2030, 'high', '2027:7300,2030:6500', 'LGA1954', 'Z990', 'ddr5', 4, 256, '5,5,5,4', 2, 'atx', 3, [16, 17], []],
  ['gigabyte-b1050m-ds3h', 'Gigabyte B1050M DS3H', 2031, 2037, 'budget', '2031:1800,2037:1500', 'AM6', 'B1050', 'ddr6', 4, 384, '6,5', 1, 'matx', 3, [12, 13], []],
  ['msi-mag-b1050-tomahawk', 'MSI MAG B1050 TOMAHAWK WIFI', 2031, 2037, 'mid', '2031:2800,2037:2400', 'AM6', 'B1050', 'ddr6', 4, 384, '6,6,5', 2, 'atx', 3, [12, 13], []],
  ['asus-proart-x1070', 'ASUS ProArt X1070-CREATOR WIFI', 2031, 2037, 'high', '2031:6800,2037:5800', 'AM6', 'X1070', 'ddr6', 4, 512, '6,6,6,5', 2, 'atx', 3, [12, 13], []],
  ['gigabyte-b1160m-ds3h', 'Gigabyte B1160M DS3H', 2031, 2035, 'budget', '2031:1900,2035:1600', 'LGA2551', 'B1160', 'ddr6', 4, 384, '6,5', 1, 'matx', 3, [18, 19], []],
  ['asus-prime-z1190-p', 'ASUS PRIME Z1190-P WIFI', 2031, 2035, 'mid', '2031:3000,2035:2600', 'LGA2551', 'Z1190', 'ddr6', 4, 384, '6,6,5', 2, 'atx', 3, [18, 19], []],
  ['asus-rog-maximus-z1190-hero', 'ASUS ROG MAXIMUS Z1190 HERO', 2031, 2035, 'high', '2031:7500,2035:6600', 'LGA2551', 'Z1190', 'ddr6', 4, 512, '6,6,6,5', 2, 'atx', 3, [18], [19]],
  ['gigabyte-b1250m-ds3h', 'Gigabyte B1250M DS3H', 2038, 2042, 'budget', '2038:1900,2042:1700', 'AM7', 'B1250', 'ddr6', 4, 512, '7,6', 1, 'matx', 3, [14, 15], []],
  ['msi-mag-b1250-tomahawk', 'MSI MAG B1250 TOMAHAWK WIFI', 2038, 2042, 'mid', '2038:2900,2042:2600', 'AM7', 'B1250', 'ddr6', 4, 512, '7,6,6', 2, 'atx', 3, [14, 15], []],
  ['asus-rog-crosshair-x1270-hero', 'ASUS ROG CROSSHAIR X1270 HERO', 2038, 2042, 'high', '2038:7000,2042:6300', 'AM7', 'X1270', 'ddr6', 4, 768, '7,7,6,6', 2, 'atx', 3, [14], [15]],
  ['msi-pro-b1360m-a', 'MSI PRO B1360M-A WIFI', 2036, 2042, 'budget', '2036:2000,2042:1700', 'LGA2896', 'B1360', 'ddr6', 4, 512, '7,6', 1, 'matx', 3, [20, 21], []],
  ['asus-prime-z1390-p', 'ASUS PRIME Z1390-P WIFI', 2036, 2042, 'mid', '2036:3100,2042:2700', 'LGA2896', 'Z1390', 'ddr6', 4, 512, '7,6,6', 2, 'atx', 3, [20, 21], []],
  ['asus-rog-maximus-z1390-extreme', 'ASUS ROG MAXIMUS Z1390 EXTREME', 2036, 2042, 'high', '2036:9000,2042:8000', 'LGA2896', 'Z1390', 'ddr6', 4, 768, '7,7,6,6', 2, 'atx', 3, [20], [21]]
];
const m2 = (s) => (s ? String(s).split(',').map(Number) : []);
for (const b of BOARDS) {
  const [id, name, from, to, tier, price, socket, chipset, ram, ramSlots, maxRamGB, m2s, pcie16, form, sata, gens, biosGens] = b;
  add('board', id, name, from, to, tier, price, { socket, chipset, ram, ramSlots, maxRamGB, m2: m2(m2s), pcie16, form, sata, gens, biosGens, bios: 1 });
}
// laptop and Mac boards (inside a machine): [id, name, from, to, socket, chipset, ram, slots (0 = soldered), maxGB, m2, sata, bays]
const LBOARDS = [
  ['intel-945gm', 'Intel 945GM', 2006, 2008, 'mPGA478', '945GM', 'ddr2', 2, 4, '', 1, { '2.5': 1 }],
  ['laptop-hm55', 'Intel HM55 laptop board', 2010, 2011, 'BGA', 'HM55', 'ddr3', 2, 8, '', 2, { '2.5': 1 }],
  ['laptop-hm65', 'Intel HM65 laptop board', 2011, 2013, 'BGA', 'HM65', 'ddr3', 2, 16, '', 3, { '2.5': 1 }],
  ['apple-imac-2013', 'Apple iMac board (2013)', 2013, 2015, 'LGA1150', 'H87', 'ddr3', 4, 32, '', 3, { '3.5': 1 }],
  ['apple-mba-2013', 'Apple MacBook board (2013)', 2013, 2016, 'BGA', 'Apple', 'lpddr3', 0, 16, '', 0, { blade: 1 }],
  ['laptop-broadwell-u', 'Intel Broadwell-U laptop board', 2015, 2016, 'BGA', 'Broadwell-U', 'lpddr3', 0, 8, '2', 3, {}],
  ['laptop-ddr3l-2016', 'Intel Skylake-U laptop board', 2016, 2017, 'BGA', 'Skylake-U', 'ddr3', 1, 16, '', 3, { '2.5': 1 }],
  ['laptop-ddr4-2017', 'Intel HM175 laptop board', 2017, 2020, 'BGA', 'HM175', 'ddr4', 2, 32, '3', 3, { '2.5': 1 }],
  ['apple-t2-2018', 'Apple MacBook Pro board (T2)', 2018, 2019, 'BGA', 'Apple T2', 'ddr4', 0, 32, '', 0, { soldered: 1 }],
  ['laptop-lpddr4x-2020', 'Intel Tiger Lake laptop board', 2020, 2021, 'BGA', 'Tiger Lake', 'lpddr4x', 0, 32, '3', 0, {}],
  ['laptop-ddr4-2021', 'DDR4 laptop board (2021)', 2021, 2023, 'BGA', 'SoC', 'ddr4', 2, 64, '4', 0, {}],
  ['apple-silicon', 'Apple silicon board', 2020, 2026, 'Apple', 'Apple', 'unified', 0, 128, '', 0, { soldered: 1 }],
  ['nvidia-gb10-board', 'NVIDIA GB10 board', 2025, 2026, 'BGA', 'GB10', 'unified', 0, 128, '5', 0, {}],
  ['laptop-ddr5-2023', 'DDR5 laptop board (2023)', 2023, 2026, 'BGA', 'SoC', 'ddr5', 2, 96, '4,4', 0, {}],
  ['laptop-lpddr5x-2024', 'LPDDR5X laptop board (2024)', 2024, 2026, 'BGA', 'SoC', 'lpddr5x', 0, 64, '4', 0, {}],
  ['laptop-camm2-2027', 'CAMM2 laptop board (2027)', 2027, 2031, 'BGA', 'SoC', 'lpddr5x', 1, 128, '5', 0, {}],
  ['laptop-ddr5-2027', 'DDR5 laptop board (2027)', 2027, 2031, 'BGA', 'SoC', 'ddr5', 2, 128, '5,4', 0, {}],
  ['apple-silicon-2027', 'Apple silicon board (2027)', 2027, 2042, 'Apple', 'Apple', 'unified', 0, 512, '', 0, { soldered: 1 }],
  ['nvidia-gx20-board', 'NVIDIA GX20 board', 2030, 2032, 'BGA', 'GX20', 'unified', 0, 512, '6', 0, {}],
  ['laptop-camm2-2032', 'CAMM2 laptop board (2032)', 2032, 2042, 'BGA', 'SoC', 'lpddr6', 1, 256, '6', 0, {}],
  ['laptop-lpddr6-2032', 'LPDDR6 laptop board (2032)', 2032, 2042, 'BGA', 'SoC', 'lpddr6', 0, 256, '6', 0, {}]
];
for (const b of LBOARDS) {
  const [id, name, from, to, socket, chipset, ram, ramSlots, maxRamGB, m2s, sata, bays] = b;
  add('board', id, name, from, to, 'mid', [[from, 0]], { socket, chipset, ram, ramSlots, maxRamGB, m2: m2(m2s), pcie16: 0, form: 'laptop', sata, gens: [], biosGens: [], bios: 1, bays }, { machine: true });
}

// ── RAM (one stick): [id, name, from, to, tier, price, ram, gb, mhz, form] ──
const RAMS = [
  ['ddr2-667-so-1g', 'Kingston 1 GB DDR2-667 SO-DIMM', 2006, 2011, 'mid', '2006:700,2011:300', 'ddr2', 1, 667, 'sodimm'],
  ['ddr2-667-so-2g', 'Kingston 2 GB DDR2-667 SO-DIMM', 2008, 2012, 'mid', '2008:700,2011:400,2012:400', 'ddr2', 2, 667, 'sodimm'],
  ['kingston-ddr3-1333-2g', 'Kingston ValueRAM 2 GB DDR3-1333', 2010, 2012, 'budget', '2010:300,2012:150', 'ddr3', 2, 1333, 'dimm'],
  ['corsair-xms3-ddr3-4g', 'Corsair XMS3 4 GB DDR3-1333', 2010, 2012, 'mid', '2010:500,2011:300,2012:220', 'ddr3', 4, 1333, 'dimm'],
  ['corsair-dominator-gt-ddr3-4g', 'Corsair Dominator GT 4 GB DDR3-2000', 2010, 2011, 'high', '2010:900,2011:550', 'ddr3', 4, 2000, 'dimm'],
  ['vengeance-ddr3-4g', 'Corsair Vengeance 4 GB DDR3-1600', 2011, 2015, 'mid', '2011:280,2013:240,2015:230', 'ddr3', 4, 1600, 'dimm'],
  ['gskill-ripjawsx-ddr3-8g', 'G.Skill Ripjaws X 8 GB DDR3-1600', 2012, 2015, 'high', '2012:450,2015:420', 'ddr3', 8, 1600, 'dimm'],
  ['kingston-ddr3-1600-4g', 'Kingston ValueRAM 4 GB DDR3-1600', 2013, 2016, 'budget', '2013:220,2016:200', 'ddr3', 4, 1600, 'dimm'],
  ['hyperx-fury-ddr3-8g', 'Kingston HyperX Fury 8 GB DDR3-1866', 2014, 2016, 'mid', '2014:500,2016:400', 'ddr3', 8, 1866, 'dimm'],
  ['kingston-ddr4-2133-4g', 'Kingston ValueRAM 4 GB DDR4-2133', 2015, 2018, 'budget', '2015:300,2016:200,2018:200', 'ddr4', 4, 2133, 'dimm'],
  ['vengeance-lpx-ddr4-8g', 'Corsair Vengeance LPX 8 GB DDR4-2400', 2015, 2019, 'mid', '2015:550,2016:420,2019:380', 'ddr4', 8, 2400, 'dimm'],
  ['gskill-ripjawsv-ddr4-8g', 'G.Skill Ripjaws V 8 GB DDR4-3200', 2016, 2020, 'high', '2016:600,2020:400', 'ddr4', 8, 3200, 'dimm'],
  ['vengeance-lpx-ddr4-16g', 'Corsair Vengeance LPX 16 GB DDR4-3000', 2016, 2020, 'high', '2016:1100,2018:900,2020:700', 'ddr4', 16, 3000, 'dimm'],
  ['gskill-ddr4-16g', 'G.Skill Ripjaws V 16 GB DDR4-3600', 2019, 2023, 'mid', '2019:900,2020:750,2021:700,2023:450', 'ddr4', 16, 3600, 'dimm'],
  ['kingston-ddr4-2666-8g', 'Kingston ValueRAM 8 GB DDR4-2666', 2019, 2020, 'budget', '2019:350,2020:320', 'ddr4', 8, 2666, 'dimm'],
  ['kingston-fury-beast-ddr4-16g', 'Kingston FURY Beast 16 GB DDR4-3200', 2022, 2026, 'mid', '2022:650,2024:450,2026:400', 'ddr4', 16, 3200, 'dimm'],
  ['kingston-fury-beast-ddr4-8g', 'Kingston FURY Beast 8 GB DDR4-3200', 2020, 2024, 'budget', '2020:400,2022:330,2024:250', 'ddr4', 8, 3200, 'dimm'],
  ['vengeance-lpx-ddr4-32g', 'Corsair Vengeance LPX 32 GB DDR4-3600', 2020, 2024, 'high', '2020:1900,2022:1300,2024:900', 'ddr4', 32, 3600, 'dimm'],
  ['kingston-fury-beast-ddr5-16g', 'Kingston FURY Beast 16 GB DDR5-4800', 2022, 2025, 'mid', '2022:1300,2023:750,2025:550', 'ddr5', 16, 4800, 'dimm'],
  ['kingston-fury-beast-ddr5-8g', 'Kingston FURY Beast 8 GB DDR5-5200', 2023, 2026, 'budget', '2023:450,2026:350', 'ddr5', 8, 5200, 'dimm'],
  ['vengeance-ddr5-16g', 'Corsair Vengeance 16 GB DDR5-6000', 2023, 2026, 'mid', '2023:900,2025:600,2026:550', 'ddr5', 16, 6000, 'dimm'],
  ['kingston-fury-ddr5-32g', 'Kingston FURY Beast 32 GB DDR5-6000', 2023, 2026, 'high', '2023:1500,2025:1000,2026:950', 'ddr5', 32, 6000, 'dimm'],
  ['gskill-trident-z5-ddr5-48g', 'G.Skill Trident Z5 48 GB DDR5-6400', 2024, 2026, 'high', '2024:1900,2026:1500', 'ddr5', 48, 6400, 'dimm'],
  ['kingston-ddr3-1333-so-2g', 'Kingston ValueRAM 2 GB DDR3-1333 SO-DIMM', 2010, 2012, 'budget', '2010:300,2012:160', 'ddr3', 2, 1333, 'sodimm'],
  ['kingston-ddr3-1600-so-4g', 'Kingston ValueRAM 4 GB DDR3-1600 SO-DIMM', 2011, 2015, 'mid', '2011:320,2015:250', 'ddr3', 4, 1600, 'sodimm'],
  ['crucial-ddr3l-1600-so-8g', 'Crucial 8 GB DDR3L-1600 SO-DIMM', 2013, 2017, 'high', '2013:600,2017:400', 'ddr3', 8, 1600, 'sodimm'],
  ['crucial-ddr4-2400-so-8g', 'Crucial 8 GB DDR4-2400 SO-DIMM', 2016, 2020, 'mid', '2016:450,2020:350', 'ddr4', 8, 2400, 'sodimm'],
  ['crucial-ddr4-3200-so-8g', 'Crucial 8 GB DDR4-3200 SO-DIMM', 2020, 2024, 'budget', '2020:400,2024:250', 'ddr4', 8, 3200, 'sodimm'],
  ['crucial-ddr4-3200-so-16g', 'Crucial 16 GB DDR4-3200 SO-DIMM', 2020, 2024, 'mid', '2020:800,2024:450', 'ddr4', 16, 3200, 'sodimm'],
  ['crucial-ddr5-4800-so-8g', 'Crucial 8 GB DDR5-4800 SO-DIMM', 2022, 2024, 'budget', '2022:600,2024:350', 'ddr5', 8, 4800, 'sodimm'],
  ['crucial-ddr5-5600-so-16g', 'Crucial 16 GB DDR5-5600 SO-DIMM', 2022, 2026, 'mid', '2022:1100,2024:600,2026:550', 'ddr5', 16, 5600, 'sodimm'],
  ['kingston-fury-impact-ddr5-32g', 'Kingston FURY Impact 32 GB DDR5-5600 SO-DIMM', 2023, 2026, 'high', '2023:1400,2026:1000', 'ddr5', 32, 5600, 'sodimm'],
  // forecast
  ['kingston-fury-beast-ddr5-16g-6400', 'Kingston FURY Beast 16 GB DDR5-6400', 2027, 2030, 'budget', '2027:700,2030:550', 'ddr5', 16, 6400, 'dimm'],
  ['kingston-fury-beast-ddr5-32g-7200', 'Kingston FURY Beast 32 GB DDR5-7200', 2027, 2030, 'mid', '2027:1400,2030:1000', 'ddr5', 32, 7200, 'dimm'],
  ['gskill-trident-z5-ddr5-64g', 'G.Skill Trident Z5 64 GB DDR5-8000', 2027, 2030, 'high', '2027:3000,2030:2000', 'ddr5', 64, 8000, 'dimm'],
  ['corsair-vengeance-ddr6-16g', 'Corsair Vengeance 16 GB DDR6-9600', 2031, 2034, 'budget', '2031:900,2034:550', 'ddr6', 16, 9600, 'dimm'],
  ['kingston-fury-beast-ddr6-32g', 'Kingston FURY Beast 32 GB DDR6-10600', 2031, 2035, 'mid', '2031:1800,2035:900', 'ddr6', 32, 10600, 'dimm'],
  ['kingston-ddr6-64g', 'Kingston FURY Renegade 64 GB DDR6-12800', 2031, 2037, 'high', '2031:3600,2033:2600,2037:1700', 'ddr6', 64, 12800, 'dimm'],
  ['corsair-vengeance-ddr6-32g', 'Corsair Vengeance 32 GB DDR6-12000', 2035, 2042, 'budget', '2035:900,2042:700', 'ddr6', 32, 12000, 'dimm'],
  ['kingston-fury-beast-ddr6-64g', 'Kingston FURY Beast 64 GB DDR6-14400', 2036, 2042, 'mid', '2036:2000,2042:1500', 'ddr6', 64, 14400, 'dimm'],
  ['gskill-trident-z7-ddr6-128g', 'G.Skill Trident Z7 128 GB DDR6-16000', 2037, 2042, 'high', '2037:4200,2042:3000', 'ddr6', 128, 16000, 'dimm'],
  ['crucial-ddr5-6400-so-32g', 'Crucial 32 GB DDR5-6400 SO-DIMM', 2027, 2031, 'mid', '2027:1300,2031:900', 'ddr5', 32, 6400, 'sodimm'],
  ['camm2-lpddr5x-32g', 'Crucial 32 GB LPDDR5X-8533 CAMM2', 2027, 2031, 'mid', '2027:1500,2031:1100', 'lpddr5x', 32, 8533, 'camm'],
  ['camm2-lpddr6-64g', 'Crucial 64 GB LPDDR6-12800 CAMM2', 2032, 2042, 'mid', '2032:2200,2042:1600', 'lpddr6', 64, 12800, 'camm']
];
for (const r of RAMS) {
  const [id, name, from, to, tier, price, ram, gb, mhz, form] = r;
  add('ram', id, name, from, to, tier, price, { ram, gb, mhz, form });
}
// soldered memory (inside a machine): [id, name, from, to, ram, gb, mhz]
const SRAMS = [
  ['lpddr3-4g', '4 GB LPDDR3-1600 (soldered)', 2013, 2016, 'lpddr3', 4, 1600],
  ['lpddr3-8g', '8 GB LPDDR3-1866 (soldered)', 2015, 2017, 'lpddr3', 8, 1866],
  ['ddr4-16g-soldered', '16 GB DDR4-2400 (soldered)', 2018, 2019, 'ddr4', 16, 2400],
  ['lpddr4x-16g', '16 GB LPDDR4X-4267 (soldered)', 2020, 2022, 'lpddr4x', 16, 4267],
  ['lpddr5x-32g', '32 GB LPDDR5X-7467 (soldered)', 2024, 2026, 'lpddr5x', 32, 7467],
  ['unified-8g', '8 GB unified memory', 2020, 2024, 'unified', 8, 4266],
  ['unified-16g', '16 GB unified memory', 2021, 2026, 'unified', 16, 6400],
  ['unified-24g', '24 GB unified memory', 2024, 2026, 'unified', 24, 7500],
  ['unified-128g-gb10', '128 GB unified memory (LPDDR5X)', 2025, 2026, 'unified', 128, 8533],
  ['unified-32g', '32 GB unified memory', 2027, 2031, 'unified', 32, 9600],
  ['unified-48g', '48 GB unified memory', 2030, 2034, 'unified', 48, 10600],
  ['unified-64g', '64 GB unified memory', 2033, 2038, 'unified', 64, 12800],
  ['unified-96g', '96 GB unified memory', 2036, 2042, 'unified', 96, 14400],
  ['unified-128g', '128 GB unified memory', 2039, 2042, 'unified', 128, 16000],
  ['unified-256g-gx20', '256 GB unified memory', 2030, 2032, 'unified', 256, 10600],
  ['lpddr6-32g', '32 GB LPDDR6-10667 (soldered)', 2032, 2036, 'lpddr6', 32, 10667],
  ['lpddr6-64g', '64 GB LPDDR6-12800 (soldered)', 2036, 2042, 'lpddr6', 64, 12800]
];
for (const r of SRAMS) {
  const [id, name, from, to, ram, gb, mhz] = r;
  add('ram', id, name, from, to, 'mid', [[from, 0]], { ram, gb, mhz, form: 'soldered' }, { machine: true });
}

// ── storage: [id, name, from, to, tier, price, type, gb, pcie, form, speed] ──
const STORAGE = [
  ['hdd-travelstar-160', 'Hitachi Travelstar 5K160 160 GB', 2006, 2010, 'mid', '2006:1100,2010:500', 'hdd', 160, 0, '2.5', 0.1],
  ['wd-scorpio-blue-320', 'WD Scorpio Blue 320 GB', 2010, 2012, 'budget', '2010:450,2012:380', 'hdd', 320, 0, '2.5', 0.12],
  ['seagate-momentus-500', 'Seagate Momentus 500 GB', 2011, 2013, 'mid', '2011:550,2013:450', 'hdd', 500, 0, '2.5', 0.13],
  ['wd-caviar-blue-500', 'WD Caviar Blue 500 GB', 2010, 2012, 'budget', '2010:450,2012:400', 'hdd', 500, 0, '3.5', 0.17],
  ['wd-blue-1t', 'WD Caviar Blue 1 TB', 2010, 2016, 'mid', '2010:700,2011:550,2016:450', 'hdd', 1000, 0, '3.5', 0.18],
  ['seagate-barracuda-2t', 'Seagate Barracuda 2 TB', 2011, 2015, 'high', '2011:900,2015:650', 'hdd', 2000, 0, '3.5', 0.19],
  ['seagate-barracuda-2t-2016', 'Seagate BarraCuda 2 TB (2016)', 2016, 2022, 'mid', '2016:650,2022:550', 'hdd', 2000, 0, '3.5', 0.2],
  ['seagate-barracuda-4t', 'Seagate BarraCuda 4 TB', 2018, 2024, 'high', '2018:1100,2024:900', 'hdd', 4000, 0, '3.5', 0.21],
  ['wd-red-plus-8t', 'WD Red Plus 8 TB', 2021, 2026, 'high', '2021:2500,2026:2200', 'hdd', 8000, 0, '3.5', 0.21],
  ['intel-x25m-80', 'Intel X25-M 80 GB', 2009, 2011, 'high', '2009:2500,2011:1300', 'sata-ssd', 80, 0, '2.5', 0.6],
  ['crucial-c300-128', 'Crucial RealSSD C300 128 GB', 2010, 2011, 'high', '2010:2800,2011:2000', 'sata-ssd', 128, 0, '2.5', 0.75],
  ['crucial-m4-64', 'Crucial m4 64 GB', 2011, 2013, 'budget', '2011:1000,2013:550', 'sata-ssd', 64, 0, '2.5', 0.75],
  ['crucial-m4-128', 'Crucial m4 128 GB', 2011, 2013, 'mid', '2011:1600,2013:900', 'sata-ssd', 128, 0, '2.5', 0.8],
  ['samsung-830-256', 'Samsung 830 256 GB', 2012, 2013, 'high', '2012:2200,2013:1500', 'sata-ssd', 256, 0, '2.5', 0.85],
  ['samsung-840-evo-120', 'Samsung 840 EVO 120 GB', 2013, 2014, 'budget', '2013:750,2014:600', 'sata-ssd', 120, 0, '2.5', 0.85],
  ['samsung-840-evo-250', 'Samsung 840 EVO 250 GB', 2013, 2014, 'mid', '2013:1300,2014:1000', 'sata-ssd', 250, 0, '2.5', 0.9],
  ['samsung-840-pro-512', 'Samsung 840 PRO 512 GB', 2013, 2014, 'high', '2013:3500,2014:2500', 'sata-ssd', 512, 0, '2.5', 0.95],
  ['crucial-mx100-256', 'Crucial MX100 256 GB', 2014, 2015, 'budget', '2014:900,2015:700', 'sata-ssd', 256, 0, '2.5', 0.9],
  ['samsung-850-evo-250', 'Samsung 850 EVO 250 GB', 2014, 2017, 'mid', '2014:1100,2017:750', 'sata-ssd', 250, 0, '2.5', 1.0],
  ['samsung-850-pro-512', 'Samsung 850 PRO 512 GB', 2014, 2016, 'high', '2014:2900,2016:1900', 'sata-ssd', 512, 0, '2.5', 1.05],
  ['samsung-850-evo-500', 'Samsung 850 EVO 500 GB', 2015, 2017, 'high', '2015:1800,2017:1300', 'sata-ssd', 500, 0, '2.5', 1.0],
  ['kingston-uv400-120', 'Kingston UV400 120 GB', 2016, 2017, 'budget', '2016:500,2017:400', 'sata-ssd', 120, 0, '2.5', 0.8],
  ['kingston-a400-240', 'Kingston A400 240 GB', 2017, 2022, 'budget', '2017:600,2022:300', 'sata-ssd', 240, 0, '2.5', 0.7],
  ['crucial-mx500-500', 'Crucial MX500 500 GB', 2018, 2023, 'mid', '2018:900,2023:500', 'sata-ssd', 500, 0, '2.5', 1.0],
  ['crucial-bx500-1t', 'Crucial BX500 1 TB', 2020, 2025, 'budget', '2020:1000,2025:600', 'sata-ssd', 1000, 0, '2.5', 0.7],
  ['samsung-870-evo-1t', 'Samsung 870 EVO 1 TB', 2021, 2026, 'mid', '2021:1300,2026:900', 'sata-ssd', 1000, 0, '2.5', 1.05],
  ['samsung-950-pro-256', 'Samsung 950 PRO 256 GB', 2015, 2016, 'high', '2015:2300,2016:1800', 'nvme', 256, 3, 'm2', 2.2],
  ['samsung-960-evo-250', 'Samsung 960 EVO 250 GB', 2017, 2018, 'mid', '2017:1300,2018:1000', 'nvme', 250, 3, 'm2', 2.3],
  ['samsung-960-evo-500', 'Samsung 960 EVO 500 GB', 2017, 2018, 'high', '2017:2300,2018:1700', 'nvme', 500, 3, 'm2', 2.4],
  ['samsung-970-evo-500', 'Samsung 970 EVO 500 GB', 2018, 2020, 'mid', '2018:1500,2020:900', 'nvme', 500, 3, 'm2', 2.8],
  ['samsung-970-evo-plus-1t', 'Samsung 970 EVO Plus 1 TB', 2019, 2022, 'high', '2019:2300,2022:1200', 'nvme', 1000, 3, 'm2', 3.0],
  ['wd-blue-sn550-500', 'WD Blue SN550 500 GB', 2020, 2022, 'budget', '2020:650,2022:500', 'nvme', 500, 3, 'm2', 2.0],
  ['samsung-980-pro-1t', 'Samsung 980 PRO 1 TB', 2020, 2023, 'high', '2020:2600,2022:1700,2023:1100', 'nvme', 1000, 4, 'm2', 5.0],
  ['wd-blue-sn570-1t', 'WD Blue SN570 1 TB', 2021, 2023, 'mid', '2021:1100,2023:700', 'nvme', 1000, 3, 'm2', 3.0],
  ['crucial-p3-1t', 'Crucial P3 1 TB', 2022, 2025, 'budget', '2022:900,2025:600', 'nvme', 1000, 3, 'm2', 2.3],
  ['wd-black-sn770-1t', 'WD Black SN770 1 TB', 2022, 2025, 'mid', '2022:1200,2025:800', 'nvme', 1000, 4, 'm2', 4.2],
  ['kingston-nv2-1t', 'Kingston NV2 1 TB', 2023, 2026, 'budget', '2023:700,2026:550', 'nvme', 1000, 4, 'm2', 2.5],
  ['samsung-990-pro-2t', 'Samsung 990 PRO 2 TB', 2023, 2026, 'high', '2023:2600,2026:1900', 'nvme', 2000, 4, 'm2', 5.8],
  ['wd-black-sn850x-2t', 'WD Black SN850X 2 TB', 2023, 2026, 'mid', '2023:2000,2026:1500', 'nvme', 2000, 4, 'm2', 5.5],
  ['samsung-990-evo-plus-2t', 'Samsung 990 EVO Plus 2 TB', 2025, 2026, 'mid', '2025:1600,2026:1500', 'nvme', 2000, 4, 'm2', 4.8],
  ['crucial-t705-2t', 'Crucial T705 2 TB', 2024, 2026, 'high', '2024:3800,2026:2800', 'nvme', 2000, 5, 'm2', 9.0],
  ['samsung-9100-pro-2t', 'Samsung 9100 PRO 2 TB', 2025, 2026, 'high', '2025:3200,2026:2900', 'nvme', 2000, 5, 'm2', 10.0],
  // forecast
  ['seagate-ironwolf-pro-24t', 'Seagate IronWolf Pro 24 TB', 2027, 2034, 'high', '2027:5000,2034:3000', 'hdd', 24000, 0, '3.5', 0.25],
  ['wd-red-pro-40t', 'WD Red Pro 40 TB', 2035, 2042, 'high', '2035:5000,2042:3500', 'hdd', 40000, 0, '3.5', 0.3],
  ['kingston-nv4-2t', 'Kingston NV4 2 TB', 2027, 2030, 'budget', '2027:1100,2030:800', 'nvme', 2000, 4, 'm2', 5.0],
  ['samsung-9500-evo-2t', 'Samsung 9500 EVO 2 TB', 2027, 2030, 'mid', '2027:1800,2030:1300', 'nvme', 2000, 5, 'm2', 9.0],
  ['samsung-9500-pro-4t', 'Samsung 9500 PRO 4 TB', 2027, 2030, 'high', '2027:4200,2030:3000', 'nvme', 4000, 5, 'm2', 13.0],
  ['kingston-nv6-4t', 'Kingston NV6 4 TB', 2031, 2035, 'budget', '2031:1600,2035:1200', 'nvme', 4000, 5, 'm2', 9.0],
  ['samsung-1090-evo-4t', 'Samsung 1090 EVO 4 TB', 2031, 2034, 'mid', '2031:2600,2034:1900', 'nvme', 4000, 6, 'm2', 16.0],
  ['samsung-1090-pro-4t', 'Samsung 1090 PRO 4 TB', 2030, 2033, 'high', '2030:4500,2033:3000', 'nvme', 4000, 6, 'm2', 20.0],
  ['samsung-1290-pro-8t', 'Samsung 1290 PRO 8 TB', 2034, 2038, 'high', '2034:5000,2038:3500', 'nvme', 8000, 6, 'm2', 26.0],
  ['wd-black-sn9500-8t', 'WD Black SN9500 8 TB', 2035, 2039, 'mid', '2035:3200,2039:2400', 'nvme', 8000, 6, 'm2', 22.0],
  ['kingston-nv8-8t', 'Kingston NV8 8 TB', 2036, 2042, 'budget', '2036:2000,2042:1500', 'nvme', 8000, 6, 'm2', 18.0],
  ['samsung-1490-evo-8t', 'Samsung 1490 EVO 8 TB', 2040, 2042, 'mid', '2040:3000,2042:2600', 'nvme', 8000, 7, 'm2', 32.0],
  ['samsung-1490-pro-16t', 'Samsung 1490 PRO 16 TB', 2039, 2042, 'high', '2039:5500,2042:4500', 'nvme', 16000, 7, 'm2', 45.0]
];
for (const s of STORAGE) {
  const [id, name, from, to, tier, price, type, gb, pcie, form, speed] = s;
  add('storage', id, name, from, to, tier, price, { type, gb, pcie, form, speed });
}
// inside a machine only: [id, name, from, to, type, gb, pcie, form, speed]
const MSTORAGE = [
  ['apple-ssd-128-2013', 'Apple PCIe flash 128 GB', 2013, 2016, 'nvme', 128, 2, 'blade', 1.5],
  ['samsung-pm851-256', 'Samsung PM851 M.2 256 GB', 2015, 2016, 'sata-ssd', 256, 0, 'm2', 0.9],
  ['apple-ssd-256-2018', 'Apple SSD 256 GB (T2)', 2018, 2019, 'nvme', 256, 3, 'soldered', 2.6],
  ['apple-ssd-256', 'Apple SSD 256 GB', 2020, 2026, 'nvme', 256, 4, 'soldered', 3.0],
  ['apple-ssd-512', 'Apple SSD 512 GB', 2021, 2026, 'nvme', 512, 4, 'soldered', 4.5],
  ['apple-ssd-1t-2027', 'Apple SSD 1 TB', 2027, 2032, 'nvme', 1000, 5, 'soldered', 9.0],
  ['apple-ssd-2t-2033', 'Apple SSD 2 TB', 2033, 2042, 'nvme', 2000, 6, 'soldered', 20.0]
];
for (const s of MSTORAGE) {
  const [id, name, from, to, type, gb, pcie, form, speed] = s;
  add('storage', id, name, from, to, 'mid', [[from, 0]], { type, gb, pcie, form, speed }, { machine: true });
}

// ── GPUs: [id, name, from, to, tier, price, vramGB, lengthMm, slots, watts, power, score] ──
const GPUS = [
  ['radeon-hd-5670', 'AMD Radeon HD 5670', 2010, 2011, 'budget', '2010:800,2011:650', 1, 170, 1, 61, '', 1.0],
  ['radeon-hd-5770', 'AMD Radeon HD 5770', 2010, 2011, 'mid', '2010:1300,2011:1000', 1, 220, 2, 108, '6', 1.8],
  ['gtx-460', 'NVIDIA GeForce GTX 460', 2010, 2011, 'mid', '2010:1800,2011:1400', 1, 210, 2, 160, '6+6', 2.5],
  ['gtx-480', 'NVIDIA GeForce GTX 480', 2010, 2010, 'high', 4000, 1.5, 267, 2, 250, '8+6', 3.3],
  ['gtx-580', 'NVIDIA GeForce GTX 580', 2011, 2011, 'high', 3800, 1.5, 267, 2, 244, '8+6', 4.0],
  ['radeon-hd-6670', 'AMD Radeon HD 6670', 2011, 2012, 'budget', '2011:750,2012:650', 1, 170, 1, 66, '', 1.2],
  ['radeon-hd-6870', 'AMD Radeon HD 6870', 2011, 2012, 'mid', '2011:1500,2012:1200', 1, 248, 2, 151, '6+6', 3.0],
  ['gtx-560-ti', 'NVIDIA GeForce GTX 560 Ti', 2011, 2012, 'mid', '2011:1900,2012:1600', 1, 230, 2, 170, '6+6', 3.0],
  ['radeon-hd-6970', 'AMD Radeon HD 6970', 2011, 2012, 'high', '2011:3000,2012:2500', 2, 267, 2, 250, '8+6', 3.8],
  ['radeon-hd-7770', 'AMD Radeon HD 7770', 2012, 2013, 'budget', '2012:1000,2013:850', 1, 210, 2, 80, '6', 2.2],
  ['radeon-hd-7850', 'AMD Radeon HD 7850', 2012, 2013, 'mid', '2012:1800,2013:1500', 2, 200, 2, 130, '6', 3.5],
  ['gtx-660', 'NVIDIA GeForce GTX 660', 2012, 2013, 'mid', '2012:1900,2013:1600', 2, 241, 2, 140, '6', 4.0],
  ['gtx-670', 'NVIDIA GeForce GTX 670', 2012, 2013, 'high', '2012:3000,2013:2600', 2, 241, 2, 170, '6+6', 5.0],
  ['radeon-hd-7970', 'AMD Radeon HD 7970', 2012, 2013, 'high', '2012:3500,2013:2700', 3, 275, 2, 250, '8+6', 5.5],
  ['gtx-650-ti', 'NVIDIA GeForce GTX 650 Ti', 2013, 2013, 'budget', 1000, 1, 145, 2, 110, '6', 2.8],
  ['radeon-r7-260x', 'AMD Radeon R7 260X', 2013, 2015, 'budget', '2013:1000,2015:850', 2, 170, 2, 115, '6', 2.7],
  ['gtx-760', 'NVIDIA GeForce GTX 760', 2013, 2014, 'mid', '2013:1900,2014:1700', 2, 241, 2, 170, '6+6', 4.5],
  ['gtx-770', 'NVIDIA GeForce GTX 770', 2013, 2014, 'high', '2013:3000,2014:2600', 2, 267, 2, 230, '8+6', 5.7],
  ['gtx-780', 'NVIDIA GeForce GTX 780', 2013, 2014, 'high', '2013:4500,2014:3500', 3, 267, 2, 250, '8+6', 7.0],
  ['radeon-r9-280x', 'AMD Radeon R9 280X', 2013, 2014, 'mid', '2013:2300,2014:2000', 3, 275, 2, 250, '8+6', 5.7],
  ['gtx-750-ti', 'NVIDIA GeForce GTX 750 Ti', 2014, 2016, 'budget', '2014:1200,2016:1000', 2, 190, 2, 60, '', 3.5],
  ['gtx-970', 'NVIDIA GeForce GTX 970', 2014, 2016, 'mid', '2014:3300,2016:2700', 4, 267, 2, 145, '6+6', 8.5],
  ['gtx-980', 'NVIDIA GeForce GTX 980', 2014, 2015, 'high', '2014:5000,2015:4300', 4, 267, 2, 165, '6+6', 10.0],
  ['radeon-r9-290', 'AMD Radeon R9 290', 2014, 2014, 'high', 3300, 4, 275, 2, 275, '8+6', 7.5],
  ['gtx-960', 'NVIDIA GeForce GTX 960', 2015, 2016, 'mid', '2015:2000,2016:1800', 2, 241, 2, 120, '6', 5.5],
  ['radeon-r9-380', 'AMD Radeon R9 380', 2015, 2016, 'mid', '2015:2000,2016:1800', 4, 221, 2, 190, '6+6', 5.5],
  ['gtx-980-ti', 'NVIDIA GeForce GTX 980 Ti', 2015, 2016, 'high', '2015:6500,2016:5500', 6, 267, 2, 250, '8+6', 13.0],
  ['radeon-r9-390', 'AMD Radeon R9 390', 2015, 2016, 'high', '2015:3300,2016:2900', 8, 275, 2, 275, '8+6', 8.5],
  ['gtx-1050-ti', 'NVIDIA GeForce GTX 1050 Ti', 2016, 2019, 'budget', '2016:1600,2019:1500', 4, 175, 2, 75, '', 5.5],
  ['gtx-1060-6g', 'NVIDIA GeForce GTX 1060 6 GB', 2016, 2018, 'mid', '2016:3300,2018:2800', 6, 250, 2, 120, '6', 10.0],
  ['radeon-rx-480', 'AMD Radeon RX 480 8 GB', 2016, 2017, 'mid', '2016:2900,2017:2600', 8, 241, 2, 150, '6', 10.0],
  ['gtx-1070', 'NVIDIA GeForce GTX 1070', 2016, 2018, 'high', '2016:4900,2018:4200', 8, 267, 2, 150, '8', 13.5],
  ['gtx-1080', 'NVIDIA GeForce GTX 1080', 2016, 2017, 'high', '2016:7000,2017:5800', 8, 267, 2, 180, '8', 17.0],
  ['gt-1030', 'NVIDIA GeForce GT 1030', 2017, 2020, 'budget', '2017:800,2020:750', 2, 150, 1, 30, '', 2.5],
  ['radeon-rx-570', 'AMD Radeon RX 570 4 GB', 2017, 2019, 'budget', '2017:1800,2019:1400', 4, 241, 2, 150, '8', 9.5],
  ['radeon-rx-580', 'AMD Radeon RX 580 8 GB', 2017, 2019, 'mid', '2017:2900,2019:2200', 8, 241, 2, 185, '8', 10.5],
  ['gtx-1080-ti', 'NVIDIA GeForce GTX 1080 Ti', 2017, 2018, 'high', '2017:8000,2018:7500', 11, 267, 2, 250, '8+6', 22.5],
  ['rtx-2070', 'NVIDIA GeForce RTX 2070', 2018, 2019, 'high', '2018:6000,2019:5200', 8, 267, 2, 175, '8', 17.5],
  ['rtx-2080', 'NVIDIA GeForce RTX 2080', 2018, 2019, 'high', '2018:8500,2019:7500', 8, 267, 2, 215, '8+6', 20.5],
  ['rtx-2080-ti', 'NVIDIA GeForce RTX 2080 Ti', 2018, 2020, 'high', '2018:13000,2020:11000', 11, 267, 2, 250, '8+8', 26.0],
  ['gtx-1650', 'NVIDIA GeForce GTX 1650', 2019, 2021, 'budget', '2019:1700,2021:1600', 4, 170, 2, 75, '', 6.5],
  ['gtx-1660-super', 'NVIDIA GeForce GTX 1660 SUPER', 2019, 2021, 'mid', '2019:2700,2021:2400', 6, 229, 2, 125, '8', 11.0],
  ['rtx-2060', 'NVIDIA GeForce RTX 2060', 2019, 2020, 'mid', '2019:3900,2020:3400', 6, 229, 2, 160, '8', 14.5],
  ['rtx-2070-super', 'NVIDIA GeForce RTX 2070 SUPER', 2019, 2020, 'high', '2019:5600,2020:5000', 8, 267, 2, 215, '8+6', 20.0],
  ['radeon-rx-5700-xt', 'AMD Radeon RX 5700 XT', 2019, 2020, 'high', '2019:4500,2020:4000', 8, 272, 2, 225, '8+6', 21.0],
  ['radeon-rx-5500-xt', 'AMD Radeon RX 5500 XT', 2020, 2021, 'budget', '2020:2000,2021:1900', 4, 220, 2, 130, '8', 8.5],
  ['rtx-3070', 'NVIDIA GeForce RTX 3070', 2020, 2022, 'high', '2020:5800,2022:5300', 8, 242, 2, 220, '8+8', 25.0],
  ['rtx-3080', 'NVIDIA GeForce RTX 3080', 2020, 2022, 'high', '2020:8000,2022:7500', 10, 285, 2, 320, '8+8', 32.0],
  ['rtx-3090', 'NVIDIA GeForce RTX 3090', 2020, 2022, 'high', '2020:16000,2022:14000', 24, 313, 3, 350, '8+8', 35.0],
  ['radeon-rx-6800-xt', 'AMD Radeon RX 6800 XT', 2020, 2022, 'high', '2020:7500,2022:6800', 16, 267, 2, 300, '8+8', 34.0],
  ['rtx-3060', 'NVIDIA GeForce RTX 3060 12 GB', 2021, 2023, 'mid', '2021:3900,2023:3400', 12, 242, 2, 170, '8', 17.0],
  ['rtx-3060-ti', 'NVIDIA GeForce RTX 3060 Ti', 2021, 2022, 'mid', '2021:4600,2022:4300', 8, 242, 2, 200, '8', 22.0],
  ['radeon-rx-6700-xt', 'AMD Radeon RX 6700 XT', 2021, 2022, 'high', '2021:5200,2022:4600', 12, 267, 2, 230, '8+6', 24.0],
  ['radeon-rx-6600', 'AMD Radeon RX 6600', 2021, 2023, 'budget', '2021:3400,2023:2800', 8, 190, 2, 132, '8', 17.0],
  ['radeon-rx-6500-xt', 'AMD Radeon RX 6500 XT', 2022, 2023, 'budget', '2022:2300,2023:2000', 4, 190, 2, 107, '6', 7.0],
  ['intel-arc-a750', 'Intel Arc A750', 2022, 2024, 'budget', '2022:3200,2024:2500', 8, 267, 2, 225, '8+6', 16.0],
  ['rtx-4080', 'NVIDIA GeForce RTX 4080', 2022, 2024, 'high', '2022:15500,2024:13000', 16, 304, 3, 320, '16', 44.0],
  ['rtx-4090', 'NVIDIA GeForce RTX 4090', 2022, 2024, 'high', '2022:21000,2024:20000', 24, 304, 3, 450, '16', 58.0],
  ['rtx-4060', 'NVIDIA GeForce RTX 4060', 2023, 2025, 'budget', '2023:3600,2025:3300', 8, 240, 2, 115, '8', 19.0],
  ['rtx-4060-ti-16g', 'NVIDIA GeForce RTX 4060 Ti 16 GB', 2023, 2025, 'mid', '2023:5900,2025:5200', 16, 244, 2, 165, '8', 22.0],
  ['rtx-4070', 'NVIDIA GeForce RTX 4070', 2023, 2025, 'mid', '2023:7000,2025:6200', 12, 244, 2, 200, '16', 29.0],
  ['rtx-4070-ti', 'NVIDIA GeForce RTX 4070 Ti', 2023, 2024, 'high', '2023:10000,2024:9000', 12, 285, 3, 285, '16', 36.0],
  ['radeon-rx-7600', 'AMD Radeon RX 7600', 2023, 2025, 'budget', '2023:3200,2025:2800', 8, 204, 2, 165, '8', 18.0],
  ['radeon-rx-7800-xt', 'AMD Radeon RX 7800 XT', 2023, 2025, 'mid', '2023:6500,2025:5600', 16, 267, 3, 263, '8+8', 33.0],
  ['radeon-rx-7900-xtx', 'AMD Radeon RX 7900 XTX', 2023, 2024, 'high', '2023:12000,2024:10500', 24, 287, 3, 355, '8+8', 48.0],
  ['rtx-4070-super', 'NVIDIA GeForce RTX 4070 SUPER', 2024, 2025, 'mid', '2024:7000,2025:6500', 12, 244, 2, 220, '16', 32.0],
  ['rtx-4080-super', 'NVIDIA GeForce RTX 4080 SUPER', 2024, 2025, 'high', '2024:12500,2025:12000', 16, 304, 3, 320, '16', 45.0],
  ['intel-arc-b580', 'Intel Arc B580', 2025, 2026, 'budget', '2025:3300,2026:3000', 12, 272, 2, 190, '8', 19.0],
  ['rtx-5060', 'NVIDIA GeForce RTX 5060', 2025, 2026, 'budget', '2025:3700,2026:3400', 8, 240, 2, 145, '8', 23.0],
  ['rtx-5060-ti-16g', 'NVIDIA GeForce RTX 5060 Ti 16 GB', 2025, 2026, 'mid', '2025:5300,2026:5000', 16, 240, 2, 180, '8', 26.0],
  ['radeon-rx-9060-xt', 'AMD Radeon RX 9060 XT 16 GB', 2025, 2026, 'mid', '2025:4400,2026:4100', 16, 230, 2, 160, '8', 26.0],
  ['rtx-5070', 'NVIDIA GeForce RTX 5070', 2025, 2026, 'mid', '2025:6900,2026:6500', 12, 242, 2, 250, '16', 35.0],
  ['rtx-5070-ti', 'NVIDIA GeForce RTX 5070 Ti', 2025, 2026, 'high', '2025:9900,2026:9500', 16, 304, 3, 300, '16', 43.0],
  ['radeon-rx-9070-xt', 'AMD Radeon RX 9070 XT', 2025, 2026, 'high', '2025:8500,2026:8000', 16, 290, 3, 304, '8+8', 45.0],
  ['rtx-5080', 'NVIDIA GeForce RTX 5080', 2025, 2026, 'high', '2025:13500,2026:13000', 16, 304, 3, 360, '16', 49.0],
  ['rtx-5090', 'NVIDIA GeForce RTX 5090', 2025, 2026, 'high', '2025:28000,2026:27000', 32, 304, 2, 575, '16', 73.0],
  // forecast
  ['intel-arc-c580', 'Intel Arc C580', 2027, 2029, 'budget', '2027:3500,2029:3100', 16, 260, 2, 180, '8', 'x0.95'],
  ['rtx-6060', 'NVIDIA GeForce RTX 6060', 2027, 2029, 'budget', '2027:3900,2029:3500', 12, 240, 2, 150, '8', 'x0.95'],
  ['rtx-6070', 'NVIDIA GeForce RTX 6070', 2027, 2029, 'mid', '2027:7200,2029:6400', 16, 250, 2, 240, '16', 'x1.4'],
  ['radeon-rx-10070-xt', 'AMD Radeon RX 10070 XT', 2027, 2030, 'mid', '2027:6800,2030:5800', 20, 280, 3, 280, '8+8', 'x1.45'],
  ['rtx-6080', 'NVIDIA GeForce RTX 6080', 2027, 2029, 'high', '2027:14000,2029:12500', 24, 304, 3, 350, '16', 'x2.0'],
  ['rtx-6090', 'NVIDIA GeForce RTX 6090', 2027, 2029, 'high', '2027:29000,2029:27000', 48, 310, 3, 600, '16', 'x3.0'],
  ['intel-arc-d580', 'Intel Arc D580', 2030, 2033, 'budget', '2030:3700,2033:3200', 16, 260, 2, 170, '8', 'x0.95'],
  ['rtx-7060', 'NVIDIA GeForce RTX 7060', 2029, 2032, 'budget', '2029:4000,2032:3600', 16, 240, 2, 150, '8', 'x0.95'],
  ['rtx-7070', 'NVIDIA GeForce RTX 7070', 2029, 2032, 'mid', '2029:7400,2032:6600', 24, 250, 2, 240, '16', 'x1.4'],
  ['rtx-7080', 'NVIDIA GeForce RTX 7080', 2029, 2032, 'high', '2029:14500,2032:13000', 32, 304, 3, 350, '16', 'x2.0'],
  ['rtx-7090', 'NVIDIA GeForce RTX 7090', 2029, 2032, 'high', '2029:30000,2032:27500', 64, 310, 3, 600, '16', 'x3.0'],
  ['radeon-rx-11070-xt', 'AMD Radeon RX 11070 XT', 2031, 2034, 'mid', '2031:7000,2034:6000', 32, 280, 3, 270, '16', 'x1.45'],
  ['rtx-8060', 'NVIDIA GeForce RTX 8060', 2032, 2036, 'budget', '2032:4100,2036:3600', 24, 240, 2, 140, '8', 'x0.95'],
  ['rtx-8070', 'NVIDIA GeForce RTX 8070', 2032, 2036, 'mid', '2032:7600,2036:6600', 32, 250, 2, 230, '16', 'x1.4'],
  ['rtx-8080', 'NVIDIA GeForce RTX 8080', 2032, 2036, 'high', '2032:15000,2036:13000', 48, 310, 3, 340, '16', 'x2.0'],
  ['rtx-8090', 'NVIDIA GeForce RTX 8090', 2032, 2036, 'high', '2032:31000,2036:28000', 96, 320, 3, 580, '16', 'x3.0'],
  ['intel-arc-e580', 'Intel Arc E580', 2034, 2037, 'budget', '2034:3900,2037:3400', 24, 250, 2, 160, '8', 'x0.95'],
  ['radeon-rx-12070-xt', 'AMD Radeon RX 12070 XT', 2035, 2038, 'mid', '2035:7200,2038:6300', 48, 280, 3, 250, '16', 'x1.45'],
  ['rtx-9060', 'NVIDIA GeForce RTX 9060', 2036, 2039, 'budget', '2036:4200,2039:3800', 32, 240, 2, 120, '8', 'x0.95'],
  ['rtx-9070', 'NVIDIA GeForce RTX 9070', 2036, 2039, 'mid', '2036:7800,2039:6900', 48, 250, 2, 200, '16', 'x1.4'],
  ['rtx-9080', 'NVIDIA GeForce RTX 9080', 2036, 2039, 'high', '2036:15500,2039:13800', 64, 300, 3, 300, '16', 'x2.0'],
  ['rtx-9090', 'NVIDIA GeForce RTX 9090', 2036, 2039, 'high', '2036:32000,2039:29000', 128, 320, 3, 500, '16', 'x3.0'],
  ['intel-arc-f580', 'Intel Arc F580', 2038, 2042, 'budget', '2038:4000,2042:3500', 32, 250, 2, 150, '8', 'x0.95'],
  ['radeon-rx-13070-xt', 'AMD Radeon RX 13070 XT', 2039, 2042, 'mid', '2039:7400,2042:6600', 64, 280, 3, 240, '16', 'x1.45'],
  ['rtx-10060', 'NVIDIA GeForce RTX 10060', 2039, 2042, 'budget', '2039:4300,2042:3900', 48, 240, 2, 120, '8', 'x0.95'],
  ['rtx-10070', 'NVIDIA GeForce RTX 10070', 2039, 2042, 'mid', '2039:8000,2042:7200', 64, 250, 2, 190, '16', 'x1.4'],
  ['rtx-10080', 'NVIDIA GeForce RTX 10080', 2039, 2042, 'high', '2039:16000,2042:14500', 96, 300, 3, 290, '16', 'x2.0'],
  ['rtx-10090', 'NVIDIA GeForce RTX 10090', 2039, 2042, 'high', '2039:33000,2042:30000', 192, 320, 3, 480, '16', 'x3.0']
];
const pins = (s) => (s ? s.split('+').map((x) => (x === '16' ? '16pin' : x + 'pin')) : []);
for (const g of GPUS) {
  const [id, name, from, to, tier, price, vramGB, lengthMm, slots, watts, power, sc] = g;
  add('gpu', id, name, from, to, tier, price, { vramGB, lengthMm, slots, watts, power: pins(power), score: score(sc, from, 'gpu') });
}
// laptop graphics (inside a machine): [id, name, from, to, vramGB, watts, score]
const MGPUS = [
  ['gma-950', 'Intel GMA 950', 2006, 2008, 0, 7, 0.3],
  ['gtx-775m', 'NVIDIA GeForce GTX 775M', 2013, 2015, 2, 100, 3.5],
  ['gtx-1050-mobile', 'NVIDIA GeForce GTX 1050 (laptop)', 2017, 2018, 4, 60, 4.5],
  ['radeon-pro-555x', 'AMD Radeon Pro 555X', 2018, 2019, 4, 50, 4.0],
  ['rtx-4060-laptop', 'NVIDIA GeForce RTX 4060 Laptop GPU', 2023, 2024, 8, 115, 17.0],
  ['rtx-5070-laptop', 'NVIDIA GeForce RTX 5070 Laptop GPU', 2025, 2026, 8, 115, 23.0],
  ['rtx-6070-laptop', 'NVIDIA GeForce RTX 6070 Laptop GPU', 2027, 2029, 12, 115, 'x1.0'],
  ['rtx-8070-laptop', 'NVIDIA GeForce RTX 8070 Laptop GPU', 2032, 2036, 24, 115, 'x1.0'],
  ['rtx-10070-laptop', 'NVIDIA GeForce RTX 10070 Laptop GPU', 2039, 2042, 48, 110, 'x1.0']
];
for (const g of MGPUS) {
  const [id, name, from, to, vramGB, watts, sc] = g;
  add('gpu', id, name, from, to, 'mid', [[from, 0]], { vramGB, lengthMm: 0, slots: 0, watts, power: [], score: score(sc, from, 'gpu') }, { machine: true });
}

// ── PSUs: [id, name, from, to, tier, price, watts, rating, modular, pcie, hpwr] ──
const PSUS = [
  ['corsair-cx430', 'Corsair CX430', 2010, 2013, 'budget', '2010:450,2013:420', 430, '80plus', false, 1, false],
  ['corsair-cx500', 'Corsair CX500', 2011, 2014, 'budget', '2011:550,2014:500', 500, 'bronze', false, 2, false],
  ['seasonic-s12ii-520', 'Seasonic S12II 520 W', 2010, 2013, 'mid', '2010:700,2013:650', 520, 'bronze', false, 2, false],
  ['corsair-hx650', 'Corsair HX650', 2010, 2013, 'high', '2010:1300,2013:1150', 650, 'silver', true, 4, false],
  ['seasonic-x-750', 'Seasonic X-750', 2012, 2015, 'high', '2012:1600,2015:1400', 750, 'gold', true, 4, false],
  ['bequiet-system-power-7-450', 'be quiet! System Power 7 450W', 2014, 2016, 'budget', '2014:500,2016:480', 450, 'silver', false, 2, false],
  ['corsair-rm650', 'Corsair RM650', 2014, 2016, 'mid', '2014:1100,2016:1000', 650, 'gold', true, 2, false],
  ['corsair-cx450', 'Corsair CX450', 2017, 2020, 'budget', '2017:550,2020:500', 450, 'bronze', false, 1, false],
  ['seasonic-focus-550', 'Seasonic FOCUS Plus 550 Gold', 2017, 2019, 'mid', '2017:900,2019:850', 550, 'gold', true, 2, false],
  ['corsair-rm750x', 'Corsair RM750x', 2016, 2022, 'high', '2016:1400,2022:1300', 750, 'gold', true, 4, false],
  ['bequiet-dark-power-pro-11-850', 'be quiet! Dark Power Pro 11 850W', 2016, 2019, 'high', '2016:2300,2019:2100', 850, 'platinum', true, 6, false],
  ['bequiet-pure-power-11-500', 'be quiet! Pure Power 11 500W', 2019, 2022, 'budget', '2019:700,2022:650', 500, 'gold', false, 2, false],
  ['seasonic-focus-gx-650', 'Seasonic FOCUS GX-650', 2020, 2023, 'mid', '2020:1100,2023:1000', 650, 'gold', true, 2, false],
  ['corsair-rm850x', 'Corsair RM850x', 2021, 2024, 'high', '2021:1600,2024:1450', 850, 'gold', true, 4, false],
  ['seasonic-prime-tx-1000', 'Seasonic PRIME TX-1000', 2019, 2023, 'high', '2019:3300,2023:3000', 1000, 'titanium', true, 6, false],
  ['msi-mag-a650bn', 'MSI MAG A650BN', 2022, 2025, 'budget', '2022:650,2025:600', 650, 'bronze', false, 2, false],
  ['corsair-cx650', 'Corsair CX650 (2023)', 2023, 2026, 'budget', '2023:750,2026:700', 650, 'bronze', false, 2, false],
  ['corsair-rm750e', 'Corsair RM750e', 2023, 2026, 'mid', '2023:1100,2026:1000', 750, 'gold', true, 3, true],
  ['bequiet-pure-power-12m-850', 'be quiet! Pure Power 12 M 850W', 2023, 2026, 'mid', '2023:1400,2026:1250', 850, 'gold', true, 3, true],
  ['seasonic-vertex-gx-1000', 'Seasonic VERTEX GX-1000', 2023, 2026, 'high', '2023:2300,2026:2100', 1000, 'gold', true, 4, true],
  ['corsair-hx1500i', 'Corsair HX1500i', 2023, 2026, 'high', '2023:3800,2026:3500', 1500, 'platinum', true, 6, true],
  // forecast
  ['corsair-cx750-atx4', 'Corsair CX750 (ATX 4.0)', 2027, 2032, 'budget', '2027:900,2032:850', 750, 'gold', false, 2, true],
  ['bequiet-pure-power-13m-850', 'be quiet! Pure Power 13 M 850W', 2027, 2032, 'mid', '2027:1500,2032:1400', 850, 'gold', true, 3, true],
  ['seasonic-vertex-px-1200', 'Seasonic VERTEX PX-1200', 2027, 2032, 'high', '2027:3000,2032:2800', 1200, 'platinum', true, 4, true],
  ['corsair-cx750-gold-2033', 'Corsair CX750 Gold (2033)', 2033, 2038, 'budget', '2033:950,2038:900', 750, 'gold', false, 2, true],
  ['bequiet-pure-power-14m-850', 'be quiet! Pure Power 14 M 850W', 2033, 2038, 'mid', '2033:1600,2038:1500', 850, 'platinum', true, 3, true],
  ['seasonic-prime-1000', 'Seasonic PRIME TX-1000 (ATX 4.0)', 2033, 2038, 'high', '2033:3400,2038:3200', 1000, 'titanium', true, 4, true],
  ['seasonic-prime-tx-1300', 'Seasonic PRIME TX-1300 (ATX 4.0)', 2033, 2038, 'high', '2033:4200,2038:3900', 1300, 'titanium', true, 6, true],
  ['corsair-cx850-2039', 'Corsair CX850 (2039)', 2039, 2042, 'budget', '2039:1000,2042:950', 850, 'gold', false, 2, true],
  ['bequiet-pure-power-15m-1000', 'be quiet! Pure Power 15 M 1000W', 2039, 2042, 'mid', '2039:1800,2042:1700', 1000, 'platinum', true, 3, true],
  ['seasonic-prime-tx-1300-2039', 'Seasonic PRIME TX-1300 (2039)', 2039, 2042, 'high', '2039:3800,2042:3600', 1300, 'titanium', true, 6, true]
];
for (const p of PSUS) {
  const [id, name, from, to, tier, price, watts, rating, modular, pcie, hpwr] = p;
  add('psu', id, name, from, to, tier, price, { watts, rating, modular, connectors: { pcie, hpwr } });
}

// ── cases: [id, name, from, to, tier, price, form, gpuMaxMm, coolerMaxMm, radMm, fans, quiet] ──
const CASES = [
  ['cm-elite-430', 'Cooler Master Elite 430', 2010, 2013, 'budget', '2010:450,2013:420', 'atx', 290, 160, 0, 1, 0.2],
  ['fractal-define-r3', 'Fractal Design Define R3', 2010, 2013, 'mid', '2010:900,2013:850', 'atx', 290, 170, 120, 2, 0.8],
  ['nzxt-phantom', 'NZXT Phantom', 2010, 2011, 'high', '2010:1500,2011:1400', 'atx', 350, 200, 240, 5, 0.3],
  ['corsair-obsidian-650d', 'Corsair Obsidian 650D', 2011, 2013, 'high', '2011:1600,2013:1450', 'atx', 450, 170, 240, 3, 0.4],
  ['nzxt-source-210', 'NZXT Source 210', 2012, 2015, 'budget', '2012:400,2015:380', 'atx', 300, 160, 0, 1, 0.2],
  ['fractal-define-r4', 'Fractal Design Define R4', 2013, 2015, 'mid', '2013:1000,2015:950', 'atx', 295, 170, 240, 2, 0.85],
  ['corsair-obsidian-750d', 'Corsair Obsidian 750D', 2014, 2016, 'high', '2014:1700,2016:1550', 'atx', 450, 170, 360, 3, 0.45],
  ['fractal-define-r5', 'Fractal Design Define R5', 2015, 2018, 'mid', '2015:1100,2018:1000', 'atx', 310, 180, 280, 2, 0.85],
  ['nzxt-h440', 'NZXT H440', 2015, 2017, 'high', '2015:1300,2017:1200', 'atx', 406, 180, 360, 4, 0.5],
  ['corsair-carbide-100r', 'Corsair Carbide 100R', 2015, 2018, 'budget', '2015:500,2018:480', 'atx', 420, 160, 0, 1, 0.3],
  ['fractal-define-c', 'Fractal Design Define C', 2017, 2020, 'mid', '2017:1000,2020:950', 'atx', 315, 170, 280, 2, 0.85],
  ['fractal-focus-g', 'Fractal Design Focus G', 2017, 2020, 'budget', '2017:600,2020:560', 'atx', 380, 165, 280, 2, 0.3],
  ['nzxt-h700', 'NZXT H700', 2018, 2020, 'high', '2018:1600,2020:1500', 'atx', 413, 185, 360, 4, 0.5],
  ['fractal-meshify-c', 'Fractal Design Meshify C', 2018, 2021, 'mid', '2018:1000,2021:950', 'atx', 315, 170, 280, 2, 0.5],
  ['cm-masterbox-q300l', 'Cooler Master MasterBox Q300L', 2019, 2023, 'budget', '2019:550,2023:520', 'matx', 360, 159, 240, 1, 0.2],
  ['lian-li-o11-dynamic', 'Lian Li O11 Dynamic', 2019, 2023, 'high', '2019:1700,2023:1550', 'atx', 420, 155, 360, 0, 0.4],
  ['bequiet-pure-base-500dx', 'be quiet! Pure Base 500DX', 2020, 2024, 'mid', '2020:1200,2024:1100', 'atx', 369, 190, 360, 3, 0.65],
  ['fractal-define-7', 'Fractal Design Define 7', 2020, 2024, 'high', '2020:1900,2024:1750', 'atx', 491, 185, 360, 3, 0.9],
  ['corsair-4000d-airflow', 'Corsair 4000D Airflow', 2021, 2025, 'mid', '2021:1100,2025:1000', 'atx', 360, 170, 360, 2, 0.5],
  ['fractal-torrent', 'Fractal Design Torrent', 2022, 2025, 'high', '2022:2300,2025:2100', 'atx', 461, 188, 420, 5, 0.6],
  ['corsair-3000d-airflow', 'Corsair 3000D Airflow', 2023, 2026, 'budget', '2023:800,2026:750', 'atx', 360, 170, 360, 2, 0.4],
  ['fractal-north', 'Fractal Design North', 2023, 2026, 'mid', '2023:1500,2026:1400', 'atx', 355, 170, 360, 2, 0.6],
  ['bequiet-dark-base-701', 'be quiet! Dark Base 701', 2023, 2026, 'high', '2023:2200,2026:2000', 'atx', 430, 180, 420, 3, 0.85],
  ['fractal-north-xl', 'Fractal Design North XL', 2024, 2030, 'mid', '2024:1900,2030:1700', 'atx', 413, 185, 420, 3, 0.6],
  // forecast
  ['corsair-3200d', 'Corsair 3200D Airflow', 2027, 2031, 'budget', '2027:900,2031:850', 'atx', 380, 170, 360, 2, 0.4],
  ['fractal-define-8', 'Fractal Design Define 8', 2027, 2031, 'mid', '2027:1800,2031:1700', 'atx', 450, 185, 420, 3, 0.9],
  ['bequiet-dark-base-pro-902', 'be quiet! Dark Base Pro 902', 2027, 2031, 'high', '2027:3000,2031:2800', 'atx', 470, 190, 420, 4, 0.85],
  ['corsair-3300d', 'Corsair 3300D Airflow', 2032, 2036, 'budget', '2032:1000,2036:950', 'atx', 400, 175, 360, 2, 0.45],
  ['fractal-north-2', 'Fractal Design North 2', 2032, 2036, 'mid', '2032:1900,2036:1800', 'atx', 420, 185, 420, 3, 0.7],
  ['bequiet-dark-base-pro-1002', 'be quiet! Dark Base Pro 1002', 2032, 2036, 'high', '2032:3300,2036:3100', 'atx', 480, 190, 420, 4, 0.9],
  ['corsair-3400d', 'Corsair 3400D Airflow', 2037, 2042, 'budget', '2037:1100,2042:1050', 'atx', 400, 175, 360, 2, 0.5],
  ['fractal-north-3', 'Fractal Design North 3', 2037, 2042, 'mid', '2037:2100,2042:2000', 'atx', 420, 185, 420, 3, 0.75],
  ['lian-li-o13-dynamic', 'Lian Li O13 Dynamic', 2037, 2042, 'high', '2037:3500,2042:3300', 'atx', 460, 180, 420, 3, 0.5]
];
for (const c of CASES) {
  const [id, name, from, to, tier, price, form, gpuMaxMm, coolerMaxMm, radMm, fans, quiet] = c;
  add('case', id, name, from, to, tier, price, { form, gpuMaxMm, coolerMaxMm, radMm, fans, quiet });
}

// ── coolers: [id, name, from, to, tier, price, tdp, heightMm, liquid (radiator mm)] — sockets filled below ──
const COOLERS = [
  ['arctic-freezer-7-pro', 'Arctic Freezer 7 Pro Rev. 2', 2010, 2014, 'budget', '2010:200,2014:190', 110, 126, 0],
  ['cm-hyper-212-evo', 'Cooler Master Hyper 212 EVO', 2011, 2019, 'budget', '2011:300,2019:330', 150, 159, 0],
  ['noctua-nh-u12p-se2', 'Noctua NH-U12P SE2', 2010, 2013, 'mid', '2010:600,2013:570', 160, 158, 0],
  ['noctua-nh-d14', 'Noctua NH-D14', 2010, 2014, 'high', '2010:800,2014:780', 220, 160, 0],
  ['noctua-nh-u12s', 'Noctua NH-U12S', 2013, 2023, 'mid', '2013:550,2023:700', 165, 158, 0],
  ['corsair-h100i', 'Corsair Hydro Series H100i', 2013, 2016, 'high', '2013:1100,2016:1000', 250, 30, 240],
  ['noctua-nh-d15', 'Noctua NH-D15', 2014, 2024, 'high', '2014:900,2024:1100', 250, 165, 0],
  ['bequiet-dark-rock-pro-4', 'be quiet! Dark Rock Pro 4', 2017, 2023, 'high', '2017:900,2023:850', 250, 163, 0],
  ['bequiet-pure-rock-2', 'be quiet! Pure Rock 2', 2020, 2024, 'budget', '2020:400,2024:380', 150, 155, 0],
  ['arctic-liquid-freezer-ii-280', 'Arctic Liquid Freezer II 280', 2020, 2024, 'high', '2020:1200,2024:1000', 300, 30, 280],
  ['cm-hyper-212-black', 'Cooler Master Hyper 212 Black Edition', 2020, 2025, 'budget', '2020:400,2025:380', 150, 159, 0],
  ['deepcool-ak400', 'DeepCool AK400', 2022, 2026, 'budget', '2022:350,2026:330', 220, 155, 0],
  ['thermalright-peerless-assassin-120-se', 'Thermalright Peerless Assassin 120 SE', 2023, 2026, 'mid', '2023:420,2026:400', 245, 155, 0],
  ['bequiet-dark-rock-5', 'be quiet! Dark Rock 5', 2024, 2026, 'mid', '2024:900,2026:850', 210, 161, 0],
  ['noctua-nh-d15-g2', 'Noctua NH-D15 G2', 2024, 2026, 'high', '2024:1600,2026:1550', 280, 168, 0],
  ['arctic-liquid-freezer-iii-360', 'Arctic Liquid Freezer III 360', 2024, 2026, 'high', '2024:1300,2026:1200', 350, 30, 360],
  // forecast
  ['cm-hyper-312', 'Cooler Master Hyper 312', 2027, 2032, 'budget', '2027:450,2032:430', 220, 158, 0],
  ['arctic-freezer-72', 'Arctic Freezer 72', 2033, 2042, 'budget', '2033:500,2042:480', 240, 155, 0],
  ['bequiet-dark-rock-7', 'be quiet! Dark Rock 7', 2027, 2033, 'mid', '2027:1000,2033:950', 250, 162, 0],
  ['noctua-nh-u12a-g2', 'Noctua NH-U12A G2', 2034, 2042, 'mid', '2034:1100,2042:1050', 260, 160, 0],
  ['noctua-nh-d15-g3', 'Noctua NH-D15 G3', 2027, 2031, 'high', '2027:1700,2031:1650', 300, 168, 0],
  ['noctua-nh-d17', 'Noctua NH-D17', 2032, 2038, 'high', '2032:1800,2038:1750', 320, 168, 0],
  ['noctua-nh-d19', 'Noctua NH-D19', 2039, 2042, 'high', '2039:1900,2042:1850', 340, 168, 0],
  ['arctic-liquid-freezer-iv-360', 'Arctic Liquid Freezer IV 360', 2027, 2033, 'high', '2027:1500,2033:1400', 380, 30, 360],
  ['arctic-liquid-freezer-v-420', 'Arctic Liquid Freezer V 420', 2034, 2042, 'high', '2034:1700,2042:1600', 420, 30, 420]
];
const desktopCpus = parts.filter((p) => p.kind === 'cpu' && !p.machine);
for (const c of COOLERS) {
  const [id, name, from, to, tier, price, tdp, heightMm, liquid] = c;
  // the brackets in the box: every desktop socket whose CPUs are in the shop while the cooler is (and a year before)
  const sockets = [...new Set(desktopCpus.filter((p) => p.from <= to && p.to >= from - 1).map((p) => p.socket))].sort();
  add('cooler', id, name, from, to, tier, price, { sockets, tdp, heightMm, liquid });
}

// ── fans: [id, name, from, to, tier, price, mm, quiet] ──
const FANS = [
  ['arctic-f12', 'Arctic F12', 2010, 2017, 'budget', '2010:60,2017:60', 120, 0.5],
  ['noctua-nf-p12', 'Noctua NF-P12', 2010, 2015, 'mid', '2010:180,2015:170', 120, 0.8],
  ['bequiet-silent-wings-2', 'be quiet! Silent Wings 2', 2012, 2016, 'high', '2012:200,2016:190', 120, 0.85],
  ['noctua-nf-f12', 'Noctua NF-F12', 2013, 2018, 'high', '2013:220,2018:210', 120, 0.85],
  ['bequiet-silent-wings-3', 'be quiet! Silent Wings 3', 2017, 2023, 'mid', '2017:200,2023:190', 120, 0.85],
  ['arctic-p12', 'Arctic P12', 2018, 2026, 'budget', '2018:70,2026:70', 120, 0.6],
  ['noctua-a12x25', 'Noctua NF-A12x25', 2018, 2026, 'high', '2018:300,2026:290', 120, 0.95],
  ['bequiet-silent-wings-4', 'be quiet! Silent Wings 4', 2023, 2026, 'mid', '2023:250,2026:240', 120, 0.9],
  ['arctic-p12-pro', 'Arctic P12 Pro', 2024, 2032, 'budget', '2024:90,2032:90', 120, 0.65],
  ['noctua-nf-a12x25-g2', 'Noctua NF-A12x25 G2', 2025, 2032, 'high', '2025:380,2032:360', 120, 0.97],
  ['bequiet-silent-wings-5', 'be quiet! Silent Wings 5', 2027, 2033, 'mid', '2027:280,2033:270', 120, 0.9],
  ['arctic-p12-gen3', 'Arctic P12 Gen 3', 2033, 2042, 'budget', '2033:100,2042:100', 120, 0.7],
  ['noctua-nf-a12x25-g3', 'Noctua NF-A12x25 G3', 2033, 2042, 'high', '2033:420,2042:400', 120, 0.98],
  ['bequiet-silent-wings-6', 'be quiet! Silent Wings 6', 2034, 2042, 'mid', '2034:300,2042:290', 120, 0.92]
];
for (const f of FANS) {
  const [id, name, from, to, tier, price, mm, quiet] = f;
  add('fans', id, name, from, to, tier, price, { mm, quiet });
}

// ── UPS: [id, name, from, to, tier, price, watts, minutes] ──
const UPSS = [
  ['apc-back-ups-es-500', 'APC Back-UPS ES 500', 2010, 2014, 'budget', '2010:900,2014:850', 300, 5],
  ['apc-back-ups-700', 'APC Back-UPS 700', 2014, 2022, 'mid', '2014:1200,2022:1150', 405, 7],
  ['eaton-5e-850i', 'Eaton 5E 850i', 2016, 2024, 'mid', '2016:1400,2024:1350', 480, 8],
  ['apc-back-ups-pro-900', 'APC Back-UPS Pro 900', 2019, 2026, 'high', '2019:2300,2026:2200', 540, 10],
  ['cyberpower-cp1500', 'CyberPower CP1500EPFCLCD', 2023, 2026, 'high', '2023:2900,2026:2800', 900, 12],
  ['eaton-5e-gen3-1200', 'Eaton 5E Gen3 1200', 2027, 2034, 'mid', '2027:2000,2034:1900', 720, 12],
  ['apc-smart-ups-li-1500', 'APC Smart-UPS Li-ion 1500', 2030, 2042, 'high', '2030:4500,2042:4200', 1000, 20],
  ['eaton-5e-gen4-1000', 'Eaton 5E Gen4 1000', 2035, 2042, 'mid', '2035:2200,2042:2100', 700, 15]
];
for (const u of UPSS) {
  const [id, name, from, to, tier, price, watts, minutes] = u;
  add('ups', id, name, from, to, tier, price, { watts, minutes });
}

// ── backups: [id, name, from, to, tier, price, type, gb, monthly] ──
const BACKUPS = [
  ['wd-my-passport-1t', 'WD My Passport 1 TB', 2011, 2016, 'budget', '2011:800,2016:550', 'external', 1000, null],
  ['seagate-expansion-2t', 'Seagate Expansion 2 TB', 2014, 2020, 'budget', '2014:800,2020:650', 'external', 2000, null],
  ['wd-my-passport-4t', 'WD My Passport 4 TB', 2018, 2024, 'mid', '2018:1200,2024:1000', 'external', 4000, null],
  ['samsung-t7-1t', 'Samsung T7 1 TB', 2021, 2026, 'mid', '2021:1300,2026:1000', 'external', 1000, null],
  ['synology-ds218j', 'Synology DS218j with 2 × 4 TB', 2017, 2022, 'high', '2017:4000,2022:3600', 'nas', 4000, null],
  ['synology-ds224-plus', 'Synology DS224+ with 2 × 8 TB', 2023, 2026, 'high', '2023:9000,2026:8500', 'nas', 8000, null],
  ['backblaze-personal', 'Backblaze Personal Backup', 2010, 2042, 'mid', [[2010, 0]], 'cloud', 0, [[2010, 50], [2019, 60], [2023, 95], [2042, 130]]],
  ['samsung-t9-4t', 'Samsung T9 4 TB', 2027, 2034, 'mid', '2027:2400,2034:1800', 'external', 4000, null],
  ['synology-ds928-plus', 'Synology DS928+ with 4 × 16 TB', 2030, 2038, 'high', '2030:15000,2038:13000', 'nas', 48000, null],
  ['wd-my-passport-ssd-8t', 'WD My Passport SSD 8 TB', 2035, 2042, 'mid', '2035:2200,2042:1800', 'external', 8000, null],
  ['synology-ds1228-plus', 'Synology DS1228+ with 4 × 32 TB', 2039, 2042, 'high', '2039:18000,2042:16500', 'nas', 96000, null]
];
for (const b of BACKUPS) {
  const [id, name, from, to, tier, price, type, gb, monthly] = b;
  const f = { type, gb };
  if (monthly) f.monthly = monthly;
  add('backup', id, name, from, to, tier, price, f);
}

// ── laptop screens (inside a machine): [id, name, from, inch, w, h, hz] ──
const SCREENS = [
  ['screen-15-wxga', '15.4″ WXGA 1280 × 800', 2006, 15.4, 1280, 800, 60],
  ['screen-15-hd', '15.6″ HD 1366 × 768', 2010, 15.6, 1366, 768, 60],
  ['screen-14-wxga-plus', '14.1″ WXGA+ 1440 × 900', 2010, 14.1, 1440, 900, 60],
  ['screen-13-wxga', '13.3″ WXGA 1280 × 800', 2011, 13.3, 1280, 800, 60],
  ['screen-14-hd-plus', '14″ HD+ 1600 × 900', 2012, 14, 1600, 900, 60],
  ['screen-13-wxga-plus', '13.3″ WXGA+ 1440 × 900', 2013, 13.3, 1440, 900, 60],
  ['screen-27-imac', '27″ 2560 × 1440', 2013, 27, 2560, 1440, 60],
  ['screen-13-fhd', '13.3″ Full HD 1920 × 1080', 2015, 13.3, 1920, 1080, 60],
  ['screen-13-retina', '13.3″ Retina 2560 × 1600', 2015, 13.3, 2560, 1600, 60],
  ['screen-14-fhd', '14″ Full HD 1920 × 1080', 2016, 14, 1920, 1080, 60],
  ['screen-15-fhd', '15.6″ Full HD 1920 × 1080', 2017, 15.6, 1920, 1080, 60],
  ['screen-15-retina', '15.4″ Retina 2880 × 1800', 2018, 15.4, 2880, 1800, 60],
  ['screen-14-xdr', '14.2″ Liquid Retina XDR 3024 × 1964', 2021, 14.2, 3024, 1964, 120],
  ['screen-13-2k', '13.5″ 2256 × 1504', 2022, 13.5, 2256, 1504, 60],
  ['screen-14-qhd-165', '14″ QHD+ 2560 × 1600, 165 Hz', 2023, 14, 2560, 1600, 165],
  ['screen-14-oled-2k', '14″ OLED 2880 × 1800', 2024, 14, 2880, 1800, 120],
  ['screen-16-3k-oled', '16″ OLED 2880 × 1800', 2025, 16, 2880, 1800, 120],
  ['screen-16-qhd-165', '16″ QHD+ 2560 × 1600, 165 Hz', 2025, 16, 2560, 1600, 165],
  ['screen-14-tandem-oled', '14″ tandem OLED 3200 × 2000, 120 Hz', 2027, 14, 3200, 2000, 120],
  ['screen-14-microled', '14″ microLED 3456 × 2234, 144 Hz', 2033, 14, 3456, 2234, 144]
];
for (const s of SCREENS) {
  const [id, name, from, inch, w, h, hz] = s;
  add('screen', id, name, from, 2042, 'mid', [[from, 0]], { inch, res: [w, h], hz }, { machine: true });
}

// ── machines ──
const L = (id, kind, name, model, from, to, price, quiet, parts, upgradable) =>
  ({ id, kind, name, model, brand: brandOf(model), from, to, price: typeof price === 'number' ? [[from, price], [to, Math.round(price * 0.85 / 100) * 100]] : price, quiet, parts, upgradable });
const MACHINES = [
  L('old-laptop-2006', 'laptop', 'Old 2006 laptop', '', 2006, 2007, [[2006, 9000]], 0.5,
    { cpu: 'core2duo-t5500', board: 'intel-945gm', ram: ['ddr2-667-so-1g', 'ddr2-667-so-1g'], storage: ['hdd-travelstar-160'], gpu: 'gma-950', screen: 'screen-15-wxga' }, ['ram', 'storage']),
  L('acer-aspire-5741', 'laptop', 'Budget laptop', 'Acer Aspire 5741', 2010, 2011, 6000, 0.55,
    { cpu: 'i5-520m', board: 'laptop-hm55', ram: ['kingston-ddr3-1333-so-2g', 'kingston-ddr3-1333-so-2g'], storage: ['wd-scorpio-blue-320'], gpu: null, screen: 'screen-15-hd' }, ['ram', 'storage']),
  L('thinkpad-t410', 'laptop', 'Business laptop', 'Lenovo ThinkPad T410', 2010, 2011, 11000, 0.65,
    { cpu: 'i5-520m', board: 'laptop-hm55', ram: ['kingston-ddr3-1333-so-2g', 'kingston-ddr3-1333-so-2g'], storage: ['wd-scorpio-blue-320'], gpu: null, screen: 'screen-14-wxga-plus' }, ['ram', 'storage']),
  L('dell-inspiron-15r', 'laptop', 'Home laptop', 'Dell Inspiron 15R', 2011, 2012, 6500, 0.55,
    { cpu: 'i5-2410m', board: 'laptop-hm65', ram: ['kingston-ddr3-1333-so-2g', 'kingston-ddr3-1333-so-2g'], storage: ['seagate-momentus-500'], gpu: null, screen: 'screen-15-hd' }, ['ram', 'storage']),
  L('macbook-pro-13-2011', 'mac', 'MacBook Pro', 'Apple MacBook Pro 13″ (2011)', 2011, 2012, 10000, 0.7,
    { cpu: 'i5-2410m', board: 'laptop-hm65', ram: ['kingston-ddr3-1333-so-2g', 'kingston-ddr3-1333-so-2g'], storage: ['wd-scorpio-blue-320'], gpu: null, screen: 'screen-13-wxga' }, ['ram', 'storage']),
  L('thinkpad-t430', 'laptop', 'Business laptop', 'Lenovo ThinkPad T430', 2012, 2013, 10500, 0.65,
    { cpu: 'i5-3210m', board: 'laptop-hm65', ram: ['kingston-ddr3-1600-so-4g'], storage: ['seagate-momentus-500'], gpu: null, screen: 'screen-14-hd-plus' }, ['ram', 'storage']),
  L('macbook-air-13-2013', 'mac', 'MacBook Air', 'Apple MacBook Air 13″ (2013)', 2013, 2014, 9500, 0.9,
    { cpu: 'i5-4250u', board: 'apple-mba-2013', ram: ['lpddr3-4g'], storage: ['apple-ssd-128-2013'], gpu: null, screen: 'screen-13-wxga-plus' }, []),
  L('imac-27-2013', 'mac', 'iMac', 'Apple iMac 27″ (2013)', 2013, 2015, 17000, 0.8,
    { cpu: 'i5-4570', board: 'apple-imac-2013', ram: ['kingston-ddr3-1600-so-4g', 'kingston-ddr3-1600-so-4g'], storage: ['wd-blue-1t'], gpu: 'gtx-775m', screen: 'screen-27-imac' }, ['ram']),
  L('dell-xps-13-2015', 'laptop', 'Thin laptop', 'Dell XPS 13 (2015)', 2015, 2016, 11000, 0.8,
    { cpu: 'i5-5200u', board: 'laptop-broadwell-u', ram: ['lpddr3-8g'], storage: ['samsung-pm851-256'], gpu: null, screen: 'screen-13-fhd' }, ['storage']),
  L('macbook-pro-13-2015', 'mac', 'MacBook Pro', 'Apple MacBook Pro 13″ Retina (2015)', 2015, 2016, 14000, 0.8,
    { cpu: 'i5-5257u', board: 'apple-mba-2013', ram: ['lpddr3-8g'], storage: ['apple-ssd-128-2013'], gpu: null, screen: 'screen-13-retina' }, []),
  L('thinkpad-t460', 'laptop', 'Business laptop', 'Lenovo ThinkPad T460', 2016, 2017, 12000, 0.7,
    { cpu: 'i5-6200u', board: 'laptop-ddr3l-2016', ram: ['crucial-ddr3l-1600-so-8g'], storage: ['samsung-850-evo-250'], gpu: null, screen: 'screen-14-fhd' }, ['ram', 'storage']),
  L('dell-xps-15-2017', 'laptop', 'Developer laptop', 'Dell XPS 15 (2017)', 2017, 2018, 19000, 0.55,
    { cpu: 'i7-7700hq', board: 'laptop-ddr4-2017', ram: ['crucial-ddr4-2400-so-8g', 'crucial-ddr4-2400-so-8g'], storage: ['samsung-960-evo-500'], gpu: 'gtx-1050-mobile', screen: 'screen-15-fhd' }, ['ram', 'storage']),
  L('macbook-pro-15-2018', 'mac', 'MacBook Pro', 'Apple MacBook Pro 15″ (2018)', 2018, 2019, 26000, 0.45,
    { cpu: 'i7-8750h', board: 'apple-t2-2018', ram: ['ddr4-16g-soldered'], storage: ['apple-ssd-256-2018'], gpu: 'radeon-pro-555x', screen: 'screen-15-retina' }, []),
  L('thinkpad-t490', 'laptop', 'Business laptop', 'Lenovo ThinkPad T490', 2019, 2020, 14000, 0.75,
    { cpu: 'i5-8250u', board: 'laptop-ddr4-2017', ram: ['crucial-ddr4-2400-so-8g', 'crucial-ddr4-2400-so-8g'], storage: ['samsung-970-evo-500'], gpu: null, screen: 'screen-14-fhd' }, ['ram', 'storage']),
  L('macbook-air-m1', 'mac', 'MacBook Air', 'Apple MacBook Air M1 (2020)', 2020, 2022, 12000, 1.3,
    { cpu: 'apple-m1', board: 'apple-silicon', ram: ['unified-8g'], storage: ['apple-ssd-256'], gpu: null, screen: 'screen-13-retina' }, []),
  L('dell-xps-13-2020', 'laptop', 'Thin laptop', 'Dell XPS 13 (2020)', 2020, 2021, 15000, 0.8,
    { cpu: 'i7-1165g7', board: 'laptop-lpddr4x-2020', ram: ['lpddr4x-16g'], storage: ['wd-blue-sn550-500'], gpu: null, screen: 'screen-13-fhd' }, ['storage']),
  L('thinkpad-t14-amd-g2', 'laptop', 'Business laptop', 'Lenovo ThinkPad T14 Gen 2 AMD', 2021, 2022, 13000, 0.8,
    { cpu: 'ryzen7-5800u', board: 'laptop-ddr4-2021', ram: ['crucial-ddr4-3200-so-8g', 'crucial-ddr4-3200-so-8g'], storage: ['wd-blue-sn550-500'], gpu: null, screen: 'screen-14-fhd' }, ['ram', 'storage']),
  L('macbook-pro-14-m1-pro', 'mac', 'MacBook Pro', 'Apple MacBook Pro 14″ M1 Pro (2021)', 2021, 2023, 25000, 1.05,
    { cpu: 'apple-m1-pro', board: 'apple-silicon', ram: ['unified-16g'], storage: ['apple-ssd-512'], gpu: null, screen: 'screen-14-xdr' }, []),
  L('macbook-air-m2', 'mac', 'MacBook Air', 'Apple MacBook Air M2 (2022)', 2022, 2024, 15000, 1.3,
    { cpu: 'apple-m2', board: 'apple-silicon', ram: ['unified-8g'], storage: ['apple-ssd-256'], gpu: null, screen: 'screen-13-retina' }, []),
  L('framework-13-2022', 'laptop', 'Repairable laptop', 'Framework Laptop 13 (2022)', 2022, 2024, 13000, 0.7,
    { cpu: 'i7-1260p', board: 'laptop-ddr4-2021', ram: ['crucial-ddr4-3200-so-8g', 'crucial-ddr4-3200-so-8g'], storage: ['wd-black-sn770-1t'], gpu: null, screen: 'screen-13-2k' }, ['ram', 'storage']),
  L('rog-zephyrus-g14-2023', 'laptop', 'Gaming laptop', 'ASUS ROG Zephyrus G14 (2023)', 2023, 2024, 20000, 0.45,
    { cpu: 'ryzen9-7940hs', board: 'laptop-ddr5-2023', ram: ['crucial-ddr5-4800-so-8g', 'crucial-ddr5-4800-so-8g'], storage: ['wd-black-sn770-1t'], gpu: 'rtx-4060-laptop', screen: 'screen-14-qhd-165' }, ['ram', 'storage']),
  L('macbook-pro-14-m3', 'mac', 'MacBook Pro', 'Apple MacBook Pro 14″ M3 (2023)', 2023, 2024, 21000, 1.1,
    { cpu: 'apple-m3', board: 'apple-silicon', ram: ['unified-8g'], storage: ['apple-ssd-512'], gpu: null, screen: 'screen-14-xdr' }, []),
  L('thinkpad-x1-carbon-g12', 'laptop', 'Business laptop', 'Lenovo ThinkPad X1 Carbon Gen 12', 2024, 2025, 22000, 0.85,
    { cpu: 'core-ultra7-155h', board: 'laptop-lpddr5x-2024', ram: ['lpddr5x-32g'], storage: ['wd-black-sn770-1t'], gpu: null, screen: 'screen-14-oled-2k' }, ['storage']),
  L('macbook-pro-14-m4-pro', 'mac', 'MacBook Pro', 'Apple MacBook Pro 14″ M4 Pro (2024)', 2024, 2025, 27000, 1.05,
    { cpu: 'apple-m4-pro', board: 'apple-silicon', ram: ['unified-24g'], storage: ['apple-ssd-512'], gpu: null, screen: 'screen-14-xdr' }, []),
  L('mac-mini-m4', 'mac', 'Mac mini', 'Apple Mac mini M4 (2024)', 2024, 2026, 7000, 1.15,
    { cpu: 'apple-m4', board: 'apple-silicon', ram: ['unified-16g'], storage: ['apple-ssd-256'], gpu: null, screen: null }, []),
  L('macbook-air-m4', 'mac', 'MacBook Air', 'Apple MacBook Air M4 (2025)', 2025, 2026, 13000, 1.3,
    { cpu: 'apple-m4', board: 'apple-silicon', ram: ['unified-16g'], storage: ['apple-ssd-256'], gpu: null, screen: 'screen-13-retina' }, []),
  L('macbook-pro-14-m5', 'mac', 'MacBook Pro', 'Apple MacBook Pro 14″ M5 (2025)', 2025, 2026, 22000, 1.1,
    { cpu: 'apple-m5', board: 'apple-silicon', ram: ['unified-16g'], storage: ['apple-ssd-512'], gpu: null, screen: 'screen-14-xdr' }, []),
  L('zenbook-s16-2025', 'laptop', 'Thin laptop', 'ASUS Zenbook S 16 (2025)', 2025, 2026, 18000, 0.85,
    { cpu: 'ryzen-ai9-hx370', board: 'laptop-lpddr5x-2024', ram: ['lpddr5x-32g'], storage: ['wd-black-sn850x-2t'], gpu: null, screen: 'screen-16-3k-oled' }, ['storage']),
  L('framework-13-2025', 'laptop', 'Repairable laptop', 'Framework Laptop 13 (Ryzen AI 300)', 2025, 2026, 16000, 0.7,
    { cpu: 'ryzen-ai9-hx370', board: 'laptop-ddr5-2023', ram: ['crucial-ddr5-5600-so-16g', 'crucial-ddr5-5600-so-16g'], storage: ['wd-black-sn770-1t'], gpu: null, screen: 'screen-13-2k' }, ['ram', 'storage']),
  L('legion-5-2025', 'laptop', 'Gaming laptop', 'Lenovo Legion 5 (2025)', 2025, 2026, 19000, 0.4,
    { cpu: 'core-ultra9-275hx', board: 'laptop-ddr5-2023', ram: ['crucial-ddr5-5600-so-16g', 'crucial-ddr5-5600-so-16g'], storage: ['wd-black-sn770-1t'], gpu: 'rtx-5070-laptop', screen: 'screen-16-qhd-165' }, ['ram', 'storage']),
  L('dgx-spark', 'desktop', 'Compact AI box', 'NVIDIA DGX Spark', 2025, 2026, 45000, 0.8,
    { cpu: 'nvidia-gb10', board: 'nvidia-gb10-board', ram: ['unified-128g-gb10'], storage: ['wd-black-sn850x-2t', 'wd-black-sn850x-2t'], gpu: null, screen: null }, ['storage']),
  // forecast
  L('macbook-air-m6', 'mac', 'MacBook Air', 'Apple MacBook Air M6', 2027, 2029, 14000, 1.3,
    { cpu: 'apple-m6', board: 'apple-silicon-2027', ram: ['unified-32g'], storage: ['apple-ssd-1t-2027'], gpu: null, screen: 'screen-14-tandem-oled' }, []),
  L('thinkpad-x1-carbon-g15', 'laptop', 'Business laptop', 'Lenovo ThinkPad X1 Carbon Gen 15', 2027, 2029, 23000, 0.85,
    { cpu: 'core-ultra7-465h', board: 'laptop-camm2-2027', ram: ['camm2-lpddr5x-32g'], storage: ['samsung-9500-evo-2t'], gpu: null, screen: 'screen-14-tandem-oled' }, ['ram', 'storage']),
  L('framework-16-2027', 'laptop', 'Repairable laptop', 'Framework Laptop 16 (2027)', 2027, 2029, 21000, 0.55,
    { cpu: 'ryzen-ai9-hx570', board: 'laptop-ddr5-2027', ram: ['crucial-ddr5-6400-so-32g', 'crucial-ddr5-6400-so-32g'], storage: ['samsung-9500-evo-2t'], gpu: 'rtx-6070-laptop', screen: 'screen-14-tandem-oled' }, ['ram', 'storage', 'gpu']),
  L('macbook-pro-16-m8-max', 'mac', 'MacBook Pro', 'Apple MacBook Pro 16″ M8 Max', 2030, 2032, 38000, 1.0,
    { cpu: 'apple-m8-max', board: 'apple-silicon-2027', ram: ['unified-48g'], storage: ['apple-ssd-1t-2027'], gpu: null, screen: 'screen-14-tandem-oled' }, []),
  L('macbook-air-m8', 'mac', 'MacBook Air', 'Apple MacBook Air M8', 2030, 2032, 15000, 1.3,
    { cpu: 'apple-m8', board: 'apple-silicon-2027', ram: ['unified-32g'], storage: ['apple-ssd-1t-2027'], gpu: null, screen: 'screen-14-tandem-oled' }, []),
  L('thinkpad-t14-g11', 'laptop', 'Business laptop', 'Lenovo ThinkPad T14 Gen 11', 2030, 2032, 17000, 0.8,
    { cpu: 'ryzen-ai9-hx770', board: 'laptop-camm2-2027', ram: ['camm2-lpddr5x-32g', ], storage: ['samsung-1090-evo-4t'], gpu: null, screen: 'screen-14-tandem-oled' }, ['ram', 'storage']),
  L('dgx-spark-2', 'desktop', 'Compact AI box', 'NVIDIA DGX Spark 2', 2030, 2032, 48000, 0.85,
    { cpu: 'nvidia-gx20', board: 'nvidia-gx20-board', ram: ['unified-256g-gx20'], storage: ['samsung-1090-pro-4t'], gpu: null, screen: null }, ['storage']),
  L('macbook-air-m10', 'mac', 'MacBook Air', 'Apple MacBook Air M10', 2033, 2035, 16000, 1.3,
    { cpu: 'apple-m10', board: 'apple-silicon-2027', ram: ['unified-64g'], storage: ['apple-ssd-2t-2033'], gpu: null, screen: 'screen-14-microled' }, []),
  L('thinkpad-x1-carbon-g21', 'laptop', 'Business laptop', 'Lenovo ThinkPad X1 Carbon Gen 21', 2033, 2035, 25000, 0.85,
    { cpu: 'core-ultra7-665h', board: 'laptop-camm2-2032', ram: ['camm2-lpddr6-64g'], storage: ['samsung-1290-pro-8t'], gpu: null, screen: 'screen-14-microled' }, ['ram', 'storage']),
  L('rog-zephyrus-g16-2034', 'laptop', 'Gaming laptop', 'ASUS ROG Zephyrus G16 (2034)', 2033, 2036, 26000, 0.45,
    { cpu: 'core-ultra7-665h', board: 'laptop-lpddr6-2032', ram: ['lpddr6-32g'], storage: ['wd-black-sn9500-8t'], gpu: 'rtx-8070-laptop', screen: 'screen-14-microled' }, ['storage']),
  L('macbook-pro-14-m12', 'mac', 'MacBook Pro', 'Apple MacBook Pro 14″ M12', 2036, 2038, 26000, 1.1,
    { cpu: 'apple-m12', board: 'apple-silicon-2027', ram: ['unified-96g'], storage: ['apple-ssd-2t-2033'], gpu: null, screen: 'screen-14-microled' }, []),
  L('framework-13-2036', 'laptop', 'Repairable laptop', 'Framework Laptop 13 (2036)', 2036, 2038, 18000, 0.7,
    { cpu: 'ryzen-ai9-hx1170', board: 'laptop-camm2-2032', ram: ['camm2-lpddr6-64g'], storage: ['kingston-nv8-8t'], gpu: null, screen: 'screen-14-microled' }, ['ram', 'storage']),
  L('macbook-air-m14', 'mac', 'MacBook Air', 'Apple MacBook Air M14', 2039, 2042, 17000, 1.3,
    { cpu: 'apple-m14', board: 'apple-silicon-2027', ram: ['unified-128g'], storage: ['apple-ssd-2t-2033'], gpu: null, screen: 'screen-14-microled' }, []),
  L('thinkpad-t14-g20', 'laptop', 'Business laptop', 'Lenovo ThinkPad T14 Gen 20', 2039, 2042, 19000, 0.85,
    { cpu: 'core-ultra7-965h', board: 'laptop-lpddr6-2032', ram: ['lpddr6-64g'], storage: ['samsung-1490-evo-8t'], gpu: 'rtx-10070-laptop', screen: 'screen-14-microled' }, ['storage'])
];
for (const m of MACHINES) if (m.from >= 2027) m.forecast = true;

const SPIKES = [
  { id: 'thai-floods', kinds: ['storage'], type: 'hdd', from: '2011-11', to: '2012-08', x: 1.7, ramp: 2 },
  { id: 'dram-fire', kinds: ['ram'], from: '2013-10', to: '2014-06', x: 1.35, ramp: 2 },
  { id: 'dram-2017', kinds: ['ram'], from: '2017-01', to: '2018-12', x: 2.0, ramp: 4 },
  { id: 'mining-2017', kinds: ['gpu'], from: '2017-06', to: '2018-05', x: 1.5, ramp: 2 },
  { id: 'shortage-gpu', kinds: ['gpu'], from: '2020-10', to: '2022-06', x: 1.8, ramp: 3, shortage: true },
  { id: 'shortage-chips', kinds: ['cpu', 'board', 'psu', 'laptop', 'mac', 'ready'], from: '2021-01', to: '2022-06', x: 1.15, ramp: 3, shortage: true },
  { id: 'ai-memory', kinds: ['ram'], from: '2025-09', to: '2027-06', x: 2.8, ramp: 5 },
  { id: 'ai-flash', kinds: ['storage'], type: 'ssd', from: '2025-10', to: '2027-03', x: 1.4, ramp: 4 },
  { id: 'ai-gpu', kinds: ['gpu'], from: '2026-01', to: '2026-12', x: 1.15, ramp: 3 },
  { id: 'ai-gpu-2031', kinds: ['gpu', 'ram'], from: '2031-03', to: '2032-06', x: 1.3, ramp: 3, forecast: true }
];

// ── writing ──
const lit = (v) => JSON.stringify(v).replace(/"(\w+)":/g, '$1: ').replace(/,(?=\S)/g, ', ').replace(/"/g, "'").replace(/\{(?=\S)/g, '{ ').replace(/(\S)\}/g, '$1 }');
// names hold ″ and be quiet!'s apostrophes? none have an apostrophe — check
for (const p of parts) if (/'/.test(p.name)) throw new Error('apostrophe in ' + p.name);
function write(READY) {
const head = fs.readFileSync(path.join(__dirname, 'head.txt'), 'utf8');
let s = head;
const groups = [['cpu', 'Processors (CPU)'], ['board', 'Motherboards'], ['ram', 'Memory (RAM), one stick each'], ['storage', 'Drives'], ['gpu', 'Graphics cards (GPU)'],
  ['psu', 'Power supplies (PSU)'], ['case', 'Cases'], ['cooler', 'CPU coolers'], ['fans', 'Case fans'], ['ups', 'UPS'], ['backup', 'Backups'], ['screen', "Laptops' own screens"]];
s += 'const PARTS = [\n';
const lines = [];
for (const [kind, title] of groups) {
  const list = parts.filter((p) => p.kind === kind);
  const shop = list.filter((p) => !p.machine), inside = list.filter((p) => p.machine);
  lines.push('  // ── ' + title + ' ──');
  for (const p of shop) lines.push('  ' + lit(p) + ',');
  if (inside.length) {
    lines.push('  // inside a laptop, a Mac or a ready machine only (machine: true — never sold alone)');
    for (const p of inside) lines.push('  ' + lit(p) + ',');
  }
}
s += lines.join('\n').replace(/,$/, '') + '\n];\n\n';
s += '// the ready machines: laptops, Macs, compact boxes and the shop\'s own builds (kind \'ready\', made by\n// Computer.recommend: the parts plus the shop\'s markup)\n';
s += 'const MACHINES = [\n' + [...MACHINES, ...READY].map((m) => '  ' + lit(m)).join(',\n') + '\n];\n\n';
s += '// the typical developer PC of each year: the "year\'s need" the bars are drawn against (1 = enough); between the\n// years Computer.need() interpolates. cpu, gpu: scores; disk: a drive speed score; storage: the usual system drive\n';
s += 'const TYPICAL_PC = {\n' + Object.keys(TYPICAL).map((y) => '  ' + y + ': ' + lit(TYPICAL[y])).join(',\n') + '\n};\n\n';
s += '// price spikes over the base curves: x at the top, ramping in and out over `ramp` months inside from…to\n';
s += 'const PRICE_SPIKES = [\n' + SPIKES.map((x) => '  ' + lit(x)).join(',\n') + '\n];\n';
fs.writeFileSync(out, s.replace(/\r/g, ''));
}

// the shop's ready PCs: the recommended build of the year at the parts' base prices × PC_READY_MARKUP
function readyPcs() {
  const { load } = require('../sim-files');
  const ctx = load({});
  const markup = ctx.run('PC_READY_MARKUP');
  const NAMES = { budget: 'Office PC from the shop', mid: 'Developer PC from the shop', high: 'Workstation from the shop' };
  const list = [];
  for (const y of READY_YEARS) for (const b of ['budget', 'mid', 'high']) {
    const r = ctx.run(`Computer.recommend(${y}.3, '${b}')`);
    if (!r || r.ok === 'no') throw new Error('no ready PC for ' + y + ' ' + b);
    let p0 = 0, p1 = 0;
    for (const v of Object.values(r.parts)) for (const id of [].concat(v || [])) {
      p0 += ctx.run(`Computer.basePrice('${id}', ${y})`);
      p1 += ctx.run(`Computer.basePrice('${id}', ${y + 1})`);
    }
    const kr = (x) => Math.round(x * markup / 100) * 100;
    const parts = Object.assign({}, r.parts);
    if (!parts.cooler) parts.cooler = null;
    const m = { id: 'shop-pc-' + y + '-' + b, kind: 'ready', name: NAMES[b], model: '', brand: '', from: y, to: y + 1, price: [[y, kr(p0)], [y + 1, kr(p1)]],
      parts, upgradable: ['cpu', 'board', 'ram', 'storage', 'gpu', 'psu', 'case', 'cooler', 'fans'] };
    if (y >= 2027) m.forecast = true;
    list.push(m);
  }
  return list;
}

write([]);
const READY = readyPcs();
write(READY);
console.log('data/parts.js: ' + parts.length + ' parts, ' + (MACHINES.length + READY.length) + ' machines');
