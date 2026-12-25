// The lines a cut writes. Each comes out of a blur and goes back into it, and grows a very little as it stands. For a
// television that can do no more, `plain`, they only fade.
import { memo, useEffect, useRef } from "react";
import { cx } from "../../lib/cx";
import { rise } from "../cut/curves";
import { STYLE, type Word } from "./styles";

export type WordsView = {
  /** the lines of the piece that is on; none, null */
  set(words: readonly Word[] | null): void;
  draw(t: number): void;
};

const COME_S = 0.5;
const GO_S = 0.28;

function createWords(root: HTMLElement, plain: boolean): WordsView {
  let lines: { word: Word; el: HTMLElement; seen: number }[] = [];
  return {
    set(words) {
      if (!words && !lines.length) return;
      lines = (words ?? []).map((word) => {
        const el = document.createElement("p");
        el.className = cx(
          "absolute leading-[1.35] opacity-0 will-change-[transform,opacity]",
          word.style === "veil" ? "inset-x-0" : "inset-x-40",
          STYLE[word.style],
        );
        if (typeof word.text === "string") el.textContent = word.text;
        return { word, el, seen: 0 };
      });
      root.replaceChildren(...lines.map((l) => l.el));
    },
    draw(t) {
      for (const line of lines) {
        const { word, el } = line;
        const seen = rise(t, word.from, word.from + COME_S) * (1 - rise(t, word.to - GO_S, word.to));
        if (!seen && !line.seen) continue;
        line.seen = seen;
        if (typeof word.text === "function") {
          const text = word.text(t);
          if (el.textContent !== text) el.textContent = text;
        }
        el.style.opacity = seen.toFixed(3);
        if (!plain) el.style.filter = seen < 0.99 ? `blur(${((1 - seen) * 9).toFixed(1)}px)` : "none";
        el.style.transform = `scale(${(0.97 + 0.012 * Math.min(6, t - word.from)).toFixed(4)})`;
      }
    },
  };
}

type Props = { plain: boolean; onView: (v: WordsView) => void };

export const Words = memo(function Words({ plain, onView }: Props) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => onView(createWords(root.current!, plain)), [plain, onView]);
  return (
    <div
      ref={root}
      data-words
      lang="ar"
      dir="rtl"
      className="pointer-events-none absolute inset-0 z-7 text-center font-film text-sand"
    />
  );
});
