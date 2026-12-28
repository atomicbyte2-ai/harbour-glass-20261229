// Three star drills on the practice sheet. Each drill deals a set position,
// gives three stones, and awards stars for how the sheet finishes.

import { HOUSE, SHEET } from './sheetGeometry.js';
import { makeStone } from './stonePhysics.js';
import { scoreEnd } from './matchRules.js';

export const DRILLS = [
  {
    id: 'button-draw',
    name: 'BUTTON DRAW',
    brief: 'Draw three stones. Closest to the button earns the stars.',
    setup: () => [],
    judge: (stones) => {
      const mine = stones.filter((s) => !s.removed && s.team === 'you');
      const best = Math.min(...mine.map((s) => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y)), 999);
      return best <= 30 ? 3 : best <= 62 ? 2 : best <= 118 ? 1 : 0;
    },
  },
  {
    id: 'clear-the-house',
    name: 'CLEAR THE HOUSE',
    brief: 'Two rival counters sit in the house. Take them both out.',
    setup: () => [
      makeStone('rival', HOUSE.x - 12, HOUSE.y - 26),
      makeStone('rival', HOUSE.x + 34, HOUSE.y + 30),
      makeStone('you', HOUSE.x - 196, HOUSE.y + 64),
    ],
    judge: (stones) => {
      const left = stones.filter(
        (s) => !s.removed && s.team === 'rival' && Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) <= 132,
      ).length;
      return left === 0 ? 3 : left === 1 ? 1 : 0;
    },
  },
  {
    id: 'guard-the-shot',
    name: 'GUARD THE SHOT',
    brief: 'You sit shot stone. Guard it, then draw a second counter.',
    setup: () => [
      makeStone('you', HOUSE.x - 6, HOUSE.y + 8),
      makeStone('rival', HOUSE.x + 52, HOUSE.y - 44),
    ],
    judge: (stones) => {
      const result = scoreEnd(stones);
      if (result.team !== 'you') return 0;
      const guard = stones.some(
        (s) => !s.removed && s.team === 'you' && s.x > SHEET.hogX && s.x < HOUSE.x - 120,
      );
      return result.points >= 2 && guard ? 3 : result.points >= 2 || guard ? 2 : 1;
    },
  },
];

export const DRILL_STONES = 3;

export function drillByIndex(index) {
  return DRILLS[Math.max(0, Math.min(DRILLS.length - 1, index))];
}

export function starLine(stars) {
  return '★'.repeat(stars) + '☆'.repeat(3 - stars);
}
