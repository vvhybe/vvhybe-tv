import { describe, expect, it } from "vitest";
import { onRequestGet } from "./time";

describe("GET /api/time", () => {
  it("answers the server's UTC and the channel's offset, never cached", async () => {
    const before = Date.now();
    const res = onRequestGet();
    const body = (await res.json()) as { utc: number; offset: number };
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("content-type")).toMatch(/^application\/json/);
    expect(body.offset).toBe(0);
    expect(body.utc).toBeGreaterThanOrEqual(before);
    expect(body.utc).toBeLessThanOrEqual(Date.now());
  });
});
