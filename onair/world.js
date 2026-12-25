// The room everything stands in. Its unit is 120 pixels; from the home camera, ten units back, what is described in
// screen pixels is exactly where it says, however deep in the room it stands. Every picture is a plate in the lens's shape.
import * as T from "three";
import { W, H, SLOPE, mix, clamp } from "./shape.js";
import { MARK_W, MARK_H } from "../src/mark/mark.ts";

export const UNIT = 120,
  HOME = 10;
/** Where a point of the screen is in the room, at depth z (towards the viewer is more). */
export const at = (x, y, z = 0) => {
  const k = (HOME - z) / HOME;
  return [((x - W / 2) / UNIT) * k, ((H / 2 - y) / UNIT) * k, z];
};

const VERT = `varying vec2 p; uniform vec2 size; void main(){ p = position.xy * size; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, 0., 1.); }`;
const FRAG = `
precision highp float; varying vec2 p; uniform sampler2D map, mask; uniform vec2 half_, mid; uniform float c, soft, lod, lit, alpha, edge, leg, zoom, warm, sat, con, lift; uniform vec2 slip; uniform vec3 tint; uniform int mode; uniform vec2 res;
float shape(vec2 q){ vec2 a = abs(q) - half_; float d = max(a.x, a.y); vec2 n = normalize(vec2(${SLOPE.toFixed(5)}, 1.)); return max(d, dot(vec2(q.x, abs(q.y)) - vec2(half_.x - c, half_.y), n)); }
vec3 look(vec2 uv){ vec3 s = textureLod(map, uv, lod).rgb;
  if (lod > .4) { vec2 r = exp2(lod) * vec2(1. / 1920., 1. / 1080.) * .9; s *= 2.; for (int i = 0; i < 12; i++) { float g = float(i) * 2.39996; s += textureLod(map, uv + r * sqrt((float(i) + .5) / 12.) * vec2(cos(g), sin(g)) * 1.7, lod).rgb; } s /= 14.; }
  float l = dot(s, vec3(.299, .587, .114)); s = mix(vec3(l), s, sat); s = (s - .5) * con + .5; s *= lift; return clamp(mix(s, s * vec3(1.08, .98, .84), warm), 0., 1.); }
float front(vec2 uv, vec3 s){ // what stands nearest in the picture, by the light or by a drawn mask
  float l = dot(s, vec3(.299, .587, .114));
  if (mode == 2) return smoothstep(.40, .24, l) * smoothstep(.70, .62, uv.y * .86 + .0) ;
  if (mode == 3) return smoothstep(.02, -.06, (s.b - s.r) * 1.4 + (l - .52)) ;
  return textureLod(mask, uv, 0.).r; }
void main(){
  float d = shape(p), f = max(fwidth(p.x), .7) * .75 + soft, a = 1. - smoothstep(-f, f, d);
  if (mode == 7) { // the corners alone: a line round the shape, near its corners
    vec2 q = vec2(p.x, abs(p.y)); float ring = 1. - smoothstep(1.5 - .6, 1.5 + .6, abs(d)); float k = 0.;
    if (q.x < 0.) k = max(step(q.x, -half_.x + leg) * step(half_.y - 4., q.y), step(half_.y - leg, q.y) * step(q.x, -half_.x + 4.));
    else k = step(half_.x - c - leg * .6, q.x) * step(half_.y - c * ${SLOPE.toFixed(5)} - leg * .6, q.y);
    k *= step(.01, leg); a = ring * k * alpha; gl_FragColor = vec4(tint * a, a); return; }
  if (mode == 6) { a *= alpha; gl_FragColor = vec4(tint * a, a); return; } // plain: a shadow, or a slab's side
  if (mode == 8) { vec4 s = texture2D(map, p / vec2(1920., -1080.) * vec2(1., -1.) + .5); gl_FragColor = s * alpha; return; } // a drawing, already in its own transparency
  vec2 uv = ((mid + p * vec2(1., -1.)) + slip - vec2(960., 540.)) / zoom / vec2(1920., 1080.) + .5; uv.y = 1. - uv.y;
  if (mode == 5) uv = (gl_FragCoord.xy / res - .5) / zoom + .5; // a window: what is behind it stays where it is, however the window moves
  vec3 raw = textureLod(map, uv, 0.).rgb, s = look(uv);
  if (mode >= 2 && mode <= 4) a *= front(uv, raw);
  float rim = smoothstep(-3.2, -.6, d) * edge; s = s * lit + rim * (.10 + .5 * smoothstep(-.4, 1., (p.y - p.x * .35) / (half_.y + half_.x * .35)));
  a *= alpha; gl_FragColor = vec4(s * a, a); }`;

export function room(canvas) {
  const gl = new T.WebGLRenderer({
    canvas,
    antialias: false,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
  gl.setPixelRatio(1);
  gl.setSize(canvas.width, canvas.height, false);
  gl.autoClear = false;
  const SX = canvas.width,
    SY = canvas.height,
    S = SX / W;
  const cam = new T.PerspectiveCamera((2 * Math.atan(H / 2 / UNIT / HOME) * 180) / Math.PI, W / H, 0.05, 200);
  const quad = new T.PlaneGeometry(1, 1),
    blank = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  blank.needsUpdate = true;
  const behind = new T.Scene(),
    before = new T.Scene(),
    pool = [];
  let used = 0;
  const get = () => {
    if (used === pool.length) {
      const m = new T.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.OneMinusSrcAlphaFactor,
        blendSrcAlpha: T.OneFactor,
        blendDstAlpha: T.OneMinusSrcAlphaFactor,
        uniforms: Object.fromEntries(
          Object.entries({
            map: blank,
            mask: blank,
            half_: new T.Vector2(),
            mid: new T.Vector2(),
            size: new T.Vector2(),
            slip: new T.Vector2(),
            tint: new T.Color(),
            c: 0,
            soft: 0,
            lod: 0,
            lit: 1,
            alpha: 1,
            edge: 0,
            leg: 0,
            zoom: 1,
            res: new T.Vector2(SX, SY),
            warm: 0,
            sat: 1,
            con: 1,
            lift: 1,
            mode: 0,
          }).map(([k, value]) => [k, { value }]),
        ),
      });
      pool.push(new T.Mesh(quad, m));
    }
    return pool[used++];
  };
  let order = 0,
    layer = behind;
  /** One plate. `r`: where it is on the screen from home; z: how deep; off, ry, rx: how far from its place it still is. */
  function put(r, o) {
    const m = get(),
      u = m.material.uniforms,
      k = (HOME - (o.z ?? 0)) / HOME,
      pad = 3 + (o.soft ?? 0) * 1.2;
    m.renderOrder = order++;
    layer.add(m);
    const w = r.w + pad * 2,
      h = r.h + pad * 2,
      [x, y, z] = at(r.x + r.w / 2, r.y + r.h / 2, o.z ?? 0),
      [ox, oy, oz] = o.off ?? [0, 0, 0];
    m.position.set(x + ox, y + oy, z + oz);
    m.rotation.set(o.rx ?? 0, o.ry ?? 0, 0);
    m.scale.set((w / UNIT) * k, (h / UNIT) * k, 1);
    u.size.value.set(w, h);
    u.half_.value.set(r.w / 2, r.h / 2);
    u.mid.value.set(r.x + r.w / 2, r.y + r.h / 2);
    u.slip.value.set(...(o.slip ?? [0, 0]));
    u.tint.value.set(...(o.tint ?? [0, 0, 0]));
    u.map.value = o.map ?? blank;
    u.mask.value = o.mask ?? blank;
    const l = o.look ?? {};
    u.warm.value = l.warm ?? 0;
    u.sat.value = l.sat ?? 1;
    u.con.value = l.con ?? 1;
    u.lift.value = l.lift ?? 1;
    for (const [n, d] of [
      ["c", 0],
      ["soft", 0],
      ["lod", 0],
      ["lit", 1],
      ["alpha", 1],
      ["edge", 0],
      ["leg", 0],
      ["zoom", 1],
      ["mode", 0],
    ])
      u[n].value = o[n] ?? d;
    return m;
  }
  /** A picture with a body: its shadow on what is behind it, its side, and its face. */
  function slab(r, o) {
    const a = o.alpha ?? 1,
      near = clamp((o.lod ?? 0) / 5) * 26;
    if (a <= 0) return;
    if (o.shade)
      put(
        { x: r.x + 14, y: r.y + 26, w: r.w, h: r.h },
        { ...o, mode: 6, tint: [0, 0, 0], soft: 58, alpha: a * o.shade, z: (o.z ?? 0) - 0.45, edge: 0 },
      );
    if (o.thick)
      for (let i = 5; i > 0; i--)
        put(r, {
          ...o,
          mode: 6,
          tint: i === 5 ? [0.05, 0.05, 0.05] : [0.16 + 0.03 * (5 - i), 0.155 + 0.03 * (5 - i), 0.15 + 0.03 * (5 - i)],
          alpha: a,
          soft: near,
          off: [
            (o.off?.[0] ?? 0) - Math.sin(o.ry ?? 0) * o.thick * (i / 5),
            o.off?.[1] ?? 0,
            (o.off?.[2] ?? 0) - Math.cos(o.ry ?? 0) * o.thick * (i / 5),
          ],
        });
    put(r, { ...o, soft: near });
  }

  // ——— the logo in silver ———
  const metal = new T.Scene(),
    shown = { on: false },
    place = { value: blank },
    gain = { value: 0 },
    sweep = { value: -9 },
    sweepOn = { value: 0 },
    dirt = { value: new T.Vector4(-99, 0, 0, 0) },
    sand = { value: new T.Color() },
    air = { value: new T.Vector4(0, 0, 0, 0) };
  let mesh, mat;
  async function forge() {
    const soft = document.createElement("canvas");
    soft.width = soft.height = 256;
    const g = soft.getContext("2d"),
      r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, "#fff");
    r.addColorStop(0.55, "rgba(255,255,255,.75)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
    const map = new T.CanvasTexture(soft),
      studio = new T.Scene();
    studio.background = new T.Color(0x060606);
    for (const [w, h, p, k, tint = 0xffffff] of [
      [34, 16, [0, 12, 3], 2.6],
      [3, 18, [-10, 1, 4], 5],
      [2.4, 16, [10, 2, 1], 4.2],
      [30, 10, [0, -12, 4], 0.25, 0xffb070],
      [12, 12, [-7, -4, -7], 1.4, 0xff9a4d],
      [8, 3, [8, -6, 5], 1, 0xffb070],
    ]) {
      const m = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({
          map,
          transparent: true,
          color: new T.Color(tint).multiplyScalar(k),
          side: T.DoubleSide,
        }),
      );
      m.position.set(...p);
      m.lookAt(0, 0, 0);
      studio.add(m);
    }
    const wall = document.createElement("canvas");
    wall.width = wall.height = 2048;
    const c = wall.getContext("2d"),
      sl = c.createLinearGradient(2048 * 0.13, 2048 * 0.07, 2048 * 0.87, 2048 * 0.93);
    for (let i = 0; i < 7; i++)
      for (const [a, v] of [
        [0, 0.03],
        [0.16, 0.06],
        [0.36, 0.5],
        [0.5, 1],
        [0.6, 0.98],
        [0.635, 0.16],
        [0.72, 0.34],
        [0.8, 0.46],
        [0.83, 0.05],
        [0.995, 0.03],
      ])
        sl.addColorStop((i + a) / 7, `rgb(${v * 255} ${v * 253} ${v * 250})`);
    c.fillStyle = sl;
    c.fillRect(0, 0, 2048, 2048);
    const bands = new T.Mesh(
      new T.PlaneGeometry(22, 22),
      new T.MeshBasicMaterial({
        map: new T.CanvasTexture(wall),
        color: new T.Color(1.9, 1.87, 1.83),
        side: T.DoubleSide,
      }),
    );
    bands.position.set(0, 0, 13);
    bands.lookAt(0, 0, 0);
    studio.add(bands);
    metal.environment = new T.PMREMGenerator(gl).fromScene(studio, 0.01).texture;
    const buf = await (await fetch("/mark.bin")).arrayBuffer(),
      n = new DataView(buf).getUint32(0, true),
      geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(new Float32Array(buf, 4, n * 3), 3));
    geo.setAttribute("normal", new T.BufferAttribute(new Float32Array(buf, 4 + n * 12, n * 3), 3));
    mat = new T.MeshPhysicalMaterial({
      color: new T.Color("#f3f3f5"),
      metalness: 1,
      roughness: 0.1,
      clearcoat: 0.3,
      clearcoatRoughness: 0.04,
    });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { place, gain, sweep, sweepOn, dirt, sand, air });
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 at_;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nat_ = (modelMatrix * vec4(position, 1.)).xyz;");
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying vec3 at_; uniform sampler2D place; uniform float gain, sweep, sweepOn; uniform vec4 dirt, air; uniform vec3 sand;\nfloat rnd(vec2 v){ return fract(sin(dot(v, vec2(12.98, 78.23))) * 43758.5); } float nz(vec2 v){ vec2 i = floor(v), f = fract(v); f = f * f * (3. - 2. * f); return mix(mix(rnd(i), rnd(i + vec2(1, 0)), f.x), mix(rnd(i + vec2(0, 1)), rnd(i + 1.), f.x), f.y); }",
        )
        // the place itself, seen in the metal
        .replace(
          "#include <lights_fragment_maps>",
          "#include <lights_fragment_maps>\nif (gain > 0.) { vec3 R = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix); vec2 q = vec2(.5 - R.x * 1.05, .5 + R.y * 1.25); q = 1. - abs(1. - mod(q, 2.)); vec3 s = pow(textureLod(place, q, 3.2).rgb, vec3(2.2)) * 1.75; s = mix(vec3(dot(s, vec3(.3, .6, .1))), s, .55); radiance = mix(radiance, radiance * .35 + s, gain); }",
        )
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\n{ float s = dot(at_.xy, normalize(vec2(1., -1.143))) - sweep; totalEmissiveRadiance += sweepOn * vec3(1., .955, .89) * (exp(-s * s * 26.) * 5. + exp(-s * s * 5.) * .5); }",
        )
        // the air between, and the ground it is sunk in
        .replace(
          "#include <dithering_fragment>",
          "#include <dithering_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, air.rgb, air.a);\nif (dirt.x > -90.) { float g = at_.y - dirt.x + (nz(at_.xy * 9.) - .5) * .10 + (nz(at_.xy * 31.) - .5) * .04; gl_FragColor.rgb = mix(sand, gl_FragColor.rgb, smoothstep(0., .75, g) * .55 + .45 * smoothstep(0., .16, g)); gl_FragColor.a *= smoothstep(-.02, .035, g); gl_FragColor.rgb *= smoothstep(-.02, .035, g); }",
        );
    };
    mat.transparent = true;
    mat.premultipliedAlpha = true;
    mesh = new T.Mesh(geo, mat);
    metal.add(mesh);
  }
  /** The logo: h pixels high from home, its front face at depth z. */
  function logo(o) {
    const z = o.z ?? 0,
      k = (HOME - z) / HOME,
      u = ((o.h / UNIT) * k) / MARK_H,
      [x, y] = at(o.x, o.y, z),
      D = 360 * u * (o.deep ?? 1);
    mesh.position.set(x, y, z - D / 2);
    mesh.scale.set(u, -u, u * (o.deep ?? 1));
    mesh.rotation.set(o.pitch ?? 0, o.yaw ?? 0, 0);
    metal.environmentRotation.set(0, o.turn ?? 0, 0);
    mat.envMapIntensity = o.light ?? 1;
    place.value = o.place ?? blank;
    gain.value = o.gain ?? 0;
    sweep.value = o.sweep ?? -9;
    sweepOn.value = o.sweep === undefined ? 0 : 1;
    dirt.value.x = o.ground === undefined ? -99 : at(0, o.ground, z)[1];
    sand.value.setRGB(...(o.sand ?? [0, 0, 0]));
    air.value.set(...(o.air ?? [0, 0, 0, 0]));
    mat.opacity = o.alpha ?? 1;
    shown.on = true;
  }

  // ——— what the light does afterwards ———
  const rt = (w, h, s = 0) =>
    new T.WebGLRenderTarget(w, h, {
      type: T.HalfFloatType,
      samples: s,
      depthBuffer: s > 0,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
    });
  const shot = rt(SX, SY, 4),
    sum = rt(SX, SY),
    b1 = rt(SX >> 2, SY >> 2),
    b2 = rt(SX >> 2, SY >> 2),
    b3 = rt(SX >> 3, SY >> 3),
    b4 = rt(SX >> 3, SY >> 3);
  const flat = new T.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0, 1),
    pass = new T.Scene(),
    card = new T.Mesh(quad);
  pass.add(card);
  card.frustumCulled = false;
  const fx = (frag, u, add) =>
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      transparent: !!add,
      blending: add ? T.CustomBlending : T.NoBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneFactor,
      uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])),
      vertexShader: "varying vec2 uv_; void main(){ uv_ = uv; gl_Position = vec4(position.xy * 2., 0., 1.); }",
      fragmentShader: "varying vec2 uv_; " + frag,
    });
  const adding = fx(
      "uniform sampler2D a; uniform float k; void main(){ gl_FragColor = texture2D(a, uv_) * k; }",
      { a: null, k: 1 },
      true,
    ),
    bright = fx(
      "uniform sampler2D a; uniform float t; void main(){ vec3 c = texture2D(a, uv_).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(t, t + .5, l), 1.); }",
      { a: null, t: 0.9 },
    );
  const blur = fx(
    "uniform sampler2D a; uniform vec2 d; void main(){ vec3 s = vec3(0.); float n = 0.; for (int i = -9; i <= 9; i++) { float w = exp(-float(i * i) / 32.); s += texture2D(a, uv_ + d * float(i)).rgb * w; n += w; } gl_FragColor = vec4(s / n, 1.); }",
    { a: null, d: new T.Vector2() },
  );
  const last = fx(
    `uniform sampler2D a, g1, g2, top; uniform float glow, dark, seed, fall; float r(vec2 v){ return fract(sin(dot(v, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
    void main(){ vec3 c = texture2D(a, uv_).rgb; c += (texture2D(g1, uv_).rgb * .75 + texture2D(g2, uv_).rgb * .95) * glow; vec2 v = uv_ - .5; c *= 1. - fall * smoothstep(.30, .95, length(v * vec2(1.15, 1.)) * 1.25); c = c / max(1., max(c.r, max(c.g, c.b)) * .0 + 1.); vec4 t = texture2D(top, uv_); c = min(c, 1.) * (1. - t.a) + t.rgb; c *= 1. - dark; c += (r(gl_FragCoord.xy) - .5) * .022 * (1. - dark); gl_FragColor = vec4(c, 1.); }`,
    { a: null, g1: null, g2: null, top: blank, glow: 1, dark: 0, seed: 0, fall: 0.35 },
  );
  const run = (m, to) => {
    card.material = m;
    gl.setRenderTarget(to);
    gl.render(pass, flat);
  };
  const start = () => {
    used = 0;
    order = 0;
    layer = behind;
    behind.clear();
    before.clear();
    shown.on = false;
    cam.position.set(0, 0, HOME);
    cam.rotation.set(0, 0, 0);
    cam.fov = (2 * Math.atan(H / 2 / UNIT / HOME) * 180) / Math.PI;
    cam.updateProjectionMatrix();
  };
  /** Draws a moment, `n` times within the time the shutter is open. `tell(i / n)` lays it out; `look`: glow, dark, fall. */
  function expose(n, tell, look) {
    let l;
    for (let i = 0; i < n; i++) {
      start();
      l = tell(i / n);
      gl.setRenderTarget(shot);
      gl.setClearColor(0, 1);
      gl.clear();
      gl.toneMapping = T.NoToneMapping;
      gl.render(behind, cam);
      if (shown.on) {
        gl.clearDepth();
        gl.toneMapping = T.ACESFilmicToneMapping;
        const m = gl.outputColorSpace;
        shot.texture.colorSpace = T.SRGBColorSpace;
        gl.render(metal, cam);
        shot.texture.colorSpace = T.NoColorSpace;
        gl.toneMapping = T.NoToneMapping;
      }
      gl.render(before, cam);
      if (i === 0) {
        gl.setRenderTarget(sum);
        gl.setClearColor(0, 0);
        gl.clear();
      }
      adding.uniforms.a.value = shot.texture;
      adding.uniforms.k.value = 1 / n;
      run(adding, sum);
    }
    bright.uniforms.a.value = sum.texture;
    bright.uniforms.t.value = l.from ?? 0.86;
    run(bright, b1);
    const go = (a, b, w, h, s) => {
      blur.uniforms.a.value = a.texture;
      blur.uniforms.d.value.set(s / w, 0);
      run(blur, b);
      blur.uniforms.a.value = b.texture;
      blur.uniforms.d.value.set(0, s / h);
      run(blur, a);
    };
    go(b1, b2, SX >> 2, SY >> 2, 1);
    blur.uniforms.a.value = b1.texture;
    blur.uniforms.d.value.set(0, 0);
    run(blur, b3);
    go(b3, b4, SX >> 3, SY >> 3, 1);
    go(b3, b4, SX >> 3, SY >> 3, 2.2);
    const u = last.uniforms;
    u.a.value = sum.texture;
    u.g1.value = b1.texture;
    u.g2.value = b3.texture;
    u.top.value = l.top ?? blank;
    u.glow.value = l.glow ?? 0.5;
    u.dark.value = l.dark ?? 0;
    u.fall.value = l.fall ?? 0.35;
    u.seed.value = l.seed ?? 0;
    run(last, null);
  }
  /** Where a point of the room falls on the screen, in pixels. */
  const seen = (v) => {
    cam.updateMatrixWorld();
    const q = new T.Vector3(...v).project(cam);
    return [(q.x * 0.5 + 0.5) * W, (0.5 - q.y * 0.5) * H];
  };
  return {
    gl,
    cam,
    put,
    slab,
    logo,
    forge,
    expose,
    seen,
    front: () => (layer = before),
    picture: (el) => {
      const t = new T.Texture(el);
      t.generateMipmaps = true;
      t.minFilter = T.LinearMipmapLinearFilter;
      t.magFilter = T.LinearFilter;
      t.anisotropy = 4;
      t.colorSpace = T.NoColorSpace;
      return t;
    },
    drawing: (el) => {
      const t = new T.Texture(el);
      t.generateMipmaps = false;
      t.minFilter = t.magFilter = T.LinearFilter;
      t.premultiplyAlpha = true;
      t.colorSpace = T.NoColorSpace;
      return t;
    },
    S,
  };
}
