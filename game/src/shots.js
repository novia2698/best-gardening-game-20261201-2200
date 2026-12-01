// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh garden for a fixed number of days, steered by a
// simple gardener (plant the season's crops, water everything, sell every
// third day), so every frame is what a real game looks like and the same seed
// always gives the same frame.
import { CROP_ORDER, CROPS } from './config.js';
import { SCREEN_PLAY } from './render.js';
import { plantSeed, waterPlot, harvestPlot, sellBasket, endDay, isReady } from './world.js';

/** Plant the next crop in the rotation on the first empty plot, clearing its
 * weeds first the way a real gardener would. */
function plantNext(world, dayCount) {
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.crop === null) {
      if (plot.weed) plot.weed = false;
      world.selectedCrop = CROP_ORDER[(i + dayCount) % CROP_ORDER.length];
      if ((world.seeds[world.selectedCrop] ?? 0) <= 0) {
        // Buy the packet when the purse allows it, else fall back to turnips.
        const crop = CROPS[world.selectedCrop];
        if (world.coins >= crop.seedCost) {
          world.coins -= crop.seedCost;
          world.seeds[world.selectedCrop] += 1;
        } else {
          world.selectedCrop = 'turnip';
          if ((world.seeds.turnip ?? 0) <= 0 && world.coins >= CROPS.turnip.seedCost) {
            world.coins -= CROPS.turnip.seedCost;
            world.seeds.turnip += 1;
          }
        }
      }
      if ((world.seeds[world.selectedCrop] ?? 0) > 0) plantSeed(world, i);
      return;
    }
  }
}

/** Water every planted plot. */
function waterAll(world) {
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].crop !== null) waterPlot(world, i);
  }
}

/** Pick every ripe crop into the basket. */
function harvestAll(world) {
  for (let i = 0; i < world.plots.length; i += 1) {
    if (isReady(world.plots[i])) harvestPlot(world, i);
  }
}

/** Play `days` days with the gardener: plant two, water all, end the day. */
function playDays(world, days) {
  for (let d = 0; d < days; d += 1) {
    plantNext(world, d);
    plantNext(world, d + 1);
    waterAll(world);
    endDay(world);
    if (d % 3 === 2) {
      harvestAll(world);
      sellBasket(world);
    }
  }
}

/** Water everything and end `days` days without harvesting or selling, so
 * ripe crops stay in their beds for the camera. */
function restDays(world, days) {
  for (let d = 0; d < days; d += 1) {
    waterAll(world);
    endDay(world);
  }
}

/** Pick at most `n` ripe crops into the basket, leaving the rest ready. */
function harvestSome(world, n) {
  let left = n;
  for (let i = 0; i < world.plots.length && left > 0; i += 1) {
    if (isReady(world.plots[i])) {
      harvestPlot(world, i);
      left -= 1;
    }
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: day 1, first seeds in the ground, watering can in hand.
 * play: mid-summer, beds at every stage, a basket half full.
 * end: late autumn, ripe beds everywhere and coins in the purse.
 */
export function stageShot(name, world) {
  world.selectedTool = 'water';
  world.mouse = { x: 420, y: 300 };
  if (name !== 'play' && name !== 'end') {
    world.selectedCrop = 'turnip';
    plantSeed(world, 0);
    plantSeed(world, 1);
    world.selectedCrop = 'carrot';
    plantSeed(world, 4);
    waterAll(world);
    world.toast = 'Day 1 — plant, water, and watch it grow.';
    world.toastUntil = performance.now() + 60000;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'play') {
    playDays(world, 8);
    restDays(world, 2);
    harvestSome(world, 1);
    plantNext(world, 11);
    plantNext(world, 12);
    waterAll(world);
    world.toast = 'Summer, day 11 — beds at every stage of growth.';
    world.toastUntil = performance.now() + 60000;
    return { screen: SCREEN_PLAY };
  }
  playDays(world, 18);
  restDays(world, 2);
  harvestSome(world, 2);
  plantNext(world, 21);
  plantNext(world, 22);
  waterAll(world);
  world.toast = 'Autumn, day 21 — the harvest is in, the purse is full.';
  world.toastUntil = performance.now() + 60000;
  return { screen: SCREEN_PLAY };
}
