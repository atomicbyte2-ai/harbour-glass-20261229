// Six harbour skips on a ladder. Skill is how small their aim and weight
// errors are; nerve is how often they call the aggressive shot; sweep is
// how hard their front end works to save a light stone.

export const RIVAL_SKIPS = [
  {
    id: 'moss',
    name: 'MOSS TILLER',
    title: 'Ferry Hand',
    skill: 0.32,
    nerve: 0.25,
    sweep: 0.3,
    colour: '#7fb069',
    line: 'First stones of the winter. Be gentle.',
  },
  {
    id: 'petra',
    name: 'PETRA VANE',
    title: 'Net Mender',
    skill: 0.45,
    nerve: 0.4,
    sweep: 0.45,
    colour: '#e0a458',
    line: 'I guard early and I guard often.',
  },
  {
    id: 'ivo',
    name: 'IVO SALTER',
    title: 'Salt Merchant',
    skill: 0.58,
    nerve: 0.55,
    sweep: 0.55,
    colour: '#5aa9e6',
    line: 'Every end has a price. Name yours.',
  },
  {
    id: 'runa',
    name: 'RUNA HALVORS',
    title: 'Lighthouse Keeper',
    skill: 0.7,
    nerve: 0.62,
    sweep: 0.7,
    colour: '#c77dff',
    line: 'I see your line before you throw it.',
  },
  {
    id: 'cassian',
    name: 'CASSIAN ROOK',
    title: 'Harbour Master',
    skill: 0.83,
    nerve: 0.78,
    sweep: 0.85,
    colour: '#ef6461',
    line: 'The hammer stays with me tonight.',
  },
  {
    id: 'vesper',
    name: 'VESPER LUNE',
    title: 'Glass Champion',
    skill: 0.94,
    nerve: 0.9,
    sweep: 0.95,
    colour: '#ffd166',
    line: 'Eight ends. No mercy. Sweep well.',
  },
];

export function rivalByIndex(index) {
  return RIVAL_SKIPS[Math.max(0, Math.min(RIVAL_SKIPS.length - 1, index))];
}

export function loadUnlockedSkips() {
  try {
    const raw = Number(localStorage.getItem('harbour-glass-unlocked'));
    return Number.isFinite(raw) ? Math.max(0, Math.min(RIVAL_SKIPS.length - 1, raw)) : 0;
  } catch {
    return 0;
  }
}

export function saveUnlockedSkips(index) {
  try {
    localStorage.setItem('harbour-glass-unlocked', String(index));
  } catch {
    // Private browsing can refuse storage; the ladder still plays.
  }
}
