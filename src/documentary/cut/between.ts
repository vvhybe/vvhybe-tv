// Between the trailers: what is next, and what comes after it. Eye after eye, each growing out of the pupil of the one
// before; in each, the pupil opens on the film it tells of, whose name and hour are said and written under it.
import { behind, gaze, rise } from "./curves";
import type { Film } from "../schedule/types";
import type { Creature } from "../eye/creatures";
import type { EyeLook, Look, RGB, Shot } from "./types";

/** How long one film is told of, at the least: what is left over is shared between them. */
export const CARD_S = 12;
export const cardsIn = (seconds: number) => Math.max(1, Math.floor(seconds / CARD_S));

const ORDER: Creature[] = ["human", "lion", "owl", "leopard", "hawk", "wolf", "cheetah"];
/** How wide a pupil has to open to show a film: about half its iris, whatever its own size. */
const OPEN: Record<Creature, number> = {
  human: 2.5,
  lion: 3,
  owl: 1.9,
  leopard: 2.2,
  hawk: 1.15,
  wolf: 1.75,
  cheetah: 3.2,
};
const RISE = 150; // the eye stands above the middle, the words under it
const LAMP: RGB = [1.08, 1, 0.88];

/** Each card's shot, on the clock of the piece: its film, seen in the pupil. */
export function cardShots(films: readonly Pick<Film, "video" | "glimpse" | "frame">[], seconds: number): Shot[] {
  const each = seconds / films.length;
  return films.map(({ video, glimpse, frame }, i) => ({
    video,
    at: glimpse,
    still: frame,
    from: i * each + 1.6,
    to: (i + 1) * each,
  }));
}

/** `first`: which creature it begins with, so that two of them in one break do not begin alike. */
export function between(shots: readonly Shot[], seconds: number, first: number, t: number): Look {
  const each = seconds / shots.length;
  const i = Math.min(Math.floor(t / each), shots.length - 1);
  const age = t - i * each;
  const left = seconds - t;
  const creature = (n: number) => ORDER[(first + n) % ORDER.length];
  const grown = rise(age, 0, 1.25);
  const near = 0.98 + 0.006 * age;
  const pupilOf = (of: Creature, open: number): number => 1 + (OPEN[of] - 1) * open + 0.02 * Math.sin(t * 1.9);
  const open = rise(age, 1.7, 3) * (1 - rise(age, each - 1.1, each - 0.15));
  const look = gaze(t * 0.5, 0.5);
  const now: EyeLook = { of: creature(i), near, look, pupil: pupilOf(creature(i), open), hole: open };
  const before: EyeLook | null = i ? { of: creature(i - 1), near: near + 0.07, look, pupil: 1 } : null;
  const shot = shots[i];
  const seen = shot && t >= shot.from && t < shot.to ? behind(now, 1) : null;
  return {
    picture: seen ? { shot, o: 1, ...seen, y: seen.y - RISE / 1080 } : undefined,
    eyes: {
      a: grown === 1 ? now : before,
      b: grown < 1 ? now : null,
      edge: 0.05 + 4.1 * grown ** 1.35,
      dusk: 1,
      lids: i ? 1 : rise(age, 0.1, 0.9),
      tone: LAMP,
      rise: RISE,
    },
    finish: { bars: 0, grain: 0.012, ca: 0, bloom: 0.12, vignette: 0.2, dark: 1 - rise(left, 0.05, 0.8) },
  };
}
