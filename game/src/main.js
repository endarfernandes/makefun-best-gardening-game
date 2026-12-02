// main.ts (JS): bootstrap for CROSSPOLLEN. One canvas, one animation loop, one
// live world — or a staged screenshot scene when the URL carries ?shot=.
// No network, no storage, no libraries: the game is the files in this folder.

import { VIEW } from './config.js';
import { newWorld } from './world.js';
import { drawFrame } from './render.js';
import {
  drawCalendarPanel, drawEndOverlay, drawGardenerPanel, drawHarvestPanel,
  drawHeader, drawHerbariumPanel, drawSeedsPanel, drawToasts,
} from './hud.js';
import { handleClick, handleKey } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '7', 10) || 7;

let world;
if (shot) {
  world = stageShot(shot, seed);
} else {
  world = newWorld(seed);
  // A living garden on first paint: day 1, beds half planted, can ready.
  world.selectedSeed = 'marigold';
  world.tool = 'water';
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}

function draw() {
  ctx.save();
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawFrame(ctx, world);
  drawHeader(ctx, world);
  drawSeedsPanel(ctx, world);
  drawHarvestPanel(ctx, world);
  drawHerbariumPanel(ctx, world);
  drawCalendarPanel(ctx, world);
  drawGardenerPanel(ctx, world);
  drawToasts(ctx, world);
  drawEndOverlay(ctx, world);
  ctx.restore();
  const season = world.day <= 30 ? 'Spring' : world.day <= 60 ? 'Summer' : world.day <= 90 ? 'Autumn' : 'Winter';
  statusEl.textContent = `CROSSPOLLEN, ${season}, day ${world.day} of 120. `
    + `${world.inventory.coins} coins. Herbarium ${world.herbarium.discovered.size} of 12.`;
}

function restart() {
  world = newWorld(seed);
  draw();
}

let last = performance.now();
function loop(now) {
  // Bees drift along their paths; the garden itself only changes on player action.
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  world.beePhase = (world.beePhase + dt * 0.25) % 1;
  draw();
  requestAnimationFrame(loop);
}

canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * VIEW.width;
  const y = ((event.clientY - rect.top) / rect.height) * VIEW.height;
  handleClick(world, x, y, draw);
});
window.addEventListener('keydown', (event) => {
  if (event.key === ' ') event.preventDefault();
  handleKey(world, event.key, draw, restart);
});
window.addEventListener('resize', fitCanvas);

fitCanvas();
draw();
if (!shot) requestAnimationFrame(loop);
