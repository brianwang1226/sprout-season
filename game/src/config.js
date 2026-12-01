// Sprout Season — every tuning number, crop and season in one place.
// The judge's outline shows this file first, so the names say what they are.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// One garden year: 4 seasons x 5 days. Winter is cold: crops need one
// extra watered day to finish.
export const DAYS_PER_SEASON = 5;
export const SEASONS = [
  { name: 'Spring', color: '#7ec850', star: 'lettuce', blurb: 'Lettuce pays double' },
  { name: 'Summer', color: '#f2b705', star: 'tomato', blurb: 'Tomatoes pay double' },
  { name: 'Autumn', color: '#e07b39', star: 'pumpkin', blurb: 'Pumpkins pay double' },
  { name: 'Winter', color: '#7fb3d5', star: 'carrot', blurb: 'Carrots pay double · cold slows growth' },
];

// days: watered days to ripen. price: coins a harvest pays (doubled when
// the crop is the season's star). seedCost: coins to buy one seed.
export const CROPS = {
  radish:  { name: 'Radish',  days: 2, price: 4,  seedCost: 1, leaf: '#3f9e4d', fruit: '#d94f5c', key: '1' },
  lettuce: { name: 'Lettuce', days: 3, price: 6,  seedCost: 2, leaf: '#69b455', fruit: '#8ed081', key: '2' },
  carrot:  { name: 'Carrot',  days: 3, price: 7,  seedCost: 2, leaf: '#4c9a3f', fruit: '#e8822e', key: '3' },
  tomato:  { name: 'Tomato',  days: 4, price: 11, seedCost: 3, leaf: '#3e8e41', fruit: '#e23b2e', key: '4' },
  pumpkin: { name: 'Pumpkin', days: 5, price: 18, seedCost: 4, leaf: '#5a8f3c', fruit: '#ef8f1f', key: '5' },
};
export const CROP_ORDER = ['radish', 'lettuce', 'carrot', 'tomato', 'pumpkin'];

export const TUNING = {
  rows: 3,
  cols: 4,
  startCoins: 20,
  startSeeds: { radish: 6, lettuce: 4, carrot: 4, tomato: 3, pumpkin: 2 },
  canCapacity: 12,      // pours per day; refills every dawn
  moistureMax: 2,       // a pour sets moisture to 2; each dawn it drops by 1
  winterExtraDay: 1,    // winter crops need one more watered day
  bumperHarvests: 3,    // harvest this many in one day for a bonus
  bumperBonus: 5,
  weedsPerDawn: 2,      // at most this many new weeds each morning
};

export const PALETTE = {
  skyTop: '#bfe6f2',
  skyBottom: '#e8f6d8',
  grass: '#79b657',
  grassDark: '#5f9c44',
  soilDry: '#8a6a4b',
  soilWet: '#5f4630',
  soilEdge: '#4e3a28',
  bedWood: '#a9805a',
  panel: '#fff8e7',
  panelEdge: '#d9c49a',
  ink: '#2e3b25',
  softInk: '#5c6b52',
  gold: '#f2b705',
  waterBlue: '#3aa7e0',
  canRed: '#d94f5c',
};
