import { describe, expect, it } from "vitest";
import { SCHEDULE } from "../content/schedule";
import { WORDS } from "../content/words";
import { airing } from "../schedule/resolve";
import { DAY_MS, dayOf, dowOf, msOfDate } from "../schedule/time";
import { asleepWords, clockOf, countOnes, creditsCard, dayName, lastMinuteBand, onAirBand } from "./scenes";

const MON = msOfDate("2026-12-14");
/** channel time: `day` days after Monday 14 December 2026, at hh:mm:ss */
const at = (day: number, hhmm: string, s = 0) =>
  MON + day * DAY_MS + (Number(hhmm.slice(0, 2)) * 3600 + Number(hhmm.slice(3)) * 60 + s) * 1000;
const show = (id: string) => SCHEDULE.shows.find((s) => s.id === id)!;

describe("what the scenes say", () => {
  it("counts from a Monday", () => expect(dowOf(dayOf(MON))).toBe(1));

  it("on air, a short of another show of the same channel names that show", () => {
    const now = at(0, "17:21", 30);
    const a = airing(SCHEDULE, now)!;
    const short = { ...a, episode: { ...a.episode, name: "فتيات القوة", label: "أوكتي" } };
    expect(onAirBand(short, now).name).toBe("فتيات القوة");
    expect(onAirBand(short, now).line).toBe(WORDS.line("أوكتي", a.show.from));
  });

  it("on air, the band names the show, its episode and its channel, with the channel's day and time", () => {
    const now = at(0, "17:21", 30);
    const a = airing(SCHEDULE, now)!;
    expect(onAirBand(a, now)).toEqual({
      name: "سالي",
      line: WORDS.line("الحلقة الأولى", show("sally").from),
      day: "الاثنين",
      time: "17:21",
    });
  });

  it("reads the day and the hour from the channel's time alone", () => {
    expect(clockOf(at(2, "09:05", 59))).toBe("09:05");
    expect(clockOf(at(2, "23:59", 59))).toBe("23:59");
    expect(dayName(at(6, "10:00"))).toBe("الأحد");
    expect(dayName(at(7, "00:00"))).toBe("الاثنين");
  });

  it("in the last minute, the band names what's next, its picture and its hour", () => {
    expect(lastMinuteBand(SCHEDULE, at(0, "17:44"))).toEqual({
      name: WORDS.nextBand("عالم غامبول المدهش الغريب"),
      line: "الساعة 17:45",
      picture: show("gumball").face.poster,
    });
    expect(lastMinuteBand(SCHEDULE, at(0, "22:59")).line).toBe("غدًا، الساعة 08:00");
  });

  it("the end credits name the next show, its episode and when, then the two after it, shortly", () => {
    const label = airing(SCHEDULE, at(0, "17:45"))!.episode.label;
    expect(creditsCard(SCHEDULE, at(0, "17:40"))).toEqual({
      next: {
        name: "عالم غامبول المدهش الغريب",
        picture: show("gumball").face.poster,
        line: `${label}، الساعة 17:45`,
      },
      then: [
        { name: "بن 10", picture: show("ben10").face.poster, at: "18:00" },
        { name: "سبونج بوب", picture: show("spongebob").face.poster, at: "19:00" },
      ],
    });
  });

  it("the end credits say «غدًا» for what comes tomorrow", () => {
    const card = creditsCard(SCHEDULE, at(0, "22:20")); // the night's last show next, then the morning's
    expect(card.next.name).toBe("تشيب وديل: حياة الحديقة");
    expect(card.then.map((x) => x.at)).toEqual(["غدًا، الساعة 08:00", "غدًا، الساعة 08:10"]);
  });

  it("asleep, it says when it wakes", () => {
    expect(asleepWords(SCHEDULE, at(0, "23:30"))).toBe("نلتقي غدًا، الساعة 08:00");
    expect(asleepWords(SCHEDULE, at(6, "23:30"))).toBe("نلتقي غدًا، الساعة 08:00"); // Sunday night, into the next week
    expect(asleepWords(SCHEDULE, at(5, "05:00"))).toBe("نلتقي اليوم، الساعة 08:00");
  });

  it("turns the last minute's zeros into ones as it runs out", () => {
    expect([0, 0.5, 1, -1, 2].map((p) => countOnes(40, p))).toEqual([0, 20, 40, 0, 40]);
  });
});
