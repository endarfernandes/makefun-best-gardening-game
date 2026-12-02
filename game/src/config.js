// CROSSPOLLEN — configuration: canvas, palette, varieties, hybrids, seasons, economy.
// One place for every number the rest of the game reads, so a balance change is a one-line edit.

export const VIEW = { width: 1280, height: 800 };

// Ownable palette: deep botanical green + cream + vivid hybrid magenta/gold.
export const PALETTE = {
  cream: '#F7F1DE',
  creamDark: '#EDE4C8',
  leaf: '#1E4D2B',
  leafDark: '#143620',
  leafLight: '#2E6B3E',
  soil: '#6B4A2F',
  soilDark: '#54371F',
  soilLight: '#8A6238',
  ink: '#22301F',
  gold: '#E8A020',
  magenta: '#D63384',
  magentaLight: '#F06292',
  panel: '#FFFDF4',
  panelBorder: '#C9BFA3',
  bee: '#F2C230',
  water: '#4FA3D8',
};

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7FB069', days: 30 },
  { id: 'summer', name: 'Summer', color: '#E8A020', days: 30 },
  { id: 'autumn', name: 'Autumn', color: '#C96F2E', days: 30 },
  { id: 'winter', name: 'Winter', color: '#7FA8C9', days: 30 },
];
export const DAYS_PER_YEAR = 120;
export const GARDEN = { rows: 3, cols: 4 };

// Growth stages every variety passes through. `flower` is the crossing stage:
// bees only carry pollen between plants that are flowering on the same day.
export const STAGES = ['seed', 'sprout', 'bud', 'flower', 'ripe'];
export const STAGE_NAMES = {
  seed: 'Seed',
  sprout: 'Sprout',
  bud: 'Bud',
  flower: 'Flower',
  ripe: 'Ripe',
};

/**
 * Base varieties. `daysToFlower` / `daysToRipe` count watered days.
 * `seasons` is where the variety grows at full speed; elsewhere it grows half speed.
 * `petal` is the flower colour; `shape` picks the drawn bloom (round, star, cup, spike, disc).
 */
export const VARIETIES = {
  marigold: {
    id: 'marigold', name: 'Marigold', petal: '#F2A900', centre: '#8A5A00',
    daysToFlower: 3, daysToRipe: 6, seasons: ['spring', 'summer'],
    value: 6, seedPrice: 3, shape: 'round', blurb: 'Fast gold bloom. A reliable first crop.',
  },
  cosmos: {
    id: 'cosmos', name: 'Cosmos', petal: '#E87EA1', centre: '#F2C230',
    daysToFlower: 4, daysToRipe: 7, seasons: ['summer'],
    value: 8, seedPrice: 4, shape: 'cup', blurb: 'Pink cups that love the long summer days.',
  },
  basil: {
    id: 'basil', name: 'Basil', petal: '#4E9A51', centre: '#2E6B3E',
    daysToFlower: 3, daysToRipe: 5, seasons: ['spring', 'summer'],
    value: 5, seedPrice: 3, shape: 'spike', blurb: 'A leafy herb. Small flowers, big scent.',
  },
  lavender: {
    id: 'lavender', name: 'Lavender', petal: '#8E7CC3', centre: '#5B4B8A',
    daysToFlower: 5, daysToRipe: 8, seasons: ['summer', 'autumn'],
    value: 10, seedPrice: 5, shape: 'spike', blurb: 'Purple spikes. Slow, but worth the wait.',
  },
  sunflower: {
    id: 'sunflower', name: 'Sunflower', petal: '#E8A020', centre: '#6B4A2F',
    daysToFlower: 6, daysToRipe: 9, seasons: ['summer'],
    value: 12, seedPrice: 6, shape: 'disc', blurb: 'Tall and golden. The summer showpiece.',
  },
  poppy: {
    id: 'poppy', name: 'Poppy', petal: '#D64545', centre: '#22301F',
    daysToFlower: 4, daysToRipe: 6, seasons: ['spring'],
    value: 9, seedPrice: 4, shape: 'cup', blurb: 'Red spring cups. Gone by midsummer.',
  },
};

/**
 * Hybrids. Each is born only from one ordered pair of parents flowering side by side,
 * and only while the current season is inside the hybrid's `seasons` window — that
 * narrow window is the game's central tension. Hybrids can never be bought: breed them.
 */
export const HYBRIDS = {
  sunsetbloom: {
    id: 'sunsetbloom', name: 'Sunset Bloom', petal: '#E83E8C', centre: '#F2A900',
    parents: ['marigold', 'cosmos'], daysToFlower: 5, daysToRipe: 8,
    seasons: ['summer'], value: 22, shape: 'star',
    blurb: 'Magenta petals edged in gold. Born of marigold + cosmos, in summer only.',
  },
  twilightorchid: {
    id: 'twilightorchid', name: 'Twilight Orchid', petal: '#A64DFF', centre: '#F06292',
    parents: ['lavender', 'cosmos'], daysToFlower: 6, daysToRipe: 9,
    seasons: ['autumn'], value: 26, shape: 'star',
    blurb: 'Violet and rose. Lavender + cosmos, only as the light fades in autumn.',
  },
  goldensage: {
    id: 'goldensage', name: 'Golden Sage', petal: '#C9B458', centre: '#4E9A51',
    parents: ['basil', 'marigold'], daysToFlower: 4, daysToRipe: 6,
    seasons: ['spring'], value: 18, shape: 'spike',
    blurb: 'Lime-gold spikes. Basil + marigold, a spring-only cross.',
  },
  emberdaisy: {
    id: 'emberdaisy', name: 'Ember Daisy', petal: '#E86A1C', centre: '#D63384',
    parents: ['sunflower', 'marigold'], daysToFlower: 7, daysToRipe: 10,
    seasons: ['summer'], value: 28, shape: 'disc',
    blurb: 'A burning orange disc with a magenta heart. Sunflower + marigold.',
  },
  duskpoppy: {
    id: 'duskpoppy', name: 'Dusk Poppy', petal: '#C2185B', centre: '#8E7CC3',
    parents: ['poppy', 'lavender'], daysToFlower: 5, daysToRipe: 8,
    seasons: ['autumn'], value: 24, shape: 'cup',
    blurb: 'Deep magenta cups. Poppy + lavender, only in autumn.',
  },
  honeyleaf: {
    id: 'honeyleaf', name: 'Honeyleaf', petal: '#3FA98A', centre: '#E8A020',
    parents: ['basil', 'sunflower'], daysToFlower: 6, daysToRipe: 9,
    seasons: ['spring', 'summer'], value: 30, shape: 'round',
    blurb: 'Teal leaves, gold heart. Basil + sunflower, the rarest cross of all.',
  },
};

export const ALL_VARIETIES = { ...VARIETIES, ...HYBRIDS };
export const BASE_IDS = Object.keys(VARIETIES);
export const HYBRID_IDS = Object.keys(HYBRIDS);
export const TOTAL_VARIETIES = Object.keys(ALL_VARIETIES).length; // 12

export const START = {
  coins: 20,
  seeds: { marigold: 3, cosmos: 3, basil: 3, lavender: 0, sunflower: 0, poppy: 0 },
};

// A first-time cross of a pair that has never produced its hybrid always succeeds:
// the player can plan a discovery. Repeating a known cross gives a spare seed half the time.
export const CROSS_FIRST_TIME_CHANCE = 1.0;
export const CROSS_REPEAT_CHANCE = 0.5;

// Watering: a watered plot advances its plant one stage-step at dawn; a dry plot stalls.
// Two dry days in a row wilt the plant back one stage (never below sprout).
export const WILT_AFTER_DRY_DAYS = 2;

export const SHOP_ORDER = ['marigold', 'cosmos', 'basil', 'lavender', 'sunflower', 'poppy'];
