// The running order: which film is on at any moment, the same on every television. It is played forward from its first
// day, film after film, so nothing is stored and nobody writes a week by hand: at each film's end the hour says which
// subject comes next, and the subject's films take turns, picking up tomorrow where they stop today.
import { DAY_MS, dayOf, msOfDate, secs } from "../../schedule/time";
import type { Film, Listing, Showing, Subject } from "./types";

/** Films start on the clock's fives, hours a voice can say and a family can keep. */
export const GRID_MS = 5 * 60_000;
/** The least time between two films: the way out of one, the next one's trailer, and the channel's opening. */
export const BREAK_MIN_S = 100;

export const lengthOf = (film: Film) => film.end - film.start;

export type Programme = {
  /** the film whose time it is, its break included */
  at(now: number): Showing;
  /** the n films after the one whose time it is */
  after(now: number, n: number): Showing[];
  /** when a film is next on, within `within` ms; null when it isn't */
  next(video: string, now: number, within: number): Showing | null;
  /** what can take a film's time where it can't play: of its subject first, and never longer */
  standIn(showing: Showing, cannot: ReadonlySet<string>): Film | null;
};

export function createProgramme({ films, parts, since }: Listing): Programme {
  const first = msOfDate(since) + secs(parts[0].from) * 1000;
  const shown: Showing[] = [];
  const turns = new Map<Subject, number>(); // how many of each subject's films have been on
  const steps = parts.map(() => 0); // how many films each part of the day has shown
  let part = -1; // the one the last film was of
  const of = (subject: Subject) => films.filter((f) => f.subject === subject);

  // the part whose hour came last; before the earliest hour, the one still on from the day before
  const byHour = parts.map((p, i) => ({ i, s: secs(p.from) })).sort((a, b) => b.s - a.s);
  const partAt = (ms: number) => {
    const s = (ms - dayOf(ms) * DAY_MS) / 1000;
    return (byHour.find((p) => p.s <= s) ?? byHour[0]).i;
  };

  function extend() {
    const start = shown.length ? shown[shown.length - 1].until : first;
    const i = partAt(start);
    const { subjects } = parts[i];
    const subject = subjects[steps[i]++ % subjects.length];
    const turn = turns.get(subject) ?? 0;
    turns.set(subject, turn + 1);
    const pool = of(subject);
    const film = pool[turn % pool.length];
    const ends = start + lengthOf(film) * 1000;
    const until = Math.ceil((ends + BREAK_MIN_S * 1000) / GRID_MS) * GRID_MS;
    shown.push({ film, start, ends, until, ...(i !== part && { opens: true as const }) });
    part = i;
  }

  const indexAt = (now: number) => {
    if (now < first) return 0; // a clock before the first day: its first film
    while (!shown.length || shown[shown.length - 1].until <= now) extend();
    let lo = 0;
    let hi = shown.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (shown[mid].start <= now) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  };
  const nth = (i: number) => {
    while (shown.length <= i) extend();
    return shown[i];
  };

  return {
    at: (now) => nth(indexAt(now)),
    after(now, n) {
      const i = indexAt(now);
      return Array.from({ length: n }, (_, k) => nth(i + 1 + k));
    },
    next(video, now, within) {
      for (let i = indexAt(now) + 1; nth(i).start <= now + within; i++) if (nth(i).film.video === video) return nth(i);
      return null;
    },
    standIn({ film, start, ends }, cannot) {
      const room = (ends - start) / 1000 + 60; // a minute into its break at most
      const can = (f: Film) => f.video !== film.video && !cannot.has(f.video) && lengthOf(f) <= room;
      const longest = (list: Film[]) => list.filter(can).sort((a, b) => lengthOf(b) - lengthOf(a))[0];
      return longest(of(film.subject)) ?? longest(films.filter((f) => f.subject !== "crime")) ?? null;
    },
  };
}
