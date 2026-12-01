// Sprout Valley: every number the garden runs on. Crops, seasons, tools and the
// market live here so the world and the renderer never hard-code a price or a
// growth time. All art is drawn in code; there are no image or sound files.
export const VIEW_W = 1280;
export const VIEW_H = 800;

// The garden bed grid: 4 columns by 3 rows of plots.
export const GRID_COLS = 4;
export const GRID_ROWS = 3;
export const GRID_X = 64;
export const GRID_Y = 176;
export const PLOT_W = 176;
export const PLOT_H = 132;
export const PLOT_GAP_X = 16;
export const PLOT_GAP_Y = 18;

// One season lasts a week; a year is four seasons. The calendar strip in the
// HUD shows all 28 days, so the player always sees what the season rewards.
export const DAYS_PER_SEASON = 7;
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const SEASON_NAMES = { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' };
export const SEASON_GOAL_COINS = 150;

// Soil: watering lifts moisture, each dawn dries it, and a crop only grows on a
// dawn when its soil is wet enough. Water is the day-to-day decision.
export const WATER_ADD = 65;
export const MOISTURE_DRY_PER_DAY = 35;
export const MOISTURE_GROW_MIN = 30;
export const WEED_CHANCE_PER_DAY = 0.16;

// Five crops on different schedules: fast cheap turnips for cash now, slow
// moonberries for a big late payoff, and a season bonus that makes the choice
// of what to plant now matter. sell is the market price of one harvested crop.
export const CROPS = {
  turnip: {
    id: 'turnip', name: 'Turnip', days: 2, seedCost: 3, sell: 8,
    seasons: ['spring', 'autumn'], sprout: '#7ec850', leaf: '#3f9e3a',
    fruit: '#f2e7c9', fruitAlt: '#e8b4b8',
    blurb: 'Fast and cheap. Two days from seed to table.',
  },
  carrot: {
    id: 'carrot', name: 'Carrot', days: 3, seedCost: 5, sell: 14,
    seasons: ['spring', 'summer'], sprout: '#6fbf5a', leaf: '#2f8f3e',
    fruit: '#ed8a3c', fruitAlt: '#e06a1f',
    blurb: 'Three days, steady money, loves spring and summer.',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', days: 4, seedCost: 8, sell: 24,
    seasons: ['summer'], sprout: '#69b455', leaf: '#2c7a34',
    fruit: '#e23b2e', fruitAlt: '#c22a20',
    blurb: 'Summer only, four days, worth three turnips.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', days: 5, seedCost: 12, sell: 40,
    seasons: ['summer', 'autumn'], sprout: '#5da34e', leaf: '#276b2c',
    fruit: '#f08c1e', fruitAlt: '#d9730d',
    blurb: 'Five slow days for the biggest honest pumpkin.',
  },
  moonberry: {
    id: 'moonberry', name: 'Moonberry', days: 6, seedCost: 20, sell: 70,
    seasons: ['autumn'], sprout: '#8f7fd6', leaf: '#5b4fae',
    fruit: '#b9a7ff', fruitAlt: '#8f7bff',
    blurb: 'Autumn nights only. Six days, glows, pays like a prize.',
  },
};
export const CROP_ORDER = ['turnip', 'carrot', 'tomato', 'pumpkin', 'moonberry'];

// Tools the player holds, in belt order. Keys 1-4 pick a tool; Tab cycles the
// seed packet when the seed tool is held.
export const TOOLS = {
  seed: { id: 'seed', key: '1', name: 'Seeds', verb: 'Plant' },
  water: { id: 'water', key: '2', name: 'Watering can', verb: 'Water' },
  harvest: { id: 'harvest', key: '3', name: 'Sickle', verb: 'Harvest' },
  shovel: { id: 'shovel', key: '4', name: 'Shovel', verb: 'Clear' },
};
export const TOOL_ORDER = ['seed', 'water', 'harvest', 'shovel'];

// Growth stages shown on the plot: 0 seed, 1 sprout, 2 growing, 3 mature,
// 4 ready to harvest. A crop's stage is its grown days mapped onto 0..4.
export const STAGE_NAMES = ['seed', 'sprout', 'growing', 'mature', 'ready'];

// Starting purse and seed packets: enough to plant the first beds, never
// enough to plant them all, so the first sale matters.
export const START_COINS = 20;
export const START_SEEDS = { turnip: 3, carrot: 2, tomato: 0, pumpkin: 0, moonberry: 0 };

// What a season in its prime pays on top of the market price, as a share.
export const PRIME_SEASON_BONUS = 0.25;

/** The season a day number falls in (day 1 is the first day of spring). */
export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

/** The day number inside its season, 1-based. */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** True when the crop is in one of its prime seasons on this day. */
export function isPrimeSeason(crop, day) {
  return crop.seasons.includes(seasonOf(day));
}

/** The coins one harvested crop sells for on this day. */
export function sellPrice(crop, day) {
  const bonus = isPrimeSeason(crop, day) ? PRIME_SEASON_BONUS : 0;
  return Math.round(crop.sell * (1 + bonus));
}

/** Growth stage 0..4 for a crop that has grown `grown` of `days` days. */
export function growthStage(crop, grown) {
  if (grown >= crop.days) return 4;
  return Math.min(3, Math.floor((grown / crop.days) * 4));
}
