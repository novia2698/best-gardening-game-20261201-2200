// Mouse and keyboard: pick a tool, point at a plot, click to act, and the HUD
// buttons for the shop, the market and ending the day. The clickable rectangles
// are defined here and the renderer draws them from the same numbers, so what
// you see is what you click.
import {
  CROP_ORDER, CROPS, GRID_COLS, GRID_ROWS, TOOL_ORDER, TOOLS,
  sellPrice, seasonOf,
} from './config.js';
import {
  plotAt, plantSeed, waterPlot, harvestPlot, clearPlot, buySeed,
  sellBasket, endDay, isReady,
} from './world.js';

// Right panel: the seed shop and the market.
export const PANEL_X = 848;
export const PANEL_W = 368;
export const SHOP_Y = 216;
export const SHOP_ROW_H = 46;
export const SELL_Y = 500;
export const SELL_H = 52;

// Bottom bar: the tool belt and the End Day button.
export const BELT_Y = 688;
export const BELT_H = 76;
export const TOOL_W = 96;
export const TOOL_GAP = 10;
export const ENDDAY_X = 1064;
export const ENDDAY_W = 152;

/** Rectangle of one seed-shop row, crop index i in CROP_ORDER. */
export function seedRowRect(i) {
  return { x: PANEL_X, y: SHOP_Y + i * SHOP_ROW_H, w: PANEL_W, h: SHOP_ROW_H - 6 };
}

/** Rectangle of the Sell button. */
export function sellButtonRect() {
  return { x: PANEL_X, y: SELL_Y, w: PANEL_W, h: SELL_H };
}

/** Rectangle of the End Day button. */
export function endDayRect() {
  return { x: ENDDAY_X, y: BELT_Y, w: ENDDAY_W, h: BELT_H };
}

/** Rectangle of one tool slot, tool index i in TOOL_ORDER. */
export function toolRect(i) {
  return { x: 64 + i * (TOOL_W + TOOL_GAP), y: BELT_Y, w: TOOL_W, h: BELT_H };
}

/** True when the point is inside the rectangle. */
export function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** Apply the selected tool to a plot and set the toast. */
export function useToolOnPlot(world, index) {
  let message = '';
  if (world.selectedTool === 'seed') message = plantSeed(world, index);
  else if (world.selectedTool === 'water') message = waterPlot(world, index);
  else if (world.selectedTool === 'harvest') message = harvestPlot(world, index);
  else message = clearPlot(world, index);
  world.toast = message;
  world.toastUntil = performance.now() + 2600;
  return message;
}

/**
 * One click at canvas coordinates (already scaled to the 1280x800 view).
 * Plots first, then shop rows, then the Sell and End Day buttons, then the
 * tool belt. Returns true when the click did something.
 */
export function handleClick(world, x, y) {
  const plot = plotAt(world, x, y);
  if (plot >= 0) {
    useToolOnPlot(world, plot);
    return true;
  }
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    if (inRect(x, y, seedRowRect(i))) {
      const id = CROP_ORDER[i];
      if (world.selectedTool === 'seed' && world.selectedCrop === id) {
        world.toast = buySeed(world, id);
      } else {
        world.selectedTool = 'seed';
        world.selectedCrop = id;
        world.toast = `${CROPS[id].name}: ${CROPS[id].blurb} Click again to buy a packet.`;
      }
      world.toastUntil = performance.now() + 3200;
      return true;
    }
  }
  if (inRect(x, y, sellButtonRect())) {
    world.toast = sellBasket(world);
    world.toastUntil = performance.now() + 3200;
    return true;
  }
  if (inRect(x, y, endDayRect())) {
    endDay(world);
    return true;
  }
  for (let i = 0; i < TOOL_ORDER.length; i += 1) {
    if (inRect(x, y, toolRect(i))) {
      world.selectedTool = TOOL_ORDER[i];
      world.toast = `${TOOLS[world.selectedTool].name} selected.`;
      world.toastUntil = performance.now() + 1800;
      return true;
    }
  }
  return false;
}

/** Keyboard: 1-4 tools, Tab cycles seed, Space ends the day, M mutes. */
export function handleKey(world, key) {
  if (key >= '1' && key <= '4') {
    world.selectedTool = TOOL_ORDER[Number(key) - 1];
    world.toast = `${TOOLS[world.selectedTool].name} selected.`;
    world.toastUntil = performance.now() + 1800;
    return true;
  }
  if (key === 'Tab') {
    const i = CROP_ORDER.indexOf(world.selectedCrop);
    world.selectedCrop = CROP_ORDER[(i + 1) % CROP_ORDER.length];
    world.selectedTool = 'seed';
    world.toast = `${CROPS[world.selectedCrop].name} seeds selected.`;
    world.toastUntil = performance.now() + 1800;
    return true;
  }
  if (key === ' ') {
    endDay(world);
    return true;
  }
  if (key === 'm' || key === 'M') {
    world.muted = !world.muted;
    world.toast = world.muted ? 'Sound off.' : 'Sound on.';
    world.toastUntil = performance.now() + 1500;
    return true;
  }
  return false;
}
