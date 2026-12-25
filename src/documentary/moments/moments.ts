// The channel's moments, to be looked at without waiting for a film to end: its opening, a trailer of each tone, what is
// next, a film as it begins, a whole break; and every film's trailer. Each is a stretch of the running order still to
// come, so what plays is the channel itself, at that second.
import { planBreak, type Piece } from "../break/plan";
import type { Clock } from "../../clock/clock";
import type { Frame } from "../../player/posters";
import { TRAILERS } from "../content/trailers";
import { MOMENTS } from "../content/words";
import { TOLD_OF } from "../director";
import type { Programme } from "../schedule/programme";
import type { Showing } from "../schedule/types";

export type Moment = {
  id: string;
  title: string;
  /** what it is, or whose */
  about: string;
  /** what stands for it: a film's frame, or, where there is none, the eye */
  picture: { video: string; frame: Frame } | null;
  /** in ms of channel time */
  from: number;
  to: number;
};

/** A whole break begins with this much of the film before it, and ends with this much of the one after. */
const BEFORE_MS = 14_000;
/** A film's name has come and gone by then. */
const AFTER_MS = 16_000;
/** How far ahead every trailer is looked for. */
const FAR = 400;

type Break = { showing: Showing; next: Showing; pieces: Piece[] };

function* breaksOf(programme: Programme, now: number): Generator<Break> {
  let showing = programme.at(now);
  for (let i = 0; i < FAR; i++) {
    const after = programme.after(showing.start, TOLD_OF);
    const pieces = planBreak(showing.ends, showing.until, after);
    if (showing.ends - BEFORE_MS > now) yield { showing, next: after[0], pieces };
    showing = after[0];
  }
}

const pictureOf = (piece: Piece) =>
  piece.kind === "trailer"
    ? { video: piece.trailer.video, frame: piece.trailer.stills?.[0] ?? piece.of.film.frame }
    : piece.kind === "between"
      ? { video: piece.films[0].film.video, frame: piece.films[0].film.frame }
      : null;

export function momentsOf(programme: Programme, now: number): { kinds: Moment[]; trailers: Moment[] } {
  const waited = new Set(TRAILERS.map((t) => t.video));
  const trailers: Moment[] = [];
  let whole: Break | null = null;
  for (const b of breaksOf(programme, now)) {
    const told = b.pieces.filter((p) => p.kind === "trailer");
    // one of each tone, to see the most in one break
    if (!whole && new Set(told.map((p) => p.trailer.tone)).size === 2) whole = b;
    for (const p of told) {
      if (!waited.delete(p.trailer.video)) continue;
      const { title, from } = p.of.film;
      trailers.push({ id: p.trailer.video, title, about: from, picture: pictureOf(p), from: p.from, to: p.to });
    }
    if (whole && !waited.size) break;
  }
  if (!whole) return { kinds: [], trailers };

  const { showing, next, pieces } = whole;
  const film = { video: next.film.video, frame: next.film.frame };
  const kind = (id: keyof typeof MOMENTS.kinds, span: Pick<Moment, "from" | "to" | "picture">): Moment => ({
    id,
    ...MOMENTS.kinds[id],
    ...span,
  });
  const piece = (is: (p: Piece) => boolean) => {
    const p = pieces.find(is)!;
    return { from: p.from, to: p.to, picture: pictureOf(p) };
  };
  const tone = (t: string) => piece((p) => p.kind === "trailer" && p.trailer.tone === t);
  return {
    kinds: [
      kind("break", {
        from: showing.ends - BEFORE_MS,
        to: next.start + AFTER_MS,
        picture: { video: showing.film.video, frame: showing.film.frame },
      }),
      kind(
        "opening",
        piece((p) => p.kind === "opening"),
      ),
      kind("hard", tone("hard")),
      kind("quiet", tone("quiet")),
      kind(
        "next",
        piece((p) => p.kind === "between"),
      ),
      kind("now", { from: next.start - 1000, to: next.start + AFTER_MS, picture: film }),
    ],
    trailers,
  };
}

/** The channel's clock, as it stands at `from` when it is first asked, and runs on from there. */
export function runFrom(from: number, perf: () => number = () => performance.now()) {
  let born: number | null = null;
  const clock: Clock = { ready: true, sync: async () => {}, now: () => from + perf() - (born ??= perf()) };
  return { clock, reached: (at: number) => born !== null && clock.now() >= at };
}

export const COLUMNS = 6;
const STEP: Record<string, number> = { ArrowLeft: 1, ArrowRight: -1, ArrowDown: COLUMNS, ArrowUp: -COLUMNS };

/** Where an arrow goes from one of them, right to left and row under row; null for any other key. */
export function stepTo(key: string, at: number, count: number): number | null {
  const step = STEP[key];
  if (!step) return null;
  const to = at + step;
  if (to < 0) return at;
  return Math.min(to, count - 1);
}
