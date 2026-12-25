// Plays the channel's own films (spots.ts) on the clock of the piece they belong to. Joined in its middle, or held up on
// its way, a film goes to where the clock is; one that does not come has its still shown in its place.
import { spotUrl, stillUrl, type Spot } from "./spots";

export type SpotView = { root: HTMLElement; video: HTMLVideoElement; still: HTMLImageElement };

export type SpotPlayer = {
  /** a key has been pressed: browsers allow sound from then on */
  wake(): void;
  /** fetches these ahead, one after another, into the browser's own store */
  load(spots: readonly Spot[]): void;
  /** has it stand ready, unseen, at its first picture */
  ready(spot: Spot): void;
  /** plays it; `clock` tells the second of it the channel has reached */
  play(spot: Spot, clock: () => number): void;
  stop(): void;
};

/** A film that begins this late begins at its beginning all the same. */
const JUST_S = 0.6;
/** One further behind the clock than this goes to it; the next time, only if twice as far: a slow network is not chased. */
const BEHIND_S = 1;
/** Its still is shown if it has not begun after this long. */
const PATIENCE_MS = 1500;
/** One that is refused is asked for once more after this long: a television may not have let go of the last film yet. */
const AGAIN_MS = 800;

/** `light`: for a television that can do no more. */
export function createSpotPlayer({ root, video, still }: SpotView, light = false): SpotPlayer {
  let awake = false;
  let inside: Spot | null = null; // what the player holds
  let on: { spot: Spot; clock: () => number; behind: number; refused?: boolean } | null = null;
  let late: ReturnType<typeof setTimeout> | undefined;
  const fetched = new Set<Spot>();
  let fetching = Promise.resolve();

  const see = (el: HTMLElement, seen: boolean) => void (el.style.visibility = seen ? "visible" : "hidden");
  const waitForIt = () => {
    clearTimeout(late);
    late = setTimeout(() => see(still, !!on), PATIENCE_MS);
  };

  function hold(spot: Spot) {
    if (inside === spot) return;
    inside = spot;
    still.src = stillUrl(spot);
    video.src = spotUrl(spot, light);
  }
  function join() {
    if (on && on.clock() > JUST_S) video.currentTime = on.clock();
  }
  function start() {
    video.muted = !awake;
    video.play().catch((e: Error) => {
      // sound is refused until a key is pressed: it goes on without
      if (e.name !== "NotAllowedError" || video.muted || !on) return;
      awake = false;
      start();
    });
  }

  video.addEventListener("loadedmetadata", join);
  video.addEventListener("playing", () => {
    if (!on) return;
    clearTimeout(late);
    see(still, false);
    if (on.clock() - video.currentTime <= on.behind) return;
    on.behind *= 2;
    video.currentTime = on.clock();
  });
  video.addEventListener("error", () => {
    if (!on) return;
    see(still, true);
    if (on.refused) return;
    on.refused = true;
    const asked = on;
    setTimeout(() => {
      if (on !== asked) return;
      video.load();
      start();
    }, AGAIN_MS);
  });

  return {
    wake() {
      awake = true;
      video.muted = false;
      if (on && video.paused && !video.ended) start();
    },
    load(spots) {
      for (const spot of spots) {
        if (fetched.has(spot)) continue;
        fetched.add(spot);
        fetching = fetching
          .then(() => fetch(spotUrl(spot, light)))
          .then((r) => r.arrayBuffer())
          .then(
            () => {},
            () => void fetched.delete(spot),
          );
      }
    },
    ready(spot) {
      if (!on) hold(spot);
    },
    play(spot, clock) {
      on = { spot, clock, behind: BEHIND_S };
      const waiting = inside === spot && video.readyState >= 1; // its length is known: it can be joined already
      hold(spot);
      if (waiting) join();
      see(root, true);
      see(video, true);
      see(still, false);
      waitForIt();
      start();
    },
    stop() {
      if (!inside) return;
      on = inside = null;
      clearTimeout(late);
      for (const el of [root, video, still]) see(el, false);
      // a television has one decoder, or two: this one is given back
      video.pause();
      video.removeAttribute("src");
      video.load();
      fetched.clear(); // the browser keeps them for some hours only: asked for again before the next break
    },
  };
}
