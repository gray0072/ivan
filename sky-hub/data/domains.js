'use strict';

// Sky Hub — the airport's services and their ladder (SPEC.md › Руки, люди, автоматизация): 0 by hand (the player's
// task tray), 1 people (a team with a head), 2 a system, 3 integrated systems. Session 2 plays level 0 only: every
// service is the player's hands, and what they miss the duty officer does late and badly. The numbers of levels 1–3
// are stubs for session 3 (people, systems, breakdowns). Read by sim/tasks.js (which service a task belongs to, how
// long the duty officer takes), sim/month.js (the month's efficiency of the services by hand) and the ops screens.
//
// DOMAINS[id]: name, icon, tasks (the kinds of tray task it makes by hand), snowOnly (only in countries with snow),
//   levels: [by hand, people, system, integrated]; above 0: name, staff (jobs), price (to set up), month (running cost
//   besides wages), delay (game minutes before a task is done), right (share of good choices), eff (the month's
//   efficiency of the service at that level), it (IT jobs a system needs), mtbf (game hours between failures).
// TASK_DOMAIN[kind]: the service of each kind of task.

const DOMAINS = {
  stands: { name: 'Stands', icon: '🛬', tasks: ['stand'], levels: [
    { name: 'By hand', eff: 0.6 },
    { name: 'Stand planners', staff: 4, price: 0, month: 0, delay: 1, right: 0.85, eff: 0.8 },
    { name: 'Stand allocation system', staff: 2, price: 25 * MIO, month: 150000, delay: 0.5, right: 0.97, eff: 0.92, it: 3, mtbf: 30 },
    { name: 'A-CDM (shared times)', staff: 2, price: 60 * MIO, month: 400000, delay: 0.25, right: 0.99, eff: 0.97, it: 4, mtbf: 50 }
  ] },
  turnaround: { name: 'Turnaround', icon: '⛽', tasks: ['turn'], levels: [
    { name: 'By hand', eff: 0.6 },
    { name: 'Ramp team', staff: 6, price: 0, month: 0, delay: 1.5, right: 0.9, eff: 0.8 },
    { name: 'Turnaround planning system', staff: 3, price: 30 * MIO, month: 180000, delay: 0.5, right: 0.97, eff: 0.9, it: 2, mtbf: 30 },
    { name: 'Connected apron', staff: 2, price: 70 * MIO, month: 450000, delay: 0.25, right: 0.99, eff: 0.96, it: 3, mtbf: 40 }
  ] },
  baggage: { name: 'Baggage', icon: '🛄', tasks: [], levels: [
    { name: 'By hand', eff: 0.6 },
    { name: 'Baggage handlers', staff: 8, price: 0, month: 0, delay: 1.5, right: 0.92, eff: 0.8 },
    { name: 'Conveyor belts', staff: 4, price: 30 * MIO, month: 100000, delay: 0.5, right: 0.98, eff: 0.9, it: 0, mtbf: 18 },
    { name: 'Bar-code sorting', staff: 3, price: 120 * MIO, month: 400000, delay: 0.25, right: 0.995, eff: 0.96, it: 3, mtbf: 30 }
  ] },
  checkin: { name: 'Check-in', icon: '🧳', tasks: ['checkin'], levels: [
    { name: 'By hand', eff: 0.6 },
    { name: 'Desk scheduler', staff: 3, price: 0, month: 0, delay: 3, right: 0.9, eff: 0.8 },
    { name: 'Check-in system', staff: 1, price: 18 * MIO, month: 120000, delay: 1, right: 0.97, eff: 0.9, it: 2, mtbf: 25 },
    { name: 'Kiosks and self bag drop', staff: 1, price: 40 * MIO, month: 300000, delay: 0.5, right: 0.99, eff: 0.96, it: 3, mtbf: 40 }
  ] },
  security: { name: 'Security', icon: '🛂', tasks: ['lane'], levels: [
    { name: 'By hand', eff: 0.6 },
    { name: 'Security supervisors', staff: 3, price: 0, month: 0, delay: 2, right: 0.9, eff: 0.8 },
    { name: 'Queue sensors', staff: 1, price: 15 * MIO, month: 90000, delay: 0.5, right: 0.97, eff: 0.9, it: 2, mtbf: 30 },
    { name: 'CT scanners', staff: 1, price: 80 * MIO, month: 500000, delay: 0.25, right: 0.99, eff: 0.96, it: 3, mtbf: 40 }
  ] },
  passport: { name: 'Passport control', icon: '🛃', tasks: ['booth'], levels: [
    { name: 'By hand', eff: 0.6 },
    { name: 'Border shift planners', staff: 2, price: 0, month: 0, delay: 2, right: 0.9, eff: 0.8 },
    { name: 'E-gates', staff: 1, price: 30 * MIO, month: 200000, delay: 0.5, right: 0.97, eff: 0.9, it: 2, mtbf: 30 },
    { name: 'Biometric border', staff: 1, price: 70 * MIO, month: 400000, delay: 0.25, right: 0.99, eff: 0.96, it: 3, mtbf: 40 }
  ] },
  snow: { name: 'Snow and ice', icon: '❄️', tasks: [], snowOnly: true, levels: [
    { name: 'By hand', eff: 0.6 },
    { name: 'Snow chief with convoys', staff: 4, price: 0, month: 0, delay: 4, right: 0.9, eff: 0.8 },
    { name: 'Weather-based clearing plan', staff: 2, price: 12 * MIO, month: 80000, delay: 1.5, right: 0.97, eff: 0.9, it: 1, mtbf: 40 },
    { name: 'Self-driving ploughs', staff: 1, price: 50 * MIO, month: 300000, delay: 0.5, right: 1, eff: 0.96, it: 2, mtbf: 35 }
  ] },
  deice: { name: 'De-icing', icon: '🧊', tasks: [], snowOnly: true, levels: [
    { name: 'By hand', eff: 0.6 },
    { name: 'De-icing crew', staff: 4, price: 0, month: 0, delay: 1.5, right: 0.92, eff: 0.8 },
    { name: 'De-icing pad sequencing', staff: 2, price: 20 * MIO, month: 120000, delay: 0.5, right: 0.97, eff: 0.9, it: 1, mtbf: 30 },
    { name: 'Glycol recovery', staff: 2, price: 50 * MIO, month: 250000, delay: 0.25, right: 0.99, eff: 0.96, it: 2, mtbf: 40 }
  ] },
  info: { name: 'Information', icon: '📢', tasks: [], levels: [
    { name: 'By hand', eff: 0.6 },
    { name: 'Information desk', staff: 3, price: 0, month: 0, delay: 1, right: 0.9, eff: 0.8 },
    { name: 'Flight information displays', staff: 1, price: 10 * MIO, month: 60000, delay: 0.25, right: 0.98, eff: 0.9, it: 1, mtbf: 40 },
    { name: 'App and displays together', staff: 1, price: 25 * MIO, month: 150000, delay: 0.1, right: 0.99, eff: 0.96, it: 2, mtbf: 50 }
  ] },
  parking: { name: 'Parking', icon: '🅿️', tasks: [], levels: [
    { name: 'By hand', eff: 0.6 },
    { name: 'Parking attendants', staff: 2, price: 0, month: 0, delay: 2, right: 0.9, eff: 0.8 },
    { name: 'Number-plate cameras', staff: 0, price: 8 * MIO, month: 50000, delay: 0.25, right: 0.98, eff: 0.9, it: 1, mtbf: 50 },
    { name: 'Pre-booked parking', staff: 0, price: 15 * MIO, month: 90000, delay: 0.1, right: 0.99, eff: 0.96, it: 1, mtbf: 60 }
  ] },
  birds: { name: 'Birds', icon: '🐦', tasks: [], levels: [
    { name: 'By hand', eff: 0.6 },
    { name: 'Wildlife team', staff: 2, price: 0, month: 0, delay: 3, right: 0.9, eff: 0.8 },
    { name: 'Bird radar', staff: 1, price: 20 * MIO, month: 100000, delay: 1, right: 0.97, eff: 0.9, it: 1, mtbf: 40 },
    { name: 'Radar and the tower together', staff: 1, price: 40 * MIO, month: 200000, delay: 0.5, right: 0.99, eff: 0.96, it: 2, mtbf: 50 }
  ] },
  maintenance: { name: 'Maintenance', icon: '🔧', tasks: [], levels: [
    { name: 'By hand', eff: 0.6 },
    { name: 'Maintenance crew', staff: 6, price: 0, month: 0, delay: 4, right: 0.9, eff: 0.8 },
    { name: 'Planned maintenance system', staff: 3, price: 15 * MIO, month: 90000, delay: 1, right: 0.97, eff: 0.9, it: 1, mtbf: 40 },
    { name: 'Sensors on every surface', staff: 2, price: 40 * MIO, month: 250000, delay: 0.5, right: 0.99, eff: 0.96, it: 2, mtbf: 50 }
  ] },
  fire: { name: 'Fire service', icon: '🚒', tasks: [], levels: [
    { name: 'By hand', eff: 0.6 },
    { name: 'Fire crews', staff: 0, price: 0, month: 0, delay: 1, right: 0.95, eff: 0.85 },
    { name: 'Alarm and dispatch system', staff: 0, price: 10 * MIO, month: 60000, delay: 0.5, right: 0.98, eff: 0.92, it: 1, mtbf: 60 },
    { name: 'Integrated emergency centre', staff: 0, price: 30 * MIO, month: 150000, delay: 0.25, right: 0.99, eff: 0.96, it: 2, mtbf: 60 }
  ] }
};

const TASK_DOMAIN = { stand: 'stands', turn: 'turnaround', checkin: 'checkin', lane: 'security', booth: 'passport' };
