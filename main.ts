// VOID HARVEST — the entrypoint the grader runs (Node 22, standard library only).
// It hands the game in: copies game/ and screenshots/ from beside this file into
// /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json
// with buildDossier from the vendored make.fun library. The output directory is never
// removed — the grader mounts it, so only mkdirSync, never rmSync.
//
// Before it copies anything it pre-flights the two things the gate needs most: a
// game/ directory with an index.html, and at least three screenshots. buildDossier
// still has the last word on every cap; the pre-flight just fails fast with a plain
// sentence instead of a library error when a whole input is missing.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the gate enforces (reference/gate.json): text_max_bytes shapes the dossier;
// the rest refuse an entry the scorer would refuse, so a local run fails the same way.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function isFile(path) {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

function preflight() {
  const problems = [];
  if (!isFile(join(here, 'game', 'index.html'))) {
    problems.push('game/index.html is missing (the page a browser opens, at game/\'s root)');
  }
  const shotsDir = join(here, 'screenshots');
  let shots = [];
  try {
    shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.'));
  } catch {
    problems.push('screenshots/ cannot be read (it holds the game\'s screenshots, the first by name the cover)');
  }
  if (shots.length > 0 && shots.length < 3) {
    problems.push(`screenshots/ holds only ${shots.length} image(s); the game needs 3 or 4`);
  }
  if (shots.length === 0 && problems.length === 0) {
    problems.push('screenshots/ holds no image (the first by name is the cover)');
  }
  return problems;
}

const problems = preflight();
if (problems.length > 0) {
  for (const problem of problems) console.error(`main.ts: ${problem}`);
  process.exitCode = 1;
} else {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }

  try {
    const dossier = buildDossier(out, caps);
    writeFileSync(join(out, 'dossier.json'), dossier);
    console.log(`VOID HARVEST handed in: ${out}/dossier.json written (${dossier.length} bytes)`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}
