// Harbour Glass entry program (Node 22, standard library only).
//
// The playable game is the static site under game/ beside this file. This
// program hands it in: it copies game/ and screenshots/ into the output
// directory and writes dossier.json there with the vendored make.fun
// library, so the judge reads the same summary the gate rebuilds.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });

const shotsSource = join(repoRoot, 'screenshots');
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(shotsSource)) {
  cpSync(shotsSource, join(outputDir, 'screenshots'), { recursive: true });
}

// The caps the scorer enforces; only the text cap shapes the dossier bytes,
// the rest make this program refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Fail loudly here rather than at the gate: 3-4 screenshots, each at most
// 256 KiB, named with letters, digits and . _ - only.
const shotNames = readdirSync(join(outputDir, 'screenshots')).filter((name) => !name.startsWith('.'));
if (shotNames.length < 3 || shotNames.length > 4) {
  console.error(`harbour-glass: expected 3-4 screenshots, found ${shotNames.length}`);
  process.exit(1);
}
for (const name of shotNames) {
  const bytes = statSync(join(outputDir, 'screenshots', name)).size;
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name) || bytes > 262144) {
    console.error(`harbour-glass: screenshot ${name} breaks the gate (${bytes} bytes)`);
    process.exit(1);
  }
}

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`harbour-glass: wrote game/, screenshots/ and dossier.json (${dossier.length} bytes) to ${outputDir}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`harbour-glass: dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
