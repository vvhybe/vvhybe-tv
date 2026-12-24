// Whether every film can still be played: a channel may take one down, or stop it playing elsewhere, at any time.
import { AUDIENCE, type Problem, type VideoFacts } from "../../schedule/check";
import type { Film, Listing } from "./types";

const fail = (film: Film, what: string): Problem => ({
  level: "fail",
  where: `${film.title} (${film.video}), ${film.from}`,
  what,
});

export const filmIds = ({ films }: Listing) => films.map((f) => f.video);

/** From what YouTube's API says of them. */
export function checkFilms({ films }: Listing, videos: readonly VideoFacts[], countries = AUDIENCE): Problem[] {
  const facts = new Map(videos.map((v) => [v.id, v]));
  return films.flatMap((film) => {
    const v = facts.get(film.video);
    if (!v) return [fail(film, "isn't on YouTube any more")];
    const blocked = v.blockedIn.filter((c) => countries.includes(c));
    return [
      !v.public && "isn't public",
      v.ageRestricted && "is age-restricted",
      !v.embeddable && "doesn't allow embedding",
      blocked.length && `is blocked in ${blocked.join(", ")}`,
      film.end > v.duration + 1 && `is cut at ${film.end} s, past its end at ${v.duration} s`,
    ]
      .filter((what) => typeof what === "string")
      .map((what) => fail(film, what));
  });
}

/** Without a key, from YouTube's public card of each (oEmbed), which it gives only for what can be shown elsewhere. */
export function checkCards({ films }: Listing, status: ReadonlyMap<string, number>): Problem[] {
  return films.flatMap((film) => {
    const s = status.get(film.video);
    if (s === 200) return [];
    if (s === 401 || s === 403) return [fail(film, "is private, or doesn't allow embedding")];
    if (s === 400 || s === 404) return [fail(film, "isn't on YouTube any more")];
    return [{ ...fail(film, "couldn't be asked about"), level: "warn" as const }];
  });
}
