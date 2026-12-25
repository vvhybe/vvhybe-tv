// The screen the director plays on: a moment of a cut, put on its layers. The films under it, live or their stills;
// the channel's own film, where the cut opens onto it; what is drawn over them; the words; and the mark on the air.
import type { Act } from "./break/acts";
import type { AirView } from "./air/Air";
import type { Look, Place } from "./cut/types";
import type { Cuts } from "./draw/cuts";
import type { Reel } from "./film/reel";
import type { Film } from "./schedule/types";
import type { WordsView } from "./words/Words";

export type Screen = {
  /** one moment of a cut, `t` on its own clock; null, and the film is alone on the screen */
  look(look: Look | null, t: number): void;
  /** the act whose words are written and whose name is made in metal; null, none */
  act(act: Pick<Act, "words" | "name"> | null): void;
  /** the mark and the film's name, `t` seconds after it came on */
  air(on: { film: Film; t: number; seen: number } | null): void;
  /** whether the screen is too small for a film at all */
  tooSmall(on: boolean): void;
  /** whether a cut is being drawn: what the frame rate is measured by */
  drawing(): boolean;
};

export type ScreenParts = {
  cuts: Cuts;
  reel: Reel;
  words: WordsView;
  air: AirView;
  tooSmall: HTMLElement;
  /** where the channel's own film plays */
  film: HTMLElement;
  /** for a television that can do no more: the film stays where it is, and what is over it moves */
  plain: boolean;
  scale(): number;
  now(): number;
};

const WHOLE: Place = { k: 1, x: 0, y: 0 };

export function createScreen({ cuts, reel, words, air, tooSmall, film, plain, scale, now }: ScreenParts): Screen {
  let on: Pick<Act, "words" | "name"> | null = null;
  let drawing = false;
  let placed = "";
  return {
    look(look, t) {
      drawing = !!look;
      cuts.draw(look, t);
      reel.show(look ? [look.picture, look.over].filter((p) => p !== undefined) : [], now());
      const { k, x, y } = (!plain && look?.film) || WHOLE;
      const place =
        k === 1 && !x && !y
          ? "none" // a film alone on the screen is left entirely to the browser
          : `translate(${(x * 1920).toFixed(1)}px,${(y * 1080).toFixed(1)}px) scale(${k.toFixed(4)})`;
      if (place !== placed) film.style.transform = placed = place;
      if (on) words.draw(t);
    },
    act(act) {
      if (act === on) return;
      on = act;
      words.set(act?.words ?? null);
      if (act?.name) cuts.name(act.name);
    },
    air: (a) => air.draw(a, scale()),
    tooSmall: (small) => void tooSmall.toggleAttribute("data-on", small),
    drawing: () => drawing,
  };
}
