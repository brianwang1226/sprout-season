// Sprout Season — the hand-in program (Node 22, standard library only).
// It copies game/ and screenshots/ from beside this file into the output
// directory and writes /output/dossier.json with the vendored make.fun
// library, exactly as the kit's starter does. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces: 4 screenshots at most 256 KiB each,
// game/ at most 993 entries and 48 MiB, and the dossier text cap.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: buildDossier refused this entry: ${err.message}`);
    console.error(`main.ts: ${summariseOutput(outDir)}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// One line per output part, so a refusal is diagnosable from the log alone.
function summariseOutput(dir: string): string {
  const parts: string[] = [];
  const gameDir = join(dir, 'game');
  if (existsSync(gameDir)) {
    let files = 0;
    let bytes = 0;
    const walk = (d: string): void => {
      for (const entry of readdirSync(d, { withFileTypes: true })) {
        const p = join(d, entry.name);
        if (entry.isDirectory()) walk(p);
        else if (entry.isFile()) {
          files += 1;
          bytes += statSync(p).size;
        }
      }
    };
    walk(gameDir);
    parts.push(`game/: ${files} files, ${bytes} bytes`);
  } else {
    parts.push('game/: missing');
  }
  const shotsDir = join(dir, 'screenshots');
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.'));
    const sizes = shots.map((n) => `${n}=${statSync(join(shotsDir, n)).size}B`);
    parts.push(`screenshots/: ${shots.length} files (max ${Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES)}, ${DOSSIER_MAX_BYTES}B each): ${sizes.join(', ')}`);
  } else {
    parts.push('screenshots/: missing');
  }
  return parts.join(' | ');
}
