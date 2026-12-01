// Sunpatch Farm — staged scenes for the screenshots (?shot=start|play|
// harvest|end). Each one builds a fixed, deterministic world state with a
// seeded RNG, so the four screenshots are reproducible renders of the real
// game: title over an empty spring garden; mid-season watering with mixed
// growth stages; a harvest day with ripe beds and a full basket; the
// end-of-season summary with its final score.

import { emptyBed } from './world.js';

function setBed(world, index, crop, growth, moisture, state) {
  world.beds[index] = { crop, growth, moisture, drySeconds: 0, state };
  world.bedsTended.add(index);
}

export function applyShot(world, shot) {
  if (shot === 'start') {
    // Title over an empty spring garden, day 1, sunny.
    world.phase = 'title';
    world.seasonIndex = 0;
    world.day = 1;
    world.dayTime = 2;
    world.weather = 'sunny';
    return true;
  }
  if (shot === 'play') {
    // Mid-season watering: Summer day 7, mixed growth stages, the can
    // pouring over a thirsty tomato bed, a half-full basket.
    world.phase = 'play';
    world.seasonIndex = 1;
    world.day = 7;
    world.dayTime = 9;
    world.weather = 'sunny';
    world.coins = 87;
    world.earned = 142;
    world.harvests = 9;
    world.canWater = 50;
    world.selectedSeed = 'tomato';
    world.selectedBed = 5;
    setBed(world, 0, 'carrot', 1, 2.4, 'ripe');
    setBed(world, 1, 'tomato', 0.55, 1.2, 'growing');
    setBed(world, 2, 'sunflower', 0.9, 2.8, 'growing');
    setBed(world, 3, 'pumpkin', 0.3, 0.6, 'growing');
    setBed(world, 4, 'carrot', 0.12, 2.0, 'growing');
    setBed(world, 5, 'tomato', 0.72, 0.2, 'growing');
    setBed(world, 6, 'pumpkin', 1, 1.8, 'ripe');
    setBed(world, 7, 'sunflower', 0.45, 0.0, 'growing');
    world.beds[7].drySeconds = 12;
    setBed(world, 8, 'carrot', 0.6, 0.0, 'withered');
    setBed(world, 9, 'tomato', 1, 2.2, 'ripe');
    world.beds[10] = emptyBed();
    setBed(world, 11, 'sunflower', 1, 2.6, 'ripe');
    world.basket = { carrot: 4, tomato: 3, sunflower: 1, pumpkin: 1 };
    world.harvestedByCrop = { carrot: 4, tomato: 3, sunflower: 1, pumpkin: 1 };
    world.waterFx = { bed: 5, t: 0.9 };
    return true;
  }
  if (shot === 'harvest') {
    // Harvest day: Autumn day 12, cloudy, most beds ripe, basket full.
    world.phase = 'play';
    world.seasonIndex = 2;
    world.day = 12;
    world.dayTime = 14;
    world.weather = 'cloudy';
    world.coins = 214;
    world.earned = 260;
    world.harvests = 27;
    world.canWater = 75;
    world.selectedSeed = 'pumpkin';
    world.selectedBed = 2;
    setBed(world, 0, 'pumpkin', 1, 2.0, 'ripe');
    setBed(world, 1, 'tomato', 1, 1.4, 'ripe');
    setBed(world, 2, 'pumpkin', 1, 2.6, 'ripe');
    setBed(world, 3, 'sunflower', 1, 2.2, 'ripe');
    setBed(world, 4, 'carrot', 1, 1.0, 'ripe');
    setBed(world, 5, 'tomato', 0.8, 0.8, 'growing');
    setBed(world, 6, 'carrot', 1, 2.4, 'ripe');
    setBed(world, 7, 'sunflower', 1, 1.6, 'ripe');
    setBed(world, 8, 'pumpkin', 0.5, 1.2, 'growing');
    setBed(world, 9, 'tomato', 1, 2.0, 'ripe');
    setBed(world, 10, 'carrot', 0.3, 2.8, 'growing');
    setBed(world, 11, 'sunflower', 1, 2.8, 'ripe');
    world.basket = { carrot: 6, tomato: 5, sunflower: 4, pumpkin: 2 };
    world.harvestedByCrop = { carrot: 9, tomato: 8, sunflower: 6, pumpkin: 4 };
    return true;
  }
  if (shot === 'end') {
    // End of season: the summary screen with its final score.
    world.phase = 'over';
    world.over = true;
    world.won = true;
    world.seasonIndex = 2;
    world.day = 14;
    world.dayTime = 19;
    world.weather = 'sunny';
    world.coins = 342;
    world.earned = 318;
    world.harvests = 41;
    world.canWater = 25;
    world.basket = { carrot: 2, tomato: 1, sunflower: 0, pumpkin: 1 };
    world.harvestedByCrop = { carrot: 14, tomato: 11, sunflower: 7, pumpkin: 9 };
    for (let i = 0; i < 12; i++) world.bedsTended.add(i);
    setBed(world, 0, 'pumpkin', 1, 1.0, 'ripe');
    setBed(world, 5, 'sunflower', 1, 1.4, 'ripe');
    setBed(world, 10, 'carrot', 0.55, 2.2, 'growing');
    return true;
  }
  return false;
}

export function shotSeed(shot) {
  if (shot === 'play') return 20261207;
  if (shot === 'harvest') return 20261212;
  if (shot === 'end') return 20261214;
  return 20261201;
}
