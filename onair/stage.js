// Draws any moment of any piece: frame("opening", 4.2). Every place is first put at its right second, then the moment is exposed.
import "@fontsource-variable/alexandria";
import { PLACES } from "./film.js";
import { W, H } from "./shape.js";
import { room } from "./world.js";
import * as opening from "./opening.js";
import * as ident from "./ident.js";
import * as bumper from "./bumper.js";
const ask = new URLSearchParams(location.search),
  canvas = document.querySelector("#film"),
  S = +(ask.get("s") ?? 1);
canvas.width = W * S;
canvas.height = H * S;
const R = room(canvas),
  sheet = (k = 1) => {
    const c = Object.assign(document.createElement("canvas"), { width: W * k, height: H * k }),
      x = c.getContext("2d");
    x.scale(k, k);
    x.tex = R.drawing(c);
    return x;
  },
  top = sheet(),
  mid = sheet();
const FPS = { camels: 24, ruin: 23.976, telescope: 25, clay: 23.976, earth: 30 },
  videos = {},
  V = {},
  last = {};
for (const k of Object.keys(PLACES)) {
  videos[k] = Object.assign(document.createElement("video"), {
    src: `material/clips/${k}.mp4`,
    muted: true,
    preload: "auto",
    width: 1920,
    height: 1080,
  });
  V[k] = R.picture(videos[k]);
}
// the two domes under the stars, drawn once: they stand still while the sky turns
{
  const c = Object.assign(document.createElement("canvas"), { width: 960, height: 540 }),
    x = c.getContext("2d");
  x.fillStyle = "#000";
  x.fillRect(0, 0, 960, 540);
  x.fillStyle = "#fff";
  x.filter = "blur(1.2px)";
  for (const p of DOMES()) {
    x.beginPath();
    p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
    x.closePath();
    x.fill();
  }
  V.telescopeMask = R.drawing(c);
  V.telescopeMask.needsUpdate = true;
}
function DOMES() {
  return [
    [
      [-10, 60],
      [60, 66],
      [120, 82],
      [170, 104],
      [215, 136],
      [245, 176],
      [262, 222],
      [268, 262],
      [262, 330],
      [246, 384],
      [214, 430],
      [196, 492],
      [-10, 492],
    ],
    [
      [404, 356],
      [450, 352],
      [452, 322],
      [470, 314],
      [540, 314],
      [566, 322],
      [580, 342],
      [584, 372],
      [584, 440],
      [576, 462],
      [576, 492],
      [420, 492],
      [420, 446],
      [404, 442],
    ],
    [
      [-10, 486],
      [850, 486],
      [852, 460],
      [960, 452],
      [960, 550],
      [-10, 550],
    ],
  ];
}
const cue = (k, to) =>
  new Promise((ok, no) => {
    const v = videos[k],
      f = FPS[k],
      n = Math.min(Math.floor(Math.max(0, to) * f + 1e-4), Math.floor((v.duration || 9) * f) - 2);
    if (last[k] === n) return ok();
    last[k] = n;
    const done = () => {
      V[k].needsUpdate = true;
      ok();
    };
    v.onerror = () => no(new Error(v.src));
    v.onseeked = () => (v.readyState >= 2 ? done() : (v.oncanplay = done));
    v.currentTime = (n + 0.5) / f;
  });
const pieces = { opening: { end: opening.end, needs: opening.needs, lay: (t) => opening.lay(R, V, top, t) } };
for (const w of ["desert", "ruin", "sky", "earth"])
  pieces[w] = { end: ident.end, needs: (t) => ident.needs(w, t), lay: (t) => ident.lay(w, R, V, top, mid, t) };
for (const w of ["leave", "enter"])
  pieces[w] = { end: bumper.end, needs: (t) => bumper.needs(w, t), lay: (t) => bumper.lay(w, R, V, top, t) };
window.pieces = Object.fromEntries(Object.entries(pieces).map(([k, p]) => [k, p.end]));
window.frame = async (name, t, n = 1, open = 1 / 120) => {
  const p = pieces[name];
  await Promise.all(Object.entries(p.needs(t)).map(([k, s]) => cue(k, s)));
  R.expose(n, (i) => {
    for (const x of [top, mid]) {
      x.save();
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, x.canvas.width, x.canvas.height);
      x.restore();
    }
    mid.used = false;
    const l = p.lay(t + i * open);
    if (mid.used) mid.tex.needsUpdate = true;
    top.tex.needsUpdate = true;
    return { ...l, top: top.tex };
  });
};
window.shoot = async (name, t, n, open, q = 0.95) => {
  await window.frame(name, t, n, open);
  const b = await new Promise((ok) => canvas.toBlob(ok, "image/jpeg", q)),
    u = new Uint8Array(await b.arrayBuffer());
  let s = "";
  for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
  return btoa(s);
};
await Promise.all([
  R.forge(),
  document.fonts.load(`500 60px "Alexandria Variable"`, "الطبيعة"),
  ...Object.values(videos).map((v) => new Promise((ok) => (v.readyState >= 2 ? ok() : (v.oncanplay = ok)))),
]);
window.ready = true;
