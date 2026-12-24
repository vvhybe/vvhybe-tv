import { describe, expect, it } from "vitest";
import { reminder, reminderAt } from "./reminder";

describe("the film's name on the air", () => {
  it("comes a little after the film, leaves, and comes again ten minutes later", () => {
    expect(reminderAt(0)).toBeNull();
    expect(reminderAt(3)).toBeCloseTo(0.4);
    expect(reminderAt(30)).toBeNull();
    expect(reminderAt(599)).toBeNull();
    expect(reminderAt(604)).toBeCloseTo(1.4);
  });

  it("is in focus from end to end while it stays, and nowhere before and after", () => {
    expect(reminder(4).focus).toBeGreaterThanOrEqual(100 + 14);
    expect(reminder(4).shade).toBe(1);
    expect(reminder(0).focus).toBeLessThanOrEqual(-8);
    expect(reminder(8.69).focus).toBeLessThanOrEqual(-8);
  });
});
