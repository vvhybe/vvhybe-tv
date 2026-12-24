// A name as solid metal: the browser joins and paints its letters large, their outline is traced, and the outline is
// given depth and a cut edge.
import * as THREE from "three";
import { outline, shapesOf, thin, type Loop } from "./outline";

const W = 3072; // the size it is painted at, in pixels
const H = 1280;
const WIDTH = 3.5; // the size it is made, in the scene's units
const DEPTH = 0.09;
const CUT = 0.013;
const SMOOTH = 0.62; // faces that meet at less than this angle share their light
/** How far its flat faces are from flat: light slides through the name instead of lighting it all at once. */
const BELLY = [0.2, 0.75];

/** Paints the name as large as the canvas holds and reads its outline. */
function trace(text: string, font: string): Loop[] {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const x = canvas.getContext("2d", { willReadFrequently: true })!;
  x.font = font;
  x.fillStyle = "#fff";
  x.textAlign = "center";
  x.textBaseline = "alphabetic";
  x.direction = "rtl";
  const m = x.measureText(text);
  const [left, right] = [m.actualBoundingBoxLeft ?? m.width / 2, m.actualBoundingBoxRight ?? m.width / 2];
  const size = Number(/(\d+)px/.exec(font)?.[1] ?? 200);
  const [ascent, descent] = [m.actualBoundingBoxAscent ?? size * 0.9, m.actualBoundingBoxDescent ?? size * 0.4];
  // a short name is held to the height of a long one: the line under it starts where its letters end
  const k = Math.min((W * 0.95) / (left + right), (H * 0.59) / (ascent + descent));
  x.translate(W / 2, H / 2);
  x.scale(k, k);
  x.fillText(text, (left - right) / 2, (ascent - descent) / 2);
  const { data } = x.getImageData(0, 0, W, H);
  return outline((i, j) => data[(j * W + i) * 4 + 3], W, H)
    .map((loop) => thin(loop, 0.3))
    .filter((loop) => loop.length > 3);
}

/** Gives faces that nearly agree one light between them; sharper corners keep their edge. */
function soften(g: THREE.BufferGeometry) {
  const p = g.attributes.position;
  const faces: { normal: THREE.Vector3; area: number }[] = [];
  const corners = new Map<string, number[]>(); // the corners that stand at one point
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1).sub(a);
    c.fromBufferAttribute(p, i + 2).sub(a);
    const normal = new THREE.Vector3().crossVectors(b, c);
    const area = normal.length();
    faces.push({ normal: normal.divideScalar(area || 1), area });
    for (let k = i; k < i + 3; k++) {
      const key = [p.getX(k), p.getY(k), p.getZ(k)].map((v) => Math.round(v * 2e4)).join();
      const list = corners.get(key);
      if (list) list.push(k);
      else corners.set(key, [k]);
    }
  }
  const least = Math.cos(SMOOTH);
  const flat = (n: THREE.Vector3) => Math.abs(n.z) > 0.999;
  const normals = new Float32Array(p.count * 3);
  const sum = new THREE.Vector3();
  for (const list of corners.values())
    for (const k of list) {
      const own = faces[Math.floor(k / 3)].normal;
      sum.set(0, 0, 0);
      for (const other of list) {
        const { normal, area } = faces[Math.floor(other / 3)];
        if (normal.dot(own) > least && flat(normal) === flat(own)) sum.addScaledVector(normal, area);
      }
      if (!sum.lengthSq()) sum.copy(own);
      sum.normalize();
      if (sum.z > 0.9) sum.set(sum.x + p.getX(k) * BELLY[0], sum.y + p.getY(k) * BELLY[1], sum.z).normalize();
      normals.set([sum.x, sum.y, sum.z], k * 3);
    }
  g.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  return g;
}

export function letters(text: string, font: string): THREE.BufferGeometry {
  const k = WIDTH / W;
  const line = (loop: Loop) => loop.map(([x, y]) => new THREE.Vector2((x - W / 2) * k, (H / 2 - y) * k));
  const shapes = shapesOf(trace(text, font)).map(({ outer, holes }) => {
    const shape = new THREE.Shape(line(outer));
    shape.holes = holes.map((h) => new THREE.Path(line(h)));
    return shape;
  });
  const g = new THREE.ExtrudeGeometry(shapes, {
    depth: DEPTH - 2 * CUT,
    bevelEnabled: true,
    bevelThickness: CUT,
    bevelSize: CUT,
    bevelOffset: -CUT,
    bevelSegments: 3,
    curveSegments: 1,
  });
  g.translate(0, 0, -(DEPTH - 2 * CUT) / 2);
  return soften(g);
}
