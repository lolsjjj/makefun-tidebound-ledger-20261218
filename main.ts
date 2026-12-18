// Tidebound Ledger — hand-in program by lolsjjj (authored for best-card-game-20261218-0000).
// Copies game/ and screenshots/ beside this file into the output directory and writes
// dossier.json with the vendored make.fun library, byte for byte as the gate rebuilds it.
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: dossier text budget, at most 4 screenshots of 256 KiB each,
// game/ entry and byte ceilings shared with the output directory's own cap.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const gameFiles = readdirSync(join(out, 'game')).sort().join(', ');
  const shots = readdirSync(join(out, 'screenshots')).sort().join(', ');
  console.log(`Tidebound Ledger handed in: game/ (${gameFiles}), screenshots/ (${shots}),`);
  console.log(`dossier.json ${Buffer.byteLength(dossier)} bytes -> ${out}`);
} catch (err) {
  console.error('Tidebound Ledger: dossier refused: ' + (err instanceof Error ? err.message : String(err)));
  process.exitCode = 1;
}
