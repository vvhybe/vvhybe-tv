import { describe, expect, it, vi } from "vitest";
import { EpisodePlayer } from "./episode";
import { fakeYouTube } from "./fake.test-helpers";
import { reach } from "./youtube";

const setUp = () => {
  const yt = fakeYouTube();
  const player = new EpisodePlayer(yt.host, yt.make);
  yt.ready();
  return { yt, player };
};

describe("the episode's player", () => {
  it("refuses to play while hidden", () => {
    const { yt, player } = setUp();
    player.hide();
    yt.clear();
    expect(player.play()).toBe(false);
    expect(yt.names()).not.toContain("playVideo");
    player.show();
    expect(player.play()).toBe(true);
    expect(yt.names()).toContain("playVideo");
  });

  it("keeps the sound it was asked for before it was ready", () => {
    const yt = fakeYouTube();
    const player = new EpisodePlayer(yt.host, yt.make);
    player.mute(false);
    expect(yt.names()).not.toContain("unMute");
    yt.ready();
    expect(yt.names()).toContain("unMute");
  });

  it("fades its picture and its sound together, telling YouTube only of a change", () => {
    const { yt, player } = setUp();
    yt.clear();
    player.level(0.5);
    player.level(0.5);
    player.level(0);
    expect(yt.calls).toEqual([
      ["setVolume", 50],
      ["setVolume", 0],
    ]);
    expect(yt.host.style.opacity).toBe("0");
    player.level(1);
    expect(yt.calls.at(-1)).toEqual(["setVolume", 100]);
    expect(yt.host.style.opacity).toBe("1");
  });

  it("pauses when hidden", () => {
    const { yt, player } = setUp();
    player.show();
    player.hide();
    expect(yt.names()).toContain("pauseVideo");
    expect(yt.host.style.visibility).toBe("hidden");
  });

  it("only changes its size and its place", () => {
    const { yt, player } = setUp();
    yt.clear();
    const before = { ...yt.host.style };
    expect(player.place([96, 84, 1728, 972], 1)).toBe(true);
    expect(yt.calls).toEqual([["setSize", 1728, 972 + 2 * reach(972)]]); // reaching past the picture (see reach)
    const changed = Object.keys(yt.host.style).filter((k) => yt.host.style[k] !== before[k]);
    expect(changed.sort()).toEqual(["height", "left", "top", "width"]);
    expect([yt.host.style.left, yt.host.style.top]).toEqual(["96px", "84px"]);
  });

  it("refuses a place under 200×200 real pixels", () => {
    const { yt, player } = setUp();
    yt.clear();
    expect(player.place([560, 200, 800, 450], 0.4)).toBe(false); // 320 × 180 real px
    expect(player.place([560, 200, 800, 450], 0.45)).toBe(true); // 360 × 202.5
    expect(yt.calls).toEqual([["setSize", 800, 450 + 2 * reach(450)]]);
  });

  it("cues an episode at its second, holding it until the player is ready", () => {
    const yt = fakeYouTube();
    const player = new EpisodePlayer(yt.host, yt.make);
    player.cue("lbrQqdcgki4", 660);
    expect(yt.names()).toEqual([]);
    yt.ready();
    expect(yt.calls).toEqual([["cueVideoById", { videoId: "lbrQqdcgki4", startSeconds: 660 }]]);
    expect(player.time()).toBe(12.5);
  });

  it("tells when the episode ends and what went wrong", () => {
    const { yt, player } = setUp();
    const ended = vi.fn();
    const failed = vi.fn();
    player.onEnd(ended);
    player.onError(failed);
    yt.state(0);
    yt.error(150);
    expect(ended).toHaveBeenCalledOnce();
    expect(failed).toHaveBeenCalledWith(150);
  });
});
