import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TOLD_OF } from "../director";
import { createProgramme } from "../schedule/programme";
import { actOf } from "../break/acts";
import { planBreak } from "../break/plan";
import { sayDocumentary, sayKids } from "../sound/narrators";
import { clipUrl } from "../sound/score";
import { LISTING } from "./films";
import { OPENING } from "./trailers";

const DAY = 86_400_000;
const HOUR = 3_600_000;
const FROM = Date.UTC(2026, 11, 24, 6);

describe("the films", () => {
  const { films } = LISTING;

  it("are each there once, with a beginning, an end and a second worth a look between them", () => {
    expect(new Set(films.map((f) => f.video)).size).toBe(films.length);
    for (const f of films) {
      expect(f.end - f.start, f.title).toBeGreaterThan(20 * 60);
      expect(f.glimpse, f.title).toBeGreaterThanOrEqual(f.start);
      expect(f.glimpse, f.title).toBeLessThan(f.end);
    }
  });

  it("lend the opening its pictures", () => {
    for (const s of OPENING.shots) expect(films.map((f) => f.video)).toContain(s.video);
  });
});

describe("a month of the channel", () => {
  const programme = createProgramme(LISTING);
  const month = [programme.at(FROM)];
  while (month[month.length - 1].until < FROM + 30 * DAY) month.push(programme.at(month[month.length - 1].until));

  it("starts crime by night only", () => {
    for (const { film, start } of month) {
      const hour = (start % DAY) / HOUR;
      if (film.subject === "crime") expect(hour >= 22 || hour < 4, `${film.title} at ${hour}`).toBe(true);
    }
  });

  it("shows no film twice in twelve hours, and every film in the month", () => {
    for (let i = 0; i < month.length; i++)
      for (let j = i + 1; j < month.length && month[j].start - month[i].start < 12 * HOUR; j++)
        expect(month[j].film.video, new Date(month[j].start).toISOString()).not.toBe(month[i].film.video);
    expect(new Set(month.map((s) => s.film.video)).size).toBe(LISTING.films.length);
  });

  it("has a trailer in every break", () => {
    for (const { ends, until } of month)
      expect(
        planBreak(ends, until, programme.after(ends, TOLD_OF)).some((p) => p.kind === "trailer"),
        new Date(ends).toISOString(),
      ).toBe(true);
  });

  it("has a recording for everything the narrator is given to say", () => {
    const clips = new Set<string>();
    for (const { ends, until } of month)
      for (const piece of planBreak(ends, until, programme.after(ends, TOLD_OF)))
        for (const { clips: said } of actOf(piece, until).score.said) for (const c of said) clips.add(c);
    // the names of the channels at the door, and of the film to whoever joins it in its middle
    for (const film of LISTING.films) for (const c of sayDocumentary(film, true)) clips.add(c);
    for (const c of sayKids()) clips.add(c);
    expect(clips.size).toBeGreaterThan(100);
    expect([...clips].filter((c) => !existsSync(`public${clipUrl(c)}`))).toEqual([]);
  });
});
