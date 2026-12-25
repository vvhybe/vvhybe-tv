import { describe, expect, it } from "vitest";
import { msOfDate } from "../../schedule/time";
import { BREAK_MIN_S, createProgramme, GRID_MS } from "./programme";
import type { Film, Listing, Subject } from "./types";

const film = (video: string, subject: Subject, minutes: number): Film => ({
  video,
  title: video,
  from: "قناة",
  subject,
  start: 10,
  end: 10 + minutes * 60,
  frame: 2,
  glimpse: 60,
});
const LISTING: Listing = {
  since: "2026-12-24",
  films: [
    film("wild-a", "wild", 42),
    film("wild-b", "wild", 50),
    film("wild-c", "wild", 48),
    film("rome", "ancient", 54),
    film("crime-a", "crime", 43),
    film("crime-b", "crime", 52),
  ],
  parts: [
    { from: "06:00", subjects: ["wild"] },
    { from: "12:00", subjects: ["ancient", "wild"] },
    { from: "22:00", subjects: ["crime"] },
    { from: "04:00", subjects: ["wild"] },
  ],
};
const DAY = msOfDate("2026-12-24");
const HOUR = 3_600_000;

describe("the running order", () => {
  const p = createProgramme(LISTING);

  it("starts at the first part's hour and joins the film that is on", () => {
    const s = p.at(DAY + 6 * HOUR + 60_000);
    expect(s.film.video).toBe("wild-a");
    expect(s.start).toBe(DAY + 6 * HOUR);
    expect(p.at(DAY + 6 * HOUR + 43 * 60_000)).toBe(s); // its break is its time too
  });

  it("marks the first film of each part of the day, and no other", () => {
    const partOf = (ms: number) => [4, 6, 12, 22].filter((h) => h * HOUR <= (ms - DAY) % (24 * HOUR)).length % 4;
    const films = [p.at(DAY + 6 * HOUR), ...p.after(DAY + 6 * HOUR, 100)];
    expect(films[0].opens).toBe(true);
    for (let i = 1; i < films.length; i++)
      expect(!!films[i].opens).toBe(partOf(films[i].start) !== partOf(films[i - 1].start));
  });

  it("starts every film on the clock's fives, after a break long enough for a trailer and the opening", () => {
    for (const s of [p.at(DAY + 7 * HOUR), ...p.after(DAY + 7 * HOUR, 200)]) {
      expect(s.start % GRID_MS).toBe(0);
      expect(s.until - s.ends).toBeGreaterThanOrEqual(BREAK_MIN_S * 1000);
      expect(s.until - s.ends).toBeLessThan(BREAK_MIN_S * 1000 + GRID_MS);
    }
  });

  it("follows one film with the next, without a hole", () => {
    const list = [p.at(DAY + 7 * HOUR), ...p.after(DAY + 7 * HOUR, 100)];
    for (let i = 1; i < list.length; i++) expect(list[i].start).toBe(list[i - 1].until);
  });

  it("takes a subject's films in turn, tomorrow going on from where today stopped", () => {
    const wild = p
      .after(DAY + 6 * HOUR, 120)
      .filter((s) => s.film.subject === "wild")
      .map((s) => s.film.video);
    for (let i = 1; i < wild.length; i++) expect(wild[i]).not.toBe(wild[i - 1]);
  });

  it("keeps each subject to its hours: crime only starts at night", () => {
    for (const s of p.after(DAY + 6 * HOUR, 300)) {
      const hour = Math.floor((s.start % (24 * HOUR)) / HOUR);
      expect(s.film.subject === "crime").toBe(hour >= 22 || hour < 4);
    }
  });

  it("is the same however far a television has read it", () => {
    const far = DAY + 40 * 24 * HOUR + 15 * HOUR;
    const fresh = createProgramme(LISTING).at(far);
    p.after(far + 9 * 24 * HOUR, 5);
    expect(p.at(far)).toEqual(fresh);
  });

  it("tells when a film is next on, and when it isn't soon", () => {
    const now = DAY + 6 * HOUR;
    const next = p.next("rome", now, 24 * HOUR)!;
    expect(next.film.video).toBe("rome");
    expect(next.start).toBeGreaterThanOrEqual(DAY + 12 * HOUR);
    expect(p.next("rome", now, HOUR)).toBeNull();
    expect(p.next("nothing", now, 48 * HOUR)).toBeNull();
  });

  it("finds what can take the time of a film that can't play: its subject's, never longer, never crime by day", () => {
    const wildC = p.after(DAY + 6 * HOUR, 9).find((s) => s.film.video === "wild-c")!;
    expect(p.standIn(wildC, new Set(["wild-c"]))?.video).toBe("wild-a"); // wild-b is too long for it
    const all = new Set(["wild-a", "wild-b", "wild-c"]);
    expect(p.standIn(wildC, all)).toBeNull(); // rome is too long, and crime is not for the morning
  });

  it("reads a year ahead in a blink", () => {
    const from = performance.now();
    createProgramme(LISTING).at(DAY + 365 * 24 * HOUR);
    expect(performance.now() - from).toBeLessThan(400);
  });
});
