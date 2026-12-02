// beds.ts (JS): one garden bed is a grid of plots; one plot holds one plant.
// A plant is a variety plus watered growth: it advances one step at dawn when its
// plot was watered, stalls when dry, and wilts back a step after two dry days.

import { ALL_VARIETIES, GARDEN, STAGES, WILT_AFTER_DRY_DAYS } from './config.js';
import { seasonOf } from './season-clock.js';

/** A fresh empty plot. */
export function emptyPlot() {
  return { varietyId: null, growth: 0, watered: false, dryDays: 0, justCrossed: false };
}

/** A fresh garden: GARDEN.rows x GARDEN.cols empty plots. */
export function newGarden() {
  const plots = [];
  for (let i = 0; i < GARDEN.rows * GARDEN.cols; i += 1) plots.push(emptyPlot());
  return plots;
}

/** Plot index from row/col, and the reverse. */
export function plotIndex(row, col) {
  return row * GARDEN.cols + col;
}
export function plotRowCol(index) {
  return { row: Math.floor(index / GARDEN.cols), col: index % GARDEN.cols };
}

/** Neighbouring plot indices (orthogonal only — bees cross side by side, not diagonally). */
export function neighbours(index) {
  const { row, col } = plotRowCol(index);
  const out = [];
  if (row > 0) out.push(plotIndex(row - 1, col));
  if (row < GARDEN.rows - 1) out.push(plotIndex(row + 1, col));
  if (col > 0) out.push(plotIndex(row, col - 1));
  if (col < GARDEN.cols - 1) out.push(plotIndex(row, col + 1));
  return out;
}

/** Plant a seed in an empty plot. Returns false when the plot is occupied. */
export function plantSeed(plot, varietyId) {
  if (plot.varietyId !== null) return false;
  plot.varietyId = varietyId;
  plot.growth = 0;
  plot.watered = false;
  plot.dryDays = 0;
  plot.justCrossed = false;
  return true;
}

/** Water a plot (only matters while a plant grows there). */
export function waterPlot(plot) {
  if (plot.varietyId === null) return false;
  plot.watered = true;
  plot.dryDays = 0;
  return true;
}

/** Current growth stage of the plant in `plot`, or null when empty. */
export function stageOf(plot) {
  if (plot.varietyId === null) return null;
  const v = ALL_VARIETIES[plot.varietyId];
  if (plot.growth >= v.daysToRipe) return 'ripe';
  if (plot.growth >= v.daysToFlower) return 'flower';
  if (plot.growth >= Math.max(1, Math.floor(v.daysToFlower * 0.66))) return 'bud';
  if (plot.growth >= 1) return 'sprout';
  return 'seed';
}

/** True when the plant is in flower — the only stage bees can cross. */
export function isFlowering(plot) {
  return stageOf(plot) === 'flower';
}

/** True when the plant is ripe and ready to harvest. */
export function isRipe(plot) {
  return stageOf(plot) === 'ripe';
}

/**
 * One dawn step for a plot. A watered plant grows (half a step outside its seasons);
 * a dry plant stalls and counts toward wilting. Returns what happened.
 */
export function growPlot(plot, day) {
  if (plot.varietyId === null) return 'empty';
  const v = ALL_VARIETIES[plot.varietyId];
  const inSeason = v.seasons.includes(seasonOf(day).id);
  if (plot.watered) {
    plot.growth += inSeason ? 1 : 0.5;
    plot.watered = false;
    plot.dryDays = 0;
    return inSeason ? 'grew' : 'grew-slow';
  }
  plot.dryDays += 1;
  if (plot.dryDays >= WILT_AFTER_DRY_DAYS && plot.growth > 1) {
    plot.growth = Math.max(1, plot.growth - 1);
    plot.dryDays = 0;
    return 'wilted';
  }
  return 'thirsty';
}

/** Harvest a ripe plant: clears the plot and returns the variety id, or null. */
export function harvestPlot(plot) {
  if (!isRipe(plot)) return null;
  const id = plot.varietyId;
  plot.varietyId = null;
  plot.growth = 0;
  plot.watered = false;
  plot.dryDays = 0;
  plot.justCrossed = false;
  return id;
}

/** How many plots hold a plant at each stage — for the HUD and the judge's glance. */
export function stageCounts(plots) {
  const counts = { seed: 0, sprout: 0, bud: 0, flower: 0, ripe: 0, empty: 0 };
  for (const plot of plots) {
    const stage = stageOf(plot);
    if (stage === null) counts.empty += 1;
    else counts[stage] += 1;
  }
  return counts;
}
