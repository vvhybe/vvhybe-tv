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

/** How far the TV's wall clock may run ahead of the counter in a second before the channel resyncs. */
export const JUMP_MS = 2000;
const WATCH_MS = 1000;

export type Watch = { page: EventTarget; visible: () => boolean; wall: () => number; perf: () => number };
const thisPage = (): Watch => ({
  page: document,
  visible: () => document.visibilityState === "visible",
  wall: () => Date.now(),
  perf: () => performance.now(),
});

// Syncs again every five minutes, whenever the network comes back, as soon as the page is seen again, and when the
// TV's wall clock jumps ahead of the counter: the counter stands still while a computer sleeps or a tab is frozen,
// and the channel would wake up as many minutes late. The wall clock is read only for that jump, never for the
// time. Returns a stop.
export function keepInSync(clock: Pick<Clock, "sync">, target: EventTarget = window, watch: Watch = thisPage()) {
  const again = () => void clock.sync().catch(() => {}); // a failed resync keeps the last time
  const timer = setInterval(again, RESYNC_MS);
  target.addEventListener("online", again);
  const seen = () => watch.visible() && again();
  watch.page.addEventListener("visibilitychange", seen);
  let last = { wall: watch.wall(), perf: watch.perf() };
  const watcher = setInterval(() => {
    const now = { wall: watch.wall(), perf: watch.perf() };
    if (now.wall - last.wall - (now.perf - last.perf) > JUMP_MS) again();
    last = now;
  }, WATCH_MS);
  return () => {
    clearInterval(timer);
    clearInterval(watcher);
    target.removeEventListener("online", again);
    watch.page.removeEventListener("visibilitychange", seen);
  };
}

// the channel's own server, as the page asks it
export async function fetchTime(): Promise<ServerTime> {
  const res = await fetch("/api/time", { cache: "no-store" });
  if (!res.ok) throw new Error(`/api/time answered ${res.status}`);
  return (await res.json()) as ServerTime;
}
