// Drawing the harbour sheet from above: navy water-ice, dock timber, boats
// locked in at the edges, string lights, the painted house, granite stones
// with coloured handles, and the frost trail a brush leaves behind.

import { HOUSE, SHEET, STONE_RADIUS, VIEW } from './sheetGeometry.js';
import { makeRng } from './rng.js';
import { drawReplayGhost } from './replay.js';

export const COLOURS = {
  night: '#0a1a2e',
  deepWater: '#10283f',
  dock: '#5a4030',
  dockDark: '#43301f',
  ice: '#dceef7',
  iceShade: '#b9d9ea',
  line: '#2c5f8a',
  houseBlue: '#17508c',
  houseRed: '#cf3f4e',
  player: '#e63946',
  rival: '#f4a259',
  gold: '#ffd166',
  ink: '#10222f',
  paper: '#f6f1e7',
};

const pebbleRng = makeRng(987654);
const PEBBLES = Array.from({ length: 900 }, () => ({
  x: SHEET.left + pebbleRng.next() * (SHEET.right - SHEET.left),
  y: SHEET.top + pebbleRng.next() * (SHEET.bottom - SHEET.top),
  r: 0.8 + pebbleRng.next() * 1.7,
  a: 0.05 + pebbleRng.next() * 0.12,
}));

const SCRATCHES = Array.from({ length: 46 }, () => ({
  x: SHEET.left + pebbleRng.next() * (SHEET.right - SHEET.left - 160),
  y: SHEET.top + pebbleRng.next() * (SHEET.bottom - SHEET.top),
  len: 40 + pebbleRng.next() * 130,
  bend: (pebbleRng.next() - 0.5) * 26,
}));

export function drawBackdrop(ctx, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, '#0d2138');
  gradient.addColorStop(0.55, COLOURS.night);
  gradient.addColorStop(1, '#071426');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Frozen harbour water around the sheet, with cracks.
  ctx.strokeStyle = 'rgba(120,180,220,0.16)';
  ctx.lineWidth = 1.4;
  const crackRng = makeRng(4242);
  for (let i = 0; i < 26; i++) {
    let x = crackRng.next() * VIEW.width;
    let y = crackRng.next() * VIEW.height;
    if (x > SHEET.left - 24 && x < SHEET.right + 24 && y > SHEET.top - 24 && y < SHEET.bottom + 24) continue;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let j = 0; j < 4; j++) {
      x += (crackRng.next() - 0.3) * 90;
      y += (crackRng.next() - 0.5) * 46;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  drawBoat(ctx, 520, 58, -1, '#1d3d55');
  drawBoat(ctx, 420, 762, 1, '#1d3d55');
  drawBoat(ctx, 760, 766, -1, '#274b63');
  drawLighthouse(ctx, 38, 756, time, true);
  drawStringLights(ctx, time);
}

function drawBoat(ctx, x, y, flip, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(-86, 10);
  ctx.lineTo(86, 10);
  ctx.lineTo(58, 30);
  ctx.lineTo(-58, 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-4, -52, 5, 62);
  ctx.beginPath();
  ctx.moveTo(2, -50);
  ctx.lineTo(2, 6);
  ctx.lineTo(46, 6);
  ctx.closePath();
  ctx.fillStyle = 'rgba(246,241,231,0.55)';
  ctx.fill();
  ctx.fillStyle = COLOURS.gold;
  ctx.beginPath();
  ctx.arc(-38, 0, 4, 0, Math.PI * 2);
  ctx.arc(30, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLighthouse(ctx, x, y, time, flip = false) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  const beam = 0.35 + Math.sin(time * 0.7) * 0.22;
  const gradient = ctx.createLinearGradient(0, -38, -260, -10);
  gradient.addColorStop(0, 'rgba(255,209,102,0.34)');
  gradient.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(0, -38);
  ctx.lineTo(-270, -38 - beam * 90);
  ctx.lineTo(-270, -6 + beam * 40);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? COLOURS.paper : COLOURS.houseRed;
    const w = 30 - i * 4;
    ctx.fillRect(-w / 2, 34 - i * 19, w, 19);
  }
  ctx.fillStyle = '#22303c';
  ctx.fillRect(-11, -52, 22, 12);
  ctx.fillStyle = COLOURS.gold;
  ctx.beginPath();
  ctx.arc(0, -46, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStringLights(ctx, time) {
  for (const yBase of [104, 742]) {
    ctx.strokeStyle = 'rgba(246,241,231,0.28)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let x = 30; x <= 1250; x += 10) {
      const y = yBase + Math.sin(x / 130) * 7;
      if (x === 30) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let x = 56; x <= 1240; x += 52) {
      const y = yBase + Math.sin(x / 130) * 7 + 5;
      const glow = 0.65 + Math.sin(time * 2.4 + x) * 0.25;
      ctx.fillStyle = `rgba(255,196,86,${glow})`;
      ctx.beginPath();
      ctx.arc(x, y, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawSheet(ctx) {
  // Dock timber frame.
  ctx.fillStyle = COLOURS.dock;
  roundRect(ctx, SHEET.left - 18, SHEET.top - 18, SHEET.right - SHEET.left + 36, SHEET.bottom - SHEET.top + 36, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let x = SHEET.left - 12; x < SHEET.right + 14; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, SHEET.top - 16);
    ctx.lineTo(x, SHEET.top - 2);
    ctx.moveTo(x, SHEET.bottom + 2);
    ctx.lineTo(x, SHEET.bottom + 16);
    ctx.stroke();
  }

  const ice = ctx.createLinearGradient(SHEET.left, SHEET.top, SHEET.right, SHEET.bottom);
  ice.addColorStop(0, '#e8f4fa');
  ice.addColorStop(0.5, COLOURS.ice);
  ice.addColorStop(1, '#c4e0ef');
  ctx.fillStyle = ice;
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 10);
  ctx.fill();

  ctx.save();
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 10);
  ctx.clip();
  for (const pebble of PEBBLES) {
    ctx.fillStyle = `rgba(70,120,160,${pebble.a})`;
    ctx.beginPath();
    ctx.arc(pebble.x, pebble.y, pebble.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.6;
  for (const scratch of SCRATCHES) {
    ctx.beginPath();
    ctx.moveTo(scratch.x, scratch.y);
    ctx.quadraticCurveTo(scratch.x + scratch.len / 2, scratch.y + scratch.bend, scratch.x + scratch.len, scratch.y);
    ctx.stroke();
  }
  drawHouse(ctx);
  drawLines(ctx);
  // Painted bonspiel lettering frozen into the sheet.
  ctx.fillStyle = 'rgba(23,80,140,0.34)';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HARBOUR GLASS BONSPIEL', 452, SHEET.top + 62);
  ctx.font = '800 25px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(207,63,78,0.4)';
  ctx.fillText('FROZEN HARBOUR · SIX SKIPS · EIGHT ENDS', 452, SHEET.bottom - 44);
  ctx.restore();
}

function drawHouse(ctx) {
  const rings = [
    [HOUSE.twelveFoot, COLOURS.houseBlue],
    [HOUSE.eightFoot, '#f2f7fa'],
    [HOUSE.fourFoot, COLOURS.houseRed],
    [HOUSE.button, '#f2f7fa'],
  ];
  for (const [radius, colour] of rings) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(HOUSE.x, HOUSE.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(16,34,47,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(HOUSE.x, HOUSE.y, HOUSE.twelveFoot, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLOURS.ink;
  ctx.beginPath();
  ctx.arc(HOUSE.x, HOUSE.y, 3.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawLines(ctx) {
  ctx.strokeStyle = COLOURS.line;
  ctx.lineWidth = 3;
  const vertical = (x) => {
    ctx.beginPath();
    ctx.moveTo(x, SHEET.top + 8);
    ctx.lineTo(x, SHEET.bottom - 8);
    ctx.stroke();
  };
  vertical(SHEET.hogX);
  vertical(SHEET.teeX);
  vertical(SHEET.backX);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(SHEET.left + 10, SHEET.centreY);
  ctx.lineTo(SHEET.right - 10, SHEET.centreY);
  ctx.stroke();

  // Hacks: the footholds the delivery slides from.
  for (const dy of [-26, 26]) {
    ctx.fillStyle = '#33424f';
    roundRect(ctx, SHEET.hackX - 22, SHEET.centreY + dy - 6, 30, 12, 5);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(44,95,138,0.85)';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', SHEET.hogX, SHEET.top + 28);
  ctx.fillText('BACK LINE', SHEET.backX, SHEET.top + 28);
  ctx.fillText('FREE GUARD ZONE', (SHEET.hogX + HOUSE.x - HOUSE.twelveFoot) / 2, SHEET.bottom - 16);
}

export function drawBrushTrail(ctx, trail) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1];
    const b = trail[i];
    const fade = Math.max(0, 1 - b.age / 26);
    ctx.strokeStyle = `rgba(110,180,225,${0.3 + b.strength * 0.55 * fade})`;
    ctx.lineWidth = 7 + b.strength * 11;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawStone(ctx, stone, rivalColour, highlighted = false) {
  if (stone.removed) return;
  const handle = stone.team === 'you' ? COLOURS.player : rivalColour || COLOURS.rival;
  ctx.save();
  ctx.translate(stone.x, stone.y);
  ctx.fillStyle = 'rgba(16,34,47,0.28)';
  ctx.beginPath();
  ctx.ellipse(3, 5, STONE_RADIUS + 2, STONE_RADIUS - 2, 0, 0, Math.PI * 2);
  ctx.fill();
  const granite = ctx.createRadialGradient(-5, -6, 3, 0, 0, STONE_RADIUS + 2);
  granite.addColorStop(0, '#8d99a6');
  granite.addColorStop(0.65, '#5d6a76');
  granite.addColorStop(1, '#39434d');
  ctx.fillStyle = granite;
  ctx.beginPath();
  ctx.arc(0, 0, STONE_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  const turn = stone.id * 1.7 + (stone.x + stone.y) / 26;
  ctx.rotate(turn);
  ctx.fillStyle = handle;
  roundRect(ctx, -10, -3.4, 20, 6.8, 3.4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (highlighted) {
    ctx.save();
    ctx.strokeStyle = COLOURS.gold;
    ctx.lineWidth = 3.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, STONE_RADIUS + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawBrush(ctx, stone, sweepPower, phase) {
  if (!stone || !stone.moving || sweepPower < 0.05) return;
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  const sway = Math.sin(phase) * (10 + sweepPower * 16);
  const bx = stone.x + ux * 34 - uy * sway;
  const by = stone.y + uy * 34 + ux * sway;
  ctx.save();
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bx - ux * 8, by - uy * 8);
  ctx.lineTo(bx - ux * 58 - uy * 22, by - uy * 58 + ux * 22);
  ctx.stroke();
  ctx.translate(bx, by);
  ctx.rotate(Math.atan2(uy, ux));
  ctx.fillStyle = '#22303c';
  roundRect(ctx, -7, -24, 14, 48, 6);
  ctx.fill();
  ctx.fillStyle = COLOURS.gold;
  roundRect(ctx, -7, -24, 14, 8, 4);
  ctx.fill();
  ctx.restore();
}

export function drawAimPreview(ctx, path, target) {
  if (!path || path.length < 2) return;
  ctx.save();
  for (let i = 0; i < path.length; i++) {
    const point = path[i];
    const fade = 1 - i / path.length;
    ctx.fillStyle = `rgba(23,80,140,${0.16 + fade * 0.6})`;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 3 + fade * 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (target) {
    ctx.strokeStyle = COLOURS.houseRed;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(target.x, target.y, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(target.x - 27, target.y);
    ctx.lineTo(target.x + 27, target.y);
    ctx.moveTo(target.x, target.y - 27);
    ctx.lineTo(target.x, target.y + 27);
    ctx.stroke();
  }
  ctx.restore();
}

export function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

export { drawReplayGhost };
