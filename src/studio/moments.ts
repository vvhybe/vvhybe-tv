// The documentary channel's moments, to be looked at without waiting for a film to end: a whole break, a trailer of each tone, what is
// next, a film as it begins, each of the channel's own films; and every film's trailer. Each is a stretch of the running
// order still to come, so what plays is the channel itself, at that second.
import { planBreak, type Piece } from "../documentary/break/plan";
import type { Clock } from "../clock/clock";
import { smallFrameUrl } from "../player/posters";
import { TRAILERS } from "../documentary/content/trailers";
import { TOLD_OF } from "../documentary/director";
import type { Programme } from "../documentary/schedule/programme";
import type { Showing } from "../documentary/schedule/types";
import { SPOTS, stillUrl, type Spot } from "../documentary/spots/spots";
import { STUDIO } from "./words";

export type Moment = {
  id: string;
  title: string;
  /** what it is, or whose */
  about: string;
  /** the address of what stands for it */
  picture: string;
  /** in ms of channel time */
  from: number;
  to: number;
};

/** A whole break, and the way into one, begin with this much of the film before; a break ends with some of the next. */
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

const pictureOf = (piece: Piece) => {
  if (piece.kind === "spot") return stillUrl(piece.spot);
  if (piece.kind === "between") return frameOf(piece.films[0]);
  return smallFrameUrl(piece.trailer.video, piece.trailer.stills?.[0] ?? piece.of.film.frame);
};
const frameOf = ({ film }: Showing) => smallFrameUrl(film.video, film.frame);

export function momentsOf(programme: Programme, now: number): { kinds: Moment[]; trailers: Moment[] } {
  const waited = new Set(TRAILERS.map((t) => t.video));
  const spots = new Map<string, Piece>(); // the first of each still to come
  const trailers: Moment[] = [];
  let whole: Break | null = null;
  for (const b of breaksOf(programme, now)) {
    const told = b.pieces.filter((p) => p.kind === "trailer");
    // one of each tone, to see the most in one break; with two trailers in it, it begins with the way out of a film
    if (!whole && new Set(told.map((p) => p.trailer.tone)).size === 2) whole = b;
    for (const p of b.pieces) if (p.kind === "spot" && !spots.has(p.spot)) spots.set(p.spot, p);
    for (const p of told) {
      if (!waited.delete(p.trailer.video)) continue;
      const { title, from } = p.of.film;
      trailers.push({ id: p.trailer.video, title, about: from, picture: pictureOf(p), from: p.from, to: p.to });
    }
    if (whole && !waited.size && spots.size === SPOTS.length) break;
  }
  if (!whole) return { kinds: [], trailers };

  const { showing, next, pieces } = whole;
  const kind = (id: keyof typeof STUDIO.kinds, span: Pick<Moment, "from" | "to" | "picture">): Moment => ({
    id,
    ...STUDIO.kinds[id],
    ...span,
  });
  const of = (id: keyof typeof STUDIO.kinds, p: Piece | undefined) =>
    p ? [kind(id, { from: p.from, to: p.to, picture: pictureOf(p) })] : [];
  const tone = (t: string) => pieces.find((p) => p.kind === "trailer" && p.trailer.tone === t);
  const spot = (id: Spot) => of(id, spots.get(id));
  return {
    kinds: [
      kind("break", { from: showing.ends - BEFORE_MS, to: next.start + AFTER_MS, picture: frameOf(showing) }),
      ...spot("opening"),
      ...of("hard", tone("hard")),
      ...of("quiet", tone("quiet")),
      ...of(
        "next",
        pieces.find((p) => p.kind === "between"),
      ),
      kind("now", { from: next.start - 1000, to: next.start + AFTER_MS, picture: frameOf(next) }),
      ...(["desert", "ruin", "sky", "earth"] as const).flatMap(spot),
      kind("leave", { from: showing.ends - BEFORE_MS, to: pieces[0].to, picture: pictureOf(pieces[0]) }),
      ...spot("enter"),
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
