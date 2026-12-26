// What a film is given at the end, over whatever is under it: glow, light shafts, a streak where something strikes,
// grain, bars, and the dark. The picture under the canvas shows wherever the scene is a hole.

/** The light a name throws on the picture round it: a small soft copy of the name, laid into the scene. */
export const LAMP = `
 uniform sampler2D src; uniform float k;
void main(){ vec4 c = texture(src, vec2(uv.x, 1. - uv.y)); if (c.a < .004) discard; o = vec4(pow(c.rgb, vec3(2.2)) * k, c.a); }`;

export const DOWN = `
 uniform sampler2D src; uniform vec2 px; uniform float cut;
void main(){ vec4 a = vec4(0.); for (int i = 0; i < 4; i++) { vec2 d = vec2(i & 1, i >> 1) * 2. - 1.; vec4 s = texture(src, uv + d * px); s.rgb = min(s.rgb, vec3(24.)); a += s; } a *= .25;
  float l = max(a.r, max(a.g, a.b)); a.rgb *= cut > 0. ? smoothstep(cut * .5, cut * 1.6, l) : 1.; o = a; }`;

export const UP = `
 uniform sampler2D src, add; uniform vec2 px; uniform float k;
void main(){ vec3 c = vec3(0.); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += texture(src, uv + vec2(x, y) * px).rgb * float((2 - abs(x)) * (2 - abs(y))); o = vec4(c / 16. * k + texture(add, uv).rgb, 1.); }`;

export const RAYS = `
 uniform sampler2D src; uniform vec2 at; uniform float len;
float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ vec2 d = (at - uv) * len / 56.; vec2 p = uv + d * h2(gl_FragCoord.xy); vec3 c = vec3(0.); float w = 1.; for (int i = 0; i < 56; i++) { c += min(texture(src, p).rgb, vec3(6.)) * w; w *= .958; p += d; } o = vec4(c / 22., 1.); }`;

export const FINISH = `
uniform sampler2D scene, soft, bloom, wide, rays; uniform vec2 shake; uniform vec3 streakC, veil; uniform float by; uniform float ca, flash, streak, bars, grain, time, expo, rayK, bloomK, dark, vig, asp;
float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 aces(vec3 x){ return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
vec4 pick(vec2 p){ vec4 s = texture(scene, p); if (s.a > .03) s.rgb = mix(s.rgb, texture(soft, p).rgb, smoothstep(.03, .5, s.a)); return s; }
void main(){
  vec2 c = uv - .5, p = uv + shake; float r2 = dot(c * vec2(asp, 1.), c * vec2(asp, 1.));
  float k = ca * (.3 + r2); vec4 s = pick(p); s.r = pick(p + c * k).r; s.b = pick(p - c * k).b;
  float hole = clamp(-s.a, 0., 1.);
  vec3 x = s.rgb + texture(bloom, p).rgb * bloomK + texture(wide, vec2(p.x, p.y)).rgb * vec3(.35, .8, 1.) * bloomK * .5 + texture(rays, p).rgb * rayK;
  x += streakC * streak * (exp(-abs(c.y) * 95.) * exp(-c.x * c.x * 13.) * .55 + exp(-abs(c.y) * 17.) * exp(-c.x * c.x * 7.) * .26);
  x = aces(x * expo) + flash;
  float v = 1. - vig * smoothstep(.16, 1.05, r2);
  x = (x + hole * by * veil) * v * (1. - dark);
  float g = (h2(gl_FragCoord.xy + fract(time) * 91.7) - .5) * grain;
  x += g * (.35 + .65 * (1. - hole));
  float a = 1. - hole * (1. - by) * v * (1. - dark) * (1. - max(-g, 0.) * 1.4);
  float bar = step(abs(c.y), .5 - bars);
  o = vec4(max(x, 0.) * bar, mix(1., clamp(a, 0., 1.), bar));
}`;
