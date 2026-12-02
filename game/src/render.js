// render.ts (JS): everything drawn on the canvas — the garden, the plants at every
// stage, the bees and their flight paths, and Mira the gardener with her watering
// can. All vector drawing: no images, no network, nothing to load.

import { ALL_VARIETIES, GARDEN, PALETTE, STAGES } from './config.js';
import { isFlowering, plotIndex, stageOf } from './beds.js';
import { seasonOf } from './season-clock.js';

// ---- layout: one place for every rectangle the HUD also needs ----------------
export const LAYOUT = {
  header: { x: 0, y: 0, w: 1280, h: 64 },
  garden: { x: 24, y: 76, w: 792, h: 524 },
  seeds: { x: 840, y: 76, w: 416, h: 192 },
  harvest: { x: 840, y: 280, w: 416, h: 116 },
  herbarium: { x: 840, y: 408, w: 416, h: 192 },
  calendar: { x: 24, y: 612, w: 856, h: 176 },
  gardener: { x: 896, y: 612, w: 360, h: 176 },
};

function plotRect(index) {
  const g = LAYOUT.garden;
  const pad = 20;
  const gap = 14;
  const pw = (g.w - pad * 2 - gap * (GARDEN.cols - 1)) / GARDEN.cols;
  const ph = (g.h - pad * 2 - gap * (GARDEN.rows - 1)) / GARDEN.rows;
  const row = Math.floor(index / GARDEN.cols);
  const col = index % GARDEN.cols;
  return {
    x: g.x + pad + col * (pw + gap),
    y: g.y + pad + row * (ph + gap),
    w: pw,
    h: ph,
  };
}

export function plotCenter(index) {
  const r = plotRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---- plants -----------------------------------------------------------------
function drawLeaf(ctx, x, y, angle, len, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.22, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBloom(ctx, cx, cy, r, variety) {
  const petal = variety.petal;
  const centre = variety.centre;
  ctx.save();
  ctx.translate(cx, cy);
  if (variety.shape === 'spike') {
    // A vertical spike of small florets.
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = petal;
      ctx.beginPath();
      ctx.arc(0, -r + i * (r / 2.2), r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = centre;
    ctx.beginPath();
    ctx.arc(0, -r - r * 0.3, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (variety.shape === 'disc') {
    // A big disc: many thin petals around a brown heart.
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.fillStyle = petal;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.42, r * 0.2, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = centre;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 7; i += 1) {
      ctx.beginPath();
      ctx.arc(-r * 0.25 + (i % 3) * r * 0.25, -r * 0.2 + Math.floor(i / 3) * r * 0.22, r * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (variety.shape === 'star') {
    // Five pointed petals — the hybrid signature, impossible in a normal crop.
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.fillStyle = petal;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - 0.32) * r, Math.sin(a - 0.32) * r);
      ctx.lineTo(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25);
      ctx.lineTo(Math.cos(a + 0.32) * r, Math.sin(a + 0.32) * r);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = centre;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    // Gold sparkle: the hybrid glints.
    ctx.fillStyle = '#FFD94D';
    for (const [dx, dy] of [[-r, -r * 0.7], [r * 0.9, -r * 0.9], [r * 0.7, r * 0.8]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // round / cup: petals around a centre.
    const petals = variety.shape === 'cup' ? 5 : 6;
    for (let i = 0; i < petals; i += 1) {
      const a = (i / petals) * Math.PI * 2;
      ctx.fillStyle = petal;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, r * 0.5, r * 0.32, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = centre;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlant(ctx, plot, rect) {
  const cx = rect.x + rect.w / 2;
  const base = rect.y + rect.h - 14;
  const stage = stageOf(plot);
  if (stage === null) return;
  const variety = ALL_VARIETIES[plot.varietyId];
  const isHybrid = variety.parents !== undefined;
  const h = rect.h;
  if (stage === 'seed') {
    ctx.fillStyle = '#3D2B1A';
    for (const [dx, dy] of [[-14, -4], [0, 2], [14, -3]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, base - 6 + dy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Stem.
  const stemTop = stage === 'sprout' ? base - h * 0.28 : base - h * 0.52;
  ctx.strokeStyle = '#2E6B3E';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.lineTo(cx, stemTop);
  ctx.stroke();
  if (stage === 'sprout') {
    drawLeaf(ctx, cx, base - h * 0.16, -0.7, 22, '#4E9A51');
    drawLeaf(ctx, cx, base - h * 0.16, 0.7, 22, '#5CAF64');
    return;
  }
  drawLeaf(ctx, cx, base - h * 0.2, -0.8, 30, '#4E9A51');
  drawLeaf(ctx, cx, base - h * 0.28, 0.8, 30, '#5CAF64');
  if (stage === 'bud') {
    ctx.fillStyle = variety.petal;
    ctx.beginPath();
    ctx.ellipse(cx, stemTop - 8, 11, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2E6B3E';
    ctx.beginPath();
    ctx.moveTo(cx - 9, stemTop + 2);
    ctx.lineTo(cx, stemTop + 12);
    ctx.lineTo(cx + 9, stemTop + 2);
    ctx.closePath();
    ctx.fill();
    return;
  }
  // Flower or ripe: the bloom, bigger when ripe, with fruit dots when ripe.
  const bloomR = stage === 'ripe' ? 26 : 21;
  const bloomY = stemTop - 6;
  if (isHybrid) {
    ctx.strokeStyle = 'rgba(214,51,132,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, bloomY, bloomR + 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawBloom(ctx, cx, bloomY, bloomR, variety);
  if (stage === 'ripe') {
    ctx.fillStyle = '#FFD94D';
    for (const [dx, dy] of [[-24, -6], [24, -2], [0, 12]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, base - 26 + dy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E8A020';
      ctx.beginPath();
      ctx.arc(cx + dx - 2, base - 28 + dy, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD94D';
    }
  }
}

// ---- bees -------------------------------------------------------------------
function drawBee(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Wings.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(-2, -7, 6, 4, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(4, -7, 6, 4, 0.5, 0, Math.PI * 2);
  ctx.fill();
  // Body: gold with dark stripes.
  ctx.fillStyle = PALETTE.bee;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22301F';
  ctx.fillRect(-2, -6, 3, 12);
  ctx.fillRect(4, -5, 2.5, 10);
  ctx.fillStyle = '#22301F';
  ctx.beginPath();
  ctx.arc(-8, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function flightPoint(a, b, t) {
  // A gentle arc above the straight line between two plots.
  const mx = (a.x + b.x) / 2;
  const my = Math.min(a.y, b.y) - 46;
  const u = 1 - t;
  return {
    x: u * u * a.x + 2 * u * t * mx + t * t * b.x,
    y: u * u * a.y + 2 * u * t * my + t * t * b.y,
  };
}

function drawBeeFlights(ctx, flights) {
  for (const f of flights) {
    const a = plotCenter(f.from);
    const b = plotCenter(f.to);
    // Dotted flight path.
    ctx.strokeStyle = 'rgba(34,48,31,0.65)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([2, 6]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - 20);
    ctx.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - 46, b.x, b.y - 20);
    ctx.stroke();
    ctx.setLineDash([]);
    const p = flightPoint({ x: a.x, y: a.y - 20 }, { x: b.x, y: b.y - 20 }, f.t);
    drawBee(ctx, p.x, p.y, 1.15);
  }
}

// ---- gardener with the watering can -----------------------------------------
export function drawGardener(ctx, rect, watering) {
  const cx = rect.x + 78;
  const ground = rect.y + rect.h - 18;
  ctx.save();
  // Ground shadow.
  ctx.fillStyle = 'rgba(34,48,31,0.15)';
  ctx.beginPath();
  ctx.ellipse(cx, ground + 6, 74, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: green apron dress.
  ctx.fillStyle = PALETTE.leaf;
  ctx.beginPath();
  ctx.moveTo(cx - 26, ground);
  ctx.lineTo(cx - 20, ground - 78);
  ctx.quadraticCurveTo(cx, ground - 88, cx + 20, ground - 78);
  ctx.lineTo(cx + 26, ground);
  ctx.closePath();
  ctx.fill();
  // Apron.
  ctx.fillStyle = PALETTE.cream;
  ctx.beginPath();
  ctx.moveTo(cx - 15, ground - 6);
  ctx.lineTo(cx - 12, ground - 62);
  ctx.lineTo(cx + 12, ground - 62);
  ctx.lineTo(cx + 15, ground - 6);
  ctx.closePath();
  ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#E8B98A';
  ctx.beginPath();
  ctx.arc(cx, ground - 96, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E8C56A';
  ctx.beginPath();
  ctx.ellipse(cx, ground - 106, 30, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#C9A227';
  ctx.beginPath();
  ctx.ellipse(cx, ground - 110, 15, 6, 0, Math.PI, 0);
  ctx.fill();
  // Arm reaching to the can.
  ctx.strokeStyle = '#E8B98A';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + 12, ground - 66);
  ctx.lineTo(cx + 36, ground - 50);
  ctx.stroke();
  // The watering can, in her hand.
  const canX = cx + 34;
  const canY = ground - 52;
  ctx.fillStyle = '#5B7A6B';
  roundRect(ctx, canX, canY - 14, 46, 30, 6);
  ctx.fill();
  ctx.fillStyle = '#4A6A5A';
  ctx.fillRect(canX + 40, canY - 10, 16, 8); // spout
  ctx.fillStyle = '#4FA3D8';
  ctx.beginPath();
  ctx.arc(canX + 58, canY - 6, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4A6A5A';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(canX + 12, canY - 16, 12, Math.PI, 0);
  ctx.stroke();
  // Water droplets when she is watering.
  if (watering) {
    ctx.fillStyle = PALETTE.water;
    for (const [dx, dy, r] of [[14, 10, 3.5], [22, 18, 3], [8, 20, 2.5], [30, 26, 3], [16, 30, 2.5]]) {
      ctx.beginPath();
      ctx.arc(canX + 52 + dx, canY + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ---- garden -----------------------------------------------------------------
export function drawGarden(ctx, world) {
  const g = LAYOUT.garden;
  // Hedge border + lawn.
  ctx.fillStyle = PALETTE.leafDark;
  roundRect(ctx, g.x - 6, g.y - 6, g.w + 12, g.h + 12, 18);
  ctx.fill();
  ctx.fillStyle = '#3E7A44';
  roundRect(ctx, g.x, g.y, g.w, g.h, 14);
  ctx.fill();
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    const r = plotRect(i);
    ctx.fillStyle = plot.watered ? '#5A3A22' : PALETTE.soil;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.stroke();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let f = 1; f <= 3; f += 1) {
      const y = r.y + (r.h / 4) * f;
      ctx.beginPath();
      ctx.moveTo(r.x + 10, y);
      ctx.lineTo(r.x + r.w - 10, y);
      ctx.stroke();
    }
    if (plot.watered) {
      ctx.fillStyle = 'rgba(79,163,216,0.8)';
      for (const [dx, dy] of [[20, 18], [r.w - 24, 26], [r.w / 2, 14]]) {
        ctx.beginPath();
        ctx.arc(r.x + dx, r.y + dy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawPlant(ctx, plot, r);
    // Stage label under each plant, so stages read at a glance.
    const stage = stageOf(plot);
    if (stage !== null) {
      const variety = ALL_VARIETIES[plot.varietyId];
      ctx.fillStyle = 'rgba(247,241,222,0.92)';
      ctx.font = 'bold 13px Verdana, sans-serif';
      ctx.textAlign = 'center';
      const label = isFlowering(plot) ? `${variety.name} — FLOWER` : variety.name;
      ctx.fillText(label, r.x + r.w / 2, r.y + r.h - 2);
      if (stage === 'ripe') {
        ctx.fillStyle = '#FFD94D';
        ctx.font = 'bold 13px Verdana, sans-serif';
        ctx.fillText('READY TO HARVEST', r.x + r.w / 2, r.y + 16);
      }
    } else {
      ctx.fillStyle = 'rgba(247,241,222,0.55)';
      ctx.font = '13px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('empty bed — click to plant', r.x + r.w / 2, r.y + r.h - 2);
    }
  }
  drawBeeFlights(ctx, world.flights || []);
}

// ---- full frame ---------------------------------------------------------------
export function drawFrame(ctx, world) {
  ctx.fillStyle = PALETTE.cream;
  ctx.fillRect(0, 0, 1280, 800);
  drawGarden(ctx, world);
}
