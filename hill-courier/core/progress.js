'use strict';

// Hill Courier — how far the player is: which deliveries exist (data/tracks/), which are open, the next one, which delivery opens
// which part, what a finished run brings, and what the workshop sells. Reads and changes the save (core/save.js); no drawing, no rules of the driving.

const Progress = (() => {
  // the deliveries that can be played, in order
  const list = () => Track.all();
  const get = (id) => Track.find(id) || (/^(special|practice):/.test(id) ? Daily.road(id) : null);      // also a special delivery (core/daily.js)
  const inRegion = (r) => list().filter((d) => d.region === r);

  // a delivery opens when the one before it is delivered, on any difficulty
  function isOpen(d) {
    if (REGIONS.findIndex((r) => r.id === d.region) < Save.data.openTo) return true;
    const all = list(), i = all.findIndex((x) => x.id === d.id);
    return i <= 0 || Save.isDone(all[i].id) || Save.isDone(all[i - 1].id);
  }
  const next = () => list().find((d) => isOpen(d) && !Save.isDone(d.id)) || null;
  const after = (id) => { const all = list(), i = all.findIndex((x) => x.id === id); return all[i + 1] || null; };
  const regionOpen = (r) => { const a = inRegion(r); return !!a.length && isOpen(a[0]); };
  // the endless road of a region waits for its first two deliveries
  const endlessOpen = (r) => inRegion(r).slice(0, 2).every((d) => Save.isDone(d.id)) && !!inRegion(r).length;

  const isLast = (d) => { const l = inRegion(d.region); return l[l.length - 1].id === d.id; };
  // the best distance on the endless road of a region (m), the flags before and after a distance
  const record = (r, diff = Save.data.difficulty) => Math.round((Save.data.endless[r] || {})[diff] || 0);
  const nextFlag = (m) => FLAGS.find((f) => f > m) || (Math.floor(m / 1000) + 1) * 1000;
  const lastFlag = (m) => (m >= FLAGS[FLAGS.length - 1] ? Math.floor(m / 1000) * 1000 : FLAGS.slice().reverse().find((f) => f <= m) || 0);

  // the delivery that opens a part, or null
  const opener = (part) => list().find((d) => (d.opens || []).includes(part)) || null;
  const has = (part) => Save.data.parts.includes(part);
  function givePart(part) { if (part && !has(part)) { Save.data.parts.push(part); return true; } return false; }
  // the parts that belong to everything done before: repairs an old save, and gives what a delivery needs from its start
  function sync() {
    for (const d of list()) {
      if (Save.isDone(d.id)) (d.opens || []).forEach(givePart);
      if (isOpen(d)) (d.gives || []).forEach(givePart);
    }
  }

  // a delivered run -> { newStars, record, parts:[new parts], shape: a new blueprint or null, coins }
  function finish(d, difficulty, result, cheated) {
    const out = { newStars: [false, false, false], record: false, parts: [], shape: null, first: !Save.isDone(d.id) };
    if (cheated) return out;
    Object.assign(out, Save.record(d.id, difficulty, result.stars, result.time));
    delete Save.data.fails[d.id];
    for (const p of d.opens || []) if (givePart(p)) out.parts.push(p);
    if (result.shape && !Save.data.album.includes(result.shape)) { Save.data.album.push(result.shape); out.shape = result.shape; }
    sync();
    Save.write();
    return out;
  }

  // ---------- coins: the farther the region, the more it pays (PAY in constants.js) ----------
  const worth = (value, region) => Math.round(value * (PAY.region[REGIONS.findIndex((r) => r.id === region)] || 1));
  // the coins of a special delivery count like those of a known road: what makes it worth more are its stars, which are new every day
  const known = (id) => Save.isDone(id) || /^(special|practice):/.test(id);
  // what one coin of the road is worth on this drive; with the coin catcher it need not be a whole number, purse() rounds the sum
  function coinValue(kind, id, region) {
    const full = worth(RULES.coinValue, region);
    return (kind === 'delivery' && !known(id) ? full : Math.round(full * PAY.again)) * (1 + upgradeValue('catcher', Save.data.upgrades.catcher));
  }
  // what the coins of a drive come to: on the endless road every coin counts a little less than the one before
  const purse = (kind, n, value) => Math.round(value * (kind === 'endless' ? PAY.endless * (1 - Math.exp(-n / PAY.endless)) : n));
  // what a delivered run pays. Ask before the parcels are written down; gain is what finish() returned
  function pay(d, run, value, gain) {
    const parcels = (run.parcels || []).filter((p) => !Save.data.parcels.includes(p)).length;
    return purse('delivery', run.coins, value) + parcels * worth(RULES.parcelValue, d.region) + gain.newStars.filter(Boolean).length * worth(RULES.starValue, d.region);
  }

  // ---------- the workshop ----------
  // the price of the next level, or null: it is at its last one, or it has nothing to improve yet (gadgets before the first gadget)
  const closed = (k) => k === 'gadgets' && !Object.keys(PARTS.gadget).some(has);
  const price = (k) => (closed(k) || Save.data.upgrades[k] >= UPGRADE_LEVELS ? null : UPGRADE_PRICES[Save.data.upgrades[k]]);
  const canBuy = (k) => price(k) !== null && Save.data.coins >= price(k);
  function buy(k) {
    if (!canBuy(k)) return false;
    Save.data.coins -= price(k); Save.data.upgrades[k]++;
    Save.write();
    return true;
  }
  // the dot on the workshop's button: something can be bought that could not be bought when the workshop was last looked at.
  // Save.data.shop = { upgrade: the level that could be bought then }
  const shopNews = () => Object.keys(UPGRADES).some((k) => canBuy(k) && Save.data.shop[k] !== Save.data.upgrades[k] + 1);
  function shopSeen() {
    Save.data.shop = {};
    for (const k in UPGRADES) if (canBuy(k)) Save.data.shop[k] = Save.data.upgrades[k] + 1;
    Save.write();
  }

  return { coinValue, purse, pay, closed, price, canBuy, buy, shopNews, shopSeen, list, get, inRegion, isOpen, next, after, regionOpen, endlessOpen, isLast, record, nextFlag, lastFlag, opener, has, givePart, sync, finish };
})();
