// pollination.ts (JS): bees carry pollen between flowering neighbours.
// Two different varieties flowering side by side can cross into the hybrid that
// lists them as parents — but only inside that hybrid's season window. The first
// time a pair crosses, the hybrid is guaranteed; repeats are a coin flip.

import { ALL_VARIETIES, CROSS_FIRST_TIME_CHANCE, CROSS_REPEAT_CHANCE, HYBRIDS } from './config.js';
import { isFlowering, neighbours } from './beds.js';
import { seasonOf } from './season-clock.js';

/** Find the hybrid whose parents are exactly `a` and `b` (either order), or null. */
export function hybridOf(a, b) {
  for (const h of Object.values(HYBRIDS)) {
    const [p1, p2] = h.parents;
    if ((p1 === a && p2 === b) || (p1 === b && p2 === a)) return h;
  }
  return null;
}

/**
 * Every flowering pair in the garden, as { a, b, hybrid } — one entry per unordered
 * neighbouring pair, only where a hybrid exists for the two varieties.
 */
export function floweringPairs(plots) {
  const pairs = [];
  const seen = new Set();
  for (let i = 0; i < plots.length; i += 1) {
    if (!isFlowering(plots[i])) continue;
    for (const j of neighbours(i)) {
      if (!isFlowering(plots[j])) continue;
      const key = [Math.min(i, j), Math.max(i, j)].join('-');
      if (seen.has(key)) continue;
      seen.add(key);
      const hybrid = hybridOf(plots[i].varietyId, plots[j].varietyId);
      if (hybrid) pairs.push({ a: i, b: j, hybrid });
    }
  }
  return pairs;
}

/**
 * Resolve one dawn's crosses. `discovered` is a Set of hybrid ids already found.
 * Returns the crosses that happened: [{ a, b, hybrid, firstTime }]. A cross only
 * fires when the hybrid's season window includes today; a first-time cross always
 * fires, a repeat fires with CROSS_REPEAT_CHANCE. The bee flight is recorded on
 * both plots so the renderer can draw the path.
 */
export function resolveCrosses(plots, day, discovered, rng) {
  const season = seasonOf(day).id;
  const crosses = [];
  for (const pair of floweringPairs(plots)) {
    const { hybrid } = pair;
    if (!hybrid.seasons.includes(season)) continue;
    const firstTime = !discovered.has(hybrid.id);
    const chance = firstTime ? CROSS_FIRST_TIME_CHANCE : CROSS_REPEAT_CHANCE;
    if (rng() > chance) continue;
    plots[pair.a].justCrossed = true;
    plots[pair.b].justCrossed = true;
    crosses.push({ a: pair.a, b: pair.b, hybrid, firstTime });
  }
  return crosses;
}

/**
 * Bee flights to draw: one bee per flowering pair that can cross today, flying
 * between the two plots. `t` (0..1) is the animation phase along the path.
 * Returns [{ from, to, t, hybridId }].
 */
export function beeFlights(plots, day, t) {
  const season = seasonOf(day).id;
  const flights = [];
  for (const pair of floweringPairs(plots)) {
    if (!pair.hybrid.seasons.includes(season)) continue;
    flights.push({ from: pair.a, to: pair.b, t, hybridId: pair.hybrid.id });
  }
  return flights;
}

/** One-line description of a cross, for the toast log. */
export function crossLine(cross) {
  const a = ALL_VARIETIES[cross.hybrid.parents[0]].name;
  const b = ALL_VARIETIES[cross.hybrid.parents[1]].name;
  const verb = cross.firstTime ? 'New hybrid discovered' : 'Bees crossed again';
  return `${verb}: ${a} + ${b} = ${cross.hybrid.name} seed!`;
}
