// The three idents between shows, each a choreography of the silver mark on its floor; which one plays is chosen
// by the schedule (identFor). The draw's ballpoint strokes are drawn by its view, over this.
import { ease, lerp, clamp01, span } from "../lib/motion";
import type { Ident } from "../schedule/types";
import { identFloor } from "./floor";
import { DROP, IDENT_OUT, IDENT_WORD } from "./identTimes";
import { atRest, settle, type Rig } from "./rig";

export { DROP };
/** The mark's centre when it stands on the floor. */
export const REST = 1.2;
/** How it stands at rest: turned a little, like vvhybe.com's hero. */
export const YAW = -0.26;
export const PITCH = 0.05;

type Choreography = (r: Rig, t: number) => void;

const CHOREOGRAPHIES: Record<Ident, Choreography> = {
  // the mark drops onto the floor and bounces; each landing ripples the zeros and ones into ones and zeros
  drop({ hero, cam, floor, env }, t) {
    const up = DROP.y(t);
    hero.position.set(0, REST + up, 0);
    const settled = ease.out3(span(t, 0.35, 2.5));
    const wobble = t > DROP.hits[0] ? 0.1 * Math.sin(t * 9) * Math.exp(-2.2 * (t - DROP.hits[0])) : 0;
    hero.rotation.set(PITCH * settled, lerp(-2.6 + YAW, YAW, settled), wobble);
    const k = span(t, 0, 6.2);
    cam.position.set(0, lerp(1.7, 1.35, k), lerp(9.6, 8.1, ease.inOut(k)));
    cam.lookAt(0, 1.15, 0);
    floor.uLift.value = ease.out3(span(t, 0, 0.6));
    floor.uWave.value = t > DROP.hits[0] ? (t - DROP.hits[0]) * 4.5 : -1;
    floor.uWave2.value = t > DROP.hits[1] ? (t - DROP.hits[1]) * 4.5 : -1;
    floor.uShadowK.value = 1 - clamp01(up / 6);
    env.set(0, lerp(-0.7, 0.45, ease.inOut(span(t, 2.0, 3.8))), 0);
  },
  // the mark spins like a coin set going on the table, and settles facing you; the floor flips under it
  spin({ hero, cam, floor, env }, t) {
    const w0 = 19;
    const kd = 1.35;
    const a = lerp(-w0 / kd + (w0 * (1 - Math.exp(-kd * t))) / kd, YAW, ease.inOut(span(t, 2.6, 3.4)));
    hero.position.set(0, REST, 0);
    hero.rotation.set(PITCH * span(t, 2.6, 3.4), a, 0.2 * Math.exp(-1.1 * t) * Math.sin(t * 8));
    const orbit = lerp(0.6, 0, ease.inOut(span(t, 0, 4)));
    cam.position.set(Math.sin(orbit) * 8.4, lerp(2.6, 1.4, ease.out3(span(t, 0, 3.5))), Math.cos(orbit) * 8.4);
    cam.lookAt(0, 1.15, 0);
    floor.uLift.value = ease.out3(span(t, 0, 0.5));
    floor.uWave.value = t > 0.2 ? (t - 0.2) * 4 : -1;
    floor.uWave2.value = t > 2.9 ? (t - 2.9) * 4 : -1;
    floor.uShadowK.value = 1;
    env.set(0, lerp(-0.6, 0.5, ease.inOut(span(t, 2.8, 4))), 0);
  },
  // his ballpoint draws the mark on paper (its view); the paper goes, the ink stands in silver and hops onto its floor
  draw({ hero, cam, floor, env }, t) {
    const hop = t > 3.9 ? Math.max(0, Math.sin(Math.min(1, (t - 3.9) / 0.5) * Math.PI)) * 0.55 : 0;
    hero.position.set(0, REST + hop, 0);
    const turn = ease.inOut(span(t, 4.2, 5.4));
    hero.rotation.set(PITCH * turn, YAW * turn, 0);
    cam.position.set(0, REST, 8.64);
    cam.lookAt(0, REST, 0);
    floor.uLift.value = ease.out3(span(t, 3.5, 4.3));
    floor.uWave.value = t > 4.4 ? (t - 4.4) * 4.5 : -1;
    floor.uWave2.value = -1;
    floor.uShadowK.value = 1 - hop;
    env.set(0, lerp(-0.4, 0.7, ease.inOut(span(t, 3.2, 5))), 0);
  },
};

/** One frame of an ident, t seconds in: poses the rig and says whether its word shows and whether it is leaving. */
export const IDENTS = Object.fromEntries(
  (Object.keys(CHOREOGRAPHIES) as Ident[]).map((name) => [
    name,
    (r: Rig, t: number) => {
      identFloor(r.floor);
      atRest(r.hero);
      r.hero.visible = true;
      CHOREOGRAPHIES[name](r, t);
      r.floor.uShadow.value.set(r.hero.position.x, r.hero.position.z + 0.05);
      settle(r);
      return { word: t > IDENT_WORD[name], out: t > IDENT_OUT[name] };
    },
  ]),
) as Record<Ident, (r: Rig, t: number) => { word: boolean; out: boolean }>;
