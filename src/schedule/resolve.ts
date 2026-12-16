import { DAY_MS, MONDAY, dayOf, dowOf, msOfDate, secs, slotStart, sorted } from "./time";
import type { Airing, Day, Episode, Ident, Phase, Schedule, Show, Slot, When } from "./types";

export const IDENT_S: Record<Ident, number> = { drop: 6.2, spin: 6.2, draw: 6.6 };
export const SIGNAL_S = 2.7;
export const BREAK_S = 46.08;
export const CREDITS_DEFAULT = 40;
export const NO_BREAK_UNDER = 480;
const NEXT_S = 60;
const IDENTS: Ident[] = ["drop", "spin", "draw"];

const showOf = (s: Schedule, id: string) => {
  const show = s.shows.find((x) => x.id === id);
  if (!show) throw new Error(`the week names a show it doesn't have: ${id}`);
  return show;
};

// how many times a show starts in [the first Monday, ms)
function startsBefore(s: Schedule, show: string, ms: number): number {
  const mine = s.week.filter((x) => x.show === show);
  const weeks = Math.floor((dayOf(ms) - MONDAY) / 7);
  const monday = MONDAY + weeks * 7;
  return weeks * mine.length + mine.filter((x) => slotStart(monday + x.day - 1, x) < ms).length;
}

// a show's episode number at the airing that starts at `start`, before reruns wrap it
export function episodeNumber(s: Schedule, show: Show, start: number): number {
  return show.anchor.episode + startsBefore(s, show.id, start) - startsBefore(s, show.id, msOfDate(show.anchor.date));
}

function episodeIndex(s: Schedule, show: Show, start: number): number {
  const len = show.episodes.length;
  return ((episodeNumber(s, show, start) % len) + len) % len;
}

function identAt(s: Schedule, slot: Slot, start: number): Ident {
  const week = sorted(s);
  const n = Math.floor((dayOf(start) - MONDAY) / 7) * week.length + week.indexOf(slot);
  return IDENTS[((n % 3) + 3) % 3];
}

export function planOf(ep: Episode, ident: Ident): Airing["plan"] {
  const len = ep.end - ep.start;
  const credits = ep.credits ?? ep.end - CREDITS_DEFAULT;
  const next = Math.max(ep.start, credits - NEXT_S);
  const brk = len < NO_BREAK_UNDER ? undefined : (ep.break ?? ep.start + len / 2);
  const steps: [Phase, number][] = [["signal", SIGNAL_S]];
  if (brk === undefined) steps.push(["onair", next - ep.start]);
  else steps.push(["onair", brk - ep.start], ["break", BREAK_S], ["onair", next - brk]);
  steps.push(["next", credits - next], ["credits", ep.end - credits], ["ident", IDENT_S[ident]]);
  const plan: Airing["plan"] = [];
  let at = 0;
  for (const [phase, d] of steps) {
    if (d <= 0) continue;
    plan.push({ phase, from: at, to: at + d });
    at += d;
  }
  return plan;
}

/**
 * The schedule with each episode that can't play stood in for by its show's next one that can, wrapping round. Every
 * other airing keeps its episode. A show none of whose episodes can play is left as it is.
 */
export function standIns(s: Schedule, cannot: ReadonlySet<string>): Schedule {
  if (!cannot.size) return s;
  const shows = s.shows.map((show) => {
    const n = show.episodes.length;
    if (!show.episodes.some((ep) => cannot.has(ep.video)) || show.episodes.every((ep) => cannot.has(ep.video)))
      return show;
    const next = (i: number) => {
      for (let k = 1; ; k++) if (!cannot.has(show.episodes[(i + k) % n].video)) return show.episodes[(i + k) % n];
    };
    return { ...show, episodes: show.episodes.map((ep, i) => (cannot.has(ep.video) ? next(i) : ep)) };
  });
  return { ...s, shows };
}

function airingOf(s: Schedule, slot: Slot, start: number): Airing {
  const show = showOf(s, slot.show);
  const index = episodeIndex(s, show, start);
  const episode = show.episodes[index];
  return { slot, show, episode, index, start, plan: planOf(episode, identAt(s, slot, start)) };
}

// the last slot to start at or before `at`, within a week back
function latest(s: Schedule, at: number): Airing | null {
  const week = sorted(s).reverse();
  for (let day = dayOf(at); day > dayOf(at) - 8; day--) {
    const slot = week.find((x) => x.day === dowOf(day) && slotStart(day, x) <= at);
    if (slot) return airingOf(s, slot, slotStart(day, slot));
  }
  return null;
}

const endOf = (a: Airing) => a.start + a.plan[a.plan.length - 1].to * 1000;

export function airing(s: Schedule, at: number): Airing | null {
  const a = latest(s, at);
  return a && at < endOf(a) ? a : null;
}

const inHours = (s: Schedule, at: number) => {
  const sec = (at - dayOf(at) * DAY_MS) / 1000;
  return s.hours.some((h) => h.days.includes(dowOf(dayOf(at))) && secs(h.from) <= sec && sec < secs(h.to));
};

export function phaseAt(s: Schedule, at: number): { phase: Phase; t: number; airing: Airing | null; videoAt?: number } {
  const last = latest(s, at);
  if (last && at < endOf(last)) {
    const sec = (at - last.start) / 1000;
    const i = last.plan.findIndex((p) => sec < p.to);
    const step = last.plan[i];
    const t = sec - step.from;
    return { phase: step.phase, t, airing: last, videoAt: videoAt(last, i, t) };
  }
  const phase = inHours(s, at) ? "gap" : "asleep";
  return { phase, t: phase === "gap" && last ? (at - endOf(last)) / 1000 : 0, airing: null };
}

// where in its video the episode is, at t seconds into step i; the break holds it at its break point
function videoAt(a: Airing, i: number, t: number): number | undefined {
  const step = a.plan[i];
  if (step.phase === "ident") return undefined;
  if (step.phase === "signal") return a.episode.start;
  let played = 0;
  for (const p of a.plan.slice(0, i)) if (p.phase !== "signal" && p.phase !== "break") played += p.to - p.from;
  return a.episode.start + played + (step.phase === "break" ? 0 : t);
}

const whenOf = (from: number, day: number): When =>
  day === from ? "today" : day === from + 1 ? "tomorrow" : (dowOf(day) as Day);

export type Upcoming = { show: Show; at: string; when: When; /** ms of channel time */ start: number };

export function upcoming(s: Schedule, at: number, n: number): Upcoming[] {
  const week = sorted(s);
  const out: Upcoming[] = [];
  for (let day = dayOf(at); day <= dayOf(at) + 7 && out.length < n; day++)
    for (const slot of week)
      if (slot.day === dowOf(day) && slotStart(day, slot) > at && out.length < n)
        out.push({
          show: showOf(s, slot.show),
          at: slot.time,
          when: whenOf(dayOf(at), day),
          start: slotStart(day, slot),
        });
  return out;
}

// the next time the channel wakes, for «نلتقي غدًا، الساعة …»
export function nextOpening(s: Schedule, at: number): { time: string; when: When } | null {
  for (let day = dayOf(at); day <= dayOf(at) + 7; day++) {
    const opens = s.hours
      .filter((h) => h.days.includes(dowOf(day)) && day * DAY_MS + secs(h.from) * 1000 > at)
      .map((h) => h.from)
      .sort((a, b) => secs(a) - secs(b));
    if (opens.length) return { time: opens[0], when: whenOf(dayOf(at), day) };
  }
  return null;
}

// the same on every TV, and never the previous slot's: slots are numbered across weeks, and three in a row differ
export function identFor(s: Schedule, a: Airing): Ident {
  return identAt(s, a.slot, a.start);
}
