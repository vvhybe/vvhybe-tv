// The break's 3D: the mark standing on the floor between the shows, the camera's slow arc, and the floor going off
// as the mark first lands and coming back on with «عدنا», a step on each beat.
import type * as THREE from "three";
import { BK, LANDS, ON_BEATS, RINGS, stateAt } from "../break/timeline";
import { ease, lerp, span } from "../lib/motion";
import type { FloorUniforms } from "./floor";
import { PITCH, REST, YAW } from "./idents";
import { settle, UNIT, type Rig } from "./rig";

/** The mark in the break: a little bigger than in the idents, a little forward. */
export const MK = 1.25;
export const MZ = 0.3;
export const CAM_D = 13.4;
export const CAM_NEAR = 9.2;
const CAM_H = 2.4;
const CAM_LOOK = 3.3;
const ON_STEP = [2.5, 4.5, 8, 40];

const squash = (t: number, at: number) =>
  t > at && t < at + 0.45 ? Math.sin((Math.PI * (t - at)) / 0.45) * (1 - (t - at) / 0.45) : 0;

/** Stands the mark, swaying a little; each landing drops it the last few centimetres and squashes it. */
export function poseMark(hero: THREE.Object3D, t: number) {
  const last = LANDS.filter((x) => x <= t).pop();
  const u = last === undefined ? 9 : t - last;
  const drop = u < 0.15 ? 0.3 * (1 - ease.out3(u / 0.15)) : 0;
  const q = squash(t, (last ?? -9) + 0.15);
  hero.scale.set(UNIT * MK * (1 + 0.12 * q), -UNIT * MK * (1 - 0.16 * q), UNIT * MK);
  hero.position.set(0, REST * MK * (1 - 0.16 * q) + drop, MZ);
  hero.rotation.set(PITCH, YAW + 0.08 * Math.sin(t * 0.6), 0);
}

/** Back from the player to see the floor, a slow arc round the mark, and in again as the show comes back. */
export function camAt(cam: THREE.PerspectiveCamera, t: number) {
  let d = CAM_D;
  if (t < BK.shrink[1]) d = lerp(CAM_NEAR, CAM_D, ease.inOut(span(t, ...BK.shrink)));
  if (t >= BK.grow[0]) d = lerp(CAM_D, CAM_NEAR, ease.inOut(span(t, ...BK.grow)));
  const a = lerp(-0.07, 0.07, ease.inOut(span(t, 1.0, BK.home)));
  cam.position.set(Math.sin(a) * d, CAM_H, Math.cos(a) * d);
  cam.lookAt(0, CAM_LOOK, 0);
}

export function floorAt(u: FloorUniforms, t: number, markShown: boolean) {
  u.uLift.value = ease.out3(span(t, 0.15, 1.0));
  u.uTwinkle.value = 1;
  u.uFar.value = 60;
  u.uOffDim.value = 0.6;
  u.uCells.value = 2.4; // bigger bits than the idents', so they still read far off
  u.uOffO.value.set(0, MZ);
  u.uOnO.value.set(0, MZ);
  u.uWaveO.value.set(0, MZ);
  u.uOffR.value = t > BK.land ? (t - BK.land) * 8 : -1;
  u.uOnR.value =
    t < ON_BEATS[0] ? -1 : ON_BEATS.reduce((r, b, i) => r + ON_STEP[i] * ease.out3(span(t, b, b + 0.5)), 0);
  const past = RINGS.filter((x) => x <= t);
  u.uWave.value = past.length ? (t - past[past.length - 1]) * 6 : -1;
  u.uWave2.value = past.length > 1 ? (t - past[past.length - 2]) * 6 : -1;
  u.uShadow.value.set(0, MZ + 0.05);
  u.uShadowR.value = 1.25 * MK;
  u.uShadowK.value = markShown ? 1 : 0;
}

/** One frame of the break's 3D, t seconds in. */
export function breakPose(r: Rig, t: number) {
  camAt(r.cam, t);
  r.env.set(0, 0.5 + 0.3 * Math.sin(t * 0.35), 0);
  poseMark(r.hero, t);
  r.hero.visible = stateAt(t).mark;
  floorAt(r.floor, t, r.hero.visible);
  settle(r);
}
