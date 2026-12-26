import { describe, expect, it } from "vitest";
import { STATE, type MakePlayer, type PlayerEvents } from "../../player/youtube";
import type { Picture, Shot } from "../cut/types";
import { createReel } from "./reel";

type El = HTMLElement & { src?: string };
const el = () =>
  ({
    style: {} as Record<string, string>,
    remove: () => {},
    removeAttribute(this: Record<string, unknown>, name: string) {
      delete this[name];
    },
  }) as unknown as El;

/** YouTube's players, faked: each remembers what it was sent to, and plays when it is told it does. */
function fakes(count: number, { pictures = 2 } = {}) {
  const made: { events: PlayerEvents; state: number; time: number; loads: unknown[]; paused: number; box: El }[] = [];
  const make: MakePlayer = (host, events) => {
    const p = { events, state: -1, time: 0, loads: [] as unknown[], paused: 0, box: host as El };
    made.push(p);
    return {
      loadVideoById: (o: { videoId: string; startSeconds?: number }) => {
        p.loads.push([o.videoId, +o.startSeconds!.toFixed(2)]);
        p.time = o.startSeconds!;
      },
      seekTo: (s: number) => void p.loads.push(["seek", +s.toFixed(2)]),
      pauseVideo: () => void p.paused++,
      playVideo: () => {},
      setSize: () => {},
      getCurrentTime: () => p.time,
      getPlayerState: () => p.state,
    } as unknown as ReturnType<MakePlayer>;
  };
  const stills = Array.from({ length: pictures }, el) as unknown as HTMLImageElement[];
  const room = el();
  return { made, stills, room, reel: createReel({ room, stills, makeBox: el }, make, () => count) };
}
const shot = (video: string, at: number): Shot => ({ video, at, from: 0, to: 2, still: 2 });
const whole = (s: Shot, o = 1): Picture => ({ shot: s, o, k: 1, x: 0, y: 0 });
const onTop = (e: { style: { zIndex: string } }) => Number(e.style.zIndex) > 1;

describe("the reel", () => {
  const a = shot("aaa", 100);

  it("sends a player ahead, so that it is at the shot's second when the shot comes", () => {
    const { reel, made } = fakes(1);
    reel.take([{ shot: a, from: 5000, to: 7000 }]);
    made[0].events.onReady();
    reel.tick(1000);
    expect(made[0].loads).toEqual([]);
    reel.tick(2000);
    expect(made[0].loads).toEqual([["aaa", 97]]);
  });

  it("shows the film where it runs, and its still where it does not", () => {
    const { reel, made, stills } = fakes(1);
    reel.take([{ shot: a, from: 5000, to: 7000 }]);
    made[0].events.onReady();
    reel.tick(2000);
    reel.show([whole(a)], 5000);
    expect(onTop(stills[0])).toBe(true);
    expect(stills[0].src).toContain("/aaa/");
    // it arrives late, and takes its shot over
    Object.assign(made[0], { state: STATE.PLAYING, time: 100.4 });
    reel.show([whole(a)], 5500);
    expect(onTop(made[0].box)).toBe(true);
    expect(onTop(stills[0])).toBe(false);
  });

  it("darkens a lettered still that stands behind our words, and the next one no more", () => {
    const { reel, stills } = fakes(0);
    reel.take([]);
    reel.show([whole({ ...a, dim: true })], 0);
    expect(Number(stills[0].style.opacity)).toBeCloseTo(0.35); // over the plate, which is black
    reel.show([whole(shot("bbb", 5))], 1);
    expect(Number(stills[0].style.opacity)).toBe(1);
  });

  it("never shows a film that is somewhere else in itself", () => {
    const { reel, made, stills } = fakes(1);
    reel.take([{ shot: a, from: 5000, to: 7000 }]);
    made[0].events.onReady();
    reel.tick(2000);
    Object.assign(made[0], { state: STATE.PLAYING, time: 3 });
    reel.show([whole(a)], 5000);
    expect(onTop(stills[0])).toBe(true);
  });

  it("dissolves one picture into another, each on a place of its own", () => {
    const { reel, stills } = fakes(0);
    const b = shot("bbb", 5);
    reel.take([]);
    reel.show([whole(a), whole(b, 0.4)], 0);
    expect(stills.map((s) => s.src)).toEqual([expect.stringContaining("/aaa/"), expect.stringContaining("/bbb/")]);
    expect(Number(stills[1].style.zIndex)).toBeGreaterThan(Number(stills[0].style.zIndex));
    expect(stills[1].style.opacity).toBe("0.4");
    reel.show([], 1);
    expect(stills.some(onTop)).toBe(false);
  });

  it("has the stills of the next shots ready under the plate before they come", () => {
    const { reel, stills } = fakes(0, { pictures: 3 });
    const shots = ["aaa", "bbb", "aaa", "ccc", "ddd"].map((v) => shot(v, 5));
    reel.take(shots.map((s, i) => ({ shot: s, from: 1000 * i, to: 1000 * (i + 1) })));
    const held = () => stills.map((s) => /vi\/(\w+)\//.exec(s.src)?.[1]);
    reel.tick(0);
    expect(held()).toEqual(["aaa", "bbb", "ccc"]);
    expect(stills.some(onTop)).toBe(false);
    reel.show([whole(shots[1])], 1000);
    expect(onTop(stills[1])).toBe(true);
    reel.show([whole(shots[2])], 2000);
    expect(onTop(stills[0])).toBe(true); // the picture it has, not fetched again
    reel.tick(3000); // nothing more is told of aaa and bbb
    expect(held()).toContain("ccc");
    expect(held()).toContain("ddd");
  });

  it("dissolves a picture into itself on two places", () => {
    const { reel, stills } = fakes(0);
    reel.take([]);
    reel.show([whole(a), whole({ ...a }, 0.4)], 0);
    expect(stills.filter(onTop)).toHaveLength(2);
  });

  it("only moves and fades its pictures: a filter over playing films halves the frame rate", () => {
    const { reel, made, stills } = fakes(1);
    reel.take([{ shot: a, from: 5000, to: 7000 }]);
    made[0].events.onReady();
    reel.tick(2000);
    Object.assign(made[0], { state: STATE.PLAYING, time: 100.4 });
    reel.show([whole(a), whole({ ...shot("bbb", 5), dim: true }, 0.5)], 5500);
    expect([made[0].box, ...stills].map((e) => e.style.filter ?? "")).toEqual(["", "", ""]);
  });

  it("shows the room the plates stand in only while it has a place", () => {
    const { reel, room } = fakes(0);
    reel.show([], 0, -12);
    expect(room.style).toMatchObject({ visibility: "visible", transform: "translateX(-12.0px)" });
    reel.show([], 1);
    expect(room.style.visibility).toBe("hidden");
  });

  it("stops a film when its shot is over, and never sends for one that was refused", () => {
    const { reel, made } = fakes(1);
    const takes = [{ shot: a, from: 5000, to: 7000 }];
    reel.take(takes);
    made[0].events.onReady();
    reel.tick(2000);
    reel.tick(7000);
    expect(made[0].paused).toBe(1);
    made[0].events.onError(150);
    reel.take(takes);
    reel.tick(5000);
    expect(made[0].loads).toHaveLength(1);
  });
});
