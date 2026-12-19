import { CREDITS_DEFAULT, episodeNumber, planOf } from "./resolve";
import { dateOf, dayOf, dowOf, secs, slotStart, sorted } from "./time";
import type { Schedule, Show } from "./types";

export type Problem = { level: "fail" | "warn"; where: string; what: string };

export type VideoFacts = {
  id: string;
  public: boolean;
  embeddable: boolean;
  ageRestricted: boolean;
  madeForKids: boolean;
  duration: number; // seconds
  blockedIn: string[]; // of the audience's countries
};

export const AUDIENCE = ["MA"]; // the audience's countries: Morocco, whose clock the channel keeps
/** the most letters an episode's title has under the end credits' «التالي», its time after it: a title, not a sentence */
export const LABEL_MAX = 45;
const CLIP_S = 5;
const RUN_OUT_DAYS = 28;
const WEEK_S = 7 * 86_400;

const fail = (where: string, what: string): Problem => ({ level: "fail", where, what });
const warn = (where: string, what: string): Problem => ({ level: "warn", where, what });
const slotName = (x: { day: number; time: string; show: string }) => `slot ${x.day} ${x.time} (${x.show})`;

// the longest a show's slot can run: its longest episode, its break, the signal, its intro and the longest ident
const longest = (show: Show) => Math.max(...show.episodes.map((ep) => planOf(ep, "draw", show.intro).at(-1)!.to));

const aired = (s: Schedule) => new Set(s.week.map((x) => x.show));

export function checkStatic(s: Schedule, now = Date.now()): Problem[] {
  const problems: Problem[] = [];
  const shows = new Map(s.shows.map((x) => [x.id, x]));

  for (const show of s.shows)
    [...show.episodes, ...(show.shorts ?? [])].forEach((ep, i) => {
      const n = show.episodes.length;
      const where =
        i < n ? `${show.id}, episode ${i + 1} (${ep.video})` : `${show.id}, short ${i - n + 1} (${ep.video})`;
      const credits = ep.credits ?? ep.end - CREDITS_DEFAULT;
      if (!ep.label.trim()) problems.push(fail(where, "has no label"));
      if ([...ep.label].length > LABEL_MAX) problems.push(fail(where, "has a label too long for the end credits"));
      if (!(ep.start >= 0 && ep.start < ep.end)) problems.push(fail(where, "ends before it starts"));
      if (ep.break !== undefined && !(ep.start < ep.break && ep.break < credits))
        problems.push(fail(where, "has its break outside the episode"));
      if (!(ep.start < credits && credits <= ep.end)) problems.push(fail(where, "has its credits outside the episode"));
    });

  for (const slot of s.week) {
    const show = shows.get(slot.show);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(slot.time)) problems.push(fail(slotName(slot), "has no valid time"));
    if (!show) problems.push(fail(slotName(slot), "names a show the schedule doesn't have"));
    else if (!show.episodes.length) problems.push(fail(slotName(slot), "names a show with no episodes"));
    const sec = secs(slot.time);
    if (!s.hours.some((h) => h.days.includes(slot.day) && secs(h.from) <= sec && sec < secs(h.to)))
      problems.push(warn(slotName(slot), "starts while the channel sleeps"));
  }

  // each slot must end before the next starts, the week's last before next week's first
  const week = sorted(s).filter((x) => shows.get(x.show)?.episodes.length);
  week.forEach((slot, i) => {
    const next = week[(i + 1) % week.length];
    const at = (x: typeof slot) => (x.day - 1) * 86_400 + secs(x.time);
    const nextAt = at(next) + (i + 1 === week.length ? WEEK_S : 0);
    const end = at(slot) + longest(shows.get(slot.show)!);
    if (end > nextAt)
      problems.push(fail(slotName(slot), `runs into ${slotName(next)} by ${Math.ceil(end - nextAt)} s`));
  });

  for (const id of s.facts ?? [])
    if (!shows.has(id)) problems.push(fail(`facts (${id})`, "names a show the schedule doesn't have"));

  const onAir = aired(s);
  s.promos.forEach((p, i) => {
    if (!onAir.has(p.show)) problems.push(fail(`promo ${i + 1} (${p.show})`, "names a show the week doesn't air"));
  });

  // four weeks' notice before a show starts its episodes again
  for (const show of s.shows) {
    if (!onAir.has(show.id) || !show.episodes.length) continue;
    const mine = s.week.filter((x) => x.show === show.id);
    search: for (let day = dayOf(now); day <= dayOf(now) + RUN_OUT_DAYS; day++)
      for (const slot of mine) {
        const start = slotStart(day, slot);
        if (slot.day !== dowOf(day) || start < now) continue;
        if (episodeNumber(s, show, start) >= show.episodes.length) {
          problems.push(warn(show.id, `runs out of episodes on ${dateOf(start)} and starts again from the first`));
          break search;
        }
      }
  }
  return problems;
}

// every video the week plays or shows, and what each use needs of it
function uses(s: Schedule) {
  const onAir = aired(s);
  const out: { id: string; where: string; kind: "episode" | "clip" | "poster"; until: number }[] = [];
  for (const show of s.shows.filter((x) => onAir.has(x.id) || s.facts?.includes(x.id))) {
    show.episodes.forEach((ep, i) =>
      out.push({ id: ep.video, where: `${show.id}, episode ${i + 1} (${ep.video})`, kind: "episode", until: ep.end }),
    );
    if (show.intro) {
      const { video, end } = show.intro;
      out.push({ id: video, where: `${show.id}, intro (${video})`, kind: "episode", until: end });
    }
    show.shorts?.forEach((ep, i) =>
      out.push({ id: ep.video, where: `${show.id}, short ${i + 1} (${ep.video})`, kind: "episode", until: ep.end }),
    );
    const { clip, poster } = show.face;
    out.push({ id: clip.video, where: `${show.id}, clip (${clip.video})`, kind: "clip", until: clip.start + CLIP_S });
    out.push({ id: poster, where: `${show.id}, poster (${poster})`, kind: "poster", until: 0 });
  }
  return out;
}

export const videoIds = (s: Schedule) => [...new Set(uses(s).map((u) => u.id))];

export function checkVideos(s: Schedule, videos: VideoFacts[], countries = AUDIENCE): Problem[] {
  const facts = new Map(videos.map((v) => [v.id, v]));
  const problems: Problem[] = [];
  for (const use of uses(s)) {
    const v = facts.get(use.id);
    const no = (what: string) => problems.push(fail(use.where, what));
    if (!v) {
      no("isn't on YouTube any more");
      continue;
    }
    if (!v.public) no("isn't public");
    if (v.ageRestricted) no("is age-restricted");
    if (use.kind === "poster") continue; // only its picture is shown
    if (!v.embeddable) no("doesn't allow embedding");
    if (!v.madeForKids) no("isn't marked made for kids");
    const blocked = v.blockedIn.filter((c) => countries.includes(c));
    if (blocked.length) no(`is blocked in ${blocked.join(", ")}`);
    if (use.until > v.duration + 1) no(`is cut at ${use.until} s, past its end at ${v.duration} s`);
  }
  return problems;
}

// one item of YouTube's videos.list (part=status,contentDetails), as facts
type Item = {
  id: string;
  status?: { privacyStatus?: string; embeddable?: boolean; madeForKids?: boolean };
  contentDetails?: {
    duration?: string;
    contentRating?: { ytRating?: string };
    regionRestriction?: { allowed?: string[]; blocked?: string[] };
  };
};

export function factsFrom(item: Item, countries = AUDIENCE): VideoFacts {
  const d = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(item.contentDetails?.duration ?? "") ?? [];
  const [days, h, m, sec] = [1, 2, 3, 4].map((i) => Number(d[i] ?? 0));
  const region = item.contentDetails?.regionRestriction;
  return {
    id: item.id,
    public: item.status?.privacyStatus === "public",
    embeddable: item.status?.embeddable === true,
    ageRestricted: item.contentDetails?.contentRating?.ytRating === "ytAgeRestricted",
    madeForKids: item.status?.madeForKids === true,
    duration: days * 86_400 + h * 3600 + m * 60 + sec,
    blockedIn: countries.filter(
      (c) => region?.blocked?.includes(c) || (region?.allowed && !region.allowed.includes(c)),
    ),
  };
}
