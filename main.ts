// PETAL & FANG — the entry program. Node 22 standard library only: it copies game/ and
// screenshots/ beside this file into MAKEFUN_OUTPUT_DIR (default /output) and writes
// dossier.json with the kit's vendored buildDossier. No network, no build step.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES,
  DossierError,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');

// The scorer's own caps (reference/gate.json): text_max_bytes shapes the dossier; the others make
// this program refuse the same entries the scorer would, before they are handed in.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

/** Every file and directory under a tree, and the bytes of its files, as the gate counts game/. */
function treeStats(dir: string): { entries: number; bytes: number } {
  let entries = 0;
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    entries += 1;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = treeStats(path);
      entries += nested.entries;
      bytes += nested.bytes;
    } else if (entry.isFile()) {
      bytes += statSync(path).size;
    }
  }
  return { entries, bytes };
}

function screenshotNames(dir: string): string[] {
  return readdirSync(dir)
    .filter((name) => !name.startsWith('.') && /\.(png|jpe?g)$/i.test(name))
    .sort();
}

if (!existsSync(join(gameDir, 'index.html'))) fail('game/index.html is missing');
if (!existsSync(shotsDir)) fail('screenshots/ is missing (it holds 3 or 4 PNG or JPEG captures)');
if (!statSync(join(gameDir, 'index.html')).isFile()) fail('game/index.html is not a regular file');
if (statSync(join(gameDir, 'index.html')).size > INDEX_HTML_MAX_BYTES) {
  fail(`game/index.html is ${statSync(join(gameDir, 'index.html')).size} bytes (max ${INDEX_HTML_MAX_BYTES})`);
}
const shots = screenshotNames(shotsDir);
if (shots.length < 3 || shots.length > 4) {
  fail(`screenshots/ holds ${shots.length} images; it needs 3 or 4 (the first by name is the cover)`);
}

// Replace only the three paths this program owns, never the whole output directory: an operator
// who points MAKEFUN_OUTPUT_DIR at a home directory must not lose what else lives there. A clean
// game/, screenshots/ and dossier.json is also what makes two runs byte-for-byte identical.
mkdirSync(out, { recursive: true });
rmSync(join(out, 'game'), { recursive: true, force: true });
rmSync(join(out, 'screenshots'), { recursive: true, force: true });
rmSync(join(out, 'dossier.json'), { force: true });
cpSync(gameDir, join(out, 'game'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const game = treeStats(join(out, 'game'));
  const captures = screenshotNames(join(out, 'screenshots'));
  console.log(`wrote ${join(out, 'game')} (${game.entries} entries, ${game.bytes} bytes)`);
  console.log(`copied ${captures.length} screenshots: ${captures.join(', ')}`);
  console.log(`wrote ${join(out, 'dossier.json')} (${statSync(join(out, 'dossier.json')).size} bytes, max ${DOSSIER_MAX_BYTES})`);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  // buildDossier stops at its first refusal; report the measured tree beside its own words so the
  // operator can see whether the fault is file count, bytes, a path or an image.
  const game = treeStats(gameDir);
  const captures = screenshotNames(shotsDir);
  console.error('main.ts: buildDossier refused this entry; no dossier.json was written.');
  console.error(`  game/: ${game.entries} entries, ${game.bytes} bytes (caps: ${caps.game_max_files} entries, ${caps.game_max_bytes} bytes)`);
  console.error(`  screenshots/: ${captures.length} images (cap: ${caps.screenshots?.max ?? 4})`);
  console.error(`  refusal: ${error.message}`);
  process.exitCode = 1;
}
