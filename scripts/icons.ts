// Draws the channel's icons from the mark's outline, silver on night, with the ink-lit dot that follows «vvhybe»
// in every ident (what is live), and renders them with resvg (cargo install resvg) into public/. Run by hand when the
// mark changes: node scripts/icons.ts
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MARK_H, MARK_PATH, MARK_W } from "../src/mark/mark.ts";

const NIGHT = "#070708";
const SILVER = "#b9bbc2"; // the bug's flat silver (src/tv/Band.tsx)
const INK_LIT = "#4a7cff";

/** A square icon of `size` px, the mark `fill` of its height. */
function icon(size: number, fill: number) {
  const h = size * fill;
  const s = h / MARK_H;
  const w = MARK_W * s;
  const x = (size - w) / 2;
  const y = (size - h) / 2;
  const r = Math.max(1.5, size * 0.028);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="${NIGHT}"/>
  <path transform="translate(${x} ${y}) scale(${s})" d="${MARK_PATH}" fill="${SILVER}"/>
  <circle cx="${x + w + r * 1.2}" cy="${y + h - r}" r="${r}" fill="${INK_LIT}"/>
</svg>`;
}

const ICONS = [
  ["favicon.png", 48, 0.8],
  ["apple-touch-icon.png", 180, 0.66],
  ["icon-192.png", 192, 0.66],
  ["icon-512.png", 512, 0.66],
] as const;

const dir = mkdtempSync(join(tmpdir(), "icons-"));
try {
  for (const [file, size, fill] of ICONS) {
    const svg = join(dir, `${file}.svg`);
    writeFileSync(svg, icon(size, fill));
    execFileSync("resvg", [svg, join("public", file)]);
    console.log(`public/${file}: ${size}×${size}`);
  }
} finally {
  rmSync(dir, { recursive: true });
}
