// Sunpatch Farm — the world: beds, growth, weather, days and seasons, the
// seed economy and the score. Pure simulation, no drawing and no DOM, so a
// headless smoke test can drive it end to end. All time is in seconds and
// the main loop steps it at a fixed 1/60.

import {
  CAN_CAPACITY,
  CROPS,
  CROP_ORDER,
  DAYS_PER_SEASON,
  DAY_SECONDS,
  GOAL_COINS,
  MOISTURE_MAX,
  SEASONS,
  STAGE_CUTS,
  START_COINS,
  START_SEEDS,
  WATER_PER_BED,
  WEATHERS,
  WITHER_AFTER_SECONDS,
} from './config.js';
import { mulberry32, weightedPick } from './random.js';

export const BED_COUNT = 12;

export function emptyBed() {
  return { crop: null, growth: 0, moisture: 0, drySeconds: 0, state: 'empty' };
}

export function createWorld(seed) {
  const rng = mulberry32(seed >>> 0);
  const world = {
    rng,
    seed: seed >>> 0,
    phase: 'title', // title | play | over
    paused: false,
    seasonIndex: 0,
    day: 1,
    dayTime: 0,
    weather: 'sunny',
    beds: Array.from({ length: BED_COUNT }, () => emptyBed()),
    seeds: { ...START_SEEDS },
    basket: { carrot: 0, tomato: 0, sunflower: 0, pumpkin: 0 },
    coins: START_COINS,
    earned: 0,
    harvests: 0,
    harvestedByCrop: { carrot: 0, tomato: 0, sunflower: 0, pumpkin: 0 },
    bedsTended: new Set(),
    canWater: CAN_CAPACITY,
    selectedBed: -1,
    selectedSeed: 'carrot',
    waterFx: null, // { bed, t } — a watering animation in progress
    message: '',
    messageT: 0,
    over: false,
    won: false,
  };
  rollWeather(world);
  return world;
}

export function seasonName(world) {
  return SEASONS[world.seasonIndex];
}

export function seasonDayLabel(world) {
  return `${seasonName(world)} · Day ${world.day}/${DAYS_PER_SEASON}`;
}

export function score(world) {
  return world.coins + world.harvests;
}

export function sellPriceOf(world, cropId) {
  const crop = CROPS[cropId];
  const inSeason = crop.season === seasonName(world);
  return inSeason ? Math.round(crop.sellPrice * 1.5) : crop.sellPrice;
}

export function basketValue(world) {
  let total = 0;
  for (const id of CROP_ORDER) total += world.basket[id] * sellPriceOf(world, id);
  return total;
}

export function growthStage(bed) {
  if (bed.state === 'withered') return 'withered';
  if (bed.state === 'ripe') return 'ripe';
  if (bed.growth < STAGE_CUTS[0]) return 'seed';
  if (bed.growth < STAGE_CUTS[1]) return 'sprout';
  if (bed.growth < STAGE_CUTS[2]) return 'growing';
  return 'mature';
}

export function rollWeather(world) {
  const chances = {};
  for (const key of Object.keys(WEATHERS)) chances[key] = WEATHERS[key].chance;
  world.weather = weightedPick(world.rng, chances);
  if (world.weather === 'rain') {
    for (const bed of world.beds) {
      if (bed.state === 'growing' || bed.state === 'ripe') bed.moisture = MOISTURE_MAX;
    }
    world.canWater = CAN_CAPACITY;
  }
}

export function startGame(world) {
  if (world.phase === 'title') world.phase = 'play';
}

export function restart(world) {
  const fresh = createWorld(world.seed + 1);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
  world.phase = 'play';
}

function say(world, text) {
  world.message = text;
  world.messageT = 3;
}

export function plantBed(world, index) {
  const bed = world.beds[index];
  if (!bed || bed.state !== 'empty') return false;
  const cropId = world.selectedSeed;
  if ((world.seeds[cropId] ?? 0) <= 0) {
    say(world, `No ${CROPS[cropId].name} seeds — buy some first!`);
    return false;
  }
  world.seeds[cropId] -= 1;
  bed.crop = cropId;
  bed.growth = 0;
  bed.moisture = 0;
  bed.drySeconds = 0;
  bed.state = 'growing';
  world.bedsTended.add(index);
  return true;
}

export function waterBed(world, index) {
  const bed = world.beds[index];
  if (!bed || (bed.state !== 'growing' && bed.state !== 'ripe')) return false;
  if (world.canWater < WATER_PER_BED) {
    say(world, 'Can is empty — click the well to refill!');
    return false;
  }
  world.canWater -= WATER_PER_BED;
  bed.moisture = MOISTURE_MAX;
  bed.drySeconds = 0;
  world.bedsTended.add(index);
  world.waterFx = { bed: index, t: 0.9 };
  return true;
}

export function harvestBed(world, index) {
  const bed = world.beds[index];
  if (!bed || bed.state !== 'ripe') return false;
  world.basket[bed.crop] += 1;
  world.harvests += 1;
  world.harvestedByCrop[bed.crop] += 1;
  world.beds[index] = emptyBed();
  world.bedsTended.add(index);
  say(world, `Harvested a ${CROPS[bed.crop]?.name ?? 'crop'}! Into the basket.`);
  return true;
}

export function clearBed(world, index) {
  const bed = world.beds[index];
  if (!bed || bed.state === 'empty') return false;
  world.beds[index] = emptyBed();
  say(world, 'Bed cleared.');
  return true;
}

export function buySeed(world, cropId) {
  const crop = CROPS[cropId];
  if (!crop) return false;
  if (world.coins < crop.seedPrice) {
    say(world, `Not enough coins for ${crop.name} seeds.`);
    return false;
  }
  world.coins -= crop.seedPrice;
  world.seeds[cropId] = (world.seeds[cropId] ?? 0) + 1;
  world.selectedSeed = cropId;
  return true;
}

export function sellAll(world) {
  const value = basketValue(world);
  if (value <= 0) {
    say(world, 'Basket is empty — nothing to sell.');
    return 0;
  }
  world.coins += value;
  world.earned += value;
  for (const id of CROP_ORDER) world.basket[id] = 0;
  say(world, `Sold the harvest for ${value} coins!`);
  return value;
}

export function refillCan(world) {
  if (world.canWater >= CAN_CAPACITY) {
    say(world, 'Can is already full.');
    return false;
  }
  world.canWater = CAN_CAPACITY;
  say(world, 'Can refilled at the well.');
  return true;
}

export function bestCrop(world) {
  let best = null;
  let bestCount = 0;
  for (const id of CROP_ORDER) {
    if (world.harvestedByCrop[id] > bestCount) {
      best = id;
      bestCount = world.harvestedByCrop[id];
    }
  }
  return best;
}

function endSeason(world) {
  world.phase = 'over';
  world.over = true;
  world.won = world.earned >= GOAL_COINS;
}

function advanceDay(world) {
  world.day += 1;
  world.dayTime = 0;
  if (world.day > DAYS_PER_SEASON) {
    world.day = 1;
    world.seasonIndex += 1;
    if (world.seasonIndex >= SEASONS.length) {
      endSeason(world);
      return;
    }
  }
  rollWeather(world);
}

// One fixed step (1/60 s). Growth only happens while a bed is watered; a
// bed left dry stalls, then withers after WITHER_AFTER_SECONDS of thirst.
export function tick(world, dt) {
  if (world.phase !== 'play' || world.paused) return;
  if (world.messageT > 0) world.messageT -= dt;
  if (world.waterFx) {
    world.waterFx.t -= dt;
    if (world.waterFx.t <= 0) world.waterFx = null;
  }
  const weather = WEATHERS[world.weather];
  for (const bed of world.beds) {
    if (bed.state !== 'growing' && bed.state !== 'ripe') continue;
    if (bed.moisture > 0) {
      bed.moisture = Math.max(0, bed.moisture - weather.dryRate * dt);
      bed.drySeconds = 0;
      if (bed.state === 'growing') {
        const crop = CROPS[bed.crop];
        const seasonBoost = crop.season === seasonName(world) ? 1.25 : 1;
        bed.growth += (dt / (crop.growDays * DAY_SECONDS)) * seasonBoost;
        if (bed.growth >= 1) {
          bed.growth = 1;
          bed.state = 'ripe';
        }
      }
    } else {
      bed.drySeconds += dt;
      if (bed.drySeconds >= WITHER_AFTER_SECONDS) bed.state = 'withered';
    }
  }
  world.dayTime += dt;
  if (world.dayTime >= DAY_SECONDS) advanceDay(world);
}
