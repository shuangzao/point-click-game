// The Lantern of Emberwick — entrypoint (Node 22, standard library only).
// It hands the game in: copies game/ and screenshots/ from beside this file
// to /output (or MAKEFUN_OUTPUT_DIR when set, for a local run) and writes
// /output/dossier.json with the vendored make.fun library, so the judge
// reads exactly the files that ship. Nothing is fetched, generated or read
// from outside this directory.
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, so a local run fails exactly where the scorer
// would: at most 4 screenshots of 256 KiB, at most 993 entries and 48 MiB
// under game/, and no path under game/ longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
} else {
  mkdirSync(join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written to', out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    for (const line of listProblems(out)) console.error(`  ${line}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

/**
 * Every rule the handed-in directory breaks, one line each, so a failed
 * local run says what to fix instead of only what buildDossier met first.
 * It walks game/ (plain files only, within the caps) and screenshots/
 * (3 or 4 PNG or JPEG files, each within its byte cap, with a legal name).
 */
function listProblems(dir: string): string[] {
  const found: string[] = [];
  const fmt = (n: number): string => n.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  const entries: { path: string; bytes: number; isDir: boolean }[] = [];
  const walk = (rel: string): void => {
    let listing;
    try {
      listing = readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true });
    } catch {
      found.push(`game/${rel === '' ? '' : `${rel}/`} cannot be read`);
      return;
    }
    for (const e of listing) {
      const path = rel === '' ? e.name : `${rel}/${e.name}`;
      if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) {
        found.push(`game/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(GAME_PATH_MAX_BYTES)})`);
      }
      let st;
      try {
        st = lstatSync(join(gameDir, path));
      } catch {
        found.push(`game/${path} cannot be read`);
        continue;
      }
      if (st.isDirectory()) {
        entries.push({ path, bytes: 0, isDir: true });
        walk(path);
      } else if (st.isFile()) {
        entries.push({ path, bytes: st.size, isDir: false });
      } else {
        found.push(`game/${path} is a symbolic link or special file (game/ holds plain files only)`);
      }
    }
  };
  if (!existsSync(gameDir)) {
    found.push('game/ is missing (it holds the playable game, its index.html at its root)');
  } else {
    walk('');
    const files = entries.filter((e) => !e.isDir);
    if (entries.length > (caps.game_max_files ?? Infinity)) {
      found.push(`game/ has ${fmt(entries.length)} files and directories (max ${fmt(caps.game_max_files ?? 0)})`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > (caps.game_max_bytes ?? Infinity)) {
      found.push(`game/'s files come to ${fmt(total)} bytes (max ${fmt(caps.game_max_bytes ?? 0)})`);
    }
    const index = files.find((f) => f.path === 'index.html');
    if (!index) found.push("game/index.html is missing (the page a browser opens, at game/'s root)");
    else if (index.bytes > INDEX_HTML_MAX_BYTES) found.push(`game/index.html is ${fmt(index.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsDir)) {
    found.push('screenshots/ is missing (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) found.push(`screenshots/ has ${fmt(shots.length)} files (max ${fmt(maxShots)})`);
    const pngHead = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const path = join(shotsDir, name);
      const bytes = lstatSync(path).size;
      if (bytes > maxShotBytes) found.push(`screenshots/${name} is ${fmt(bytes)} bytes (max ${fmt(maxShotBytes)})`);
      const head = readFileSync(path).subarray(0, 8);
      if (!head.equals(pngHead) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }
  return found;
}
