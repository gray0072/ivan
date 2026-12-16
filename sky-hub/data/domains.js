'use strict';

// Sky Hub — the airport's services and their ladder (SPEC.md › Hands, people, automation): 0 by hand (the player's
// task tray; what the player misses the duty officer does late and badly), 1 people (a team with a chief: wages
// every month; sick leave, fatigue, strikes, holidays), 2 a system (a big price, a licence and IT staff every month;
// breakdowns, failed updates, power cuts; the staff forget the manual way — the drill), 3 integrated systems (the
// biggest price, a strong IT department; one failure takes several services down at once). Level 1 opens at rank 2,
// level 2 at rank 3, level 3 at rank 5 (LEVEL_RANK in constants.js). Read by sim/tasks.js (which service a task
// belongs to), sim/people.js (the departments: their jobs, their union, the chief's outfit), sim/systems.js (prices,
// licences, IT, breakdowns, the month's efficiency, payback), sim/month.js and the Ops centre.
//
// DOMAINS[id]:
//   name, icon, tasks (the kinds of tray task it makes by hand), snowOnly (only in countries with snow),
//   dept (the department's name), union (its union, named by its role — never after a real union), outfit (the chief's
//   portrait outfit, contracts § 8), vetting (new staff need a background check before they count: VETTING_MONTHS),
//   unit / per: what the work grows with — 'flights' (rotations a day), 'pax' (departing passengers a day), 'intl'
//   (international departing passengers a day) — and how much of it one team of level 1's staff handles: a team has
//   ceil(staff × max(1, work / per)) jobs; a system's operators handle `reach` times more (ceil(staff × max(1, work /
//   (per × reach)))), so a system saves wages only where the traffic is big (Systems.payback).
//   levels: [by hand, people, system, integrated]; above 0: name, staff (jobs at the smallest traffic), price (to set
//   up, × the country's price level), month (licence and spare parts a month, × the price level), delay (game minutes
//   before a task is done), right (share of good choices), eff (the month's efficiency of the service at that level;
//   by hand 0.6), it (IT jobs a system needs), mtbf (game hours of the played day between breakdowns, on average),
//   fix (game minutes a breakdown takes to mend), reach (see unit / per).
// TASK_DOMAIN[kind]: the service of each kind of task.

const DOMAINS = {
  stands: { name: 'Stands', icon: '🛬', tasks: ['stand'], dept: 'Stand planning', union: "The operations staff's union",
    outfit: 'suit', unit: 'flights', per: 30, levels: [
      { name: 'By hand', eff: 0.6 },
      { name: 'Stand planners', staff: 4, price: 0, month: 0, delay: 1, right: 0.85, eff: 0.8 },
      { name: 'Stand allocation system', staff: 1, price: 20 * MIO, month: 90000, delay: 0.5, right: 0.97, eff: 0.92, it: 1, mtbf: 70, fix: 60, reach: 5 },
      { name: 'A-CDM (shared times)', staff: 1, price: 60 * MIO, month: 250000, delay: 0.25, right: 0.99, eff: 0.97, it: 3, mtbf: 110, fix: 45, reach: 8 }
    ] },
  turnaround: { name: 'Turnaround', icon: '⛽', tasks: ['turn'], dept: 'Ground handling', union: "The apron workers' union",
    outfit: 'hivis', unit: 'flights', per: 12, levels: [
      { name: 'By hand', eff: 0.6 },
      { name: 'Apron team', staff: 6, price: 0, month: 0, delay: 1.5, right: 0.9, eff: 0.8 },
      { name: 'Turnaround planning system', staff: 2, price: 30 * MIO, month: 120000, delay: 0.5, right: 0.97, eff: 0.9, it: 1, mtbf: 70, fix: 60, reach: 4 },
      { name: 'Connected apron', staff: 2, price: 70 * MIO, month: 300000, delay: 0.25, right: 0.99, eff: 0.96, it: 3, mtbf: 100, fix: 45, reach: 7 }
    ] },
  baggage: { name: 'Baggage', icon: '🛄', tasks: [], dept: 'Baggage', union: "The baggage handlers' union",
    outfit: 'hivis', vetting: true, unit: 'pax', per: 1000, levels: [
      { name: 'By hand', eff: 0.6 },
      { name: 'Baggage handlers', staff: 8, price: 0, month: 0, delay: 1.5, right: 0.92, eff: 0.8 },
      { name: 'Conveyor belts', staff: 3, price: 30 * MIO, month: 80000, delay: 0.5, right: 0.98, eff: 0.9, it: 1, mtbf: 60, fix: 70, reach: 4 },
      { name: 'Bar-code sorting', staff: 2, price: 120 * MIO, month: 300000, delay: 0.25, right: 0.995, eff: 0.96, it: 3, mtbf: 100, fix: 50, reach: 8 }
    ] },
  checkin: { name: 'Check-in', icon: '🧳', tasks: ['checkin'], dept: 'Terminal service', union: "The terminal staff's union",
    outfit: 'suit', unit: 'pax', per: 1500, levels: [
      { name: 'By hand', eff: 0.6 },
      { name: 'Desk scheduler', staff: 3, price: 0, month: 0, delay: 3, right: 0.9, eff: 0.8 },
      { name: 'Check-in system', staff: 1, price: 18 * MIO, month: 80000, delay: 1, right: 0.97, eff: 0.9, it: 1, mtbf: 70, fix: 50, reach: 4 },
      { name: 'Kiosks and self bag drop', staff: 1, price: 40 * MIO, month: 200000, delay: 0.5, right: 0.99, eff: 0.96, it: 2, mtbf: 110, fix: 40, reach: 8 }
    ] },
  security: { name: 'Security', icon: '🛂', tasks: ['lane'], dept: 'Security', union: "The security staff's union",
    outfit: 'uniform', vetting: true, unit: 'pax', per: 1500, levels: [
      { name: 'By hand', eff: 0.6 },
      { name: 'Security supervisors', staff: 3, price: 0, month: 0, delay: 2, right: 0.9, eff: 0.8 },
      { name: 'Queue sensors', staff: 1, price: 15 * MIO, month: 70000, delay: 0.5, right: 0.97, eff: 0.9, it: 1, mtbf: 80, fix: 45, reach: 4 },
      { name: 'CT scanners', staff: 1, price: 80 * MIO, month: 350000, delay: 0.25, right: 0.99, eff: 0.96, it: 3, mtbf: 110, fix: 45, reach: 8 }
    ] },
  passport: { name: 'Passport control', icon: '🛃', tasks: ['booth'], dept: 'Border', union: "The border officers' union",
    outfit: 'uniform', vetting: true, unit: 'intl', per: 1000, levels: [
      { name: 'By hand', eff: 0.6 },
      { name: 'Border shift planners', staff: 2, price: 0, month: 0, delay: 2, right: 0.9, eff: 0.8 },
      { name: 'E-gates', staff: 1, price: 30 * MIO, month: 150000, delay: 0.5, right: 0.97, eff: 0.9, it: 1, mtbf: 70, fix: 50, reach: 4 },
      { name: 'Biometric border', staff: 1, price: 70 * MIO, month: 300000, delay: 0.25, right: 0.99, eff: 0.96, it: 2, mtbf: 110, fix: 45, reach: 8 }
    ] },
  snow: { name: 'Snow and ice', icon: '❄️', tasks: ['plough'], snowOnly: true, dept: 'Snow clearing', union: "The maintenance workers' union",
    outfit: 'hivis', unit: 'flights', per: 50, levels: [
      { name: 'By hand', eff: 0.6 },
      { name: 'Snow chief with convoys', staff: 4, price: 0, month: 0, delay: 4, right: 0.9, eff: 0.8 },
      { name: 'Weather-based clearing plan', staff: 2, price: 12 * MIO, month: 60000, delay: 1.5, right: 0.97, eff: 0.9, it: 1, mtbf: 90, fix: 60, reach: 4 },
      { name: 'Self-driving ploughs', staff: 1, price: 50 * MIO, month: 250000, delay: 0.5, right: 1, eff: 0.96, it: 2, mtbf: 100, fix: 50, reach: 7 }
    ] },
  deice: { name: 'De-icing', icon: '🧊', tasks: ['deice'], snowOnly: true, dept: 'De-icing', union: "The apron workers' union",
    outfit: 'hivis', unit: 'flights', per: 35, levels: [
      { name: 'By hand', eff: 0.6 },
      { name: 'De-icing crew', staff: 4, price: 0, month: 0, delay: 1.5, right: 0.92, eff: 0.8 },
      { name: 'De-icing queue planner', staff: 2, price: 20 * MIO, month: 90000, delay: 0.5, right: 0.97, eff: 0.9, it: 1, mtbf: 80, fix: 60, reach: 4 },
      { name: 'Glycol recovery (de-icing fluid reused)', staff: 2, price: 50 * MIO, month: 200000, delay: 0.25, right: 0.99, eff: 0.96, it: 2, mtbf: 110, fix: 50, reach: 6 }
    ] },
  info: { name: 'Information', icon: '📢', tasks: ['child', 'board'], dept: 'Information', union: "The terminal staff's union",
    outfit: 'casual', unit: 'pax', per: 3000, levels: [
      { name: 'By hand', eff: 0.6 },
      { name: 'Information desk', staff: 3, price: 0, month: 0, delay: 1, right: 0.9, eff: 0.8 },
      { name: 'Flight information displays', staff: 1, price: 8 * MIO, month: 40000, delay: 0.25, right: 0.98, eff: 0.9, it: 1, mtbf: 100, fix: 40, reach: 5 },
      { name: 'App and displays together', staff: 1, price: 25 * MIO, month: 120000, delay: 0.1, right: 0.99, eff: 0.96, it: 2, mtbf: 120, fix: 40, reach: 8 }
    ] },
  parking: { name: 'Parking', icon: '🅿️', tasks: [], dept: 'Parking', union: "The terminal staff's union",
    outfit: 'casual', unit: 'pax', per: 3000, levels: [
      { name: 'By hand', eff: 0.6 },
      { name: 'Parking attendants', staff: 2, price: 0, month: 0, delay: 2, right: 0.9, eff: 0.8 },
      { name: 'Number-plate cameras', staff: 0, price: 6 * MIO, month: 30000, delay: 0.25, right: 0.98, eff: 0.9, it: 1, mtbf: 110, fix: 40, reach: 5 },
      { name: 'Pre-booked parking', staff: 0, price: 15 * MIO, month: 80000, delay: 0.1, right: 0.99, eff: 0.96, it: 1, mtbf: 120, fix: 40, reach: 8 }
    ] },
  birds: { name: 'Birds', icon: '🐦', tasks: ['animal'], dept: 'Wildlife', union: "The maintenance workers' union",
    outfit: 'hivis', unit: 'flights', per: 70, levels: [
      { name: 'By hand', eff: 0.6 },
      { name: 'Wildlife team', staff: 2, price: 0, month: 0, delay: 3, right: 0.9, eff: 0.8 },
      { name: 'Bird radar', staff: 1, price: 15 * MIO, month: 70000, delay: 1, right: 0.97, eff: 0.9, it: 1, mtbf: 100, fix: 60, reach: 4 },
      { name: 'Radar and the tower together', staff: 1, price: 40 * MIO, month: 150000, delay: 0.5, right: 0.99, eff: 0.96, it: 2, mtbf: 120, fix: 50, reach: 6 }
    ] },
  maintenance: { name: 'Maintenance', icon: '🔧', tasks: ['fix'], dept: 'Maintenance', union: "The maintenance workers' union",
    outfit: 'hivis', unit: 'flights', per: 30, levels: [
      { name: 'By hand', eff: 0.6 },
      { name: 'Maintenance crew', staff: 6, price: 0, month: 0, delay: 4, right: 0.9, eff: 0.8 },
      { name: 'Planned maintenance system', staff: 3, price: 15 * MIO, month: 70000, delay: 1, right: 0.97, eff: 0.9, it: 1, mtbf: 90, fix: 60, reach: 3 },
      { name: 'Sensors on every surface', staff: 2, price: 40 * MIO, month: 180000, delay: 0.5, right: 0.99, eff: 0.96, it: 2, mtbf: 110, fix: 50, reach: 6 }
    ] },
  fire: { name: 'Fire service', icon: '🚒', tasks: [], dept: 'Fire and rescue', union: "The firefighters' union",
    outfit: 'firefighter', unit: 'flights', per: 80, levels: [
      { name: 'By hand', eff: 0.6 },
      { name: 'Fire chief and dispatchers', staff: 2, price: 0, month: 0, delay: 1, right: 0.95, eff: 0.85 },
      { name: 'Alarm and dispatch system', staff: 1, price: 10 * MIO, month: 50000, delay: 0.5, right: 0.98, eff: 0.92, it: 1, mtbf: 120, fix: 40, reach: 4 },
      { name: 'Integrated emergency centre', staff: 1, price: 30 * MIO, month: 120000, delay: 0.25, right: 0.99, eff: 0.96, it: 2, mtbf: 120, fix: 40, reach: 6 }
    ] }
};

const TASK_DOMAIN = { stand: 'stands', turn: 'turnaround', checkin: 'checkin', lane: 'security', booth: 'passport',
  plough: 'snow', deice: 'deice', animal: 'birds', fix: 'maintenance', child: 'info', board: 'info' };
