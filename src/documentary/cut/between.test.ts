import { describe, expect, it } from "vitest";
import { between, cardShots } from "./between";

const films = ["a", "b", "c"].map((video) => ({ video, glimpse: 100, frame: 2 as const }));
const S = 39;
const shots = cardShots(films, S);
const at = (t: number) => between(shots, S, t).pictures!;
const middle = (t: number) => at(t).find((p) => Math.abs(p.x) < 0.01)?.shot.video;

describe("the cards between two trailers", () => {
  it("each has its film in the middle for as long as its words stand", () => {
    for (let i = 0; i < 3; i++)
      for (let t = i * 13 + 2; t < (i + 1) * 13 - 0.9; t += 0.5) expect(middle(t)).toBe(films[i].video);
  });

  it("has the film that comes after it waiting on its left, darker; and none after the last", () => {
    const [now, wait] = at(6);
    expect([now.shot.video, wait.shot.video]).toEqual(["a", "b"]);
    expect(wait.x).toBeLessThan(-0.4);
    expect(now.plate!.shade).toBe(0);
    expect(wait.plate!.shade).toBeGreaterThan(0.5);
    expect(at(33)).toHaveLength(1);
  });

  it("never lays one plate over another, and never needs more than there are", () => {
    for (let t = 0; t < S; t += 1 / 30) {
      const row = at(t).sort((a, b) => a.x - b.x);
      expect(row.length).toBeLessThanOrEqual(4);
      for (let i = 1; i < row.length; i++)
        expect(row[i].x - row[i - 1].x).toBeGreaterThan((row[i].k + row[i - 1].k) / 2);
    }
  });

  it("plays each film from before it is told of until it has gone", () => {
    for (let t = 0.1; t < S; t += 0.1)
      for (const p of at(t)) if (p.plate!.shade < 0.65) expect(t >= p.shot.from - 0.4 && t <= p.shot.to).toBe(true);
  });

  it("has a film off the screen before its player is stopped", () => {
    for (const { to } of shots.slice(0, -1))
      for (const p of at(to - 0.02)) if (p.x > 0) expect(p.x - p.k / 2).toBeGreaterThan(0.5);
  });
});
