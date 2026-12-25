import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SPOT_S, SPOTS, spotUrl, stillUrl } from "./spots";

/** Cloudflare Pages serves no file larger than this. */
const LARGEST = 25 * 1024 * 1024;

/** The most a television of 2018 is promised to play (Samsung's list for that year): H.264's level 4.1. */
const OLD_LEVEL = 41;

/** How long an MP4 says it lasts (its movie header), whether that is said before the pictures, and H.264's level. */
function header(file: Buffer) {
  const at = file.indexOf("mvhd");
  return {
    seconds: file.readUInt32BE(at + 20) / file.readUInt32BE(at + 16),
    first: at < file.indexOf("mdat"),
    level: file[file.indexOf("avcC") + 7],
  };
}

describe("the channel's own films", () => {
  describe.each([false, true])("light: %s", (light) => {
    it.each(SPOTS)("%s is there, as long as the break leaves for it, and plays before it has all come", (spot) => {
      const file = readFileSync(`public${spotUrl(spot, light)}`);
      expect(file.length).toBeLessThan(LARGEST);
      const { seconds, first, level } = header(file);
      expect(seconds).toBeCloseTo(SPOT_S[spot], 1);
      expect(first).toBe(true);
      expect(level).toBeLessThanOrEqual(light ? OLD_LEVEL : 42);
    });
  });

  it.each(SPOTS)("%s has a still to stand for it", (spot) => {
    expect(existsSync(`public${stillUrl(spot)}`)).toBe(true);
  });
});
