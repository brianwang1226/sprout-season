// Sprout Season — config.js
// Every tunable number, crop, season and colour in one place.
// Nothing here touches the DOM or the canvas; garden.js and render.js read it.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const PLOT_ROWS = 3;
export const PLOT_COLS = 4;
export const PLOT_COUNT = PLOT_ROWS * PLOT_COLS;

export const DAYS_PER_SEASON = 5;
export const SEASON_COUNT = 4;
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASON_COUNT;

export const START_COINS = 20;
export const WATER_TANK = 12;
export const DAILY_BONUS_COUNT = 3;
export const DAILY_BONUS_COINS = 5;
export const MAX_WEEDS_PER_DAWN = 2;
export const MOISTURE_AFTER_WATERING = 2;

export const START_SEEDS = {
  radish: 6,
  lettuce: 4,
  carrot: 4,
  tomato: 3,
  pumpkin: 2,
};

// One entry per crop. days = nights of watered growth to ripen (winter adds one).
// price = coins paid on harvest; seedCost = coins to buy one more seed.
// leaf / fruit / stem colours drive every drawing of the plant.
export const CROPS = [
  {
    id: 'radish',
    name: 'Radish',
    days: 2,
    price: 4,
    seedCost: 1,
    blurb: 'Quick and cheap',
    leaf: '#3f9e4d',
    stem: '#2e7d32',
    fruit: '#e14b6a',
    fruitDark: '#b03050',
    soil: '#6b4226',
  },
  {
    id: 'lettuce',
    name: 'Lettuce',
    days: 3,
    price: 6,
    seedCost: 2,
    blurb: 'Leafy spring star',
    leaf: '#7cc24a',
    stem: '#4c8a2f',
    fruit: '#a5d867',
    fruitDark: '#7fb844',
    soil: '#6b4226',
  },
  {
    id: 'carrot',
    name: 'Carrot',
    days: 3,
    price: 7,
    seedCost: 2,
    blurb: 'Sweet winter star',
    leaf: '#4da34d',
    stem: '#2e7d32',
    fruit: '#f08a1d',
    fruitDark: '#d96f0e',
    soil: '#6b4226',
  },
  {
    id: 'tomato',
    name: 'Tomato',
    days: 4,
    price: 11,
    seedCost: 3,
    blurb: 'Summer star, big pay',
    leaf: '#3c8f3e',
    stem: '#2e6b2e',
    fruit: '#e53935',
    fruitDark: '#b71c1c',
    soil: '#6b4226',
  },
  {
    id: 'pumpkin',
    name: 'Pumpkin',
    days: 5,
    price: 18,
    seedCost: 4,
    blurb: 'Slow autumn star',
    leaf: '#4e9a3d',
    stem: '#33691e',
    fruit: '#ff8f00',
    fruitDark: '#e65100',
    soil: '#6b4226',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const SEASONS = [
  {
    name: 'Spring',
    star: 'lettuce',
    skyTop: '#a8d8f0',
    skyBottom: '#dff3d8',
    grass: '#7ec850',
    grassDark: '#5da83a',
    accent: '#ff8fb3',
  },
  {
    name: 'Summer',
    star: 'tomato',
    skyTop: '#8ec9ee',
    skyBottom: '#fff3b0',
    grass: '#5fb53f',
    grassDark: '#46912c',
    accent: '#ff7043',
  },
  {
    name: 'Autumn',
    star: 'pumpkin',
    skyTop: '#f2c184',
    skyBottom: '#ffe9c4',
    grass: '#c98f3d',
    grassDark: '#a86f28',
    accent: '#ff8f00',
  },
  {
    name: 'Winter',
    star: 'carrot',
    skyTop: '#b8cfe8',
    skyBottom: '#eef4fb',
    grass: '#a9c6a0',
    grassDark: '#8aa983',
    accent: '#7fb3e8',
  },
];

export function seasonOf(day) {
  const index = Math.min(SEASON_COUNT - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[index];
}

export function seasonIndexOf(day) {
  return Math.min(SEASON_COUNT - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function daysToRipen(crop, day) {
  return crop.days + (seasonOf(day).name === 'Winter' ? 1 : 0);
}

export function starPrice(crop, day) {
  return seasonOf(day).star === crop.id ? crop.price * 2 : crop.price;
}

export function isStarCrop(crop, day) {
  return seasonOf(day).star === crop.id;
}

export const PALETTE = {
  panel: '#fff8e7',
  panelEdge: '#c9a86a',
  ink: '#3a2a18',
  inkSoft: '#6d5a3d',
  topBar: '#2f5233',
  topBarText: '#fffbe8',
  button: '#ffb300',
  buttonText: '#4a2c00',
  buttonEdge: '#b97e00',
  danger: '#c62828',
  gold: '#ffb300',
  water: '#29b6f6',
  waterDark: '#0277bd',
  soil: '#7a4a21',
  soilDark: '#5d3413',
  soilWet: '#4e2c0e',
  bedEdge: '#4e3421',
  weed: '#558b2f',
  titleShade: 'rgba(20, 40, 20, 0.55)',
};

export const TOOLS = [
  { id: 'plant', name: 'Plant', key: '1', hint: 'Click a bed to plant the chosen seed' },
  { id: 'water', name: 'Water', key: '2', hint: 'Click a bed to water it (12 pours a day)' },
  { id: 'harvest', name: 'Harvest', key: '3', hint: 'Click a ripe crop to pick it for coins' },
  { id: 'weed', name: 'Pull weed', key: '4', hint: 'Click a weed to pull it out' },
];

export const GRADES = [
  { min: 300, title: 'Legendary Gardener' },
  { min: 200, title: 'Fine Gardener' },
  { min: 120, title: 'Steady Gardener' },
  { min: 60, title: 'Sprouting Gardener' },
  { min: 0, title: 'First-Season Gardener' },
];

export function gradeFor(earned) {
  for (const g of GRADES) {
    if (earned >= g.min) return g.title;
  }
  return GRADES[GRADES.length - 1].title;
}
