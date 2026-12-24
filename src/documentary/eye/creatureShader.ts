// A photographed eye, alive: its pupil opens and closes and its fibres are drawn after it, it turns a little under its
// lids, the camera comes closer or leans low over it; and the next one grows out of its pupil, along the fibres.
import { IRIS } from "./creatures";

export const CREATURE = `
const float IRIS = ${IRIS}.;
struct Eye { vec4 at; vec4 p; vec4 cs; vec4 how; vec2 look; float side; }; // at: middle, and texture per iris; p: the pupil; cs: turn, and what it goes towards; how: closer, pupil now, light, hole
uniform sampler2D ta, tb; uniform Eye a, b; uniform float edge, rush, dusk, lids, tilt; uniform vec3 tone; uniform bool bare;
vec4 eye(sampler2D t, Eye e, vec2 v){
  v = v / e.how.x + e.cs.zw; float r = length(v); v -= e.look * (1. - smoothstep(.75, 1.5, r)); r = length(v);
  vec2 w = v - e.p.xy; float rho = length(w / e.p.zw), now = e.how.y, k = 1.; // the pupil as it is now, and the fibres drawn after it
  if (rho < now) k = 1. / now; else if (r < 1.) { float far = rho / max(r, .001); k = (1. + (rho - now) / max(far - now, .001) * (far - 1.)) / rho; }
  vec2 q = e.p.xy + w * k; q = mat2(e.cs.x, e.cs.y, -e.cs.y, e.cs.x) * q;
  vec2 z = e.at.xy + q * e.at.zw, d = min(z, 1. - z); // towards the photograph's edge the light goes
  vec3 c = pow(texture(t, z).rgb, vec3(2.2)) * e.how.z * smoothstep(-.005, .075, d.y) * smoothstep(-.005, e.side, d.x);
  float in1 = 1. - smoothstep(now * .86, now * 1.03, rho);
  return vec4(c, 1. - e.how.w * in1);
}
float h(float n){ return fract(sin(n * 91.7) * 43758.5); }
void main(){
  vec2 v = vec2(uv.x * 1920. - 960., 540. - uv.y * 1080.) / IRIS; vec4 c = vec4(0.); float n = clamp(ceil(rush * 40.), 1., 8.), // only as many looks as the speed needs
    d = fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5);
  for (float i = 0.; i < n; i++) { vec2 u = v * (1. - rush * (i + d) / n); u = vec2(u.x, u.y - tilt * .5) / max(1. + tilt * u.y, .12); // leaning: low over it, the far side goes to the horizon
     float r = length(u), m = 0.;
    if (edge > 0.) { float g = atan(u.y, u.x) * 28.65, j = floor(g), f = mix(h(j), h(j + 1.), smoothstep(0., 1., fract(g))) * .5 + h(floor(g * 3.)) * .12; m = 1. - smoothstep(edge - .55, edge + .1, r + f * .4 * min(edge, 1.)); } // the next one grows out of the pupil, along the fibres
    vec4 x = m < 1. && !bare ? eye(ta, a, u) : vec4(0.), y = m > 0. ? eye(tb, b, u) : vec4(0.); c += mix(x, y, m); }
  c /= n; float r = length(v * vec2(.92, 1.));
  c.rgb *= mix(1., mix(1., .03, smoothstep(1.0, 2.9, r)), dusk); // the light is on the eye
  c.rgb *= 1. - smoothstep(-.12, .1, abs(v.y + .06 * v.x * v.x * (1. - lids)) - lids * 1.5 * cos(clamp(v.x * .62, -1.57, 1.57)) - 5. * lids * lids * lids * lids); // asleep, and waking
  float l = dot(c.rgb, vec3(.2126, .7152, .0722)); c.rgb = mix(vec3(l), c.rgb, 1.08) * tone; c.rgb = c.rgb * (1. + c.rgb * .25) / (1. + c.rgb * .42); c.rgb = pow(c.rgb, vec3(.4545)); c.rgb = mix(c.rgb, c.rgb * c.rgb * (3. - 2. * c.rgb), .35);
  o = vec4(c.rgb * c.a + max(c.rgb - .45, 0.) * (1. - c.a), c.a);
}`;
