// log.js — one job: the discovery log. Every discovery is a line the crew
// wrote, and some discoveries change the next move.
import { addLog } from './ark.js';

export { addLog };

// A scan that answers: it reveals the world, and on BRAID it finds the
// shortcut lane — every later leg through the belt costs 4 less fuel.
export function scanWorld(run, world) {
  if (run.reactor <= 1) return null;
  run.reactor -= 1;
  run.discoveries += 1;
  const lines = {
    pyra: 'Scan PYRA: caldera heat 1,400 K. Core A signature, deep in the lava tubes.',
    squall: 'Scan SQUALL: eye wall winds 900 kph. Core B signature, dead centre of the storm.',
    braid: 'Scan BRAID: scoop lane mapped — ring gap at 42°. Legs through the belt now cost 4 less fuel.',
    glace: 'Scan GLACE: ice shelf 2 km thick. Drill site marked, fuel ice confirmed.',
    thorn: 'Scan THORN: wreck field, 40 salvage. Hull plating will take hits.',
    loam: 'Scan LOAM: three pods on the meadow, beacons still warm. Crew waiting.',
    hollow: 'Scan HOLLOW: dead ring station. Core C signature in the reactor room. Docking will cost fuel.',
    haven: 'Scan HAVEN: blue marble, green continents. Home — if we bring the cores.',
    waylight: 'Scan WAYLIGHT: trade board up. Salvage buys fuel, hull, reactor charge.',
  };
  const text = lines[world.id] || `Scan ${world.name}: nothing new.`;
  addLog(run, text);
  if (world.id === 'braid' && !run.laneFound) {
    run.laneFound = true;
    addLog(run, 'Shortcut lane found: BRAID gap. Every leg now costs 4 less fuel.');
  }
  return text;
}
