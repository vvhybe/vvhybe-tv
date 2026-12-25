import { describe, expect, it, vi } from "vitest";
import { enter, leave, routeOf } from "./route";

const page = (state: unknown, search = "") => {
  const history = { state, back: vi.fn(), pushState: vi.fn(), replaceState: vi.fn() };
  return { history, page: { history, location: { search } } as unknown as Window };
};

describe("the address", () => {
  it.each([
    ["/", "door"],
    ["/kids", "kids"],
    ["/kids/", "kids"],
    ["/documentary/", "documentary"],
    ["/moments", "moments"],
    ["/documentaryfilms", "door"],
    ["/anything/else", "door"],
  ])("%s is the %s", (path, route) => expect(routeOf(path)).toBe(route));

  it("opens a channel one step on, keeping what the address asks for", () => {
    const p = page(null, "?tier=flat");
    enter("documentary", p.page);
    expect(p.history.pushState).toHaveBeenCalledWith({ fromDoor: true }, "", "/documentary/?tier=flat");
  });

  it("leaves a channel back through the door it came in by", () => {
    const p = page({ fromDoor: true });
    leave(p.page);
    expect(p.history.back).toHaveBeenCalledOnce();
    expect(p.history.replaceState).not.toHaveBeenCalled();
  });

  it("leaves a channel opened by its own address for the door, never for the site before", () => {
    const p = page(null);
    leave(p.page);
    expect(p.history.back).not.toHaveBeenCalled();
    expect(p.history.replaceState).toHaveBeenCalledWith(null, "", "/");
  });
});
