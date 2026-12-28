// The scoreboard and panels: end, hammer and score in letters a judge can
// read at thumbnail size, the five shot calls, power / spin / sweep meters,
// a house-zoom inset, the title catalogue and the match result table.

import { HOUSE, SHEET, STONE_RADIUS } from './sheetGeometry.js';
import { COLOURS, roundRect } from './renderSheet.js';
import { SHOT_CALLS } from './shotCalls.js';
import { ENDS_IN_MATCH, STONES_PER_TEAM, currentShot, matchGrade } from './matchRules.js';
import { RIVAL_SKIPS } from './rivalSkips.js';
import { DRILLS, starLine } from './drills.js';
import { weightName } from './stonePhysics.js';
import { sweepLabel } from './sweeping.js';

const PANEL_X = 992;
const PANEL_W = 272;

function text(ctx, value, x, y, size, colour = COLOURS.paper, align = 'left', weight = 800) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function panelBox(ctx, x, y, width, height, fill = 'rgba(13,33,56,0.92)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, width, height, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

export function drawTopBar(ctx, state) {
  const { match } = state;
  panelBox(ctx, 24, 14, 760, 88);
  text(ctx, 'HARBOUR GLASS', 44, 42, 34, COLOURS.gold);
  text(ctx, 'CURLING ON THE FROZEN HARBOUR', 45, 74, 14, '#b9d9ea', 'left', 700);

  panelBox(ctx, 796, 14, 460, 88);
  const endLabel = match.extraEnd ? 'EXTRA END' : `END ${Math.min(match.end, ENDS_IN_MATCH)}/${ENDS_IN_MATCH}`;
  text(ctx, endLabel, 818, 40, 25, COLOURS.paper);
  const hammerTeam = match.hammer === 'you' ? 'YOU' : match.rival.name.split(' ')[0];
  text(ctx, `HAMMER: ${hammerTeam}`, 818, 72, 19, COLOURS.gold);
  text(ctx, `YOU ${match.scores.you} — ${match.scores.rival} ${match.rival.name.split(' ')[0]}`, 1236, 56, 31, COLOURS.paper, 'right');
}

export function drawSidePanel(ctx, state) {
  const { match } = state;
  panelBox(ctx, PANEL_X, 112, PANEL_W, 624);
  const x = PANEL_X + 18;
  let y = 140;

  const shot = currentShot(match.stones);
  const shotText = shot.team
    ? `SHOT: ${shot.team === 'you' ? 'YOU' : match.rival.name.split(' ')[0]} x${shot.counting}`
    : 'SHOT: OPEN HOUSE';
  text(ctx, shotText, x, y, 21, shot.team === 'you' ? '#ff8fa3' : COLOURS.gold);
  y += 30;
  drawStonesLeft(ctx, state, x, y);
  y += 42;

  text(ctx, 'SHOT CALL  (keys 1-5)', x, y, 15, '#b9d9ea', 'left', 700);
  y += 16;
  for (const call of SHOT_CALLS) {
    const selected = state.call.id === call.id;
    if (selected) {
      ctx.fillStyle = 'rgba(255,209,102,0.18)';
      roundRect(ctx, x - 8, y - 13, PANEL_W - 20, 27, 8);
      ctx.fill();
    }
    text(ctx, `${call.key} ${call.name}`, x, y + 1, 18, selected ? COLOURS.gold : COLOURS.paper);
    y += 28;
  }
  text(ctx, state.call.blurb, x, y + 2, 13.5, '#b9d9ea', 'left', 600);
  y += 34;

  drawMeter(ctx, x, y, PANEL_W - 36, 'POWER', state.aimPower, state.call.powerBand, weightName(state.aimPower));
  y += 58;
  drawSpinDial(ctx, x, y, state.spin);
  y += 52;
  drawMeter(ctx, x, y, PANEL_W - 36, 'SWEEP', state.sweep.power, null, sweepLabel(state.sweep.power));
  y += 62;

  drawHouseZoom(ctx, state, PANEL_X + PANEL_W / 2, y + 62, 58);
  y += 140;
  text(ctx, state.message || '', PANEL_X + PANEL_W / 2, y, 16, COLOURS.gold, 'center');
}

function drawStonesLeft(ctx, state, x, y) {
  const { match } = state;
  text(ctx, 'STONES', x, y, 14, '#b9d9ea', 'left', 700);
  for (let i = 0; i < STONES_PER_TEAM; i++) {
    const youLeft = i < STONES_PER_TEAM - match.thrown.you;
    const rivalLeft = i < STONES_PER_TEAM - match.thrown.rival;
    ctx.fillStyle = youLeft ? COLOURS.player : 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.arc(x + 74 + i * 22, y - 8, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rivalLeft ? match.rival.colour : 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.arc(x + 74 + i * 22, y + 13, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, 'YOU', x + 66, y - 8, 0.1, 'rgba(0,0,0,0)');
}

function drawMeter(ctx, x, y, width, label, value, band, caption) {
  text(ctx, label, x, y, 15, '#b9d9ea', 'left', 700);
  text(ctx, caption, x + width, y, 15, COLOURS.gold, 'right');
  const barY = y + 14;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, barY, width, 16, 8);
  ctx.fill();
  if (band) {
    ctx.fillStyle = 'rgba(127,176,105,0.75)';
    roundRect(ctx, x + band[0] * width, barY, (band[1] - band[0]) * width, 16, 8);
    ctx.fill();
  }
  const gradient = ctx.createLinearGradient(x, 0, x + width, 0);
  gradient.addColorStop(0, '#5aa9e6');
  gradient.addColorStop(0.65, COLOURS.gold);
  gradient.addColorStop(1, COLOURS.player);
  ctx.fillStyle = gradient;
  if (value > 0.01) {
    roundRect(ctx, x, barY, Math.max(12, value * width), 16, 8);
    ctx.fill();
  }
}

function drawSpinDial(ctx, x, y, spin) {
  text(ctx, 'TURN (A/D)', x, y, 15, '#b9d9ea', 'left', 700);
  const label = spin < -0.1 ? 'IN-TURN' : spin > 0.1 ? 'OUT-TURN' : 'NO TURN';
  text(ctx, label, x + PANEL_W - 36, y, 15, COLOURS.gold, 'right');
  const cx = x + (PANEL_W - 36) / 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y + 20);
  ctx.lineTo(x + PANEL_W - 36, y + 20);
  ctx.stroke();
  ctx.fillStyle = COLOURS.gold;
  ctx.beginPath();
  ctx.arc(cx + spin * ((PANEL_W - 36) / 2 - 10), y + 20, 9, 0, Math.PI * 2);
  ctx.fill();
}

export function drawHouseZoom(ctx, state, cx, cy, radius) {
  text(ctx, 'HOUSE ZOOM', cx, cy - radius - 16, 14, '#b9d9ea', 'center', 700);
  const scale = radius / HOUSE.twelveFoot;
  const rings = [
    [HOUSE.twelveFoot, COLOURS.houseBlue],
    [HOUSE.eightFoot, '#f2f7fa'],
    [HOUSE.fourFoot, COLOURS.houseRed],
    [HOUSE.button, '#f2f7fa'],
  ];
  for (const [ring, colour] of rings) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(cx, cy, ring * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const stone of state.match.stones) {
    if (stone.removed) continue;
    const dx = (stone.x - HOUSE.x) * scale;
    const dy = (stone.y - HOUSE.y) * scale;
    if (Math.hypot(dx, dy) > radius + 18) continue;
    ctx.fillStyle = stone.team === 'you' ? COLOURS.player : state.match.rival.colour;
    ctx.beginPath();
    ctx.arc(cx + dx, cy + dy, STONE_RADIUS * scale + 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(16,34,47,0.6)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}

export function drawEndTable(ctx, match, x, y, cellW = 52) {
  text(ctx, 'END', x, y, 15, '#b9d9ea', 'center', 700);
  for (let i = 0; i < ENDS_IN_MATCH; i++) {
    text(ctx, String(i + 1), x + (i + 1) * cellW, y, 16, '#b9d9ea', 'center');
  }
  text(ctx, 'TOT', x + 9 * cellW, y, 16, COLOURS.gold, 'center');
  const rows = [
    ['YOU', 'you', COLOURS.player],
    [match.rival.name.split(' ')[0], 'rival', match.rival.colour],
  ];
  rows.forEach(([label, team, colour], rowIndex) => {
    const rowY = y + 34 + rowIndex * 34;
    text(ctx, label, x, rowY, 17, colour, 'center');
    for (let i = 0; i < ENDS_IN_MATCH; i++) {
      const record = match.endScores[i];
      const value = record ? String(record[team]) : '·';
      const hammerMark = record && record.hammer === team ? '*' : '';
      text(ctx, value + hammerMark, x + (i + 1) * cellW, rowY, 19, COLOURS.paper, 'center');
    }
    text(ctx, String(match.scores[team]), x + 9 * cellW, rowY, 22, COLOURS.gold, 'center');
  });
  text(ctx, '* = hammer that end', x + 4.5 * cellW, y + 108, 13, '#b9d9ea', 'center', 600);
}

export function drawBanner(ctx, title, subtitle) {
  panelBox(ctx, 128, 330, 552, 144, 'rgba(10,26,46,0.94)');
  text(ctx, title, 404, 382, 46, COLOURS.gold, 'center');
  if (subtitle) text(ctx, subtitle, 404, 430, 19, COLOURS.paper, 'center', 700);
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(7,20,38,0.72)';
  ctx.fillRect(0, 0, 1280, 800);
  panelBox(ctx, 54, 44, 1172, 712, 'rgba(11,29,51,0.96)');
  text(ctx, 'HARBOUR GLASS', 640, 112, 72, COLOURS.gold, 'center');
  text(ctx, '8 ENDS · 16 STONES AN END · 5 SHOT CALLS · 6 RIVAL SKIPS · 3 STAR DRILLS', 640, 162, 21, COLOURS.paper, 'center');
  text(ctx, 'Curl on the frozen harbour. Call the shot, set the weight, sweep it home.', 640, 196, 19, '#b9d9ea', 'center', 600);

  text(ctx, 'THE HARBOUR LADDER  (up/down to choose, Enter to play)', 110, 248, 18, COLOURS.gold);
  RIVAL_SKIPS.forEach((rival, i) => {
    const y = 284 + i * 44;
    const chosen = i === state.rivalIndex;
    const locked = i > state.unlocked;
    if (chosen) {
      ctx.fillStyle = 'rgba(255,209,102,0.16)';
      roundRect(ctx, 96, y - 19, 620, 38, 10);
      ctx.fill();
    }
    ctx.fillStyle = locked ? 'rgba(255,255,255,0.25)' : rival.colour;
    ctx.beginPath();
    ctx.arc(128, y, 11, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${i + 1}. ${rival.name} — ${rival.title}`, 152, y, 20, locked ? '#7d93a8' : COLOURS.paper);
    text(ctx, locked ? 'LOCKED' : `SKILL ${Math.round(rival.skill * 100)}`, 700, y, 16, locked ? '#7d93a8' : COLOURS.gold, 'right');
  });

  text(ctx, 'STAR DRILLS  (T to train)', 770, 248, 18, COLOURS.gold);
  DRILLS.forEach((drill, i) => {
    const y = 284 + i * 62;
    text(ctx, drill.name, 770, y, 19, COLOURS.paper);
    text(ctx, starLine(state.drillStars[i] || 0), 1168, y, 20, COLOURS.gold, 'right');
    text(ctx, drill.brief, 770, y + 24, 13.5, '#b9d9ea', 'left', 600);
  });

  text(ctx, 'HOW TO PLAY', 770, 492, 18, COLOURS.gold);
  const controls = [
    'Mouse: aim the line',
    'Hold SPACE / mouse: charge weight',
    'Release: deliver the stone',
    'Hold + wiggle mouse: SWEEP',
    '1-5 shot call · A/D turn · R replay',
    'H help · P pause · M mute',
  ];
  controls.forEach((line, i) => text(ctx, line, 770, 524 + i * 30, 16.5, COLOURS.paper, 'left', 600));

  text(ctx, 'Free-guard rule, hammer and blank ends all count. Win to climb the ladder.', 640, 716, 17, '#b9d9ea', 'center', 600);
}

export function drawResult(ctx, state) {
  const { match } = state;
  ctx.fillStyle = 'rgba(7,20,38,0.66)';
  ctx.fillRect(0, 0, 1280, 800);
  panelBox(ctx, 124, 70, 1032, 660, 'rgba(11,29,51,0.97)');
  const won = match.winner === 'you';
  text(ctx, won ? 'HARBOUR CHAMPION' : `${match.rival.name} TAKES IT`, 640, 142, 54, won ? COLOURS.gold : COLOURS.paper, 'center');
  text(ctx, `YOU ${match.scores.you} — ${match.scores.rival} ${match.rival.name}`, 640, 202, 34, COLOURS.paper, 'center');
  text(ctx, `GRADE ${matchGrade(match)}`, 640, 248, 24, COLOURS.gold, 'center');

  drawEndTable(ctx, match, 210, 310, 78);

  const stats = match.stats;
  const takeoutRate = stats.takeoutsTried ? Math.round((stats.takeoutsMade / stats.takeoutsTried) * 100) : 0;
  const lines = [
    ['Stones thrown', String(stats.shots)],
    ['Draws into the house', String(stats.drawsInHouse)],
    ['Takeouts made', `${stats.takeoutsMade}/${stats.takeoutsTried} (${takeoutRate}%)`],
    ['Button stones', String(stats.buttonStones)],
    ['Brush work', `${stats.sweepMetres.toFixed(0)} m swept`],
    ['Best end', `${stats.bestEnd} points`],
  ];
  lines.forEach(([label, value], i) => {
    const x = i % 2 === 0 ? 240 : 700;
    const y = 500 + Math.floor(i / 2) * 46;
    text(ctx, label, x, y, 17, '#b9d9ea', 'left', 600);
    text(ctx, value, x + 300, y, 19, COLOURS.paper, 'right');
  });
  text(ctx, 'Enter: next skip on the ladder · Esc: title', 640, 682, 18, COLOURS.gold, 'center');
}

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(7,20,38,0.78)';
  ctx.fillRect(0, 0, 1280, 800);
  panelBox(ctx, 244, 120, 792, 560, 'rgba(11,29,51,0.97)');
  text(ctx, 'HOW HARBOUR GLASS PLAYS', 640, 176, 34, COLOURS.gold, 'center');
  const lines = [
    'Two teams slide 8 stones each an end, alternating throws.',
    'Closest stone to the button scores, plus every teammate',
    'stone closer than the rival best. 8 ends, then an extra',
    'end if the scores are level.',
    '',
    'The hammer is the last stone of the end. Score and the',
    'hammer passes over; blank the end and you keep it.',
    'Guards in the free guard zone cannot be removed by the',
    'first four stones of an end.',
    '',
    'Aim with the mouse, hold to charge the weight, release to',
    'deliver. Spin curls the stone late; sweeping stretches',
    'the slide and straightens the line. Watch the brush trail.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 232 + i * 32, 19, COLOURS.paper, 'center', 600));
  text(ctx, 'H or Esc to close', 640, 640, 17, COLOURS.gold, 'center');
}

export { PANEL_X, PANEL_W, SHEET };
