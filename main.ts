// The Twin Festivals — Spot the Difference, handed in for the make.fun
// bounty best-spot-the-difference-game-20261216-0400.
//
// The game itself is the static site under game/ (plain HTML/CSS/JS, no
// build step, no network): three festival postcards painted twice by the
// same procedural canvas code, twelve fair differences per scene, coral
// rings on found differences, a big REMAINING counter, a blink comparator,
// a magnifier lens, hints, streak scoring and synthesized sound.
//
// This program copies game/ and screenshots/ from beside itself into the
// output directory (/output in the grader; MAKEFUN_OUTPUT_DIR elsewhere)
// and writes dossier.json there with the vendored make.fun library. It
// never removes the output directory itself — in the grader that directory
// is a mount point owned by root — it only creates it if needed and writes
// inside it. Run locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps mirror the scorer's own limits: at most 4 screenshots of 256 KiB,
// a bounded game tree, and a dossier text budget.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(here, name);
  if (!existsSync(from)) {
    if (name === 'game') throw new Error('game/ is missing beside main.ts');
    return;
  }
  mkdirSync(join(out, name), { recursive: true });
  cpSync(from, join(out, name), { recursive: true });
}

mkdirSync(out, { recursive: true });
copyTree('game');
copyTree('screenshots');

try {
  const dossierPath = join(out, 'dossier.json');
  writeFileSync(dossierPath, buildDossier(out, caps));
  chmodSync(dossierPath, 0o644);
  console.log(`dossier.json written to ${dossierPath}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
