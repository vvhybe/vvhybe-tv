// The iris as a landscape: a ring of fibres with height, lit from one side, that a camera can stand over. It is baked
// once into a texture, unrolled (across is the angle, up is the way out from the pupil), and then marched through.
// What is behind the pupil shows through it: a hole is written as a negative alpha, which the finish reads.
import { NOISE } from "./gl";

/** r height, g the drift of its colour, b its hollows. */
export const BAKE = `${NOISE}
void main(){
  float a = uv.x * 6.2831853, s = uv.y; vec2 d = vec2(cos(a), sin(a)), q = vec2(-d.y, d.x);
  float w = n3(vec3(d * 4., s * 2.2)) - .5, w2 = n3(vec3(d * 15., s * 5. + 7.)) - .5;
  vec2 e = d + q * (w * .13 + w2 * .035);
  float big = ridge(n3(vec3(e * 15., s * 1.5)));
  float mid = ridge(n3(vec3(e * 38. + 5., s * 2.6)));
  float fine = ridge(n3(vec3(e * 96., s * 4.)));
  float hair = ridge(n3(vec3(e * 210. + 3., s * 7.)));
  float h = big * .36 + mid * mid * .34 + fine * .2 + hair * .1;
  float z = .26 + .075 * (n3(vec3(d * 9., 2.)) - .5) + .03 * (n3(vec3(d * 31., 5.)) - .5); // the collarette
  h += .30 * exp(-pow((s - z) / .035, 2.)) * (.6 + .4 * mid);
  h -= .10 * smoothstep(z, z - .12, s);
  h -= .09 * exp(-pow((fract(s * 4.3 + .16 * w) - .5) / .06, 2.)) * smoothstep(.5, .62, s); // the folds it closes along
  float pit = smoothstep(.66, .86, n3(vec3(e * 13., s * 3.1 + 2.)) + (mid - .5) * .22) * smoothstep(z + .01, z + .10, s) * smoothstep(.80, .5, s);
  h = mix(h, h * .35, pit);
  o = vec4(clamp(h, 0., 1.4), n3(vec3(e * 6., s * 3. + 11.)), pit, 1.);
}`;

/** A small repeating weave, for when the camera is down among the fibres. */
export const WEAVE = `
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p, vec2 m){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h2(mod(i, m)), h2(mod(i + vec2(1,0), m)), f.x), mix(h2(mod(i + vec2(0,1), m)), h2(mod(i + 1., m)), f.x), f.y); }
void main(){
  vec2 p = uv; p.x += .05 * (n2(p * vec2(3., 4.), vec2(3., 4.)) - .5);
  float a = 1. - abs(2. * n2(p * vec2(12., 3.), vec2(12., 3.)) - 1.), b = 1. - abs(2. * n2(p * vec2(34., 5.), vec2(34., 5.)) - 1.), c = n2(p * vec2(110., 26.), vec2(110., 26.));
  o = vec4(a * .5 + b * .34 + c * .16, c, 0., 1.);
}`;

export const LANDSCAPE = `${NOISE}
uniform sampler2D iris, weave, glintTex;
uniform vec3 ro, dir, up, cDeep, cMid, cTip, cRing, key;
uniform vec2 look;
uniform float fov, rp, R, light, core, portal, lid, glint, fog, focus, aperture, burst, time, asp, veil, sclera;
vec2 polar(vec2 p){ return vec2(atan(p.y, p.x) / 6.2831853, (length(p) - rp) / (R - rp)); }
float hgt(vec2 p, float lod){
  vec2 q = polar(p); float s = q.y;
  if (s < 0.) return -1.;
  float h = .074 * textureLod(iris, vec2(q.x, min(s, .998)), lod).r;
  h += .0085 * textureLod(weave, vec2(q.x * 26., s * 5.), max(lod - 1., 0.)).r * smoothstep(1., .9, s);
  h *= smoothstep(1.08, .9, s);
  h += .016 * exp(-pow(s / .022, 2.)) * (.7 + .3 * sin(q.x * 6.2831853 * 90.)); // the frill round the pupil
  h += .03 * smoothstep(.96, 1.12, s);
  return h;
}
void main(){
  vec2 q = uv * 2. - 1.; q.x *= asp;
  vec3 f = normalize(dir), rt = normalize(cross(f, up)), u = cross(rt, f);
  vec3 rd = normalize(f + (rt * q.x + u * q.y) * tan(fov * .5));
  vec3 o0 = ro - vec3(look, 0.);
  float px = tan(fov * .5) / 540.;
  vec3 col = vec3(0.); float hole = 0., dist = 9., coc = 1.;
  float top = .125, t = 0.;
  bool can = true;
  if (o0.z > top) { if (rd.z > -1e-4) can = false; else t = (top - o0.z) / rd.z; }
  float hit = -1.;
  if (can) {
    float prev = t;
    for (int i = 0; i < 110; i++) {
      vec3 p = o0 + rd * t;
      float r = length(p.xy), lod = clamp(log2(max(t * px * 652. / max(r, .1), 1e-3)), 0., 7.);
      if (r < rp && p.z < 0.) { hit = 2.; break; }
      if (p.z > .3 || t > 5.) break;
      float dz = p.z - hgt(p.xy, lod);
      if (dz < .0004 * (1. + t * 3.) && r >= rp) { hit = 1.; break; }
      prev = t; t += clamp(dz * .5, .0009 * (1. + t * 7.), .12);
    }
    if (hit == 1.) { float a = prev, b = t; for (int i = 0; i < 6; i++) { float m = .5 * (a + b); vec3 p = o0 + rd * m; if (p.z < hgt(p.xy, 0.)) b = m; else a = m; } t = b; }
  }
  vec3 p = o0 + rd * t; float r = length(p.xy); vec2 pc = polar(p.xy); float s = pc.y;
  if (hit == 1.) {
    dist = t;
    float lod = clamp(log2(max(t * px * 652. / max(r, .1), 1e-3)), 0., 7.), e = max(.0011, t * px * 1.3);
    vec3 n = normalize(vec3(hgt(p.xy - vec2(e, 0.), lod) - hgt(p.xy + vec2(e, 0.), lod), hgt(p.xy - vec2(0., e), lod) - hgt(p.xy + vec2(0., e), lod), 2. * e));
    vec4 m = textureLod(iris, vec2(pc.x, min(s, .998)), lod); float wv = textureLod(weave, vec2(pc.x * 26., s * 5.), lod).r;
    float hh = m.r, cav = smoothstep(-.30, .24, hh - textureLod(iris, vec2(pc.x, min(s, .998)), 5.5).r);
    vec3 c = mix(cDeep, cMid, smoothstep(.12, .68, hh)); c = mix(c, cTip, smoothstep(.70, 1.12, hh) * .55);
    float ring = exp(-pow((s - .16) / .13, 2.)) * (.55 + .45 * smoothstep(.3, .7, m.g));
    c = mix(c, cRing * (.25 + 1.1 * hh), clamp(ring, 0., 1.) * .92);
    c *= .8 + .4 * wv; c *= mix(1., .16, m.b * .8);
    c *= smoothstep(1.03, .74, s) * .93 + .07;
    float lids = 1.;
    vec3 K = normalize(key); float ndl = max(dot(n, K), 0.);
    vec3 v = -rd; vec3 H = normalize(K + v);
    vec3 lit = c * (ndl * 1.45 + .05) * (.10 + .90 * cav * cav);
    lit += vec3(.75, .92, 1.) * pow(max(dot(n, H), 0.), 70.) * .30 * cav * smoothstep(1.02, .9, s);
    vec3 toC = normalize(vec3(-p.xy, .10)); // what light there is in the pupil spills up the slopes round it
    float near = 1. / (1. + 16. * pow(max(r - rp, 0.), 2.));
    lit += (c * .8 + cMid * .25) * max(dot(n, toC), 0.) * core * near * 2.2;
    lit += c * c * cav * .22;
    float drop = hgt(p.xy, lod) - p.z; if (drop > .006 && s < .05) { float folds = .5 + .5 * sin(pc.x * 6.2831853 * 90.); lit = (cMid * .5 + cRing * .12) * (.25 + .75 * folds) * exp(-drop * 34.) * (.35 + core * .5); } // and a little comes from inside the tissue
    vec3 white = vec3(.115, .125, .14) * (.25 + .75 * ndl) * smoothstep(2.3, .95, r);
    vec2 vq = p.xy * 3.4 + vec2(n3(vec3(p.xy * 6., 1.)), n3(vec3(p.xy * 6., 9.))) * .9; white *= 1. - .5 * pow(ridge(n3(vec3(vq, 3.))), 26.) * vec3(.1, 1., 1.);
    lit = mix(lit, white * sclera, smoothstep(.99, 1.1, s));
    col = lit * light;
    col *= exp(-dist * fog);
  } else if (hit == 2.) {
    dist = t; hole = portal;
    float rim = smoothstep(rp * .80, rp, r);
    col = cMid * rim * rim * .10 * light * (1. + core * 2.);
    col += (cTip * .9 + cMid) * burst * (exp(-r * r * 26.) * 1.7 + exp(-r * 4.2) * .20);
    hole *= 1. - .55 * rim;
  }
  // lids and the window's light on the wet of it, on a plane just above
  if (rd.z < -.25) {
    vec2 c = (o0 + rd * ((.2 - o0.z) / rd.z)).xy + look * .8;
    float b = c.x * c.x, hi = mix(-.10, 1.30, lid) - b * mix(.0, .26, clamp(lid, 0., 1.)), lo = mix(-.10, -1.24, lid) + b * mix(0., .20, clamp(lid, 0., 1.));
    float m = smoothstep(hi + .015, hi - .34, c.y) * smoothstep(lo - .015, lo + .10, c.y);
    col *= m; hole = max(hole * m, 0.);
    vec2 g = (c - vec2(.33, .37)) / .20; g *= 1. + .18 * dot(g, g);
    if (abs(g.x) < 1. && abs(g.y) < 1.) col += texture(glintTex, vec2(g.x, -g.y) * .5 + .5).r * vec3(.80, .93, 1.) * glint * m;
  }
  coc = clamp(abs(dist - focus) / max(focus, .02) * aperture, 0., 1.);
  col *= veil; hole = 1. - (1. - hole) * veil;
  o = hole > .001 ? vec4(col * (1. - hole), -hole) : vec4(col, coc);
}`;
