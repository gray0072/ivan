'use strict';

// Sky Hub — how each game event is allowed to reach the player (playtest round 6 · group 2; the rules are in
// core/notify.js, the table "routine or critical" with the reasons is in SPEC.md › "Playtest round 6 · group 2"). Every
// GameEvents.emit of sim/ is listed here (tools/notify-check.js fails on one that is not):
//   critical — an accident, money out, a system down, a strike, a milestone: always shown and heard (a short guard keeps
//              one moment from playing the same sound twice);
//   decision — it asks for the player's answer (a task, an offer, talks, candidates, the owner's ask, a system down): the
//              same sound or line not twice in NOTIFY_ROUTINE_GAP_S, but another sound or line just before it does not
//              hold it back; each has a persistent sign on the screen anyway (the tray, the glowing Airlines button, the
//              notice on the map, the owner's line, the red badge);
//   routine  — the airport running: shown and heard at most once in NOTIFY_ROUTINE_GAP_S per kind, the repeats merged
//              into "+N more", and not two at once;
//   quiet    — the answer to the player's own action, or no sound and no line at all: never held back.
// A value may be a pair [sound's class, line's class] where they differ (taskNew: a decision's sound, and a routine "back to normal speed" line).

const NOTIFY_CLASS = {
  // ── critical ──
  bankrupt: 'critical', debtWarning: 'critical', airprox: 'critical', birdStrike: 'critical', safetyClosed: 'critical',
  safetyWarning: 'critical', strikeStart: 'critical', powerCut: 'critical', systemDown: ['decision', 'critical'],
  rank: 'critical', finale: 'critical', title: 'critical', complaints: 'routine',
  // ── decisions ──
  taskNew: ['decision', 'routine'], offer: 'decision', talksDue: 'decision', chiefCandidates: 'decision', askNew: 'decision', askDone: 'decision',
  // ── routine: the airport running by itself ──
  taskExpired: 'routine', taskDone: 'routine', queueLong: 'routine', flightDiverted: 'routine', flightCancelled: 'routine',
  airlineJoined: 'routine', airlineUpgraded: 'routine', airlineLeft: 'routine', airlineMoved: 'routine', airlineCut: 'routine', airlineGrew: 'routine',
  offerExpired: 'routine', discountEnded: 'routine', dawn: 'routine', night: 'routine', weather: 'routine', event: 'routine',
  eventEnd: 'routine', chainDone: 'routine', ploughed: 'routine', completed: 'routine', systemUp: 'routine', chiefLeft: 'routine',
  strikeEnd: 'routine', vettingDone: 'routine', holidays: 'routine', fluWave: 'routine', askLater: 'routine', askFailed: 'routine',
  curfew: 'routine', safetyReopened: 'routine', checkpoint: 'routine', record: 'routine', promo: 'routine', campaign: 'routine',
  talksAnswered: 'routine', offerAnswered: 'quiet',
  // ── the player's own actions (the sound is the answer; a bulk of them is merged on the line) ──
  levelSet: ['quiet', 'routine'], serviceSet: ['quiet', 'routine'], backupSet: ['quiet', 'routine'], repaired: ['quiet', 'routine'], drill: ['quiet', 'routine'], trained: ['quiet', 'routine'], chiefHired: ['quiet', 'routine'],
  placed: 'quiet', lineBuilt: 'quiet', landBought: 'quiet', housesBought: 'quiet', reclaimed: 'quiet', hillsLevelled: 'quiet', bulldozed: 'quiet',
  demolished: 'quiet', cantBuild: 'quiet', cantLevel: 'quiet', moved: 'quiet', expandStarted: 'quiet', runwayExtendStarted: 'quiet',
  upgraded: 'quiet', deskBought: 'quiet', shopSet: 'quiet', charges: 'quiet', resurfaced: 'quiet', cheat: 'quiet', loan: 'quiet',
  programme: 'quiet', speed: 'quiet', restored: 'quiet', speedBack: 'routine',
  // ── no sound and no line ──
  newGame: 'quiet', loaded: 'quiet', mapChanged: 'quiet', money: 'quiet',
  flightDeparted: 'quiet', flightLanded: 'quiet', pushback: 'quiet', standAssigned: 'quiet', flightAtStand: 'quiet',
  boardingStart: 'quiet', deiced: 'quiet', counterOpened: 'quiet', brandOpened: 'quiet',
  // ── sounds of the screen files that no sim event stands behind (ui/sounds.js once('<key>', '<sound>', fn, gap)) ──
  chime: 'routine',   // the boarding chime of a plane near the camera: the airport running by itself
  thunder: 'quiet',   // the roll after a lightning flash: the weather's own show, with its own 2 s guard
  // ── lines of the screen files that no single sim event stands behind ──
  divertMass: 'critical'   // (round 7 · З) ui/news.js: DIVERT_MASS or more flights diverted for one cause in a row, one summary line
};
