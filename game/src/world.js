// The garden itself: twelve plots, a purse, seed packets, a harvest basket and
// the calendar. Every rule lives here; the renderer only paints this state and
// the input only calls these verbs. Nothing here touches the DOM.
import {
  CROPS, CROP_ORDER, GRID_COLS, GRID_ROWS, GRID_X, GRID_Y, PLOT_W, PLOT_H,
  PLOT_GAP_X, PLOT_GAP_Y, START_COINS, START_SEEDS,
  WATER_ADD, MOISTURE_DRY_PER_DAY, MOISTURE_GROW_MIN, WEED_CHANCE_PER_DAY,
  seasonOf, isPrimeSeason, sellPrice, growthStage,
} from './config.js';

/** A fresh plot: empty soil, dry, no weed, no crop. */
function freshPlot() {
  return { crop: null, grown: 0, moisture: 0, weed: false, justWatered: 0 };
}

/** A fresh garden on day 1 of spring. */
export function createWorld(random) {
  const plots = [];
  for (let i = 0; i < GRID_COLS * GRID_ROWS; i += 1) plots.push(freshPlot());
  return {
    random,
    day: 1,
    coins: START_COINS,
    earned: 0,
    seeds: { ...START_SEEDS },
    basket: { turnip: 0, carrot: 0, tomato: 0, pumpkin: 0, moonberry: 0 },
    plots,
    selectedTool: 'seed',
    selectedCrop: 'turnip',
    hoverPlot: -1,
    mouse: { x: -100, y: -100 },
    toast: '',
    toastUntil: 0,
    harvestedTotal: 0,
    plantedTotal: 0,
    muted: false,
    over: false,
  };
}

/** The plot under a garden coordinate, or -1 when the point is on no plot. */
export function plotAt(world, x, y) {
  const col = Math.floor((x - GRID_X) / (PLOT_W + PLOT_GAP_X));
  const row = Math.floor((y - GRID_Y) / (PLOT_H + PLOT_GAP_Y));
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return -1;
  const px = GRID_X + col * (PLOT_W + PLOT_GAP_X);
  const py = GRID_Y + row * (PLOT_H + PLOT_GAP_Y);
  if (x < px || x > px + PLOT_W || y < py || y > py + PLOT_H) return -1;
  return row * GRID_COLS + col;
}

/** True when the plot's crop can be picked right now. */
export function isReady(plot) {
  return plot.crop !== null && plot.grown >= plot.crop.days;
}

/** Stage 0..4 of the plot's crop, or -1 for bare soil. */
export function plotStage(plot) {
  if (plot.crop === null) return -1;
  return growthStage(plot.crop, plot.grown);
}

/** Plant the selected seed packet on a plot. Returns a message for the toast. */
export function plantSeed(world, index) {
  const plot = world.plots[index];
  if (plot.weed) return 'Clear the weeds first.';
  if (plot.crop !== null) return 'Something already grows here.';
  const crop = CROPS[world.selectedCrop];
  if ((world.seeds[crop.id] ?? 0) <= 0) return `No ${crop.name} seeds left — buy more below.`;
  world.seeds[crop.id] -= 1;
  plot.crop = crop;
  plot.grown = 0;
  plot.moisture = Math.max(plot.moisture, 25);
  world.plantedTotal += 1;
  return `Planted ${crop.name}. Water it to grow.`;
}

/** Water a plot: moisture up, droplets shown for a moment. */
export function waterPlot(world, index) {
  const plot = world.plots[index];
  if (plot.crop === null && !plot.weed) return 'Nothing to water here.';
  plot.moisture = Math.min(100, plot.moisture + WATER_ADD);
  plot.justWatered = 1;
  return plot.crop ? `Watered the ${plot.crop.name}.` : 'Watered the soil.';
}

/** Pick a ready crop into the basket. */
export function harvestPlot(world, index) {
  const plot = world.plots[index];
  if (plot.crop === null) return 'Nothing to harvest here.';
  if (!isReady(plot)) return `The ${plot.crop.name} is not ripe yet.`;
  world.basket[plot.crop.id] += 1;
  world.harvestedTotal += 1;
  const name = plot.crop.name;
  plot.crop = null;
  plot.grown = 0;
  plot.moisture = 20;
  return `Harvested a ${name} — sell it at the market.`;
}

/** Clear weeds, or dig out a crop that is in the way. */
export function clearPlot(world, index) {
  const plot = world.plots[index];
  if (plot.weed) {
    plot.weed = false;
    return 'Weeds cleared.';
  }
  if (plot.crop !== null) {
    const name = plot.crop.name;
    plot.crop = null;
    plot.grown = 0;
    return `Dug out the ${name}.`;
  }
  return 'Nothing to clear here.';
}

/** Buy one seed packet of a crop with coins. */
export function buySeed(world, cropId) {
  const crop = CROPS[cropId];
  if (world.coins < crop.seedCost) return `Need ${crop.seedCost} coins for ${crop.name} seeds.`;
  world.coins -= crop.seedCost;
  world.seeds[cropId] += 1;
  return `Bought ${crop.name} seeds.`;
}

/** Sell everything in the basket at today's market prices. */
export function sellBasket(world) {
  let total = 0;
  let count = 0;
  for (const id of CROP_ORDER) {
    const n = world.basket[id];
    if (n > 0) {
      total += n * sellPrice(CROPS[id], world.day);
      count += n;
      world.basket[id] = 0;
    }
  }
  if (count === 0) return 'Basket is empty — harvest something first.';
  world.coins += total;
  world.earned += total;
  return `Sold ${count} crops for ${total} coins.`;
}

/** The coins the basket would bring right now. */
export function basketValue(world) {
  let total = 0;
  for (const id of CROP_ORDER) total += world.basket[id] * sellPrice(CROPS[id], world.day);
  return total;
}

/** End the day: crops grow on wet soil, soil dries, weeds sprout, seasons turn. */
export function endDay(world) {
  const grew = [];
  const stalled = [];
  for (const plot of world.plots) {
    plot.justWatered = 0;
    if (plot.crop === null) {
      if (!plot.weed && world.random.next() < WEED_CHANCE_PER_DAY) plot.weed = true;
      continue;
    }
    if (plot.moisture >= MOISTURE_GROW_MIN) {
      // Off-season crops need two wet dawns for one day of growth.
      const prime = isPrimeSeason(plot.crop, world.day);
      plot.grown += prime ? 1 : 0.5;
      if (plot.grown >= plot.crop.days) grew.push(plot.crop.name);
    } else {
      stalled.push(plot.crop.name);
    }
    plot.moisture = Math.max(0, plot.moisture - MOISTURE_DRY_PER_DAY);
  }
  world.day += 1;
  const season = seasonOf(world.day);
  let note = `Day ${world.day} — ${seasonOf(world.day)[0].toUpperCase() + seasonOf(world.day).slice(1)}.`;
  if (grew.length > 0) note += ` ${grew.length} crop${grew.length > 1 ? 's' : ''} ripened.`;
  if (stalled.length > 0) note += ` ${stalled.length} thirsty — water them.`;
  world.toast = note;
  world.toastUntil = performance.now() + 4000;
  return note;
}

/** One-line summary of the garden for the HUD and the title screen. */
export function gardenSummary(world) {
  const growing = world.plots.filter((p) => p.crop !== null).length;
  const ready = world.plots.filter((p) => isReady(p)).length;
  const weeds = world.plots.filter((p) => p.weed).length;
  return { growing, ready, weeds, day: world.day, season: seasonOf(world.day) };
}
