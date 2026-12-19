import { describe, expect, it } from "vitest";
import { SCHEDULE } from "../content/schedule";
import { airing, identFor, SIGNAL_S, upcoming } from "../schedule/resolve";
import { ONAIR } from "../break/timeline";
import { CREDITS } from "../tv/small";
import type { Airing, Phase, Schedule } from "../schedule/types";
import { createDirector, type Scene, type Screen } from "./director";

const MON = Date.UTC(2026, 11, 14);
const sally = airing(SCHEDULE, MON + (17 * 60 + 15) * 60_000 + 1000)!; // Monday 17:15
const at = (phase: Phase) => sally.start + sally.plan.find((p) => p.phase === phase)!.from * 1000;
const VIDEO = sally.episode.video;
const OTHER = sally.show.episodes.find((e) => e.video !== VIDEO)!.video; // Sally has two

/** A television, faked to the edges: the clock, the player (whose start an ad can hold back), the screen. */
function tv(
  start: number,
  { ad = 0, scale = 1, refused = 0, failing = new Set<string>(), schedule = SCHEDULE, pressed = true } = {},
) {
  let now = start;
  const log: { scene: Scene; at: number }[] = [];
  const calls: unknown[][] = [];
  let failed: (code: number) => void = () => {};
  const ep = { t: 0, state: -1, visible: false, since: null as number | null, played: false, video: "" };
  const episode = {
    place: (r: readonly number[]) => (calls.push(["place", ...r]), true),
    show: () => (ep.visible = true),
    hide: () => {
      ep.t = episode.time();
      ep.since = null;
      ep.visible = false;
    },
    cue: (video: string, s: number) => {
      calls.push(["cue", video, s]);
      Object.assign(ep, { t: s, state: 5, since: null, video });
    },
    play: () => {
      if (!ep.visible) return false;
      calls.push(["play"]);
      if (failing.has(ep.video)) return (failed(150), true); // refused there and then, before play returns
      if (refused-- > 0) return true; // asked, but it stays where it was
      ep.since = now + (ep.played ? 0 : ad); // an ad holds back only its first start
      ep.played = true;
      ep.state = 1;
      return true;
    },
    pause: () => {
      calls.push(["pause"]);
      ep.t = episode.time();
      ep.since = null;
      ep.state = 2;
    },
    time: () => (ep.since === null ? ep.t : ep.t + Math.max(0, now - ep.since) / 1000),
    state: () => ep.state,
    onError: (cb: (code: number) => void) => (failed = cb),
    mute: (on: boolean) => calls.push(["mute", on]),
    level: (k: number) => calls.push(["level", k]),
  };
  const screen = new Proxy({} as Screen, {
    get: (_, k: string) =>
      k === "scene"
        ? (s: Scene) => {
            if (log.at(-1)?.scene !== s) log.push({ scene: s, at: now });
          }
        : k === "switchOn"
          ? (t: number | null) => t !== null && t > 1.3
          : (...args: unknown[]) => calls.push([k, ...args]),
  });
  const stage = {
    ident: (name: string, t: number) => (calls.push(["stage.ident", name, t]), { word: false, out: false }),
    still: () => {},
  };
  const sound = {
    wake: () => (calls.push(["wake"]), true),
    break: (t: number) => calls.push(["sound.break", t]),
    ident: (name: string) => calls.push(["sound.ident", name]),
    stop: () => calls.push(["sound.stop"]),
  };
  let online = true;
  const d = createDirector({
    clock: { now: () => now },
    schedule,
    episode,
    stage,
    sound,
    screen,
    scale: () => scale,
    online: () => online,
    back: () => calls.push(["back"]),
  });
  if (pressed) d.key({ key: "Enter" } as KeyboardEvent);
  d.frame();
  return {
    log,
    calls,
    named: (k: string) => calls.filter((c) => c[0] === k),
    run(ms: number, step = 100) {
      for (const end = now + ms; now < end;) {
        now += step;
        d.frame();
      }
    },
    fail: (code: number) => failed(code),
    press: (key: string) => d.key({ key } as KeyboardEvent),
    setOnline: (v: boolean) => (online = v),
    sceneAt: (s: Scene) => log.find((x) => x.scene === s)?.at,
  };
}

describe("the director", () => {
  it("joins a break at its second", () => {
    const t = tv(at("break") + 12_300);
    const breakPoint = sally.episode.start + (sally.plan[1].to - sally.plan[1].from);
    expect(t.named("cue")).toEqual([["cue", VIDEO, breakPoint]]);
    expect(t.named("play")).toEqual([]);
    expect(t.log.at(-1)?.scene).toBe("break");
    t.run(500);
    const sound = t.named("sound.break");
    expect(sound).toHaveLength(1); // once, at the second it joined
    expect(sound[0][1]).toBeCloseTo(12.3);
    const frames = t.named("breakFrame");
    expect(frames[0][1]).toBeCloseTo(12.3);
    expect(frames.at(-1)![1]).toBeCloseTo(12.8);
  });

  it("ads push the break, credits absorb", () => {
    const t = tv(at("signal"), { ad: 30_000 });
    t.run(sally.plan.at(-1)!.to * 1000 - 1000);
    expect(Math.abs(t.sceneAt("break")! - (at("break") + 30_000))).toBeLessThan(300);
    expect(Math.abs(t.sceneAt("credits")! - (at("credits") + 30_000))).toBeLessThan(300);
    expect(Math.abs(t.sceneAt("ident")! - at("ident"))).toBeLessThan(200); // the slot ends at the clock
    // the episode is cued once, at its start, and never sought forward
    expect(t.named("cue").filter((c) => c[1] === VIDEO)).toEqual([["cue", VIDEO, sally.episode.start]]);
    expect(t.named("seekTo")).toEqual([]);
  }, 60_000); // a whole slot, frame by frame

  describe("the end credits", () => {
    const [nextUp] = upcoming(SCHEDULE, at("credits"), 1);
    const PREVIEW = nextUp.show.face.clip; // the next show's own seconds, as its picture in the break plays them
    const after = (t: ReturnType<typeof tv>, k: string) => t.calls.slice(t.calls.findIndex((c) => c[0] === k));

    it("fades the show out where it is, then plays the next show's own seconds in its place", () => {
      const t = tv(at("credits") - 10_000);
      t.run(10_000 + SIGNAL_S * 1000 + 300); // tuned in ten seconds before them, behind its signal
      expect(t.log.at(-1)?.scene).toBe("credits");
      const start = t.calls.length;
      t.run(600);
      const fade = t.calls.slice(start).filter((c) => c[0] === "level" && (c[1] as number) < 1);
      expect(fade.length).toBeGreaterThan(1); // picture and sound, over half a second
      expect(t.calls.slice(start).filter((c) => c[0] === "place")).toContainEqual(["place", ...ONAIR]); // not squeezed
      t.run(400);
      expect(t.named("cue").at(-1)).toEqual(["cue", PREVIEW.video, PREVIEW.start]);
      const preview = after(t, "pause");
      expect(preview.findIndex((c) => c[0] === "cue")).toBeGreaterThan(0); // the show stops before the next one loads
      expect(preview).toContainEqual(["level", 1]);
      expect(preview).toContainEqual(["play"]);
      t.run(2000);
      expect(t.named("place").at(-1)).toEqual(["place", ...CREDITS]);
      expect(t.log.at(-1)?.scene).toBe("credits");
    });

    it("tuned in during them, plays the next show's seconds, not the end of the show", () => {
      const t = tv(at("credits") + 10_000);
      expect(t.named("cue")).toEqual([["cue", PREVIEW.video, PREVIEW.start]]);
      t.run((SIGNAL_S + 1) * 1000);
      expect(t.log.map((x) => x.scene)).toEqual(["signal", "credits"]);
      expect(t.named("place").at(-1)).toEqual(["place", ...CREDITS]);
    });

    it("a preview that can't play leaves the card up, and the slot ends on time", () => {
      const t = tv(at("credits") + 10_000, { failing: new Set([PREVIEW.video]) });
      t.run((SIGNAL_S + 1) * 1000);
      expect(t.log.at(-1)?.scene).toBe("credits"); // not the signal's static
      t.run(at("ident") - at("credits"));
      expect(t.log.map((x) => x.scene).slice(0, 3)).toEqual(["signal", "credits", "ident"]);
      expect(Math.abs(t.sceneAt("ident")! - at("ident"))).toBeLessThan(200);
    });
  });

  it("plays the break where the clock puts it when nothing holds the episode back", () => {
    const t = tv(at("signal"));
    t.run(at("ident") - at("signal") + 2000);
    expect(t.log.map((x) => x.scene)).toEqual(["signal", "onair", "break", "onair", "next", "credits", "ident"]);
    expect(Math.abs(t.sceneAt("break")! - at("break"))).toBeLessThan(300);
    expect(t.named("sound.break")).toEqual([["sound.break", 0]]);
  }, 60_000); // a whole slot, frame by frame

  it("an episode that can't play shows the signal for 5 s, then the show's next episode, where the clock has the slot", () => {
    const t = tv(at("onair") + 60_000);
    t.run(4000);
    t.fail(150);
    const failedAt = t.log.at(-1)!.at;
    t.run(10_000);
    expect(t.log.map((x) => x.scene)).not.toContain("gap");
    expect(t.log.at(-1)?.scene).toBe("onair");
    const [, video, from] = t.named("cue").at(-1)!;
    expect(video).toBe(OTHER);
    expect(t.log.findLast((x) => x.scene === "onair")!.at - failedAt).toBeGreaterThanOrEqual(5000); // after 5 s of signal
    expect(from as number).toBeGreaterThan(60); // joined a minute and more into the slot, as the clock has it
  });

  it("tunes in by itself, the sound off until the first key turns it on", () => {
    const t = tv(at("onair") + 60_000, { pressed: false });
    t.run(4000);
    expect(t.log.at(-1)?.scene).toBe("onair");
    expect(t.named("wake")).toEqual([]);
    t.press("Enter");
    t.press("Enter");
    expect(t.named("wake")).toHaveLength(1);
    expect(t.named("mute")).toEqual([["mute", false]]);
  });

  describe("a show with an intro", () => {
    const INTRO = { video: "intro", start: 4, end: 34 };
    const withIntro = {
      ...SCHEDULE,
      shows: SCHEDULE.shows.map((x) => (x.id === sally.show.id ? { ...x, intro: INTRO } : x)),
    };
    const cues = (t: ReturnType<typeof tv>) => t.named("cue").map((c) => c.slice(1));

    it("plays the intro after the signal, then the episode from its start, on air throughout", () => {
      const t = tv(sally.start, { schedule: withIntro });
      t.run((SIGNAL_S + 1) * 1000);
      expect(cues(t)).toEqual([[INTRO.video, INTRO.start]]);
      t.run(30_000);
      expect(cues(t)).toEqual([
        [INTRO.video, INTRO.start],
        [VIDEO, sally.episode.start],
      ]);
      expect(t.log.map((x) => x.scene)).toEqual(["signal", "onair"]);
    });

    it("switched on in the intro, joins it where the clock has it, and the episode still breaks", () => {
      const t = tv(sally.start + (SIGNAL_S + 10) * 1000, { schedule: withIntro });
      const [video, from] = cues(t)[0];
      expect(video).toBe(INTRO.video);
      expect(from as number).toBeCloseTo(INTRO.start + 10);
      const toBreak = sally.plan.find((x) => x.phase === "break")!.from - SIGNAL_S; // of the episode
      t.run((SIGNAL_S + 20 + toBreak + 5) * 1000, 500);
      expect(t.named("sound.break")).toHaveLength(1);
    });

    it("in the ident before it, readies the intro", () => {
      let last = sally.start - 1000;
      while (!airing(withIntro, last)) last -= 1000;
      const before = airing(withIntro, last)!; // what airs last before Sally's 17:15
      const ident = before.plan.at(-1)!;
      const t = tv(before.start + ident.from * 1000 - 2000, { schedule: withIntro });
      t.run(3000);
      expect(t.log.at(-1)?.scene).toBe("ident");
      expect(cues(t).at(-1)).toEqual([INTRO.video, INTRO.start]);
    });
  });

  it("in the ident before a gap's short, readies the short, not the slot after it", () => {
    const gumball = airing(SCHEDULE, MON + (13 * 60 + 30) * 60_000 + 1000)!; // Monday 13:30
    const ident = gumball.plan.at(-1)!;
    const short = airing(SCHEDULE, gumball.start + ident.to * 1000)!;
    expect(short.show.shorts?.map((x) => x.video)).toContain(short.episode.video);
    const t = tv(gumball.start + ident.from * 1000 - 2000);
    t.run(3000);
    expect(t.log.at(-1)?.scene).toBe("ident");
    expect(t.named("cue").at(-1)![1]).toBe(short.episode.video);
  });

  it("in a gap's short's last minute, the band's strip fills from none to all", () => {
    // Monday's first gap short with a last minute (a fun fact has none)
    const isShort = (a: Airing | null) =>
      !!a?.show.shorts?.some((x) => x.video === a.episode.video) && a.plan.some((p) => p.phase === "next");
    let t0 = MON + 8 * 3600_000;
    while (!isShort(airing(SCHEDULE, t0))) t0 += 30_000;
    const short = airing(SCHEDULE, t0)!;
    const next = short.plan.find((p) => p.phase === "next")!;
    const t = tv(short.start + (next.from - 5) * 1000);
    t.run((next.to - next.from + 5) * 1000 - 1000);
    const ps = t.named("lastMinute").map((c) => c[3] as number);
    expect(ps.length).toBeGreaterThan(10);
    expect(ps.every(Number.isFinite)).toBe(true);
    expect(ps[0]).toBeLessThan(0.1);
    expect(ps.at(-1)!).toBeGreaterThan(0.9);
  });

  it("a fun fact stays on air to its end, its name on the band, then its ident", () => {
    const fact = { video: "fact1", label: "هل تعلم؟", start: 0, end: 45 };
    const withFacts: Schedule = {
      ...SCHEDULE,
      shows: [
        ...SCHEDULE.shows,
        {
          id: "facts",
          name: "هل تعلم؟",
          from: "قناة",
          face: { poster: "fact1", clip: { video: "fact1", start: 0 } },
          episodes: [],
          shorts: [fact],
          anchor: { date: "2026-12-14", episode: 0 },
        },
      ],
      facts: ["facts"],
    };
    const gumball = airing(withFacts, MON + (13 * 60 + 30) * 60_000 + 1000)!; // Monday 13:30
    const a = airing(withFacts, gumball.start + gumball.plan.at(-1)!.to * 1000 + 1000)!;
    expect(a.show.id).toBe("facts");
    const t = tv(a.start + 500, { schedule: withFacts });
    t.run((a.plan.at(-1)!.from - 0.5) * 1000 + 1000);
    expect(t.log.map((x) => x.scene)).toEqual(["signal", "onair", "ident"]);
    expect(t.named("lastMinute")).toEqual([]);
    expect(t.named("band").at(-1)![1]).toMatchObject({ name: "هل تعلم؟" });
  });

  it("an episode refused the moment it's asked to play goes to its stand-in, never on air", () => {
    const t = tv(at("signal"), { failing: new Set([VIDEO]) });
    t.run(4000 + 10_000);
    expect(t.log.map((x) => x.scene)).toEqual(["signal", "onair"]);
    expect(t.sceneAt("onair")! - at("signal")).toBeGreaterThan((SIGNAL_S + 5) * 1000); // its signal, then 5 s more
    expect(t.named("cue").map((c) => c[1])).toEqual([VIDEO, OTHER]);
  });

  it("when none of the show's episodes can play, the next slot's face until it starts", () => {
    const t = tv(at("onair") + 60_000);
    t.run(4000);
    t.fail(150);
    t.run(10_000);
    t.fail(101); // its stand-in can't play either
    t.run(6000);
    expect(t.log.at(-1)?.scene).toBe("gap");
    expect(t.named("breakStart").at(-1)![1]).toMatchObject({ next: { show: { id: "fixies" }, at: "17:45" } });
    t.run(MON + (17 * 60 + 45) * 60_000 - (at("onair") + 80_000) + 500, 1000);
    expect(t.log.at(-1)?.scene).toBe("signal"); // the next slot tunes in
  });

  it("a TV left on through the last slot goes from its gap to sleep at closing time", () => {
    const t = tv(MON + (22 * 60 + 45) * 60_000);
    t.run(20 * 60_000, 1000);
    const close = MON + 23 * 3_600_000;
    expect(t.log.map((x) => x.scene)).toContain("gap");
    expect(t.log.at(-1)?.scene).toBe("asleep");
    expect(t.sceneAt("asleep")! - close).toBeLessThanOrEqual(1000);
  });

  it("an episode that doesn't start playing is asked again, until it plays", () => {
    const t = tv(at("signal"), { refused: 2 });
    t.run(4000 + 8000);
    expect(t.log.map((x) => x.scene)).toContain("onair");
    expect(t.named("play").length).toBeGreaterThanOrEqual(3);
    const ep = t.named("cue").at(-1)!;
    expect(ep[1]).toBe(VIDEO);
  });

  it("idents follow the schedule's choice, with their sound", () => {
    const t = tv(at("ident") - 1000);
    t.run(2000);
    const name = identFor(SCHEDULE, sally);
    expect(t.named("sound.ident")).toEqual([["sound.ident", name]]);
    expect(t.named("stage.ident").every((c) => c[1] === name)).toBe(true);
  });

  it("offline shows the signal, and back online it rejoins at the clock", () => {
    const t = tv(at("onair") + 60_000);
    t.run(4000);
    t.setOnline(false);
    t.run(1000);
    expect(t.log.at(-1)?.scene).toBe("signal");
    const cues = t.named("cue").length;
    t.setOnline(true);
    t.run(200);
    expect(t.named("cue").length).toBe(cues + 1);
    expect(t.named("cue").at(-1)![2]).toBeCloseTo(65.2 + (sally.episode.start - 0), 0);
  });
});
