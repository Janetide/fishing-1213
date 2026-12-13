// Lantern Bay — boot and main loop. One fixed-step world, drawn every
// animation frame; a ?shot= scene stages the world and freezes it so the
// frame a screenshot takes is the frame the game really reached.

import { VIEW } from './config.js';
import { createAudio } from './audio.js';
import { attachInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, stepWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

const world = createWorld(seed);
const audio = createAudio();
const input = attachInput(canvas, world, audio);

if (shot) {
  stageShot(shot, world);
} else {
  world.frozen = false;
}

let lastPhase = world.phase;
let lastRipple = 0;

function watchPhase() {
  if (world.phase !== lastPhase) {
    if (world.phase === 'bite') audio.tug();
    if (world.phase === 'landed') audio.caught();
    if (world.phase === 'aim' && lastPhase === 'fight' && world.message.startsWith('SNAP')) audio.snap();
    lastPhase = world.phase;
  }
  if (world.bobber.ripple > 0.5 && lastRipple <= 0.5 && world.phase === 'wait') audio.nibble();
  lastRipple = world.bobber.ripple;
}

function describe(world) {
  if (world.phase === 'title') return 'Lantern Bay. Press Space to start the day.';
  if (world.phase === 'fight' && world.fish) {
    return `Fighting a ${world.fish.species.name}, ${world.fish.distance} metres away, line tension ${Math.round(world.tension)}.`;
  }
  if (world.phase === 'landed' && world.landed) {
    return `Caught a ${world.landed.species}, ${world.landed.weightKg} kilograms, worth ${world.landed.value} coins.`;
  }
  return `${world.catches.length} fish caught, worth ${world.catches.reduce((s, c) => s + c.value, 0)} coins.`;
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!world.frozen) {
    stepWorld(world, dt, { reel: input.isReeling() });
    watchPhase();
    status.textContent = describe(world);
  }
  render(ctx, world);
  requestAnimationFrame(frame);
}

canvas.width = VIEW.width;
canvas.height = VIEW.height;
requestAnimationFrame(frame);
