// The rival skip plans on the real physics: it simulates candidate draws,
// guards, takeouts and freezes on a cloned sheet, scores where every stone
// finishes, then throws the best plan with an error sized by its skill.

import { HOUSE, SHEET, distanceToButton, isCountingStone, isFreeGuard } from './sheetGeometry.js';
import { simulateThrow } from './stonePhysics.js';
import { scoreEnd } from './matchRules.js';

// How good a sheet looks for `team`. Counting stones dominate; guards in
// front of your own counters and stones buried behind cover add value.
export function evaluateSheet(stones, team) {
  const live = stones.filter((s) => !s.removed);
  const result = scoreEnd(live);
  let value = 0;
  if (result.team === team) value += 3.2 + result.points * 2.4;
  if (result.team && result.team !== team) value -= 3.2 + result.points * 2.4;

  for (const stone of live) {
    const mine = stone.team === team;
    const sign = mine ? 1 : -1;
    const d = distanceToButton(stone);
    if (isCountingStone(stone)) {
      value += sign * (1.5 - d / (HOUSE.twelveFoot + 40));
      // A counter with a friendly guard in front of it is hard to remove.
      const guarded = live.some(
        (other) =>
          other.team === stone.team &&
          other.id !== stone.id &&
          isFreeGuard(other) &&
          Math.abs(other.y - stone.y) < 34 &&
          other.x < stone.x,
      );
      if (guarded) value += sign * 0.55;
    } else if (isFreeGuard(stone)) {
      value += sign * 0.5;
    }
  }
  return value;
}

function angleTo(x, y) {
  return Math.atan2(y - SHEET.centreY, x - SHEET.hackX);
}

// Candidate plans for the situation. Each is a call, an aim point, a weight
// and a turn; the simulator finds out which one the ice likes.
export function candidatePlans(match, team) {
  const plans = [];
  const live = match.stones.filter((s) => !s.removed);
  const ranked = [...live].sort((a, b) => distanceToButton(a) - distanceToButton(b));
  const bestFoe = ranked.find((s) => s.team !== team && isCountingStone(s));
  const bestOwn = ranked.find((s) => s.team === team && isCountingStone(s));
  const ownGuard = live.find((s) => s.team === team && isFreeGuard(s));
  const early = match.thrown[team] < 3;
  const lastStone = match.thrown[team] === 7;

  for (const spin of [-0.8, 0.8]) {
    for (const dy of [-46, -18, 0, 18, 46]) {
      for (const power of [0.42, 0.46, 0.5]) {
        plans.push({ call: 'draw', angle: angleTo(HOUSE.x, HOUSE.y + dy) - spin * 0.035, power, spin });
      }
    }
  }
  if (early || bestOwn) {
    for (const dy of [-70, -30, 30, 70]) {
      plans.push({ call: 'guard', angle: angleTo(HOUSE.x - 195, HOUSE.y + dy), power: 0.29, spin: dy > 0 ? -0.6 : 0.6 });
    }
  }
  if (bestFoe) {
    for (const power of [0.62, 0.72, 0.82]) {
      for (const dy of [-10, 0, 10]) {
        plans.push({ call: 'takeout', angle: angleTo(bestFoe.x, bestFoe.y + dy), power, spin: 0.25 });
        plans.push({ call: 'takeout', angle: angleTo(bestFoe.x, bestFoe.y + dy), power, spin: -0.25 });
      }
    }
    plans.push({ call: 'freeze', angle: angleTo(bestFoe.x - 30, bestFoe.y), power: 0.47, spin: 0.5 });
    plans.push({ call: 'freeze', angle: angleTo(bestFoe.x - 30, bestFoe.y), power: 0.47, spin: -0.5 });
  }
  if (ownGuard) {
    plans.push({ call: 'raise', angle: angleTo(ownGuard.x, ownGuard.y), power: 0.52, spin: 0.3 });
    plans.push({ call: 'raise', angle: angleTo(ownGuard.x, ownGuard.y), power: 0.58, spin: -0.3 });
  }
  if (lastStone && !bestFoe) {
    plans.push({ call: 'draw', angle: angleTo(HOUSE.x, HOUSE.y), power: 0.45, spin: 0.8 });
  }
  return plans;
}

export function chooseRivalShot(match, team, rng) {
  const rival = match.rival;
  const plans = candidatePlans(match, team);
  let best = null;
  for (const plan of plans) {
    const sim = simulateThrow(match.stones, team, plan.angle, plan.power, plan.spin, rival.sweep * 0.7);
    let value = evaluateSheet(sim.stones, team);
    // Nerve: bold skips pay a little extra for the aggressive call.
    if (plan.call === 'takeout') value += rival.nerve * 0.35;
    if (plan.call === 'guard') value += (1 - rival.nerve) * 0.2;
    value += rng.next() * 0.08;
    if (!best || value > best.value) best = { ...plan, value };
  }

  // Execution error shrinks with skill; even the champion is not a robot.
  const errorScale = 1 - rival.skill;
  const angleError = rng.bell() * 0.016 * errorScale;
  const powerError = rng.bell() * 0.075 * errorScale;
  return {
    call: best.call,
    angle: best.angle + angleError,
    power: Math.max(0.12, Math.min(0.97, best.power + powerError)),
    spin: best.spin,
    plannedValue: best.value,
  };
}
