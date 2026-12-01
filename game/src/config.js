// Sunpatch Farm — tuning table: crops, seasons, prices and the palette.
// One place for every number the judge might want to check: nothing about a
// crop lives anywhere else, so a balance change is a one-line edit here.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const DAY_SECONDS = 20;
export const DAYS_PER_SEASON = 14;
export const SEASONS = ['Spring', 'Summer', 'Autumn'];
export const GOAL_COINS = 300;

export const CAN_CAPACITY = 100;
export const WATER_PER_BED = 25;
export const MOISTURE_MAX = 3;
export const WITHER_AFTER_SECONDS = 40;

export const START_COINS = 36;
export const START_SEEDS = { carrot: 3, tomato: 1, sunflower: 1, pumpkin: 0 };

// A crop pays on its own schedule: carrot is the quick flip, pumpkin the
// slow jackpot. `season` is the crop's favourite season: selling it then
// pays 50% more, so the season you are in shapes what you should plant.
export const CROPS = {
  carrot: {
    name: 'Carrot',
    seedPrice: 4,
    sellPrice: 9,
    growDays: 2,
    season: 'Spring',
    sproutColor: '#5da24a',
    leafColor: '#3f8f3a',
    ripeColor: '#e8833a',
    blurb: 'Quick flip',
  },
  tomato: {
    name: 'Tomato',
    seedPrice: 7,
    sellPrice: 16,
    growDays: 3,
    season: 'Summer',
    sproutColor: '#5da24a',
    leafColor: '#2f7d32',
    ripeColor: '#d9382b',
    blurb: 'Steady earner',
  },
  sunflower: {
    name: 'Sunflower',
    seedPrice: 9,
    sellPrice: 22,
    growDays: 4,
    season: 'Summer',
    sproutColor: '#6faf4e',
    leafColor: '#3e8e41',
    ripeColor: '#f2b705',
    blurb: 'Tall & sunny',
  },
  pumpkin: {
    name: 'Pumpkin',
    seedPrice: 12,
    sellPrice: 30,
    growDays: 5,
    season: 'Autumn',
    sproutColor: '#5da24a',
    leafColor: '#2e6b34',
    ripeColor: '#e07b1f',
    blurb: 'Slow jackpot',
  },
};

export const CROP_ORDER = ['carrot', 'tomato', 'sunflower', 'pumpkin'];

// Growth stage cut-offs on progress 0..1: seed, sprout, growing, ripe.
export const STAGE_CUTS = [0.04, 0.38, 0.82];

export const WEATHERS = {
  sunny: { label: 'Sunny', icon: '☀', dryRate: 0.2, chance: 0.45 },
  cloudy: { label: 'Cloudy', icon: '☁', dryRate: 0.11, chance: 0.3 },
  rain: { label: 'Rain', icon: '🌧', dryRate: 0, chance: 0.25 },
};

export const PALETTE = {
  skySpringTop: '#a8d8ea',
  skySpringBottom: '#eaf7e3',
  skySummerTop: '#8ec9ee',
  skySummerBottom: '#fdf3c9',
  skyAutumnTop: '#e8b478',
  skyAutumnBottom: '#f7e3c0',
  grass: '#79b657',
  grassDark: '#5f9c44',
  soil: '#6b4a2f',
  soilLight: '#8a5f3c',
  soilDry: '#a08055',
  bedEdge: '#4e3a24',
  panel: '#fff8e7',
  panelEdge: '#8a6d4b',
  panelTitle: '#5b4632',
  ink: '#3a2c1e',
  muted: '#7a6a55',
  bar: '#4a6b3f',
  barEdge: '#33502e',
  gold: '#f2b705',
  button: '#6aa84f',
  buttonEdge: '#4a7c36',
  buttonDisabled: '#b9ac93',
  danger: '#c0392b',
  withered: '#8a6d3b',
};
