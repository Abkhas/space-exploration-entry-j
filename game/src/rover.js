// rover.js — one job: the surface rover. It drives on a world, reaches a
// beacon, and brings something back.
export function newRover(world) {
  return {
    world, x: 0.08, y: 0, speed: 0, collected: 0,
    sites: [{ x: 0.62, taken: false, label: world.kind === 'lava' ? 'CALDERA CORE' : world.kind === 'storm' ? 'EYE CORE' : 'CORE VAULT' }],
    grip: 1,
  };
}

// Drive the rover by dt; dir is -1, 0 or 1. Returns 'collected' when the
// rover reaches an untaken site, else null.
export function roverStep(rover, dir, dt) {
  rover.speed = dir * 0.22 * dt * 60 * rover.grip;
  rover.x = Math.max(0.03, Math.min(0.97, rover.x + rover.speed * 0.016));
  const site = rover.sites[0];
  if (!site.taken && Math.abs(rover.x - site.x) < 0.05) {
    site.taken = true;
    rover.collected += 1;
    return 'collected';
  }
  return null;
}
