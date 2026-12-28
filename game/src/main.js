// HARBOUR GLASS — boot, turn flow and input. The match rules, physics,
// rival planning, sweeping and drawing each live in their own module;
// this file wires them into a playable 8-end match and 3 star drills.

import { HOUSE, SHEET, VIEW, distanceToButton, isCountingStone, stoppedShortOfHog } from './sheetGeometry.js';
import { makeStone, throwStone, stepStones, anyMoving, stoneSpeed, simulateThrow } from './stonePhysics.js';
import {
  createMatch, nextTurn, endIsComplete, finishEnd, scoreEnd, snapshotFreeGuards,
  checkFreeGuardViolation, otherTeam, isLastStone,
} from './matchRules.js';
import { SHOT_CALLS, callById, callByKey, callTarget, callVerdict } from './shotCalls.js';
import { chooseRivalShot } from './aiSkip.js';
import { RIVAL_SKIPS, rivalByIndex, loadUnlockedSkips, saveUnlockedSkips } from './rivalSkips.js';
import { createSweepState, noteMouseMove, updateSweep } from './sweeping.js';
import { createReplay, startRecording, recordPoint, stopRecording } from './replay.js';
import { DRILLS, DRILL_STONES, drillByIndex, starLine } from './drills.js';
import { createAudio } from './audio.js';
import { makeRng, seedFromLocation } from './rng.js';
import { drawBackdrop, drawSheet, drawBrushTrail, drawStone, drawBrush, drawAimPreview, drawReplayGhost } from './renderSheet.js';
import { drawTopBar, drawSidePanel, drawBanner, drawTitle, drawResult, drawHelp } from './renderHud.js';
import { applyShotState } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const state = {
  screen: 'title',
  mode: 'match',
  paused: false,
  help: false,
  muted: false,
  time: 0,
  seed: seedFromLocation(),
  rng: null,
  match: null,
  rivalIndex: 0,
  unlocked: loadUnlockedSkips(),
  drillIndex: 0,
  drillStars: [0, 0, 0],
  drillThrown: 0,
  call: SHOT_CALLS[0],
  aimAngle: 0,
  aimPower: SHOT_CALLS[0].defaultPower,
  charging: false,
  chargeDirection: 1,
  spin: 0.8,
  phase: 'aim',
  phaseTimer: 0,
  activeStone: null,
  guardSnapshot: [],
  beforeThrow: null,
  sweep: createSweepState(),
  replay: createReplay(),
  showReplay: false,
  previewPath: null,
  previewTarget: null,
  banner: null,
  highlightIds: [],
  message: '',
  mouse: { x: HOUSE.x, y: HOUSE.y },
  audio: createAudio(),
  shotFreeze: false,
  aiPlan: null,
};
state.rng = makeRng(state.seed);
state.match = createMatch(rivalByIndex(0));

function houseCounts() {
  const live = state.match.stones.filter((s) => !s.removed && isCountingStone(s));
  return {
    youInHouse: live.filter((s) => s.team === 'you').length,
    rivalInHouse: live.filter((s) => s.team === 'rival').length,
  };
}

function aimAtCallTarget() {
  const target = callTarget(state.call, state.match.stones, 'you', HOUSE);
  state.previewTarget = target;
  state.aimAngle = Math.atan2(target.y - SHEET.centreY, target.x - SHEET.hackX);
}

function refreshPreview() {
  if (state.phase !== 'aim' && state.phase !== 'charge') {
    state.previewPath = null;
    return;
  }
  const sim = simulateThrow(state.match.stones, 'you', state.aimAngle, state.aimPower, state.spin, 0);
  state.previewPath = sim.path;
}

function beginTurn() {
  state.activeStone = null;
  state.highlightIds = [];
  state.banner = null;
  if (state.mode === 'drill') {
    state.phase = 'aim';
    state.call = callById(state.drillIndex === 1 ? 'takeout' : 'draw');
    state.aimPower = state.call.defaultPower;
    aimAtCallTarget();
    state.message = `${drillByIndex(state.drillIndex).name} · STONE ${state.drillThrown + 1}/${DRILL_STONES}`;
    return;
  }
  const match = state.match;
  if (endIsComplete(match)) {
    showEndBanner();
    return;
  }
  match.turn = nextTurn(match);
  if (match.turn === 'rival') {
    state.phase = 'aiWait';
    state.phaseTimer = 1.0;
    state.aiPlan = chooseRivalShot(match, 'rival', state.rng);
    state.call = callById(state.aiPlan.call);
    state.message = `${match.rival.name.split(' ')[0]} CALLS ${state.call.name}`;
  } else {
    state.phase = 'aim';
    state.aimPower = state.call.defaultPower;
    aimAtCallTarget();
    state.message = isLastStone(match, 'you') ? 'LAST STONE — HAMMER IN HAND' : 'YOUR STONE';
  }
}

function startMatch(rivalIndex) {
  state.mode = 'match';
  state.rivalIndex = rivalIndex;
  state.match = createMatch(rivalByIndex(rivalIndex));
  state.screen = 'play';
  state.sweep = createSweepState();
  state.showReplay = false;
  state.audio.harbourBell();
  beginTurn();
}

function startDrill(index) {
  state.mode = 'drill';
  state.drillIndex = index;
  state.drillThrown = 0;
  state.match = createMatch(rivalByIndex(0));
  state.match.stones = drillByIndex(index).setup();
  state.screen = 'play';
  state.sweep = createSweepState();
  beginTurn();
}

function deliver(team, angle, power, spin, callId) {
  const match = state.match;
  const stone = makeStone(team, SHEET.hackX, SHEET.centreY);
  match.stones.push(stone);
  state.guardSnapshot = snapshotFreeGuards(match, team);
  state.beforeThrow = houseCounts();
  throwStone(stone, angle, power, spin);
  stone.thrownAt = state.time;
  if (state.mode === 'match') match.thrown[team] += 1;
  else state.drillThrown += 1;
  if (team === 'you') {
    match.stats.shots += 1;
    if (callId === 'takeout') match.stats.takeoutsTried += 1;
  }
  state.activeStone = stone;
  state.phase = 'slide';
  state.charging = false;
  state.sweep.held = false;
  state.showReplay = false;
  startRecording(state.replay, callId, team);
  state.audio.release();
  state.message = team === 'you' ? 'SWEEP WITH HOLD + WIGGLE' : `${match.rival.name.split(' ')[0]} DELIVERS`;
}

function settleSlide() {
  const match = state.match;
  const stone = state.activeStone;
  stopRecording(state.replay);
  state.audio.setSlide(0, 0);

  let note = '';
  if (stone && !stone.removed && stoppedShortOfHog(stone)) {
    stone.removed = true;
    note = 'SHORT OF THE HOG LINE — REMOVED';
  }
  const violation = stone ? checkFreeGuardViolation(match, state.guardSnapshot, stone) : null;
  if (violation) note = 'FREE GUARD RULE — GUARD RESTORED, STONE REMOVED';

  if (stone && stone.team === 'you' && !violation) {
    const after = houseCounts();
    if (state.call.id === 'draw' && !stone.removed && isCountingStone(stone)) match.stats.drawsInHouse += 1;
    if (state.call.id === 'takeout' && after.rivalInHouse < state.beforeThrow.rivalInHouse) {
      match.stats.takeoutsMade += 1;
    }
    if (!stone.removed && distanceToButton(stone) <= HOUSE.button + 14) match.stats.buttonStones += 1;
    note = note || callVerdict(state.call, state.beforeThrow, after, stone);
  }
  state.message = note || 'STONE AT REST';
  state.activeStone = null;

  if (state.mode === 'drill') {
    if (state.drillThrown >= DRILL_STONES) {
      const stars = drillByIndex(state.drillIndex).judge(match.stones);
      state.drillStars[state.drillIndex] = Math.max(state.drillStars[state.drillIndex], stars);
      state.phase = 'drillBanner';
      state.banner = {
        title: `${drillByIndex(state.drillIndex).name} ${starLine(stars)}`,
        subtitle: 'ENTER: NEXT DRILL · ESC: TITLE',
      };
    } else {
      beginTurn();
    }
    return;
  }
  beginTurn();
}

function showEndBanner() {
  const match = state.match;
  const result = scoreEnd(match.stones);
  state.highlightIds = result.counting.map((s) => s.id);
  state.phase = 'endBanner';
  state.phaseTimer = 3.4;
  if (result.team) {
    const who = result.team === 'you' ? 'YOU SCORE' : `${match.rival.name.split(' ')[0]} SCORES`;
    state.banner = {
      title: `${who} ${result.points}`,
      subtitle: `END ${Math.min(match.end, 8)} MEASURED · HAMMER TO ${otherTeam(result.team) === 'you' ? 'YOU' : match.rival.name.split(' ')[0]}`,
    };
    state.audio.scoreBell(result.points);
  } else {
    state.banner = {
      title: 'BLANK END',
      subtitle: `NO SCORE · ${match.hammer === 'you' ? 'YOU KEEP' : `${match.rival.name.split(' ')[0]} KEEPS`} THE HAMMER`,
    };
  }
}

function advanceAfterEnd() {
  const match = state.match;
  const wasExtra = match.extraEnd;
  finishEnd(match);
  state.sweep.trail = [];
  state.banner = null;
  state.highlightIds = [];
  if (match.finished) {
    state.screen = 'result';
    state.phase = 'aim';
    if (match.winner === 'you' && state.rivalIndex >= state.unlocked) {
      state.unlocked = Math.min(RIVAL_SKIPS.length - 1, state.rivalIndex + 1);
      saveUnlockedSkips(state.unlocked);
    }
    state.audio.harbourBell();
    return;
  }
  if (match.extraEnd && !wasExtra) state.message = 'LEVEL SCORES — EXTRA END';
  beginTurn();
}

function update(dt) {
  if (state.paused || state.help || state.shotFreeze) return;
  state.time += dt;
  const match = state.match;

  if (state.screen !== 'play') return;

  if (state.phase === 'charge') {
    state.aimPower += state.chargeDirection * dt / 1.45;
    if (state.aimPower >= 1) { state.aimPower = 1; state.chargeDirection = -1; }
    if (state.aimPower <= 0.04) { state.aimPower = 0.04; state.chargeDirection = 1; }
    refreshPreview();
  }

  if (state.phase === 'aiWait') {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0 && state.aiPlan) {
      const plan = state.aiPlan;
      state.aiPlan = null;
      deliver('rival', plan.angle, plan.power, plan.spin, plan.call);
    }
  }

  if (state.phase === 'endBanner') {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0) advanceAfterEnd();
  }

  if (state.phase === 'slide') {
    const stone = state.activeStone;
    if (stone && stone.team === 'rival') {
      state.sweep.held = stone.moving && stoneSpeed(stone) < 310;
      state.sweep.wiggle = Math.max(state.sweep.wiggle, match.rival.sweep);
    }
    const sweepBefore = state.sweep.metres;
    const sweepPower = updateSweep(state.sweep, dt, stone, stone ? stoneSpeed(stone) : 0);
    if (stone && stone.team === 'you') match.stats.sweepMetres += state.sweep.metres - sweepBefore;
    const events = [];
    stepStones(match.stones, dt, stone ? stone.id : -1, sweepPower, events);
    for (const event of events) {
      if (event.type === 'clack' && !state.muted) state.audio.clack(event.strength);
    }
    recordPoint(state.replay, stone, sweepPower);
    if (!state.muted) state.audio.setSlide(stone ? stoneSpeed(stone) : 0, sweepPower);
    if (!anyMoving(match.stones)) settleSlide();
  } else {
    updateSweep(state.sweep, dt, null, 0);
  }
}

function render() {
  drawBackdrop(ctx, state.time);
  drawSheet(ctx);
  drawBrushTrail(ctx, state.sweep.trail);
  if (state.showReplay) drawReplayGhost(ctx, state.replay);
  if (state.screen === 'play' && (state.phase === 'aim' || state.phase === 'charge')) {
    drawAimPreview(ctx, state.previewPath, state.previewTarget);
  }
  const sorted = [...state.match.stones].sort((a, b) => a.y - b.y);
  for (const stone of sorted) {
    drawStone(ctx, stone, state.match.rival.colour, state.highlightIds.includes(stone.id));
  }
  if (state.phase === 'slide') {
    drawBrush(ctx, state.activeStone, state.sweep.power, state.sweep.brushPhase);
  }
  drawTopBar(ctx, state);
  drawSidePanel(ctx, state);
  ctx.fillStyle = 'rgba(185,217,234,0.9)';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Mouse aim · hold SPACE/mouse charge, release deliver · hold+wiggle sweep · 1-5 call · A/D turn · R replay · H help', 56, 782);

  if (state.banner && state.screen === 'play') drawBanner(ctx, state.banner.title, state.banner.subtitle);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'result') drawResult(ctx, state);
  if (state.help) drawHelp(ctx);
  if (state.paused) drawBanner(ctx, 'PAUSED', 'P TO RESUME');
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW.width / rect.width),
    y: (event.clientY - rect.top) * (VIEW.height / rect.height),
  };
}

canvas.addEventListener('mousemove', (event) => {
  const point = canvasPoint(event);
  state.mouse = point;
  noteMouseMove(state.sweep, point.y);
  if (state.screen === 'play' && state.phase === 'aim') {
    const angle = Math.atan2(point.y - SHEET.centreY, Math.max(60, point.x - SHEET.hackX));
    state.aimAngle = Math.max(-0.24, Math.min(0.24, angle));
    refreshPreview();
  }
});

function pressDown() {
  state.audio.unlock();
  if (state.screen !== 'play' || state.paused || state.help) return;
  if (state.phase === 'aim') {
    state.phase = 'charge';
    state.charging = true;
    state.aimPower = 0.04;
    state.chargeDirection = 1;
  } else if (state.phase === 'slide' && state.activeStone && state.activeStone.team === 'you') {
    state.sweep.held = true;
  } else if (state.phase === 'endBanner') {
    advanceAfterEnd();
  }
}

function pressUp() {
  if (state.screen !== 'play') return;
  if (state.phase === 'charge') {
    deliver('you', state.aimAngle, state.aimPower, state.spin, state.call.id);
  }
  state.sweep.held = false;
}

canvas.addEventListener('mousedown', pressDown);
window.addEventListener('mouseup', pressUp);

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  state.audio.unlock();
  if (key === 'h') { state.help = !state.help; return; }
  if (state.help && key === 'escape') { state.help = false; return; }
  if (key === 'p' && state.screen === 'play') { state.paused = !state.paused; return; }
  if (key === 'm') { state.muted = !state.muted; return; }

  if (state.screen === 'title') {
    if (key === 'arrowup') state.rivalIndex = Math.max(0, state.rivalIndex - 1);
    if (key === 'arrowdown') state.rivalIndex = Math.min(state.unlocked, state.rivalIndex + 1);
    if (key === 'enter' && state.rivalIndex <= state.unlocked) startMatch(state.rivalIndex);
    if (key === 't') startDrill(0);
    return;
  }
  if (state.screen === 'result') {
    if (key === 'enter') startMatch(Math.min(RIVAL_SKIPS.length - 1, state.rivalIndex + (state.match.winner === 'you' ? 1 : 0)));
    if (key === 'escape') state.screen = 'title';
    return;
  }
  if (state.phase === 'drillBanner') {
    if (key === 'enter') startDrill((state.drillIndex + 1) % DRILLS.length);
    if (key === 'escape') state.screen = 'title';
    return;
  }
  if (key === 'escape') { state.screen = 'title'; return; }
  if (key === ' ') {
    event.preventDefault();
    if (!event.repeat) pressDown();
    return;
  }
  const call = callByKey(key);
  if (call && state.phase === 'aim') {
    state.call = call;
    state.aimPower = call.defaultPower;
    aimAtCallTarget();
    refreshPreview();
    return;
  }
  if ((key === 'a' || key === 'd') && state.phase === 'aim') {
    state.spin = Math.max(-1, Math.min(1, state.spin + (key === 'd' ? 0.4 : -0.4)));
    refreshPreview();
    return;
  }
  if (key === 'r') state.showReplay = !state.showReplay;
});

window.addEventListener('keyup', (event) => {
  if (event.key === ' ') pressUp();
});

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
if (shotName) {
  applyShotState(state, shotName);
  state.time = 12.5;
} else {
  refreshPreview();
}
window.__shotReady = true;
window.__harbourGlass = state;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
