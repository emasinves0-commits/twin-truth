// main.ts — WORDTHIEF's build step. Copies game/ and screenshots/ into
// the output directory and writes dossier.json with the make.fun game
// library, so the dossier always describes exactly what was copied.
// Paths resolve from this file's own location, so the build works from
// any working directory.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function requireInputs(): void {
  const indexHtml = join(here, 'game', 'index.html');
  if (!existsSync(indexHtml)) {
    console.error(`build input missing: ${indexHtml} — run from the repository root layout (game/ beside main.ts)`);
    process.exit(1);
  }
  const shotsDir = join(here, 'screenshots');
  const shots = existsSync(shotsDir) ? readdirSync(shotsDir).filter((name) => /\.(jpe?g|png)$/i.test(name)) : [];
  if (shots.length === 0) {
    console.error('build input missing: screenshots/ holds no image — take the four store screenshots first (see shots.js)');
    process.exit(1);
  }
}

function main(): void {
  requireInputs();
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(here, 'game'), join(outputDir, 'game'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });

  try {
    const dossier = buildDossier(outputDir, caps);
    writeFileSync(join(outputDir, 'dossier.json'), dossier);
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`dossier refused (${error.limit ?? 'input'}): ${error.message}`);
    } else {
      console.error(`dossier failed: ${error instanceof Error ? error.message : String(error)}`);
    }
    process.exit(1);
  }

  console.log(`WORDTHIEF build complete: game, screenshots and dossier.json written to ${outputDir}`);
}

main();
