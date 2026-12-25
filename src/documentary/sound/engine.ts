// Plays scores through Web Audio, on the clock of the piece they belong to. The sound may be woken at any second of
// one: it starts from where the piece is then, and a line already begun is left out rather than cut into. A recording
// that is missing leaves its own silence, nothing more.
import { clipUrl, type Score } from "./score";

export type Sound = {
  /** on a key: browsers allow sound from then on */
  wake(): void;
  /** it may be heard */
  awake(): boolean;
  /** fetches what these scores need, ahead of time */
  load(scores: readonly Score[]): void;
  /** plays a score; `clock` tells the second of the piece it belongs to */
  play(score: Score, clock: () => number): void;
  stop(): void;
  /** lets go of everything it has fetched but is not playing */
  forget(): void;
  /** stops, and gives the browser its sound back: it keeps only so many open */
  close(): void;
};

type WithWebkit = typeof globalThis & { webkitAudioContext?: typeof AudioContext };
const defaultContext = () => {
  const AC = globalThis.AudioContext ?? (globalThis as WithWebkit).webkitAudioContext;
  return AC ? new AC() : null;
};

/** The breath between two clips of one sentence. */
const BREATH_S = 0.12;
/** How far a sentence may run on into the next piece, before anything is said there. */
const FINISH_S = 2.2;
/** What stops has gone silent after this long. */
const HUSHED_MS = 600;
/** A line this late is not begun. */
const LATE_S = 0.4;

export function createSound(makeContext: () => AudioContext | null = defaultContext): Sound {
  const ctx = makeContext();
  const kept = new Map<string, Promise<AudioBuffer | null>>();
  type Playing = {
    score: Score;
    clock: () => number;
    voice: GainNode;
    music: GainNode;
    /** what was started, and when, by the context's time */
    said: { source: AudioBufferSourceNode; at: number }[];
    played: AudioBufferSourceNode[];
    begun: boolean;
  };
  let on: Playing | null = null;

  async function decoded(url: string) {
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      return await ctx!.decodeAudioData(await res.arrayBuffer());
    } catch {
      return null; // left silent
    }
  }
  const buffer = (url: string) => {
    let b = kept.get(url);
    if (!b) kept.set(url, (b = decoded(url)));
    return b;
  };
  const running = () => ctx?.state === "running";

  /** Starts what is still to come of the score that is on. */
  function begin(p: Playing) {
    if (!ctx || p.begun || !running()) return;
    p.begun = true;
    const { score, clock } = p;
    /** the context's time at a second of the piece's clock */
    const when = (s: number) => ctx.currentTime + (s - clock());

    const duck = ctx.createGain();
    duck.connect(p.music);
    const { music } = score;
    if (music)
      void buffer(music.src).then((b) => {
        const now = clock();
        if (!b || on !== p || now >= music.out[1]) return;
        const level = music.level ?? 1;
        const fade = ctx.createGain();
        const s = ctx.createBufferSource();
        s.buffer = b;
        s.loop = !!music.bed;
        const start = Math.max(now, music.in[0]);
        const into = (t: number) =>
          level * Math.min(1, Math.max(0, (t - music.in[0]) / Math.max(0.01, music.in[1] - music.in[0])));
        fade.gain.setValueAtTime(into(start), when(start));
        fade.gain.linearRampToValueAtTime(level, when(Math.max(start + 0.05, music.in[1])));
        fade.gain.setValueAtTime(level, when(Math.max(start + 0.06, music.out[0])));
        fade.gain.linearRampToValueAtTime(0, when(music.out[1]));
        s.connect(fade).connect(duck);
        const offset = start - music.from;
        s.start(when(start), music.bed ? offset % b.duration : Math.max(0, offset));
        s.stop(when(music.out[1]) + 0.05);
        p.played.push(s);
      });

    for (const { at: asked, clips, tape } of score.said)
      void Promise.all(clips.map((c) => buffer(clipUrl(c)))).then((buffers) => {
        const late = clock() - asked;
        if (on !== p || (late > LATE_S && !tape)) return;
        const missed = tape ? Math.max(0, late) : 0;
        let t = Math.max(asked, clock());
        const from = t;
        for (const b of buffers) {
          if (!b || b.duration <= missed) continue;
          const s = ctx.createBufferSource();
          s.buffer = b;
          s.connect(p.voice);
          const at = when(t);
          s.start(at, missed);
          p.said.push({ source: s, at });
          t += b.duration - missed + BREATH_S;
        }
        if (t === from) return;
        // the music steps back for him, and comes forward again when he has done
        duck.gain.setTargetAtTime(score.under, when(Math.max(clock(), from - 0.25)), 0.09);
        duck.gain.setTargetAtTime(1, when(t), 0.28);
      });
  }

  const hush = (g: GainNode) => {
    g.gain.setTargetAtTime(0, ctx!.currentTime, 0.05);
    setTimeout(() => g.disconnect(), HUSHED_MS);
  };

  function stop() {
    if (!ctx || !on) return;
    const p = on;
    on = null;
    for (const s of [...p.played, ...p.said.map((x) => x.source)]) s.stop(ctx.currentTime + 0.4);
    hush(p.music);
    hush(p.voice);
  }

  /** Makes way for the next piece: the music goes, but he ends the sentence he has begun. */
  function giveWay() {
    if (!ctx || !on) return;
    const { music, played, said, voice } = on;
    on = null;
    for (const s of played) s.stop(ctx.currentTime + 0.4);
    hush(music);
    const last = said.reduce((end, { source, at }) => Math.max(end, at + (source.buffer?.duration ?? 0)), 0);
    if (last - ctx.currentTime <= FINISH_S) return void setTimeout(() => voice.disconnect(), (FINISH_S + 1) * 1000);
    for (const { source } of said) source.stop(ctx.currentTime + 0.4);
    hush(voice);
  }

  if (ctx) ctx.onstatechange = () => void (running() && on && begin(on));

  return {
    wake() {
      if (ctx?.state === "suspended") void ctx.resume();
    },
    awake: running,
    load(scores) {
      if (!ctx) return;
      for (const { said, music } of scores) {
        for (const s of said) for (const c of s.clips) void buffer(clipUrl(c));
        if (music) void buffer(music.src);
      }
    },
    play(score, clock) {
      giveWay();
      if (!ctx) return;
      const [voice, music] = [ctx.createGain(), ctx.createGain()];
      for (const g of [voice, music]) g.connect(ctx.destination);
      on = { score, clock, voice, music, said: [], played: [], begun: false };
      begin(on);
    },
    stop,
    forget: () => kept.clear(),
    close() {
      stop();
      kept.clear();
      if (ctx) setTimeout(() => void ctx.close(), HUSHED_MS);
    },
  };
}
