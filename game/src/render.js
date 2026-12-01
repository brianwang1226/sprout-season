// Sprout Season — render.js
// Every pixel the game draws: sky, top bar, season calendar, left panel,
// garden beds, plants at each growth stage, the watering can in hand,
// the title screen and the year-end summary. Pure canvas 2D, no images.

import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  PLOT_ROWS,
  PLOT_COLS,
  CROPS,
  CROP_BY_ID,
  SEASONS,
  TOOLS,
  TOTAL_DAYS,
  DAYS_PER_SEASON,
  WATER_TANK,
  PALETTE,
  seasonOf,
  seasonIndexOf,
  daysToRipen,
  starPrice,
  isStarCrop,
  gradeFor,
} from './config.js';
import { growthStage, isRipe, ripeCount, bestCrop } from './garden.js';

export const LAYOUT = {
  topBar: { x: 0, y: 0, w: CANVAS_WIDTH, h: 58 },
  calendar: { x: 0, y: 58, w: CANVAS_WIDTH, h: 46 },
  panel: { x: 8, y: 112, w: 244, h: 600 },
  garden: { x: 264, y: 112, w: 1008, h: 556 },
  endDay: { x: 1120, y: 10, w: 148, h: 38 },
};

export function plotRect(index) {
  const g = LAYOUT.garden;
  const col = index % PLOT_COLS;
  const row = Math.floor(index / PLOT_COLS);
  const w = g.w / PLOT_COLS;
  const h = g.h / PLOT_ROWS;
  return { x: g.x + col * w + 9, y: g.y + row * h + 9, w: w - 18, h: h - 18 };
}

export function toolButtonRect(i) {
  const p = LAYOUT.panel;
  return { x: p.x + 10, y: p.y + 58 + i * 42, w: 108, h: 34 };
}

export function seedRowRect(i) {
  const p = LAYOUT.panel;
  return { x: p.x + 10, y: p.y + 268 + i * 44, w: 224, h: 38 };
}

export function seedBuyRect(i) {
  const r = seedRowRect(i);
  return { x: r.x + r.w - 52, y: r.y + 5, w: 46, h: 28 };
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

function text(ctx, str, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSky(ctx, season) {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, season.skyTop);
  grad.addColorStop(1, season.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Sun
  ctx.fillStyle = '#fff7ae';
  ctx.beginPath();
  ctx.arc(1180, 150, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 247, 174, 0.35)';
  ctx.beginPath();
  ctx.arc(1180, 150, 52, 0, Math.PI * 2);
  ctx.fill();
  // Clouds
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy] of [[320, 130], [700, 118], [980, 138]]) {
    ellipse(ctx, cx, cy, 46, 16, 'rgba(255,255,255,0.85)');
    ellipse(ctx, cx + 30, cy + 4, 34, 13, 'rgba(255,255,255,0.85)');
  }
}

function drawTopBar(ctx, state) {
  const b = LAYOUT.topBar;
  ctx.fillStyle = PALETTE.topBar;
  ctx.fillRect(b.x, b.y, b.w, b.h);
  text(ctx, '🌱 SPROUT SEASON', 18, 38, 26, PALETTE.topBarText);
  const season = seasonOf(state.day);
  text(ctx, `Day ${state.day} / ${TOTAL_DAYS}  •  ${season.name}`, 330, 37, 20, '#ffe082');
  text(ctx, `★ Star: ${CROP_BY_ID[season.star].name} pays double`, 590, 37, 18, '#ffffff');
  text(ctx, `🪙 $${state.coins}`, 900, 37, 22, PALETTE.gold);
  const btn = LAYOUT.endDay;
  ctx.fillStyle = state.yearOver ? '#9e9e9e' : PALETTE.button;
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 9);
  ctx.fill();
  ctx.strokeStyle = PALETTE.buttonEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, state.yearOver ? 'YEAR DONE' : 'END DAY ⏎', btn.x + btn.w / 2, btn.y + 25, 17, PALETTE.buttonText, 'bold', 'center');
}

function drawCalendar(ctx, state) {
  const c = LAYOUT.calendar;
  ctx.fillStyle = 'rgba(255, 248, 231, 0.92)';
  ctx.fillRect(c.x, c.y, c.w, c.h);
  text(ctx, 'SEASON CALENDAR', 18, c.y + 29, 15, PALETTE.inkSoft);
  const startX = 190;
  const cellW = 50;
  const cellH = 30;
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const s = seasonOf(d);
    const x = startX + (d - 1) * cellW;
    const y = c.y + 8;
    const isToday = d === state.day && !state.yearOver;
    const isPast = d < state.day || state.yearOver;
    ctx.fillStyle = isToday ? '#ffca28' : s.accent;
    ctx.globalAlpha = isPast && !isToday ? 0.45 : 1;
    roundRect(ctx, x, y, cellW - 4, cellH, 6);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(58,42,24,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, String(d), x + (cellW - 4) / 2, y + 21, 15, isToday ? '#4a2c00' : '#ffffff', 'bold', 'center');
  }
  // Season labels under the first day of each season
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '11px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  for (let s = 0; s < 4; s++) {
    const d = s * DAYS_PER_SEASON + 1;
    const x = startX + (d - 1) * cellW + 23;
    ctx.fillText(SEASONS[s].name.slice(0, 3).toUpperCase(), x, c.y + 43);
  }
}

function drawLeftPanel(ctx, view) {
  const { state, tool, selectedCrop } = view;
  const p = LAYOUT.panel;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, p.x, p.y, p.w, p.h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();

  text(ctx, 'TOOLS  (keys 1-4)', p.x + 12, p.y + 26, 14, PALETTE.inkSoft);
  TOOLS.forEach((t, i) => {
    const r = toolButtonRect(i);
    const active = tool === t.id;
    ctx.fillStyle = active ? PALETTE.button : '#f1e4c3';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = active ? PALETTE.buttonEdge : '#d8c49a';
    ctx.lineWidth = active ? 3 : 1;
    ctx.stroke();
    text(ctx, `${t.key} ${t.name}`, r.x + 10, r.y + 23, 15, PALETTE.ink);
  });
  // Water tank gauge
  const gx = p.x + 128;
  const gy = p.y + 58;
  text(ctx, 'WATER', gx, gy + 2, 13, PALETTE.inkSoft);
  ctx.fillStyle = '#e3f2fd';
  roundRect(ctx, gx, gy + 10, 106, 20, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.water;
  const frac = state.waterLeft / WATER_TANK;
  if (frac > 0) {
    roundRect(ctx, gx, gy + 10, 106 * frac, 20, 6);
    ctx.fill();
  }
  ctx.strokeStyle = PALETTE.waterDark;
  ctx.lineWidth = 1;
  roundRect(ctx, gx, gy + 10, 106, 20, 6);
  ctx.stroke();
  text(ctx, `${state.waterLeft}/${WATER_TANK} pours`, gx + 53, gy + 48, 13, PALETTE.ink, 'bold', 'center');
  text(ctx, 'refills at dawn', gx + 53, gy + 66, 11, PALETTE.inkSoft, 'normal', 'center');
  const activeTool = TOOLS.find((t) => t.id === tool);
  text(ctx, activeTool ? `▶ ${activeTool.hint}` : '', p.x + 12, p.y + 252, 12, PALETTE.inkSoft, 'normal');

  text(ctx, 'SEEDS — click to pick, $ to buy', p.x + 12, p.y + 292, 13, PALETTE.inkSoft);
  CROPS.forEach((crop, i) => {
    const r = seedRowRect(i);
    const picked = selectedCrop === crop.id && tool === 'plant';
    ctx.fillStyle = picked ? '#ffe082' : '#fbf3dd';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = picked ? PALETTE.buttonEdge : '#e0d0a8';
    ctx.lineWidth = picked ? 2 : 1;
    ctx.stroke();
    drawSeedIcon(ctx, r.x + 16, r.y + 19, crop);
    const star = isStarCrop(crop, state.day) ? ' ★x2' : '';
    text(ctx, `${crop.name}${star}`, r.x + 32, r.y + 16, 14, PALETTE.ink);
    text(ctx, `${crop.days}d  $${crop.price}${star ? '→$' + crop.price * 2 : ''}`, r.x + 32, r.y + 32, 11, PALETTE.inkSoft, 'normal');
    text(ctx, `x${state.seeds[crop.id] || 0}`, r.x + 150, r.y + 24, 16, PALETTE.ink, 'bold');
    const buy = seedBuyRect(i);
    ctx.fillStyle = state.coins >= crop.seedCost ? '#8bc34a' : '#bdbdbd';
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 6);
    ctx.fill();
    text(ctx, `$${crop.seedCost}`, buy.x + buy.w / 2, buy.y + 19, 13, '#ffffff', 'bold', 'center');
  });

  const hy = p.y + 520;
  text(ctx, 'HARVEST — this year', p.x + 12, hy, 13, PALETTE.inkSoft);
  const parts = CROPS.map((c) => `${c.name} x${state.harvested[c.id] || 0}`);
  text(ctx, parts.slice(0, 3).join('   '), p.x + 12, hy + 22, 13, PALETTE.ink, 'normal');
  text(ctx, parts.slice(3).join('   '), p.x + 12, hy + 42, 13, PALETTE.ink, 'normal');
  text(ctx, `Earned: $${state.earned}   •   Picked: ${state.totalHarvested}`, p.x + 12, hy + 66, 13, PALETTE.ink, 'bold');
}

function drawSeedIcon(ctx, x, y, crop) {
  ctx.fillStyle = crop.fruit;
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = crop.leaf;
  ctx.beginPath();
  ctx.ellipse(x - 4, y - 7, 4, 2.5, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + 4, y - 7, 4, 2.5, 0.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawWeed(ctx, x, y, size) {
  ctx.strokeStyle = PALETTE.weed;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let k = -2; k <= 2; k++) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + k * size * 0.22, y - size * 0.6, x + k * size * 0.3, y - size);
    ctx.stroke();
  }
  ctx.fillStyle = '#33691e';
  ctx.font = 'bold 11px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WEED!', x, y - size - 6);
}

function drawPlant(ctx, plot, stage, crop, cx, bedY, bedH, day) {
  const soilY = bedY + bedH - 34;
  if (stage === 0) {
    // Seeds just sown: three dots on a little mound.
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath();
    ctx.ellipse(cx, soilY + 6, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8e1';
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.arc(cx + dx, soilY + 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, 'seeds', cx, soilY + 26, 11, '#5d4037', 'normal', 'center');
    return;
  }
  if (stage === 1) {
    // Sprout: two fresh leaves.
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, soilY + 8);
    ctx.lineTo(cx, soilY - 14);
    ctx.stroke();
    leaf(ctx, cx, soilY - 12, 26, -0.5, crop.leaf);
    leaf(ctx, cx, soilY - 12, 26, 0.5, crop.leaf);
    return;
  }
  if (stage === 2) {
    // Growing: bushy leaves, buds showing.
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, soilY + 8);
    ctx.lineTo(cx, soilY - 30);
    ctx.stroke();
    leaf(ctx, cx, soilY - 22, 40, -0.7, crop.leaf);
    leaf(ctx, cx, soilY - 22, 40, 0.7, crop.leaf);
    leaf(ctx, cx, soilY - 34, 34, -1.2, crop.leaf);
    leaf(ctx, cx, soilY - 34, 34, 1.2, crop.leaf);
    ellipse(ctx, cx - 14, soilY - 26, 6, 6, crop.fruit);
    ellipse(ctx, cx + 14, soilY - 26, 6, 6, crop.fruit);
    return;
  }
  // Stage 3: ripe — full plant with fruit, READY! and the price.
  ctx.strokeStyle = crop.stem;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx, soilY + 8);
  ctx.lineTo(cx, soilY - 52);
  ctx.stroke();
  leaf(ctx, cx, soilY - 30, 52, -0.6, crop.leaf);
  leaf(ctx, cx, soilY - 30, 52, 0.6, crop.leaf);
  leaf(ctx, cx, soilY - 48, 44, -1.1, crop.leaf);
  leaf(ctx, cx, soilY - 48, 44, 1.1, crop.leaf);
  if (crop.id === 'pumpkin') {
    ellipse(ctx, cx - 22, soilY - 12, 20, 16, crop.fruit);
    ellipse(ctx, cx + 20, soilY - 10, 17, 14, crop.fruitDark);
    ctx.strokeStyle = crop.fruitDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 22, soilY - 26);
    ctx.lineTo(cx - 22, soilY + 2);
    ctx.stroke();
  } else if (crop.id === 'lettuce') {
    ellipse(ctx, cx, soilY - 26, 30, 22, crop.fruit);
    ellipse(ctx, cx, soilY - 30, 22, 15, crop.leaf);
  } else if (crop.id === 'carrot') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(cx - 14, soilY - 6);
    ctx.lineTo(cx + 14, soilY - 6);
    ctx.lineTo(cx, soilY + 22);
    ctx.closePath();
    ctx.fill();
    leaf(ctx, cx, soilY - 10, 30, -0.4, crop.leaf);
    leaf(ctx, cx, soilY - 10, 30, 0.4, crop.leaf);
  } else if (crop.id === 'radish') {
    ellipse(ctx, cx - 12, soilY - 2, 13, 12, crop.fruit);
    ellipse(ctx, cx + 13, soilY - 2, 13, 12, crop.fruitDark);
    leaf(ctx, cx - 12, soilY - 12, 24, -0.5, crop.leaf);
    leaf(ctx, cx + 13, soilY - 12, 24, 0.5, crop.leaf);
  } else {
    // Tomato: vine with round red fruit.
    ellipse(ctx, cx - 20, soilY - 18, 11, 11, crop.fruit);
    ellipse(ctx, cx + 20, soilY - 24, 11, 11, crop.fruitDark);
    ellipse(ctx, cx, soilY - 38, 12, 12, crop.fruit);
  }
  const price = starPrice(crop, day);
  const star = isStarCrop(crop, day);
  ctx.fillStyle = star ? '#ff6f00' : '#2e7d32';
  roundRect(ctx, cx - 52, bedY + 6, 104, 26, 8);
  ctx.fill();
  text(ctx, `READY! $${price}${star ? ' ★' : ''}`, cx, bedY + 24, 15, '#ffffff', 'bold', 'center');
}

function drawBeds(ctx, state, hoverPlot) {
  const season = seasonOf(state.day);
  for (let i = 0; i < state.plots.length; i++) {
    const plot = state.plots[i];
    const r = plotRect(i);
    // Grass surround
    ctx.fillStyle = season.grass;
    roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 12);
    ctx.fill();
    // Soil
    const wet = plot.moisture > 0;
    ctx.fillStyle = wet ? PALETTE.soilWet : PALETTE.soil;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.bedEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Soil furrows
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (let f = 1; f <= 3; f++) {
      const fy = r.y + (r.h * f) / 4;
      ctx.beginPath();
      ctx.moveTo(r.x + 12, fy);
      ctx.lineTo(r.x + r.w - 12, fy);
      ctx.stroke();
    }
    const cx = r.x + r.w / 2;
    if (plot.crop) {
      const crop = CROP_BY_ID[plot.crop];
      const stage = growthStage(state, plot);
      drawPlant(ctx, plot, stage, crop, cx, r.y, r.h, state.day);
      if (!isRipe(state, plot)) {
        const need = daysToRipen(crop, state.day);
        text(ctx, `${crop.name}  ${plot.growth}/${need} days`, cx, r.y + 24, 13, '#fffde7', 'bold', 'center');
        if (wet) text(ctx, '💧 moist', cx, r.y + r.h - 8, 12, '#b3e5fc', 'bold', 'center');
      }
    } else {
      text(ctx, 'empty bed', cx, r.y + r.h / 2 - 4, 14, 'rgba(255,255,255,0.55)', 'normal', 'center');
      text(ctx, 'click to plant', cx, r.y + r.h / 2 + 16, 12, 'rgba(255,255,255,0.45)', 'normal', 'center');
    }
    if (plot.weed) {
      drawWeed(ctx, r.x + r.w - 30, r.y + r.h - 14, 22);
    }
    if (hoverPlot === i) {
      ctx.strokeStyle = '#ffeb3b';
      ctx.lineWidth = 4;
      roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 12);
      ctx.stroke();
    }
  }
}

export function drawWateringCan(ctx, x, y, tilted) {
  ctx.save();
  ctx.translate(x, y);
  if (tilted) ctx.rotate(0.35);
  // Body
  ctx.fillStyle = '#78909c';
  ctx.beginPath();
  ctx.moveTo(-26, -8);
  ctx.lineTo(18, -8);
  ctx.lineTo(26, 14);
  ctx.lineTo(-18, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#546e7a';
  ctx.fillRect(-26, -14, 44, 8);
  // Spout
  ctx.strokeStyle = '#546e7a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(44, -14);
  ctx.stroke();
  ctx.fillStyle = '#90a4ae';
  ctx.beginPath();
  ctx.arc(46, -16, 7, 0, Math.PI * 2);
  ctx.fill();
  // Handle
  ctx.strokeStyle = '#455a64';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(-26, 2, 12, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  // Water drops
  ctx.fillStyle = PALETTE.water;
  for (const [dx, dy] of [[44, 2], [52, 10], [38, 14]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMessageBar(ctx, state) {
  ctx.fillStyle = 'rgba(47, 82, 51, 0.92)';
  roundRect(ctx, 264, 676, 1008, 30, 8);
  ctx.fill();
  text(ctx, state.message, 280, 696, 14, '#fffbe8', 'normal');
  text(ctx, `Ripe now: ${ripeCount(state)}  •  Harvest 3 in a day: +$5`, 1256, 696, 13, '#ffe082', 'normal', 'right');
}

function drawTitleScreen(ctx, view) {
  ctx.fillStyle = PALETTE.titleShade;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const bx = 300;
  const by = 130;
  const bw = 680;
  const bh = 430;
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, bx, by, bw, bh, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, '🌱 SPROUT SEASON 🌱', 640, by + 72, 46, '#2f5233', 'bold', 'center');
  text(ctx, 'Grow a garden through four seasons — 20 days, 5 crops, 1 watering can.', 640, by + 112, 18, PALETTE.inkSoft, 'normal', 'center');
  const lines = [
    '1  Pick a seed, click a bed to plant it.',
    '2  Water it — damp soil grows the crop overnight.',
    '3  Pull weeds, or they block growth.',
    '4  Harvest when it says READY! Star crops pay double.',
    '5  Harvest 3 crops in one day for a +$5 bonus.',
    'Winter is slow: every crop needs one extra day.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, by + 162 + i * 32, 17, PALETTE.ink, 'normal', 'center'));
  ctx.fillStyle = PALETTE.button;
  roundRect(ctx, 490, by + 360, 300, 46, 10);
  ctx.fill();
  text(ctx, 'CLICK OR PRESS ENTER', 640, by + 390, 18, PALETTE.buttonText, 'bold', 'center');
  text(ctx, 'Mouse + keyboard  •  1-4 tools  •  Enter ends the day', 640, by + 424, 12, PALETTE.inkSoft, 'normal', 'center');
}

function drawEndScreen(ctx, state) {
  ctx.fillStyle = PALETTE.titleShade;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const bx = 330;
  const by = 110;
  const bw = 620;
  const bh = 470;
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, bx, by, bw, bh, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, '🎉 THE YEAR IS DONE 🎉', 640, by + 70, 36, '#2f5233', 'bold', 'center');
  const best = bestCrop(state);
  text(ctx, gradeFor(state.earned), 640, by + 118, 26, '#ff6f00', 'bold', 'center');
  const rows = [
    ['Coins earned', `$${state.earned}`],
    ['Crops harvested', String(state.totalHarvested)],
    ['Best crop', best ? `${best.crop.name} x${best.count}` : '—'],
    ['Seeds left', String(Object.values(state.seeds).reduce((a, b) => a + b, 0))],
    ['Coins in pocket', `$${state.coins}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = by + 172 + i * 40;
    text(ctx, label, bx + 60, y, 19, PALETTE.inkSoft, 'normal');
    text(ctx, value, bx + bw - 60, y, 20, PALETTE.ink, 'bold', 'right');
  });
  text(ctx, 'Spring Lettuce • Summer Tomato • Autumn Pumpkin • Winter Carrot', 640, by + 392, 14, PALETTE.inkSoft, 'normal', 'center');
  text(ctx, 'PRESS R TO GARDEN AGAIN', 640, by + 436, 18, PALETTE.buttonText, 'bold', 'center');
}

export function drawScene(ctx, view) {
  const { state, screen } = view;
  const season = seasonOf(state.day);
  drawSky(ctx, season);
  drawTopBar(ctx, state);
  drawCalendar(ctx, state);
  drawLeftPanel(ctx, view);
  drawBeds(ctx, state, view.hoverPlot);
  drawMessageBar(ctx, state);
  if (screen === 'title') drawTitleScreen(ctx, view);
  if (screen === 'end' || state.yearOver) drawEndScreen(ctx, state);
  // The watering can follows the mouse while the water tool is in hand.
  if (screen === 'play' && view.tool === 'water' && view.mouse && view.mouse.inside) {
    drawWateringCan(ctx, view.mouse.x, view.mouse.y - 6, true);
  }
}
