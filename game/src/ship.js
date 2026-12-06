// ship.js — one job: the ship in flight. Thrust you can see, drift you can
// feel, a leg that costs fuel and time.
import { worldById } from './worlds.js';

export function newShip(atId) {
  const home = worldById(atId);
  return {
    from: atId, to: null, progress: 0, legCost: 0,
    x: home ? 40 + home.x : 0, y: home ? 70 + home.y : 0,
    angle: 0, thrusting: false, driftX: 0, driftY: 0,
    thrust: 62,
  };
}

// Begin a leg. The ship flies from its current world to the target; the
// caller has already paid the leg cost through jump().
export function startLeg(ship, from, to, cost) {
  ship.from = from.id;
  ship.to = to.id;
  ship.progress = 0;
  ship.legCost = cost;
  ship.x = 40 + from.x;
  ship.y = 70 + from.y;
  ship.angle = Math.atan2((70 + to.y) - ship.y, (40 + to.x) - ship.x);
  ship.thrusting = true;
  ship.driftX = (Math.random() - 0.5) * 2;
  ship.driftY = (Math.random() - 0.5) * 2;
  return true;
}

// Advance the flight by dt (0..1 of the leg). Returns true when arrived.
export function flyStep(ship, from, to, dt) {
  ship.progress += dt;
  const tx = 40 + to.x;
  const ty = 70 + to.y;
  const fx = 40 + from.x;
  const fy = 70 + from.y;
  const p = Math.min(1, ship.progress);
  // Ease out, with a little drift wobble so the flight reads as moving.
  const e = 1 - (1 - p) * (1 - p);
  ship.x = fx + (tx - fx) * e + ship.driftX * Math.sin(p * 9) * 3;
  ship.y = fy + (ty - fy) * e + ship.driftY * Math.cos(p * 7) * 3;
  ship.angle = Math.atan2(ty - ship.y, tx - ship.x);
  ship.thrusting = p < 0.95;
  return p >= 1;
}
