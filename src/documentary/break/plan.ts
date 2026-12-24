// What fills the time between two films, whatever its length: trailers of what is coming, each followed by the eyes
// that tell what is next; and, last, just before the film, the channel's opening. Worked out from the clock and the
// running order alone, so a television switched on in the middle of a break joins the same one.
import { TRAILERS, type Trailer } from "../content/trailers";
import { CARD_S, cardsIn } from "../cut/between";
import { HARD_S } from "../cut/hard";
import { OPENING_FROM, OPENING_TO } from "../cut/opening";
import { QUIET_FROM, QUIET_TO } from "../cut/quiet";
import type { Showing } from "../schedule/types";

/** One piece of a break, in ms of channel time; `clock` is the second its own cut starts at. */
export type Piece = { from: number; to: number; clock: number } & (
  | { kind: "trailer"; trailer: Trailer; of: Showing }
  | { kind: "between"; films: Showing[]; first: number }
  | { kind: "opening" }
);

export const OPENING_S = OPENING_TO - OPENING_FROM;
const TRAILERS_MOST = 6;
/** Between two trailers: room for the next film and one more, and never a list of more than four. */
const CARDS_ROOM = 2;
const CARDS_MOST = 4;
const HOUR_MS = 3_600_000;
/** Crime is not told of by day, as it is not shown. */
const NIGHT_FROM = 20;
const NIGHT_TO = 4;

export const lengthOf = (t: Trailer) => (t.tone === "hard" ? HARD_S : QUIET_TO - QUIET_FROM);
const clockOf = (t: Trailer) => (t.tone === "hard" ? 0 : QUIET_FROM);

function tellable(coming: Showing[], now: number) {
  const hour = Math.floor(now / HOUR_MS) % 24;
  const night = hour >= NIGHT_FROM || hour < NIGHT_TO;
  return coming.filter(({ film }, i) => !i || night || film.subject !== "crime");
}

/** The trailers there is time for: the next film's own, if it has one, then the others', beginning elsewhere each hour. */
function choose(coming: Showing[], room: number, turn: number, trailers: readonly Trailer[]) {
  const each = new Map<string, { trailer: Trailer; of: Showing }>();
  for (const of of coming) {
    const trailer = trailers.find((t) => t.video === of.film.video);
    if (trailer && !each.has(trailer.video)) each.set(trailer.video, { trailer, of });
  }
  const all = [...each.values()];
  const next = all.filter(({ of }) => of === coming[0]);
  const others = all.filter(({ of }) => of !== coming[0]);
  const from = others.length ? turn % others.length : 0;
  const told: typeof all = [];
  let left = room;
  for (const t of [...next, ...others.slice(from), ...others.slice(0, from)]) {
    // each one leaves room to say, after it, what is next, and what follows
    const cards = told.length ? (told.length + 1) * CARDS_ROOM : 1;
    if (told.length === TRAILERS_MOST || lengthOf(t.trailer) + cards * CARD_S > left) continue;
    left -= lengthOf(t.trailer);
    told.push(t);
  }
  return { told, left };
}

/** `after`: the films after this break, the next one first. */
export function planBreak(from: number, until: number, after: Showing[], trailers = TRAILERS): Piece[] {
  const total = (until - from) / 1000;
  if (total < OPENING_S) return []; // the dark, and then the film
  const openingAt = until - OPENING_S * 1000;
  const opening: Piece = { kind: "opening", from: openingAt, to: until, clock: OPENING_FROM };
  const coming = tellable(after, from);
  const { told, left } = choose(coming, total - OPENING_S, Math.floor(until / HOUR_MS), trailers);

  const pieces: Piece[] = [];
  let at = from;
  const add = (seconds: number, make: (span: { from: number; to: number }) => Piece) => {
    const to = at + seconds * 1000;
    pieces.push(make({ from: at, to }));
    at = to;
  };
  const betweens = Math.max(1, told.length);
  const each = left / betweens;
  let card = 0;
  for (let i = 0; i < betweens; i++) {
    const t = told[i];
    if (t) add(lengthOf(t.trailer), (span) => ({ kind: "trailer", ...t, ...span, clock: clockOf(t.trailer) }));
    if (each < CARD_S) continue; // too short a while to say anything: the opening waits in the dark
    // what is next, every time; then what follows it, going on from where the last one stopped
    const others = coming.slice(1);
    const films = [
      coming[0],
      ...Array.from(
        { length: Math.min(cardsIn(each), CARDS_MOST, others.length + 1) - 1 },
        () => others[card++ % others.length],
      ),
    ];
    add(each, (span) => ({ kind: "between", films, ...span, clock: 0, first: i * 3 }));
  }
  return [...pieces, opening];
}

export const pieceAt = (pieces: Piece[], now: number) => pieces.find((p) => now >= p.from && now < p.to) ?? null;
/** Where a piece's own clock stands. */
export const clockIn = (p: Piece, now: number) => p.clock + (now - p.from) / 1000;
