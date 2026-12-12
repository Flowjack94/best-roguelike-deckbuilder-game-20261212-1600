// Ashfall Pact — entry hand-in program.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes /output/dossier.json with buildDossier from
// vendor/makefun-game.ts (the kit's copy, unchanged).
// Run: MAKEFUN_OUTPUT_DIR=out node main.ts   (defaults to /output)
// Node 22+ stdlib only. Deterministic: same inputs give identical dossier bytes.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

const gameSrc = join(repoRoot, 'game');
const shotsSrc = join(repoRoot, 'screenshots');

if (!existsSync(join(gameSrc, 'index.html'))) {
  throw new Error(`main.ts: game/index.html not found under ${gameSrc}`);
}
if (!existsSync(shotsSrc)) {
  throw new Error(`main.ts: screenshots/ not found under ${shotsSrc}`);
}

// Start from a clean output directory so stale files can never leak in.
// Clear only the entries INSIDE outDir — never remove, rename, recreate or
// chmod outDir itself (the grader mounts it read-only-owned by root).
if (existsSync(outDir)) {
  for (const entry of readdirSync(outDir)) {
    rmSync(join(outDir, entry), { recursive: true, force: true });
  }
}
mkdirSync(outDir, { recursive: true });

cpSync(gameSrc, join(outDir, 'game'), { recursive: true });
cpSync(shotsSrc, join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

// Sanity report (stdout only; nothing is written outside outDir).
const shotNames = ['1-combat.jpg', '2-map.jpg', '3-boss.jpg', '4-victory.jpg'];
for (const name of shotNames) {
  const p = join(outDir, 'screenshots', name);
  if (!existsSync(p)) console.warn(`main.ts: warning: missing screenshot ${name}`);
}
console.log(`main.ts: wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
