import { describe, expect, it } from "vitest";
import { keepUp } from "./keepUp";

const television = (sizes: number) => {
  const did: string[] = [];
  const measure = keepUp({
    lighten: () => (sizes-- > 0 ? (did.push("smaller"), true) : false),
    fewer: () => void (did.includes("fewer") || did.push("fewer")),
    flat: () => void did.push("flat"),
  });
  return { did, measure };
};

describe("keeping up", () => {
  it("leaves a quick television alone", () => {
    const t = television(2);
    [60, 58, 60].forEach(t.measure);
    expect(t.did).toEqual([]);
  });

  it("draws smaller first, and flat only when the least is far too much twice running", () => {
    const t = television(2);
    [20, 22, 24].forEach(t.measure);
    expect(t.did).toEqual(["fewer", "smaller", "smaller"]);
    t.measure(24);
    expect(t.did.at(-1)).toBe("flat");
  });

  it("forgives one bad moment", () => {
    const t = television(0);
    [20, 60, 20, 45, 20].forEach(t.measure);
    expect(t.did).toEqual(["fewer"]);
  });
});
