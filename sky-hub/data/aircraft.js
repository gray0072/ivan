'use strict';

// Sky Hub — the 18 aircraft types (spec/contracts.md § 6: the ids and the drawing fields are fixed), as plain data. Round 6 · group 6 added three real freighters — the ATR 72-600F,
// the Boeing 737-800 converted freighter and the Boeing 767-300F — so that cargo airlines can come at rank 3, long before the 747-8F's 3 300 m runway and F stand (rank 4 and 5).
// Read by sim/ (schedule, flights, stands, turnaround, market, airlines), render/aircraft.js (the drawing fields) and
// the screens. Each type has:
//   drawing (contracts § 6): name, span, length (m), engines 'jet' | 'prop', engineCount 2 | 4, mount 'wing' | 'tail',
//            wing 'low' | 'high', tail 'low' | 't', decks 1 | 2, cargo (a freighter: no windows, no passengers)
//   sim:     mtow    maximum take-off weight, tonnes (the landing fee is per tonne)
//            seats   a typical cabin (the passengers; a freighter 0)
//            freight tonnes a freighter carries (the cargo fee)
//            turn    minutes of a normal turnaround at the stand (a low-cost airline may fly it faster: its temper)
//            code    the stand code from the span (C < 36 m, E < 65 m, F up to 80 m; the game has no D stands, so a
//                    D-sized type takes an E stand) — the same as Stands.codeOf works out
//            fire    the fire category it needs (ICAO RFF, from its length and fuselage width)
//            runway  the runway length it needs, m (SPEC.md › What can be built: 1 800 m up to the A320 and the 737, 2 500 up
//                    to the 787 and the A330, 3 300 for the 777 and the A380)
//   src / check  where the numbers come from, and what still has to be checked

const AIRCRAFT = {
  atr72: { name: 'ATR 72-600', span: 27.05, length: 27.17, engines: 'prop', engineCount: 2, mount: 'wing', wing: 'high', tail: 't', decks: 1, cargo: false,
    mtow: 23, seats: 70, turn: 25, code: 'C', fire: 5, runway: 1800,
    src: 'atr-aircraft.com ATR 72-600 (27.05 m span, 27.17 m long, MTOW 23 t, up to 78 seats)', check: 'seats: 68–72 in most airline cabins' },
  dh8d: { name: 'De Havilland Dash 8-400', span: 28.4, length: 32.8, engines: 'prop', engineCount: 2, mount: 'wing', wing: 'high', tail: 't', decks: 1, cargo: false,
    mtow: 29.3, seats: 78, turn: 25, code: 'C', fire: 6, runway: 1800,
    src: 'en.wikipedia De Havilland Canada Dash 8 (Q400: 28.4 m span, 32.8 m long, MTOW 29.3 t)', check: 'Widerøe seats 78' },
  e190: { name: 'Embraer E190', span: 28.72, length: 36.24, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: false,
    mtow: 51.8, seats: 100, turn: 30, code: 'C', fire: 6, runway: 1800,
    src: 'en.wikipedia Embraer E-Jet family (E190: 28.72 m span, 36.24 m long, MTOW 51.8 t)', check: 'seats 96–114 by airline' },
  a220: { name: 'Airbus A220-300', span: 35.1, length: 38.7, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: false,
    mtow: 70.9, seats: 140, turn: 35, code: 'C', fire: 6, runway: 1800,
    src: 'airbus.com A220-300 (35.1 m span, 38.7 m long, MTOW 70.9 t, 120–160 seats)', check: '' },
  a320: { name: 'Airbus A320neo', span: 35.8, length: 37.57, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: false,
    mtow: 79, seats: 180, turn: 35, code: 'C', fire: 6, runway: 1800,
    src: 'airbus.com A320neo (35.8 m span, 37.57 m long, MTOW 79 t, 150–180 seats)', check: '' },
  a321: { name: 'Airbus A321neo', span: 35.8, length: 44.51, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: false,
    mtow: 97, seats: 220, turn: 40, code: 'C', fire: 7, runway: 2500,
    src: 'airbus.com A321neo (44.51 m long, MTOW 97 t, 180–220 seats)', check: 'the game asks 2 500 m: a full A321neo needs about 2 000–2 300 m' },
  b738: { name: 'Boeing 737-800', span: 35.79, length: 39.47, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: false,
    mtow: 79, seats: 189, turn: 35, code: 'C', fire: 7, runway: 1800,
    src: 'en.wikipedia Boeing 737 Next Generation (-800: 35.79 m span with winglets, 39.47 m long, MTOW 79 t, 189 seats one class)', check: '' },
  b38m: { name: 'Boeing 737 MAX 8', span: 35.92, length: 39.52, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: false,
    mtow: 82.2, seats: 189, turn: 35, code: 'C', fire: 7, runway: 1800,
    src: 'en.wikipedia Boeing 737 MAX (MAX 8: 35.92 m span, 39.52 m long, MTOW 82.2 t)', check: 'Ryanair\'s 8-200 has 197 seats' },
  a330: { name: 'Airbus A330-300', span: 60.3, length: 63.66, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: false,
    mtow: 242, seats: 290, turn: 75, code: 'E', fire: 9, runway: 2500,
    src: 'airbus.com A330-300 (60.3 m span, 63.66 m long, MTOW 242 t)', check: 'seats 260–300 by airline' },
  b789: { name: 'Boeing 787-9', span: 60.12, length: 62.81, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: false,
    mtow: 254, seats: 290, turn: 80, code: 'E', fire: 9, runway: 2500,
    src: 'en.wikipedia Boeing 787 Dreamliner (-9: 60.12 m span, 62.81 m long, MTOW 254 t, 290 seats two classes)', check: '' },
  b77w: { name: 'Boeing 777-300ER', span: 64.8, length: 73.86, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: false,
    mtow: 351.5, seats: 360, turn: 90, code: 'E', fire: 9, runway: 3300,
    src: 'en.wikipedia Boeing 777 (-300ER: 64.8 m span, 73.86 m long, MTOW 351.5 t)', check: 'Emirates has 354–428 seats by cabin' },
  a359: { name: 'Airbus A350-900', span: 64.75, length: 66.8, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: false,
    mtow: 283, seats: 320, turn: 85, code: 'E', fire: 9, runway: 2500,
    src: 'airbus.com A350-900 (64.75 m span, 66.8 m long, MTOW 283 t, 300–350 seats)', check: 'the game asks 2 500 m: a full A350 on a long flight needs more' },
  a388: { name: 'Airbus A380-800', span: 79.75, length: 72.72, engines: 'jet', engineCount: 4, mount: 'wing', wing: 'low', tail: 'low', decks: 2, cargo: false,
    mtow: 575, seats: 500, turn: 120, code: 'F', fire: 10, runway: 3300,
    src: 'airbus.com A380 (79.75 m span, 72.72 m long, MTOW 575 t)', check: 'seats 480–615 by airline' },
  b748f: { name: 'Boeing 747-8F', span: 68.4, length: 76.25, engines: 'jet', engineCount: 4, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: true,
    mtow: 447.7, seats: 0, freight: 137, turn: 120, code: 'F', fire: 9, runway: 3300,
    src: 'en.wikipedia Boeing 747-8 (-8F: 68.4 m span, 76.25 m long, MTOW 447.7 t, 137.7 t of freight)', check: 'a freighter may use a lower fire category than the passenger 747' },
  atr72f: { name: 'ATR 72-600F', span: 27.05, length: 27.17, engines: 'prop', engineCount: 2, mount: 'wing', wing: 'high', tail: 't', decks: 1, cargo: true,
    mtow: 23, seats: 0, freight: 8, turn: 30, code: 'C', fire: 5, runway: 1800,
    src: 'atr-aircraft.com ATR 72-600F (the cargo version of the ATR 72: MTOW 23 t, about 8 t of freight)', check: 'payload 7.5–8.5 t by the cargo door and the fit' },
  b738f: { name: 'Boeing 737-800BCF', span: 35.79, length: 39.47, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: true,
    mtow: 79, seats: 0, freight: 23, turn: 40, code: 'C', fire: 7, runway: 1800,
    src: 'boeing.com 737-800 converted freighter (BCF / SF): 35.79 m span, 39.47 m long, MTOW 79 t, about 23 t of freight', check: 'payload 22–24 t' },
  b763f: { name: 'Boeing 767-300F', span: 47.57, length: 54.94, engines: 'jet', engineCount: 2, mount: 'wing', wing: 'low', tail: 'low', decks: 1, cargo: true,
    mtow: 186.9, seats: 0, freight: 52, turn: 70, code: 'E', fire: 8, runway: 2500,
    src: 'en.wikipedia Boeing 767 (-300F: 47.57 m span, 54.94 m long, MTOW 186.9 t, about 52 t of freight)', check: 'the game has no D stands: a 48 m span takes an E stand; fire category 8 by its length' },
  gl7t: { name: 'Bombardier Global 7500', span: 31.7, length: 33.8, engines: 'jet', engineCount: 2, mount: 'tail', wing: 'low', tail: 't', decks: 1, cargo: false,
    mtow: 52.2, seats: 14, turn: 30, code: 'C', fire: 6, runway: 1800,
    src: 'businessaircraft.bombardier.com Global 7500 (31.7 m span, 33.8 m long, MTOW 52.2 t, up to 19 passengers)', check: 'fire category 6 by its length; seats as flown 12–14' }
};
