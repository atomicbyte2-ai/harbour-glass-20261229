// The five shots a skip can call. Each call sets the target the aim line
// starts on, the weight band the power meter highlights, and the words the
// harbour crowd hears when it comes off.

export const SHOT_CALLS = [
  {
    id: 'draw',
    key: '1',
    name: 'DRAW',
    blurb: 'Slide it into the house and sit',
    powerBand: [0.36, 0.52],
    defaultPower: 0.45,
    target: 'button',
  },
  {
    id: 'guard',
    key: '2',
    name: 'GUARD',
    blurb: 'Park a stone in front of the house',
    powerBand: [0.2, 0.36],
    defaultPower: 0.29,
    target: 'guard',
  },
  {
    id: 'takeout',
    key: '3',
    name: 'TAKEOUT',
    blurb: 'Hit their stone out of the house',
    powerBand: [0.58, 0.85],
    defaultPower: 0.7,
    target: 'bestRival',
  },
  {
    id: 'freeze',
    key: '4',
    name: 'FREEZE',
    blurb: 'Stop touching their shot stone',
    powerBand: [0.4, 0.56],
    defaultPower: 0.48,
    target: 'bestRival',
  },
  {
    id: 'raise',
    key: '5',
    name: 'RAISE',
    blurb: 'Tap your own guard into the house',
    powerBand: [0.42, 0.62],
    defaultPower: 0.52,
    target: 'bestOwnGuard',
  },
];

export function callById(id) {
  return SHOT_CALLS.find((call) => call.id === id) || SHOT_CALLS[0];
}

export function callByKey(key) {
  return SHOT_CALLS.find((call) => call.key === key) || null;
}

// Where the called shot wants the stone to finish, given the sheet.
export function callTarget(call, stones, team, house) {
  const live = stones.filter((s) => !s.removed);
  const byButton = [...live].sort(
    (a, b) => Math.hypot(a.x - house.x, a.y - house.y) - Math.hypot(b.x - house.x, b.y - house.y),
  );
  if (call.target === 'bestRival') {
    const rival = byButton.find((s) => s.team !== team);
    if (rival) return { x: rival.x, y: rival.y, stone: rival };
  }
  if (call.target === 'bestOwnGuard') {
    const own = byButton.find((s) => s.team === team && s.x < house.x - 60);
    if (own) return { x: own.x, y: own.y, stone: own };
  }
  if (call.target === 'guard') return { x: house.x - 190, y: house.y, stone: null };
  return { x: house.x, y: house.y, stone: null };
}

export function callVerdict(call, before, after, thrownStone) {
  if (call.id === 'takeout') {
    return after.rivalInHouse < before.rivalInHouse ? 'TAKEOUT MADE' : 'THE HIT MISSED';
  }
  if (call.id === 'draw') {
    return thrownStone && !thrownStone.removed ? 'DRAWN IN' : 'DRAW SLID THROUGH';
  }
  if (call.id === 'guard') return 'GUARD SET';
  if (call.id === 'freeze') return 'FROZEN ON';
  if (call.id === 'raise') return 'RAISED IN';
  return 'STONE AT REST';
}
