// The cuts drawn flat, for a television without WebGL or too slow for it: a film's name in a gold drawn by the style
// sheet, the bars and the dark. The same looks, at the same seconds.
import { clamp01 } from "../../lib/motion";
import type { SolidLook } from "../cut/types";
import type { Cuts } from "./cuts";

export type FlatView = {
  title: HTMLElement;
  bars: readonly HTMLElement[];
  dark: HTMLElement;
};

/** How far a name stands from the camera when it is drawn at its own size. */
const TITLE_FAR = 3.15;
/** How large a name is written, and smaller only where it would not go on one line. */
const TITLE_PX = 210;

const fade = (el: ElementCSSInlineStyle, o: number) => {
  el.style.visibility = o > 0.002 ? "visible" : "hidden";
  el.style.opacity = o.toFixed(3);
};

export function createFlat(v: FlatView): Cuts {
  function drawSolid(look: SolidLook | undefined) {
    const seen = look ? clamp01((look.seen ?? 1) * look.lit * 1.5) : 0;
    fade(v.title, seen);
    if (look) v.title.style.transform = `scale(${(TITLE_FAR / look.far).toFixed(4)})`;
  }

  return {
    name({ text, weight }) {
      const { title } = v;
      title.textContent = text;
      Object.assign(title.style, { fontWeight: String(weight), fontSize: `${TITLE_PX}px` });
      const over = title.scrollWidth / title.clientWidth;
      if (over > 1) title.style.fontSize = `${Math.floor(TITLE_PX / over)}px`;
    },
    draw(look) {
      drawSolid(look?.solid);
      const { dark = 0, by = 0 } = look?.finish ?? {};
      fade(v.dark, 1 - (1 - dark) * (1 - by)); // of a film's grade, only its darkness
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
