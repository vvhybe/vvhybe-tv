import { describe, expect, it, vi } from "vitest";
import { keepAwake } from "./awake";

const lock = () => ({ released: false, release: vi.fn(async () => {}) });

describe("keeping the screen awake", () => {
  it("holds a screen wake lock once switched on, and takes it again each time the page is seen", async () => {
    const page = new EventTarget();
    let visible = true;
    const request = vi.fn(async () => lock());
    const stop = keepAwake({ wakeLock: { request } }, page, () => visible);
    await Promise.resolve();
    expect(request).toHaveBeenCalledWith("screen");
    visible = false;
    page.dispatchEvent(new Event("visibilitychange")); // the browser lets go of it while hidden
    visible = true;
    page.dispatchEvent(new Event("visibilitychange"));
    expect(request).toHaveBeenCalledTimes(2);
    stop();
  });

  it("does nothing where the browser has no wake lock, or refuses it", async () => {
    expect(() => keepAwake({}, new EventTarget(), () => true)()).not.toThrow();
    const request = vi.fn(async () => Promise.reject(new Error("refused")));
    keepAwake({ wakeLock: { request } }, new EventTarget(), () => true);
    await Promise.resolve();
    expect(request).toHaveBeenCalledTimes(1);
  });
});
