import { afterEach, describe, expect, it, vi } from "vitest";
import { fakeYouTube } from "./fake.test-helpers";
import { placePlayer, youTubeMaker, type PlayerEvents } from "./youtube";

/** YouTube's Player class, faked: it keeps what it was given and records the calls made on it. */
function fakeYT() {
  const calls: unknown[][] = [];
  const given: { events?: Record<string, (e?: unknown) => void>; playerVars?: Record<string, number> } = {};
  class Player {
    constructor(_el: unknown, o: typeof given) {
      Object.assign(given, o);
    }
    setOption(...args: unknown[]) {
      calls.push(["setOption", ...args]);
    }
    unloadModule(name: string) {
      calls.push(["unloadModule", name]);
    }
  }
  return { YT: { Player } as never, calls, given };
}

const events: PlayerEvents = { onReady() {}, onStateChange() {}, onError() {} };

describe("YouTube's player", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("takes the captions away each time YouTube loads them", () => {
    vi.stubGlobal("document", { createElement: () => ({}) });
    const { YT, calls, given } = fakeYT();
    youTubeMaker(YT)({ append() {} } as never, events);
    expect(calls).toEqual([]);
    given.events!.onApiChange!(); // the captions module loaded, with the first video
    given.events!.onApiChange!(); // and again with the next one
    const off = [
      ["setOption", "captions", "track", {}],
      ["unloadModule", "captions"],
    ];
    expect(calls).toEqual([...off, ...off]);
  });
});

describe("a player made", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("starts muted: before a key, a browser plays a video by itself only without sound", () => {
    vi.stubGlobal("document", { createElement: () => ({}) });
    const { YT, given } = fakeYT();
    youTubeMaker(YT)({ append() {} } as never, events);
    expect(given.playerVars?.mute).toBe(1);
  });
});

describe("placing the player", () => {
  it("reaches past its picture above and below, where YouTube draws its title and its logo", () => {
    const yt = fakeYouTube();
    placePlayer(yt.host, yt.make(yt.host, events), [96, 84, 1728, 972]);
    expect(yt.calls).toEqual([["setSize", 1728, 972 + 2 * 117]]); // 12% of the picture's height, each side
    expect(yt.host.style).toMatchObject({ left: "96px", top: "84px", width: "1728px", height: "972px" });
  });

  it("reaches at least 72 px on a small picture, where YouTube's title is no smaller", () => {
    const yt = fakeYouTube();
    placePlayer(yt.host, yt.make(yt.host, events), [560, 200, 800, 450]);
    expect(yt.calls).toEqual([["setSize", 800, 450 + 2 * 72]]);
    expect(yt.host.style).toMatchObject({ width: "800px", height: "450px" });
  });
});
