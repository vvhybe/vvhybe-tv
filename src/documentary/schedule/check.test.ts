import { describe, expect, it } from "vitest";
import type { VideoFacts } from "../../schedule/check";
import { LISTING } from "../content/films";
import { checkCards, checkFilms } from "./check";

const films = LISTING.films.slice(0, 3);
const listing = { ...LISTING, films };
const fine = (id: string, end: number): VideoFacts => ({
  id,
  public: true,
  embeddable: true,
  ageRestricted: false,
  madeForKids: false,
  duration: end + 30,
  blockedIn: [],
});
const all = films.map((f) => fine(f.video, f.end));
const what = (videos: VideoFacts[]) => checkFilms(listing, videos).map((p) => p.what);

describe("the films' check", () => {
  it("has nothing to say of films that can be played, though they aren't made for kids", () => {
    expect(what(all)).toEqual([]);
  });

  it("names a film that is gone, closed to others, blocked at home, or cut shorter than it airs", () => {
    expect(checkFilms(listing, all.slice(1))[0]).toMatchObject({ level: "fail", what: "isn't on YouTube any more" });
    expect(checkFilms(listing, all.slice(1))[0].where).toContain(films[0].title);
    const [one, ...rest] = all;
    expect(what([{ ...one, embeddable: false }, ...rest])).toEqual(["doesn't allow embedding"]);
    expect(what([{ ...one, ageRestricted: true }, ...rest])).toEqual(["is age-restricted"]);
    expect(what([{ ...one, blockedIn: ["MA"] }, ...rest])).toEqual(["is blocked in MA"]);
    expect(what([{ ...one, duration: films[0].end - 60 }, ...rest])[0]).toContain("past its end");
  });

  it("without a key, goes by YouTube's public cards, and only warns when it gets no answer", () => {
    const cards = (first: number) => new Map(films.map((f, i) => [f.video, i ? 200 : first]));
    expect(checkCards(listing, cards(200))).toEqual([]);
    expect(checkCards(listing, cards(404))).toMatchObject([{ level: "fail" }]);
    expect(checkCards(listing, cards(401))).toMatchObject([{ level: "fail" }]);
    expect(checkCards(listing, cards(0))).toMatchObject([{ level: "warn" }]);
  });
});
