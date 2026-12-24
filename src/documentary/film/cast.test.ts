import { describe, expect, it } from "vitest";
import { HARD_SLOTS } from "../cut/hard";
import { QUIET_SLOTS } from "../cut/quiet";
import { cast, LEAD_MS, type Take } from "./cast";

const takes = (slots: readonly (readonly [number, number])[]): Take[] =>
  slots.map(([from, to]) => ({
    shot: { video: "v", at: from, from, to, still: 1 },
    from: from * 1000,
    to: to * 1000,
  }));

describe("cast", () => {
  it("never gives a player two shots at once", () => {
    const roles = cast(takes(HARD_SLOTS), 5);
    for (const a of roles)
      for (const b of roles) if (a !== b && a.player === b.player) expect(a.to <= b.go || b.to <= a.go).toBe(true);
  });

  it("has a player for every shot of the fastest cut with six, and of the quiet one with three", () => {
    expect(cast(takes(HARD_SLOTS), 6)).toHaveLength(HARD_SLOTS.length);
    expect(cast(takes(QUIET_SLOTS), 3)).toHaveLength(QUIET_SLOTS.length);
  });

  it("sends each ahead of its shot, sooner than the lead only when it was busy", () => {
    for (const r of cast(takes(QUIET_SLOTS), 4)) {
      expect(r.go).toBeLessThan(r.from);
      expect(r.from - r.go).toBeLessThanOrEqual(LEAD_MS);
    }
  });

  it("leaves out what it cannot reach, and everything where there is no player", () => {
    expect(cast(takes(HARD_SLOTS), 2).length).toBeLessThan(HARD_SLOTS.length);
    expect(cast(takes(HARD_SLOTS), 0)).toEqual([]);
  });
});
