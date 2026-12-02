// world.ts (JS): the game itself — one state object, every player action, and the
// dawn step that grows plants, flies the bees and sells the harvest. Pure logic:
// no canvas, no DOM, so the same code drives the live game and the screenshots.

import {
  ALL_VARIETIES, DAYS_PER_YEAR, HYBRIDS, START, TOTAL_VARIETIES,
} from './config.js';
import { growPlot, harvestPlot, isFlowering, isRipe, newGarden, plantSeed, stageOf, waterPlot } from './beds.js';
import { beeFlights, crossLine, resolveCrosses } from './pollination.js';
import { discover, isComplete, newHerbarium } from './herbarium.js';
import {
  addHarvest, addSeeds, buySeed, harvestCount, newInventory, sellHarvest, seedCount, spendSeed,
} from './inventory.js';
import { isYearEnd } from './season-clock.js';
import { makeRng } from './random.js';

/** A fresh game. `seed` drives every random choice, so replays are identical. */
export function newWorld(seed = 7) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    day: 1,
    plots: newGarden(),
    inventory: newInventory(START.coins, START.seeds),
    herbarium: newHerbarium(),
    selectedSeed: 'marigold',
    tool: 'water', // 'water' | 'plant' | 'harvest'
    toasts: [],
    log: [],
    over: false,
    won: false,
    lastEarned: 0,
    lastCrosses: [],
    beePhase: 0,
    waterSplash: null, // plot index flashing with droplets
  };
}

/** Push a toast (newest first, capped) and into the permanent log. */
export function say(world, text) {
  world.toasts.unshift({ text, day: world.day });
  if (world.toasts.length > 4) world.toasts.length = 4;
  world.log.push(`Day ${world.day}: ${text}`);
}

/** Choose the seed packet to plant with. */
export function selectSeed(world, varietyId) {
  if (!ALL_VARIETIES[varietyId]) return false;
  world.selectedSeed = varietyId;
  world.tool = 'plant';
  return true;
}

/** Plant the selected seed in a plot. */
export function plantAt(world, index) {
  const plot = world.plots[index];
  if (!plot || plot.varietyId !== null) return false;
  if (!spendSeed(world.inventory, world.selectedSeed)) {
    say(world, `No ${ALL_VARIETIES[world.selectedSeed].name} seeds left — buy more in the shop.`);
    return false;
  }
  plantSeed(plot, world.selectedSeed);
  discover(world.herbarium, world.selectedSeed);
  say(world, `Planted ${ALL_VARIETIES[world.selectedSeed].name}. Water it to grow.`);
  return true;
}

/** Water a plot with the can. */
export function waterAt(world, index) {
  const plot = world.plots[index];
  if (!plot) return false;
  if (!waterPlot(plot)) return false;
  world.waterSplash = index;
  return true;
}

/** Harvest a ripe plant into the basket. */
export function harvestAt(world, index) {
  const plot = world.plots[index];
  if (!plot || !isRipe(plot)) return false;
  const id = harvestPlot(plot);
  addHarvest(world.inventory, id, 1);
  say(world, `Harvested ${ALL_VARIETIES[id].name} (+${ALL_VARIETIES[id].value} coins at dawn).`);
  return true;
}

/** Click a plot with the current tool: plant, water or harvest, whichever fits. */
export function clickPlot(world, index) {
  const plot = world.plots[index];
  if (!plot) return false;
  if (isRipe(plot)) return harvestAt(world, index);
  if (plot.varietyId === null) return plantAt(world, index);
  return waterAt(world, index);
}

/** Buy one seed from the shop. */
export function shopBuy(world, varietyId) {
  if (buySeed(world.inventory, varietyId)) {
    say(world, `Bought 1 ${ALL_VARIETIES[varietyId].name} seed.`);
    return true;
  }
  say(world, `Cannot buy ${ALL_VARIETIES[varietyId].name} — not enough coins.`);
  return false;
}

/**
 * End the day: sell the basket, grow every plot, fly the bees and resolve crosses,
 * then advance the calendar. The day's real decision — harvest now or let it flower
 * one more day for a cross — is made here, in what the player leaves standing.
 */
export function nextDay(world) {
  if (world.over) return false;
  world.lastEarned = sellHarvest(world.inventory);
  if (world.lastEarned > 0) say(world, `Sold the harvest for ${world.lastEarned} coins.`);
  const growthNotes = [];
  for (const plot of world.plots) {
    const note = growPlot(plot, world.day);
    if (note === 'wilted') growthNotes.push('A thirsty plant wilted back a stage.');
  }
  if (growthNotes.length > 0) say(world, growthNotes[0]);
  // Bees cross before the calendar moves: today's flowers, today's season.
  const crosses = resolveCrosses(world.plots, world.day, world.herbarium.discovered, world.rng);
  world.lastCrosses = crosses;
  for (const cross of crosses) {
    addSeeds(world.inventory, cross.hybrid.id, 1);
    const isNew = discover(world.herbarium, cross.hybrid.id);
    say(world, crossLine(cross));
    if (isNew && isComplete(world.herbarium)) {
      world.won = true;
      world.over = true;
      say(world, 'HERBARIUM COMPLETE — every variety catalogued!');
    }
  }
  for (const plot of world.plots) plot.justCrossed = false;
  world.day += 1;
  world.beePhase = 0;
  world.waterSplash = null;
  if (world.day > DAYS_PER_YEAR) {
    world.over = true;
    if (!world.won) say(world, `The year ends. Herbarium ${world.herbarium.discovered.size} / ${TOTAL_VARIETIES}.`);
  }
  return true;
}

/** Bees to draw right now (only pairs that can cross in today's season). */
export function currentFlights(world) {
  return beeFlights(world.plots, world.day, world.beePhase);
}

/** One-line status for the header: day, season, coins, herbarium. */
export function statusLine(world) {
  return `Day ${Math.min(world.day, DAYS_PER_YEAR)} of ${DAYS_PER_YEAR} · ${world.inventory.coins} coins · Herbarium ${world.herbarium.discovered.size}/${TOTAL_VARIETIES}`;
}

/**
 * Autopilot: play `days` days from a fresh world, planting to force crosses and
 * harvesting what is ripe — the same code the screenshot scenes use, so every
 * screenshot is a frame of a real game, not a staged mock.
 */
export function autopilotDays(world, days) {
  for (let d = 0; d < days; d += 1) {
    if (world.over) break;
    autopilotDayActions(world);
    nextDay(world);
    world.beePhase = 0.5;
  }
  return world;
}

/**
 * One day's work, without ending the day: plant hybrids first, then the plan,
 * then water everything and harvest what is ripe. Shared by the autopilot and
 * by the screenshot scenes, which photograph the garden mid-day — basket full,
 * beds freshly watered — instead of at dawn when the basket is always empty.
 */
export function autopilotDayActions(world) {
  // Planting plan: pairs that cross, side by side, in row order.
  const plan = [
    'marigold', 'cosmos', 'basil', 'marigold',
    'lavender', 'cosmos', 'poppy', 'lavender',
    'sunflower', 'marigold', 'basil', 'sunflower',
  ];
  // Hybrids first: a bred seed is the point of the garden — plant it before
  // any shop seed takes its bed. Exception: the three summer hybrids
  // (honeyleaf, sunsetbloom, emberdaisy) are held until all three are on
  // hand, then planted together, so they flower on the same days — the
  // garden's showpiece moment, when the bees have three hybrids to work at
  // once. A real player holds seed for the same reason: one hybrid flowering
  // alone is a photo; three at once is the garden.
  const SHOWPIECE = ['honeyleaf', 'sunsetbloom', 'emberdaisy'];
  const heldShowpiece = SHOWPIECE.filter((id) => seedCount(world.inventory, id) > 0);
  if (heldShowpiece.length >= 3) {
    // Free beds first: harvest what is ripe, so the whole batch can go in
    // today instead of trickling in over days (a batch planted together
    // flowers together — that is the point of holding the seed).
    for (let i = 0; i < world.plots.length; i += 1) {
      const plot = world.plots[i];
      if (plot.varietyId !== null && isRipe(plot) && !isFlowering(plot)) harvestAt(world, i);
    }
    for (const hybridId of heldShowpiece) {
      while (seedCount(world.inventory, hybridId) > 0) {
        const empty = world.plots.findIndex((p) => p.varietyId === null);
        if (empty < 0) break;
        world.selectedSeed = hybridId;
        plantAt(world, empty);
      }
    }
  }
  for (const hybridId of Object.keys(HYBRIDS)) {
    if (SHOWPIECE.includes(hybridId)) continue;
    while (seedCount(world.inventory, hybridId) > 0) {
      const empty = world.plots.findIndex((p) => p.varietyId === null);
      if (empty < 0) break;
      world.selectedSeed = hybridId;
      plantAt(world, empty);
    }
  }
  // Plant whatever the plan wants, where there is room and a seed to spend.
  // Buy exactly the seed this plot wants when it is missing — never hoard
  // cheap seeds for a bed that needs something else. Keep one seed of each
  // base variety in reserve, so the seed panel is never empty and a bad day
  // never leaves the gardener with nothing to plant.
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.varietyId !== null) continue;
    const want = plan[i];
    if (seedCount(world.inventory, want) <= 1) {
      if (world.inventory.coins >= ALL_VARIETIES[want].seedPrice * 2) {
        shopBuy(world, want);
        shopBuy(world, want);
      } else if (world.inventory.coins >= ALL_VARIETIES[want].seedPrice) {
        shopBuy(world, want);
      } else continue;
    }
    if (seedCount(world.inventory, want) > 1) {
      world.selectedSeed = want;
      plantAt(world, i);
    }
  }
  // Water everything, but leave one flowering plant unharvested so bees can cross.
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.varietyId === null) continue;
    if (isRipe(plot) && !isFlowering(plot)) {
      // Harvest most ripe plants, but keep flowering ones standing for the bees.
      harvestAt(world, i);
    } else {
      waterAt(world, i);
    }
  }
}
