import { describe, expect, it } from "vitest";
import { FRAME } from "../break/timeline";
import { ClipPlayer } from "./clip";
import { fakeYouTube } from "./fake.test-helpers";

const sally = { video: "vdXCiJf566s", start: 0.5 };
const remi = { video: "8yHf-RIEiOU", start: 0 };

const setUp = () => {
  const yt = fakeYouTube();
  const clip = new ClipPlayer(yt.host, yt.make);
  yt.ready();
  return { yt, clip };
};

describe("the clips' player", () => {
  it("cues a clip while hidden, and plays it on its start", () => {
    const { yt, clip } = setUp();
    clip.cue(sally, FRAME);
    expect(yt.host.style.visibility).toBe("hidden");
    expect(yt.calls.at(-1)).toEqual(["cueVideoById", { videoId: sally.video, startSeconds: 0.5, endSeconds: 5.5 }]);
    expect(yt.names()).not.toContain("playVideo");
    yt.clear();
    clip.start("next", sally, FRAME);
    expect(yt.host.style.visibility).toBe("visible");
    expect(yt.names()).toContain("playVideo");
    expect(yt.names()).not.toContain("loadVideoById");
  });

  it("loads a clip it hadn't cued", () => {
    const { yt, clip } = setUp();
    clip.start("la", remi, FRAME);
    expect(yt.calls.find((c) => c[0] === "loadVideoById")?.[1]).toEqual({
      videoId: remi.video,
      startSeconds: 0,
      endSeconds: 5,
    });
  });

  it("gives up after 1.5 s", () => {
    const { yt, clip } = setUp();
    clip.start("next", sally, FRAME);
    yt.state(3); // buffering: an ad, a slow network
    expect(clip.tick(1.4)).toBe(true);
    yt.clear();
    expect(clip.tick(1.6)).toBe(false);
    expect(yt.names()).toContain("pauseVideo");
    expect(yt.host.style.visibility).toBe("hidden");
    expect(clip.tick(2)).toBe(false);
  });

  it("keeps playing once it plays", () => {
    const { yt, clip } = setUp();
    clip.start("next", sally, FRAME);
    yt.state(1);
    expect(clip.tick(3)).toBe(true);
  });

  it("plays one clip at a time", () => {
    const { yt, clip } = setUp();
    clip.start("next", sally, FRAME);
    yt.clear();
    clip.start("next", sally, FRAME);
    expect(yt.calls).toEqual([]);
    clip.start("la", remi, FRAME);
    expect(yt.names().indexOf("pauseVideo")).toBeLessThan(yt.names().indexOf("loadVideoById"));
    clip.off();
    expect(yt.host.style.visibility).toBe("hidden");
  });
});
