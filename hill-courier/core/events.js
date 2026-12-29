'use strict';

// Hill Courier — the event bus between the rules (sim/) and what is seen and heard. The names and their data are listed
// in spec/contracts.md. With nobody listening an event costs nothing, so the sim runs silent in Node.

const Events = {
  map: new Map(),
  // returns a function that ends the subscription
  on(name, fn) {
    let list = this.map.get(name);
    if (!list) this.map.set(name, list = []);
    list.push(fn);
    return () => { const i = list.indexOf(fn); if (i >= 0) list.splice(i, 1); };
  },
  emit(name, data) {
    const list = this.map.get(name);
    if (list) for (let i = 0; i < list.length; i++) list[i](data || {});
    const all = this.map.get('*');
    if (all) for (let i = 0; i < all.length; i++) all[i]({ name, data: data || {} });
  },
};
