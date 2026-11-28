'use strict';

// Dev Life — sim/save.js: the save: the two rotating slots with a sequence number and a checksum, the birthday slot,
// the version and its migrations, export and import (spec/saves.md). Owner: session 1 · track A (core sim); hardened
// by session 5 · track B (saves hardened). Contract: spec/contracts.md › Saves.
//
// STUB (session 1): the API it will offer —
//   Save.write() → bool            the older slot; envelope { v, seq, savedAt, sum, state }
//   Save.load() → state | null     the newest slot whose checksum is right, else the birthday slot
//   Save.birthday() · Save.export() → text · Save.import(text) → state
//   Save.migrate(state) → state    Save.migrations[v] turns a v save into v + 1

const Save = {};
