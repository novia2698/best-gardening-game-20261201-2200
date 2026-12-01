// Boot and the one loop: input is read every frame, the world advances only
// when the player ends a day, and the renderer paints what is there. The game
// moves between two screens: title and play.
//
// ?seed=N fixes the garden's random rolls. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { VIEW_W, VIEW_H } from './config.js';
import { createRandom, randomSeed } from './random.js';
import { createWorld, plotAt } from './world.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY } from './render.js';
import { createAudio } from './audio.js';
import { handleClick, handleKey } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : randomSeed();

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

/** Scale a client point into the 1280x800 view the canvas draws. */
function toView(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW_W,
    y: ((clientY - rect.top) / rect.height) * VIEW_H,
  };
}

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  function frame() {
    renderer.draw(world, screen);
    requestAnimationFrame(frame);
  }
  canvas.addEventListener('mousemove', (event) => {
    const p = toView(event.clientX, event.clientY);
    world.mouse = p;
    world.hoverPlot = plotAt(world, p.x, p.y);
  });
  canvas.addEventListener('click', (event) => {
    const p = toView(event.clientX, event.clientY);
    if (screen === SCREEN_TITLE) {
      screen = SCREEN_PLAY;
      announce('Sprout Valley: plant seeds, water daily, harvest and sell.');
      return;
    }
    handleClick(world, p.x, p.y);
    if (world.toast.startsWith('Planted')) audio.plant(world.muted);
    else if (world.toast.startsWith('Watered')) audio.water(world.muted);
    else if (world.toast.startsWith('Harvested')) audio.harvest(world.muted);
    else if (world.toast.startsWith('Sold')) audio.coins(world.muted);
    announce(world.toast);
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') event.preventDefault();
    if (screen === SCREEN_TITLE) {
      if (event.key === 'Enter' || event.key === ' ') screen = SCREEN_PLAY;
      return;
    }
    if (handleKey(world, event.key)) {
      if (world.toast.startsWith('Day ')) audio.day(world.muted);
      announce(world.toast);
    }
  });
  requestAnimationFrame(frame);
}

if (shot !== null) runShot(shot);
else runGame();
