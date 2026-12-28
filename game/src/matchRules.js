// Match rules: 8 ends, 8 stones a team an end, hammer to the team that did
// not score, blank ends keep the hammer, the free-guard rule early in an
// end, and an extra end when the scores finish level.

import { distanceToButton, isCountingStone, isFreeGuard } from './sheetGeometry.js';

export const ENDS_IN_MATCH = 8;
export const STONES_PER_TEAM = 8;
export const FREE_GUARD_STONES = 4; // first four stones of the end

export function otherTeam(team) {
  return team === 'you' ? 'rival' : 'you';
}

export function createMatch(rival) {
  return {
    rival,
    end: 1,
    hammer: 'rival', // the visitor takes the first hammer; earn it back
    scores: { you: 0, rival: 0 },
    endScores: [], // { you, rival, hammer } per finished end
    stones: [],
    thrown: { you: 0, rival: 0 },
    turn: 'you',
    extraEnd: false,
    finished: false,
    winner: null,
    stats: {
      shots: 0,
      drawsInHouse: 0,
      takeoutsMade: 0,
      takeoutsTried: 0,
      sweepMetres: 0,
      bestEnd: 0,
      buttonStones: 0,
    },
  };
}

export function stonesLeftInEnd(match, team) {
  return STONES_PER_TEAM - match.thrown[team];
}

export function endIsComplete(match) {
  return match.thrown.you >= STONES_PER_TEAM && match.thrown.rival >= STONES_PER_TEAM;
}

// The team without the hammer throws first, then teams alternate.
export function nextTurn(match) {
  if (endIsComplete(match)) return null;
  const first = otherTeam(match.hammer);
  const totalThrown = match.thrown.you + match.thrown.rival;
  const turn = totalThrown % 2 === 0 ? first : match.hammer;
  if (match.thrown[turn] >= STONES_PER_TEAM) return otherTeam(turn);
  return turn;
}

export function isLastStone(match, team) {
  return team === match.hammer && match.thrown[team] === STONES_PER_TEAM - 1;
}

// Score the house: the team owning the closest stone counts every one of
// its stones that sits closer than the other team's best.
export function scoreEnd(stones) {
  const live = stones.filter((s) => !s.removed && isCountingStone(s));
  if (live.length === 0) return { team: null, points: 0, counting: [] };
  const ranked = [...live].sort((a, b) => distanceToButton(a) - distanceToButton(b));
  const best = ranked[0];
  const counting = [];
  for (const stone of ranked) {
    if (stone.team !== best.team) break;
    counting.push(stone);
  }
  return { team: best.team, points: counting.length, counting };
}

// Who is sitting shot stone right now, and how many they would count.
export function currentShot(stones) {
  const result = scoreEnd(stones);
  return { team: result.team, counting: result.points };
}

export function freeGuardRuleActive(match) {
  return match.thrown.you + match.thrown.rival < FREE_GUARD_STONES;
}

// Snapshot the protected guards before a throw, so a violation can be
// undone exactly: guards go back, the thrown stone leaves play.
export function snapshotFreeGuards(match, throwingTeam) {
  if (!freeGuardRuleActive(match)) return [];
  return match.stones
    .filter((s) => !s.removed && s.team !== throwingTeam && isFreeGuard(s))
    .map((s) => ({ id: s.id, x: s.x, y: s.y }));
}

export function checkFreeGuardViolation(match, snapshot, thrownStone) {
  const broken = [];
  for (const guard of snapshot) {
    const stone = match.stones.find((s) => s.id === guard.id);
    if (!stone || stone.removed || Math.hypot(stone.x - guard.x, stone.y - guard.y) > 2) {
      broken.push(guard);
    }
  }
  if (broken.length === 0) return null;
  for (const guard of broken) {
    const stone = match.stones.find((s) => s.id === guard.id);
    if (stone) {
      stone.x = guard.x;
      stone.y = guard.y;
      stone.vx = 0;
      stone.vy = 0;
      stone.moving = false;
      stone.removed = false;
    }
  }
  thrownStone.removed = true;
  thrownStone.moving = false;
  return broken.length;
}

// Fold a finished end into the match. Returns what happened for the banner.
export function finishEnd(match) {
  const result = scoreEnd(match.stones);
  const record = { you: 0, rival: 0, hammer: match.hammer };
  if (result.team) {
    record[result.team] = result.points;
    match.scores[result.team] += result.points;
    match.stats.bestEnd = Math.max(match.stats.bestEnd, result.team === 'you' ? result.points : 0);
    match.hammer = otherTeam(result.team);
  }
  // A blank end leaves the hammer where it is.
  match.endScores.push(record);

  const endsPlayed = match.endScores.length;
  const tied = match.scores.you === match.scores.rival;
  if (endsPlayed >= ENDS_IN_MATCH && !tied) {
    match.finished = true;
    match.winner = match.scores.you > match.scores.rival ? 'you' : 'rival';
  } else if (endsPlayed >= ENDS_IN_MATCH && tied) {
    match.extraEnd = true;
  }
  match.end = endsPlayed + 1;
  match.stones = [];
  match.thrown = { you: 0, rival: 0 };
  match.turn = nextTurn(match);
  return { ...result, record, blank: !result.team };
}

export function matchGrade(match) {
  const margin = match.scores.you - match.scores.rival;
  if (match.winner !== 'you') return margin >= -2 ? 'C' : 'D';
  if (margin >= 6) return 'S';
  if (margin >= 4) return 'A';
  if (margin >= 2) return 'B';
  return 'C';
}
