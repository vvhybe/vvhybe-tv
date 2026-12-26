import { describe, expect, it } from "vitest";
import { LISTING } from "../content/films";
import { TRAILERS } from "../content/trailers";
import { HARD_SLOTS } from "../cut/hard";
import { QUIET_SLOTS } from "../cut/quiet";
import { createProgramme } from "../schedule/programme";
import type { Showing } from "../schedule/types";
import { actOf, countdown } from "./acts";
import { clockIn, planBreak } from "./plan";

const programme = createProgramme(LISTING);
const NIGHT = Date.UTC(2026, 11, 24, 21, 0);
const after = programme.after(NIGHT, 6);
/** A showing of a film that has a trailer, at this time. */
const showing = (video: string, start: number): Showing => {
  const film = LISTING.films.find((f) => f.video === video)!;
  return { film, start, ends: start + 1, until: start + 2 };
};
const text = (w: { text: string | ((t: number) => string) }, t: number) =>
  typeof w.text === "string" ? w.text : w.text(t);

describe("the acts of a break", () => {
  const until = NIGHT + 5 * 60_000;
  const coming = [showing("buZ5EApEKxo", until), showing("kGGbxIZrEQA", until + 3_600_000), ...after];
  const acts = planBreak(NIGHT, until, coming).map((p) => actOf(p, until));

  it("fills the break from its first moment to its last, the way into the film at the end", () => {
    expect(acts[0].piece.from).toBe(NIGHT);
    for (let i = 1; i < acts.length; i++) expect(acts[i].piece.from).toBeCloseTo(acts[i - 1].piece.to, 3);
    expect(acts.at(-1)!).toMatchObject({ spot: "enter", piece: { to: until } });
  });

  it("can be asked for any moment of it", () => {
    for (const act of acts)
      for (let now = act.piece.from; now < act.piece.to; now += 97) {
        const t = clockIn(act.piece, now);
        const look = act.look(t);
        expect(!look).toBe(!!act.spot); // the channel's own films are drawn already
        for (const p of look?.pictures ?? []) {
          expect(act.shots).toContain(p.shot); // the very shot its player was given
          expect(Number.isFinite(p.k + p.x + p.y + p.o)).toBe(true);
        }
      }
  });

  it("gives a trailer the stills picked for it, its best first and last, and never one twice running", () => {
    const stills = (video: string) =>
      acts.find((x) => x.piece.kind === "trailer" && x.piece.of.film.video === video)!.shots.map((shot) => shot.still);
    const king = stills("buZ5EApEKxo"); // its own picture is a photograph of the day
    expect([king[0], king.at(-1)]).toEqual([0, 0]);
    const eagle = stills("kGGbxIZrEQA"); // YouTube's three
    expect(new Set(eagle)).toEqual(new Set([1, 2, 3]));
    for (const all of [king, eagle]) for (let i = 1; i < all.length - 1; i++) expect(all[i]).not.toBe(all[i - 1]);
  });

  it("darkens a film's own picture, which has lettering on it, behind the first line and the name", () => {
    const dim = (video: string) =>
      acts
        .find((x) => x.piece.kind === "trailer" && x.piece.of.film.video === video)!
        .shots.flatMap((s, i) => (s.dim ? [i] : []));
    expect(dim("buZ5EApEKxo")).toEqual([0, HARD_SLOTS.length - 1]);
    expect(dim("kGGbxIZrEQA")).toEqual([]);
  });

  it("says the next film is soon, in the dark voice for the ancients", () => {
    const [, trailer, cards] = acts;
    expect(trailer.score.said.at(-1)!.clips).toEqual(["dark/buZ5EApEKxo.5", "dark/soon"]);
    expect(cards.score.said[0].clips).toEqual(["dark/soon", "dark/buZ5EApEKxo"]);
  });

  it("says the part of the day and the hour of what comes later, in the warm voice for the living world", () => {
    const eagle = acts.find((a) => a.piece.kind === "trailer" && a.piece.of.film.video === "kGGbxIZrEQA")!;
    expect(eagle.score.said.at(-1)!.clips).toEqual(["warm/kGGbxIZrEQA.4", "warm/night", "warm/h10", "warm/m5"]);
    expect(eagle.words.some((w) => w.text === "الليلة 22:05")).toBe(true);
  });

  it("counts down to the film", () => {
    const cards = acts.find((a) => a.piece.kind === "between")!;
    const left = until - cards.piece.from - 5000;
    expect(
      text(
        cards.words.find((w) => w.style === "kick")!,
        5,
      ),
    ).toContain(countdown(left));
  });

  it("speaks no two lines at once: each has time to be said", () => {
    for (const { score } of acts)
      for (let i = 1; i < score.said.length; i++) expect(score.said[i].at - score.said[i - 1].at).toBeGreaterThan(2.5);
  });
});

describe("the trailers", () => {
  it.each(TRAILERS.map((t) => [t.name.text, t] as const))("%s has a second for every place in its cut", (_, t) => {
    const film = LISTING.films.find((f) => f.video === t.video)!;
    const places = (t.tone === "hard" ? HARD_SLOTS : QUIET_SLOTS).flatMap(({ of }) => (of === "glimpse" ? [] : of));
    expect([...t.seconds.keys()]).toEqual([...new Set(places)].sort((a, b) => a - b));
    for (const s of t.seconds) {
      expect(s).toBeGreaterThanOrEqual(film.start);
      expect(s).toBeLessThan(film.end);
    }
  });
});
