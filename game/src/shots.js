// Staged screenshot states (?shot=cover|measure|title|result). Each one
// drives the real match state and renderer into a moment worth judging:
// a live takeout slide with its brush trail, an end being measured, the
// title catalogue, and a finished match table.

import { HOUSE, SHEET } from './sheetGeometry.js';
import { makeStone } from './stonePhysics.js';
import { createMatch } from './matchRules.js';
import { rivalByIndex } from './rivalSkips.js';
import { callById } from './shotCalls.js';

function place(match, team, x, y) {
  const stone = makeStone(team, x, y);
  match.stones.push(stone);
  return stone;
}

function endRecords(rows) {
  return rows.map(([you, rival, hammer]) => ({ you, rival, hammer }));
}

export function applyShotState(state, name) {
  if (!name) return false;
  state.shotFreeze = true;

  if (name === 'title') {
    state.screen = 'title';
    state.rivalIndex = 3;
    state.unlocked = 3;
    state.drillStars = [3, 2, 1];
    state.match = createMatch(rivalByIndex(3));
    return true;
  }

  if (name === 'result') {
    const match = createMatch(rivalByIndex(3));
    match.endScores = endRecords([
      [2, 0, 'rival'], [0, 1, 'you'], [3, 0, 'rival'], [0, 2, 'you'],
      [1, 0, 'rival'], [2, 0, 'you'], [0, 2, 'rival'], [1, 0, 'you'],
    ]);
    match.scores = { you: 9, rival: 5 };
    match.end = 8;
    match.finished = true;
    match.winner = 'you';
    match.stats = {
      shots: 64, drawsInHouse: 21, takeoutsMade: 11, takeoutsTried: 14,
      sweepMetres: 412, bestEnd: 3, buttonStones: 6,
    };
    place(match, 'you', HOUSE.x - 8, HOUSE.y + 6);
    place(match, 'you', HOUSE.x + 44, HOUSE.y - 38);
    place(match, 'rival', HOUSE.x - 70, HOUSE.y + 52);
    state.match = match;
    state.screen = 'result';
    return true;
  }

  if (name === 'measure') {
    const match = createMatch(rivalByIndex(3));
    match.end = 7;
    match.hammer = 'you';
    match.scores = { you: 7, rival: 3 };
    match.endScores = endRecords([
      [2, 0, 'rival'], [0, 1, 'you'], [3, 0, 'rival'],
      [0, 2, 'you'], [1, 0, 'rival'], [1, 0, 'you'],
    ]);
    match.thrown = { you: 8, rival: 8 };
    const counting = [
      place(match, 'you', HOUSE.x - 6, HOUSE.y - 4),
      place(match, 'you', HOUSE.x + 38, HOUSE.y + 30),
      place(match, 'you', HOUSE.x - 52, HOUSE.y + 44),
    ];
    place(match, 'rival', HOUSE.x + 86, HOUSE.y - 58);
    place(match, 'rival', HOUSE.x - 118, HOUSE.y - 96);
    place(match, 'you', HOUSE.x - 205, HOUSE.y - 40);
    place(match, 'rival', HOUSE.x - 250, HOUSE.y + 88);
    state.match = match;
    state.screen = 'play';
    state.phase = 'endBanner';
    state.highlightIds = counting.map((s) => s.id);
    state.banner = { title: 'YOU SCORE 3', subtitle: 'END 7 MEASURED · HAMMER PASSES TO RUNA' };
    state.call = callById('draw');
    state.message = 'THREE COUNTING';
    return true;
  }

  // Cover: end 6, your takeout sliding with the brush working hard.
  const match = createMatch(rivalByIndex(3));
  match.end = 6;
  match.hammer = 'you';
  match.scores = { you: 5, rival: 4 };
  match.endScores = endRecords([
    [2, 0, 'rival'], [0, 1, 'you'], [3, 0, 'rival'], [0, 2, 'you'], [0, 1, 'rival'],
  ]);
  match.thrown = { you: 6, rival: 6 };
  match.turn = 'you';
  place(match, 'rival', HOUSE.x - 14, HOUSE.y - 18); // shot stone
  place(match, 'you', HOUSE.x + 42, HOUSE.y + 36);
  place(match, 'rival', HOUSE.x + 78, HOUSE.y - 64);
  place(match, 'you', HOUSE.x - 58, HOUSE.y + 58);
  place(match, 'you', HOUSE.x - 198, HOUSE.y - 34); // centre guard
  place(match, 'rival', HOUSE.x - 262, HOUSE.y + 96); // corner guard
  place(match, 'you', HOUSE.x - 330, HOUSE.y + 150);
  place(match, 'rival', HOUSE.x + 30, HOUSE.y + 104);
  place(match, 'rival', 428, SHEET.centreY - 128);
  place(match, 'you', 372, SHEET.centreY + 118);

  const sliding = place(match, 'you', 586, SHEET.centreY - 22);
  sliding.vx = 330;
  sliding.vy = 14;
  sliding.spin = 0.8;
  sliding.moving = true;

  state.match = match;
  state.screen = 'play';
  state.phase = 'slide';
  state.activeStone = sliding;
  state.call = callById('takeout');
  state.aimPower = 0.72;
  state.spin = 0.8;
  state.sweep.power = 0.92;
  state.sweep.held = true;
  state.sweep.trail = [];
  for (let i = 0; i < 64; i++) {
    const t = i / 63;
    state.sweep.trail.push({
      x: SHEET.hackX + (sliding.x - SHEET.hackX) * t,
      y: SHEET.centreY + (sliding.y - SHEET.centreY) * t * t + Math.sin(t * 9) * 5,
      strength: 0.55 + t * 0.45,
      age: (1 - t) * 4,
    });
  }
  state.message = 'HURRY HARD!';
  return true;
}
