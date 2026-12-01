// Sprout Season — the loop: input (mouse + keyboard), the state machine
// (title → gardening → year end), and the deterministic screenshot setups
// behind ?shot=start|play|harvest|end.

import { CANVAS_W, CANVAS_H, CROPS, CROP_ORDER } from './config.js';
import { Garden, TOTAL_DAYS, isRipe } from './garden.js';
import { SoundBank } from './audio.js';
import {
  LAYOUT, buyButtonRect, drawGame, endDayRect, plotAtPoint, plotRect,
  seedRowRect, toolAtPoint,
} from './render.js';

const params = new URLSearchParams(window.location.search);
const SHOT = params.get('shot');
const SEED = Number(params.get('seed') || '7');

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');
const sounds = new SoundBank();

const view = {
  garden: new Garden(SEED),
  tool: 'seed',
  selectedSeed: 'radish',
  hover: null,
  mouse: { x: 640, y: 360 },
  message: '',
  started: false,
  paused: false,
  muted: false,
};

let messageUntil = 0;
function say(text) {
  view.message = text;
  messageUntil = performance.now() + 2600;
}

function plantRow(garden, row, col, cropKey, wateredDays, moisture) {
  const plot = garden.plotAt(row, col);
  plot.crop = cropKey;
  plot.wateredDays = wateredDays;
  plot.moisture = moisture;
}

// Deterministic setups for the screenshots: real game state, built by the
// same code the player uses, with no randomness beyond the fixed seed.
function applyShot(shot) {
  const g = view.garden;
  if (shot === 'start') {
    view.started = false;
    plantRow(g, 0, 0, 'radish', 2, 1);   // ripe
    plantRow(g, 0, 1, 'lettuce', 1, 2);  // sprout
    plantRow(g, 0, 2, 'carrot', 2, 1);   // growing
    plantRow(g, 0, 3, 'tomato', 1, 0);   // sprout, thirsty
    plantRow(g, 1, 0, 'pumpkin', 3, 2);  // growing
    plantRow(g, 1, 1, 'lettuce', 3, 1);  // ripe
    plantRow(g, 1, 2, 'radish', 0, 0);   // just sown
    plantRow(g, 2, 1, 'carrot', 3, 2);   // ripe
    g.plotAt(2, 3).weed = true;
    view.tool = 'can';
    view.mouse = { x: 760, y: 300 };
  } else if (shot === 'play') {
    view.started = true;
    g.day = 6; // Summer, day 1 — tomatoes pay double.
    plantRow(g, 0, 0, 'tomato', 3, 2);
    plantRow(g, 0, 1, 'radish', 2, 1);
    plantRow(g, 0, 2, 'lettuce', 2, 2);
    plantRow(g, 0, 3, 'pumpkin', 2, 1);
    plantRow(g, 1, 0, 'carrot', 3, 1);
    plantRow(g, 1, 1, 'tomato', 4, 2);
    plantRow(g, 1, 2, 'lettuce', 0, 0);
    plantRow(g, 2, 0, 'pumpkin', 4, 2);
    plantRow(g, 2, 3, 'radish', 1, 2);
    g.waterLeft = 8;
    g.coins = 45;
    g.earned = 38;
    g.seeds = { radish: 5, lettuce: 3, carrot: 4, tomato: 2, pumpkin: 1 };
    view.tool = 'can';
    view.mouse = { x: plotRect(1, 1).x + 120, y: plotRect(1, 1).y + 80 };
    view.hover = { row: 1, col: 1 };
    say('Watering the tomatoes — Summer star crop pays double!');
  } else if (shot === 'harvest') {
    view.started = true;
    g.day = 11; // Autumn, day 1 — pumpkins pay double.
    plantRow(g, 0, 0, 'pumpkin', 5, 1);
    plantRow(g, 0, 1, 'pumpkin', 5, 2);
    plantRow(g, 0, 2, 'tomato', 4, 1);
    plantRow(g, 0, 3, 'carrot', 3, 2);
    plantRow(g, 1, 0, 'lettuce', 3, 0);
    plantRow(g, 1, 1, 'pumpkin', 3, 2);
    plantRow(g, 1, 3, 'radish', 2, 1);
    plantRow(g, 2, 2, 'tomato', 2, 1);
    g.coins = 87;
    g.earned = 96;
    g.harvested = { radish: 6, lettuce: 4, carrot: 5, tomato: 3, pumpkin: 2 };
    g.totalHarvests = 20;
    g.waterLeft = 5;
    view.tool = 'harvest';
    view.mouse = { x: plotRect(0, 0).x + 120, y: plotRect(0, 0).y + 80 };
    view.hover = { row: 0, col: 0 };
    say('Pumpkins ripe — Autumn star crop pays double!');
  } else if (shot === 'end') {
    view.started = true;
    g.day = TOTAL_DAYS + 1;
    g.yearOver = true;
    g.coins = 214;
    g.earned = 214;
    g.harvested = { radish: 9, lettuce: 7, carrot: 6, tomato: 5, pumpkin: 4 };
    g.totalHarvests = 31;
    plantRow(g, 0, 0, 'pumpkin', 5, 0);
    plantRow(g, 1, 1, 'tomato', 4, 0);
  }
}

if (SHOT) applyShot(SHOT);

function canvasPoint(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((ev.clientY - rect.top) / rect.height) * CANVAS_H,
  };
}

function actOnPlot(row, col) {
  const g = view.garden;
  const plot = g.plotAt(row, col);
  if (plot.weed) {
    if (g.pullWeed(plot)) {
      sounds.weed();
      say('Weed pulled — the bed is clear again.');
    }
    return;
  }
  // A ripe crop is always one click from harvest, whatever tool is in hand.
  if (plot.crop && isRipe(plot, g.day)) {
    const pay = g.harvest(plot);
    if (pay > 0) {
      sounds.harvest();
      say(`Harvested! +$${pay}`);
    }
    return;
  }
  if (plot.crop && view.tool === 'can') {
    if (g.water(plot)) {
      sounds.water();
      say('Watered — it will grow overnight.');
    } else if (g.waterLeft === 0) {
      sounds.error();
      say('The can is empty — it refills at dawn.');
    } else {
      say('Already soaked — it will grow overnight.');
    }
    return;
  }
  if (!plot.crop && view.tool === 'seed') {
    if (g.plant(plot, view.selectedSeed)) {
      sounds.plant();
      say(`Planted ${CROPS[view.selectedSeed].name}. Water it!`);
    } else if (g.seeds[view.selectedSeed] <= 0) {
      sounds.error();
      say(`Out of ${CROPS[view.selectedSeed].name} seeds — buy more below.`);
    }
    return;
  }
  if (plot.crop && view.tool === 'harvest') {
    sounds.error();
    say('Not ripe yet — water it and wait for a new day.');
  }
}

function endDay() {
  const g = view.garden;
  if (g.yearOver) return;
  const ripeBefore = g.ripeCount();
  g.endDay();
  if (g.yearOver) {
    sounds.yearEnd();
    say('The year is done!');
  } else {
    sounds.dawn();
    say(ripeBefore > 0
      ? `Day ${g.day} dawns — ${ripeBefore} ripe crop${ripeBefore > 1 ? 's' : ''} waited, the can is full.`
      : `Day ${g.day} dawns — the can is full, the soil remembers yesterday's water.`);
  }
}

canvas.addEventListener('mousemove', (ev) => {
  const p = canvasPoint(ev);
  view.mouse = p;
  view.hover = plotAtPoint(p.x, p.y);
});

canvas.addEventListener('click', (ev) => {
  const p = canvasPoint(ev);
  view.mouse = p;
  if (!view.started) {
    view.started = true;
    sounds.ensure();
    say('Welcome! Plant a seed in an empty bed.');
    return;
  }
  const g = view.garden;
  if (g.yearOver) return;
  const end = endDayRect();
  if (p.x >= end.x && p.x <= end.x + end.w && p.y >= end.y && p.y <= end.y + end.h) {
    endDay();
    return;
  }
  const tool = toolAtPoint(p.x, p.y);
  if (tool) {
    view.tool = tool;
    if (tool === 'seed') say(`Planting ${CROPS[view.selectedSeed].name} — pick a seed below.`);
    if (tool === 'can') say('Watering can in hand — click a bed to water it.');
    if (tool === 'harvest') say('Harvest basket ready — click a ripe crop.');
    return;
  }
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const buy = buyButtonRect(i);
    if (p.x >= buy.x && p.x <= buy.x + buy.w && p.y >= buy.y && p.y <= buy.y + buy.h) {
      const key = CROP_ORDER[i];
      if (g.buySeed(key)) {
        sounds.coin();
        say(`Bought one ${CROPS[key].name} seed for $${CROPS[key].seedCost}.`);
      } else {
        sounds.error();
        say('Not enough coins for that seed yet.');
      }
      return;
    }
    const row = seedRowRect(i);
    if (p.x >= row.x && p.x <= row.x + row.w && p.y >= row.y && p.y <= row.y + row.h) {
      view.selectedSeed = CROP_ORDER[i];
      view.tool = 'seed';
      say(`Planting ${CROPS[CROP_ORDER[i]].name} — click an empty bed.`);
      return;
    }
  }
  const plot = plotAtPoint(p.x, p.y);
  if (plot) actOnPlot(plot.row, plot.col);
});

window.addEventListener('keydown', (ev) => {
  const g = view.garden;
  const k = ev.key.toLowerCase();
  if (k === 'm') {
    view.muted = sounds.toggleMute();
    return;
  }
  if (!view.started && (k === 'enter' || k === ' ')) {
    view.started = true;
    sounds.ensure();
    return;
  }
  if (g.yearOver) {
    if (k === 'r') {
      view.garden = new Garden(SEED);
      if (SHOT) applyShot(SHOT);
      view.started = true;
      say('A new year, fresh beds.');
    }
    return;
  }
  if (k === 'p') {
    view.paused = !view.paused;
    return;
  }
  if (view.paused) return;
  if (k >= '1' && k <= '5') {
    view.selectedSeed = CROP_ORDER[Number(k) - 1];
    view.tool = 'seed';
    say(`Planting ${CROPS[view.selectedSeed].name} — click an empty bed.`);
  } else if (k === 'c' || k === 'w') {
    view.tool = 'can';
    say('Watering can in hand — click a bed to water it.');
  } else if (k === 'h') {
    view.tool = 'harvest';
    say('Harvest basket ready — click a ripe crop.');
  } else if (k === ' ' || k === 'enter') {
    ev.preventDefault();
    endDay();
  }
});

let frames = 0;
function frame(now) {
  if (view.message && now > messageUntil && !SHOT) view.message = '';
  if (!view.paused) drawGame(ctx, view);
  frames += 1;
  if (frames === 3) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
