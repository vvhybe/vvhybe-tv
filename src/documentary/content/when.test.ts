import { describe, expect, it } from "vitest";
import { when } from "./when";

const at = (day: number, hour: number, minute = 0) => Date.UTC(2026, 11, day, hour, minute);

describe("when", () => {
  it("names the part of the day, then the hour, as an announcer does", () => {
    expect(when(at(24, 22), at(24, 18))).toEqual({ day: "الليلة", hour: "22:00", said: ["night", "h10"] });
    expect(when(at(24, 18, 5), at(24, 9)).said).toEqual(["evening", "h6", "m5"]);
    expect(when(at(24, 12, 15), at(24, 9))).toMatchObject({ day: "ظهر اليوم", said: ["noon", "h12", "m15"] });
  });

  it("names the coming hour past the forty-minute mark", () => {
    expect(when(at(24, 22, 35), at(24, 18)).said).toEqual(["night", "h10", "m35"]);
    expect(when(at(24, 22, 40), at(24, 18)).said).toEqual(["night", "h11", "m40"]);
    expect(when(at(24, 12, 55), at(24, 9)).said).toEqual(["noon", "h1", "m55"]);
  });

  it("calls one in the morning tonight, until the channel's day turns", () => {
    expect(when(at(25, 1, 10), at(24, 22)).day).toBe("الليلة");
    expect(when(at(25, 1, 10), at(25, 0, 30)).day).toBe("الليلة");
    expect(when(at(26, 1, 10), at(25, 9)).day).toBe("الليلة");
    expect(when(at(25, 23), at(25, 1)).day).toBe("ليلة الغد");
  });

  it("says tomorrow for the next day's films", () => {
    expect(when(at(25, 9, 20), at(24, 20)).day).toBe("صباح الغد");
    expect(when(at(25, 20), at(24, 22)).day).toBe("مساء الغد");
  });

  it("calls the hours before six the morning they are the start of", () => {
    expect(when(at(25, 4, 30), at(25, 2)).day).toBe("صباح اليوم");
    expect(when(at(25, 4, 30), at(24, 22)).day).toBe("صباح الغد");
  });
});
