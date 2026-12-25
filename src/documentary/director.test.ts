import { describe, expect, it } from "vitest";
import { STATE } from "../player/youtube";
import type { Act } from "./break/acts";
import { closingOf } from "./break/plan";
import { LISTING } from "./content/films";
import type { Look } from "./cut/types";
import type { Take } from "./film/cast";
import { createDirector } from "./director";
import { createProgramme } from "./schedule/programme";
import type { Screen } from "./screen";
import { sayFilm } from "./sound/narrators";
import type { Score } from "./sound/score";
import { SPOT_S, type Spot } from "./spots/spots";

const programme = createProgramme(LISTING);
const EVENING = Date.UTC(2026, 11, 25, 20, 30);
const first = programme.at(EVENING);
const next = programme.after(EVENING, 1)[0];
const closing = closingOf(next);
const S = 1000;
/** The first film of the next part of the day. */
const opens = programme.after(EVENING, 12).find((s) => s.opens)!;

/** A television, faked to its edges: the clock, the player (which an advertisement can hold up), the screen. */
function tv(start: number, { ad = 0, failing = [] as string[], slow = 0 } = {}) {
  let now = start;
  let online = true;
  let scale = 1;
  let failed: (code: number) => void = () => {};
  const film = { video: "", at: 0, since: null as number | null, shown: false, level: 1, muted: true, state: -1 };
  const calls: string[] = [];
  const time = () => film.at + (film.since === null ? 0 : Math.max(0, now - film.since) / S);
  const episode = {
    place: () => true,
    show: () => void (film.shown = true),
    hide: () => Object.assign(film, { at: time(), since: null, shown: false, state: STATE.PAUSED }),
    cue: (video: string, at: number) => {
      calls.push(`cue ${video} ${Math.round(at)}`);
      Object.assign(film, { video, at, since: null, state: STATE.CUED });
    },
    play: () => {
      if (now < start + slow * S) return false; // the player is not there yet
      calls.push("play");
      if (failing.includes(film.video)) return (failed(150), true);
      film.since = now + ad * S;
      film.state = STATE.PLAYING;
      return true;
    },
    time,
    state: () => film.state,
    onError: (cb: typeof failed) => void (failed = cb),
    mute: (m: boolean) => void (film.muted = m),
    level: (k: number) => void (film.level = k),
  };
  const seen = { look: null as Look | null, act: null as Pick<Act, "words" | "name"> | null, air: 0, small: false };
  const screen: Screen = {
    look: (l) => void (seen.look = l),
    act: (a) => void (seen.act = a),
    air: (a) => void (seen.air = a?.seen ?? 0),
    tooSmall: (s) => void (seen.small = s),
    drawing: () => !!seen.look,
  };
  let takes: readonly Take[] = [];
  const reel = {
    open: () => void (calls.at(-1) !== "open" && calls.push("open")),
    take: (t: readonly Take[]) => void (takes = t),
    tick: () => {},
    close: () => void calls.push("close"),
  };
  const played: Score[] = [];
  const spots = { on: null as Spot | null, at: 0, ready: null as Spot | null, loaded: [] as Spot[] };
  const sound = {
    wake: () => void calls.push("wake"),
    awake: () => calls.includes("wake"),
    load: () => {},
    play: (s: Score) => void played.push(s),
    stop: () => {},
    forget: () => {},
    close: () => {},
  };
  const d = createDirector({
    clock: { now: () => now },
    programme,
    episode,
    reel,
    sound,
    spots: {
      wake: () => void calls.push("wake spots"),
      load: (all) => void spots.loaded.push(...all),
      ready: (spot) => void (spots.ready = spot),
      play: (spot, clock) => void Object.assign(spots, { on: spot, at: clock() }),
      stop: () => void Object.assign(spots, { on: null, ready: null }),
    },
    screen,
    scale: () => scale,
    online: () => online,
    back: () => void calls.push("back"),
  });
  d.frame();
  return {
    film,
    calls,
    seen,
    played,
    spots,
    d,
    takes: () => takes,
    /** plays on, ten frames a second */
    run(to: number) {
      while (now < to) {
        now = Math.min(to, now + 100);
        d.frame();
      }
    },
    leap(to: number) {
      now = to;
      d.frame();
    },
    set: (o: { online?: boolean; scale?: number }) => {
      online = o.online ?? online;
      scale = o.scale ?? scale;
    },
  };
}

describe("the documentary channel's director", () => {
  it("joins a film where the clock has it, through an eye", () => {
    const at = first.start + 600 * S;
    const t = tv(at);
    expect(t.calls).toContain(`cue ${first.film.video} ${first.film.start + 600}`);
    expect(t.seen.look?.eyes?.a?.of).toBe("human");
    t.run(at + 4 * S);
    expect(t.seen.look).toBeNull(); // the film, alone
    expect(t.film.level).toBe(1);
    expect(t.seen.air).toBe(1);
  });

  it("says the name of a film joined in its middle, once there is sound, the film low meanwhile", () => {
    const at = first.start + 600 * S;
    const t = tv(at);
    t.run(at + 5 * S);
    expect(t.played).toEqual([]); // no key yet
    t.d.key({ key: "Enter" });
    t.run(at + 6 * S);
    expect(t.played.map((p) => p.said[0].clips)).toEqual([sayFilm(first.film)]);
    expect(t.film.level).toBeLessThan(0.5);
    t.run(at + 20 * S);
    expect(t.film.level).toBe(1);
    expect(t.played).toHaveLength(1);
  });

  it("does not name again a film whose break has just told of it", () => {
    const t = tv(next.start - 60 * S);
    t.d.key({ key: "Enter" });
    t.run(next.start + 8 * S);
    expect(t.film).toMatchObject({ video: next.film.video, shown: true, level: 1 });
    expect(t.played.flatMap((p) => p.said.flatMap((x) => x.clips)).filter((c) => c.endsWith("/watching"))).toEqual([]);
  });

  it("starts the film as soon as its player is there", () => {
    const at = first.start + 600 * S;
    const t = tv(at, { slow: 1 });
    t.run(at + 1.4 * S);
    expect(t.film.state).toBe(STATE.PLAYING);
  });

  it("ends a film at its own end, and opens the next on its hour", () => {
    const t = tv(first.ends - 60 * S);
    t.run(first.ends - 0.4 * S);
    expect(t.film.level).toBeLessThan(0.7); // leaving
    t.run(first.ends + 0.5 * S);
    expect(t.film.shown).toBe(false);
    expect(t.spots.on).toBe("leave");
    expect(t.seen.look).toBeNull(); // nothing is drawn over it
    expect(t.seen.air).toBe(0);

    t.run(next.start - 1 * S);
    expect(t.calls).toContain(`cue ${next.film.video} ${next.film.start}`);
    expect(t.spots.on).toBe(closing);
    t.run(next.start + 2 * S);
    expect(t.spots.on).toBeNull();
    expect(t.film).toMatchObject({ video: next.film.video, shown: true });
    expect(t.seen.look).toBeNull();
    expect(t.seen.act).toBeNull();
  });

  it("asks for the next film before the opening, which nothing of YouTube's may hold up", () => {
    const t = tv(first.ends - 60 * S);
    t.run(next.start - (SPOT_S.opening + 2) * S);
    expect(t.calls).toContain(`cue ${next.film.video} ${next.film.start}`);
  });

  it("gives every shot of the break to the reel before the film ends", () => {
    const t = tv(first.ends - 60 * S);
    t.run(first.ends - 5 * S);
    const takes = t.takes();
    expect(takes.length).toBeGreaterThan(8);
    expect(takes.every((k) => k.from >= first.ends - 200 && k.to <= first.until + 200)).toBe(true);
  });

  it("joins a break in its middle, the same one as every other television", () => {
    const at = first.ends + 40 * S;
    const early = tv(first.ends + 1 * S);
    early.run(at);
    const late = tv(at);
    expect(late.seen.look).toEqual(early.seen.look);
    expect(late.played.at(-1)!.said).toEqual(early.played.at(-1)!.said);
  });

  it("lets an advertisement push the film's end back, and still keeps the next film's hour", () => {
    const t = tv(first.ends - 60 * S, { ad: 30 });
    t.run(first.ends + 20 * S);
    expect(t.film.shown).toBe(true);
    t.run(first.ends + 32 * S);
    expect(t.film.shown).toBe(false);
    t.run(next.start + 1 * S);
    expect(t.film.video).toBe(next.film.video);
  });

  it("leaves a film that is too late in time for the way into the next", () => {
    const t = tv(first.ends - 60 * S, { ad: 3600 });
    t.run(first.until - (SPOT_S[closing] + 1) * S);
    expect(t.film.shown).toBe(true);
    t.run(first.until - (SPOT_S[closing] - 1) * S);
    expect(t.film.shown).toBe(false);
    expect(t.spots.on).toBe(closing);
  });

  it("opens each part of the day with the channel's opening", () => {
    const t = tv(opens.start - 60 * S);
    t.run(opens.start - (SPOT_S.opening + 1) * S);
    expect(t.spots).toMatchObject({ on: null, ready: "opening" });
    t.run(opens.start - 1 * S);
    expect(t.spots.on).toBe("opening");
    expect(t.spots.loaded).toContain("opening");
  });

  it("joins one of its own films in its middle, and turns its sound on at the first key", () => {
    const t = tv(opens.start - 10 * S);
    expect(t.spots.on).toBe("opening");
    expect(t.spots.at).toBeCloseTo(SPOT_S.opening - 10, 3);
    t.d.key({ key: "Enter" });
    expect(t.calls).toContain("wake spots");
  });

  it("puts another film of its subject in the place of one that can't play here", () => {
    const at = first.start + 60 * S;
    const t = tv(at, { failing: [first.film.video] });
    t.run(at + 5 * S);
    const standIn = programme.standIn(first, new Set([first.film.video]))!;
    expect(t.film).toMatchObject({ video: standIn.video, shown: true });
  });

  it("goes back to the clock after a sleep", () => {
    const at = first.start + 60 * S;
    const t = tv(at);
    t.run(at + 10 * S);
    t.film.since! += 900 * S; // it stood still
    t.leap(at + 910 * S);
    expect(t.calls.at(-2)).toBe(`cue ${first.film.video} ${Math.round(first.film.start + 970)}`);
  });

  it("goes back to the clock when it is put right, in a break too", () => {
    const t = tv(first.ends + 30 * S);
    t.leap(first.start + 300 * S);
    expect(t.film).toMatchObject({ video: first.film.video, shown: true });
    t.leap(first.ends + 40 * S);
    expect(t.film.shown).toBe(false);
  });

  it("waits with an eye open while the network is gone, and comes back at the clock", () => {
    const at = first.start + 60 * S;
    const t = tv(at);
    t.run(at + 10 * S);
    t.set({ online: false });
    t.run(at + 12 * S);
    expect(t.film.shown).toBe(false);
    expect(t.seen.look?.eyes).toBeTruthy();
    expect(t.seen.act?.words).toHaveLength(1);
    t.set({ online: true });
    t.run(at + 20 * S);
    expect(t.seen.act).toBeNull();
    expect(t.calls).toContain(`cue ${first.film.video} ${Math.round(first.film.start + 72)}`);
  });

  it("turns the sound on at the first key, and leaves at Back", () => {
    const t = tv(first.start + 60 * S);
    t.d.key({ key: "Enter" });
    expect(t.film.muted).toBe(false);
    expect(t.calls).toContain("wake");
    t.d.key({ key: "Escape" });
    expect(t.calls.at(-1)).toBe("back");
  });

  it("stays off on a screen too small for a film", () => {
    const t = tv(first.start + 60 * S);
    t.set({ scale: 0.15 });
    t.run(first.start + 61 * S);
    expect(t.seen).toMatchObject({ small: true, look: null });
    expect(t.film.shown).toBe(false);
  });
});
