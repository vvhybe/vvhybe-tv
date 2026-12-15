// Builds the silver mark's geometry once, as vvhybe.com's hero models it (extruded 360 deep, bevelled, normals
// creased at 35°), into public/mark.bin. Runs before dev and build; the file is not committed.
import { mkdirSync, writeFileSync } from "node:fs";
import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { packMarkBin } from "../src/mark/geometry.ts";
import { MARK_H, MARK_OUTLINE, MARK_W } from "../src/mark/mark.ts";

export const DEPTH = 360;

const parts = MARK_OUTLINE.map((poly) => {
  const toV = ([x, y]: readonly [number, number]) => new THREE.Vector2(x - MARK_W / 2, y - MARK_H / 2);
  const shape = new THREE.Shape(poly[0].map(toV));
  shape.holes = poly.slice(1).map((ring) => new THREE.Path(ring.map(toV)));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: DEPTH,
    steps: 1,
    curveSegments: 1,
    bevelEnabled: true,
    bevelThickness: 36,
    bevelSize: 28,
    bevelOffset: -28,
    bevelSegments: 18,
  });
  g.translate(0, 0, -DEPTH / 2);
  const c = toCreasedNormals(g, THREE.MathUtils.degToRad(35));
  return { position: c.attributes.position.array as Float32Array, normal: c.attributes.normal.array as Float32Array };
});

const join = (k: "position" | "normal") => {
  const out = new Float32Array(parts.reduce((n, p) => n + p[k].length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p[k], at);
    at += p[k].length;
  }
  return out;
};

const position = join("position");
mkdirSync(new URL("../public/", import.meta.url), { recursive: true });
writeFileSync(new URL("../public/mark.bin", import.meta.url), new Uint8Array(packMarkBin(position, join("normal"))));
console.log(`mark.bin: ${position.length / 3} vertices`);
