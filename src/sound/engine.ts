// Plays the break's music and the cues through Web Audio. The context starts suspended and wakes on the first key;
// every file is fetched once and decoded at load. A file that fails to load leaves its sounds silent, nothing more.
import type { Ident } from "../schedule/types";
import { breakCues, identCues, SFX, type Cue, type Sfx } from "./cues";
import { MUSIC } from "./music";

export type SoundEngine = {
  /** resumes a suspended context, on a key; false where there is no Web Audio */
  wake(): boolean;
  ready(): boolean;
  /** the break's music and cues, joined `from` seconds in */
  break(from: number): void;
  ident(name: Ident): void;
  /** the music's level, set every frame of the break */
  level(v: number): void;
  mute(on: boolean): void;
  stop(): void;
  playing(): boolean;
  set onRun(fn: (() => void) | null);
  /** settles once every file has loaded or failed */
  readonly loaded: Promise<void>;
};

type WithWebkit = typeof globalThis & { webkitAudioContext?: typeof AudioContext };
const defaultContext = () => {
  const AC = globalThis.AudioContext ?? (globalThis as WithWebkit).webkitAudioContext;
  return AC ? new AC() : null;
};

const XF = 0.02; // the crossfade at a cut in the music
const LEAD = 0.03; // how far ahead a score starts, so its first sound isn't late

export function createSound(makeContext: () => AudioContext | null = defaultContext): SoundEngine {
  const ctx = makeContext();
  const buffers: Partial<Record<Sfx | "music", AudioBuffer>> = {};
  type Music = { t0: number; gain: GainNode; srcs: AudioBufferSourceNode[] };
  let out: GainNode | null = null;
  let live: GainNode | null = null;
  let music: Music | null = null;
  let onRun: (() => void) | null = null;

  const loads: Promise<void>[] = [];
  if (ctx) {
    out = ctx.createGain();
    out.connect(ctx.destination);
    ctx.onstatechange = () => void (ctx.state === "running" && onRun?.());
    const load = async (name: Sfx | "music", src: string) => {
      try {
        const res = await fetch(src);
        if (!res.ok) return;
        buffers[name] = await ctx.decodeAudioData(await res.arrayBuffer());
        if (name === "music" && music && !music.srcs.length) schedule(music);
      } catch {
        // left silent
      }
    };
    loads.push(load("music", MUSIC.src));
    for (const [name, src] of Object.entries(SFX) as [Sfx, string | null][]) if (src) loads.push(load(name, src));
  }
  const running = () => !!ctx && ctx.state === "running";

  // the track's parts, each from its own second, crossfaded at a cut
  function schedule(m: Music) {
    const track = buffers.music;
    if (!ctx || !track) return;
    const now = ctx.currentTime - m.t0;
    MUSIC.parts.forEach((p, i) => {
      const end = MUSIC.parts[i + 1]?.at ?? Infinity;
      if (now >= end) return;
      const lead = i > 0 ? XF : 0;
      const start = Math.max(p.at - lead, now + LEAD);
      const offset = p.from + (start - p.at);
      if (offset >= track.duration) return;
      const s = ctx.createBufferSource();
      const g = ctx.createGain();
      s.buffer = track;
      const fadeIn = lead > 0 && start < p.at;
      g.gain.setValueAtTime(fadeIn ? 0 : 1, m.t0 + start);
      if (fadeIn) g.gain.linearRampToValueAtTime(1, m.t0 + p.at);
      if (end !== Infinity) {
        g.gain.setValueAtTime(1, m.t0 + end - XF);
        g.gain.linearRampToValueAtTime(0, m.t0 + end);
      }
      s.connect(g).connect(m.gain);
      s.start(m.t0 + start, offset, end === Infinity ? undefined : end - start + 0.01);
      m.srcs.push(s);
    });
  }

  const fadeOut = (node: GainNode, after: number) => {
    node.gain.setTargetAtTime(0, ctx!.currentTime, 0.03);
    setTimeout(() => node.disconnect(), after);
  };

  function stopMusic() {
    if (!ctx || !music) return;
    const m = music;
    music = null;
    fadeOut(m.gain, 400);
    for (const s of m.srcs) s.stop(ctx.currentTime + 0.25);
  }

  function startMusic(from: number) {
    if (!ctx || !out) return;
    stopMusic();
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(out);
    music = { t0: ctx.currentTime + LEAD - from, gain, srcs: [] };
    schedule(music);
  }

  // a score is its cues in seconds from its start; joining late plays only what is still to come
  function play(cues: Cue[], from = 0) {
    if (!ctx || !out) return;
    if (live) fadeOut(live, 300);
    const bus = ctx.createGain();
    bus.connect(out);
    live = bus;
    const t0 = ctx.currentTime + LEAD - from;
    for (const c of cues) {
      const buf = buffers[c.sfx];
      if (c.t < from - 0.01 || !buf) continue;
      const s = ctx.createBufferSource();
      const g = ctx.createGain();
      s.buffer = buf;
      g.gain.value = c.k;
      s.connect(g).connect(bus);
      s.start(t0 + c.t);
    }
  }

  function stop() {
    stopMusic();
    if (live) fadeOut(live, 300);
    live = null;
  }

  return {
    wake() {
      if (!ctx) return false;
      if (ctx.state === "suspended") void ctx.resume();
      return true;
    },
    ready: running,
    break(from) {
      if (!running()) return;
      startMusic(from);
      play(breakCues(), from);
    },
    ident(name) {
      if (!running()) return;
      stopMusic();
      play(identCues(name));
    },
    level(v) {
      if (ctx && music) music.gain.gain.setTargetAtTime(v, ctx.currentTime, 0.08);
    },
    mute(on) {
      if (ctx && out) out.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.02);
    },
    stop,
    playing: () => !!live || !!music,
    set onRun(fn: (() => void) | null) {
      onRun = fn;
    },
    loaded: Promise.all(loads).then(() => {}),
  };
}
