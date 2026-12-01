// Sunpatch Farm — the main loop: a fixed 1/60 s step for the simulation,
// a render every animation frame, and the __shotReady flag the screenshot
// script waits for. Staged shots (?shot=...) freeze the simulation so the
// frame is a still of the exact state shots.js built.

import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';
import { attachInput } from './input.js';
import { drawGarden } from './render.js';
import { applyShot, shotSeed } from './shots.js';
import { createWorld, tick } from './world.js';

const STEP = 1 / 60;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = shot ? shotSeed(shot) : (Date.now() % 2147483647);

const canvas = document.getElementById('game');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;
const ctx = canvas.getContext('2d');

const world = createWorld(seed);
const ui = { buttons: [], mouse: { x: 0, y: 0, inside: false } };
attachInput(canvas, world, ui);

const staged = shot ? applyShot(world, shot) : false;

let last = performance.now();
let accumulator = 0;
let frames = 0;

function frame(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (!staged) {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      tick(world, STEP);
      accumulator -= STEP;
    }
  }
  drawGarden(ctx, world, ui, now);
  frames += 1;
  // Two painted frames is enough for the staged stills to settle; live play
  // flags ready on the first frame so the game never blocks on it.
  if (!window.__shotReady && (staged ? frames >= 2 : frames >= 1)) {
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
