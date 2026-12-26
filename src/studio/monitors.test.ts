import { describe, expect, it } from "vitest";
import { hour, monitors } from "./monitors";

const NOON = Date.UTC(2026, 11, 26, 12, 5);

describe("the studio's two monitors", () => {
  it("say what each channel is showing, how far it has got, and the next three with their hours", () => {
    const now = monitors(NOON);
    for (const { on, gone, next } of [now.kids, now.documentary]) {
      expect(on.name).toBeTruthy();
      expect(gone).toBeGreaterThan(0);
      expect(gone).toBeLessThan(1);
      expect(next).toHaveLength(3);
      for (const { at, name } of next)
        expect([at, name]).toEqual([expect.stringMatching(/^\d\d:\d\d$/), expect.any(String)]);
    }
    expect(now.kids.next[0].at > hour(NOON)).toBe(true);
  });

  it("goes forward with the clock", () => {
    const [a, b] = [NOON, NOON + 60_000].map((t) => monitors(t).kids.gone!);
    expect(b).toBeGreaterThan(a);
  });

  it("has nothing under way at night on the children's channel, and says what the morning begins with", () => {
    const night = monitors(Date.UTC(2026, 11, 26, 2, 0)).kids;
    expect(night.gone).toBeNull();
    expect(night.next[0].at).toBe("08:00");
  });
});
