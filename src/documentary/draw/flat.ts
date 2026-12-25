// The cuts drawn flat, for a television without WebGL or too slow for it: one still of the eye with its pupil cut out,
// a film's name in a gold drawn by the style sheet, the bars and the dark. The same looks, at the same seconds.
import { clamp01 } from "../../lib/motion";
import { IRIS } from "../eye/creatures";
import type { EyeLook, EyesLook, SolidLook } from "../cut/types";
import type { Cuts } from "./cuts";

export type FlatView = {
  eye: HTMLElement;
  /** what fills its pupil until it opens */
  pupil: HTMLElement;
  title: HTMLElement;
  mark: Element & ElementCSSInlineStyle;
  bars: readonly HTMLElement[];
  dark: HTMLElement;
};

/** How close the eye in the still is. */
const STILL_NEAR = 1.12;
/** How far a name, and the mark, stands from the camera when it is drawn at its own size. */
const TITLE_FAR = 3.15;
const MARK_FAR = 5.1;
/** How large a name is written, and smaller only where it would not go on one line. */
const TITLE_PX = 210;

const fade = (el: ElementCSSInlineStyle, o: number) => {
  el.style.visibility = o > 0.002 ? "visible" : "hidden";
  el.style.opacity = o.toFixed(3);
};

/** One still for every creature: where one grows out of another, it blinks instead. */
function moment(look: EyesLook): { eye: EyeLook; open: number } | null {
  const eye = look.a ?? look.b;
  if (!eye) return null;
  const open = (look.o ?? 1) * (look.lids ?? 1);
  if (!look.b) return { eye, open };
  const grown = clamp01(((look.edge ?? 0) - 0.05) / 4.1) ** 0.74;
  return look.a
    ? { eye: grown < 0.5 ? look.a : look.b, open: open * Math.abs(1 - 2 * grown) }
    : { eye, open: open * grown };
}

export function createFlat(v: FlatView): Cuts {
  function drawEye(look: EyesLook | undefined) {
    const m = look && moment(look);
    fade(v.eye, m ? m.open * clamp01(12 - m.eye.near) : 0);
    if (!m) return;
    const { near, pan = [0, 0], hole = 0, look: at = [0, 0] } = m.eye;
    const off = IRIS * near;
    const [x, y] = [off * (at[0] - pan[0]), off * (at[1] - pan[1]) - (look.rise ?? 0)];
    v.eye.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(near / STILL_NEAR).toFixed(4)})`;
    v.pupil.style.opacity = (1 - hole).toFixed(3);
  }

  function drawSolid(look: SolidLook | undefined) {
    const seen = look ? clamp01((look.seen ?? 1) * look.lit * 1.5) : 0;
    const title = look?.of === "title";
    fade(v.title, title ? seen : 0);
    fade(v.mark, look && !title ? seen : 0);
    if (!look) return;
    const k = (title ? TITLE_FAR : MARK_FAR) / look.far;
    (title ? v.title : v.mark).style.transform = `scale(${k.toFixed(4)})`;
  }

  return {
    name({ text, weight }) {
      const { title } = v;
      title.textContent = text;
      Object.assign(title.style, { fontWeight: String(weight), fontSize: `${TITLE_PX}px` });
      const over = title.scrollWidth / title.clientWidth;
      if (over > 1) title.style.fontSize = `${Math.floor(TITLE_PX / over)}px`;
    },
    draw(look, t) {
      void t;
      drawEye(look?.eyes);
      drawSolid(look?.solid);
      fade(v.dark, look?.finish.dark ?? 0);
      const bars = look ? (look.finish.bars ?? 0.128) * 1080 : 0;
      v.bars.forEach((bar, i) => {
        bar.style.visibility = bars ? "visible" : "hidden";
        bar.style.transform = `translateY(${(i ? 1 : -1) * (140 - bars)}px)`;
      });
    },
    lighten: () => false,
    dispose() {},
  };
}
