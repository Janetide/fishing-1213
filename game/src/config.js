// Lantern Bay — configuration: field, day clock, spots, gear, species tables.
// One place for every number the rest of the game reads, so tuning never
// means hunting through the logic.

export const VIEW = { width: 1280, height: 720 };
export const WATER_Y = 400; // y of the waterline
export const PIER_X = 150; // angler stands here on the pier
export const ROD_TIP = { x: 196, y: 300 };

export const DAY_LENGTH = 180; // seconds in one fishing day
export const PHASES = [
  { name: 'Dawn', until: 45, skyTop: '#2e4a6b', skyBottom: '#f2a35e', sun: 0.12 },
  { name: 'Morning', until: 90, skyTop: '#7ec3e8', skyBottom: '#d9f0f7', sun: 0.38 },
  { name: 'Noon', until: 135, skyTop: '#4fa8e0', skyBottom: '#cfeefb', sun: 0.62 },
  { name: 'Dusk', until: 180, skyTop: '#3a2b5c', skyBottom: '#ff9d5c', sun: 0.88 },
];

// Casting spots: where the bobber lands decides what bites.
export const SPOTS = [
  { id: 'reeds', name: 'Reed Bed', x0: 260, x1: 560, depth: 0.35, note: 'shallow, weedy — perch country' },
  { id: 'open', name: 'Open Water', x0: 560, x1: 920, depth: 0.6, note: 'steady water — carp and darters' },
  { id: 'deep', name: 'Deep Hole', x0: 920, x1: 1230, depth: 1.0, note: 'dark and deep — big fish, big risk' },
];

// Fish species. weightKg is a [min, max] range; value is coins per kg.
// fight: run = sideways bursts, dive = deep pulls that spike tension,
// jump = leaps that slack the line. stamina is how long it fights.
export const SPECIES = [
  {
    id: 'perch', name: 'Sunny Perch', color: '#e8a13a', belly: '#f7e3b0',
    weightKg: [0.2, 0.6], valuePerKg: 12, rarity: 1.0,
    fight: { run: 0.25, dive: 0.1, jump: 0.05 }, stamina: 26, pull: 14,
    spots: { reeds: 5, open: 2, deep: 1 }, times: { Dawn: 2, Morning: 2, Noon: 1, Dusk: 1 },
    blurb: 'Bright, bold, and always hungry.',
  },
  {
    id: 'darter', name: 'Bluegill Darter', color: '#3f8fd2', belly: '#cfe8f7',
    weightKg: [0.15, 0.45], valuePerKg: 14, rarity: 1.0,
    fight: { run: 0.5, dive: 0.1, jump: 0.2 }, stamina: 22, pull: 16,
    spots: { reeds: 3, open: 4, deep: 1 }, times: { Dawn: 1, Morning: 2, Noon: 2, Dusk: 1 },
    blurb: 'Darts like a dropped needle.',
  },
  {
    id: 'carp', name: 'Mirror Carp', color: '#b98a4a', belly: '#e8d9b0',
    weightKg: [0.8, 2.2], valuePerKg: 16, rarity: 0.8,
    fight: { run: 0.35, dive: 0.35, jump: 0.1 }, stamina: 46, pull: 24,
    spots: { reeds: 1, open: 5, deep: 3 }, times: { Dawn: 1, Morning: 2, Noon: 2, Dusk: 2 },
    blurb: 'A steady, stubborn pull.',
  },
  {
    id: 'catfish', name: 'Mud Catfish', color: '#5c5a6e', belly: '#b9b7c4',
    weightKg: [1.2, 3.4], valuePerKg: 18, rarity: 0.55,
    fight: { run: 0.2, dive: 0.6, jump: 0.05 }, stamina: 60, pull: 32,
    spots: { reeds: 1, open: 2, deep: 5 }, times: { Dawn: 1, Morning: 1, Noon: 1, Dusk: 3 },
    blurb: 'Lives deep. Fights deep.',
  },
  {
    id: 'koi', name: 'Lantern Koi', color: '#ff7a2f', belly: '#ffd9a0',
    weightKg: [1.8, 4.5], valuePerKg: 26, rarity: 0.3,
    fight: { run: 0.55, dive: 0.3, jump: 0.35 }, stamina: 78, pull: 38,
    spots: { reeds: 0, open: 2, deep: 4 }, times: { Dawn: 1, Morning: 1, Noon: 1, Dusk: 3 },
    blurb: 'Gold in the water. The lake keeps few.',
  },
  {
    id: 'whisker', name: 'Old Whisker', color: '#2f2b3d', belly: '#8d89a3',
    weightKg: [4.0, 7.5], valuePerKg: 40, rarity: 0.08,
    fight: { run: 0.6, dive: 0.6, jump: 0.2 }, stamina: 120, pull: 48,
    spots: { reeds: 0, open: 0, deep: 2 }, times: { Dawn: 0, Morning: 0, Noon: 0, Dusk: 2 },
    blurb: 'The one the old anglers whisper about.',
  },
];

// Gear for the shop. Each row is one shelf: what it costs and what it changes.
export const GEAR = {
  rod: [
    { id: 'twig', name: 'Twig Rod', price: 0, range: 1.0, reel: 1.0, note: 'It bends. It works.' },
    { id: 'bamboo', name: 'Bamboo Rod', price: 40, range: 1.3, reel: 1.15, note: '+30% cast range, +15% reel speed' },
    { id: 'carbon', name: 'Carbon Rod', price: 120, range: 1.6, reel: 1.35, note: '+60% cast range, +35% reel speed' },
  ],
  line: [
    { id: 'twine', name: 'Twine Line', price: 0, snap: 100, rise: 1.0, note: 'Snaps if tension tops out.' },
    { id: 'braid', name: 'Braided Line', price: 50, snap: 100, rise: 0.75, note: 'Tension climbs 25% slower' },
    { id: 'steel', name: 'Steel Leader', price: 140, snap: 100, rise: 0.55, note: 'Tension climbs 45% slower' },
  ],
  bait: [
    { id: 'bread', name: 'Bread Crumbs', price: 0, bite: 1.0, rare: 1.0, note: 'Free, and the fish know it.' },
    { id: 'worm', name: 'Wriggler Worms', price: 25, bite: 1.5, rare: 1.2, note: 'Bites come 50% faster' },
    { id: 'grub', name: 'Golden Grub', price: 60, bite: 1.5, rare: 2.2, note: 'Rare fish bite twice as often' },
  ],
};

// Fight tuning.
export const FIGHT = {
  reelSpeed: 9, // distance units closed per second while reeling
  tensionRise: 26, // tension per second while reeling against a pull
  tensionFall: 34, // tension per second while the line is slack
  snapAt: 100, // tension that snaps the line
  snapGrace: 0.55, // seconds over the line before it snaps
  slackEscape: 1.6, // seconds too slack during a run before the hook slips
  escapeTension: 12,
};
