// main.js — boot, screen state machine, keyboard and mouse.
// One job: run the game. All drawing lives in render.js, all rules in ark.js,
// all discoveries in log.js. ?shot=1..4 stages a screenshot state instead
// of the loop, paints it, and sets window.__shotReady.
import { W, H, draw, SCREEN_MAP, SCREEN_SCAN, SCREEN_SURFACE, SCREEN_STATION, SCREEN_END } from './render.js';
import { newRun, addLog, canJump, jump, scoop, drill, salvageRun, rescue, landCore, buyFuel, repairHull, buyCharge, canEnterHaven, checkEnd, effectiveLegCost } from './ark.js';
import { newShip, startLeg, flyStep } from './ship.js';
import { newScan, scanStep } from './scan.js';
import { newRover, roverStep } from './rover.js';
import { scanWorld } from './log.js';
import { worldById } from './worlds.js';
import { SHOTS } from './shots.js';

const params = new URLSearchParams(location.search);
const shotNum = Number(params.get('shot') || 0);

const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');

let state;
if (shotNum && SHOTS[shotNum]) {
  state = SHOTS[shotNum]();
} else {
  const run = newRun();
  addLog(run, 'Sol 12 — Departed WAYLIGHT. The Ashen Reach is ahead, and the reactor is already counting down.');
  state = { run, ship: newShip('waylight'), screen: SCREEN_MAP, selected: null, t: 0 };
}
state.t = state.t || 0;
state.logHighlight = state.logHighlight ?? -1;

const keys = { left: false, right: false };

function screenPos(e) {
  const r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height];
}

// Click handling is done against the worlds table directly.
import { WORLDS, chartX, chartY } from './worlds.js';

function hitWorld(px, py) {
  let best = null;
  let bestD = 1e9;
  for (const w of WORLDS) {
    const d = Math.hypot(px - chartX(w.x), py - chartY(w.y));
    if (d < 52 && d < bestD) { best = w; bestD = d; }
  }
  return best;
}

function flyTo(sys) {
  const { run, ship } = state;
  if (!canJump(run, run.at, sys.id)) {
    addLog(run, `Cannot reach ${sys.name}: need ${effectiveLegCost(run, run.at, sys.id)} fuel. Refuel or scoop first.`);
    return;
  }
  const from = worldById(run.at);
  const cost = effectiveLegCost(run, run.at, sys.id);
  if (jump(run, run.at, sys.id)) {
    startLeg(ship, from, sys, cost);
    state.screen = SCREEN_MAP;
    addLog(run, `Burning for ${sys.name} (−${cost} fuel, −1 reactor).`);
    checkEnd(run);
    if (run.lost) state.screen = SCREEN_END;
  }
}

canvas.addEventListener('click', (e) => {
  const [px, py] = screenPos(e);
  if (state.screen === SCREEN_MAP) {
    const sys = hitWorld(px, py);
    if (!sys) { state.selected = null; return; }
    if (sys.kind === 'station') { state.screen = SCREEN_STATION; return; }
    if (state.selected && state.selected.id === sys.id) flyTo(sys);
    else state.selected = sys;
  }
});

function doScan() {
  const { run } = state;
  const target = state.selected || worldById(run.at);
  if (state.screen !== SCREEN_MAP) return;
  if (run.reactor <= 1) { addLog(run, 'Reactor too low to scan. Charge at WAYLIGHT.'); return; }
  const scan = newScan(target);
  state.scan = scan;
  state.screen = SCREEN_SCAN;
  scanWorld(run, target);
  state.logHighlight = 0;
}

function doLand() {
  const { run, ship } = state;
  const target = state.selected || worldById(run.at);
  if (state.screen !== SCREEN_MAP) return;
  if (!['pyra', 'squall'].includes(target.id) && target.id !== 'hollow') {
    addLog(run, `Nothing to land for on ${target.name}. Fly somewhere that matters.`);
    return;
  }
  if (run.at !== target.id) { addLog(run, `Fly to ${target.name} first — the rover cannot walk between worlds.`); return; }
  if (landCore(run, target.id)) {
    state.rover = newRover(target);
    state.screen = SCREEN_SURFACE;
    state.logHighlight = 0;
    addLog(run, `CORE SECURED on ${target.name}. ${run.cores}/3 aboard.`);
    if (run.cores >= 3) addLog(run, 'All three cores aboard. HAVEN is open — bring the ark home.');
  } else {
    addLog(run, `Cannot land on ${target.name} — check hull, crew and fuel.`);
  }
}

function doAction(key) {
  const { run } = state;
  if (key === ' ') { doScan(); return; }
  if (key === 'l' || key === 'L') { doLand(); return; }
  if (key === 'm' || key === 'M') { state.screen = SCREEN_MAP; return; }
  if (key === 'r' || key === 'R') {
    if (state.screen === SCREEN_END) {
      const fresh = newRun();
      addLog(fresh, 'Sol 12 — Departed WAYLIGHT. The Ashen Reach is ahead, and the reactor is already counting down.');
      state = { run: fresh, ship: newShip('waylight'), screen: SCREEN_MAP, selected: null, t: 0, logHighlight: -1 };
      return;
    }
    if (state.screen === SCREEN_STATION) {
      if (repairHull(run)) addLog(run, 'Hull patched +20 at WAYLIGHT. The welders earned their pay.');
      else addLog(run, 'Cannot repair: need 15 salvage, or the hull is already whole.');
    }
    return;
  }
  if (state.screen === SCREEN_STATION) {
    if (key === 'b' || key === 'B') {
      if (buyFuel(run)) addLog(run, 'Bought +10 fuel at WAYLIGHT for 10 salvage.');
      else addLog(run, 'Cannot buy fuel: need 10 salvage, or the tanks are full.');
    } else if (key === 'c' || key === 'C') {
      if (buyCharge(run)) addLog(run, 'Reactor charged +8 at WAYLIGHT. The station raised its price again.');
      else addLog(run, 'Cannot charge: check salvage, or the reactor is already full.');
    } else if (key === 's' || key === 'S') {
      if (run.salvage >= 10) { run.salvage -= 10; run.fuel = Math.min(60, run.fuel + 6); addLog(run, 'Sold 10 salvage for 6 fuel. A bad trade, but the tanks were dry.'); }
    }
    return;
  }
  if (state.screen === SCREEN_MAP) {
    const at = worldById(run.at);
    if (key === 'f' || key === 'F') {
      if (state.selected) flyTo(state.selected);
      return;
    }
    // Context actions on the world you are standing on.
    if (at.id === 'braid' && (key === 'g' || key === 'G')) {
      if (scoop(run)) { addLog(run, 'Scoop run at BRAID: +32 fuel, −12 hull, −2 reactor. The belt took its cut.'); state.logHighlight = 0; checkEnd(run); if (run.lost) state.screen = SCREEN_END; }
      else addLog(run, 'Cannot scoop: hull or reactor too low.');
    } else if (at.id === 'glace' && (key === 'g' || key === 'G')) {
      if (drill(run)) { addLog(run, 'Drill at GLACE: +14 fuel for 2 reactor of cold, slow work.'); state.logHighlight = 0; }
      else addLog(run, 'Cannot drill: reactor too low.');
    } else if (at.id === 'thorn' && (key === 'g' || key === 'G')) {
      if (salvageRun(run)) { addLog(run, 'Salvage at THORN: +40 salvage, −8 hull. The impacts keep coming.'); state.logHighlight = 0; checkEnd(run); if (run.lost) state.screen = SCREEN_END; }
      else addLog(run, 'Cannot salvage: need crew 2 and hull above 8.');
    } else if (at.id === 'loam' && (key === 'g' || key === 'G')) {
      if (rescue(run)) { addLog(run, 'Rescue at LOAM: +3 crew from the pods. They have been waiting a long time.'); state.logHighlight = 0; }
      else addLog(run, 'Cannot rescue: need 6 fuel for the shuttle.');
    } else if (at.id === 'haven' && (key === 'g' || key === 'G')) {
      if (canEnterHaven(run)) { run.won = true; state.screen = SCREEN_END; addLog(run, 'HAVEN OPENS: three cores aboard. The ark has a future.'); }
      else addLog(run, 'HAVEN is locked — it only opens for an ark carrying all three GENESIS CORES.');
    }
  }
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
  if (e.key === ' ' || e.key === 'l' || e.key === 'L' || e.key === 'm' || e.key === 'M' ||
      e.key === 'r' || e.key === 'R' || e.key === 'b' || e.key === 'B' ||
      e.key === 'c' || e.key === 'C' || e.key === 's' || e.key === 'S' ||
      e.key === 'f' || e.key === 'F' || e.key === 'g' || e.key === 'G') {
    e.preventDefault();
    doAction(e.key);
  }
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
});

let last = 0;
function frame(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
  last = ts;
  state.t += dt * 1000;
  if (state.screen === SCREEN_MAP && state.ship.to) {
    const from = worldById(state.ship.from);
    const to = worldById(state.ship.to);
    if (flyStep(state.ship, from, to, dt * 0.55)) {
      state.ship.to = null;
      state.ship.from = to.id;
    }
  }
  if (state.screen === SCREEN_SCAN && state.scan) {
    if (scanStep(state.scan, dt * 0.4) && !state.scan.doneLogged) {
      state.scan.doneLogged = true;
    }
  }
  if (state.screen === SCREEN_SURFACE && state.rover) {
    const dir = keys.left ? -1 : keys.right ? 1 : 0;
    const hit = roverStep(state.rover, dir, dt);
    if (hit === 'collected') {
      addLog(state.run, `Rover collected ${state.rover.sites[0].label} on ${state.rover.world.name}.`);
      state.logHighlight = 0;
    }
  }
  draw(ctx, state);
  requestAnimationFrame(frame);
}

if (shotNum && SHOTS[shotNum]) {
  // Screenshot mode: paint the staged state twice and signal readiness.
  draw(ctx, state);
  draw(ctx, state);
  window.__shotReady = true;
} else {
  draw(ctx, state);
  requestAnimationFrame(frame);
}
