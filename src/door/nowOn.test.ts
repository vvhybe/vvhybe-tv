import { describe, expect, it } from "vitest";
import { LISTING } from "../documentary/content/films";
import { createProgramme } from "../documentary/schedule/programme";
import { nowOn } from "./nowOn";

const programme = createProgramme(LISTING);
const { film, start, ends, until } = programme.at(Date.UTC(2026, 11, 25, 20));

describe("what the door says of the channels", () => {
  it("names the documentary channel and the film that is on", () => {
    const { said, name } = nowOn(start + 60_000).documentary;
    expect(name).toBe(film.title);
    expect(said.map((c) => c.split("/")[1])).toEqual(["documentary", "watching", film.video]);
    expect(new Set(said.map((c) => c.split("/")[0])).size).toBe(1); // one narrator
  });

  it("in a break, says that the next film is soon", () => {
    const next = programme.at(until).film;
    expect(nowOn(ends + 1000).documentary.said.map((c) => c.split("/")[1])).toEqual([
      "documentary",
      "soon",
      next.video,
    ]);
  });

  it("names the children's channel", () => {
    expect(nowOn(start).kids.said).toEqual(["warm/kids"]);
  });
});
