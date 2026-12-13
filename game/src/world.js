// Lantern Bay — the world: one fishing day, from the first cast to dusk.
// Phases: title -> aim -> cast -> wait -> bite -> fight -> landed -> aim ...
// The shop opens over the aim phase; the day ends in a summary screen.
// Everything the renderer draws comes from this state, and nothing else.

import { DAY_LENGTH, FIGHT, GEAR, PHASES, ROD_TIP, SPECIES, SPOTS, VIEW, WATER_Y } from './config.js';
import { chooseSpecies, fightFish, makeFish, nextMood, spotAt, swimFish } from './fish.js';
import { clamp, mulberry32, range } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_AIM = 'aim';
export const PHASE_CAST = 'cast';
export const PHASE_WAIT = 'wait';
export const PHASE_BITE = 'bite';
export const PHASE_FIGHT = 'fight';
export const PHASE_LANDED = 'landed';
export const PHASE_DAYOVER = 'dayover';

export const EVENT_NONE = 0;

export function phaseOfDay(elapsed) {
  for (const phase of PHASES) {
    if (elapsed < phase.until) return phase;
  }
  return PHASES[PHASES.length - 1];
}

export function createWorld(seed = 1) {
  const random = mulberry32(seed);
  const world = {
    random,
    seed,
    time: 0,
    dayTime: 0,
    phase: PHASE_TITLE,
    phaseTime: 0,
    // aim
    aimX: 700,
    aimY: 520,
    // cast + bobber
    bobber: { x: 0, y: 0, vx: 0, vy: 0, inWater: false, ripple: 0 },
    castFrom: { ...ROD_TIP },
    // bite
    bite: { nibblesLeft: 0, nibbleTime: 0, tugTime: 0, tugWindow: 0, struck: false },
    // fight
    fish: null,
    tension: 0,
    overTension: 0,
    slackTime: 0,
    reeling: false,
    fightTime: 0,
    // the day's catch
    catches: [],
    coins: 10,
    soldTotal: 0,
    gear: { rod: 0, line: 0, bait: 0 },
    message: '',
    messageTime: 0,
    // free swimmers for life in the water
    swimmers: [],
    // shop
    shopOpen: false,
    shopTab: 'rod',
    // day summary
    bestCatch: null,
    // transient effects for the renderer
    splash: { x: 0, y: 0, t: 0, big: false },
    landed: null,
    lost: '',
    stats: { casts: 0, strikes: 0, landed: 0, lost: 0, snapped: 0 },
  };
  resetDay(world);
  return world;
}

export function resetDay(world) {
  world.dayTime = 0;
  world.phase = PHASE_TITLE;
  world.phaseTime = 0;
  world.catches = [];
  world.coins = 10;
  world.soldTotal = 0;
  world.gear = { rod: 0, line: 0, bait: 0 };
  world.bestCatch = null;
  world.shopOpen = false;
  world.fish = null;
  world.tension = 0;
  world.landed = null;
  world.lost = '';
  world.stats = { casts: 0, strikes: 0, landed: 0, lost: 0, snapped: 0 };
  world.swimmers = [];
  for (let i = 0; i < 5; i += 1) {
    world.swimmers.push(makeFish(world.random, pickSwimmerSpecies(world), range(world.random, 320, 1200), range(world.random, 0.15, 0.9)));
  }
  say(world, 'Welcome to Lantern Bay. Click the water to cast.');
}

function pickSwimmerSpecies(world) {
  // Background swimmers are the common species only.
  return world.random() < 0.5 ? speciesById('perch') : speciesById('darter');
}

function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}

export function say(world, text, seconds = 4) {
  world.message = text;
  world.messageTime = seconds;
}

export function dayWorth(world) {
  return world.catches.reduce((sum, c) => sum + c.value, 0);
}

export function gearStat(world, kind) {
  return GEAR[kind][world.gear[kind]];
}

function maxCastRange(world) {
  return 950 * gearStat(world, 'rod').range;
}

/** The spot the aim point falls in, or null when the aim is not in the water. */
export function aimSpot(world) {
  if (world.aimY < WATER_Y + 10 || world.aimY > VIEW.height - 30) return null;
  const dx = world.aimX - ROD_TIP.x;
  if (dx < 40 || dx > maxCastRange(world)) return null;
  return spotAt(world.aimX);
}

export function startDay(world) {
  world.phase = PHASE_AIM;
  world.phaseTime = 0;
  say(world, 'Cast where you like — the Deep Hole hides the big ones.');
}

export function cast(world) {
  const spot = aimSpot(world);
  if (!spot) {
    say(world, 'Aim at the water — and mind your range.', 2.5);
    return;
  }
  world.phase = PHASE_CAST;
  world.phaseTime = 0;
  world.stats.casts += 1;
  const target = { x: world.aimX, y: world.aimY };
  // A simple arc: the bobber leaves the rod tip fast and drops at the target.
  const dx = target.x - ROD_TIP.x;
  const flight = clamp(0.35 + dx / 1600, 0.4, 0.9);
  world.bobber = {
    x: ROD_TIP.x, y: ROD_TIP.y,
    vx: dx / flight, vy: 0, inWater: false, ripple: 0,
    target, flight, t: 0,
  };
  world.castSpot = spot;
  say(world, '', 0);
}

function landBobber(world) {
  const bobber = world.bobber;
  bobber.x = bobber.target.x;
  bobber.y = bobber.target.y;
  bobber.inWater = true;
  bobber.ripple = 1;
  world.splash = { x: bobber.x, y: bobber.y, t: 0.5, big: false };
  world.phase = PHASE_WAIT;
  world.phaseTime = 0;
  // Schedule the bite: a few nibbles, then one strong tug.
  const bait = gearStat(world, 'bait');
  const waitBase = range(world.random, 1.6, 3.4) / bait.bite;
  world.bite = {
    nibblesLeft: 1 + Math.floor(world.random() * 3),
    nibbleTime: waitBase,
    tugTime: 0,
    tugWindow: 0,
    struck: false,
  };
  // The interested fish: pick it now so it can swim toward the bobber.
  const phaseName = phaseOfDay(world.dayTime).name;
  const species = chooseSpecies(world.random, world.castSpot.id, phaseName, bait.rare);
  world.fish = makeFish(world.random, species, bobber.x + range(world.random, -160, 160), world.castSpot.depth);
  world.fish.distance = Math.round(30 + (bobber.x - ROD_TIP.x) / 14);
}

function strike(world, tooEarly) {
  world.stats.strikes += 1;
  if (tooEarly) {
    say(world, 'Too early — the fish felt the hook and fled.', 3);
    world.fish = null;
    world.phase = PHASE_AIM;
    world.phaseTime = 0;
    return;
  }
  world.phase = PHASE_FIGHT;
  world.phaseTime = 0;
  world.fightTime = 0;
  world.tension = 30;
  world.overTension = 0;
  world.slackTime = 0;
  world.fish.distance = Math.max(24, world.fish.distance);
  nextMood(world.random, world.fish);
  say(world, `Hooked a ${world.fish.species.name}! Hold to reel — watch the line!`, 3);
}

function loseFish(world, reason) {
  world.stats.lost += 1;
  world.lost = reason;
  world.fish = null;
  world.tension = 0;
  world.phase = PHASE_AIM;
  world.phaseTime = 0;
  say(world, reason, 3);
}

function landFish(world) {
  const fish = world.fish;
  const caught = {
    species: fish.species.name,
    color: fish.species.color,
    weightKg: Math.round(fish.weightKg * 10) / 10,
    value: fish.value,
    spot: world.castSpot.name,
    phase: phaseOfDay(world.dayTime).name,
  };
  world.catches.push(caught);
  world.stats.landed += 1;
  if (!world.bestCatch || caught.weightKg > world.bestCatch.weightKg) world.bestCatch = caught;
  world.landed = caught;
  world.fish = null;
  world.tension = 0;
  world.phase = PHASE_LANDED;
  world.phaseTime = 0;
  world.splash = { x: world.bobber.x, y: WATER_Y, t: 0.9, big: true };
  say(world, '', 0);
}

export function toggleShop(world) {
  if (world.phase !== PHASE_AIM && world.phase !== PHASE_TITLE) return;
  world.shopOpen = !world.shopOpen;
}

export function sellCatch(world) {
  const worth = dayWorth(world);
  if (worth <= 0) {
    say(world, 'Nothing in the creel to sell yet.', 2.5);
    return;
  }
  world.coins += worth;
  world.soldTotal += worth;
  world.catches = [];
  say(world, `Sold the day's catch for ${worth} coins.`, 3);
}

export function buyGear(world, kind, index) {
  const item = GEAR[kind][index];
  if (!item) return;
  if (index <= world.gear[kind]) {
    say(world, `You already own the ${item.name}.`, 2.5);
    return;
  }
  if (index !== world.gear[kind] + 1) {
    say(world, 'Buy the gear in order — the next shelf first.', 2.5);
    return;
  }
  if (world.coins < item.price) {
    say(world, `The ${item.name} costs ${item.price} coins — you have ${world.coins}.`, 3);
    return;
  }
  world.coins -= item.price;
  world.gear[kind] = index;
  say(world, `Bought the ${item.name}. ${item.note}`, 3);
}

/** One fixed step of the day. `input` is { reel: boolean } held this frame. */
export function stepWorld(world, dt, input) {
  world.time += dt;
  world.phaseTime += dt;
  if (world.messageTime > 0) world.messageTime -= dt;
  if (world.splash.t > 0) world.splash.t -= dt;
  if (world.bobber.ripple > 0) world.bobber.ripple = Math.max(0, world.bobber.ripple - dt * 0.8);

  for (const swimmer of world.swimmers) swimFish(swimmer, dt, world.time);

  // The day clock only runs while fishing, not on the title or summary.
  if (world.phase !== PHASE_TITLE && world.phase !== PHASE_DAYOVER) {
    world.dayTime += dt;
    if (world.dayTime >= DAY_LENGTH) {
      world.phase = PHASE_DAYOVER;
      world.phaseTime = 0;
      world.shopOpen = false;
      world.fish = null;
      return EVENT_NONE;
    }
  }

  switch (world.phase) {
    case PHASE_CAST: {
      const bobber = world.bobber;
      bobber.t += dt;
      const k = Math.min(1, bobber.t / bobber.flight);
      bobber.x = ROD_TIP.x + (bobber.target.x - ROD_TIP.x) * k;
      // Arc up, then drop: a parabola peaking a third of the way out.
      const arc = 150 * (1 - Math.abs(k - 0.35) / 0.65);
      bobber.y = ROD_TIP.y + (bobber.target.y - ROD_TIP.y) * k - arc * (1 - k) * 2.2;
      if (k >= 1) landBobber(world);
      break;
    }
    case PHASE_WAIT: {
      const bite = world.bite;
      const fish = world.fish;
      // The interested fish closes in on the bobber.
      if (fish) {
        fish.x += (world.bobber.x - fish.x) * 0.6 * dt;
        fish.y += (world.bobber.y + 26 - fish.y) * 0.5 * dt;
      }
      if (bite.nibblesLeft > 0) {
        bite.nibbleTime -= dt;
        if (bite.nibbleTime <= 0) {
          bite.nibblesLeft -= 1;
          world.bobber.ripple = 0.7;
          if (bite.nibblesLeft > 0) {
            bite.nibbleTime = range(world.random, 0.5, 1.1);
          } else {
            // The real tug: the bobber plunges, and the strike window opens.
            bite.tugTime = 0;
            bite.tugWindow = 0.9;
            world.phase = PHASE_BITE;
            world.phaseTime = 0;
            world.splash = { x: world.bobber.x, y: world.bobber.y, t: 0.4, big: true };
          }
        }
      }
      break;
    }
    case PHASE_BITE: {
      const bite = world.bite;
      bite.tugTime += dt;
      if (bite.tugTime > bite.tugWindow) {
        // Too slow: the fish steals the bait.
        world.stats.lost += 1;
        world.fish = null;
        world.phase = PHASE_AIM;
        world.phaseTime = 0;
        say(world, 'Too slow — it took the bait and left.', 3);
      }
      break;
    }
    case PHASE_FIGHT: {
      const fish = world.fish;
      if (!fish) {
        world.phase = PHASE_AIM;
        break;
      }
      world.fightTime += dt;
      if (fish.moodTime <= 0) nextMood(world.random, fish);
      const reeling = input.reel === true;
      world.reeling = reeling;
      const pull = fightFish(fish, dt, reeling);
      const line = gearStat(world, 'line');
      const rod = gearStat(world, 'rod');
      if (reeling) {
        fish.distance = Math.max(0, fish.distance - FIGHT.reelSpeed * rod.reel * dt * (fish.stamina <= 0 ? 1.6 : 1));
        world.tension += (FIGHT.tensionRise * (0.4 + pull / 40)) * line.rise * dt;
      } else {
        world.tension -= FIGHT.tensionFall * dt;
        if (fish.mood === 'run') fish.distance = Math.min(140, fish.distance + 6 * dt);
      }
      world.tension = clamp(world.tension, 0, 130);
      if (world.tension >= FIGHT.snapAt) {
        world.overTension += dt;
        if (world.overTension > FIGHT.snapGrace) {
          world.stats.snapped += 1;
          loseFish(world, 'SNAP! The line gave out — too much tension.');
          break;
        }
      } else {
        world.overTension = 0;
      }
      if (world.tension < FIGHT.escapeTension && fish.mood === 'run') {
        world.slackTime += dt;
        if (world.slackTime > FIGHT.slackEscape) {
          loseFish(world, 'Too slack — the hook slipped free.');
          break;
        }
      } else {
        world.slackTime = 0;
      }
      if (fish.distance <= 0) landFish(world);
      break;
    }
    case PHASE_LANDED: {
      if (world.phaseTime > 2.2) {
        world.landed = null;
        world.phase = PHASE_AIM;
        world.phaseTime = 0;
      }
      break;
    }
    default:
      break;
  }
  return EVENT_NONE;
}

/** Player input: a press (click / Space) in the current phase. */
export function press(world) {
  switch (world.phase) {
    case PHASE_TITLE:
      startDay(world);
      break;
    case PHASE_AIM:
      if (!world.shopOpen) cast(world);
      break;
    case PHASE_WAIT:
      // Striking on a nibble scares the fish away.
      strike(world, true);
      break;
    case PHASE_BITE:
      strike(world, false);
      break;
    case PHASE_DAYOVER:
      resetDay(world);
      startDay(world);
      break;
    default:
      break;
  }
}

/** Where the line ends this frame (rod tip to bobber, or to the fish). */
export function lineEnd(world) {
  if (world.phase === PHASE_FIGHT && world.fish) {
    return { x: world.fish.x, y: world.fish.y, hooked: true };
  }
  if (world.phase === PHASE_CAST || world.phase === PHASE_WAIT || world.phase === PHASE_BITE) {
    return { x: world.bobber.x, y: world.bobber.y, hooked: false };
  }
  return null;
}
