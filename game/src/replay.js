// Last-shot replay: the thrown stone's path is recorded while it slides,
// then drawn back as a ghost line with its brush trail, so a player can
// read exactly where the curl took it.

export function createReplay() {
  return { path: [], call: null, team: null, recording: false };
}

export function startRecording(replay, call, team) {
  replay.path = [];
  replay.call = call;
  replay.team = team;
  replay.recording = true;
}

export function recordPoint(replay, stone, sweepPower) {
  if (!replay.recording || !stone) return;
  const last = replay.path[replay.path.length - 1];
  if (!last || Math.hypot(stone.x - last.x, stone.y - last.y) > 7) {
    replay.path.push({ x: stone.x, y: stone.y, sweep: sweepPower });
  }
}

export function stopRecording(replay) {
  replay.recording = false;
}

export function drawReplayGhost(ctx, replay) {
  if (replay.path.length < 3) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < replay.path.length; i++) {
    const a = replay.path[i - 1];
    const b = replay.path[i];
    ctx.strokeStyle = b.sweep > 0.1 ? 'rgba(255,209,102,0.85)' : 'rgba(90,169,230,0.55)';
    ctx.lineWidth = b.sweep > 0.1 ? 7 : 3;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  const end = replay.path[replay.path.length - 1];
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(end.x, end.y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
