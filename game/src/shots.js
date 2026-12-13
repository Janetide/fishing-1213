// Lantern Bay — screenshot scenes behind ?shot=cover|cast|shop|catch.
// Each one plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot (cast at a good spot, wait
// out the nibbles, strike on the strong tug, reel with the tension meter),
// so the frame is what a real day of fishing looks like and the same seed
// always gives the same frame. The world is frozen on the staged frame so
// the screenshot catches it.

import { createWorld, press, stepWorld, toggleShop } from './world.js';

const STEP = 1 / 30;
const MAX_STEPS = 40000;

/**
 * One autopilot decision per step. Returns { reel } for this step, and
 * presses the big button when the phase calls for it.
 */
function autopilot(world, lastPhase) {
  const input = { reel: false };
  if (world.phase !== lastPhase.value) {
    lastPhase.value = world.phase;
    if (world.phase === 'title') press(world);
    else if (world.phase === 'aim' && !world.shopOpen) {
      world.aimX = 1050; // the Deep Hole: where the big fish live
      world.aimY = 540;
      press(world);
    } else if (world.phase === 'bite') {
      press(world);
    }
  }
  if (world.phase === 'fight' && world.fish) {
    // Reel while the line has room, ease off before it snaps; let a
    // jumping fish have its slack for a beat.
    const jumping = world.fish.mood === 'jump';
    input.reel = !jumping && world.tension < 72;
  }
  return input;
}

/** Fish with the autopilot until `done(world)` is true, or steps run out. */
function fishUntil(world, done) {
  const lastPhase = { value: '' };
  for (let i = 0; i < MAX_STEPS; i += 1) {
    if (done(world)) return true;
    const input = autopilot(world, lastPhase);
    stepWorld(world, STEP, input);
  }
  return done(world);
}

/**
 * Set `world` to the named scene and freeze it there. Any unknown name
 * stages the cover.
 */
export function stageShot(name, world) {
  if (name === 'cast') {
    press(world); // start the day
    world.aimX = 760;
    world.aimY = 560;
    for (let i = 0; i < 15; i += 1) stepWorld(world, STEP, { reel: false });
    world.frozen = true;
    return;
  }
  if (name === 'shop') {
    // Land one fish first, so the creel and the shop have something to show.
    fishUntil(world, (w) => w.catches.length >= 1);
    // Wait out the landed card so it does not print through the shop.
    fishUntil(world, (w) => w.phase === 'aim');
    world.shopOpen = true;
    world.shopTab = 'rod';
    world.frozen = true;
    return;
  }
  if (name === 'catch') {
    // Land a proper fish — keep fishing until one over a kilo is in the creel.
    fishUntil(world, (w) => w.catches.some((c) => c.weightKg >= 1.0));
    // The world is in the landed phase for 2.2s; freeze on the card.
    world.frozen = true;
    return;
  }
  // Cover: a full day's fishing to dusk, then freeze mid-fight with a big
  // fish on the line, the creel already full behind it.
  fishUntil(world, (w) => w.dayTime >= 145 && w.catches.length >= 2);
  // Now get into one more fight and freeze while the line is loaded.
  fishUntil(world, (w) => w.phase === 'fight' && w.tension > 55 && w.fish && w.fish.distance < 60);
  world.frozen = true;
}
