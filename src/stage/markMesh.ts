// The silver mark: its geometry, built once into /mark.bin (scripts/build-mark.ts), and its metal.
import * as THREE from "three";
import { parseMarkBin } from "../mark/geometry";
import { atRest } from "./rig";

let geometry: Promise<THREE.BufferGeometry> | null = null;

/** Fetched once, however many renderers draw it. */
export function loadMark(url = "/mark.bin"): Promise<THREE.BufferGeometry> {
  geometry ??= fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error(`${url} answered ${res.status}`);
      return res.arrayBuffer();
    })
    .then((buf) => {
      const { position, normal } = parseMarkBin(buf);
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(position, 3));
      g.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
      g.computeBoundingSphere();
      return g;
    });
  return geometry;
}

const silver = () =>
  new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#f3f3f5"),
    metalness: 1,
    roughness: 0.17,
    clearcoat: 0.4,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.2,
  });

export function markMesh(g: THREE.BufferGeometry): THREE.Mesh {
  const mesh = new THREE.Mesh(g, silver());
  atRest(mesh);
  return mesh;
}
