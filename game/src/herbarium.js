// herbarium.ts (JS): the Seed Library — the catalogue of all 12 varieties and
// which ones the player has discovered. Completing it before the year ends is the
// goal of the game. Base varieties are discovered by planting them; hybrids only
// by breeding them.

import { ALL_VARIETIES, TOTAL_VARIETIES } from './config.js';

/** A fresh herbarium: nothing discovered yet. */
export function newHerbarium() {
  return { discovered: new Set() };
}

/** Mark a variety discovered. Returns true when it was new. */
export function discover(herbarium, varietyId) {
  if (herbarium.discovered.has(varietyId)) return false;
  herbarium.discovered.add(varietyId);
  return true;
}

/** True when the variety is in the book. */
export function isDiscovered(herbarium, varietyId) {
  return herbarium.discovered.has(varietyId);
}

/** How many of the 12 varieties are catalogued. */
export function discoveredCount(herbarium) {
  return herbarium.discovered.size;
}

/** True when every variety is catalogued — the win condition. */
export function isComplete(herbarium) {
  return herbarium.discovered.size >= TOTAL_VARIETIES;
}

/** Progress as "7 / 12". */
export function progressText(herbarium) {
  return `${herbarium.discovered.size} / ${TOTAL_VARIETIES}`;
}

/**
 * The book's rows for the panel: every variety in a fixed order (bases first,
 * then hybrids), each with its discovery state, so the panel reads like a
 * sticker book filling in.
 */
export function herbariumRows(herbarium) {
  return Object.values(ALL_VARIETIES).map((v) => ({
    id: v.id,
    name: v.name,
    petal: v.petal,
    isHybrid: v.parents !== undefined,
    parents: v.parents ?? null,
    seasons: v.seasons,
    value: v.value,
    discovered: herbarium.discovered.has(v.id),
  }));
}
