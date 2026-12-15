// The mark held still, for the screens around the channel: standing on its lit floor while the channel is switched
// off, as an ident leaves it; and asleep outside the hours on air, lying on its back on a nearly black floor, where
// nothing moves but a slow breath of light (calm for a child up at night, and kind to OLED screens).
import { MARK_DEPTH } from "../mark/geometry";
import { identFloor } from "./floor";
import { PITCH, REST, YAW } from "./idents";
import { atRest, settle, UNIT, type Rig } from "./rig";

export type Still = "standing" | "asleep";

const BREATH_S = 10;

const POSES: Record<Still, (r: Rig, t: number) => void> = {
  standing({ hero, cam, floor, env }) {
    identFloor(floor);
    hero.visible = true;
    hero.position.set(0, REST, 0);
    hero.rotation.set(PITCH, YAW, 0);
    cam.position.set(0, 1.35, 8.1);
    cam.lookAt(0, 1.15, 0);
    floor.uLift.value = 1;
    floor.uWave.value = floor.uWave2.value = -1;
    floor.uShadow.value.set(0, 0.05);
    floor.uShadowK.value = 1;
    env.set(0, 0.45, 0);
  },
  asleep({ hero, cam, floor, env }, t) {
    identFloor(floor);
    floor.uTwinkle.value = 0;
    hero.visible = true;
    hero.position.set(0, (MARK_DEPTH * UNIT) / 2, 0);
    hero.rotation.set(-Math.PI / 2, 0, 0); // on its back, its top away from you
    cam.position.set(0, 6.2, 6.4);
    cam.lookAt(0, 0, -0.2);
    floor.uLift.value = 0.12 - 0.05 * Math.cos((2 * Math.PI * t) / BREATH_S);
    floor.uWave.value = floor.uWave2.value = -1;
    floor.uShadow.value.set(0, 0);
    floor.uShadowR.value = 1.6;
    floor.uShadowK.value = 1;
    env.set(0, 0.2, 0);
  },
};

export const STILLS = Object.fromEntries(
  (Object.keys(POSES) as Still[]).map((kind) => [
    kind,
    (r: Rig, t: number) => {
      atRest(r.hero);
      POSES[kind](r, t);
      settle(r);
    },
  ]),
) as Record<Still, (r: Rig, t: number) => void>;
