// The channel's one time: the server's UTC plus the channel's offset, carried forward by a monotonic counter
// (performance.now). The TV's own clock and its time-zone data are never read: a TV can be hours off, and its
// Africa/Casablanca may still carry rules Morocco has dropped.

export type ServerTime = { utc: number; offset: number }; // ms since 1970 UTC; offset in minutes (GMT+1 = 60)

export const RESYNC_MS = 5 * 60_000;
const TRIES = 3;

export type Clock = { sync(): Promise<void>; now(): number; readonly ready: boolean };

export function createClock(get: () => Promise<ServerTime>, perf: () => number): Clock {
  let base: { at: number; perf: number } | null = null; // channel time `at` stood at perf()

  return {
    // Three round trips; the shortest wins, since its midpoint is the surest guess of when the server answered.
    // A failed try is skipped; a sync fails only when every try does, and the last good time is kept.
    async sync() {
      let best: { rtt: number; at: number; perf: number } | null = null;
      let error: unknown;
      for (let i = 0; i < TRIES; i++) {
        const t0 = perf();
        try {
          const { utc, offset } = await get();
          const t1 = perf();
          if (!best || t1 - t0 <= best.rtt) best = { rtt: t1 - t0, at: utc + offset * 60_000, perf: (t0 + t1) / 2 };
        } catch (e) {
          error = e;
        }
      }
      if (!best) throw error;
      base = { at: best.at, perf: best.perf };
    },
    now() {
      if (!base) throw new Error("the clock hasn't synced yet");
      return base.at + (perf() - base.perf);
    },
    get ready() {
      return base !== null;
    },
  };
}

// Syncs again every five minutes and whenever the network comes back. Returns a stop.
export function keepInSync(clock: Pick<Clock, "sync">, target: EventTarget = window): () => void {
  const again = () => void clock.sync().catch(() => {}); // a failed resync keeps the last time
  const timer = setInterval(again, RESYNC_MS);
  target.addEventListener("online", again);
  return () => {
    clearInterval(timer);
    target.removeEventListener("online", again);
  };
}

// the channel's own server, as the page asks it
export async function fetchTime(): Promise<ServerTime> {
  const res = await fetch("/api/time", { cache: "no-store" });
  if (!res.ok) throw new Error(`/api/time answered ${res.status}`);
  return (await res.json()) as ServerTime;
}
