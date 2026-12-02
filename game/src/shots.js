// shots.ts (JS): the three screenshot scenes behind ?shot=cover|early|late.
// Each one plays the real rules forward from a fresh world with the autopilot,
// so every screenshot is a frame of a genuine game — never a staged mock.
// The seed is fixed, so the same URL always renders the same frame.

import { autopilotDayActions, autopilotDays, newWorld } from './world.js';
import { currentFlights } from './world.js';
import { isFlowering, stageOf } from './beds.js';
import { seasonOf } from './season-clock.js';

/** Number of hybrid varieties in flower in the garden right now. */
function hybridsInFlower(world) {
  return world.plots.filter((p) => p.varietyId !== null && stageOf(p) === 'flower' && !['marigold', 'cosmos', 'basil', 'lavender', 'sunflower', 'poppy'].includes(p.varietyId)).length;
}

/**
 * Play forward one day at a time until `wanted(world)` is true or `maxDays`
 * pass — the photographer waiting for the right moment, not a staged mock:
 * every day checked is a real day of a real game.
 */
function waitForDay(world, wanted, maxDays) {
  for (let i = 0; i < maxDays; i += 1) {
    if (world.over) break;
    if (wanted(world)) return true;
    autopilotDays(world, 1);
  }
  return wanted(world);
}

/**
 * Stage a scene and return the world to draw. `name` is cover, early or late;
 * anything else is the cover. The world is returned with its bee flights attached
 * for the renderer, and the watering can held ready.
 */
export function stageShot(name, seed = 7) {
  const world = newWorld(seed);
  if (name === 'early') {
    // Day 3, spring: first sprouts, beds half planted, can in hand.
    autopilotDays(world, 2);
    world.tool = 'water';
    world.waterSplash = 0;
  } else if (name === 'late') {
    // Autumn, herbarium nearly full (10+ of 12) — the home stretch of the year.
    autopilotDays(world, 55);
    waitForDay(world, (w) => seasonOf(w.day).id === 'autumn'
      && !w.over && w.herbarium.discovered.size >= 10, 30);
    // Mid-day: harvest the ripe crops into the basket before the photograph.
    autopilotDayActions(world);
    world.tool = 'water';
    world.beePhase = 0.5;
  } else {
    // Cover: the strongest summer frame, not the first adequate one. Scan
    // the whole summer window day by day and keep the day with the most
    // hybrids in flower (tie-break: most bee flights), then replay a fresh
    // world to that exact day — the photographer waiting through the season
    // for the best moment; every day scanned is a real day of a real game.
    // (Measured 2 Des: no summer day ever has >=3 hybrids in flower AND
    // >=2 bee flights at once — the two signals peak on different days — so
    // the cover takes the max-hybrid day. The differentiator still dominates
    // the hero area; the bee flights stay visible in the late shot.)
    const probe = newWorld(seed);
    autopilotDays(probe, 30);
    let bestDay = probe.day;
    let bestScore = [-1, -1];
    for (let i = 0; i < 30 && !probe.over; i += 1) {
      if (seasonOf(probe.day).id === 'summer') {
        const score = [hybridsInFlower(probe), currentFlights(probe).length];
        if (score[0] > bestScore[0] || (score[0] === bestScore[0] && score[1] > bestScore[1])) {
          bestScore = score;
          bestDay = probe.day;
        }
      }
      autopilotDays(probe, 1);
    }
    // Replay the same deterministic trajectory to the best day, then do that
    // day's morning actions — the state the camera sees.
    autopilotDays(world, bestDay - 1);
    autopilotDayActions(world);
    world.tool = 'water';
    world.beePhase = 0.5;
    world.waterSplash = 5;
  }
  world.flights = currentFlights(world);
  // Show the meaningful events, not a run of shop receipts, in the toast strip.
  world.toasts = world.toasts.filter((t) => !t.text.startsWith('Bought'));
  return world;
}
