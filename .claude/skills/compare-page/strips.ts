/**
 * Strips Script
 *
 * Cuts the full-page screenshots that compare-page already wrote into viewable pieces, so you
 * (or an agent) can look at the source in bands before planning, and at "source | local" side by
 * side while fixing a section. No browser needed: it reads `<compareDir>/<width>/source.png` and
 * `local.png`.
 *
 * Usage:
 *   bun run .claude/skills/compare-page/strips.ts <compareDir> [--viewport 1440] [--band 1500]
 *       -> source bands:       <compareDir>/<vp>/strips/source-<i>.png
 *   ... --side [--band 1500]
 *       -> source | local per band over the whole page: strips/side-<i>.png
 *   ... --y0 4200 --y1 5400 [--local-offset 120]
 *       -> one source | local strip of that range (the local side starts `local-offset` px lower,
 *          use the Δy from compare-sections.ts to line a section up): strips/side-<y0>-<y1>.png
 *
 * Prints the written paths, one per line, so you can open them with Read.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { PNG } from "pngjs";

// parseArgs rejects `--local-offset -700` (a value starting with "-"); fold such pairs into
// `--local-offset=-700` so negative offsets work either way.
const argv = process.argv.slice(2).reduce<string[]>((out, arg) => {
  const prev = out[out.length - 1];
  if (prev?.startsWith("--") && !prev.includes("=") && /^-\d/.test(arg))
    out[out.length - 1] = `${prev}=${arg}`;
  else out.push(arg);
  return out;
}, []);

const { values: f, positionals } = parseArgs({
  args: argv,
  allowPositionals: true,
  options: {
    viewport: { type: "string", default: "1440" },
    band: { type: "string", default: "1500" },
    side: { type: "boolean", default: false },
    y0: { type: "string" },
    y1: { type: "string" },
    "local-offset": { type: "string", default: "0" },
  },
});

const compareDir = positionals[0];
if (!compareDir) {
  console.error(
    "Usage: strips.ts <compareDir> [--viewport 1440] [--band 1500] [--side] [--y0 N --y1 N [--local-offset N]]"
  );
  process.exit(1);
}
const dir = join(compareDir, f.viewport!);
const outDir = join(dir, "strips");
mkdirSync(outDir, { recursive: true });

const load = (name: string) => PNG.sync.read(readFileSync(join(dir, name)));
const source = load("source.png");
const GAP = 20;
const white = (png: PNG) => png.data.fill(255);

/** Copies rows [y, y+h) of `from` (clamped; the rest stays white) into `to` at (dx, 0). */
function blit(from: PNG, y: number, h: number, to: PNG, dx: number) {
  for (let row = 0; row < h; row++) {
    const sy = y + row;
    if (sy < 0 || sy >= from.height) continue;
    const start = sy * from.width * 4;
    from.data.copy(to.data, (row * to.width + dx) * 4, start, start + from.width * 4);
  }
}

function writeCrop(png: PNG, y0: number, y1: number, name: string) {
  const h = Math.min(y1, png.height) - y0;
  const out = new PNG({ width: png.width, height: h });
  white(out);
  blit(png, y0, h, out, 0);
  const file = join(outDir, name);
  writeFileSync(file, PNG.sync.write(out));
  console.log(file);
}

function writeSide(local: PNG, y0: number, y1: number, offset: number, name: string) {
  const h = y1 - y0;
  const out = new PNG({ width: source.width + GAP + local.width, height: h });
  white(out);
  blit(source, y0, h, out, 0);
  blit(local, y0 + offset, h, out, source.width + GAP);
  const file = join(outDir, name);
  writeFileSync(file, PNG.sync.write(out));
  console.log(file);
}

const band = Number(f.band);

if (f.y0 !== undefined && f.y1 !== undefined) {
  writeSide(
    load("local.png"),
    Number(f.y0),
    Number(f.y1),
    Number(f["local-offset"]),
    `side-${f.y0}-${f.y1}.png`
  );
} else if (f.side) {
  const local = load("local.png");
  const total = Math.max(source.height, local.height);
  for (let i = 0, y = 0; y < total; i++, y += band)
    writeSide(local, y, Math.min(y + band, total), 0, `side-${i}.png`);
} else {
  for (let i = 0, y = 0; y < source.height; i++, y += band)
    writeCrop(source, y, y + band, `source-${i}.png`);
}
