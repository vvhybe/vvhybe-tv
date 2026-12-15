// The scenes on screen: each view is filled and moved from here, by whoever drives the channel's time. Nothing
// here keeps time of its own. Text and pictures are only written when they change.
import { clamp01, ease, lerp, span } from "../lib/motion";
import { MARK_HALF } from "../mark/mark";
import { showPoster } from "../player/posters";
import type { Ident } from "../schedule/types";
import type { AsleepView } from "./Asleep";
import type { BandView } from "./Band";
import type { CreditsView } from "./EndCredits";
import type { IdentView } from "./IdentWord";
import { countOnes, type BandText, type CreditsCard } from "./scenes";
import { SNOW_H, SNOW_W } from "./Signal";
import type { SwitchOnView } from "./SwitchOn";

export const shown = (el: Element, on: boolean) => el.toggleAttribute("data-on", on);

const text = (el: Element, s: string) => {
  if (el.textContent !== s) el.textContent = s;
};
const picture = (img: HTMLImageElement, id: string) => {
  if (img.dataset.video !== id) {
    img.dataset.video = id;
    showPoster(img, id);
  }
};

// ---------------------------------------------------------------- the band

/** On air: the show's name over its line, the day and the clock. */
export function setBand(v: BandView, b: BandText) {
  text(v.name, b.name);
  text(v.line, b.line);
  text(v.day, b.day);
  text(v.time, b.time);
  shown(v.picture, false);
  shown(v.count, false);
}

/**
 * The last minute: «التالي: …» (its kick in ink), its picture, «الساعة …», and the strip, p of the way through.
 * With count false (a small screen's end credits), the strip stays off.
 */
export function setLastMinute(
  v: BandView,
  b: { name: string; line: string; picture: string },
  clock: Pick<BandText, "day" | "time">,
  p: number | null,
) {
  if (v.name.textContent !== b.name) {
    const i = b.name.indexOf(" ");
    const kick = document.createElement("span");
    kick.className = "text-ink-lit";
    kick.textContent = b.name.slice(0, i);
    v.name.replaceChildren(kick, b.name.slice(i));
  }
  text(v.line, b.line);
  text(v.day, clock.day);
  text(v.time, clock.time);
  picture(v.picture, b.picture);
  shown(v.picture, true);
  shown(v.count, p !== null);
  if (p !== null) setCount(v, p);
}

function setCount(v: BandView, p: number) {
  if (!v.count.dataset.n) {
    // as many bits as fit along the band's foot, measured once it is laid out
    v.zeros.textContent = "0".repeat(400);
    v.ones.textContent = "";
    if (!v.count.scrollWidth) return;
    v.count.dataset.n = String(Math.floor((v.count.clientWidth / v.count.scrollWidth) * 400));
  }
  const n = Number(v.count.dataset.n);
  const k = countOnes(n, p);
  if (v.ones.textContent!.length !== k || v.zeros.textContent!.length !== n - k) {
    v.ones.textContent = "1".repeat(k);
    v.zeros.textContent = "0".repeat(n - k);
  }
}

// ---------------------------------------------------------------- the end credits

export function setCredits(v: CreditsView, c: CreditsCard) {
  picture(v.picture, c.next.picture);
  text(v.name, c.next.name);
  text(v.line, c.next.line);
  c.then.forEach((x, i) => {
    picture(v.then[i].picture, x.picture);
    text(v.then[i].name, x.name);
    text(v.then[i].at, x.at);
  });
}

// ---------------------------------------------------------------- the signal

/** Static with a bright band rolling down through it, a new field each call. */
export function createSnow(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const noise = ctx.createImageData(SNOW_W, SNOW_H);
  let roll = 0;
  return {
    frame() {
      const d = noise.data;
      roll = (roll + 7) % SNOW_H;
      for (let y = 0; y < SNOW_H; y++) {
        const band = Math.abs(y - roll) < 9 ? 60 : 0;
        for (let x = 0; x < SNOW_W; x++) {
          const i = (y * SNOW_W + x) * 4;
          d[i] = d[i + 1] = d[i + 2] = Math.min(255, ((Math.random() * 200) | 0) + band);
          d[i + 3] = 255;
        }
      }
      ctx.putImageData(noise, 0, 0);
    },
  };
}

// ---------------------------------------------------------------- the idents

const lengths = new WeakMap<SVGPathElement, number>();
const lengthOf = (p: SVGPathElement) => {
  if (!lengths.has(p)) lengths.set(p, p.getTotalLength());
  return lengths.get(p)!;
};

/** One frame of an ident's overlay, from what the stage says of it: the draw's strokes, the word, the fade. */
export function applyIdent(v: IdentView, name: Ident, t: number, state: { word: boolean; out: boolean }) {
  v.paper.style.opacity = name === "draw" ? "1" : "0";
  if (name === "draw") {
    // the mark's four strokes, thin as a ballpoint's line, then swelling to the mark's own width
    const all = v.strokes.map(lengthOf);
    const drawn = all.reduce((a, b) => a + b, 0) * ease.inOut(span(t, 0.25, 2.3));
    let before = 0;
    v.strokes.forEach((p, i) => {
      p.style.strokeDasharray = `${all[i]} ${all[i]}`;
      p.style.strokeDashoffset = String(all[i] - clamp01((drawn - before) / all[i]) * all[i]);
      p.style.strokeWidth = String(lerp(16, MARK_HALF * 2, ease.inOut(span(t, 2.4, 3.1))));
      before += all[i];
    });
    // the paper leaves edge first; behind it the ink stands in silver
    v.paper.style.clipPath = `inset(0 ${(ease.inOut(span(t, 3.15, 3.85)) * 100).toFixed(2)}% 0 0)`;
  }
  shown(v.word, state.word);
  shown(v.fade, state.out);
}

// ---------------------------------------------------------------- switching on

/** How long the tube takes to come on and give way to the channel. */
export const TUBE_S = 1.3;

/**
 * Switched off (t null): the words ask for a key. Then, t seconds after it: a dot, a line, the white screen, and
 * the white giving way to the channel. Returns whether the switch-on is over.
 */
export function applySwitchOn(v: SwitchOnView, t: number | null): boolean {
  shown(v.root, t === null || t < TUBE_S);
  shown(v.words, t === null);
  shown(v.tube, t !== null && t < TUBE_S);
  if (t === null || t >= TUBE_S) return t !== null;
  const dot = ease.out3(span(t, 0, 0.12));
  const line = ease.inOut(span(t, 0.12, 0.42));
  const open = ease.inOut(span(t, 0.42, 0.72));
  Object.assign(v.beam.style, {
    width: `${lerp(14 * dot, 1920, line)}px`,
    height: `${lerp(lerp(14 * dot, 3, line), 1080, open)}px`,
    borderRadius: line > 0 ? "0" : "50%",
  });
  v.tube.style.backgroundColor = open < 1 ? "#000" : "transparent";
  v.tube.style.opacity = String(1 - ease.inOut(span(t, 0.72, TUBE_S)));
  return false;
}

// ---------------------------------------------------------------- asleep

export function setAsleep(v: AsleepView, words: string | null) {
  shown(v.root, words !== null);
  if (words !== null) text(v.words, words);
}
