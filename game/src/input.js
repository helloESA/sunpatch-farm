// Sunpatch Farm — input: pointer and keyboard. Clicks are hit-tested against
// the button rects the renderer registers each frame, so a click can only
// ever land on something the player can see.

import { CROP_ORDER } from './config.js';
import {
  buySeed,
  clearBed,
  harvestBed,
  plantBed,
  refillCan,
  restart,
  sellAll,
  startGame,
  waterBed,
} from './world.js';

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

function hitButton(ui, point) {
  // Buttons registered later in the frame draw on top.
  for (let i = ui.buttons.length - 1; i >= 0; i--) {
    const b = ui.buttons[i];
    if (!b.enabled) continue;
    if (point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h) return b;
  }
  return null;
}

function doAction(world, id) {
  const [kind, arg] = id.split(':');
  if (kind === 'bed') {
    world.selectedBed = Number(arg);
    return true;
  }
  if (kind === 'seed') {
    world.selectedSeed = arg;
    return true;
  }
  if (kind === 'buy') {
    buySeed(world, arg);
    return true;
  }
  if (id === 'well') {
    refillCan(world);
    return true;
  }
  if (id === 'sell') {
    sellAll(world);
    return true;
  }
  if (id === 'plant') {
    if (world.selectedBed >= 0) plantBed(world, world.selectedBed);
    return true;
  }
  if (id === 'water') {
    if (world.selectedBed >= 0) waterBed(world, world.selectedBed);
    return true;
  }
  if (id === 'harvest') {
    if (world.selectedBed >= 0) harvestBed(world, world.selectedBed);
    return true;
  }
  if (id === 'clear') {
    if (world.selectedBed >= 0) clearBed(world, world.selectedBed);
    return true;
  }
  return false;
}

export function attachInput(canvas, world, ui) {
  canvas.addEventListener('pointermove', (event) => {
    const point = canvasPoint(canvas, event);
    ui.mouse = { x: point.x, y: point.y, inside: true };
  });
  canvas.addEventListener('pointerleave', () => {
    ui.mouse = { x: 0, y: 0, inside: false };
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(canvas, event);
    if (world.phase === 'title') {
      startGame(world);
      return;
    }
    if (world.phase === 'over') return;
    if (world.paused) return;
    const button = hitButton(ui, point);
    if (button) doAction(world, button.id);
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (world.phase === 'title' && (key === 'enter' || key === ' ')) {
      startGame(world);
      return;
    }
    if (world.phase === 'over' && key === 'enter') {
      restart(world);
      return;
    }
    if (world.phase !== 'play') return;
    if (key === 'p' || key === 'escape') {
      world.paused = !world.paused;
      return;
    }
    if (world.paused) return;
    const seedIndex = ['1', '2', '3', '4'].indexOf(key);
    if (seedIndex >= 0) {
      world.selectedSeed = CROP_ORDER[seedIndex];
      return;
    }
    if (key === 'w' && world.selectedBed >= 0) waterBed(world, world.selectedBed);
    if (key === 'h' && world.selectedBed >= 0) harvestBed(world, world.selectedBed);
  });
}
