import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSpotPlayer, type SpotView } from "./player";

/** A video element, faked to what the player asks of it; its pictures move when the test says so. */
function screen({ refusesSound = false, light = false } = {}) {
  const heard = new Map<string, () => void>();
  const calls: string[] = [];
  const video = {
    style: { visibility: "hidden" },
    src: "",
    currentTime: 0,
    readyState: 0,
    paused: true,
    ended: false,
    muted: true,
    addEventListener: (name: string, f: () => void) => void heard.set(name, f),
    play() {
      calls.push(video.muted ? "play muted" : "play");
      if (refusesSound && !video.muted) return Promise.reject(Object.assign(new Error(), { name: "NotAllowedError" }));
      video.paused = false;
      return Promise.resolve();
    },
    pause: () => void (video.paused = true),
    removeAttribute: () => void (video.src = ""),
    load: () => void calls.push("given back"),
  };
  const [root, still] = [0, 1].map(() => ({ style: { visibility: "hidden" }, src: "" }));
  const view = { root, video, still } as unknown as SpotView;
  return {
    player: createSpotPlayer(view, light),
    root,
    video,
    still,
    calls,
    tell: (name: string) => heard.get(name)!(),
  };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the player of the channel's own films", () => {
  it("plays one from its beginning, and gives the television its decoder back", () => {
    const s = screen();
    s.player.play("leave", () => 0.1);
    s.tell("loadedmetadata");
    s.tell("playing");
    expect(s.video).toMatchObject({ src: "/onair/leave.mp4", currentTime: 0 });
    expect([s.root, s.video, s.still].map((e) => e.style.visibility)).toEqual(["visible", "visible", "hidden"]);
    s.player.stop();
    expect(s.video.src).toBe("");
    expect(s.calls.at(-1)).toBe("given back");
    expect([s.root, s.video, s.still].map((e) => e.style.visibility)).toEqual(["hidden", "hidden", "hidden"]);
  });

  it("joins one where the clock is, whether it stood ready or not", () => {
    const cold = screen();
    cold.player.play("opening", () => 12);
    cold.tell("loadedmetadata");
    expect(cold.video.currentTime).toBe(12);
    const ready = screen();
    ready.player.ready("opening");
    ready.video.readyState = 4;
    ready.player.play("opening", () => 12);
    expect(ready.video.currentTime).toBe(12);
  });

  it("goes to the clock when it was held up, and does not chase it on a slow network", () => {
    const s = screen();
    let t = 0;
    s.player.play("opening", () => t);
    t = 3;
    s.tell("playing");
    expect(s.video.currentTime).toBe(3);
    t = 4.5; // looking for the place took a second and a half
    s.tell("playing");
    expect(s.video.currentTime).toBe(3);
  });

  it("shows its still where it does not come, until it does", () => {
    const s = screen();
    s.player.play("sky", () => 0);
    expect(s.still.style.visibility).toBe("hidden");
    vi.advanceTimersByTime(1600);
    expect(s.still).toMatchObject({ src: "/onair/sky.jpg", style: { visibility: "visible" } });
    s.tell("playing");
    expect(s.still.style.visibility).toBe("hidden");
    s.tell("error");
    expect(s.still.style.visibility).toBe("visible");
  });

  it("asks once more for one that is refused: the television may not have let go of the film before it", () => {
    const s = screen();
    s.player.play("leave", () => 1);
    s.tell("error");
    vi.advanceTimersByTime(1000);
    expect(s.calls).toEqual(["play muted", "given back", "play muted"]);
    s.tell("error");
    vi.advanceTimersByTime(5000);
    expect(s.calls).toHaveLength(3);
    expect(s.still.style.visibility).toBe("visible");
  });

  it("does not ask again for one whose time is over", () => {
    const s = screen();
    s.player.play("leave", () => 1);
    s.tell("error");
    s.player.stop();
    vi.advanceTimersByTime(1000);
    expect(s.calls).toEqual(["play muted", "given back"]);
  });

  it("plays the light ones where the television can do no more", () => {
    const s = screen({ light: true });
    s.player.play("sky", () => 0);
    expect(s.video.src).toBe("/onair/light/sky.mp4");
  });

  it("has no sound until a key, and goes on without it where the browser still refuses", async () => {
    const s = screen();
    s.player.play("sky", () => 0);
    expect(s.calls).toEqual(["play muted"]);
    s.player.wake();
    expect(s.video.muted).toBe(false);

    const refusing = screen({ refusesSound: true });
    refusing.player.wake();
    refusing.player.play("sky", () => 0);
    await vi.advanceTimersByTimeAsync(1);
    expect(refusing.calls).toEqual(["play", "play muted"]);
  });

  it("fetches them one after another, once for each break, and again if one did not come", async () => {
    const asked: string[] = [];
    let down = true;
    vi.stubGlobal("fetch", async (url: string) => {
      asked.push(url);
      if (down) throw new Error("no network");
      return { arrayBuffer: async () => new ArrayBuffer(8) };
    });
    const { player } = screen();
    player.load(["leave"]);
    await vi.advanceTimersByTimeAsync(1);
    down = false;
    player.load(["leave", "enter"]);
    player.load(["leave", "enter"]);
    await vi.advanceTimersByTimeAsync(1);
    expect(asked).toEqual(["/onair/leave.mp4", "/onair/leave.mp4", "/onair/enter.mp4"]);
  });
});
