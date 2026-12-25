// The bug: the silver mark, live, in the band's corner, turning a little and catching the light now and then.
import * as THREE from "three";
import { ease } from "../lib/motion";
import { loadMark, markMesh } from "./markMesh";
import { studio, type Box } from "./studio";

export type Bug = {
  /** `turned`, 0 to 1: how far it has turned to what is beside it */
  frame(t: number, turned?: number): void;
  resize(scale: number): void;
  dispose(): void;
};

export const BUG_W = 90; // the band's canvas, in stage pixels
export const BUG_H = 118;

/** `boxes`: the light it stands in, the channel's own ink unless another is given. */
export async function createBug(canvas: HTMLCanvasElement, boxes?: Box[]): Promise<Bug> {
  const geometry = await loadMark();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  scene.environment = studio(renderer, boxes);
  const mark = markMesh(geometry);
  scene.add(mark);
  const cam = new THREE.PerspectiveCamera(18, BUG_W / BUG_H, 0.1, 50);
  cam.position.set(0, 0, 11.2);
  cam.lookAt(0, 0, 0);
  let size = "";
  return {
    frame(t, turned = 0) {
      mark.rotation.set(0, 0.42 * Math.sin(t * 0.55) * (1 - 0.7 * turned) - 0.35 * turned, 0);
      const glint = t % 9 < 1.2 ? ease.inOut((t % 9) / 1.2) * 1.4 : 0; // the light sweeps it every nine seconds
      scene.environmentRotation.set(0, 0.6 * Math.sin(t * 0.21) + glint + 1.1 * turned, 0);
      renderer.render(scene, cam);
    },
    resize(scale) {
      const pr = Math.min(devicePixelRatio || 1, 2) * 1.5; // small, so drawn sharper than the stage
      const [w, h] = [Math.round(BUG_W * scale * pr), Math.round(BUG_H * scale * pr)];
      if (size === `${w}x${h}`) return; // a new drawing buffer only when the size changes
      size = `${w}x${h}`;
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
    },
    dispose() {
      (mark.material as THREE.Material).dispose();
      scene.environment?.dispose();
      renderer.dispose();
      // a browser keeps only so many drawing contexts; but one still on the page may be drawn on again (development)
      if (!canvas.isConnected) renderer.forceContextLoss();
    },
  };
}
