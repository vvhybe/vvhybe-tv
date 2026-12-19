import { DAY_MS, MONDAY, dayOf, dowOf, msOfDate, secs, slotStart, sorted } from "./time";
import type { Airing, Day, Episode, Ident, Intro, Phase, Schedule, Show, Slot, When } from "./types";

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

export function planOf(ep: Episode, ident: Ident, intro?: Intro): Airing["plan"] {
  const len = ep.end - ep.start;
  const credits = ep.credits ?? ep.end - CREDITS_DEFAULT;
  const next = Math.max(ep.start, credits - NEXT_S);
  const brk = len < NO_BREAK_UNDER ? undefined : (ep.break ?? ep.start + len / 2);
  const steps: [Phase, number][] = [["signal", SIGNAL_S]];
  if (intro) steps.push(["intro", intro.end - intro.start]);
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
 * other airing keeps its episode. A show none of whose episodes can play is left as it is. Shorts that can't play go.
 */
export function standIns(s: Schedule, cannot: ReadonlySet<string>): Schedule {
  if (!cannot.size) return s;
  const shows = s.shows.map((show) => {
    const n = show.episodes.length;
    const shorts = show.shorts?.filter((ep) => !cannot.has(ep.video)); // a gap takes another short
    const intro = show.intro && !cannot.has(show.intro.video) ? show.intro : undefined; // the episode goes on without
    if (!show.episodes.some((ep) => cannot.has(ep.video)) || show.episodes.every((ep) => cannot.has(ep.video)))
      return { ...show, shorts, intro };
    const next = (i: number) => {
      for (let k = 1; ; k++) if (!cannot.has(show.episodes[(i + k) % n].video)) return show.episodes[(i + k) % n];
    };
    return { ...show, shorts, intro, episodes: show.episodes.map((ep, i) => (cannot.has(ep.video) ? next(i) : ep)) };
  });
  return { ...s, shows };
}

function airingOf(s: Schedule, slot: Slot, start: number): Airing {
  const show = showOf(s, slot.show);
  const index = episodeIndex(s, show, start);
  const episode = show.episodes[index];
  const { intro } = show;
  return { slot, show, episode, index, intro, start, plan: planOf(episode, identAt(s, slot, start), intro) };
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

/** A gap longer than this gets a short (see shortAfter). */
export const FILL_OVER_S = 90;
/** What a short leaves of its gap, at least: the next slot's card, a moment before the slot starts. */
const LEAVE_S = 20;
/** A short's time beyond its clip: its signal and the longest ident. */
const SHORT_EXTRA_S = SIGNAL_S + Math.max(...Object.values(IDENT_S));
const lengthOf = (ep: Episode) => ep.end - ep.start;

/** How far from a gap a show may air and lend it a short, when the shows either side have none: its part of the day. */
const NEARBY_MS = 3 * 3600_000;

// the shorts of `shows` that fit `room` seconds
const fitting = (shows: Show[], room: number) =>
  [...new Set(shows)]
    .flatMap((show) => (show.shorts ?? []).map((episode, index) => ({ show, episode, index })))
    .filter(({ episode }) => lengthOf(episode) + SHORT_EXTRA_S <= room - LEAVE_S);

/** About as many fun facts as a day's gaps take: each day starts that far on through them, where the day before stopped. */
const FACTS_A_DAY = 20;

/**
 * The fun fact that opens a gap of `room` seconds on `day`: of the facts that fit it (a short's minute and a half
 * doesn't bind them), the first on from where the day starts through them that the day hasn't `aired`, else the first
 * on that fits.
 */
function factFor(s: Schedule, room: number, day: number, aired: ReadonlySet<string>) {
  const lists = (s.facts ?? [])
    .map((id) => showOf(s, id))
    .map((show) => (show.shorts ?? []).map((episode, index) => ({ show, episode, index })));
  // one of each show's in turn
  const all = Array.from({ length: Math.max(0, ...lists.map((l) => l.length)) }, (_, k) =>
    lists.flatMap((l) => (k < l.length ? [l[k]] : [])),
  ).flat();
  const n = all.length;
  const stride = FACTS_A_DAY % n || 1; // so the next day starts elsewhere, however many there are
  const order = (i: number) => (((i - day * stride) % n) + n) % n;
  const fits = all
    .map((f, i) => ({ f, at: order(i) }))
    .filter(({ f }) => lengthOf(f.episode) + SHORT_EXTRA_S <= room - LEAVE_S)
    .sort((x, y) => x.at - y.at)
    .map(({ f }) => f);
  return fits.find((f) => !aired.has(f.episode.video)) ?? fits[0] ?? null;
}

// a fun fact is its own to its end: what would be its last minute stays on air, under its name
const ownToEnd = (plan: Airing["plan"]) =>
  plan.reduce<Airing["plan"]>((out, p) => {
    const phase = p.phase === "next" ? "onair" : p.phase;
    const prev = out.at(-1);
    if (prev?.phase === "onair" && phase === "onair") out[out.length - 1] = { ...prev, to: p.to };
    else out.push({ ...p, phase });
    return out;
  }, []);

/**
 * What plays after `last` (`own`, a slot's episode, or a fun fact or short after it in its gap), the same on every
 * television. Right after the slot, a fun fact if one fits. Otherwise a short: of the slot's show, so its half hour
 * stays its own, then of the next slot's show, or failing them of the shows on within three hours of it that day, the
 * longest short that fits (those within half a minute of it taking turns, day by day), so what is left of the gap is a
 * moment. One the day hasn't `aired` yet if one fits. No short in what is left of a gap when that is a minute and a
 * half or less, and nothing once the day's last slot is over.
 */
function shortAfter(s: Schedule, own: Airing, last: Airing, aired: ReadonlySet<string>): Airing | null {
  const from = endOf(last);
  const [next] = upcoming(s, from, 1);
  const day = dayOf(from);
  if (!next || dayOf(next.start) !== day || !inHours(s, from)) return null;
  const room = (next.start - from) / 1000;
  const fact = last === own ? factFor(s, room, day, aired) : null;
  const before = s.facts?.includes(last.show.id) ? own : last; // after a fact, the slot's show lends the shorts
  const pick = fact ?? (room > FILL_OVER_S ? shortFor(s, before, next, room, day, aired) : null);
  if (!pick) return null;
  const episode = { ...pick.episode, credits: pick.episode.credits ?? pick.episode.end }; // a short has no credits
  const slot: Slot = {
    day: dowOf(day) as Day,
    time: new Date(from).toISOString().slice(11, 16),
    show: pick.show.id,
  };
  const plan = planOf(episode, identAt(s, slot, from));
  return { slot, show: pick.show, episode, index: pick.index, start: from, plan: fact ? ownToEnd(plan) : plan };
}

// the short after `last`, of the shows that may lend one: see shortAfter
function shortFor(s: Schedule, last: Airing, next: Upcoming, room: number, day: number, aired: ReadonlySet<string>) {
  const nearby = s.week
    .filter((x) => x.day === dowOf(day) && Math.abs(slotStart(day, x) - endOf(last)) <= NEARBY_MS)
    .map((x) => showOf(s, x.show));
  const pools = [fitting([last.show], room), fitting([next.show], room), fitting(nearby, room)];
  const fresh = pools.map((pool) => pool.filter((f) => !aired.has(f.episode.video)));
  const fits = [...fresh, ...pools].find((pool) => pool.length);
  if (!fits) return null;
  const longest = Math.max(...fits.map((f) => lengthOf(f.episode)));
  const turns = fits.filter((f) => lengthOf(f.episode) >= longest - 30);
  return turns[day % turns.length];
}

// a day's shorts, worked out once for each schedule: its gaps in order, each filled knowing what the day has aired
const shortsByDay = new WeakMap<Schedule, Map<number, Airing[]>>();
function shortsOf(s: Schedule, day: number): Airing[] {
  const memo = shortsByDay.get(s) ?? new Map<number, Airing[]>();
  shortsByDay.set(s, memo);
  const known = memo.get(day);
  if (known) return known;
  const shorts: Airing[] = [];
  const aired = new Set<string>();
  for (const slot of sorted(s).filter((x) => x.day === dowOf(day))) {
    // a fun fact, then short after short, till what is left of the gap is too little for one
    const own = airingOf(s, slot, slotStart(day, slot));
    for (let last = own, short; (short = shortAfter(s, own, last, aired)); last = short) {
      shorts.push(short);
      aired.add(short.episode.video);
    }
  }
  memo.set(day, shorts);
  return shorts;
}

// what is on at `at`, a slot's episode or a gap's short, and the last thing that was
function onAt(s: Schedule, at: number): { on: Airing | null; last: Airing | null } {
  let last = latest(s, at);
  if (!last || at < endOf(last)) return { on: last, last };
  const shorts = shortsOf(s, dayOf(last.start));
  for (let short; (short = shorts.find((x) => x.start === endOf(last!))); last = short)
    if (at < endOf(short)) return { on: short, last: short };
  return { on: null, last };
}

export function airing(s: Schedule, at: number): Airing | null {
  return onAt(s, at).on;
}

const inHours = (s: Schedule, at: number) => {
  const sec = (at - dayOf(at) * DAY_MS) / 1000;
  return s.hours.some((h) => h.days.includes(dowOf(dayOf(at))) && secs(h.from) <= sec && sec < secs(h.to));
};

export function phaseAt(s: Schedule, at: number): { phase: Phase; t: number; airing: Airing | null; videoAt?: number } {
  const { on, last } = onAt(s, at);
  if (on) {
    const sec = (at - on.start) / 1000;
    const i = on.plan.findIndex((p) => sec < p.to);
    const step = on.plan[i];
    const t = sec - step.from;
    return { phase: step.phase, t, airing: on, videoAt: videoAt(on, i, t) };
  }
  const phase = inHours(s, at) ? "gap" : "asleep";
  return { phase, t: phase === "gap" && last ? (at - endOf(last)) / 1000 : 0, airing: null };
}

/** The video an airing plays in a phase: its intro's, from its signal to the intro's end, else its episode's. */
export const videoOf = (a: Airing, phase: Phase) =>
  a.intro && (phase === "signal" || phase === "intro") ? a.intro.video : a.episode.video;

// where in its video (see videoOf) the airing is, at t seconds into step i; the break holds it at its break point
function videoAt(a: Airing, i: number, t: number): number | undefined {
  const step = a.plan[i];
  if (step.phase === "ident") return undefined;
  if (step.phase === "signal") return a.intro?.start ?? a.episode.start;
  if (step.phase === "intro") return a.intro!.start + t;
  let played = 0;
  for (const p of a.plan.slice(0, i))
    if (p.phase === "onair" || p.phase === "next" || p.phase === "credits") played += p.to - p.from;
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
