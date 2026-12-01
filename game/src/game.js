// Sprout Season — game.js
// The game loop, the screen state machine (title / play / end), mouse and
// keyboard input, and the deterministic screenshot setups (?shot= + seed).
// It wires garden.js (rules) to render.js (drawing) and audio.js (sound).

import { CANVAS_WIDTH, CANVAS_HEIGHT, CROPS, TOOLS, TOTAL_DAYS } from './config.js';
import {
  createGarden,
  plantSeed,
  waterPlot,
  harvestPlot,
  pullWeed,
  buySeed,
  endDay,
} from './garden.js';
import { makeSoundBoard } from './audio.js';
import {
  LAYOUT,
  plotRect,
  toolButtonRect,
  seedRowRect,
  seedBuyRect,
  drawScene,
} from './render.js';

const CROP_KEYS = { q: 'radish', w: 'lettuce', e: 'carrot', r: 'tomato', t: 'pumpkin' };

function pointIn(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function hitPlot(x, y) {
  for (let i = 0; i < 12; i++) {
    if (pointIn(plotRect(i), x, y)) return i;
  }
  return -1;
}

// Deterministic scenes for screenshots: ?shot=start|play|harvest|end&seed=N.
// Each one builds a garden that shows the game at its best, with the same
// numbers every time it loads.
export function applyShotSetup(state, shot) {
  const view = { tool: 'plant', selectedCrop: 'radish', mouse: { x: 640, y: 360, inside: false } };
  const setPlot = (index, cropId, growth, moisture = 0, weed = false) => {
    const plot = state.plots[index];
    plot.crop = cropId;
    plot.growth = growth;
    plot.moisture = moisture;
    plot.weed = weed;
  };
  if (shot === 'start') {
    state.day = 1;
    state.coins = 20;
    state.waterLeft = 12;
    setPlot(0, 'radish', 2);
    setPlot(1, 'lettuce', 1, 2);
    setPlot(2, 'carrot', 2, 2);
    setPlot(3, 'tomato', 0, 2);
    setPlot(4, 'pumpkin', 1, 0);
    setPlot(5, 'radish', 0, 0);
    setPlot(6, 'lettuce', 2, 2);
    setPlot(7, 'carrot', 0, 0);
    view.tool = 'plant';
    view.selectedCrop = 'radish';
    return view;
  }
  if (shot === 'play') {
    state.day = 6;
    state.coins = 45;
    state.waterLeft = 8;
    state.earned = 45;
    state.harvested = { radish: 3, lettuce: 2, carrot: 1, tomato: 1, pumpkin: 0 };
    state.totalHarvested = 7;
    setPlot(0, 'radish', 2);
    setPlot(1, 'lettuce', 1, 2);
    setPlot(2, 'carrot', 2, 2);
    setPlot(3, 'tomato', 4, 2);
    setPlot(4, 'pumpkin', 2, 2);
    setPlot(5, 'tomato', 1, 0);
    setPlot(6, 'lettuce', 3, 2);
    setPlot(7, 'radish', 0, 0);
    setPlot(8, 'carrot', 3, 2);
    setPlot(9, 'pumpkin', 0, 0, true);
    view.tool = 'water';
    view.selectedCrop = 'tomato';
    const ripeTomato = plotRect(3);
    view.mouse = { x: ripeTomato.x + ripeTomato.w / 2, y: ripeTomato.y + ripeTomato.h / 2, inside: true };
    view.hoverPlot = 3;
    state.message = 'Summer day 6 — water the tomato, it is ripe and worth double.';
    return view;
  }
  if (shot === 'harvest') {
    state.day = 11;
    state.coins = 60;
    state.waterLeft = 10;
    state.earned = 96;
    state.harvested = { radish: 6, lettuce: 4, carrot: 5, tomato: 3, pumpkin: 2 };
    state.totalHarvested = 20;
    setPlot(0, 'pumpkin', 5, 2);
    setPlot(1, 'pumpkin', 5, 2);
    setPlot(2, 'tomato', 4, 2);
    setPlot(3, 'carrot', 3, 2);
    setPlot(4, 'lettuce', 1, 0);
    setPlot(5, 'radish', 2, 0);
    setPlot(6, 'pumpkin', 3, 2);
    setPlot(7, 'carrot', 0, 0);
    view.tool = 'harvest';
    view.selectedCrop = 'pumpkin';
    const ripePumpkin = plotRect(0);
    view.mouse = { x: ripePumpkin.x + ripePumpkin.w / 2, y: ripePumpkin.y + ripePumpkin.h / 2, inside: true };
    view.hoverPlot = 0;
    state.message = 'Autumn day 11 — pumpkins are the star crop: $18 becomes $36.';
    return view;
  }
  if (shot === 'end') {
    state.day = TOTAL_DAYS;
    state.yearOver = true;
    state.coins = 180;
    state.earned = 214;
    state.totalHarvested = 31;
    state.harvested = { radish: 9, lettuce: 7, carrot: 6, tomato: 5, pumpkin: 4 };
    setPlot(0, 'pumpkin', 5, 0);
    setPlot(1, 'tomato', 4, 0);
    setPlot(2, 'carrot', 3, 0);
    setPlot(3, 'lettuce', 3, 0);
    view.tool = 'harvest';
    return view;
  }
  return view;
}

export function startGame(canvas) {
  const ctx = canvas.getContext('2d');
  const sounds = makeSoundBoard();
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || '20261201');
  const shot = params.get('shot');
  const state = createGarden(seed);
  let screen = 'title';
  let tool = 'plant';
  let selectedCrop = 'radish';
  let mouse = { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2, inside: false };
  let hoverPlot = -1;
  let shotMode = false;

  if (shot) {
    shotMode = true;
    const setup = applyShotSetup(state, shot);
    tool = setup.tool;
    selectedCrop = setup.selectedCrop;
    mouse = setup.mouse;
    hoverPlot = setup.hoverPlot ?? -1;
    screen = shot === 'start' ? 'title' : shot === 'end' ? 'end' : 'play';
  }

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
    };
  }

  function applyTool(index) {
    if (tool === 'plant') {
      const res = plantSeed(state, index, selectedCrop);
      if (res.ok) sounds.plant();
      else sounds.error();
      return;
    }
    if (tool === 'water') {
      const res = waterPlot(state, index);
      if (res.ok) sounds.water();
      else sounds.error();
      return;
    }
    if (tool === 'harvest') {
      const res = harvestPlot(state, index);
      if (res.ok) {
        sounds.harvest();
        sounds.coin();
      } else sounds.error();
      return;
    }
    if (tool === 'weed') {
      const res = pullWeed(state, index);
      if (res.ok) sounds.weed();
      else sounds.error();
    }
  }

  function endTheDay() {
    const res = endDay(state);
    if (!res.ok) {
      sounds.error();
      return;
    }
    if (state.yearOver) {
      screen = 'end';
      sounds.fanfare();
    } else {
      sounds.dawn();
    }
  }

  function restart() {
    const fresh = createGarden(seed);
    Object.assign(state, fresh);
    state.plots = fresh.plots;
    screen = 'title';
    tool = 'plant';
    selectedCrop = 'radish';
  }

  canvas.addEventListener('mousemove', (event) => {
    const pos = canvasPos(event);
    mouse = { x: pos.x, y: pos.y, inside: true };
    hoverPlot = hitPlot(pos.x, pos.y);
  });

  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
    hoverPlot = -1;
  });

  canvas.addEventListener('click', (event) => {
    sounds.unlock();
    const pos = canvasPos(event);
    if (screen === 'title') {
      screen = 'play';
      sounds.click();
      return;
    }
    if (screen === 'end' || state.yearOver) return;
    if (pointIn(LAYOUT.endDay, pos.x, pos.y)) {
      endTheDay();
      return;
    }
    for (let i = 0; i < TOOLS.length; i++) {
      if (pointIn(toolButtonRect(i), pos.x, pos.y)) {
        tool = TOOLS[i].id;
        sounds.click();
        return;
      }
    }
    for (let i = 0; i < CROPS.length; i++) {
      if (pointIn(seedBuyRect(i), pos.x, pos.y)) {
        const res = buySeed(state, CROPS[i].id);
        if (res.ok) sounds.coin();
        else sounds.error();
        return;
      }
      if (pointIn(seedRowRect(i), pos.x, pos.y)) {
        selectedCrop = CROPS[i].id;
        tool = 'plant';
        sounds.click();
        return;
      }
    }
    const plot = hitPlot(pos.x, pos.y);
    if (plot >= 0) applyTool(plot);
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (screen === 'title' && (key === 'enter' || key === ' ')) {
      screen = 'play';
      sounds.unlock();
      sounds.click();
      return;
    }
    if ((screen === 'end' || state.yearOver) && key === 'r') {
      restart();
      return;
    }
    if (screen !== 'play') return;
    if (key === 'enter' || key === ' ') {
      event.preventDefault();
      endTheDay();
      return;
    }
    const toolIndex = ['1', '2', '3', '4'].indexOf(key);
    if (toolIndex >= 0) {
      tool = TOOLS[toolIndex].id;
      sounds.click();
      return;
    }
    if (CROP_KEYS[key]) {
      selectedCrop = CROP_KEYS[key];
      tool = 'plant';
      sounds.click();
      return;
    }
    if (key === 'm') {
      const muted = sounds.toggleMute();
      state.message = muted ? 'Sound off. Press M to turn it back on.' : 'Sound on.';
    }
  });

  function frame() {
    const view = {
      state,
      screen,
      tool,
      selectedCrop,
      mouse,
      hoverPlot,
      shotMode,
    };
    drawScene(ctx, view);
    // Cursor: hide the native pointer over the garden while watering, the
    // drawn can is the cursor then.
    canvas.style.cursor =
      screen === 'play' && tool === 'water' && hoverPlot >= 0 ? 'none' : 'default';
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { state, sounds };
}
