import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hideAtRest, REST_MS } from "./pointer";

/** A window's pointer, faked: where it is, and what is told of it. */
function screen() {
  const page = new EventTarget();
  const marks = new Set<string>();
  const root = {
    toggleAttribute(name: string, on?: boolean) {
      if (on) marks.add(name);
      else marks.delete(name);
      return !!on;
    },
  };
  const say = (type: string, x: number, y: number) =>
    page.dispatchEvent(Object.assign(new Event(type), { screenX: x, screenY: y }));
  return { page, root, say, hidden: () => marks.has("data-pointer-rests") };
}

describe("the pointer over a channel", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("goes once it has been still for a moment, and is back as soon as it moves", () => {
    const { page, root, say, hidden } = screen();
    hideAtRest(root, page);
    expect(hidden()).toBe(false);
    vi.advanceTimersByTime(REST_MS);
    expect(hidden()).toBe(true); // it lay there when the channel came on
    say("pointermove", 10, 10);
    expect(hidden()).toBe(false);
    vi.advanceTimersByTime(REST_MS - 1);
    say("pointermove", 11, 10);
    vi.advanceTimersByTime(REST_MS - 1);
    expect(hidden()).toBe(false);
    vi.advanceTimersByTime(1);
    expect(hidden()).toBe(true);
  });

  it("goes after the click that filled the screen, too", () => {
    const { page, root, say, hidden } = screen();
    hideAtRest(root, page);
    vi.advanceTimersByTime(REST_MS);
    say("pointerdown", 10, 10);
    expect(hidden()).toBe(false);
    vi.advanceTimersByTime(REST_MS);
    expect(hidden()).toBe(true);
  });

  it("does not come back for a move that goes nowhere: a browser tells of one whenever the page changes under it", () => {
    const { page, root, say, hidden } = screen();
    hideAtRest(root, page);
    say("pointermove", 10, 10);
    vi.advanceTimersByTime(REST_MS);
    for (let i = 0; i < 5; i++) say("pointermove", 10, 10);
    expect(hidden()).toBe(true);
    say("pointermove", 10, 12);
    expect(hidden()).toBe(false);
  });

  it("is itself again when the channel is left", () => {
    const { page, root, say, hidden } = screen();
    const stop = hideAtRest(root, page);
    vi.advanceTimersByTime(REST_MS);
    stop();
    expect(hidden()).toBe(false);
    say("pointermove", 50, 50);
    vi.advanceTimersByTime(10 * REST_MS);
    expect(hidden()).toBe(false);
  });
});
