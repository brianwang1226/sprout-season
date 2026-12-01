// Sprout Season — garden.js
// The whole game state and its rules, with no DOM and no canvas in it:
// plots, planting, watering, overnight growth, weeds, harvest, shop, days.
// game.js drives it; render.js draws it; Node tests import it directly.

import {
  CROPS,
  CROP_BY_ID,
  PLOT_COUNT,
  TOTAL_DAYS,
  START_COINS,
  START_SEEDS,
  WATER_TANK,
  DAILY_BONUS_COUNT,
  DAILY_BONUS_COINS,
  MAX_WEEDS_PER_DAWN,
  MOISTURE_AFTER_WATERING,
  daysToRipen,
  starPrice,
} from './config.js';
import { makeRng, shuffleCopy } from './rng.js';

export function createGarden(seed = 20261201) {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i++) {
    plots.push({ crop: null, growth: 0, moisture: 0, weed: false });
  }
  return {
    day: 1,
    coins: START_COINS,
    earned: 0,
    seeds: { ...START_SEEDS },
    harvested: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    plots,
    waterLeft: WATER_TANK,
    harvestedToday: 0,
    bonusPaidToday: false,
    yearOver: false,
    totalHarvested: 0,
    message: 'Plant a seed, water it, and watch it grow.',
    rng: makeRng(seed),
  };
}

export function isRipe(state, plot) {
  if (!plot.crop) return false;
  return plot.growth >= daysToRipen(CROP_BY_ID[plot.crop], state.day);
}

// Growth stage shown on screen: 0 seed, 1 sprout, 2 growing, 3 ripe.
export function growthStage(state, plot) {
  if (!plot.crop) return -1;
  if (isRipe(state, plot)) return 3;
  const need = daysToRipen(CROP_BY_ID[plot.crop], state.day);
  const progress = need === 0 ? 1 : plot.growth / need;
  if (progress <= 0) return 0;
  if (progress < 0.6) return 1;
  return 2;
}

export function plantSeed(state, index, cropId) {
  const plot = state.plots[index];
  const crop = CROP_BY_ID[cropId];
  if (!plot || !crop) return { ok: false, reason: 'No such bed or crop.' };
  if (state.yearOver) return { ok: false, reason: 'The year is over.' };
  if (plot.crop) return { ok: false, reason: 'That bed is already planted.' };
  if (plot.weed) return { ok: false, reason: 'Pull the weed first.' };
  if ((state.seeds[cropId] || 0) <= 0) return { ok: false, reason: `No ${crop.name} seeds left — buy more.` };
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.moisture = 0;
  state.message = `${crop.name} planted. Water it so it grows overnight.`;
  return { ok: true, crop: cropId };
}

export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (!plot) return { ok: false, reason: 'No such bed.' };
  if (state.yearOver) return { ok: false, reason: 'The year is over.' };
  if (!plot.crop) return { ok: false, reason: 'Nothing planted here to water.' };
  if (state.waterLeft <= 0) return { ok: false, reason: 'The can is empty — it refills at dawn.' };
  if (plot.moisture >= MOISTURE_AFTER_WATERING) {
    return { ok: false, reason: 'This soil is already soaked.' };
  }
  state.waterLeft -= 1;
  plot.moisture = MOISTURE_AFTER_WATERING;
  state.message = 'Watered. Damp soil grows crops overnight.';
  return { ok: true };
}

export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.crop) return { ok: false, reason: 'Nothing to harvest here.' };
  if (state.yearOver) return { ok: false, reason: 'The year is over.' };
  if (!isRipe(state, plot)) return { ok: false, reason: 'Not ripe yet — give it another day.' };
  const crop = CROP_BY_ID[plot.crop];
  const price = starPrice(crop, state.day);
  const star = price > crop.price;
  let bonus = 0;
  state.coins += price;
  state.earned += price;
  state.harvested[crop.id] += 1;
  state.totalHarvested += 1;
  state.harvestedToday += 1;
  if (state.harvestedToday === DAILY_BONUS_COUNT && !state.bonusPaidToday) {
    bonus = DAILY_BONUS_COINS;
    state.bonusPaidToday = true;
    state.coins += bonus;
    state.earned += bonus;
  }
  plot.crop = null;
  plot.growth = 0;
  plot.moisture = 0;
  state.message = star
    ? `${crop.name} harvested — star crop! +$${price}${bonus ? `, daily bonus +$${bonus}` : ''}`
    : `${crop.name} harvested! +$${price}${bonus ? `, daily bonus +$${bonus}` : ''}`;
  return { ok: true, crop: crop.id, coins: price, star, bonus };
}

export function pullWeed(state, index) {
  const plot = state.plots[index];
  if (!plot) return { ok: false, reason: 'No such bed.' };
  if (!plot.weed) return { ok: false, reason: 'No weed here.' };
  plot.weed = false;
  state.message = 'Weed pulled. The bed can grow again.';
  return { ok: true };
}

export function buySeed(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return { ok: false, reason: 'No such crop.' };
  if (state.yearOver) return { ok: false, reason: 'The year is over.' };
  if (state.coins < crop.seedCost) {
    return { ok: false, reason: `Need $${crop.seedCost} for a ${crop.name} seed.` };
  }
  state.coins -= crop.seedCost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  state.message = `Bought one ${crop.name} seed for $${crop.seedCost}.`;
  return { ok: true };
}

function sproutWeeds(state) {
  const candidates = state.plots.map((p, i) => i).filter((i) => !state.plots[i].weed);
  const order = shuffleCopy(state.rng, candidates);
  const count = Math.min(MAX_WEEDS_PER_DAWN, order.length);
  const grown = [];
  for (let k = 0; k < count; k++) {
    state.plots[order[k]].weed = true;
    grown.push(order[k]);
  }
  return grown;
}

// End the day: watered crops grow overnight, weeds sprout, the can refills,
// and the calendar moves on. Returns a summary of what the dawn did.
export function endDay(state) {
  if (state.yearOver) return { ok: false, reason: 'The year is over.' };
  let grew = 0;
  let blocked = 0;
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    if (plot.weed) {
      blocked += 1;
      continue;
    }
    if (plot.moisture > 0) {
      plot.growth += 1;
      plot.moisture -= 1;
      grew += 1;
    }
  }
  const weeds = sproutWeeds(state);
  state.waterLeft = WATER_TANK;
  state.harvestedToday = 0;
  state.bonusPaidToday = false;
  if (state.day >= TOTAL_DAYS) {
    state.yearOver = true;
    state.message = 'The year is done! See how your garden did.';
  } else {
    state.day += 1;
    const bits = [];
    if (grew > 0) bits.push(`${grew} crop${grew > 1 ? 's' : ''} grew`);
    if (weeds.length > 0) bits.push(`${weeds.length} weed${weeds.length > 1 ? 's' : ''} sprouted`);
    if (blocked > 0) bits.push(`${blocked} blocked by weeds`);
    state.message = bits.length > 0 ? `Dawn of day ${state.day}. ${bits.join(', ')}.` : `Dawn of day ${state.day}.`;
  }
  return { ok: true, grew, weeds, blocked, yearOver: state.yearOver };
}

export function bestCrop(state) {
  let best = null;
  let bestCount = 0;
  for (const crop of CROPS) {
    if (state.harvested[crop.id] > bestCount) {
      bestCount = state.harvested[crop.id];
      best = crop;
    }
  }
  return best ? { crop: best, count: bestCount } : null;
}

export function ripeCount(state) {
  return state.plots.filter((p) => isRipe(state, p)).length;
}
