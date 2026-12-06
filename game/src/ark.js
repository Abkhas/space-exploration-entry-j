// ark.js — one job: the run and its economy. Every pressure trades against
// another: fuel buys distance, hull buys risk, crew buys work, salvage buys
// everything back, and the reactor is the clock that never stops.
import { worldById, legCost } from './worlds.js';

export const REACTOR_MAX = 60;
export const FUEL_MAX = 60;

export function newRun() {
  return {
    fuel: 47, reactor: 52, hull: 82, crew: 14, salvage: 120,
    cores: 0, coreIds: [], discoveries: 0, sol: 12,
    log: [], laneFound: false, chargeBuys: 0,
    at: 'waylight', won: false, lost: false, lostWhy: '',
  };
}

export function addLog(run, text) {
  run.log.unshift({ sol: run.sol, text });
  if (run.log.length > 7) run.log.length = 7;
}

// The BRAID shortcut lane, once found, shaves 4 fuel off every leg.
export function effectiveLegCost(run, fromId, toId) {
  const base = legCost(worldById(fromId), worldById(toId));
  return Math.max(1, run.laneFound ? base - 4 : base);
}

// A jump costs fuel (the leg) and one reactor tick (time). Returns false
// when the ark cannot pay.
export function canJump(run, fromId, toId) {
  const cost = effectiveLegCost(run, fromId, toId);
  return run.fuel >= cost && run.reactor > 1;
}

export function jump(run, fromId, toId) {
  const cost = effectiveLegCost(run, fromId, toId);
  if (run.fuel < cost || run.reactor <= 1) return false;
  run.fuel -= cost;
  run.reactor -= 1;
  run.sol += 1;
  run.at = toId;
  return true;
}

// BRAID scoop: fuel for hull and reactor. The belt is not kind.
export function scoop(run) {
  if (run.hull <= 12 || run.reactor <= 2) return false;
  run.fuel = Math.min(FUEL_MAX, run.fuel + 32);
  run.hull -= 12;
  run.reactor -= 2;
  run.discoveries += 1;
  return true;
}

// GLACE drill: slow, safe fuel.
export function drill(run) {
  if (run.reactor <= 2) return false;
  run.fuel = Math.min(FUEL_MAX, run.fuel + 14);
  run.reactor -= 2;
  run.discoveries += 1;
  return true;
}

// THORN salvage: cargo for hull.
export function salvageRun(run) {
  if (run.crew < 2 || run.hull <= 8) return false;
  run.salvage += 40;
  run.hull -= 8;
  run.discoveries += 1;
  return true;
}

// LOAM rescue: fuel for crew.
export function rescue(run) {
  if (run.fuel < 6) return false;
  run.fuel -= 6;
  run.crew += 3;
  run.discoveries += 1;
  return true;
}

// Landing a core world: each core costs something different, and time.
export function landCore(run, worldId) {
  if (run.coreIds.includes(worldId)) return false;
  if (worldId === 'pyra') {
    if (run.hull <= 12 || run.reactor <= 2) return false;
    run.hull -= 12; run.reactor -= 2;
  } else if (worldId === 'squall') {
    if (run.crew < 3 || run.reactor <= 2) return false;
    run.crew -= 2; run.reactor -= 2;
  } else if (worldId === 'hollow') {
    if (run.fuel < 6 || run.reactor <= 2) return false;
    run.fuel -= 6; run.reactor -= 2;
  } else {
    return false;
  }
  run.coreIds.push(worldId);
  run.cores += 1;
  run.discoveries += 1;
  return true;
}

// WAYLIGHT trade. Reactor charge gets more expensive every time you buy it:
// the station knows you are running out of time.
export function buyFuel(run) {
  if (run.salvage < 10 || run.fuel >= FUEL_MAX) return false;
  run.salvage -= 10;
  run.fuel = Math.min(FUEL_MAX, run.fuel + 10);
  return true;
}

export function repairHull(run) {
  if (run.salvage < 15 || run.hull >= 100) return false;
  run.salvage -= 15;
  run.hull = Math.min(100, run.hull + 20);
  return true;
}

export function chargePrice(run) {
  return 20 + run.chargeBuys * 10;
}

export function buyCharge(run) {
  const price = chargePrice(run);
  if (run.salvage < price || run.reactor >= REACTOR_MAX) return false;
  run.salvage -= price;
  run.chargeBuys += 1;
  run.reactor = Math.min(REACTOR_MAX, run.reactor + 8);
  return true;
}

// HAVEN only opens with all three cores.
export function canEnterHaven(run) {
  return run.cores >= 3;
}

export function checkEnd(run) {
  if (run.won) return;
  if (run.reactor <= 0) { run.lost = true; run.lostWhy = 'The reactor went dark. The ark drifts, cold, in the Ashen Reach.'; }
  else if (run.hull <= 0) { run.lost = true; run.lostWhy = 'The hull came apart. The CINDER is a debris field now.'; }
  else if (run.crew <= 0) { run.lost = true; run.lostWhy = 'No crew left awake to fly her. The ark sleeps.'; }
  else if (run.fuel <= 0 && run.at !== 'waylight' && run.at !== 'braid' && run.at !== 'glace') {
    run.lost = true; run.lostWhy = 'Stranded: no fuel, nowhere to scoop or drill. The ark waits for a rescue that never comes.';
  }
}
