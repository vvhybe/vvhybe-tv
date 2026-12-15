// Builds the mockup's data files from the portfolio: three.js as a classic script (pages opened from disk can't
// load modules), and the YB mark as the site models it (extruded, bevelled, creased at 35°), with its strokes.
// Run from this folder, with the portfolio checked out beside vvhybe.app: node build-data.mjs .
import { writeFileSync, readFileSync, mkdirSync } from "node:fs";

const PORTFOLIO = new URL(process.env.PORTFOLIO ?? "../../../portfolio/", import.meta.url);
const at = (p) => new URL(p, PORTFOLIO).href;
const THREE = await import(at("node_modules/three/build/three.module.js"));
const { toCreasedNormals } = await import(at("node_modules/three/examples/jsm/utils/BufferGeometryUtils.js"));
const { MARK_W, MARK_H, MARK_OUTLINE, MARK_STROKES, MARK_PATH, MARK_HALF } = await import(at("src/lib/mark.ts"));

const OUT = process.argv[2];
mkdirSync(OUT, { recursive: true });

const cjs = readFileSync(new URL("node_modules/three/build/three.cjs", PORTFOLIO), "utf8");
writeFileSync(
  `${OUT}/three.js`,
  `/* three.js r169 (MIT), wrapped as a classic script for a page opened from disk */\n(function () {\nvar module = { exports: {} }, exports = module.exports;\n${cjs}\nwindow.THREE = module.exports;\n})();\n`,
);

const DEPTH = 360;
const parts = [];
for (const poly of MARK_OUTLINE) {
  const toV = ([x, y]) => new THREE.Vector2(x - MARK_W / 2, y - MARK_H / 2);
  const shape = new THREE.Shape(poly[0].map(toV));
  shape.holes = poly.slice(1).map((ring) => new THREE.Path(ring.map(toV)));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: DEPTH, steps: 1, curveSegments: 1, bevelEnabled: true,
    bevelThickness: 36, bevelSize: 28, bevelOffset: -28, bevelSegments: 18,
  });
  g.translate(0, 0, -DEPTH / 2);
  const c = toCreasedNormals(g, THREE.MathUtils.degToRad(35));
  parts.push([c.attributes.position.array, c.attributes.normal.array]);
}
const join = (k) => {
  const out = new Float32Array(parts.reduce((n, p) => n + p[k].length, 0));
  let at = 0;
  for (const p of parts) { out.set(p[k], at); at += p[k].length; }
  return out;
};
const b64 = (f) => Buffer.from(f.buffer, f.byteOffset, f.byteLength).toString("base64");
const position = join(0), normal = join(1);
writeFileSync(
  `${OUT}/mark.js`,
  `/* the YB mark, modelled as vvhybe.com's hero models it; logo units, centred, y down */\nwindow.MARK = ${JSON.stringify({
    w: MARK_W, h: MARK_H, depth: DEPTH, half: MARK_HALF, strokes: MARK_STROKES, path: MARK_PATH,
    position: b64(position), normal: b64(normal),
  })};\n`,
);
console.log("vertices", position.length / 3);
