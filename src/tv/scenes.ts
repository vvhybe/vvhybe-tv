// What each scene says, worked out from the schedule and the channel's time. The views only show it.
import { DAYS, WORDS } from "../content/words";
import { airing, nextOpening, upcoming } from "../schedule/resolve";
import { dayOf, dowOf } from "../schedule/time";
import type { Airing, Day, Schedule } from "../schedule/types";
import { clamp01 } from "../lib/motion";

/** hh:mm of the channel's time */
export const clockOf = (now: number) => new Date(now).toISOString().slice(11, 16);
export const dayName = (now: number) => DAYS[dowOf(dayOf(now)) as Day];

/** on air, the show's name alone: its episode's title is for the end credits' «التالي» */
export type BandText = { name: string; day: string; time: string };

export const onAirBand = (a: Airing, now: number): BandText => ({
  name: a.episode.name ?? a.show.name,
  day: dayName(now),
  time: clockOf(now),
});

export function lastMinuteBand(s: Schedule, now: number) {
  const [next] = upcoming(s, now, 1);
  return { name: WORDS.nextBand(next.show.name), line: WORDS.at(next.at, next.when), picture: next.show.face.poster };
}

export function creditsCard(s: Schedule, now: number) {
  const [next, ...then] = upcoming(s, now, 3);
  const label = airing(s, next.start)?.episode.label;
  return {
    next: {
      name: next.show.name,
      picture: next.show.face.poster,
      line: label ? `${label}، ${WORDS.at(next.at, next.when)}` : WORDS.at(next.at, next.when),
    },
    then: then.map((x) => ({
      name: x.show.short ?? x.show.name,
      picture: x.show.face.poster,
      at: x.when === "today" ? x.at : WORDS.at(x.at, x.when),
    })),
  };
}
export type CreditsCard = ReturnType<typeof creditsCard>;

export function asleepWords(s: Schedule, now: number) {
  const o = nextOpening(s, now);
  return o ? WORDS.asleep(o.time, o.when) : "";
}

/** how many of the last minute's n bits have turned to 1, p of the way through it */
export const countOnes = (n: number, p: number) => Math.round(n * clamp01(p));
