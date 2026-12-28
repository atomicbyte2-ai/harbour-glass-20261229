// The sheet, in canvas pixels. The hack is on the left, the house on the
// right, and every rule that needs a line reads it from here.

export const VIEW = { width: 1280, height: 800 };

export const SHEET = {
  left: 52,
  right: 976,
  top: 128,
  bottom: 720,
  centreY: 424,
  hackX: 148,
  hogX: 302,
  teeX: 806,
  backX: 924,
};

export const HOUSE = {
  x: SHEET.teeX,
  y: SHEET.centreY,
  twelveFoot: 118,
  eightFoot: 79,
  fourFoot: 40,
  button: 13,
};

export const STONE_RADIUS = 14;

export function distanceToButton(stone) {
  return Math.hypot(stone.x - HOUSE.x, stone.y - HOUSE.y);
}

export function isInHouse(stone) {
  return distanceToButton(stone) <= HOUSE.twelveFoot + STONE_RADIUS;
}

export function isCountingStone(stone) {
  return distanceToButton(stone) - STONE_RADIUS <= HOUSE.twelveFoot;
}

// The free guard zone: between the hog line and the tee line, outside the
// house. Guards sitting there are protected early in an end.
export function isFreeGuard(stone) {
  return (
    stone.x > SHEET.hogX &&
    stone.x < SHEET.teeX &&
    !isInHouse(stone) &&
    Math.abs(stone.y - SHEET.centreY) < HOUSE.twelveFoot + 26
  );
}

export function isOutOfPlay(stone) {
  if (stone.y < SHEET.top + 6 || stone.y > SHEET.bottom - 6) return true;
  if (stone.x - STONE_RADIUS > SHEET.backX) return true;
  if (stone.x < SHEET.left - 30) return true;
  return false;
}

// A thrown stone that stops short of the hog line never entered play.
export function stoppedShortOfHog(stone) {
  return stone.x + STONE_RADIUS < SHEET.hogX;
}

export function ringName(stone) {
  const d = distanceToButton(stone);
  if (d <= HOUSE.button + STONE_RADIUS) return 'BUTTON';
  if (d <= HOUSE.fourFoot + STONE_RADIUS) return 'FOUR-FOOT';
  if (d <= HOUSE.eightFoot + STONE_RADIUS) return 'EIGHT-FOOT';
  if (d <= HOUSE.twelveFoot + STONE_RADIUS) return 'TWELVE-FOOT';
  if (isFreeGuard(stone)) return 'GUARD';
  return 'OPEN ICE';
}
