// worlds.js — one job: the sector. Names, kinds, chart positions, leg costs.
// ARKLIGHT — the Ashen Reach. Every world is a different place with a
// different price: what you gain there and what it costs you to take it.
export const W = 1280;
export const H = 720;

// Chart space is 0..820 x 0..560, drawn at x+40, y+70.
export const WORLDS = [
  { id: 'waylight', name: 'WAYLIGHT', kind: 'station', x: 60, y: 280, r: 16,
    blurb: 'Trade station. Sell salvage, buy fuel, patch hull, charge the reactor.',
    resource: 'TRADE', detail: 'Fuel 10 salvage / 10 · Hull +20 for 15 · Reactor +8, price rises each buy' },
  { id: 'pyra', name: 'PYRA', kind: 'lava', x: 350, y: 100, r: 34,
    blurb: 'Lava world. GENESIS CORE A sleeps in the caldera. Landing costs hull — the heat eats shielding.',
    resource: 'GENESIS CORE A', detail: 'Rover landing: −12 HULL, −2 REACTOR. Core A waits in the caldera.' },
  { id: 'squall', name: 'SQUALL', kind: 'storm', x: 520, y: 90, r: 38,
    blurb: 'Storm world. GENESIS CORE B is inside the hurricane eye. Landing costs crew — the wind takes the careless.',
    resource: 'GENESIS CORE B', detail: 'Rover landing: −2 CREW, −2 REACTOR. Core B waits in the eye.' },
  { id: 'braid', name: 'BRAID', kind: 'giant', x: 640, y: 160, r: 46,
    blurb: 'Ringed gas giant. Scoop run: +32 FUEL, but the radiation belt costs −12 HULL and −2 REACTOR.',
    resource: 'FUEL SCOOP +32', detail: 'Scoop: +32 FUEL, −12 HULL, −2 REACTOR. The belt is not kind.' },
  { id: 'glace', name: 'GLACE', kind: 'ice', x: 180, y: 420, r: 30,
    blurb: 'Ice world. Drill the frozen sea: +14 FUEL for −2 REACTOR of drilling time.',
    resource: 'ICE DRILL +14 FUEL', detail: 'Drill: +14 FUEL, −2 REACTOR. Slow, safe, cold.' },
  { id: 'thorn', name: 'THORN', kind: 'belt', x: 420, y: 380, r: 30,
    blurb: 'Asteroid belt. Salvage run: +40 SALVAGE, but impacts cost −8 HULL. Needs 2 crew.',
    resource: 'SALVAGE +40', detail: 'Salvage: +40 SALVAGE, −8 HULL. Needs CREW 2.' },
  { id: 'loam', name: 'LOAM', kind: 'garden', x: 640, y: 420, r: 32,
    blurb: 'Garden world. Stranded pods wait on the meadows: rescue them, +3 CREW, for −6 FUEL of shuttle runs.',
    resource: 'RESCUE +3 CREW', detail: 'Rescue: +3 CREW, −6 FUEL. They have been waiting a long time.' },
  { id: 'hollow', name: 'HOLLOW', kind: 'derelict', x: 460, y: 320, r: 26,
    blurb: 'Derelict ring station. GENESIS CORE C is in its dead reactor room. Docking costs fuel — the tugs are gone.',
    resource: 'GENESIS CORE C', detail: 'Dock: −6 FUEL, −2 REACTOR. Core C waits in the dark.' },
  { id: 'haven', name: 'HAVEN', kind: 'home', x: 580, y: 450, r: 40,
    blurb: 'The new homeworld. Arrive with all three GENESIS CORES and the ark has a future. Arrive without them and it is just another rock.',
    resource: 'HOME — NEEDS 3 CORES', detail: 'Win: arrive with CORES 3/3. Without them the door stays shut.' },
];

export function worldById(id) {
  return WORLDS.find((w) => w.id === id) || null;
}

// Leg cost in FUEL between two chart points. Tuned so the cover dilemma
// reads exactly: WAYLIGHT→PYRA 14, WAYLIGHT→HOLLOW 16, WAYLIGHT→HAVEN 22.
export function legCost(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.round(Math.hypot(dx, dy) / 25);
}

export function chartX(cx) { return 40 + cx; }
export function chartY(cy) { return 70 + cy; }
