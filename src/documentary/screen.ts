// The screen the director plays on: a moment of a cut, put on its layers. The films under it, live or their stills, some in
// plates; the lens, over the channel's own film; what is drawn over them; the words; and the mark on the air.
import type { Act } from "./break/acts";
import type { AirView } from "./air/Air";
import type { Look } from "./cut/types";
import type { Cuts } from "./draw/cuts";
import type { Reel } from "./film/reel";
import { drawLens, type LensView } from "./lens/lens";
import type { PlatesView } from "./plate/Plates";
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
  plates: PlatesView;
  lens: LensView;
  scale(): number;
  now(): number;
};

export function createScreen({ cuts, reel, plates, lens, words, air, tooSmall, scale, now }: ScreenParts): Screen {
  let on: Pick<Act, "words" | "name"> | null = null;
  let drawing = false;
  return {
    look(look, t) {
      drawing = !!look;
      cuts.draw(look, t);
      const pictures = look?.pictures ?? [];
      reel.show(pictures, now(), look?.room);
      plates.draw(pictures);
      drawLens(lens, look?.lens);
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
