// season-clock.ts (JS): the year calendar. 120 days, four 30-day seasons.
// Every variety and every hybrid cross names the seasons it belongs to; the clock
// is the source of truth for "can this cross happen today?".

import { DAYS_PER_YEAR, SEASONS } from './config.js';

/** Which season a 1-based day falls in, and how far through it. */
export function seasonOf(day) {
  const clamped = Math.max(1, Math.min(DAYS_PER_YEAR, day));
  const index = Math.floor((clamped - 1) / 30);
  const season = SEASONS[index];
  return {
    index,
    id: season.id,
    name: season.name,
    color: season.color,
    dayInSeason: clamped - index * 30, // 1..30
    dayOfYear: clamped,
  };
}

/** True when the current season is one of `seasons`. */
export function seasonMatches(day, seasons) {
  return seasons.includes(seasonOf(day).id);
}

/** Days left in the year after `day` (0 on the last day). */
export function daysLeft(day) {
  return Math.max(0, DAYS_PER_YEAR - day);
}

/** True on the final day of the year. */
export function isYearEnd(day) {
  return day >= DAYS_PER_YEAR;
}

/**
 * For the calendar strip: one cell per day of the year, grouped by season,
 * with the hybrid crossing windows marked. `hybrids` is the HYBRIDS table.
 * Returns [{ season, days: [{ day, isToday, crossIds: string[] }] }].
 */
export function calendarModel(day, hybrids) {
  return SEASONS.map((season, seasonIndex) => {
    const days = [];
    for (let d = 1; d <= 30; d += 1) {
      const dayOfYear = seasonIndex * 30 + d;
      const crossIds = Object.values(hybrids)
        .filter((h) => h.seasons.includes(season.id))
        .map((h) => h.id);
      days.push({ day: dayOfYear, dayInSeason: d, isToday: dayOfYear === day, crossIds });
    }
    return { season, days };
  });
}
