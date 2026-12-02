// input.ts (JS): mouse and keyboard for CROSSPOLLEN. Clicks map to garden plots
// and to panel buttons (seed packets, shop items); Space ends the day, R restarts.

import { LAYOUT } from './render.js';
import { shopHitAreas } from './hud.js';
import { GARDEN } from './config.js';
import { clickPlot, nextDay, selectSeed, shopBuy } from './world.js';

/** Plot index under canvas point (x, y), or -1 when the click missed the beds. */
export function plotAt(x, y) {
  const g = LAYOUT.garden;
  const pad = 20;
  const gap = 14;
  const pw = (g.w - pad * 2 - gap * (GARDEN.cols - 1)) / GARDEN.cols;
  const ph = (g.h - pad * 2 - gap * (GARDEN.rows - 1)) / GARDEN.rows;
  const lx = x - (g.x + pad);
  const ly = y - (g.y + pad);
  if (lx < 0 || ly < 0) return -1;
  const col = Math.floor(lx / (pw + gap));
  const row = Math.floor(ly / (ph + gap));
  if (col < 0 || col >= GARDEN.cols || row < 0 || row >= GARDEN.rows) return -1;
  if (lx - col * (pw + gap) > pw || ly - row * (ph + gap) > ph) return -1;
  return row * GARDEN.cols + col;
}

/**
 * Handle a click at canvas coordinates. Returns true when something happened.
 * `onStateChange` is called after any successful action so the frame redraws.
 */
export function handleClick(world, x, y, onStateChange) {
  if (world.over) return false;
  const plot = plotAt(x, y);
  if (plot >= 0) {
    const done = clickPlot(world, plot);
    if (done) onStateChange();
    return done;
  }
  // Seed panel rows: pick the packet to plant with (26px rows from y + 50).
  const seeds = LAYOUT.seeds;
  if (x >= seeds.x && x <= seeds.x + seeds.w && y >= seeds.y + 40 && y <= seeds.y + 160) {
    const row = Math.floor((y - (seeds.y + 50)) / 26);
    const packets = ['marigold', 'cosmos', 'basil', 'lavender', 'sunflower', 'poppy'];
    // Only packets actually held are shown; match by the rows the HUD drew.
    const held = [];
    for (const id of Object.keys(world.inventory.seeds)) {
      if (world.inventory.seeds[id] > 0) held.push(id);
    }
    const ordered = [...packets, 'sunsetbloom', 'twilightorchid', 'goldensage', 'emberdaisy', 'duskpoppy', 'honeyleaf']
      .filter((id) => held.includes(id));
    const id = ordered[row];
    if (id && selectSeed(world, id)) {
      onStateChange();
      return true;
    }
    return false;
  }
  // Shop strip: buy the seed whose fixed slot the click landed in.
  for (const area of shopHitAreas()) {
    if (x >= area.x && x <= area.x + area.w && y >= area.y && y <= area.y + area.h) {
      const done = shopBuy(world, area.id);
      if (done) onStateChange();
      return done;
    }
  }
  return false;
}

/** Keyboard: Space ends the day, R restarts after the year ends, 1–6 pick seeds. */
export function handleKey(world, key, onStateChange, onRestart) {
  if (key === ' ') {
    if (!world.over && nextDay(world)) onStateChange();
    return true;
  }
  if ((key === 'r' || key === 'R') && world.over) {
    onRestart();
    return true;
  }
  const seeds = ['marigold', 'cosmos', 'basil', 'lavender', 'sunflower', 'poppy'];
  const n = Number.parseInt(key, 10);
  if (n >= 1 && n <= 6 && selectSeed(world, seeds[n - 1])) {
    onStateChange();
    return true;
  }
  return false;
}
