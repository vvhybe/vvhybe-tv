import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSound } from "./engine";
import type { Score } from "./score";

type Start = { src: string; when: number; offset?: number };

/** A stand-in for Web Audio: it records what is started when. Every clip lasts a second, the music a minute. */
function fakeAudio(state: AudioContextState = "running") {
  const starts: Start[] = [];
  const stopped: string[] = [];
  const targets: { v: number; at: number }[] = [];
  const node = () => ({ connect: <T>(n: T) => n, disconnect: () => {} });
  const param = () => ({
    setValueAtTime: () => {},
    linearRampToValueAtTime: () => {},
    setTargetAtTime: (v: number, at: number) => void targets.push({ v, at }),
  });
  const ctx = {
    currentTime: 100,
    state,
    destination: node(),
    onstatechange: null as null | (() => void),
    async resume() {
      ctx.state = "running";
      ctx.onstatechange?.();
    },
    async close() {
      ctx.state = "closed";
    },
    createGain: () => ({ ...node(), gain: param() }),
    createBufferSource() {
      const s = {
        ...node(),
        loop: false,
        buffer: null as null | { src: string },
        start: (when: number, offset?: number) => void starts.push({ src: s.buffer!.src, when, offset }),
        stop: (when: number) => void (when < ctx.currentTime + 0.5 && stopped.push(s.buffer!.src)),
      };
      return s;
    },
    decodeAudioData: async (b: { src: string }) => ({ src: b.src, duration: b.src.includes("music") ? 60 : 1 }),
  };
  return { ctx, starts, stopped, targets, make: () => ctx as unknown as AudioContext };
}

const SCORE: Score = {
  said: [
    { at: 2, clips: ["warm/a"] },
    { at: 5, clips: ["warm/night", "warm/h10", "warm/m5"] },
  ],
  music: { src: "/music/quiet.mp3", from: -1, in: [0, 1], out: [8, 9] },
  under: 0.3,
};
const settled = () => new Promise((r) => setTimeout(r, 0));
let missing: string[] = [];

beforeEach(() => {
  missing = [];
  vi.stubGlobal("fetch", async (src: string) => ({
    ok: !missing.includes(src),
    arrayBuffer: async () => ({ src }),
  }));
});
afterEach(() => vi.unstubAllGlobals());

describe("the documentary channel's sound", () => {
  it("says a sentence's clips one after another, with a breath between them", async () => {
    const audio = fakeAudio();
    createSound(audio.make).play(SCORE, () => 0);
    await settled();
    const said = audio.starts.filter((s) => s.src.startsWith("/voice"));
    expect(said.map((s) => s.src)).toEqual([
      "/voice/warm/a.mp3",
      "/voice/warm/night.mp3",
      "/voice/warm/h10.mp3",
      "/voice/warm/m5.mp3",
    ]);
    expect(said.map((s) => +(s.when - 100).toFixed(2))).toEqual([2, 5, 6.12, 7.24]);
    expect(audio.targets.map((t) => t.v)).toEqual([0.3, 1, 0.3, 1]);
  });

  it("joins a piece in its middle: the music from where it is, no line already begun", async () => {
    const audio = fakeAudio();
    createSound(audio.make).play(SCORE, () => 4);
    await settled();
    expect(audio.starts.find((s) => s.src === "/music/quiet.mp3")).toMatchObject({ when: 100, offset: 5 });
    expect(audio.starts.some((s) => s.src.endsWith("/a.mp3"))).toBe(false);
    expect(audio.starts.some((s) => s.src.endsWith("/night.mp3"))).toBe(true);
  });

  it("joins a tape where the piece is", async () => {
    const audio = fakeAudio();
    const tape: Score = { said: [{ at: 2, clips: ["dark/opening"], tape: true }], under: 0.3 };
    createSound(audio.make).play(tape, () => 2.6);
    await settled();
    expect(audio.starts).toHaveLength(1);
    expect(audio.starts[0].offset).toBeCloseTo(0.6);
  });

  it("waits for a key, then begins from the second the piece has come to", async () => {
    const audio = fakeAudio("suspended");
    let t = 0;
    const sound = createSound(audio.make);
    sound.play(SCORE, () => t);
    await settled();
    expect(audio.starts).toEqual([]);
    t = 3;
    sound.wake();
    await settled();
    expect(audio.starts.find((s) => s.src === "/music/quiet.mp3")).toMatchObject({ offset: 4 });
    expect(audio.starts.some((s) => s.src.endsWith("/a.mp3"))).toBe(false);
  });

  it("says the rest where a recording is missing, and nothing after it is stopped", async () => {
    missing = ["/voice/warm/h10.mp3", "/music/quiet.mp3"];
    const audio = fakeAudio();
    const sound = createSound(audio.make);
    sound.play(SCORE, () => 0);
    await settled();
    expect(audio.starts.map((s) => s.src)).toEqual([
      "/voice/warm/a.mp3",
      "/voice/warm/night.mp3",
      "/voice/warm/m5.mp3",
    ]);
    audio.starts.length = 0;
    sound.play(SCORE, () => 0);
    sound.stop();
    await settled();
    expect(audio.starts).toEqual([]);
  });

  it("lets him end his sentence over the next piece, the music gone, and cuts one that is far from its end", async () => {
    const audio = fakeAudio();
    const sound = createSound(audio.make);
    sound.play(SCORE, () => 0); // its last word ends at 8.24
    await settled();
    audio.ctx.currentTime = 107;
    sound.play({ said: [], under: 1 }, () => 0);
    expect(audio.stopped).toEqual(["/music/quiet.mp3"]);

    sound.play(SCORE, () => 0);
    await settled();
    audio.stopped.length = 0;
    sound.play({ said: [], under: 1 }, () => 0);
    expect(audio.stopped).toContain("/voice/warm/night.mp3");
  });

  it("lets the browser's sound go when the channel is left, once it has faded", async () => {
    vi.useFakeTimers();
    try {
      const audio = fakeAudio();
      const sound = createSound(audio.make);
      sound.play(SCORE, () => 0);
      await vi.advanceTimersByTimeAsync(0);
      sound.close();
      expect(audio.stopped).toContain("/music/quiet.mp3");
      expect(audio.ctx.state).toBe("running"); // still fading
      await vi.advanceTimersByTimeAsync(1000);
      expect(audio.ctx.state).toBe("closed");
    } finally {
      vi.useRealTimers();
    }
  });

  it("is silent, not broken, where there is no Web Audio", () => {
    const sound = createSound(() => null);
    expect(() => {
      sound.load([SCORE]);
      sound.play(SCORE, () => 0);
      sound.wake();
      sound.stop();
      sound.close();
    }).not.toThrow();
  });
});
