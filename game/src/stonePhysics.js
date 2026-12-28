// Stone motion: ice friction, spin curl that bites harder as the stone
// slows, sweeping that stretches the slide and straightens the line, and
// equal-mass collisions between granite stones.

import { STONE_RADIUS, isOutOfPlay } from './sheetGeometry.js';

export const ICE_FRICTION = 95; // px/s^2 of deceleration on clean ice
export const SWEEP_FRICTION_CUT = 0.26; // full sweeping removes 26% of it
export const SWEEP_CURL_CUT = 0.5;
export const CURL_STRENGTH = 10.5;
export const RESTITUTION = 0.92;
export const STOP_SPEED = 4;

let nextStoneId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextStoneId++,
    team, // 'you' or 'rival'
    x,
    y,
    vx: 0,
    vy: 0,
    spin: 0,
    moving: false,
    removed: false,
    thrownAt: 0,
  };
}

export function cloneStones(stones) {
  return stones.map((s) => ({ ...s }));
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

export function throwStone(stone, angle, power, spin) {
  const speed = 150 + power * 430;
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = spin;
  stone.moving = true;
  stone.removed = false;
  return speed;
}

// Weight names a skip would call, from the release speed.
export function weightName(power) {
  if (power < 0.24) return 'GUARD WEIGHT';
  if (power < 0.42) return 'DRAW WEIGHT';
  if (power < 0.55) return 'HACK WEIGHT';
  if (power < 0.72) return 'HIT WEIGHT';
  if (power < 0.88) return 'PEEL WEIGHT';
  return 'BOARD WEIGHT';
}

function stepStone(stone, dt, sweepPower) {
  const speed = stoneSpeed(stone);
  if (speed <= 0) return;
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;

  // Curl: sideways acceleration, stronger late in the slide.
  const lateBite = Math.min(2.1, Math.max(0.5, 190 / Math.max(speed, 70)));
  const curl = stone.spin * CURL_STRENGTH * lateBite * (1 - SWEEP_CURL_CUT * sweepPower);
  stone.vx += -uy * curl * dt;
  stone.vy += ux * curl * dt;

  const friction = ICE_FRICTION * (1 - SWEEP_FRICTION_CUT * sweepPower);
  const newSpeed = Math.max(0, stoneSpeed(stone) - friction * dt);
  if (newSpeed <= STOP_SPEED) {
    stone.vx = 0;
    stone.vy = 0;
    stone.moving = false;
    return;
  }
  const scale = newSpeed / stoneSpeed(stone);
  stone.vx *= scale;
  stone.vy *= scale;
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
}

function collidePair(a, b, events) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minDist = STONE_RADIUS * 2;
  if (dist === 0 || dist >= minDist) return;
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = (minDist - dist) / 2;
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;

  const relative = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (relative <= 0) return;
  const impulse = ((1 + RESTITUTION) / 2) * relative;
  a.vx -= impulse * nx;
  a.vy -= impulse * ny;
  b.vx += impulse * nx;
  b.vy += impulse * ny;
  a.moving = stoneSpeed(a) > STOP_SPEED;
  b.moving = stoneSpeed(b) > STOP_SPEED;
  if (events) events.push({ type: 'clack', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, strength: Math.min(1, relative / 420) });
}

// Advance every live stone. sweepPower (0..1) applies to the stone named by
// sweptId, the one the brush is working on.
export function stepStones(stones, dt, sweptId = -1, sweepPower = 0, events = null) {
  const subSteps = Math.max(1, Math.ceil(dt / (1 / 240)));
  const sub = dt / subSteps;
  for (let i = 0; i < subSteps; i++) {
    for (const stone of stones) {
      if (stone.removed || !stone.moving) continue;
      stepStone(stone, sub, stone.id === sweptId ? sweepPower : 0);
    }
    for (let a = 0; a < stones.length; a++) {
      if (stones[a].removed) continue;
      for (let b = a + 1; b < stones.length; b++) {
        if (stones[b].removed) continue;
        if (stones[a].moving || stones[b].moving) collidePair(stones[a], stones[b], events);
      }
    }
    for (const stone of stones) {
      if (!stone.removed && isOutOfPlay(stone)) {
        stone.removed = true;
        stone.moving = false;
        stone.vx = 0;
        stone.vy = 0;
        if (events) events.push({ type: 'out', stoneId: stone.id, team: stone.team });
      }
    }
  }
}

export function anyMoving(stones) {
  return stones.some((s) => !s.removed && s.moving);
}

// Run a throw to rest on a cloned sheet. The rival skip and the aim preview
// both plan with this, so what they predict is what the ice does.
export function simulateThrow(stones, team, angle, power, spin, sweepPlan = 0) {
  const sim = cloneStones(stones);
  const thrown = makeStone(team, 148, 424);
  sim.push(thrown);
  throwStone(thrown, angle, power, spin);
  const path = [{ x: thrown.x, y: thrown.y }];
  let guard = 0;
  while (anyMoving(sim) && guard < 2400) {
    const sweeping = sweepPlan > 0 && thrown.moving && stoneSpeed(thrown) < 300 ? sweepPlan : 0;
    stepStones(sim, 1 / 120, thrown.id, sweeping);
    if (guard % 6 === 0) path.push({ x: thrown.x, y: thrown.y });
    guard++;
  }
  path.push({ x: thrown.x, y: thrown.y });
  return { stones: sim, thrown, path };
}
