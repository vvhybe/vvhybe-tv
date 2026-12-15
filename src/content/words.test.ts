import { describe, expect, it } from "vitest";
import { DAYS, WORDS } from "./words";

describe("the words on screen", () => {
  it("says when a show is on, today, tomorrow or on its day", () => {
    expect(WORDS.at("16:00", "today")).toBe("الساعة 16:00");
    expect(WORDS.at("16:00", "tomorrow")).toBe("غدًا، الساعة 16:00");
    expect(WORDS.at("09:00", 7)).toBe("يوم الأحد، الساعة 09:00");
  });

  it("says when the channel wakes, never «غدًا» for later today", () => {
    expect(WORDS.asleep("16:00", "today")).toBe("نلتقي اليوم، الساعة 16:00");
    expect(WORDS.asleep("16:00", "tomorrow")).toBe("نلتقي غدًا، الساعة 16:00");
    expect(WORDS.asleep("16:00", 1)).toBe("نلتقي يوم الاثنين، الساعة 16:00");
  });

  it("writes the band's line and the channel's credit", () => {
    expect(WORDS.line("الحلقة الأولى", "سبيستون")).toBe("الحلقة الأولى، من قناة سبيستون على يوتيوب");
    expect(WORDS.from("سبيستون")).toBe("من قناة سبيستون على يوتيوب");
    expect(WORDS.nextBand("سالي")).toBe("التالي: سالي");
  });

  it("spells Monday with a hamzat wasl", () => {
    expect(DAYS[1]).toBe("الاثنين");
    expect(Object.values(DAYS).join()).not.toContain("الإثنين");
  });
});
