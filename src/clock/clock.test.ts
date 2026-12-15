import { afterEach, describe, expect, it, vi } from "vitest";
import { createClock, keepInSync, RESYNC_MS } from "./clock";

// a monotonic counter the test moves, standing in for performance.now()
const fakePerf = (start = 1000) => {
  let t = start;
  return { perf: () => t, add: (ms: number) => (t += ms) };
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("the channel's clock", () => {
  it("isn't ready before its first sync", () => {
    const { perf } = fakePerf();
    expect(createClock(async () => ({ utc: 0, offset: 0 }), perf).ready).toBe(false);
  });

  it("puts the server's time at the midpoint of the round trip", async () => {
    const p = fakePerf();
    const clock = createClock(async () => {
      p.add(100);
      const answer = { utc: 5_000_000, offset: 0 };
      p.add(100);
      return answer;
    }, p.perf);
    await clock.sync();
    expect(clock.ready).toBe(true);
    // the last trip ran 1400 → 1600, so its server time stands at 1500; now is 1600
    expect(clock.now()).toBe(5_000_100);
    p.add(2_500);
    expect(clock.now()).toBe(5_002_600);
  });

  it("keeps the shortest of three trips", async () => {
    const p = fakePerf(0);
    const trips = [
      { rtt: 300, utc: 1 }, // slow, and wrong
      { rtt: 100, utc: 9_000_000 },
      { rtt: 200, utc: 7 }, // slow, and wrong
    ];
    let i = 0;
    const clock = createClock(async () => {
      const { rtt, utc } = trips[i++];
      p.add(rtt);
      return { utc, offset: 0 };
    }, p.perf);
    await clock.sync();
    // the second trip ran 300 → 400: its midpoint is 350; now is 600
    expect(clock.now()).toBe(9_000_000 + 250);
  });

  it("adds the channel's offset, in minutes", async () => {
    const p = fakePerf();
    const clock = createClock(async () => ({ utc: 0, offset: 60 }), p.perf);
    await clock.sync();
    expect(clock.now()).toBe(3_600_000);
  });

  it("ignores the device clock", async () => {
    vi.spyOn(Date, "now").mockReturnValue(Date.UTC(2031, 0, 1, 3)); // a TV hours and years off
    const p = fakePerf();
    const server = Date.UTC(2026, 11, 15, 16, 30);
    const clock = createClock(async () => ({ utc: server, offset: 0 }), p.perf);
    await clock.sync();
    expect(clock.now()).toBe(server);
  });

  it("keeps its last time when a sync fails, and fails only if every try does", async () => {
    const p = fakePerf();
    let up = true;
    const clock = createClock(async () => {
      if (!up) throw new Error("offline");
      return { utc: 10_000, offset: 0 };
    }, p.perf);
    await clock.sync();
    up = false;
    await expect(clock.sync()).rejects.toThrow("offline");
    p.add(1_000);
    expect([clock.ready, clock.now()]).toEqual([true, 11_000]);
  });
});

describe("keeping in sync", () => {
  it("syncs again every five minutes and when the network is back, until stopped", async () => {
    vi.useFakeTimers();
    const sync = vi.fn(async () => {});
    const target = new EventTarget();
    const stop = keepInSync({ sync }, target);
    vi.advanceTimersByTime(RESYNC_MS);
    expect(sync).toHaveBeenCalledTimes(1);
    target.dispatchEvent(new Event("online"));
    expect(sync).toHaveBeenCalledTimes(2);
    stop();
    vi.advanceTimersByTime(RESYNC_MS);
    target.dispatchEvent(new Event("online"));
    expect(sync).toHaveBeenCalledTimes(2);
    expect(RESYNC_MS).toBe(5 * 60_000);
  });
});
