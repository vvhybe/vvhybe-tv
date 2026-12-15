import { afterEach, describe, expect, it, vi } from "vitest";
import { breakCues } from "./cues";
import { createSound } from "./engine";
import { MUSIC } from "./music";

type Start = { src: string; when: number; offset?: number; duration?: number };
type Ramp = { kind: string; v: number; at: number };

// a stand-in for Web Audio that records what is started when, and refuses to make a sound of its own
function fakeAudio() {
  const starts: Start[] = [];
  const ramps: Ramp[][] = [];
  const param = () => {
    const log: Ramp[] = [];
    ramps.push(log);
    return {
      value: 1,
      setValueAtTime: (v: number, at: number) => void log.push({ kind: "set", v, at }),
      linearRampToValueAtTime: (v: number, at: number) => void log.push({ kind: "ramp", v, at }),
      setTargetAtTime: (v: number, at: number) => void log.push({ kind: "target", v, at }),
    };
  };
  const node = () => ({ connect: <T>(n: T) => n, disconnect: () => {} });
  const ctx = {
    currentTime: 100,
    state: "running" as AudioContextState,
    destination: node(),
    onstatechange: null as null | (() => void),
    resume: vi.fn(async () => {}),
    createGain: () => ({ ...node(), gain: param() }),
    createBufferSource() {
      const s = {
        ...node(),
        buffer: null as null | { src: string; duration: number },
        start: (when: number, offset?: number, duration?: number) =>
          void starts.push({ src: s.buffer!.src, when, offset, duration }),
        stop: () => {},
      };
      return s;
    },
    createOscillator: vi.fn(() => {
      throw new Error("the channel never makes its own sounds");
    }),
    decodeAudioData: async (b: { src: string }) => ({ src: b.src, duration: b.src.includes("music") ? 180 : 2 }),
  };
  return { ctx, starts, ramps };
}

const serve = (missing: string[] = []) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async (src: string) => ({ ok: !missing.includes(src), status: 404, arrayBuffer: async () => ({ src }) })),
  );

async function setUp(missing: string[] = []) {
  serve(missing);
  const audio = fakeAudio();
  const sound = createSound(() => audio.ctx as unknown as AudioContext);
  await sound.loaded;
  return { ...audio, sound };
}

afterEach(() => vi.unstubAllGlobals());

describe("the sound engine", () => {
  it("plays the music in two parts, crossfaded over 20 ms at 34.54", async () => {
    const { sound, starts, ctx } = await setUp();
    sound.break(0);
    const t0 = ctx.currentTime + 0.03;
    const music = starts.filter((s) => s.src === MUSIC.src);
    expect(music).toHaveLength(2);
    expect(music[0].when).toBeCloseTo(t0);
    expect(music[0].offset).toBeCloseTo(3.355);
    expect(music[1].when).toBeCloseTo(t0 + 34.54);
    expect(music[1].offset).toBeCloseTo(58.075 - 0.02);
  });

  it("plays every cue of a break joined at its start", async () => {
    const { sound, starts } = await setUp();
    sound.break(0);
    expect(starts.filter((s) => s.src.startsWith("/sfx/"))).toHaveLength(22);
  });

  it("plays only what is still to come when joined late", async () => {
    const { sound, starts, ctx } = await setUp();
    sound.break(10);
    const sfx = starts.filter((s) => s.src.startsWith("/sfx/"));
    expect(sfx).toHaveLength(breakCues().filter((c) => c.t >= 10 - 0.01).length);
    expect(Math.min(...sfx.map((s) => s.when))).toBeGreaterThanOrEqual(ctx.currentTime);
    const music = starts.filter((s) => s.src === MUSIC.src);
    expect(music[0].offset).toBeCloseTo(3.355 + 10);
  });

  it("runs without the music file", async () => {
    const { sound, starts } = await setUp([MUSIC.src]);
    expect(() => sound.break(0)).not.toThrow();
    expect(starts.filter((s) => s.src === MUSIC.src)).toHaveLength(0);
    expect(starts.filter((s) => s.src.startsWith("/sfx/"))).toHaveLength(22);
  });

  it("stays quiet until the context runs, and wakes it on a key", async () => {
    const { sound, starts, ctx } = await setUp();
    ctx.state = "suspended";
    sound.break(0);
    expect([sound.ready(), starts.length]).toEqual([false, 0]);
    expect(sound.wake()).toBe(true);
    expect(ctx.resume).toHaveBeenCalled();
  });

  it("plays an ident's logo and stops what was playing", async () => {
    const { sound, starts } = await setUp();
    sound.break(0);
    expect(sound.playing()).toBe(true);
    sound.ident("spin");
    expect(starts.at(-1)?.src).toBe("/sfx/xylophone-logo.wav");
    sound.stop();
    expect(sound.playing()).toBe(false);
  });

  it("never makes a sound of its own", async () => {
    const { sound, ctx } = await setUp();
    sound.break(0);
    sound.ident("drop");
    sound.level(0.3);
    sound.mute(true);
    expect(ctx.createOscillator).not.toHaveBeenCalled();
  });

  it("does nothing where there is no Web Audio", () => {
    serve();
    const sound = createSound(() => null);
    expect([sound.wake(), sound.ready(), sound.playing()]).toEqual([false, false, false]);
    expect(() => sound.break(0)).not.toThrow();
  });
});
