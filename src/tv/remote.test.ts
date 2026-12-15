import { describe, expect, it, vi } from "vitest";
import { createRemote, isBack } from "./remote";

const key = (key: string) => ({ key }) as KeyboardEvent;

describe("the remote", () => {
  it("knows Back by every name a television gives it", () => {
    for (const k of ["Escape", "Backspace", "GoBack", "BrowserBack"]) expect(isBack(key(k))).toBe(true);
    for (const k of ["Enter", "a", "ArrowUp", " "]) expect(isBack(key(k))).toBe(false);
  });

  it("switches on at the first key, and afterwards does nothing but go back", () => {
    const switchOn = vi.fn();
    const back = vi.fn();
    const press = createRemote({ switchOn, back, mayStart: () => true });
    press(key("ArrowDown"));
    press(key("Enter"));
    press(key("a"));
    expect(switchOn).toHaveBeenCalledTimes(1);
    expect(back).not.toHaveBeenCalled();
    press(key("GoBack"));
    expect(back).toHaveBeenCalledTimes(1);
  });

  it("goes back even before switching on, and never switches on a screen too small", () => {
    const switchOn = vi.fn();
    const back = vi.fn();
    const press = createRemote({ switchOn, back, mayStart: () => false });
    press(key("Enter"));
    expect(switchOn).not.toHaveBeenCalled();
    press(key("Escape"));
    expect(back).toHaveBeenCalledTimes(1);
  });
});
