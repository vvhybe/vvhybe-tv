// The studio the silver reflects: soft boxes of light, two of them in his ink, as vvhybe.com's hero lights it.
import * as THREE from "three";

export type Box = [w: number, h: number, at: [number, number, number], k: number, tint?: number];
/** The boxes every studio shares, white. */
export const WHITE: Box[] = [
  [34, 16, [0, 12, 3], 2.6],
  [46, 32, [0, 3, 13], 1.0],
  [3, 18, [-10, 1, 4], 4],
  [2.4, 16, [10, 2, 1], 3.2],
  [5, 5, [7, 6, 9], 3],
  [30, 10, [0, -12, 4], 0.1],
];
const INK: Box[] = [
  [10, 10, [-7, -4, -7], 0.9, 0x1150e3],
  [7, 2.5, [8, -6, 5], 0.6, 0x1150e3],
];

export function studio(
  renderer: THREE.WebGLRenderer,
  boxes: Box[] = [...WHITE, ...INK],
  { ground = 0x060606, blur = 0.01 } = {},
): THREE.Texture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const g = canvas.getContext("2d")!;
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, "#fff");
  r.addColorStop(0.55, "rgba(255,255,255,.75)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 256, 256);
  const soft = new THREE.CanvasTexture(canvas);
  const room = new THREE.Scene();
  room.background = new THREE.Color(ground);
  for (const [w, h, at, k, tint = 0xffffff] of boxes) {
    const color = new THREE.Color(tint).multiplyScalar(k);
    const box = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: soft, transparent: true, color, side: THREE.DoubleSide }),
    );
    box.position.set(...at);
    box.lookAt(0, 0, 0);
    room.add(box);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(room, blur);
  pmrem.dispose();
  soft.dispose();
  return env.texture;
}
