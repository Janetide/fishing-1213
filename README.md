[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Janetide/fishing-1213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Janetide/fishing-1213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

# Lantern Bay — a fishing game

Cast a line from the pier at Lantern Bay and fish one full day, dawn to
dusk. Aim with the mouse, click the water to cast, wait out the nibbles,
and strike on the strong tug. Then the fight: hold to reel, let go to
ease the line — too much tension snaps it, too much slack and the hook
slips free. Every fish is different: perch dart, carp pull steady,
catfish dive deep, the golden Lantern Koi runs long, and Old Whisker —
the one the old anglers whisper about — only bites the Deep Hole at dusk.

Three spots bite different fish, and the time of day matters: dawn
belongs to the shallows, dusk belongs to the deep. Sell the day's catch
at the tackle shop (B) and buy a better rod, a stronger line, or bait
that brings the rare ones in. The creel on the right keeps the log of
everything the day was worth.

## How to play

- **Mouse / Space** — start the day, cast where you aim, strike, hold to reel
- **B** — tackle shop (sell the creel with S, buy gear with 1 / 2 / 3, Tab switches shelves)
- **R** — a new day, once the day is done

## Run it

Open `game/index.html` in a desktop browser — no build step, no network.
Or serve it: `node serve.ts`, then http://localhost:8080.

## Layout

- `game/index.html` — the page and its canvas
- `game/src/config.js` — every number: spots, species, gear, fight tuning
- `game/src/random.js` — the seeded random source
- `game/src/fish.js` — which species bites, and how a hooked fish fights
- `game/src/world.js` — the day: casting, bites, the fight, the log, the shop
- `game/src/render.js` — everything drawn: sky, water, pier, line, HUD, shop
- `game/src/input.js` — mouse and keyboard, mapped to the world's verbs
- `game/src/audio.js` — synthesized blips (Web Audio, no files)
- `game/src/shots.js` — the `?shot=` scenes, staged by playing the real rules
- `game/src/main.js` — boot and the main loop
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
