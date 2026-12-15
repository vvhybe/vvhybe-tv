import { afterEach, describe, expect, it, vi } from "vitest";
import { youTubeMaker, type PlayerEvents } from "./youtube";

/** YouTube's Player class, faked: it keeps what it was given and records the calls made on it. */
function fakeYT() {
  const calls: unknown[][] = [];
  const given: { events?: Record<string, (e?: unknown) => void> } = {};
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
