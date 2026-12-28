// Sweeping: working the brush in front of a sliding stone warms the ice,
// stretches the slide and straightens the curl. The brush leaves a frost
// trail on the sheet that fades over the end.

export function createSweepState() {
  return {
    power: 0, // 0..1, how hard the brush is working right now
    held: false,
    wiggle: 0, // recent sideways mouse energy
    lastMouseY: null,
    trail: [], // { x, y, strength, age }
    metres: 0,
    brushPhase: 0,
  };
}

export function noteMouseMove(sweep, mouseY) {
  if (sweep.lastMouseY !== null) {
    sweep.wiggle = Math.min(1.4, sweep.wiggle + Math.abs(mouseY - sweep.lastMouseY) / 260);
  }
  sweep.lastMouseY = mouseY;
}

// One frame of sweeping. Holding the brush down works; wiggling the mouse
// while holding works harder. Letting go lets the ice cool.
export function updateSweep(sweep, dt, stone, stoneSpeed) {
  sweep.wiggle = Math.max(0, sweep.wiggle - dt * 1.8);
  const target = sweep.held ? Math.min(1, 0.45 + sweep.wiggle) : 0;
  const rate = target > sweep.power ? 3.2 : 2.1;
  sweep.power += Math.sign(target - sweep.power) * Math.min(Math.abs(target - sweep.power), rate * dt);
  sweep.brushPhase += dt * (6 + sweep.power * 16);

  if (stone && stone.moving && sweep.power > 0.08) {
    sweep.metres += (stoneSpeed * dt * sweep.power) / 46;
    const last = sweep.trail[sweep.trail.length - 1];
    if (!last || Math.hypot(stone.x - last.x, stone.y - last.y) > 9) {
      sweep.trail.push({ x: stone.x, y: stone.y, strength: sweep.power, age: 0 });
      if (sweep.trail.length > 220) sweep.trail.shift();
    }
  }
  for (const mark of sweep.trail) mark.age += dt;
  sweep.trail = sweep.trail.filter((mark) => mark.age < 26);
  return sweep.power;
}

export function sweepLabel(power) {
  if (power < 0.08) return 'BRUSH UP';
  if (power < 0.4) return 'SWEEPING';
  if (power < 0.75) return 'HARD!';
  return 'HURRY HARD!';
}
