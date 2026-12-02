// inventory.ts (JS): seeds, the harvest basket, coins and the seed shop.
// Seeds are spent by planting; hybrids are never sold in the shop — a hybrid
// seed only ever arrives on a bee's wings.

import { ALL_VARIETIES, SHOP_ORDER, VARIETIES } from './config.js';

/** A fresh purse: starting coins, starting seeds, an empty basket. */
export function newInventory(startCoins, startSeeds) {
  const seeds = {};
  for (const id of Object.keys(ALL_VARIETIES)) seeds[id] = 0;
  for (const [id, n] of Object.entries(startSeeds)) seeds[id] = n;
  return { coins: startCoins, seeds, harvest: {} };
}

/** Seeds on hand of one variety. */
export function seedCount(inv, varietyId) {
  return inv.seeds[varietyId] ?? 0;
}

/** Spend one seed of a variety. Returns false when none are held. */
export function spendSeed(inv, varietyId) {
  if (seedCount(inv, varietyId) <= 0) return false;
  inv.seeds[varietyId] -= 1;
  return true;
}

/** Add seeds (a cross, a purchase, a reward). */
export function addSeeds(inv, varietyId, n = 1) {
  inv.seeds[varietyId] = (inv.seeds[varietyId] ?? 0) + n;
}

/** Add a harvested crop to the basket (sold automatically at dawn for its value). */
export function addHarvest(inv, varietyId, n = 1) {
  inv.harvest[varietyId] = (inv.harvest[varietyId] ?? 0) + n;
}

/** Coins earned by selling everything in the basket; empties the basket. */
export function sellHarvest(inv) {
  let earned = 0;
  for (const [id, n] of Object.entries(inv.harvest)) {
    earned += ALL_VARIETIES[id].value * n;
  }
  inv.harvest = {};
  inv.coins += earned;
  return earned;
}

/** Total crops sitting in the basket right now. */
export function harvestCount(inv) {
  return Object.values(inv.harvest).reduce((a, b) => a + b, 0);
}

/** Buy one seed of a base variety from the shop. False when broke or a hybrid. */
export function buySeed(inv, varietyId) {
  const v = VARIETIES[varietyId];
  if (!v) return false; // hybrids are never for sale
  if (inv.coins < v.seedPrice) return false;
  inv.coins -= v.seedPrice;
  addSeeds(inv, varietyId, 1);
  return true;
}

/** The shop's rows, in display order: base varieties only, with prices. */
export function shopRows(inv) {
  return SHOP_ORDER.map((id) => ({
    id,
    name: VARIETIES[id].name,
    petal: VARIETIES[id].petal,
    price: VARIETIES[id].seedPrice,
    owned: seedCount(inv, id),
    affordable: inv.coins >= VARIETIES[id].seedPrice,
  }));
}

/** Seed rows for the seed panel: every variety with seeds on hand, bases first. */
export function seedRows(inv) {
  const order = [...Object.keys(VARIETIES), ...Object.keys(ALL_VARIETIES).filter((id) => !VARIETIES[id])];
  return order
    .filter((id) => seedCount(inv, id) > 0)
    .map((id) => ({ id, name: ALL_VARIETIES[id].name, petal: ALL_VARIETIES[id].petal, count: seedCount(inv, id), isHybrid: !VARIETIES[id] }));
}

/** Harvest rows for the basket panel. */
export function harvestRows(inv) {
  return Object.entries(inv.harvest)
    .filter(([, n]) => n > 0)
    .map(([id, n]) => ({
      id,
      name: ALL_VARIETIES[id].name,
      petal: ALL_VARIETIES[id].petal,
      count: n,
      value: ALL_VARIETIES[id].value * n,
    }));
}
