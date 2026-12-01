// Sprout Season — everything the eye sees: sky, beds, plants at every
// stage, the watering can in hand, the seed and harvest inventories and
// the season calendar. All drawing is plain canvas 2D, no images.

import { CANVAS_W, CANVAS_H, CROPS, CROP_ORDER, DAYS_PER_SEASON, SEASONS, TUNING, PALETTE } from './config.js';
import { TOTAL_DAYS, isRipe, payoutOf, seasonDayOf, seasonOf, stageOf } from './garden.js';

export const LAYOUT = {
  headerH: 58,
  calendarY: 58,
  calendarH: 46,
  panelX: 12,
  panelW: 224,
  gardenX: 248,
  gardenY: 112,
  gardenW: 1020,
  gardenH: 548,
  plotGap: 12,
  footerY: 668,
};

// Plot rectangle for row/col (0-based).
export function plotRect(row, col) {
  const w = (LAYOUT.gardenW - (TUNING.cols - 1) * LAYOUT.plotGap) / TUNING.cols;
  const h = (LAYOUT.gardenH - (TUNING.rows - 1) * LAYOUT.plotGap) / TUNING.rows;
  return {
    x: LAYOUT.gardenX + col * (w + LAYOUT.plotGap),
    y: LAYOUT.gardenY + row * (h + LAYOUT.plotGap),
    w, h,
  };
}

// Which plot, if any, holds this point.
export function plotAtPoint(x, y) {
  for (let r = 0; r < TUNING.rows; r += 1) {
    for (let c = 0; c < TUNING.cols; c += 1) {
      const rect = plotRect(r, c);
      if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
        return { row: r, col: c };
      }
    }
  }
  return null;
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

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight || '600'} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// ---- plants: one recognisable shape per crop at every stage ----

function drawLeaves(ctx, x, y, s, color, count) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    const a = (-Math.PI / 2) + (i - (count - 1) / 2) * 0.55;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.42, s * 0.2, a, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlant(ctx, cropKey, stage, cx, baseY, s) {
  const crop = CROPS[cropKey];
  ctx.strokeStyle = '#3e7d32';
  ctx.lineWidth = Math.max(2, s * 0.08);
  if (stage === 0) {
    // Seeds just sown: three dots on a little mound.
    ctx.fillStyle = '#e8d9a8';
    for (const dx of [-s * 0.3, 0, s * 0.3]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY - s * 0.08, s * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Stem.
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - s * (stage === 1 ? 0.5 : stage === 2 ? 0.85 : 1.0));
  ctx.stroke();
  if (stage === 1) {
    drawLeaves(ctx, cx, baseY - s * 0.5, s * 0.55, crop.leaf, 2);
    return;
  }
  if (stage === 2) {
    drawLeaves(ctx, cx, baseY - s * 0.8, s * 0.8, crop.leaf, 3);
    ctx.fillStyle = crop.fruit;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(cx + s * 0.25, baseY - s * 0.55, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  // Ripe: the full plant, fruit plain to see.
  drawLeaves(ctx, cx, baseY - s * 0.95, s, crop.leaf, 4);
  ctx.fillStyle = crop.fruit;
  if (cropKey === 'pumpkin') {
    ctx.beginPath();
    ctx.ellipse(cx, baseY - s * 0.28, s * 0.62, s * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c96a12';
    ctx.lineWidth = 2;
    for (const dx of [-s * 0.28, 0, s * 0.28]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, baseY - s * 0.28, s * 0.12, s * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (cropKey === 'lettuce') {
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(cx, baseY - s * (0.25 + i * 0.14), s * (0.5 - i * 0.1), Math.PI, 0);
      ctx.fill();
    }
  } else if (cropKey === 'carrot') {
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.3, baseY - s * 0.5);
    ctx.lineTo(cx + s * 0.3, baseY - s * 0.5);
    ctx.lineTo(cx, baseY - s * 0.05);
    ctx.closePath();
    ctx.fill();
  } else {
    // Radish and tomato: round fruit on the plant.
    for (const [dx, dy, r] of [[-s * 0.3, -s * 0.62, s * 0.2], [s * 0.28, -s * 0.5, s * 0.18], [0, -s * 0.85, s * 0.17]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWeed(ctx, cx, baseY, s) {
  ctx.strokeStyle = '#6b7c4a';
  ctx.lineWidth = 2.5;
  for (const dx of [-s * 0.4, -s * 0.15, s * 0.12, s * 0.38]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, baseY);
    ctx.quadraticCurveTo(cx + dx * 1.4, baseY - s * 0.5, cx + dx * 1.8, baseY - s * 0.75);
    ctx.stroke();
  }
  text(ctx, 'WEED — click to pull', cx, baseY - s * 1.05, 13, '#6b7c4a', '700', 'center');
}

// The watering can, drawn in hand at the mouse when the can tool is on.
export function drawCan(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = PALETTE.canRed;
  roundRect(ctx, -s * 0.55, -s * 0.35, s * 1.0, s * 0.75, s * 0.16);
  ctx.fill();
  ctx.fillStyle = '#b23a46';
  roundRect(ctx, -s * 0.55, -s * 0.35, s * 1.0, s * 0.2, s * 0.1);
  ctx.fill();
  // Spout, tipped down as if pouring.
  ctx.strokeStyle = '#8f8f8f';
  ctx.lineWidth = s * 0.16;
  ctx.beginPath();
  ctx.moveTo(s * 0.42, -s * 0.1);
  ctx.lineTo(s * 0.95, s * 0.28);
  ctx.stroke();
  ctx.fillStyle = '#8f8f8f';
  ctx.beginPath();
  ctx.arc(s * 0.98, s * 0.32, s * 0.14, 0, Math.PI * 2);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = '#7a2e38';
  ctx.lineWidth = s * 0.12;
  ctx.beginPath();
  ctx.arc(-s * 0.62, 0, s * 0.3, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  // Drops falling from the spout.
  ctx.fillStyle = PALETTE.waterBlue;
  for (const [dx, dy, r] of [[s * 1.05, s * 0.55, s * 0.07], [s * 1.15, s * 0.8, s * 0.06], [s * 0.95, s * 0.75, s * 0.05]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c89000';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '$', x, y + 1, r * 1.1, '#8a6400', '800', 'center');
}

// ---- the season calendar strip ----

function drawCalendar(ctx, garden) {
  const y = LAYOUT.calendarY;
  const x0 = LAYOUT.panelX;
  const w = CANVAS_W - LAYOUT.panelX * 2;
  const cellW = (w - 260) / TOTAL_DAYS;
  text(ctx, 'SEASON CALENDAR', x0, y + 12, 12, PALETTE.softInk, '800');
  SEASONS.forEach((season, si) => {
    const sx = x0 + si * DAYS_PER_SEASON * cellW;
    ctx.fillStyle = season.color;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(sx, y + 20, DAYS_PER_SEASON * cellW - 2, 22);
    ctx.globalAlpha = 1;
    text(ctx, season.name, sx + 4, y + 31, 11, PALETTE.ink, '800');
  });
  for (let d = 1; d <= TOTAL_DAYS; d += 1) {
    const cx = x0 + (d - 1) * cellW;
    const isToday = d === garden.day && !garden.yearOver;
    const isPast = d < garden.day;
    ctx.fillStyle = isToday ? '#fff3c4' : '#ffffff';
    ctx.strokeStyle = isToday ? PALETTE.gold : PALETTE.panelEdge;
    ctx.lineWidth = isToday ? 3 : 1;
    ctx.beginPath();
    ctx.rect(cx + 1, y + 20, cellW - 2, 22);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = isPast ? 0.45 : 1;
    text(ctx, String(d), cx + cellW / 2, y + 32, 12, PALETTE.ink, isToday ? '800' : '600', 'center');
    ctx.globalAlpha = 1;
  }
  const season = seasonOf(garden.day);
  text(ctx, `★ Star crop: ${CROPS[season.star].name} pays double`, x0 + TOTAL_DAYS * cellW + 14, y + 31, 14, '#8a6400', '800');
}

// ---- the left panel: tools, seeds, harvest, water ----

function toolButtonRect(i) {
  return { x: LAYOUT.panelX + 8 + i * 70, y: 150, w: 62, h: 52 };
}

export function toolAtPoint(x, y) {
  for (let i = 0; i < 3; i += 1) {
    const r = toolButtonRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return ['seed', 'can', 'harvest'][i];
  }
  return null;
}

export function seedRowRect(i) {
  return { x: LAYOUT.panelX + 8, y: 228 + i * 44, w: 208, h: 40 };
}

export function buyButtonRect(i) {
  const row = seedRowRect(i);
  return { x: row.x + row.w - 58, y: row.y + 7, w: 50, h: 28 };
}

export function endDayRect() {
  return { x: CANVAS_W - 190, y: 10, w: 176, h: 38 };
}

function drawPanel(ctx, view) {
  const g = view.garden;
  const x = LAYOUT.panelX;
  const w = LAYOUT.panelW;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, 112, w, 556, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();

  text(ctx, 'TOOLS  (C can · H harvest)', x + 14, 138, 13, PALETTE.softInk, '800');
  const tools = [
    { key: 'seed', label: 'Plant' },
    { key: 'can', label: 'Water' },
    { key: 'harvest', label: 'Harvest' },
  ];
  tools.forEach((t, i) => {
    const r = toolButtonRect(i);
    const active = view.tool === t.key;
    ctx.fillStyle = active ? '#ffe9a8' : '#ffffff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = active ? PALETTE.gold : PALETTE.panelEdge;
    ctx.lineWidth = active ? 3 : 1.5;
    ctx.stroke();
    if (t.key === 'can') drawCan(ctx, r.x + 31, r.y + 20, 20);
    else if (t.key === 'seed') {
      ctx.fillStyle = '#8a6a4b';
      roundRect(ctx, r.x + 20, r.y + 8, 22, 30, 4);
      ctx.fill();
      ctx.fillStyle = '#e8d9a8';
      ctx.beginPath();
      ctx.arc(r.x + 31, r.y + 20, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#8a6a4b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x + 31, r.y + 22, 13, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r.x + 18, r.y + 22);
      ctx.lineTo(r.x + 44, r.y + 22);
      ctx.stroke();
    }
    text(ctx, t.label, r.x + 31, r.y + 44, 12, PALETTE.ink, '700', 'center');
  });

  // Seed inventory: what you can plant, and what it costs to buy more.
  text(ctx, 'SEED INVENTORY', x + 14, 218, 13, PALETTE.softInk, '800');
  CROP_ORDER.forEach((key, i) => {
    const crop = CROPS[key];
    const row = seedRowRect(i);
    const selected = view.tool === 'seed' && view.selectedSeed === key;
    ctx.fillStyle = selected ? '#e3f2d5' : '#ffffff';
    roundRect(ctx, row.x, row.y, row.w, row.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#5f9c44' : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 2.5 : 1;
    ctx.stroke();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(row.x + 18, row.y + 21, 8, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, row.x + 32, row.y + 16, 14, PALETTE.ink, '700');
    text(ctx, `${crop.days}d · $${crop.price}`, row.x + 32, row.y + 32, 11, PALETTE.softInk, '600');
    text(ctx, `×${g.seeds[key]}`, row.x + 118, row.y + 21, 16, PALETTE.ink, '800');
    const buy = buyButtonRect(i);
    ctx.fillStyle = g.coins >= crop.seedCost ? '#5f9c44' : '#b9b9b9';
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 6);
    ctx.fill();
    text(ctx, `BUY $${crop.seedCost}`, buy.x + 25, buy.y + 15, 10, '#ffffff', '800', 'center');
  });

  // Harvest inventory: what the season has paid you for.
  const hy = 228 + CROP_ORDER.length * 44 + 12;
  text(ctx, 'HARVEST INVENTORY', x + 14, hy, 13, PALETTE.softInk, '800');
  CROP_ORDER.forEach((key, i) => {
    const y = hy + 16 + i * 22;
    ctx.fillStyle = CROPS[key].fruit;
    ctx.beginPath();
    ctx.arc(x + 22, y, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, CROPS[key].name, x + 34, y, 13, PALETTE.ink, '600');
    text(ctx, `×${g.harvested[key]}`, x + 150, y, 13, PALETTE.ink, '800');
  });
  const ey = hy + 16 + CROP_ORDER.length * 22 + 8;
  drawCoin(ctx, x + 22, ey, 9);
  text(ctx, `Earned this year: $${g.earned}`, x + 36, ey, 13, PALETTE.ink, '800');

  // The watering can's tank.
  const wy = ey + 26;
  text(ctx, `WATER  ${g.waterLeft}/${TUNING.canCapacity}`, x + 14, wy, 13, PALETTE.softInk, '800');
  ctx.fillStyle = '#d7ecf7';
  roundRect(ctx, x + 14, wy + 10, 196, 14, 7);
  ctx.fill();
  ctx.fillStyle = PALETTE.waterBlue;
  roundRect(ctx, x + 14, wy + 10, 196 * (g.waterLeft / TUNING.canCapacity), 14, 7);
  ctx.fill();
  text(ctx, g.waterLeft === 0 ? 'Empty — refills at dawn' : 'Click a bed to water it', x + 14, wy + 38, 11, PALETTE.softInk, '600');
}

// ---- the beds ----

function drawPlot(ctx, view, row, col) {
  const g = view.garden;
  const rect = plotRect(row, col);
  const plot = g.plotAt(row, col);
  const hovered = view.hover && view.hover.row === row && view.hover.col === col;
  const stage = stageOf(plot, g.day);
  const ripe = isRipe(plot, g.day);

  ctx.fillStyle = PALETTE.bedWood;
  roundRect(ctx, rect.x - 4, rect.y - 4, rect.w + 8, rect.h + 8, 10);
  ctx.fill();
  ctx.fillStyle = plot.moisture > 0 ? PALETTE.soilWet : PALETTE.soilDry;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(rect.x + 10, rect.y + (rect.h / 4) * i);
    ctx.lineTo(rect.x + rect.w - 10, rect.y + (rect.h / 4) * i);
    ctx.stroke();
  }
  const cx = rect.x + rect.w / 2;
  const baseY = rect.y + rect.h - 26;
  if (plot.crop) drawPlant(ctx, plot.crop, stage, cx, baseY, 34);
  if (plot.weed) drawWeed(ctx, cx + 52, baseY, 26);
  // Moisture drops.
  if (plot.moisture > 0) {
    ctx.fillStyle = PALETTE.waterBlue;
    for (let i = 0; i < plot.moisture; i += 1) {
      ctx.beginPath();
      ctx.arc(rect.x + 18 + i * 16, rect.y + 16, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (plot.crop) {
    if (ripe) {
      ctx.fillStyle = '#2e7d32';
      roundRect(ctx, cx - 62, rect.y + 6, 124, 24, 12);
      ctx.fill();
      text(ctx, `READY! $${payoutOf(plot.crop, g.day)}`, cx, rect.y + 19, 13, '#ffffff', '800', 'center');
    } else {
      text(ctx, `${CROPS[plot.crop].name} · stage ${stage}/3`, cx, rect.y + 18, 13, '#ffffff', '800', 'center');
    }
  } else if (!plot.weed) {
    text(ctx, 'empty bed', cx, rect.y + rect.h / 2, 14, 'rgba(255,255,255,0.55)', '600', 'center');
  }
  if (hovered) {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 4;
    roundRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 10);
    ctx.stroke();
    const hint = plot.weed ? 'Click to pull the weed'
      : ripe ? 'Click to harvest!'
      : plot.crop ? (plot.moisture > 0 ? 'Watered — grows overnight' : 'Click to water')
      : 'Click to plant ' + CROPS[view.selectedSeed].name;
    text(ctx, hint, cx, rect.y + rect.h - 6, 12, '#fff3c4', '700', 'center');
  }
}

// ---- overlays ----

function drawTitle(ctx, view) {
  ctx.fillStyle = 'rgba(20, 40, 20, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 290, 130, 700, 440, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  drawPlant(ctx, 'pumpkin', 3, 640, 260, 44);
  drawPlant(ctx, 'tomato', 3, 540, 260, 36);
  drawPlant(ctx, 'carrot', 3, 740, 260, 36);
  text(ctx, 'SPROUT SEASON', 640, 300, 46, PALETTE.ink, '800', 'center');
  text(ctx, 'A gardening game: plant, water, harvest — 20 days, 4 seasons.', 640, 340, 17, PALETTE.softInk, '600', 'center');
  text(ctx, 'Plant seeds (click a bed) · Water them so they grow overnight', 640, 386, 16, PALETTE.ink, '600', 'center');
  text(ctx, 'Harvest ripe crops for coins · The season’s star crop pays double', 640, 412, 16, PALETTE.ink, '600', 'center');
  text(ctx, 'Weeds block a bed — click to pull them · Winter slows growth', 640, 438, 16, PALETTE.ink, '600', 'center');
  text(ctx, '1–5 pick a seed · C watering can · H harvest · SPACE ends the day', 640, 474, 15, PALETTE.softInk, '600', 'center');
  ctx.fillStyle = '#5f9c44';
  roundRect(ctx, 490, 500, 300, 48, 12);
  ctx.fill();
  text(ctx, 'CLICK TO START', 640, 525, 20, '#ffffff', '800', 'center');
  if (view.message) text(ctx, view.message, 640, 556, 14, PALETTE.softInk, '600', 'center');
}

function drawYearEnd(ctx, view) {
  const g = view.garden;
  ctx.fillStyle = 'rgba(20, 40, 20, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 330, 150, 620, 400, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 4;
  ctx.stroke();
  text(ctx, 'THE YEAR IS DONE', 640, 200, 34, PALETTE.ink, '800', 'center');
  text(ctx, g.gardenerTitle(), 640, 244, 24, '#8a6400', '800', 'center');
  drawCoin(ctx, 500, 300, 16);
  text(ctx, `Coins earned: $${g.earned}`, 525, 300, 22, PALETTE.ink, '800');
  text(ctx, `Crops harvested: ${g.totalHarvests}`, 640, 340, 19, PALETTE.ink, '600', 'center');
  const best = CROP_ORDER.reduce((a, b) => (g.harvested[a] >= g.harvested[b] ? a : b));
  text(ctx, `Best crop: ${CROPS[best].name} ×${g.harvested[best]}`, 640, 372, 19, PALETTE.ink, '600', 'center');
  text(ctx, 'Seasons turn, the soil rests — and next spring the beds wait.', 640, 414, 16, PALETTE.softInk, '600', 'center');
  ctx.fillStyle = '#5f9c44';
  roundRect(ctx, 490, 450, 300, 48, 12);
  ctx.fill();
  text(ctx, 'PRESS R TO GARDEN AGAIN', 640, 475, 18, '#ffffff', '800', 'center');
}

// ---- the frame ----

export function drawGame(ctx, view) {
  const g = view.garden;
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Rolling hills behind the beds.
  ctx.fillStyle = PALETTE.grassDark;
  ctx.beginPath();
  ctx.moveTo(0, 120);
  ctx.quadraticCurveTo(320, 84, 640, 112);
  ctx.quadraticCurveTo(960, 140, CANVAS_W, 104);
  ctx.lineTo(CANVAS_W, CANVAS_H);
  ctx.lineTo(0, CANVAS_H);
  ctx.closePath();
  ctx.fill();

  // Header: title, coins, day, season, End Day.
  ctx.fillStyle = 'rgba(255, 248, 231, 0.92)';
  ctx.fillRect(0, 0, CANVAS_W, LAYOUT.headerH);
  text(ctx, 'SPROUT SEASON', 16, 30, 26, PALETTE.ink, '800');
  drawCoin(ctx, 330, 30, 13);
  text(ctx, `$${g.coins}`, 350, 30, 24, PALETTE.ink, '800');
  const season = seasonOf(g.day);
  text(ctx, g.yearOver ? 'Year over' : `Day ${g.day} of 20 · ${season.name} (day ${seasonDayOf(g.day)} of 5)`, 470, 30, 18, PALETTE.ink, '700');
  text(ctx, `Ripe now: ${g.ripeCount()}`, 830, 30, 16, '#2e7d32', '800');
  const end = endDayRect();
  ctx.fillStyle = g.yearOver ? '#b9b9b9' : '#e07b39';
  roundRect(ctx, end.x, end.y, end.w, end.h, 10);
  ctx.fill();
  text(ctx, 'END DAY', end.x + 88, end.y + 20, 16, '#ffffff', '800', 'center');
  if (view.muted) text(ctx, 'MUTED (M)', 960, 30, 14, PALETTE.softInk, '700');

  drawCalendar(ctx, g);
  drawPanel(ctx, view);
  for (let r = 0; r < TUNING.rows; r += 1) {
    for (let c = 0; c < TUNING.cols; c += 1) drawPlot(ctx, view, r, c);
  }

  // Footer: the controls hint, or the latest message in its place.
  if (view.message) text(ctx, view.message, 640, 692, 14, '#2e7d32', '700', 'center');
  else text(ctx, 'Click a bed to plant / water / harvest · 1–5 seeds · C can · H harvest · SPACE end day · P pause · M mute', 248, 692, 14, '#3d4a35', '600');

  // The watering can in hand: it follows the mouse over the beds.
  if (view.tool === 'can' && view.mouse && view.started && !g.yearOver) {
    drawCan(ctx, view.mouse.x - 8, view.mouse.y - 26, 30);
  }
  if (view.paused && view.started) {
    ctx.fillStyle = 'rgba(20, 40, 20, 0.5)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    text(ctx, 'PAUSED — press P to keep gardening', 640, 360, 30, '#ffffff', '800', 'center');
  }
  if (!view.started) drawTitle(ctx, view);
  if (g.yearOver && view.started) drawYearEnd(ctx, view);
}
