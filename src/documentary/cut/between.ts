// Between the trailers: what is next, and what comes after it. Each film plays in a plate, the window of the mark's bowls;
// the plates stand side by side, the one to come waiting on the left, where an Arabic reader goes on to, and move along
// one place when it is told of. Its name and hour are said and written under it.
import type { Film } from "../schedule/types";
import { rise } from "./curves";
import type { Look, Picture, Shot } from "./types";

/** How long one film is told of, at the least: what is left over is shared between them. */
export const CARD_S = 12;
export const cardsIn = (seconds: number) => Math.max(1, Math.floor(seconds / CARD_S));

/** The plate that is told of: its size, how far above the middle it stands, and from one to the next, in parts of the
 *  screen. */
const SIZE = 0.56;
const RISE = 0.168;
const STEP = 0.6;
/** One that has been told of goes faster, to be off the screen by then. */
const AWAY = 0.86;
/** How far in the shade the one that waits is. */
const WAITING = 0.7;
/** How far the room behind them goes by, in pixels, as they move along one place. */
const ROOM = 26;
/** They begin to move this long before a film's time, and have come to rest this long after it. */
const GO_S = 0.35;
const REST_S = 1.05;

/** Each card's shot, on the clock of the piece: its film, for as long as it is told of. */
export function cardShots(films: readonly Pick<Film, "video" | "glimpse" | "frame">[], seconds: number): Shot[] {
  const each = seconds / films.length;
  return films.map(({ video, glimpse, frame }, i) => ({
    video,
    at: glimpse,
    still: frame,
    from: Math.max(0.1, i * each - GO_S),
    to: Math.min(seconds, (i + 1) * each + REST_S),
  }));
}

export function between(shots: readonly Shot[], seconds: number, t: number): Look {
  const each = seconds / shots.length;
  // how many places the plates have moved along; the first comes in from the left as the others will
  const at = shots.reduce((sum, _, i) => sum + (i ? rise(t, i * each - GO_S, i * each + REST_S) : rise(t, 0, 1.3)), -1);
  const pictures = shots.flatMap((shot, i): Picture[] => {
    const to = i - at; // how many places it still has to go
    if (to <= -1 || to >= 2) return [];
    const near = 1 - Math.min(1, Math.abs(to));
    const k = SIZE * (0.95 + 0.05 * near) + 0.0008 * (t - i * each) * near;
    const x = -to * (to < 0 ? AWAY : STEP);
    return [{ shot, o: 1, k, x, y: -RISE, plate: { shade: WAITING * (1 - near) } }];
  });
  return {
    pictures,
    room: ROOM * (at - (shots.length - 1) / 2), // far behind them, it moves less
    finish: {
      bars: 0,
      grain: 0.012,
      ca: 0,
      bloom: 0,
      vignette: 0.2,
      dark: 1 - rise(t, 0, 0.7) + rise(t, seconds - 0.8, seconds - 0.05),
    },
  };
}
