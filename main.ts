// Same Street at Dawn and Dusk — hand-in program for make.fun's
// spot-the-difference bounty.
//
// The game is the static site under game/ (index.html plus ES modules, no
// build step, no network): one street painted at dawn and at dusk, 576
// procedurally generated scenes, 40 kinds of sneaky change, 72 levels.
// This program copies game/ and screenshots/ from beside this file into
// the output directory (/output in the grader, or MAKEFUN_OUTPUT_DIR
// locally) and writes dossier.json there with the vendored make.fun
// library, under the scorer's caps.
//
// Before copying it preflights the entry the way the gate will read it —
// game/index.html present, 3–4 screenshots, each a real PNG or JPEG of at
// most 256 KiB with a long side of at most 1280px and a short side of at
// least 480px, and a game tree with no network references at all — and
// refuses with a named reason instead of handing in a dossier the scorer
// would reject. It is deterministic: two runs over the same repository
// write byte-identical output (no timestamps, no randomness).
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: dossier text budget, at most 4 screenshots of 256 KiB,
// and the game tree limits that share the output directory's entry cap.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Pixel size from a PNG IHDR or JPEG SOF segment; null if neither parses. */
function imageSize(bytes: Buffer): { width: number; height: number } | null {
  if (bytes.length > 24 && bytes.readUInt32BE(0) === 0x89504e47) {
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < bytes.length) {
      if (bytes[offset] !== 0xff) return null;
      const marker = bytes[offset + 1];
      const length = bytes.readUInt16BE(offset + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { height: bytes.readUInt16BE(offset + 5), width: bytes.readUInt16BE(offset + 7) };
      }
      offset += 2 + length;
    }
  }
  return null;
}

/** Every file under a directory, as paths relative to it, sorted. */
function walk(dir: string, prefix = ''): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) found.push(...walk(join(dir, entry.name), rel));
    else found.push(rel);
  }
  return found;
}

/** Every reason this entry would be refused, checked before copying. */
function preflight(): string[] {
  const problems: string[] = [];
  const gameDir = join(here, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) {
    problems.push('game/index.html is missing (the page a browser opens, at game/ root)');
  } else {
    // The game must play offline: no remote URLs or network APIs in game/.
    const networkPattern = /https?:\/\/|fetch\s*\(|XMLHttpRequest|WebSocket|EventSource/;
    for (const rel of walk(gameDir)) {
      if (/\.(html|js|css|json)$/i.test(rel) && networkPattern.test(readFileSync(join(gameDir, rel), 'utf8'))) {
        problems.push(`game/${rel} references the network (the game must be fully offline)`);
      }
    }
  }
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing (it holds 3 or 4 PNG or JPEG screenshots, the first by name the cover)');
    return problems;
  }
  const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
  if (shots.length < 3 || shots.length > 4) {
    problems.push(`screenshots/ holds ${shots.length} files (the gate wants 3 or 4)`);
  }
  for (const name of shots) {
    if (!/\.(png|jpe?g)$/i.test(name)) problems.push(`screenshots/${name} is not a PNG or JPEG`);
    const bytes = readFileSync(join(shotsDir, name));
    if (bytes.length > caps.screenshots!.max_bytes) {
      problems.push(`screenshots/${name} is ${bytes.length} bytes (max ${caps.screenshots!.max_bytes})`);
    }
    const size = imageSize(bytes);
    if (!size) {
      problems.push(`screenshots/${name} does not parse as a PNG or JPEG image`);
    } else {
      const longSide = Math.max(size.width, size.height);
      const shortSide = Math.min(size.width, size.height);
      if (longSide > 1280) problems.push(`screenshots/${name} is ${size.width}x${size.height} (long side max 1280)`);
      if (shortSide < 480) problems.push(`screenshots/${name} is ${size.width}x${size.height} (short side min 480)`);
    }
    if (statSync(join(shotsDir, name)).size === 0) problems.push(`screenshots/${name} is empty`);
  }
  return problems;
}

const problems = preflight();
if (problems.length > 0) {
  for (const problem of problems) console.error(`Dawn and Dusk: ${problem}`);
  process.exitCode = 1;
} else {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log(`Dawn and Dusk: dossier.json written to ${out}`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`Dawn and Dusk: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  }
}
