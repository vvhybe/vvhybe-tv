// The stage's moving parts: the mark, the camera, the floor's uniforms and the light's turn. The WebGL stage
// renders them; the flat stage only projects them. Positions are in stage pixels (1920×1080).
import * as THREE from "three";
import { MARK_DEPTH } from "../mark/geometry";
import { MARK_H, MARK_HALF, MARK_W } from "../mark/mark";
import type { Pt } from "../mark/pieces";
import type { FloorUniforms } from "./floor";

/** The mark stands 2.4 units tall. */
export const UNIT = 2.4 / MARK_H;

export type Rig = {
  hero: THREE.Object3D;
  cam: THREE.PerspectiveCamera;
  floor: FloorUniforms;
  /** the studio light's turn round the mark */
  env: THREE.Euler;
};

export const atRest = (hero: THREE.Object3D) => hero.scale.set(UNIT, -UNIT, UNIT); // logo units are y down

const v3 = new THREE.Vector3();
/** A point of the logo on screen, as the silver mark stands: on its front face. */
export const projector =
  (r: Rig) =>
  ([u, v]: Pt): [number, number] => {
    v3.set(u - MARK_W / 2, v - MARK_H / 2, MARK_DEPTH / 2)
      .applyMatrix4(r.hero.matrixWorld)
      .project(r.cam);
    return [(v3.x + 1) * 960, (1 - v3.y) * 540];
  };

/** The width the mark's stroke has on screen, which the break's lines start from and end at. */
export function fillWidth(project: (p: Pt) => [number, number]) {
  const [a, b] = [project([0, 0]), project([0, MARK_H])];
  return (Math.hypot(a[0] - b[0], a[1] - b[1]) / MARK_H) * MARK_HALF * 2;
}

export function settle(r: Rig) {
  r.hero.updateMatrixWorld();
  r.cam.updateMatrixWorld();
}
