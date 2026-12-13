# Lantern Bay — revision notes

## First build (v1)

Wrote the whole game from scratch: a canvas fishing day with aim/cast,
nibbles then a strong tug, a tension-managed fight (runs, dives, jumps),
three spots, four times of day, six species, a creel log and a tackle
shop with rod / line / bait shelves. Staged the four screenshots with a
`?shot=` autopilot that plays the real rules forward from a seed.

## What the first screenshots showed

1. **Cover (mid-fight at dusk):** the frame was right — dusk sky, a taut
   line to a Mud Catfish, the tension meter, a full creel worth 244
   coins — but two defects:
   - The distance read `59.900000000000375m`: a raw float leaked into
     the HUD. Fixed by rounding in `render.js` (`Math.round`).
   - The tension hints (`hold to reel` / `let go to ease off`) were
     centred on the meter and clipped at the canvas edge. Fixed by
     widening the meter panel and left-aligning the hints inside it.
2. **Shop:** the landed `CAUGHT!` card printed through the shop panel,
   because the scene froze while the world was still in the landed
   phase. Fixed in `shots.js`: the shop scene now waits until the world
   is back in the aim phase before opening the shop.
3. **Cast and catch:** both read clean on the first pass — the aim arc
   and spot label, and the landed card with the creel behind it. No
   changes.

## Verification after the fixes

- Re-shot all four scenes in headless Chromium; all four are real
  renders of the game's own code, 1280×720 JPEGs, each under 256 KiB,
  with no page errors.
- Played a full simulated day with a simple autopilot (cast, wait out
  nibbles, strike on the tug, reel under tension 72): 10 fish landed,
  0 lost, 0 snapped, 186 coins of catch — the loop completes, the day
  ends in the summary screen, and mashing the reel still snaps the line
  (tension climbs past 100 in ~2s against a diving catfish).
- `main.ts` run locally with `MAKEFUN_OUTPUT_DIR=out` writes
  `out/dossier.json` with the game, the screenshots and the dossier all
  in place.

## What I would still improve with more time

- A jumping fish could throw spray particles; the fight could show the
  line going slack visibly, not just in the meter.
- The shop could remember the last shelf instead of always opening on rods.
