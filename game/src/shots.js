// shots.js — the four screenshot states. One job: put the game in an exact,
// repeatable frame for the maker's screenshots. Every shot is a different
// system, and the cover carries the one-budget dilemma where the judge reads it.
import { newRun, addLog, jump, scoop, landCore } from './ark.js';
import { newShip } from './ship.js';
import { newScan } from './scan.js';
import { newRover } from './rover.js';
import { scanWorld } from './log.js';
import { worldById } from './worlds.js';

// Shared opening: the crew has already charted GLACE and LOAM, the log and
// the economy read as a game in progress, not an empty start.
function warmedRun() {
  const run = newRun();
  run.fuel = 47;
  run.reactor = 52;
  run.hull = 82;
  run.crew = 14;
  run.salvage = 120;
  run.discoveries = 2;
  addLog(run, 'Sol 12 — Departed WAYLIGHT. The Ashen Reach is ahead, and the reactor is already counting down.');
  addLog(run, 'Scan GLACE: ice shelf 2 km thick. Drill site marked, fuel ice confirmed.');
  addLog(run, 'Scan LOAM: three pods on the meadow, beacons still warm. Crew waiting.');
  return run;
}

// 01 — cover: the chart, the CINDER mid-leg with thrust, three named
// planets, the resource figures, the log, and the dilemma strip:
// PYRA 14 + HOLLOW 16 + HAVEN 22 = 52 > FUEL 47.
export function shotCover() {
  const run = warmedRun();
  const ship = newShip('waylight');
  const pyra = worldById('pyra');
  ship.from = 'waylight';
  ship.to = 'pyra';
  ship.progress = 0.55;
  ship.x = 330;
  ship.y = 250;
  ship.angle = Math.atan2((70 + pyra.y) - 250, (40 + pyra.x) - 330);
  ship.thrusting = true;
  ship.thrust = 62;
  ship.driftX = 0;
  ship.driftY = 5;
  return { run, ship, screen: 'map', selected: pyra, t: 900 };
}

// 02 — scooping BRAID: the ringed giant, the sweep ring half-drawn, the
// trade-off in the readout (fuel for hull and reactor).
export function shotScan() {
  const run = warmedRun();
  run.fuel = 23;
  run.hull = 70;
  const ship = newShip('braid');
  const braid = worldById('braid');
  const scan = newScan(braid);
  scan.progress = 1;
  scan.sweep = 4.2;
  scan.done = true;
  scanWorld(run, braid);
  return { run, ship, screen: 'scan', scan, logHighlight: 0, t: 1400 };
}

// 03 — landed on PYRA: the rover at the caldera beacon, the core collected,
// the fresh log line popping, the heat cost visible in the HUD.
export function shotSurface() {
  const run = warmedRun();
  run.hull = 70;
  run.reactor = 50;
  const ship = newShip('pyra');
  const pyra = worldById('pyra');
  const rover = newRover(pyra);
  rover.x = 0.60;
  rover.sites[0].taken = true;
  rover.collected = 1;
  landCore(run, 'pyra');
  addLog(run, 'CORE A SECURED on PYRA — caldera heat cost 12 hull. One down, two to go.');
  return { run, ship, screen: 'surface', rover, logHighlight: 0, t: 2000 };
}

// 04 — mission complete: HAVEN open, three cores aboard, the ark arrived.
export function shotEnd() {
  const run = warmedRun();
  run.cores = 3;
  run.coreIds = ['pyra', 'squall', 'hollow'];
  run.fuel = 9;
  run.reactor = 11;
  run.hull = 58;
  run.crew = 15;
  run.salvage = 40;
  run.discoveries = 9;
  run.sol = 19;
  run.won = true;
  run.at = 'haven';
  addLog(run, 'HAVEN OPENS: three cores aboard. The ark has a future. 240 souls wake up.');
  const ship = newShip('haven');
  return { run, ship, screen: 'end', logHighlight: 0, t: 2600 };
}

export const SHOTS = { 1: shotCover, 2: shotScan, 3: shotSurface, 4: shotEnd };
