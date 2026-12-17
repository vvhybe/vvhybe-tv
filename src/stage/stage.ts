// The stage: the silver mark on its floor, for the idents and the break. Two renderers share one rig: WebGL, or,
// where a television can't carry it, a flat drawing of the mark that follows the same pose (flat.ts).
import * as THREE from "three";
import type { Pt } from "../mark/pieces";
import type { Ident } from "../schedule/types";
import { breakPose } from "./breakPose";
import { floorMesh, floorUniforms, glyphTexture, type FloorUniforms } from "./floor";
import { IDENTS } from "./idents";
import { STILLS, type Still } from "./stills";
import { loadMark, markMesh } from "./markMesh";
import { fillWidth, projector, type Rig } from "./rig";
import { studio } from "./studio";
import { pixelsPer, type Tier } from "./tier";

export type Stage = {
  render(): void;
  /** the stage's scale on this screen, to size the drawing buffer in real pixels */
  resize(scale: number): void;
  /** from now on, draw the 3D in fewer pixels (lite); the flat drawing has nothing to lighten */
  lighten(): void;
  ident(name: Ident, t: number): { word: boolean; out: boolean };
  breakFrame(t: number): void;
  /** the mark held still: standing (switched off) or asleep, t seconds in */
  still(kind: Still, t: number): void;
  /** a point of the logo, on screen in stage pixels, as the mark stands now */
  project: (p: Pt) => [number, number];
  fillW(): number;
  floor: FloorUniforms;
  dispose(): void;
};

export const NIGHT = 0x070708;
export const newCamera = () => new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 120);

/** What both renderers share: the rig's poses and its projection. */
export function poses(r: Rig) {
  const project = projector(r);
  return {
    ident: (name: Ident, t: number) => IDENTS[name](r, t),
    breakFrame: (t: number) => breakPose(r, t),
    still: (kind: Still, t: number) => STILLS[kind](r, t),
    project,
    fillW: () => fillWidth(project),
    floor: r.floor,
  };
}

export async function createStage(canvas: HTMLCanvasElement, tier: Exclude<Tier, "flat"> = "full"): Promise<Stage> {
  const geometry = await loadMark();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: tier === "full" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(NIGHT);
  scene.environment = studio(renderer);
  const hero = markMesh(geometry);
  const floor = floorUniforms(await glyphTexture(renderer.capabilities.getMaxAnisotropy()));
  scene.add(hero, floorMesh(floor));
  const cam = newCamera();
  const rig: Rig = { hero, cam, floor, env: scene.environmentRotation };
  renderer.render(scene, cam); // once, unseen: its shaders built and its floor sent now, not in the first break
  let size = "";

  return {
    ...poses(rig),
    render() {
      floor.uTime.value = performance.now() / 1000;
      floor.uCam.value.copy(cam.position);
      renderer.render(scene, cam);
    },
    resize(scale) {
      const pr = pixelsPer(tier, devicePixelRatio);
      const [w, h] = [Math.round(1920 * scale * pr), Math.round(1080 * scale * pr)];
      if (size === `${w}x${h}`) return; // each new size makes a new drawing buffer: only when it changes
      size = `${w}x${h}`;
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
    },
    lighten() {
      tier = "lite";
    },
    dispose() {
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh && o !== hero) o.geometry.dispose();
        if (o instanceof THREE.Mesh) (o.material as THREE.Material).dispose();
      });
      floor.uGlyphs.value?.dispose();
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}
