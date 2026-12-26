// What each channel is showing this second, how far it has got, and what follows: a director's two monitors.
import { SCHEDULE } from "../content/schedule";
import { LISTING } from "../documentary/content/films";
import { createProgramme } from "../documentary/schedule/programme";
import { nowOn, type NowOn } from "../door/nowOn";
import { airing, upcoming } from "../schedule/resolve";
import type { ChannelName } from "../site/route";

export type Monitor = {
  on: NowOn;
  /** 0 to 1: how much of it has gone by; null between two shows, and at night */
  gone: number | null;
  next: { at: string; name: string }[];
};

const NEXT = 3;
const programme = createProgramme(LISTING);
export const hour = (ms: number) => new Date(ms).toISOString().slice(11, 16);

function kids(now: number): Pick<Monitor, "gone" | "next"> {
  const on = airing(SCHEDULE, now);
  return {
    gone: on && (now - on.start) / 1000 / on.plan[on.plan.length - 1].to,
    next: upcoming(SCHEDULE, now, NEXT).map(({ at, show }) => ({ at, name: show.name })),
  };
}

function documentary(now: number): Pick<Monitor, "gone" | "next"> {
  const { start, ends } = programme.at(now);
  return {
    gone: now < ends ? (now - start) / (ends - start) : null,
    next: programme.after(now, NEXT).map((s) => ({ at: hour(s.start), name: s.film.title })),
  };
}

export function monitors(now: number): Record<ChannelName, Monitor> {
  const on = nowOn(now);
  return {
    kids: { on: on.kids, ...kids(now) },
    documentary: { on: on.documentary, ...documentary(now) },
  };
}
