// Sprout Season — the garden itself: plots, planting, watering, growth,
// weeds, harvest and the day/season clock. No drawing here; render.js
// reads this state and paints it.

import { CROPS, CROP_ORDER, DAYS_PER_SEASON, SEASONS, TUNING } from './config.js';
import { makeRng, shuffle } from './rng.js';

export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length;

export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function seasonDayOf(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function isWinter(day) {
  return seasonOf(day).name === 'Winter';
}

// Watered days a crop needs to ripen on this day (winter adds one).
export function daysNeeded(cropKey, day) {
  return CROPS[cropKey].days + (isWinter(day) ? TUNING.winterExtraDay : 0);
}

// Growth stage of a plot: 0 seed, 1 sprout, 2 growing, 3 ripe.
export function stageOf(plot, day) {
  if (!plot.crop) return 0;
  const need = daysNeeded(plot.crop, day);
  const progress = plot.wateredDays / need;
  if (progress >= 1) return 3;
  if (progress >= 0.6) return 2;
  if (progress > 0) return 1;
  return 0;
}

export function isRipe(plot, day) {
  return Boolean(plot.crop) && stageOf(plot, day) === 3;
}

export function payoutOf(cropKey, day) {
  const base = CROPS[cropKey].price;
  return seasonOf(day).star === cropKey ? base * 2 : base;
}

export class Garden {
  constructor(seed) {
    this.rng = makeRng(seed);
    this.day = 1;
    this.coins = TUNING.startCoins;
    this.earned = 0;
    this.waterLeft = TUNING.canCapacity;
    this.seeds = { ...TUNING.startSeeds };
    this.harvested = {};
    for (const key of CROP_ORDER) this.harvested[key] = 0;
    this.totalHarvests = 0;
    this.harvestedToday = 0;
    this.bumperPaidToday = false;
    this.yearOver = false;
    this.plots = [];
    for (let i = 0; i < TUNING.rows * TUNING.cols; i += 1) {
      this.plots.push({ crop: null, wateredDays: 0, moisture: 0, weed: false });
    }
  }

  plotAt(row, col) {
    return this.plots[row * TUNING.cols + col];
  }

  canPlant(plot, cropKey) {
    return !this.yearOver && !plot.crop && !plot.weed && this.seeds[cropKey] > 0;
  }

  plant(plot, cropKey) {
    if (!this.canPlant(plot, cropKey)) return false;
    this.seeds[cropKey] -= 1;
    plot.crop = cropKey;
    plot.wateredDays = 0;
    return true;
  }

  canWater(plot) {
    return !this.yearOver && Boolean(plot.crop) && !isRipe(plot, this.day)
      && plot.moisture < TUNING.moistureMax && this.waterLeft > 0;
  }

  water(plot) {
    if (!this.canWater(plot)) return false;
    plot.moisture = TUNING.moistureMax;
    this.waterLeft -= 1;
    return true;
  }

  harvest(plot) {
    if (!isRipe(plot, this.day)) return 0;
    const cropKey = plot.crop;
    const pay = payoutOf(cropKey, this.day);
    this.coins += pay;
    this.earned += pay;
    this.harvested[cropKey] += 1;
    this.totalHarvests += 1;
    this.harvestedToday += 1;
    plot.crop = null;
    plot.wateredDays = 0;
    if (this.harvestedToday >= TUNING.bumperHarvests && !this.bumperPaidToday) {
      this.bumperPaidToday = true;
      this.coins += TUNING.bumperBonus;
      this.earned += TUNING.bumperBonus;
      return pay + TUNING.bumperBonus;
    }
    return pay;
  }

  pullWeed(plot) {
    if (!plot.weed) return false;
    plot.weed = false;
    return true;
  }

  buySeed(cropKey) {
    const cost = CROPS[cropKey].seedCost;
    if (this.yearOver || this.coins < cost) return false;
    this.coins -= cost;
    this.seeds[cropKey] += 1;
    return true;
  }

  ripeCount() {
    return this.plots.filter((p) => isRipe(p, this.day)).length;
  }

  // Night falls: watered crops grow, soil dries, weeds sprout, the can
  // refills at the pond. Moisture carries between days — a plot watered
  // yesterday still grows today even if you never touch it.
  endDay() {
    if (this.yearOver) return;
    for (const plot of this.plots) {
      if (plot.crop && plot.moisture > 0) plot.wateredDays += 1;
      plot.moisture = Math.max(0, plot.moisture - 1);
    }
    const clear = shuffle(this.rng, this.plots.filter((p) => !p.weed));
    for (let i = 0; i < Math.min(TUNING.weedsPerDawn, clear.length); i += 1) {
      clear[i].weed = true;
    }
    this.waterLeft = TUNING.canCapacity;
    this.harvestedToday = 0;
    this.bumperPaidToday = false;
    this.day += 1;
    if (this.day > TOTAL_DAYS) this.yearOver = true;
  }

  // A headline for the year-end screen.
  gardenerTitle() {
    if (this.earned >= 220) return 'Master Gardener';
    if (this.earned >= 150) return 'Fine Gardener';
    if (this.earned >= 90) return 'Keen Gardener';
    if (this.earned >= 40) return 'Sprouting Gardener';
    return 'First-Season Gardener';
  }
}
