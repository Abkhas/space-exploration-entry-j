// scan.js — one job: the scan sweep. A ring closes on the world and the
// world answers with what it hides.
export function newScan(world) {
  return { world, progress: 0, sweep: 0, done: false, answer: '' };
}

// Advance the sweep by dt (0..1). Returns true when the scan completes.
export function scanStep(scan, dt) {
  if (scan.done) return true;
  scan.progress += dt;
  scan.sweep = (scan.sweep + dt * 2.4) % (Math.PI * 2);
  if (scan.progress >= 1) {
    scan.progress = 1;
    scan.done = true;
    return true;
  }
  return false;
}
