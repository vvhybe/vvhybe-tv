import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { BK } from "../break/timeline";
import { camAt, CAM_D, CAM_NEAR, poseMark } from "./breakPose";
import { floorUniforms } from "./floor";
import { IDENTS, REST } from "./idents";
import { IDENT_OUT, IDENT_WORD } from "./identTimes";
import type { Rig } from "./rig";

// the stage's moving parts, without a renderer: three's maths runs anywhere
const rig = (): Rig => ({
  hero: new THREE.Object3D(),
  cam: new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 120),
  floor: floorUniforms(null),
  env: new THREE.Euler(),
});

describe("the idents", () => {
  for (const name of ["drop", "spin", "draw"] as const)
    it(`${name}: shows its word from ${IDENT_WORD[name]} s and leaves from ${IDENT_OUT[name]} s`, () => {
      const r = rig();
      expect(IDENTS[name](r, IDENT_WORD[name] - 0.01).word).toBe(false);
      expect(IDENTS[name](r, IDENT_WORD[name] + 0.01).word).toBe(true);
      expect(IDENTS[name](r, IDENT_OUT[name] - 0.01).out).toBe(false);
      expect(IDENTS[name](r, IDENT_OUT[name] + 0.01).out).toBe(true);
    });

  it("leaves the mark standing on the floor, facing a little aside", () => {
    for (const name of ["drop", "spin", "draw"] as const) {
      const r = rig();
      IDENTS[name](r, 6);
      expect(r.hero.position.y).toBeCloseTo(REST, 2);
      expect(r.hero.rotation.y).toBeCloseTo(-0.26, 2);
    }
  });

  it("drops the mark from above the floor", () => {
    const r = rig();
    IDENTS.drop(r, 0.2);
    expect(r.hero.position.y).toBeCloseTo(REST + 6.5);
  });
});

describe("the break's pose", () => {
  const distance = (t: number) => {
    const r = rig();
    camAt(r.cam, t);
    return Math.hypot(r.cam.position.x, r.cam.position.z);
  };

  it("steps the camera back as the player shrinks, and in again as it grows back", () => {
    expect(distance(0)).toBeCloseTo(CAM_NEAR);
    expect(distance(10)).toBeCloseTo(CAM_D);
    expect(distance(BK.grow[1])).toBeCloseTo(CAM_NEAR);
  });

  it("squashes the mark a little as it lands, then stands it up again", () => {
    const r = rig();
    poseMark(r.hero, BK.land + 0.3);
    const squashed = r.hero.scale.y;
    poseMark(r.hero, BK.land + 1.5);
    expect(Math.abs(squashed)).toBeLessThan(Math.abs(r.hero.scale.y));
  });
});
