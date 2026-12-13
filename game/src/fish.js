// Lantern Bay — fish: which species bites, and how a hooked fish fights.
// A fish is a species plus a weight, a place in the water, and a mood that
// changes while it fights: running, diving, jumping, or tiring.

import { SPECIES, SPOTS, VIEW, WATER_Y } from './config.js';
import { pickWeighted, range, clamp } from './random.js';

export function spotAt(x) {
  for (const spot of SPOTS) {
    if (x >= spot.x0 && x < spot.x1) return spot;
  }
  return SPOTS[1];
}

/** Which species can bite at this spot, in this phase of the day, with this bait. */
export function chooseSpecies(random, spotId, phaseName, rareBoost) {
  const entries = [];
  for (const species of SPECIES) {
    const spotWeight = species.spots[spotId] ?? 0;
    const timeWeight = species.times[phaseName] ?? 0;
    if (spotWeight === 0 || timeWeight === 0) continue;
    const rare = species.rarity < 0.6 ? rareBoost : 1;
    entries.push({ value: species, weight: spotWeight * timeWeight * species.rarity * rare });
  }
  return pickWeighted(random, entries) ?? SPECIES[0];
}

export function makeFish(random, species, x, depth) {
  const weightKg = range(random, species.weightKg[0], species.weightKg[1]);
  return {
    species,
    weightKg,
    value: Math.max(1, Math.round(weightKg * species.valuePerKg)),
    x,
    y: WATER_Y + 40 + depth * 180 + range(random, -14, 14),
    depth,
    swimPhase: random() * Math.PI * 2,
    swimSpeed: range(random, 0.25, 0.7) * (species.fight.run + 0.4),
    size: 14 + weightKg * 7,
    // fight state
    distance: 0,
    stamina: species.stamina,
    mood: 'calm',
    moodTime: 0,
    runDir: 1,
    jumpHeight: 0,
  };
}

/** A free-swimming fish drifts back and forth under the water. */
export function swimFish(fish, dt, time) {
  fish.swimPhase += dt * fish.swimSpeed;
  fish.x += Math.sin(fish.swimPhase) * 26 * dt;
  fish.x = clamp(fish.x, 280, VIEW.width - 40);
  fish.y += Math.sin(time * 0.8 + fish.swimPhase * 2) * 6 * dt;
}

/**
 * Pick the fish's next mood. Runs pull sideways, dives pull down and spike
 * tension, jumps throw it clear of the water and slack the line for a beat.
 * A tired fish (low stamina) mostly just sulks.
 */
export function nextMood(random, fish) {
  const f = fish.species.fight;
  const tired = fish.stamina < fish.species.stamina * 0.3;
  const entries = [
    { value: 'run', weight: f.run * (tired ? 0.4 : 1) },
    { value: 'dive', weight: f.dive * (tired ? 0.5 : 1) },
    { value: 'jump', weight: f.jump * (tired ? 0.3 : 1) },
    { value: 'calm', weight: tired ? 3 : 0.8 },
  ];
  fish.mood = pickWeighted(random, entries) ?? 'calm';
  fish.moodTime = range(random, 0.7, 1.6);
  fish.runDir = random() < 0.5 ? -1 : 1;
}

/**
 * Step a hooked fish one frame. Returns its pull: how hard it drags the line
 * this frame (0 while calm, higher while running or diving).
 */
export function fightFish(fish, dt, reeling) {
  fish.moodTime -= dt;
  fish.stamina = Math.max(0, fish.stamina - dt * (reeling ? 1.6 : 0.9));
  let pull = 0;
  if (fish.mood === 'run') {
    pull = fish.species.pull * 0.9;
    fish.x += fish.runDir * 90 * dt;
    fish.x = clamp(fish.x, 280, VIEW.width - 40);
  } else if (fish.mood === 'dive') {
    pull = fish.species.pull * 1.25;
    fish.y = Math.min(WATER_Y + 260, fish.y + 55 * dt);
  } else if (fish.mood === 'jump') {
    pull = 0;
    fish.jumpHeight = Math.max(0, fish.jumpHeight - dt * 160);
    if (fish.jumpHeight === 0 && fish.moodTime < 0.4) fish.jumpHeight = 46;
  } else {
    pull = fish.species.pull * 0.25;
    fish.y += (WATER_Y + 120 - fish.y) * 0.5 * dt;
  }
  if (fish.mood === 'jump') fish.y = WATER_Y - fish.jumpHeight;
  return pull;
}
