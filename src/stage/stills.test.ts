import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { MARK_DEPTH } from "../mark/geometry";
import { breakPose } from "./breakPose";
import { floorUniforms } from "./floor";
import { IDENTS, PITCH, REST, YAW } from "./idents";
import { MARK_H, MARK_W } from "../mark/mark";
import { projector, UNIT, type Rig } from "./rig";
import { STILLS } from "./stills";

const rig = (): Rig => ({
  hero: new THREE.Object3D(),
  cam: new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 120),
  floor: floorUniforms(null),
  env: new THREE.Euler(),
});
const pose = (r: Rig) => [
  ...r.hero.position.toArray(),
  ...r.hero.rotation.toArray().slice(0, 3),
  ...r.cam.position.toArray(),
];

describe("the stage held still", () => {
  it("switched off, the mark stands on its lit floor as it ends an ident", () => {
    const r = rig();
    STILLS.standing(r, 3);
    expect(r.hero.position.toArray()).toEqual([0, REST, 0]);
    expect(r.hero.rotation.x).toBeCloseTo(PITCH);
    expect(r.hero.rotation.y).toBeCloseTo(YAW);
    expect(r.floor.uLift.value).toBe(1);
    expect(r.floor.uTwinkle.value).toBe(1);
    expect([r.floor.uWave.value, r.floor.uWave2.value]).toEqual([-1, -1]);
  });

  it("asleep, the mark lies on its back on a nearly black floor that doesn't twinkle", () => {
    const r = rig();
    STILLS.asleep(r, 0);
    expect(r.hero.rotation.x).toBeCloseTo(-Math.PI / 2);
    expect(r.hero.position.y).toBeCloseTo((MARK_DEPTH * UNIT) / 2);
    expect(r.floor.uTwinkle.value).toBe(0);
    expect(r.floor.uLift.value).toBeGreaterThan(0.04);
    expect(r.floor.uLift.value).toBeLessThanOrEqual(0.2);
  });

  it("asleep, nothing moves but a slow breath of light", () => {
    const r = rig();
    const lifts = [0, 2.5, 5, 7.5, 10].map((t) => (STILLS.asleep(r, t), r.floor.uLift.value));
    expect(lifts[4]).toBeCloseTo(lifts[0]);
    expect(Math.max(...lifts) - Math.min(...lifts)).toBeGreaterThan(0.03);
    STILLS.asleep(r, 1);
    const before = pose(r);
    STILLS.asleep(r, 6);
    expect(pose(r)).toEqual(before);
  });

  // where each screen's words stand: switched off, under the mark from 880 px; asleep, over it down to 250 px
  const clear = { standing: [100, 870], asleep: [260, 1000] } as const;
  it("poses the mark whole on screen, clear of its words, ready to be drawn flat", () => {
    for (const kind of ["standing", "asleep"] as const) {
      const r = rig(); // a fresh rig: nothing scaled or settled yet
      STILLS[kind](r, 0);
      const project = projector(r);
      const [top, foot] = [project([MARK_W / 2, 0]), project([MARK_W / 2, MARK_H])];
      for (const [x, y] of [top, foot]) {
        expect(x).toBeGreaterThan(560);
        expect(x).toBeLessThan(1360);
        expect(y).toBeGreaterThan(clear[kind][0]);
        expect(y).toBeLessThan(clear[kind][1]);
      }
      expect(top[1]).toBeLessThan(foot[1]);
    }
  });

  it("an ident or a break sets the twinkle going again", () => {
    const r = rig();
    STILLS.asleep(r, 0);
    IDENTS.drop(r, 1);
    expect(r.floor.uTwinkle.value).toBe(1);
    STILLS.asleep(r, 0);
    breakPose(r, 10);
    expect(r.floor.uTwinkle.value).toBe(1);
  });
});
