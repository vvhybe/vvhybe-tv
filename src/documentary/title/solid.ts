// What stands in front of the eye in metal, on a canvas of its own at the screen's whole size, so that its edges stay
// clean however small the eye behind it has to be drawn: a film's name, or the mark.
import * as THREE from "three";
import type { SolidLook, XY } from "../cut/types";
import { loadMark } from "../../stage/markMesh";
import { studio, type Box } from "../../stage/studio";
import { letters } from "./letters";

export type Name = {
  text: string;
  weight: 500 | 800;
  face: readonly [number, number, number];
  rough: number;
  /** hammered by hand, this deep, for a name that asks for gold */
  dents?: number;
};

export type SolidStage = {
  /** makes a name ready; it is drawn as the "title" from then on */
  name(n: Name): void;
  loadMark(): Promise<void>;
  /** draws it; false, and nothing shows, where there is none */
  draw(look: SolidLook | undefined, shake?: XY): boolean;
  /** a small soft copy of the last one drawn: the light it throws round it */
  readonly lamp: HTMLCanvasElement;
  dispose(): void;
};

/** A long window that travels over the letters, a low warm fire, and darkness, which is what makes metal metal. */
const ROOM: Box[] = [
  [40, 15, [0, 13, 3], 3.4, 0xfff4e2],
  [3.4, 26, [-7, 3, 11], 9, 0xfff1dc],
  [1.6, 24, [-2.2, 3, 13], 5, 0xffe9cc],
  [30, 20, [6, 2, 14], 0.42, 0xffe2bd],
  [3, 18, [11, 1, 4], 3.4, 0xffe0b8],
  [30, 9, [0, -12, 5], 0.55, 0xff9a45],
  [16, 14, [-9, -2, -7], 1.8, 0xffa64d],
];
const LAMP_W = 480;
const LAMP_H = 270;
const MARK_H = 2.58;

/** Shallow dents, none alike, in a tile that repeats. */
function beaten(anisotropy: number) {
  const s = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = s;
  const x = canvas.getContext("2d")!;
  x.fillStyle = "#808080";
  x.fillRect(0, 0, s, s);
  let n = 7;
  const chance = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 520; i++) {
    const [a, b, r] = [chance() * s, chance() * s, 16 + chance() * 26];
    const tone = chance() > 0.35 ? "0,0,0" : "255,255,255";
    for (const dx of [-s, 0, s])
      for (const dy of [-s, 0, s]) {
        if (a + dx + r < 0 || a + dx - r > s || b + dy + r < 0 || b + dy - r > s) continue;
        const g = x.createRadialGradient(a + dx, b + dy, 0, a + dx, b + dy, r);
        g.addColorStop(0, `rgba(${tone},.2)`);
        g.addColorStop(1, `rgba(${tone},0)`);
        x.fillStyle = g;
        x.fillRect(a + dx - r, b + dy - r, 2 * r, 2 * r);
      }
  }
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1.5, 1.5);
  t.anisotropy = anisotropy;
  return t;
}

export function createSolid(canvas: HTMLCanvasElement): SolidStage {
  // kept after it is drawn: its small copy is taken from it
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setPixelRatio(1);
  renderer.setSize(1920, 1080, false);
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  scene.environment = studio(renderer, ROOM, { ground: 0x070503, blur: 0.012 });
  const camera = new THREE.PerspectiveCamera((2 * Math.atan(0.42) * 180) / Math.PI, 16 / 9, 0.1, 40);
  const hold = new THREE.Group();
  scene.add(hold);
  let dents: THREE.Texture | null = null;
  const metal = (face: Name["face"], rough: number, dent = 0) =>
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color().setRGB(face[0], face[1], face[2]),
      metalness: 1,
      roughness: rough,
      bumpMap: dent ? (dents ??= beaten(renderer.capabilities.getMaxAnisotropy())) : null,
      bumpScale: dent,
      clearcoat: 0.35,
      clearcoatRoughness: 0.12,
    });

  type Solid = THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  const solids: { title: Solid | null; mark: Solid | null } = { title: null, mark: null };
  let named = "";
  let held: Solid | null = null;

  const lamp = document.createElement("canvas");
  lamp.width = LAMP_W;
  lamp.height = LAMP_H;
  const soft = lamp.getContext("2d")!;

  return {
    lamp,
    name(n) {
      if (named === n.text) return;
      named = n.text;
      if (solids.title) {
        hold.remove(solids.title);
        solids.title.geometry.dispose();
        solids.title.material.dispose();
      }
      const font = `${n.weight} 200px "Alexandria Variable", Alexandria, "Baloo Bhaijaan 2 Variable", sans-serif`;
      solids.title = new THREE.Mesh(letters(n.text, font), metal(n.face, n.rough, n.dents));
      held = null;
    },
    async loadMark() {
      if (solids.mark) return;
      const g = (await loadMark()).clone();
      g.computeBoundingBox();
      const box = g.boundingBox!;
      const k = MARK_H / (box.max.y - box.min.y);
      g.rotateX(Math.PI);
      g.scale(k, k, k);
      solids.mark = new THREE.Mesh(g, metal([0.8, 0.84, 0.87], 0.16));
    },
    draw(look, shake = [0, 0]) {
      const solid = look && solids[look.of];
      const seen = look ? (look.seen ?? 1) * Math.min(1, look.lit * 4) : 0;
      if (!look || !solid || seen <= 0.002) return false;
      if (held !== solid) {
        if (held) hold.remove(held);
        hold.add(solid);
        held = solid;
      }
      camera.position.set(0, 0, look.far);
      hold.position.y = look.rise;
      hold.rotation.set(-look.pitch, look.yaw, 0);
      solid.material.envMapIntensity = look.lit * 0.95;
      scene.environmentRotation.set(0, look.sweep * 0.62, 0);
      renderer.render(scene, camera);
      canvas.style.opacity = String(seen);
      canvas.style.transform = `translate(${(-shake[0] * 1920).toFixed(1)}px,${(shake[1] * 1080).toFixed(1)}px)`;
      soft.clearRect(0, 0, LAMP_W, LAMP_H);
      soft.globalAlpha = seen;
      soft.drawImage(canvas, 0, 0, LAMP_W, LAMP_H);
      return true;
    },
    dispose() {
      for (const s of [solids.title, solids.mark]) {
        s?.geometry.dispose();
        s?.material.dispose();
      }
      scene.environment?.dispose();
      dents?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
