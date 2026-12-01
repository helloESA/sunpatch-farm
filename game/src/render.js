// Sunpatch Farm — the renderer: one 1280×720 canvas, everything drawn in
// code (no image assets). The garden is the hero; the panels frame it. The
// layout constants are exported so input.js can hit-test the same rects the
// renderer draws.

import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CROP_ORDER,
  CROPS,
  DAYS_PER_SEASON,
  DAY_SECONDS,
  GOAL_COINS,
  PALETTE,
  SEASONS,
  WEATHERS,
} from './config.js';
import { basketValue, bestCrop, growthStage, score, seasonName, sellPriceOf } from './world.js';

export const LAYOUT = {
  topBar: { x: 0, y: 0, w: CANVAS_WIDTH, h: 58 },
  leftPanel: { x: 14, y: 66, w: 212, h: 634 },
  rightPanel: { x: 1054, y: 66, w: 212, h: 634 },
  calendar: { x: 240, y: 66, w: 800, h: 40 },
  well: { x: 952, y: 112, w: 88, h: 44 },
  beds: { x: 240, y: 172, w: 800, h: 456, cols: 4, rows: 3, bedW: 185, bedH: 140, gapX: 20, gapY: 18 },
  actionBar: { x: 240, y: 636, w: 800, h: 64 },
};

export function bedRect(index) {
  const g = LAYOUT.beds;
  const col = index % g.cols;
  const row = Math.floor(index / g.cols);
  return {
    x: g.x + col * (g.bedW + g.gapX),
    y: g.y + row * (g.bedH + g.gapY),
    w: g.bedW,
    h: g.bedH,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, weight = 'normal', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function skyColors(world) {
  if (world.seasonIndex === 1) return [PALETTE.skySummerTop, PALETTE.skySummerBottom];
  if (world.seasonIndex === 2) return [PALETTE.skyAutumnTop, PALETTE.skyAutumnBottom];
  return [PALETTE.skySpringTop, PALETTE.skySpringBottom];
}

function drawSky(ctx, world, now) {
  const [top, bottom] = skyColors(world);
  const grad = ctx.createLinearGradient(0, 0, 0, 172);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, 172);
  // Sun, low and warm, in the open sky strip.
  const sunX = 880;
  const sunY = 82;
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 32, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 3; i++) {
    const cx = ((now * 0.008 + i * 430) % 1500) - 110;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.arc(cx + 28, cy - 8, 22, 0, Math.PI * 2);
    ctx.arc(cx + 56, cy, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rain streaks on a rainy day.
  if (world.weather === 'rain') {
    ctx.strokeStyle = 'rgba(120, 160, 220, 0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const rx = (i * 97 + (now * 0.35 % 60)) % CANVAS_WIDTH;
      const ry = (i * 53 + (now * 0.9 % 720)) % 700;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
  }
  // Grass under everything.
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 172, CANVAS_WIDTH, CANVAS_HEIGHT - 172);
  // A picket fence along the back of the garden, in the scene strip.
  ctx.fillStyle = '#e8dcc3';
  for (let x = 250; x <= 1030; x += 26) {
    ctx.fillRect(x, 146, 14, 20);
    ctx.beginPath();
    ctx.moveTo(x, 146);
    ctx.lineTo(x + 7, 138);
    ctx.lineTo(x + 14, 146);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#d9c9a8';
  ctx.fillRect(240, 156, 800, 5);
  // Grass tufts along the fence line.
  ctx.strokeStyle = PALETTE.grassDark;
  ctx.lineWidth = 2;
  for (const tx of [360, 420, 700, 760, 830]) {
    ctx.beginPath();
    ctx.moveTo(tx, 170);
    ctx.lineTo(tx - 4, 160);
    ctx.moveTo(tx + 4, 170);
    ctx.lineTo(tx + 8, 159);
    ctx.stroke();
  }
}

function drawCottage(ctx) {
  // A small cottage tucked at the left end of the scene strip.
  const x = 252;
  const y = 112;
  ctx.fillStyle = '#f3e2c2';
  ctx.fillRect(x, y + 22, 58, 34);
  ctx.fillStyle = '#b5654a';
  ctx.beginPath();
  ctx.moveTo(x - 5, y + 24);
  ctx.lineTo(x + 29, y + 2);
  ctx.lineTo(x + 63, y + 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(x + 23, y + 38, 12, 18);
  ctx.fillStyle = '#9fd4ef';
  ctx.fillRect(x + 7, y + 30, 10, 10);
  ctx.fillRect(x + 41, y + 30, 10, 10);
}

function drawWell(ctx, x, y, w, h) {
  ctx.fillStyle = '#cfc4ae';
  roundRect(ctx, x, y + h - 18, w, 18, 4);
  ctx.fill();
  ctx.fillStyle = '#8a6d4b';
  ctx.fillRect(x + 4, y + 2, 5, h - 16);
  ctx.fillRect(x + w - 9, y + 2, 5, h - 16);
  ctx.fillStyle = '#b5654a';
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 8);
  ctx.lineTo(x + w / 2, y - 4);
  ctx.lineTo(x + w + 4, y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5b7fa6';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h - 9, 7, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'WELL', x + w / 2, y + h - 30, 10, PALETTE.ink, 'bold', 'center');
}

// ---- crops ----

function drawCrop(ctx, cropId, stage, cx, baseY, s) {
  const crop = CROPS[cropId];
  ctx.lineWidth = 2;
  if (stage === 'seed') {
    ctx.fillStyle = '#5b4632';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY - 4 * s, 2.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 'withered') {
    ctx.strokeStyle = PALETTE.withered;
    ctx.lineWidth = 2.5 * s;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * s, baseY);
      ctx.quadraticCurveTo(cx + dx * s + 4 * s, baseY - 12 * s, cx + dx * s - 4 * s, baseY - 18 * s);
      ctx.stroke();
    }
    return;
  }
  const leaf = crop.leafColor;
  const ripe = crop.ripeColor;
  if (stage === 'sprout') {
    ctx.fillStyle = crop.sproutColor;
    ctx.beginPath();
    ctx.ellipse(cx - 7 * s, baseY - 8 * s, 7 * s, 4 * s, -0.6, 0, Math.PI * 2);
    ctx.ellipse(cx + 7 * s, baseY - 8 * s, 7 * s, 4 * s, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = leaf;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 10 * s);
    ctx.stroke();
    return;
  }
  // growing / mature / ripe share a plant body; ripe adds the harvest.
  const tall = cropId === 'sunflower';
  const stemH = (stage === 'mature' || stage === 'ripe' ? (tall ? 52 : 34) : 22) * s;
  ctx.strokeStyle = leaf;
  ctx.lineWidth = 3.5 * s;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - stemH);
  ctx.stroke();
  ctx.fillStyle = leaf;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + side * 12 * s, baseY - stemH * 0.55, 12 * s, 5.5 * s, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (cropId === 'carrot') {
    ctx.fillStyle = leaf;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, baseY - stemH - 4 * s, 5 * s, 10 * s, dx * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 'ripe') {
      ctx.fillStyle = ripe;
      ctx.beginPath();
      ctx.moveTo(cx - 9 * s, baseY - 2 * s);
      ctx.lineTo(cx + 9 * s, baseY - 2 * s);
      ctx.lineTo(cx, baseY + 12 * s);
      ctx.closePath();
      ctx.fill();
    }
  } else if (cropId === 'tomato') {
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.arc(cx, baseY - stemH * 0.7, (stage === 'ripe' ? 22 : 15) * s, 0, Math.PI * 2);
    ctx.fill();
    if (stage === 'mature' || stage === 'ripe') {
      ctx.fillStyle = stage === 'ripe' ? ripe : '#7fae4e';
      for (const [dx, dy] of [[-10, -8], [8, -14], [0, -2]]) {
        ctx.beginPath();
        ctx.arc(cx + dx * s, baseY - stemH * 0.7 + dy * s, 5.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (cropId === 'sunflower') {
    if (stage === 'ripe') {
      ctx.fillStyle = ripe;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * 15 * s, baseY - stemH - 4 * s + Math.sin(a) * 15 * s, 8 * s, 4 * s, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#6b4a2f';
      ctx.beginPath();
      ctx.arc(cx, baseY - stemH - 4 * s, 10 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#7fae4e';
      ctx.beginPath();
      ctx.arc(cx, baseY - stemH, 7 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cropId === 'pumpkin') {
    // Vine sprawls along the soil.
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 6 * s);
    ctx.quadraticCurveTo(cx - 26 * s, baseY - 14 * s, cx - 34 * s, baseY - 2 * s);
    ctx.moveTo(cx, baseY - 6 * s);
    ctx.quadraticCurveTo(cx + 26 * s, baseY - 14 * s, cx + 34 * s, baseY - 2 * s);
    ctx.stroke();
    ctx.fillStyle = leaf;
    for (const dx of [-24, 24]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, baseY - 12 * s, 9 * s, 5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 'mature' || stage === 'ripe') {
      ctx.fillStyle = stage === 'ripe' ? ripe : '#7fae4e';
      ctx.beginPath();
      ctx.arc(cx, baseY - 8 * s, (stage === 'ripe' ? 13 : 8) * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a35a14';
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath();
      ctx.moveTo(cx, baseY - 20 * s);
      ctx.lineTo(cx, baseY + 4 * s);
      ctx.stroke();
    }
  }
}

function drawBed(ctx, world, index) {
  const bed = world.beds[index];
  const r = bedRect(index);
  const wet = bed.moisture > 0.4;
  const selected = world.selectedBed === index;
  ctx.fillStyle = selected ? '#ffe9a8' : 'rgba(255,248,231,0.55)';
  roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 14);
  ctx.fill();
  ctx.fillStyle = bed.state === 'empty' ? PALETTE.soilDry : wet ? PALETTE.soil : PALETTE.soilLight;
  ctx.strokeStyle = PALETTE.bedEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.stroke();
  // Soil furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    const fy = r.y + (i * r.h) / 4;
    ctx.beginPath();
    ctx.moveTo(r.x + 10, fy);
    ctx.lineTo(r.x + r.w - 10, fy);
    ctx.stroke();
  }
  if (bed.state !== 'empty') {
    const stage = growthStage(bed);
    drawCrop(ctx, bed.crop, stage, r.x + r.w / 2, r.y + r.h - 34, 1.15);
    if (stage === 'ripe') {
      text(ctx, 'READY!', r.x + r.w / 2, r.y + 20, 13, '#ffe9a8', 'bold', 'center');
    } else if (stage === 'withered') {
      text(ctx, 'WITHERED', r.x + r.w / 2, r.y + 20, 12, '#e8c98a', 'bold', 'center');
    }
    // Moisture bar under the bed.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    roundRect(ctx, r.x + 14, r.y + r.h - 14, r.w - 28, 6, 3);
    ctx.fill();
    ctx.fillStyle = bed.moisture > 0.4 ? '#5aa9e6' : '#c9a86a';
    roundRect(ctx, r.x + 14, r.y + r.h - 14, (r.w - 28) * (bed.moisture / 3), 6, 3);
    ctx.fill();
  } else {
    text(ctx, '+ plant', r.x + r.w / 2, r.y + r.h / 2, 14, 'rgba(255,248,231,0.65)', 'bold', 'center');
  }
  if (selected) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 14);
    ctx.stroke();
  }
}

// ---- panels ----

function drawTopBar(ctx, world) {
  const b = LAYOUT.topBar;
  ctx.fillStyle = PALETTE.bar;
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = PALETTE.barEdge;
  ctx.fillRect(b.x, b.y + b.h - 4, b.w, 4);
  text(ctx, '🌱 SUNPATCH FARM', 24, b.y + 30, 24, '#fff8e7', 'bold');
  const weather = WEATHERS[world.weather];
  text(ctx, `${seasonName(world).toUpperCase()} · DAY ${world.day}/${DAYS_PER_SEASON}`, 480, b.y + 30, 20, '#ffe9a8', 'bold', 'center');
  text(ctx, `${weather.icon} ${weather.label}`, 640, b.y + 30, 18, '#eaf7e3', 'normal', 'center');
  text(ctx, `🪙 ${world.coins}`, 960, b.y + 30, 20, '#ffd94d', 'bold', 'center');
  text(ctx, `SCORE ${score(world)}`, 1100, b.y + 30, 18, '#fff8e7', 'bold', 'center');
  text(ctx, `🎯 ${world.earned}/${GOAL_COINS}`, 1210, b.y + 30, 18, '#fff8e7', 'bold', 'center');
}

function drawCalendar(ctx, world) {
  const c = LAYOUT.calendar;
  text(ctx, seasonName(world), c.x, c.y + 20, 18, PALETTE.ink, 'bold');
  const dotR = 7;
  const gap = 26;
  const startX = c.x + 92;
  for (let d = 1; d <= DAYS_PER_SEASON; d++) {
    const cx = startX + (d - 1) * gap;
    const cy = c.y + 20;
    ctx.beginPath();
    ctx.arc(cx, cy, dotR, 0, Math.PI * 2);
    if (d < world.day) {
      ctx.fillStyle = '#6aa84f';
      ctx.fill();
    } else if (d === world.day) {
      ctx.fillStyle = '#f2b705';
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255,248,231,0.8)';
      ctx.fill();
      ctx.strokeStyle = '#b09a72';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  // Day progress: the sun arc of the current day.
  const prog = world.dayTime / DAY_SECONDS;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, startX, c.y + 32, DAYS_PER_SEASON * gap - gap + dotR * 2, 4, 2);
  ctx.fill();
  ctx.fillStyle = '#f2b705';
  roundRect(ctx, startX, c.y + 32, (DAYS_PER_SEASON * gap - gap + dotR * 2) * prog, 4, 2);
  ctx.fill();
}

function drawSeedShop(ctx, world, ui) {
  const p = LAYOUT.leftPanel;
  panel(ctx, p.x, p.y, p.w, p.h);
  text(ctx, 'SEED SHOP', p.x + 16, p.y + 24, 16, PALETTE.panelTitle, 'bold');
  text(ctx, 'click a row to pick · BUY to stock up', p.x + 16, p.y + 44, 10, PALETTE.muted);
  let y = p.y + 66;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const owned = world.seeds[id] ?? 0;
    const inSeason = crop.season === seasonName(world);
    const selected = world.selectedSeed === id;
    const rowH = 78;
    if (selected) {
      ctx.fillStyle = '#ffe9a8';
      roundRect(ctx, p.x + 8, y, p.w - 16, rowH, 10);
      ctx.fill();
    }
    ctx.strokeStyle = selected ? '#d9a441' : '#d9c9a8';
    ctx.lineWidth = 1.5;
    roundRect(ctx, p.x + 8, y, p.w - 16, rowH, 10);
    ctx.stroke();
    // A sprout swatch for the seed.
    drawCrop(ctx, id, 'sprout', p.x + 34, y + rowH - 16, 0.9);
    text(ctx, crop.name + (inSeason ? ' ★' : ''), p.x + 58, y + 18, 15, PALETTE.ink, 'bold');
    text(ctx, crop.blurb, p.x + 58, y + 38, 11, PALETTE.muted);
    text(ctx, `🪙 ${crop.seedPrice} · own ×${owned}`, p.x + 58, y + 58, 12, PALETTE.ink);
    if (inSeason) text(ctx, `${crop.season} +50% sell`, p.x + 58, y + 72, 10, '#2f7d32', 'bold');
    // BUY button.
    const buy = { x: p.x + p.w - 62, y: y + 10, w: 50, h: 28 };
    const afford = world.coins >= crop.seedPrice;
    ctx.fillStyle = afford ? PALETTE.button : PALETTE.buttonDisabled;
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 7);
    ctx.fill();
    text(ctx, 'BUY', buy.x + buy.w / 2, buy.y + 15, 12, '#fff', 'bold', 'center');
    ui.buttons.push({ id: `buy:${id}`, ...buy, enabled: afford });
    ui.buttons.push({ id: `seed:${id}`, x: p.x + 8, y, w: p.w - 16, h: rowH, enabled: true });
    y += rowH + 8;
  }
  // Goal box.
  const gy = y + 6;
  ctx.fillStyle = '#eef6e3';
  roundRect(ctx, p.x + 8, gy, p.w - 16, 74, 10);
  ctx.fill();
  ctx.strokeStyle = '#9db98a';
  ctx.lineWidth = 1.5;
  roundRect(ctx, p.x + 8, gy, p.w - 16, 74, 10);
  ctx.stroke();
  text(ctx, '🎯 SEASON GOAL', p.x + 16, gy + 16, 13, '#2f7d32', 'bold');
  text(ctx, `Earn ${GOAL_COINS} coins before Autumn ends`, p.x + 16, gy + 36, 11, PALETTE.ink);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  roundRect(ctx, p.x + 16, gy + 54, p.w - 32, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#6aa84f';
  roundRect(ctx, p.x + 16, gy + 54, (p.w - 32) * Math.min(1, world.earned / GOAL_COINS), 10, 5);
  ctx.fill();
  text(ctx, `${world.earned}/${GOAL_COINS}`, p.x + p.w - 16, gy + 16, 12, PALETTE.ink, 'bold', 'right');
  // Tips box.
  const ty = gy + 88;
  ctx.fillStyle = '#fdf3d8';
  roundRect(ctx, p.x + 8, ty, p.w - 16, 86, 10);
  ctx.fill();
  ctx.strokeStyle = '#d9c98a';
  ctx.lineWidth = 1.5;
  roundRect(ctx, p.x + 8, ty, p.w - 16, 86, 10);
  ctx.stroke();
  text(ctx, '🌻 TIPS', p.x + 16, ty + 16, 13, '#7a5a1e', 'bold');
  text(ctx, 'Water daily — dry beds stall,', p.x + 16, ty + 36, 11, PALETTE.ink);
  text(ctx, 'then wither. Rain is free water!', p.x + 16, ty + 54, 11, PALETTE.ink);
  text(ctx, 'In-season crops sell for +50%.', p.x + 16, ty + 72, 11, PALETTE.ink);
  // Keys hint.
  text(ctx, '1–4 pick seed · W water', p.x + 16, p.y + p.h - 40, 11, PALETTE.muted);
  text(ctx, 'H harvest · P pause', p.x + 16, p.y + p.h - 22, 11, PALETTE.muted);
}

function drawRightPanel(ctx, world, ui) {
  const p = LAYOUT.rightPanel;
  panel(ctx, p.x, p.y, p.w, p.h);
  let y = p.y + 24;
  text(ctx, '💧 WATERING CAN', p.x + 16, y, 15, PALETTE.panelTitle, 'bold');
  y += 30;
  // Can meter, with its level written inside the bar.
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  roundRect(ctx, p.x + 16, y, p.w - 32, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#5aa9e6';
  roundRect(ctx, p.x + 16, y, (p.w - 32) * (world.canWater / 100), 18, 9);
  ctx.fill();
  text(ctx, `${world.canWater} / 100`, p.x + p.w / 2, y + 10, 11, world.canWater >= 50 ? '#fff' : PALETTE.ink, 'bold', 'center');
  drawWateringCan(ctx, p.x + 34, y + 34, 0.8);
  text(ctx, 'Click the well to refill', p.x + 58, y + 34, 11, PALETTE.muted);
  y += 66;
  // Basket.
  text(ctx, '🧺 HARVEST BASKET', p.x + 16, y, 15, PALETTE.panelTitle, 'bold');
  y += 26;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    drawCrop(ctx, id, 'ripe', p.x + 34, y + 8, 0.55);
    text(ctx, crop.name, p.x + 56, y, 13, PALETTE.ink);
    text(ctx, `×${world.basket[id]}`, p.x + p.w - 16, y, 13, PALETTE.ink, 'bold', 'right');
    y += 26;
  }
  const value = basketValue(world);
  const sell = { x: p.x + 16, y, w: p.w - 32, h: 36 };
  ctx.fillStyle = value > 0 ? '#d9a441' : PALETTE.buttonDisabled;
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 9);
  ctx.fill();
  text(ctx, value > 0 ? `SELL ALL · 🪙 ${value}` : 'SELL ALL · basket empty', sell.x + sell.w / 2, sell.y + 19, 14, '#fff', 'bold', 'center');
  ui.buttons.push({ id: 'sell', ...sell, enabled: value > 0 });
  y += 56;
  // Market prices.
  text(ctx, '🏪 MARKET STALL', p.x + 16, y, 15, PALETTE.panelTitle, 'bold');
  y += 24;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const inSeason = crop.season === seasonName(world);
    text(ctx, crop.name, p.x + 16, y, 12, PALETTE.ink);
    text(ctx, `🪙 ${sellPriceOf(world, id)}${inSeason ? ' ★' : ''}`, p.x + p.w - 16, y, 12, inSeason ? '#2f7d32' : PALETTE.ink, 'bold', 'right');
    y += 22;
  }
  text(ctx, '★ = in season, +50%', p.x + 16, y + 6, 11, PALETTE.muted);
  // Weather box.
  const wy = y + 30;
  ctx.fillStyle = '#e8f2fb';
  roundRect(ctx, p.x + 8, wy, p.w - 16, 86, 10);
  ctx.fill();
  ctx.strokeStyle = '#9db8d2';
  ctx.lineWidth = 1.5;
  roundRect(ctx, p.x + 8, wy, p.w - 16, 86, 10);
  ctx.stroke();
  text(ctx, '🌦 WEATHER', p.x + 16, wy + 16, 13, '#33507a', 'bold');
  text(ctx, '☀ Sunny: beds dry fast.', p.x + 16, wy + 36, 11, PALETTE.ink);
  text(ctx, '☁ Cloudy: gentle drying.', p.x + 16, wy + 54, 11, PALETTE.ink);
  text(ctx, '🌧 Rain: free water for all!', p.x + 16, wy + 72, 11, PALETTE.ink);
  text(ctx, 'Rain waters every bed free,', p.x + 16, p.y + p.h - 40, 11, PALETTE.muted);
  text(ctx, 'and refills the can.', p.x + 16, p.y + p.h - 22, 11, PALETTE.muted);
}

function drawWateringCan(ctx, x, y, s) {
  ctx.fillStyle = '#7fa3c7';
  roundRect(ctx, x, y, 26 * s, 20 * s, 4);
  ctx.fill();
  ctx.fillStyle = '#6b8fb5';
  ctx.beginPath();
  ctx.moveTo(x + 26 * s, y + 6 * s);
  ctx.lineTo(x + 40 * s, y + 14 * s);
  ctx.lineTo(x + 26 * s, y + 14 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6b8fb5';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.arc(x + 6 * s, y + 4 * s, 8 * s, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#5aa9e6';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(x + 40 * s + i * 2, y + 18 * s + i * 5, 2 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawActionBar(ctx, world, ui) {
  const a = LAYOUT.actionBar;
  panel(ctx, a.x, a.y, a.w, a.h);
  const sel = world.selectedBed;
  if (sel < 0) {
    text(ctx, 'Click a bed to tend it — plant, water, harvest, clear.', a.x + 20, a.y + 20, 15, PALETTE.muted);
    text(ctx, `Selected seed: ${CROPS[world.selectedSeed].name} (keys 1–4)`, a.x + 20, a.y + 46, 13, PALETTE.ink);
    return;
  }
  const bed = world.beds[sel];
  const status =
    bed.state === 'empty'
      ? `Bed ${sel + 1} is empty soil.`
      : bed.state === 'withered'
        ? `Bed ${sel + 1}: a withered ${CROPS[bed.crop].name} — clear it.`
        : bed.state === 'ripe'
          ? `Bed ${sel + 1}: ${CROPS[bed.crop].name} is ripe — harvest it!`
          : `Bed ${sel + 1}: ${CROPS[bed.crop].name} ${growthStage(bed)} · ${Math.round(bed.growth * 100)}% grown · ${bed.moisture > 0.4 ? 'watered' : 'thirsty'}`;
  text(ctx, status, a.x + 20, a.y + 20, 15, PALETTE.ink, 'bold');
  const crop = CROPS[world.selectedSeed];
  const buttons = [
    { id: 'plant', label: `PLANT ${crop.name.toUpperCase()}`, enabled: bed.state === 'empty' && (world.seeds[world.selectedSeed] ?? 0) > 0 },
    { id: 'water', label: '💧 WATER', enabled: (bed.state === 'growing' || bed.state === 'ripe') && world.canWater >= 25 },
    { id: 'harvest', label: '🧺 HARVEST', enabled: bed.state === 'ripe' },
    { id: 'clear', label: 'CLEAR', enabled: bed.state !== 'empty' },
  ];
  let bx = a.x + 20;
  const by = a.y + 32;
  for (const b of buttons) {
    const bw = 150;
    ctx.fillStyle = b.enabled ? PALETTE.button : PALETTE.buttonDisabled;
    roundRect(ctx, bx, by, bw, 26, 8);
    ctx.fill();
    text(ctx, b.label, bx + bw / 2, by + 14, 13, '#fff', 'bold', 'center');
    ui.buttons.push({ id: b.id, x: bx, y: by, w: bw, h: 26, enabled: b.enabled });
    bx += bw + 12;
  }
  text(ctx, world.message, a.x + a.w - 20, a.y + 20, 12, '#2f7d32', 'normal', 'right');
}

function drawHandCan(ctx, world, ui) {
  // The watering can in hand: it follows the pointer over the garden, and
  // pours over the bed being watered.
  const fx = world.waterFx;
  if (fx) {
    const r = bedRect(fx.bed);
    const cx = r.x + r.w / 2;
    const cy = r.y + 18;
    drawWateringCan(ctx, cx - 10, cy - 10, 1.6);
    ctx.fillStyle = '#5aa9e6';
    for (let i = 0; i < 5; i++) {
      const dx = -24 + i * 12;
      const dy = 26 + ((i * 7) % 14);
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const m = ui.mouse;
  if (!m || !m.inside) return;
  const g = LAYOUT.beds;
  const overGarden = m.x >= g.x - 10 && m.x <= g.x + g.w + 10 && m.y >= g.y - 10 && m.y <= g.y + g.h + 10;
  if (!overGarden) return;
  drawWateringCan(ctx, m.x - 8, m.y - 34, 1.2);
}

function drawTitleOverlay(ctx, world) {
  ctx.fillStyle = 'rgba(46, 64, 38, 0.45)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const w = 640;
  const h = 340;
  const x = (CANVAS_WIDTH - w) / 2;
  const y = 150;
  panel(ctx, x, y, w, h);
  text(ctx, '🌱 SUNPATCH FARM', x + w / 2, y + 62, 44, PALETTE.panelTitle, 'bold', 'center');
  text(ctx, 'A cosy season of planting, watering & harvest', x + w / 2, y + 112, 18, PALETTE.muted, 'normal', 'center');
  text(ctx, `Plant 4 crops across 3 seasons. Earn ${GOAL_COINS} coins before Autumn ends!`, x + w / 2, y + 150, 15, PALETTE.ink, 'normal', 'center');
  text(ctx, 'Click a bed, plant a seed, keep it watered, sell the harvest.', x + w / 2, y + 178, 15, PALETTE.ink, 'normal', 'center');
  ctx.fillStyle = PALETTE.button;
  roundRect(ctx, x + w / 2 - 130, y + 210, 260, 52, 12);
  ctx.fill();
  text(ctx, '▶  CLICK TO START', x + w / 2, y + 237, 20, '#fff', 'bold', 'center');
  text(ctx, 'Mouse first · 1–4 seeds · W water · H harvest · P pause', x + w / 2, y + 300, 13, PALETTE.muted, 'normal', 'center');
}

function drawPauseOverlay(ctx) {
  ctx.fillStyle = 'rgba(46, 64, 38, 0.5)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  text(ctx, '⏸ PAUSED', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 10, 44, '#fff8e7', 'bold', 'center');
  text(ctx, 'Press P or Esc to keep gardening', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 40, 18, '#eaf7e3', 'normal', 'center');
}

function drawSummaryOverlay(ctx, world) {
  ctx.fillStyle = 'rgba(46, 64, 38, 0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const w = 620;
  const h = 420;
  const x = (CANVAS_WIDTH - w) / 2;
  const y = 130;
  panel(ctx, x, y, w, h);
  text(ctx, world.won ? '🎉 GOAL REACHED!' : '🍂 AUTUMN HAS ENDED', x + w / 2, y + 52, 32, PALETTE.panelTitle, 'bold', 'center');
  text(
    ctx,
    world.won
      ? `You earned ${world.earned} coins — the farm thrives!`
      : `You earned ${world.earned} of ${GOAL_COINS} coins — so close. Plant again!`,
    x + w / 2,
    y + 92,
    15,
    PALETTE.muted,
    'normal',
    'center',
  );
  text(ctx, 'FINAL SCORE', x + w / 2, y + 138, 16, PALETTE.muted, 'bold', 'center');
  text(ctx, `${score(world)}`, x + w / 2, y + 190, 56, '#2f7d32', 'bold', 'center');
  text(ctx, `coins ${world.coins}  +  harvest bonus ${world.harvests}`, x + w / 2, y + 232, 15, PALETTE.ink, 'normal', 'center');
  const best = bestCrop(world);
  const rows = [
    `Beds tended: ${world.bedsTended.size} of 12`,
    `Harvests: ${world.harvests}`,
    `Best crop: ${best ? CROPS[best].name : '—'}`,
  ];
  rows.forEach((line, i) => text(ctx, line, x + w / 2, y + 272 + i * 26, 15, PALETTE.ink, 'normal', 'center'));
  text(ctx, 'PRESS ENTER TO PLAY AGAIN', x + w / 2, y + 372, 18, '#2f7d32', 'bold', 'center');
}

// ---- frame ----

export function drawGarden(ctx, world, ui, now) {
  ui.buttons.length = 0;
  drawSky(ctx, world, now);
  drawCottage(ctx);
  drawTopBar(ctx, world);
  drawCalendar(ctx, world);
  drawWell(ctx, LAYOUT.well.x, LAYOUT.well.y, LAYOUT.well.w, LAYOUT.well.h);
  ui.buttons.push({ id: 'well', ...LAYOUT.well, enabled: true });
  for (let i = 0; i < world.beds.length; i++) {
    drawBed(ctx, world, i);
    ui.buttons.push({ id: `bed:${i}`, ...bedRect(i), enabled: true });
  }
  drawSeedShop(ctx, world, ui);
  drawRightPanel(ctx, world, ui);
  drawActionBar(ctx, world, ui);
  drawHandCan(ctx, world, ui);
  if (world.phase === 'title') drawTitleOverlay(ctx, world);
  else if (world.paused) drawPauseOverlay(ctx);
  else if (world.phase === 'over') drawSummaryOverlay(ctx, world);
}
