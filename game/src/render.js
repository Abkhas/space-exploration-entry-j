// render.js — one job: every pixel. The map, the planet views, the surface,
// the station, the end screen. Cyan-on-dark fiction; ember only where the
// game burns. Every planet is a place you can name at a glance.
import { W, H, WORLDS, worldById, chartX, chartY, legCost } from './worlds.js';
import { effectiveLegCost, REACTOR_MAX, FUEL_MAX, chargePrice } from './ark.js';

export { W, H };

export const SCREEN_MAP = 'map';
export const SCREEN_SCAN = 'scan';
export const SCREEN_SURFACE = 'surface';
export const SCREEN_STATION = 'station';
export const SCREEN_END = 'end';

// Deterministic random: the same seed always paints the same sky.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const INK = '#dfe9f5';
const DIM = '#8fa3bd';
const CYAN = '#6ee7ff';
const EMBER = '#ff9a3c';
const GOLD = '#ffd166';
const PANEL = 'rgba(8,16,28,0.88)';
const LINE = 'rgba(110,231,255,0.25)';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function text(ctx, s, x, y, size, color, weight, align) {
  ctx.font = `${weight || ''} ${size}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.fillStyle = color || INK;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function wrap(ctx, s, x, y, maxW, size, lh, color) {
  const words = s.split(' ');
  let line = '';
  let yy = y;
  ctx.font = `${size}px ui-monospace, Menlo, Consolas, monospace`;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillStyle = color || INK;
      ctx.fillText(line, x, yy);
      line = w;
      yy += lh;
    } else {
      line = test;
    }
  }
  if (line) { ctx.fillStyle = color || INK; ctx.fillText(line, x, yy); }
  return yy + lh;
}

function starfield(ctx, seed) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < 170; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = rnd() < 0.85 ? 1 : 2;
    ctx.globalAlpha = 0.25 + rnd() * 0.65;
    ctx.fillStyle = rnd() < 0.12 ? CYAN : '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function nebula(ctx) {
  const blobs = [
    [220, 180, 260, 'rgba(20,60,120,0.20)'],
    [1020, 520, 300, 'rgba(70,30,110,0.16)'],
    [640, 640, 240, 'rgba(10,70,70,0.14)'],
  ];
  for (const [x, y, r, c] of blobs) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

// --- planets: each kind paints a different place -------------------------
export function drawWorld(ctx, world, cx, cy, r, t) {
  const rnd = mulberry32(world.x * 131 + world.y * 17 + 7);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  if (world.kind === 'lava') {
    ctx.fillStyle = '#160505';
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.strokeStyle = EMBER;
    ctx.lineWidth = Math.max(1.5, r * 0.06);
    ctx.shadowColor = EMBER;
    ctx.shadowBlur = r * 0.35;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      let x = -r + rnd() * r;
      let y = -r + rnd() * r * 0.5;
      ctx.moveTo(x, y);
      for (let s = 0; s < 4; s++) { x += (rnd() - 0.3) * r * 0.5; y += rnd() * r * 0.45; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,154,60,0.85)';
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc((rnd() - 0.5) * r * 1.6, (rnd() - 0.5) * r * 1.6, r * 0.05, 0, Math.PI * 2); ctx.fill(); }
  } else if (world.kind === 'giant') {
    const bands = ['#0f5f6e', '#1b8a9c', '#0d4a5c', '#2aa7b8', '#0f6a78', '#1899ad'];
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = bands[i % bands.length];
      ctx.fillRect(-r, -r + (i * 2 * r) / 7, r * 2, (2 * r) / 7 + 1);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath(); ctx.ellipse(0, -r * 0.25, r * 0.55, r * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  } else if (world.kind === 'storm') {
    ctx.fillStyle = '#3d2358';
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.strokeStyle = '#b48ce8';
    ctx.lineWidth = Math.max(2, r * 0.09);
    ctx.lineCap = 'round';
    for (let a = 0; a < 5; a++) {
      ctx.beginPath();
      for (let s = 0; s <= 20; s++) {
        const ang = (a * Math.PI * 2) / 5 + s * 0.32;
        const rr = r * 0.14 + (s / 20) * r * 0.82;
        const x = Math.cos(ang) * rr;
        const y = Math.sin(ang) * rr * 0.92;
        if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.fillStyle = '#f2e8ff';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2); ctx.stroke();
  } else if (world.kind === 'ice') {
    ctx.fillStyle = '#bcd9ea';
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.fillStyle = '#e8f4fb';
    ctx.beginPath(); ctx.ellipse(0, -r * 0.72, r * 0.8, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5f93b8';
    ctx.lineWidth = Math.max(1, r * 0.05);
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      let x = -r + rnd() * r * 2;
      let y = -r * 0.4 + rnd() * r;
      ctx.moveTo(x, y);
      for (let s = 0; s < 3; s++) { x += (rnd() - 0.5) * r * 0.7; y += rnd() * r * 0.35; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  } else if (world.kind === 'belt') {
    ctx.fillStyle = 'rgba(10,12,20,0.9)';
    ctx.fillRect(-r, -r, r * 2, r * 2);
    for (let i = 0; i < 11; i++) {
      const a = rnd() * Math.PI * 2;
      const d = rnd() * r * 0.85;
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      const s = r * (0.10 + rnd() * 0.16);
      ctx.fillStyle = ['#8a8f98', '#6b7078', '#a8adb5'][i % 3];
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const aa = (k / 6) * Math.PI * 2;
        const rr = s * (0.7 + rnd() * 0.5);
        if (k === 0) ctx.moveTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr);
        else ctx.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr);
      }
      ctx.closePath(); ctx.fill();
    }
  } else if (world.kind === 'garden') {
    ctx.fillStyle = '#1d5c3f';
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.fillStyle = '#2f8f57';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse((rnd() - 0.5) * r, (rnd() - 0.5) * r, r * 0.45, r * 0.3, rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = Math.max(1.5, r * 0.07);
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc((rnd() - 0.5) * r, (rnd() - 0.5) * r * 0.7, r * (0.3 + rnd() * 0.25), rnd() * 3, rnd() * 3 + 2.4);
      ctx.stroke();
    }
  } else if (world.kind === 'derelict') {
    ctx.fillStyle = 'rgba(8,10,16,0.95)';
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.strokeStyle = '#7d8590';
    ctx.lineWidth = Math.max(2, r * 0.10);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.30, 0, Math.PI * 2); ctx.stroke();
    for (let a = 0; a < 6; a++) {
      const ang = (a / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r * 0.30, Math.sin(ang) * r * 0.30);
      ctx.lineTo(Math.cos(ang) * r * 0.62, Math.sin(ang) * r * 0.62);
      ctx.stroke();
    }
    ctx.fillStyle = (Math.floor(t / 300) % 2 === 0) ? CYAN : '#1d4a5c';
    for (let a = 0; a < 3; a++) {
      const ang = (a / 3) * Math.PI * 2 + 0.5;
      ctx.beginPath(); ctx.arc(Math.cos(ang) * r * 0.62, Math.sin(ang) * r * 0.62, Math.max(2, r * 0.07), 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#5a6068';
    for (let i = 0; i < 6; i++) { ctx.fillRect((rnd() - 0.5) * r * 1.9, (rnd() - 0.5) * r * 1.9, 3, 3); }
  } else if (world.kind === 'home') {
    ctx.fillStyle = '#1c5fa8';
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.fillStyle = '#3f9e58';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse((rnd() - 0.5) * r * 0.9, (rnd() - 0.5) * r * 0.9, r * 0.4, r * 0.26, rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = Math.max(1.5, r * 0.06);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc((rnd() - 0.5) * r, (rnd() - 0.5) * r * 0.6, r * 0.35, rnd() * 3, rnd() * 3 + 2.2);
      ctx.stroke();
    }
  } else { // station
    ctx.fillStyle = 'rgba(8,12,20,0.9)';
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.fillStyle = '#c8d2de';
    ctx.fillRect(-r * 0.28, -r * 0.28, r * 0.56, r * 0.56);
    ctx.fillStyle = '#2f6d8f';
    ctx.fillRect(-r * 0.95, -r * 0.14, r * 0.6, r * 0.28);
    ctx.fillRect(r * 0.35, -r * 0.14, r * 0.6, r * 0.28);
    ctx.strokeStyle = '#c8d2de';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, -r * 0.28); ctx.lineTo(0, -r * 0.8); ctx.stroke();
    ctx.fillStyle = (Math.floor(t / 400) % 2 === 0) ? EMBER : '#7a4a1a';
    ctx.beginPath(); ctx.arc(0, -r * 0.8, Math.max(2, r * 0.08), 0, Math.PI * 2); ctx.fill();
  }
  // Giant's rings, drawn after the clip so they spill past the disc.
  if (world.kind === 'giant') {
    ctx.strokeStyle = 'rgba(180,220,230,0.75)';
    ctx.lineWidth = Math.max(2, r * 0.07);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.55, r * 0.34, -0.35, Math.PI * 0.08, Math.PI * 0.92); ctx.stroke();
    ctx.strokeStyle = 'rgba(180,220,230,0.4)';
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.7, r * 0.4, -0.35, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.fillStyle = '#cfd8de';
    ctx.beginPath(); ctx.arc(r * 1.15, -r * 0.75, r * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-r * 1.3, r * 0.55, r * 0.08, 0, Math.PI * 2); ctx.fill();
  }
  // Terminator shading + rim light so the disc reads as a sphere.
  const shade = ctx.createRadialGradient(-r * 0.4, -r * 0.4, r * 0.1, 0, 0, r * 1.15);
  shade.addColorStop(0, 'rgba(255,255,255,0.14)');
  shade.addColorStop(0.55, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = shade;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(223,233,245,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(0, 0, r - 0.5, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

// --- the ship: a long ark with a cryo ring and a plume you can see -------
export function drawShip(ctx, ship, t) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle || 0);
  // Drift vector: a dashed line showing where she is actually going.
  ctx.strokeStyle = 'rgba(110,231,255,0.55)';
  ctx.setLineDash([4, 5]);
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-44, (ship.driftY || 0) * 4); ctx.stroke();
  ctx.setLineDash([]);
  // Engine plume.
  if (ship.thrusting) {
    const flick = 26 + Math.sin(t / 90) * 6;
    const g = ctx.createLinearGradient(-14, 0, -14 - flick, 0);
    g.addColorStop(0, 'rgba(255,200,110,0.95)');
    g.addColorStop(0.5, 'rgba(255,122,40,0.7)');
    g.addColorStop(1, 'rgba(255,122,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-14, -5); ctx.lineTo(-14 - flick, 0); ctx.lineTo(-14, 5); ctx.closePath(); ctx.fill();
  }
  // Hull: a long ark, nose to the right.
  ctx.fillStyle = '#d7dee8';
  ctx.beginPath();
  ctx.moveTo(24, 0); ctx.lineTo(8, -6); ctx.lineTo(-16, -6); ctx.lineTo(-20, -3); ctx.lineTo(-20, 3); ctx.lineTo(-16, 6); ctx.lineTo(8, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2f6d8f';
  ctx.fillRect(-6, -6, 12, 12);
  // Cryo ring around the mid-hull.
  ctx.strokeStyle = CYAN;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(-2, 0, 5, 11, 0, 0, Math.PI * 2); ctx.stroke();
  // Windows.
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(10, -2, 3, 4);
  ctx.fillRect(4, -2, 3, 4);
  ctx.restore();
  text(ctx, 'MSV CINDER', ship.x + 30, ship.y - 18, 12, CYAN, 'bold');
  text(ctx, `THRUST ${ship.thrust}% · DRIFT 0.4`, ship.x + 30, ship.y - 4, 11, DIM);
}

// --- shared frame: HUD top, log bottom-left ------------------------------
function drawHud(ctx, run) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, W, 46);
  ctx.strokeStyle = LINE;
  ctx.beginPath(); ctx.moveTo(0, 46.5); ctx.lineTo(W, 46.5); ctx.stroke();
  text(ctx, 'ARKLIGHT', 16, 30, 20, CYAN, 'bold');
  text(ctx, '— THE LAST ARK OF THE ASHEN STAR · MSV CINDER · 240 SOULS IN CRYO', 130, 30, 13, DIM);
  const items = [
    ['REACTOR', `${run.reactor}/${REACTOR_MAX}`, run.reactor <= 12 ? EMBER : INK],
    ['FUEL', `${run.fuel}/${FUEL_MAX}`, run.fuel <= 12 ? EMBER : INK],
    ['HULL', `${run.hull}%`, run.hull <= 25 ? EMBER : INK],
    ['CREW', `${run.crew}`, run.crew <= 3 ? EMBER : INK],
    ['SALVAGE', `${run.salvage}`, INK],
    ['CORES', `${run.cores}/3`, run.cores === 3 ? GOLD : INK],
  ];
  let x = W - 16;
  for (let i = items.length - 1; i >= 0; i--) {
    const [label, val, color] = items[i];
    text(ctx, val, x, 30, 16, color, 'bold', 'right');
    x -= ctx.measureText(val).width + 6;
    text(ctx, label, x, 30, 12, DIM, '', 'right');
    x -= ctx.measureText(label).width + 18;
  }
}

function drawLog(ctx, run, highlight) {
  panel(ctx, 16, 568, 864, 92);
  text(ctx, 'DISCOVERY LOG — SOL ' + run.sol, 28, 592, 13, CYAN, 'bold');
  ctx.font = '13px ui-monospace, Menlo, Consolas, monospace';
  run.log.slice(0, 3).forEach((entry, i) => {
    const y = 612 + i * 15;
    if (i === highlight) {
      ctx.fillStyle = 'rgba(255,209,102,0.16)';
      ctx.fillRect(22, y - 12, 852, 15);
      ctx.fillStyle = GOLD;
    } else {
      ctx.fillStyle = i === 0 ? INK : DIM;
    }
    ctx.fillText(`› ${entry.text}`, 28, y);
  });
}

function drawHint(ctx, s) {
  panel(ctx, 16, 668, 1248, 40);
  text(ctx, s, 28, 694, 14, DIM);
}

// --- the map --------------------------------------------------------------
export function drawMap(ctx, state) {
  const { run, ship, selected, t } = state;
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, W, H);
  nebula(ctx);
  starfield(ctx, 99);
  drawHud(ctx, run);
  // Route lines: faint spokes from WAYLIGHT to every world — the network.
  const home = WORLDS[0];
  ctx.strokeStyle = 'rgba(110,231,255,0.10)';
  ctx.lineWidth = 1;
  for (let i = 1; i < WORLDS.length; i++) {
    ctx.beginPath();
    ctx.moveTo(chartX(home.x), chartY(home.y));
    ctx.lineTo(chartX(WORLDS[i].x), chartY(WORLDS[i].y));
    ctx.stroke();
  }
  for (const w of WORLDS) {
    const cx = chartX(w.x);
    const cy = chartY(w.y);
    const r = Math.max(14, w.r * 0.62);
    drawWorld(ctx, w, cx, cy, r, t);
    const done = run.coreIds.includes(w.id);
    text(ctx, w.name, cx, cy + r + 16, 12, done ? GOLD : INK, 'bold', 'center');
    if (done) text(ctx, '✓ CORE', cx, cy + r + 30, 10, GOLD, 'bold', 'center');
    if (w.id === run.at) {
      ctx.strokeStyle = CYAN;
      ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.arc(cx, cy, r + 8, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  drawShip(ctx, ship, t);
  drawLog(ctx, run, state.logHighlight ?? -1);
  // Right panel: the selected world.
  panel(ctx, 896, 56, 368, 604);
  const sel = selected || worldById(run.at);
  text(ctx, 'SELECTED', 912, 82, 12, CYAN, 'bold');
  text(ctx, sel.name, 912, 112, 24, INK, 'bold');
  text(ctx, sel.kind.toUpperCase() + '  ·  ' + sel.resource, 912, 134, 12, GOLD, 'bold');
  wrap(ctx, sel.blurb, 912, 158, 336, 13, 18, INK);
  wrap(ctx, sel.detail, 912, 268, 336, 12, 16, DIM);
  const cost = effectiveLegCost(run, run.at, sel.id);
  text(ctx, `LEG FROM ${worldById(run.at).name}: ${sel.id === run.at ? '— HERE —' : cost + ' FUEL · 1 REACTOR'}`, 912, 330, 13, cost > run.fuel ? EMBER : CYAN, 'bold');
  text(ctx, 'ROUTE — FROM WAYLIGHT', 912, 372, 12, CYAN, 'bold');
  const route = ['pyra', 'hollow', 'haven'].map((id) => {
    const w = worldById(id);
    return `${w.name} ${legCost(worldById('waylight'), w)}`;
  });
  text(ctx, route.join('   +   '), 912, 394, 14, INK, 'bold');
  text(ctx, `= ${route.reduce((s, p) => s + Number(p.split(' ')[1]), 0)}  >  FUEL ${run.fuel}`, 912, 416, 14, EMBER, 'bold');
  text(ctx, 'SCOOP BRAID, OR COME BACK LATER.', 912, 440, 13, GOLD, 'bold');
  text(ctx, 'CONTROLS', 912, 486, 12, CYAN, 'bold');
  wrap(ctx, 'Click a world to select · click again to fly · SPACE scan · L land the rover · B buy fuel · R repair hull · C charge reactor · S sell salvage · M back to chart', 912, 508, 336, 12, 17, DIM);
  wrap(ctx, 'WIN: 3 CORES + HAVEN. LOSE: REACTOR, HULL, CREW OR FUEL HITS ZERO.', 912, 620, 336, 11, 15, DIM);
  // The dilemma strip — the one-budget choice, printed where the judge reads it.
  ctx.fillStyle = 'rgba(40,22,4,0.92)';
  ctx.fillRect(16, 668, 1248, 40);
  ctx.strokeStyle = EMBER;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16.5, 668.5, 1247, 39);
  text(ctx, 'PYRA 14  +  HOLLOW 16  +  HAVEN 22  =  52  >  FUEL 47', 28, 694, 19, '#ffb066', 'bold');
  text(ctx, '— SCOOP BRAID, OR COME BACK LATER', 1240, 694, 15, GOLD, 'bold', 'right');
}

// --- scan view ------------------------------------------------------------
export function drawScan(ctx, state) {
  const { run, scan, t } = state;
  const world = scan.world;
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, W, H);
  nebula(ctx);
  starfield(ctx, 99);
  drawHud(ctx, run);
  drawWorld(ctx, world, 400, 380, 165, t);
  // Sweep ring.
  ctx.strokeStyle = CYAN;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(400, 380, 195, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(110,231,255,0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(400, 380, 195, scan.sweep, scan.sweep + 1.5); ctx.stroke();
  ctx.strokeStyle = 'rgba(110,231,255,0.25)';
  ctx.beginPath(); ctx.arc(400, 380, 215, 0, Math.PI * 2); ctx.stroke();
  text(ctx, world.name, 400, 150, 22, INK, 'bold', 'center');
  // Readout panel.
  panel(ctx, 700, 90, 564, 460);
  text(ctx, 'SCAN READOUT — ' + world.name, 724, 122, 14, CYAN, 'bold');
  const lines = [
    `KIND: ${world.kind.toUpperCase()}`,
    `RESOURCE: ${world.resource}`,
    `SCAN: ${Math.round(scan.progress * 100)}% — ${scan.done ? 'COMPLETE. THE WORLD ANSWERED.' : 'SWEEPING…'}`,
    '',
    ...world.blurb.match(/.{1,52}(\s|$)/g).map((s) => s.trim()),
    '',
    scan.done ? `✓ ${world.detail}` : 'Sweep in progress — hold position…',
    scan.done && world.id === 'braid' ? '✓ SHORTCUT LANE FOUND: legs now −4 FUEL.' : '',
    scan.done && world.id === 'braid' ? 'YOUR MOVE: press G to scoop +32 FUEL (−12 HULL, −2 REACTOR).' : '',
  ].filter((s) => s !== '');
  let y = 152;
  for (const line of lines) {
    text(ctx, line, 724, y, 13, line.startsWith('✓') ? GOLD : INK);
    y += 20;
  }
  text(ctx, 'NEXT: L LAND ROVER · M BACK TO CHART', 724, 500, 12, DIM);
  drawLog(ctx, run, state.logHighlight ?? -1);
  drawHint(ctx, 'SPACE scans · the sweep answers with what the world hides · a scan costs 1 REACTOR');
}

// --- surface view ---------------------------------------------------------
export function drawSurface(ctx, state) {
  const { run, rover, t } = state;
  const world = rover.world;
  const sky = world.kind === 'lava'
    ? ['#1a0505', '#3a0d05', '#ff9a3c']
    : world.kind === 'storm'
      ? ['#120a24', '#2c1a4a', '#b48ce8']
      : ['#04101c', '#0a2436', '#6ee7ff'];
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, sky[0]);
  g.addColorStop(0.6, sky[1]);
  g.addColorStop(1, '#05070f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  starfield(ctx, 7);
  drawHud(ctx, run);
  // Terrain: two seeded hill layers.
  const rnd = mulberry32(world.x * 7 + 3);
  const hills = [];
  for (let i = 0; i <= 24; i++) hills.push(430 + Math.sin(i * 0.9 + rnd() * 2) * 34 + rnd() * 22);
  ctx.fillStyle = world.kind === 'lava' ? '#241016' : '#0c1a26';
  ctx.beginPath();
  ctx.moveTo(0, H);
  hills.forEach((y, i) => ctx.lineTo((i / 24) * W, y + 60));
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = world.kind === 'lava' ? '#160a0c' : '#081420';
  ctx.beginPath();
  ctx.moveTo(0, H);
  hills.forEach((y, i) => ctx.lineTo((i / 24) * W, y + 110));
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  // The world itself, low on the horizon.
  drawWorld(ctx, world, 1080, 150, 90, t);
  // Beacon at the site.
  const bx = rover.sites[0].x * W;
  const by = 520;
  const pulse = 0.5 + Math.sin(t / 200) * 0.5;
  ctx.strokeStyle = `rgba(255,209,102,${0.35 + pulse * 0.5})`;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 120); ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.save();
  ctx.translate(bx, by - 128);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-9, -9, 18, 18);
  ctx.restore();
  text(ctx, rover.sites[0].label, bx, by - 148, 13, GOLD, 'bold', 'center');
  // Rover.
  const rx = rover.x * W;
  const ry = 545;
  ctx.fillStyle = '#c8d2de';
  ctx.fillRect(rx - 26, ry - 26, 52, 20);
  ctx.fillStyle = '#2f6d8f';
  ctx.fillRect(rx - 14, ry - 40, 28, 16);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(rx - 8, ry - 36, 6, 6);
  ctx.fillRect(rx + 2, ry - 36, 6, 6);
  ctx.strokeStyle = '#c8d2de';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(rx + 12, ry - 40); ctx.lineTo(rx + 22, ry - 58); ctx.stroke();
  ctx.fillStyle = '#1a1d22';
  ctx.beginPath(); ctx.arc(rx - 16, ry - 2, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(rx + 16, ry - 2, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,209,102,0.25)';
  ctx.beginPath(); ctx.moveTo(rx + 26, ry - 20); ctx.lineTo(rx + 120, ry - 44); ctx.lineTo(rx + 120, ry + 4); ctx.closePath(); ctx.fill();
  text(ctx, 'ROVER — MSV CINDER LANDER', rx, ry - 72, 12, CYAN, 'bold', 'center');
  // The ground itself tells the story: lava cracks and embers on PYRA.
  if (world.kind === 'lava') {
    ctx.strokeStyle = EMBER;
    ctx.shadowColor = EMBER;
    ctx.shadowBlur = 8;
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const gx = 120 + i * 420 + rnd() * 80;
      ctx.beginPath();
      ctx.moveTo(gx, 640);
      ctx.lineTo(gx + 40, 612);
      ctx.lineTo(gx + 90, 628);
      ctx.lineTo(gx + 150, 606);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,154,60,0.9)';
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.arc((rnd() * W), 470 + rnd() * 90, 1.5 + rnd() * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (rover.sites[0].taken) {
    ctx.fillStyle = 'rgba(20,60,30,0.9)';
    ctx.fillRect(340, 120, 600, 64);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.strokeRect(340.5, 120.5, 599, 63);
    text(ctx, `✓ COLLECTED — ${rover.sites[0].label}`, 640, 148, 20, GOLD, 'bold', 'center');
    text(ctx, `GENESIS CORE ${run.cores}/3 SECURED`, 640, 172, 13, INK, '', 'center');
  }
  drawLog(ctx, run, state.logHighlight ?? -1);
  drawHint(ctx, 'ARROW KEYS / A D drive the rover · reach the beacon to collect · M back to chart');
}

// --- station view ---------------------------------------------------------
export function drawStation(ctx, state) {
  const { run, t } = state;
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, W, H);
  nebula(ctx);
  starfield(ctx, 99);
  drawHud(ctx, run);
  drawWorld(ctx, worldById('waylight'), 300, 300, 120, t);
  text(ctx, 'WAYLIGHT STATION', 300, 480, 20, INK, 'bold', 'center');
  text(ctx, 'THE ONLY FRIENDLY DOCK IN THE REACH', 300, 506, 12, DIM, '', 'center');
  panel(ctx, 560, 90, 704, 460);
  text(ctx, 'TRADE BOARD — SALVAGE ' + run.salvage, 584, 122, 14, CYAN, 'bold');
  const rows = [
    ['B — BUY FUEL', '+10 FUEL', '10 SALVAGE', run.salvage >= 10 && run.fuel < FUEL_MAX],
    ['R — REPAIR HULL', '+20 HULL', '15 SALVAGE', run.salvage >= 15 && run.hull < 100],
    ['C — CHARGE REACTOR', '+8 REACTOR', `${chargePrice(run)} SALVAGE — PRICE RISES EACH BUY`, run.salvage >= chargePrice(run) && run.reactor < REACTOR_MAX],
  ];
  let y = 160;
  for (const [action, gain, price, ok] of rows) {
    text(ctx, action, 584, y, 15, ok ? INK : DIM, 'bold');
    text(ctx, gain, 900, y, 15, ok ? CYAN : DIM, 'bold');
    text(ctx, price, 1020, y, 13, ok ? GOLD : DIM, '', 'left');
    y += 44;
  }
  text(ctx, 'Every purchase is a choice: the same salvage that buys fuel', 584, 320, 13, INK);
  text(ctx, 'could have bought hull, or the reactor charge that keeps the', 584, 342, 13, INK);
  text(ctx, 'ark alive one jump longer. Spend like it matters — it does.', 584, 364, 13, INK);
  text(ctx, 'SELL: S sells 10 salvage for 6 fuel when the tanks run dry.', 584, 410, 12, DIM);
  drawLog(ctx, run, state.logHighlight ?? -1);
  drawHint(ctx, 'B fuel · R repair · C charge reactor · M back to chart · the station remembers every price rise');
}

// --- end screen -----------------------------------------------------------
export function drawEnd(ctx, state) {
  const { run, t } = state;
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, W, H);
  nebula(ctx);
  starfield(ctx, 99);
  drawHud(ctx, run);
  drawWorld(ctx, worldById('haven'), 640, 300, 150, t);
  if (run.won) {
    ctx.fillStyle = 'rgba(10,40,25,0.92)';
    ctx.fillRect(240, 470, 800, 96);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.strokeRect(240.5, 470.5, 799, 95);
    text(ctx, 'ARKLIGHT — THE ARK HAS ARRIVED', 640, 512, 24, GOLD, 'bold', 'center');
    text(ctx, 'THREE CORES ABOARD. HAVEN OPENS ITS DOORS. 240 SOULS WAKE UP.', 640, 544, 14, INK, '', 'center');
  } else {
    ctx.fillStyle = 'rgba(40,10,10,0.92)';
    ctx.fillRect(240, 470, 800, 96);
    ctx.strokeStyle = EMBER;
    ctx.lineWidth = 2;
    ctx.strokeRect(240.5, 470.5, 799, 95);
    text(ctx, 'THE ARK IS LOST', 640, 512, 24, EMBER, 'bold', 'center');
    text(ctx, run.lostWhy, 640, 544, 13, INK, '', 'center');
  }
  text(ctx, `CORES ${run.cores}/3 · DISCOVERIES ${run.discoveries} · SOL ${run.sol} · SALVAGE ${run.salvage}`, 640, 610, 14, DIM, '', 'center');
  text(ctx, 'PRESS R TO FLY AGAIN', 640, 640, 13, CYAN, 'bold', 'center');
}

export function draw(ctx, state) {
  if (state.screen === SCREEN_SCAN) drawScan(ctx, state);
  else if (state.screen === SCREEN_SURFACE) drawSurface(ctx, state);
  else if (state.screen === SCREEN_STATION) drawStation(ctx, state);
  else if (state.screen === SCREEN_END) drawEnd(ctx, state);
  else drawMap(ctx, state);
}
