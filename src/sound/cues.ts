// Where each sound falls, in seconds from the start of a break or an ident, and how loud. Every sound is a
// recording from a free library (public/sfx/CREDITS.md); nothing is made by the code.
import { BK, CARD, CARD_KEYS, WRITE } from "../break/timeline";
import { span } from "../lib/motion";
import type { Ident } from "../schedule/types";
import { DROP, IDENT_WORD } from "../stage/identTimes";
import { BEAT } from "./music";

export type Sfx = "click" | "open" | "close" | "land" | "write" | "star" | "logo";
export type Cue = { t: number; sfx: Sfx; k: number };

/** The effects, by role; a role without a recording stays silent. */
export const SFX: Record<Sfx, string | null> = {
  click: "/sfx/pen-click.wav", // a ballpoint's click: the screen switching off and back on
  open: "/sfx/map-open.wav", // the mark opening round a show: paper unfolding, its snap 0.75 s in
  close: "/sfx/whoosh-close.wav", // a frame folding back into the mark
  land: "/sfx/book-land.wav", // the mark landing on the floor
  write: "/sfx/pen-write.wav", // ballpoint on paper, while a name is written
  star: "/sfx/chimes-star.wav", // his star being drawn
  logo: "/sfx/xylophone-logo.wav", // the sonic logo
};

const WHOOSH_PEAK = 0.27; // seconds into whoosh-close.wav
const LOGO_NOTE = 1.89; // the xylophone's last note, seconds into its file, lands on the ident's word

/** The break's 22 cues, levels measured against the music at 0.3: the first landing stands out of the quiet intro,
 * the landings after each frame sit under the full section. */
export function breakCues(): Cue[] {
  const cues: Cue[] = [
    { t: BK.off, sfx: "click", k: 0.8 },
    { t: BK.off + 0.84 * BK.first - WHOOSH_PEAK, sfx: "close", k: 0.4 }, // peaks as the corners gather
    { t: BK.land, sfx: "land", k: 0.7 },
    ...CARD_KEYS.flatMap((key): Cue[] => [
      { t: CARD[key].open, sfx: "open", k: 0.6 },
      { t: WRITE[key][0], sfx: "write", k: 0.45 },
      { t: CARD[key].close + 0.29, sfx: "close", k: 0.4 },
      { t: CARD[key].close + 0.9, sfx: "land", k: 0.6 },
    ]),
    { t: BK.star[0], sfx: "star", k: 0.7 },
    { t: BK.home, sfx: "open", k: 0.6 },
    { t: BK.on, sfx: "click", k: 0.8 },
  ];
  return cues.sort((a, b) => a.t - b.t);
}

/** Each ident ends on the sonic logo; the drop lands three times first, quieter each bounce. */
export function identCues(name: Ident): Cue[] {
  const lands: Cue[] =
    name === "drop" ? DROP.hits.slice(0, 3).map((t, i): Cue => ({ t, sfx: "land", k: 0.8 / (i + 1) })) : [];
  const logo: Cue = { t: IDENT_WORD[name] - LOGO_NOTE, sfx: "logo", k: 0.8 };
  return [...lands, logo].sort((a, b) => a.t - b.t);
}

const LEVEL = 0.3;
const UNDER = 0.06; // under a show's own five seconds
/** The music's level at t into the break: up over the first second, dipped under each show, gone before the
 * show comes back. */
export const musicLevelAt = (t: number, under: boolean) =>
  (under ? UNDER : LEVEL) * span(t, 0, 1) * (1 - span(t, BK.home - BEAT, BK.on));
