// What fills the time between two films, whatever its length: the way out of the one that ended; trailers of what is
// coming, each followed by the eyes that tell what is next, with the channel's ident among them; and, last, the way into
// the next film, or the channel's opening where a part of the day begins. Worked out from the clock and the running order
// alone, so a television switched on in the middle of a break joins the same one.
import { TRAILERS, type Trailer } from "../content/trailers";
import { CARD_S, cardsIn } from "../cut/between";
import { HARD_S } from "../cut/hard";
import { QUIET_FROM, QUIET_TO } from "../cut/quiet";
import type { Showing, Subject } from "../schedule/types";
import { SPOT_S, type Spot } from "../spots/spots";

/** One piece of a break, in ms of channel time; `clock` is the second its own cut starts at. */
export type Piece = { from: number; to: number; clock: number } & (
  | { kind: "trailer"; trailer: Trailer; of: Showing }
  | { kind: "between"; films: Showing[]; first: number }
  | { kind: "spot"; spot: Spot }
);

/** The shortest break that has an ident in it. */
const IDENT_OVER_S = 150;
/** Where the channel stands in the middle of a break: a place the next film belongs to. */
const PLACE: Record<Subject, Spot> = {
  wild: "desert",
  science: "sky",
  ancient: "ruin",
  world: "earth",
  history: "ruin",
  crime: "sky",
};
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

/** What the break before this film ends with. */
export const closingOf = (next: Showing): Spot => (next.opens ? "opening" : "enter");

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
  const closing = closingOf(after[0]);
  if (total < SPOT_S[closing]) return []; // the dark, and then the film
  const pieces: Piece[] = [];
  let at = from;
  const add = (seconds: number, make: (span: { from: number; to: number }) => Piece) => {
    const to = at + seconds * 1000;
    pieces.push(make({ from: at, to }));
    at = to;
  };
  const spot = (name: Spot) => add(SPOT_S[name], (span) => ({ kind: "spot", spot: name, ...span, clock: 0 }));

  let room = total - SPOT_S[closing];
  if (room >= SPOT_S.leave + CARD_S) {
    spot("leave");
    room -= SPOT_S.leave;
  }
  const coming = tellable(after, from);
  const turn = Math.floor(until / HOUR_MS);
  const ident = PLACE[coming[0].film.subject];
  // it stands between two trailers, never beside another of the channel's own films
  let chosen = total >= IDENT_OVER_S ? choose(coming, room - SPOT_S[ident], turn, trailers) : null;
  const stands = !!chosen && chosen.told.length > 1;
  if (!chosen || !stands) chosen = choose(coming, room, turn, trailers);
  const { told, left } = chosen;

  const betweens = Math.max(1, told.length);
  const each = left / betweens;
  const middle = Math.floor((betweens - 1) / 2);
  let card = 0;
  for (let i = 0; i < betweens; i++) {
    const t = told[i];
    if (t) add(lengthOf(t.trailer), (span) => ({ kind: "trailer", ...t, ...span, clock: clockOf(t.trailer) }));
    if (each >= CARD_S) {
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
    } // else too short a while to say anything: what comes next waits in the dark
    if (stands && i === middle) spot(ident);
  }
  at = until - SPOT_S[closing] * 1000;
  spot(closing);
  return pieces;
}

export const pieceAt = (pieces: Piece[], now: number) => pieces.find((p) => now >= p.from && now < p.to) ?? null;
/** Where a piece's own clock stands. */
export const clockIn = (p: Piece, now: number) => p.clock + (now - p.from) / 1000;
