// Spot Difference Atelier — make.fun entry program (Node 22+, standard library only).
//
// The game itself is the static site under game/ (index.html plus ES modules in
// game/src/): four procedurally painted spot-the-difference pictures, mouse and
// keyboard play, no network requests and no build step. This program hands the
// entry in: it copies game/ and screenshots/ beside this file into the output
// directory (/output in the grader, or $MAKEFUN_OUTPUT_DIR locally) and writes
// dossier.json there with the vendored make.fun library, so the judge's summary
// always matches the files actually submitted.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps mirror the scorer's gate: dossier text budget, at most four screenshots of
// 256 KiB each, and generous bounds on the game tree itself.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier.json written to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const problem of localProblems(out)) console.error(`  ${problem}`);
  process.exitCode = 1;
}

/**
 * Plain-language pre-flight for a local run: the handful of ways this entry can
 * be malformed (missing page, wrong screenshot count or size, non-image files),
 * each named with its path. buildDossier remains the authority; this only makes
 * its refusal actionable before submission, since the grader keeps run output.
 */
function localProblems(dir: string): string[] {
  const { readdirSync, statSync, openSync, readSync, closeSync } = requireFs();
  const problems: string[] = [];
  const indexPath = join(dir, 'game', 'index.html');
  if (!existsSync(indexPath)) problems.push('game/index.html is missing');
  const shotsDir = join(dir, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((n: string) => !n.startsWith('.')).sort()
    : [];
  if (shots.length < 3 || shots.length > 4) {
    problems.push(`screenshots/ holds ${shots.length} files (want 3 or 4)`);
  }
  for (const name of shots) {
    const path = join(shotsDir, name);
    const bytes = statSync(path).size;
    if (bytes > 262144) problems.push(`screenshots/${name} is ${bytes} bytes (max 262144)`);
    const head = Buffer.alloc(3);
    const fd = openSync(path, 'r');
    try { readSync(fd, head, 0, 3, 0); } finally { closeSync(fd); }
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e;
    if (!isJpeg && !isPng) problems.push(`screenshots/${name} is neither PNG nor JPEG`);
  }
  return problems;
}

// Indirection keeps the top-level imports to what the happy path needs.
function requireFs(): typeof import('node:fs') {
  return fsModule;
}
import * as fsModule from 'node:fs';
