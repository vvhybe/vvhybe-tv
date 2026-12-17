// The stage drawn flat, for televisions without WebGL or too slow for it: the mark as a silver-grey drawing on a
// still field of dim zeros. It follows the same rig as the 3D, so it lands, sways, spins and opens on the same
// beats, and the break's lines start and end on it as they do on the silver.
import * as THREE from "three";
import { MARK_H, MARK_PATH, MARK_W } from "../mark/mark";
import { clamp01 } from "../lib/motion";
import { floorUniforms } from "./floor";
import type { Stage } from "./stage";
import { newCamera, poses } from "./stage";
import { atRest, type Rig } from "./rig";

const NS = "http://www.w3.org/2000/svg";

/** Draws into an <svg> laid over the whole stage (1920×1080). */
export function createFlatStage(svg: SVGSVGElement): Stage {
  svg.setAttribute("viewBox", "0 0 1920 1080");
  // its own group, so a stage disposed late never takes another's drawing with it
  const group = document.createElementNS(NS, "g");
  group.innerHTML = `
    <defs><pattern id="zeros" width="48" height="48" patternUnits="userSpaceOnUse">
      <text x="24" y="34" text-anchor="middle" font-family="Funnel Sans Variable, sans-serif" font-size="28"
        fill="#4a7cff" fill-opacity="0.16">0</text></pattern></defs>
    <rect width="1920" height="1080" fill="#070708"/>
    <rect data-floor y="620" width="1920" height="460" fill="url(#zeros)"/>`;
  const floor = group.querySelector<SVGRectElement>("[data-floor]")!;
  const mark = document.createElementNS(NS, "path");
  mark.setAttribute("d", MARK_PATH);
  mark.setAttribute("fill", "#b9bbc2");
  mark.dataset.mark = "";
  group.append(mark);
  svg.append(group);

  const hero = new THREE.Object3D();
  atRest(hero);
  const rig: Rig = { hero, cam: newCamera(), floor: floorUniforms(null), env: new THREE.Euler() };
  const shared = poses(rig);

  return {
    ...shared,
    // the mark's front face, projected, laid as an affine drawing: near enough to the silver's own perspective
    render() {
      const o = shared.project([0, 0]);
      const x = shared.project([MARK_W, 0]);
      const y = shared.project([0, MARK_H]);
      const m = [(x[0] - o[0]) / MARK_W, (x[1] - o[1]) / MARK_W, (y[0] - o[0]) / MARK_H, (y[1] - o[1]) / MARK_H, ...o];
      mark.setAttribute("transform", `matrix(${m.map((v) => v.toFixed(4)).join(" ")})`);
      // hidden, or as its layer is: "visible" here would show it through a stage put away
      mark.style.visibility = hero.visible ? "" : "hidden";
      // the floor as lit as the silver's: nearly black asleep, full in the idents and the break
      floor.style.opacity = String(clamp01(rig.floor.uLift.value * 2));
    },
    resize: () => {}, // the drawing scales with the television
    lighten: () => {},
    dispose: () => group.remove(),
  };
}
