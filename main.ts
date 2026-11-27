// TURKEY ON THE LOOSE: the entry hand-in for make.fun's turkey-run-game-01.
// Node 22, standard library only: nothing is installed before it runs.
//
// The game is the game/ folder beside this file: one self-contained index.html (a canvas, an inline
// script, inline styles and audio synthesized while it plays) that a desktop browser opens from disk
// and plays with no network request. This program is what the grader runs, and it does three things:
//   1. checks the entry the way the gate reads it: the game/ tree and its index.html, the screenshots
//      (count, names, bytes, format and pixel size) and that nothing in the game reaches the network;
//   2. copies game/ and screenshots/ to the output directory: /output in the grader's container, and
//      MAKEFUN_OUTPUT_DIR anywhere else;
//   3. writes dossier.json there with the vendored make.fun library (vendor/makefun-game.ts, unchanged):
//      the game's source and its screenshots, the summary the judge reads.
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// run from this directory, writes out/game, out/screenshots and out/dossier.json, prints a summary and
// exits 0. On an entry the gate would refuse it names each problem and exits 1. It reads no clock and
// no randomness, so the same repository always writes the same bytes.

import { cpSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DossierError, INDEX_HTML_MAX_BYTES, buildDossier, readGameTree } from './vendor/makefun-game.ts';

/**
 * The scorer's own caps (RULES.txt, "The gate"). Only text_max_bytes shapes the dossier; each other one
 * refuses an entry the gate would refuse, so an entry past one fails here first.
 */
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
} as const;

/** The gate takes 3 to 4 screenshots. */
const SCREENSHOT_MIN = 3;
/** A screenshot's long side may be this long, and its short side must be at least this, in pixels. */
const SCREENSHOT_MAX_LONG_SIDE = 1280;
const SCREENSHOT_MIN_SHORT_SIDE = 480;
/** A screenshot's name: letters, digits and `. _ -`, not starting with `.` or `-`. */
const SCREENSHOT_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;
/** The whole dossier.json may be this long. */
const DOSSIER_MAX_BYTES = 1_572_864;

const PNG_MAGIC = '89504e470d0a1a0a';

/**
 * What keeps a game from loading offline from its own files: an absolute or protocol-relative URL, or
 * an API that talks to a network. Each is looked for on every line of every text file under game/.
 */
const NETWORK_PATTERNS: readonly [RegExp, string][] = [
  [/\bhttps?:\/\//i, 'an absolute http(s) URL'],
  [/["'`]\/\/[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/, 'a protocol-relative URL'],
  [/\bfetch\s*\(/, 'fetch()'],
  [/\bXMLHttpRequest\b/, 'XMLHttpRequest'],
  [/\bWebSocket\s*\(/, 'WebSocket'],
  [/\bEventSource\s*\(/, 'EventSource'],
  [/\bsendBeacon\s*\(/, 'sendBeacon'],
  [/\bnew\s+(?:Shared)?Worker\b/, 'a web worker'],
  [/\baddModule\s*\(/, 'an audio worklet module'],
  [/\bimport\s*\(\s*["'`]/, 'a dynamic import()'],
];

/** A problem with the entry, each one something the gate would refuse or the game could not run from. */
class EntryProblem extends Error {}

/** Every problem found in the text of one file under game/, each naming its line. */
function networkProblemsIn(path: string, text: string): string[] {
  const problems: string[] = [];
  const lines = text.split('\n');
  for (let n = 0; n < lines.length; n++) {
    for (const [pattern, what] of NETWORK_PATTERNS) {
      if (pattern.test(lines[n]!)) problems.push(`game/${path}:${n + 1}: ${what}: the game loads nothing over the network`);
    }
  }
  return problems;
}

/** The game/ folder: its tree within the gate's caps, its index.html, and nothing that reaches the network. */
function checkGame(here: string): { files: number; bytes: number } {
  const gameDir = join(here, 'game');
  const problems: string[] = [];
  let tree: ReturnType<typeof readGameTree>;
  try {
    tree = readGameTree(gameDir, CAPS);
  } catch (err) {
    throw new EntryProblem(err instanceof DossierError ? err.message : `game/: ${String(err)}`);
  }
  const page = tree.files.find((f) => f.path === 'index.html');
  if (page === undefined) {
    problems.push('game/index.html: missing (the game is a directory of static files with its index.html at its root)');
  } else if (page.bytes > INDEX_HTML_MAX_BYTES) {
    problems.push(`game/index.html: ${page.bytes} bytes, over the ${INDEX_HTML_MAX_BYTES} a page may be`);
  } else {
    const html = readFileSync(join(gameDir, 'index.html'), 'utf8');
    if (!/<canvas[\s>]/i.test(html)) problems.push('game/index.html: holds no <canvas> element');
    if (!/<script[\s>]/i.test(html)) problems.push('game/index.html: holds no <script> element');
  }
  for (const file of tree.files) {
    // An asset (an image, a sound, a .wasm build) is not text; its source never names a URL.
    if (file.cls === 'asset') continue;
    problems.push(...networkProblemsIn(file.path, readFileSync(join(gameDir, file.path), 'utf8')));
  }
  if (problems.length > 0) throw new EntryProblem(problems.join('\n'));
  return { files: tree.files.length, bytes: tree.totalBytes };
}

/** A PNG's or a JPEG's [width, height] from its header, or null when the bytes are neither. */
function imageSize(bytes: Buffer): [number, number] | null {
  if (bytes.length >= 24 && bytes.subarray(0, 8).toString('hex') === PNG_MAGIC) return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    let at = 2;
    while (at + 4 <= bytes.length) {
      if (bytes[at] !== 0xff) return null;
      const marker = bytes[at + 1]!;
      // Start of image, restart and other standalone markers carry no length.
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
        at += 2;
        continue;
      }
      const length = bytes.readUInt16BE(at + 2);
      // A frame header (C0 to CF but C4, C8 and CC, which are tables): its height comes before its width.
      const isFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (isFrame) return at + 9 <= bytes.length ? [bytes.readUInt16BE(at + 7), bytes.readUInt16BE(at + 5)] : null;
      if (length < 2) return null;
      at += 2 + length;
    }
  }
  return null;
}

/** screenshots/: 3 or 4 whole PNG or JPEG files the gate takes, in name order (the first is the cover). */
function checkScreenshots(here: string): Shot[] {
  const dir = join(here, 'screenshots');
  const problems: string[] = [];
  let names: string[];
  try {
    names = readdirSync(dir)
      .filter((name) => !name.startsWith('.'))
      .sort();
  } catch {
    throw new EntryProblem('screenshots/: missing (an entry hands in 3 or 4 renders of its game, the first by name the cover)');
  }
  if (names.length < SCREENSHOT_MIN) problems.push(`screenshots/: holds ${names.length} images, fewer than the ${SCREENSHOT_MIN} the gate takes`);
  const shots: Shot[] = [];
  for (const name of names) {
    const file = join(dir, name);
    const stat = lstatSync(file);
    if (!stat.isFile()) {
      problems.push(`screenshots/${name}: not a regular file`);
      continue;
    }
    if (!SCREENSHOT_NAME.test(name)) problems.push(`screenshots/${name}: a name is letters, digits and . _ -, not starting with . or -`);
    if (stat.size > CAPS.screenshots.max_bytes) problems.push(`screenshots/${name}: ${stat.size} bytes, over the ${CAPS.screenshots.max_bytes} a screenshot may be`);
    const bytes = readFileSync(file);
    const size = imageSize(bytes);
    if (size === null) {
      problems.push(`screenshots/${name}: neither a PNG nor a JPEG`);
      continue;
    }
    const [width, height] = size;
    if (Math.max(width, height) > SCREENSHOT_MAX_LONG_SIDE) problems.push(`screenshots/${name}: ${width}x${height}, a long side over ${SCREENSHOT_MAX_LONG_SIDE}`);
    if (Math.min(width, height) < SCREENSHOT_MIN_SHORT_SIDE) problems.push(`screenshots/${name}: ${width}x${height}, a short side under ${SCREENSHOT_MIN_SHORT_SIDE}`);
    shots.push({ name, bytes: bytes.length, width, height });
  }
  if (problems.length > 0) throw new EntryProblem(problems.join('\n'));
  return shots;
}

type Shot = { name: string; bytes: number; width: number; height: number };

/** Checks the entry, copies game/ and screenshots/ into `out` and writes out/dossier.json there; what it wrote, for the summary. */
function handIn(here: string, out: string): { dossier: number; text: number; game: { files: number; bytes: number }; shots: Shot[] } {
  const game = checkGame(here);
  const shots = checkScreenshots(here);
  // A local out/ may hold an earlier run's files; the grader's /output is empty. Either way only this run's are kept.
  rmSync(join(out, 'game'), { recursive: true, force: true });
  rmSync(join(out, 'screenshots'), { recursive: true, force: true });
  rmSync(join(out, 'dossier.json'), { force: true });
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

  const dossier = buildDossier(out, CAPS);
  if (dossier.length > DOSSIER_MAX_BYTES) {
    throw new EntryProblem(`dossier.json: ${dossier.length} bytes, over the ${DOSSIER_MAX_BYTES} (1.5 MiB) the gate takes: smaller screenshots or source`);
  }
  writeFileSync(join(out, 'dossier.json'), dossier);
  const written = JSON.parse(Buffer.from(dossier).toString('utf8')) as { text: string };
  return { dossier: dossier.length, text: Buffer.byteLength(written.text, 'utf8'), game, shots };
}

function main(): void {
  const here = fileURLToPath(new URL('.', import.meta.url));
  const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  const { dossier, text, game, shots } = handIn(here, out);
  const shotBytes = shots.reduce((n, s) => n + s.bytes, 0);
  const cover = shots[0];
  console.log('TURKEY ON THE LOOSE: turkey-run-game-01 hand-in');
  console.log(`game/: ${game.files} file${game.files === 1 ? '' : 's'}, ${game.bytes} bytes`);
  console.log(`screenshots/: ${shots.length} images, ${shotBytes} bytes, cover ${cover?.name ?? 'none'}${cover ? ` (${cover.width}x${cover.height})` : ''}`);
  console.log(`dossier.json: ${dossier} bytes (source text ${text} of ${CAPS.text_max_bytes} bytes; ${shots.length} images)`);
  console.log(`written to: ${out}`);
}

try {
  main();
} catch (err) {
  for (const line of (err instanceof EntryProblem ? err.message : String(err)).split('\n')) console.error(`problem: ${line}`);
  process.exitCode = 1;
}
