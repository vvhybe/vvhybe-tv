// The floor of zeros and ones the mark stands on: a shader, ported as the mockup has it. Each cell shows a 0 or a 1
// in his ink, twinkling; landings send rings across it that flip the bits; the break switches it off and on.
import * as THREE from "three";

type U<T> = { value: T };
export type FloorUniforms = {
  uGlyphs: U<THREE.Texture | null>;
  uCells: U<number>;
  uTime: U<number>;
  /** how fast the bits twinkle: 1, or 0 for a floor held still */
  uTwinkle: U<number>;
  uLift: U<number>;
  uInk: U<THREE.Vector3>;
  uNight: U<THREE.Vector3>;
  uCam: U<THREE.Vector3>;
  uWaveO: U<THREE.Vector2>;
  uWave: U<number>;
  uWave2: U<number>;
  uShadow: U<THREE.Vector2>;
  uShadowR: U<number>;
  uShadowK: U<number>;
  uFar: U<number>;
  /** the break switches the floor off (every bit to 0, dim) and on again (every bit to 1, lit), each as a wave */
  uOffO: U<THREE.Vector2>;
  uOffR: U<number>;
  uOffDim: U<number>;
  uOnO: U<THREE.Vector2>;
  uOnR: U<number>;
  /** the light a television that's on spills on the floor in front of it: x, z, how bright, how far */
  uPool: U<THREE.Vector4[]>;
};

export function floorUniforms(glyphs: THREE.Texture | null): FloorUniforms {
  return {
    uGlyphs: { value: glyphs },
    uCells: { value: 4.2 },
    uTime: { value: 0 },
    uTwinkle: { value: 1 },
    uLift: { value: 0 },
    uInk: { value: new THREE.Vector3(0x4a / 255, 0x7c / 255, 1) },
    uNight: { value: new THREE.Vector3(7 / 255, 7 / 255, 8 / 255) },
    uCam: { value: new THREE.Vector3() },
    uWaveO: { value: new THREE.Vector2() },
    uWave: { value: -1 },
    uWave2: { value: -1 },
    uShadow: { value: new THREE.Vector2() },
    uShadowR: { value: 1.25 },
    uShadowK: { value: 1 },
    uFar: { value: 30 },
    uOffO: { value: new THREE.Vector2() },
    uOffR: { value: -1 },
    uOffDim: { value: 0.28 },
    uOnO: { value: new THREE.Vector2() },
    uOnR: { value: -1 },
    uPool: { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, 0, 1)) },
  };
}

/** The idents' floor: what the break changes, set back. */
export function identFloor(u: FloorUniforms) {
  u.uOffR.value = -1;
  u.uOnR.value = -1;
  u.uWaveO.value.set(0, 0);
  u.uShadowR.value = 1.25;
  u.uFar.value = 30;
  u.uOffDim.value = 0.28;
  u.uCells.value = 4.2;
  u.uTwinkle.value = 1;
}

/** A 0 and a 1 side by side in Funnel Sans, white on black, for the shader to pick from. */
export async function glyphTexture(anisotropy: number): Promise<THREE.CanvasTexture> {
  const font = '500 112px "Funnel Sans Variable"';
  await document.fonts.load(font).catch(() => {});
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = "#fff";
  g.font = font;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("0", 64, 70);
  g.fillText("1", 192, 70);
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = anisotropy;
  return texture;
}

export function floorMesh(uniforms: FloorUniforms): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 120),
    new THREE.ShaderMaterial({
      uniforms,
      toneMapped: false,
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `
        uniform sampler2D uGlyphs; uniform float uCells, uTime, uTwinkle, uLift, uWave, uWave2, uShadowR, uShadowK, uFar, uOffR, uOnR, uOffDim;
        uniform vec3 uInk, uNight, uCam; uniform vec2 uWaveO, uShadow, uOffO, uOnO; uniform vec4 uPool[5];
        varying vec3 vW;
        float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float ring(float d, float w){ return w < 0.0 ? 0.0 : exp(-pow((d - w) * 1.5, 2.0)) * exp(-w * 0.07); }
        void main(){
          vec2 p = vW.xz * uCells; vec2 c = floor(p); vec2 f = fract(p);
          float h = hash(c);
          vec2 cell = (c + 0.5) / uCells;
          float d = length(cell - uWaveO), dOff = length(cell - uOffO), dOn = length(cell - uOnO);
          float flips = (uWave >= 0.0 ? step(d, uWave) : 0.0) + (uWave2 >= 0.0 ? step(d, uWave2) : 0.0);
          float off = uOffR >= 0.0 ? step(dOff, uOffR) : 0.0, on = uOnR >= 0.0 ? step(dOn, uOnR) : 0.0;
          float bit = mix(mix(mod(step(0.5, h) + flips, 2.0), 0.0, off), 1.0, on);
          vec2 g = (vec2(f.x, 1.0 - f.y) - 0.5) / 0.8 + 0.5;
          float inside = step(0.0, g.x) * step(g.x, 1.0) * step(0.0, g.y) * step(g.y, 1.0);
          float a = texture2D(uGlyphs, vec2((clamp(g.x, 0.0, 1.0) + bit) * 0.5, g.y)).r * inside;
          float tw = 0.5 + 0.5 * sin(uTime * uTwinkle * (0.5 + h * 1.3) + h * 40.0);
          float lit = (0.14 + 0.3 * hash(c + 3.1)) * (0.7 + 0.3 * tw);
          lit = mix(mix(lit, lit * uOffDim, off), (0.34 + 0.32 * hash(c + 3.1)) * (0.75 + 0.25 * tw), on);
          float pool = 0.0;
          for (int i = 0; i < 5; i++) { vec2 q = (vW.xz - uPool[i].xy) / vec2(uPool[i].w, uPool[i].w * 0.55); pool += uPool[i].z * exp(-dot(q, q)); }
          lit += 0.6 * pool;
          float flash = ring(d, uWave) + 0.8 * ring(d, uWave2) + 0.45 * ring(dOff, uOffR) + ring(dOn, uOnR);
          float fade = smoothstep(uFar, 5.0, length(vW.xz - uCam.xz));
          float sh = mix(1.0 - 0.9 * uShadowK, 1.0, smoothstep(uShadowR * 0.3, uShadowR, length((vW.xz - uShadow) * vec2(0.85, 1.9))));
          gl_FragColor = vec4(uNight + a * fade * sh * uLift * (uInk * (lit + 0.9 * flash) + vec3(0.78, 0.8, 0.86) * flash * 0.75), 1.0);
        }`,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}
