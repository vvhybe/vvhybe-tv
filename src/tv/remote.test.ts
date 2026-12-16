import { describe, expect, it, vi } from "vitest";
import { createRemote, isBack } from "./remote";

const key = (key: string) => ({ key }) as KeyboardEvent;

describe("the remote", () => {
  it("knows Back by every name a television gives it", () => {
    for (const k of ["Escape", "Backspace", "GoBack", "BrowserBack"]) expect(isBack(key(k))).toBe(true);
    for (const k of ["Enter", "a", "ArrowUp", " "]) expect(isBack(key(k))).toBe(false);
  });

  it("turns the sound on at the first key, and afterwards does nothing but go back", () => {
    const wake = vi.fn();
    const back = vi.fn();
    const press = createRemote({ wake, back });
    press(key("ArrowDown"));
    press(key("Enter"));
    press(key("a"));
    expect(wake).toHaveBeenCalledTimes(1);
    expect(back).not.toHaveBeenCalled();
    press(key("GoBack"));
    expect(back).toHaveBeenCalledTimes(1);
  });

  it("goes back before any other key, without turning the sound on", () => {
    const wake = vi.fn();
    const back = vi.fn();
    const press = createRemote({ wake, back });
    press(key("Escape"));
    expect(back).toHaveBeenCalledTimes(1);
    expect(wake).not.toHaveBeenCalled();
  });
});
