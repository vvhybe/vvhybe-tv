// When a film is on, as an announcer puts it: the part of the day it falls in, then the hour. Written on the screen,
// and named clip by clip for the narrator, who says it for whoever does not read (public/voice, one clip each).
import { DAY_MS, dayOf } from "../../schedule/time";

const HOUR_MS = 3_600_000;
/** The channel's day turns at six, with its first film, not at midnight: one in the morning is still tonight. */
const DAY_TURNS = 6;

type Part = "morning" | "noon" | "afternoon" | "evening" | "night";
const TODAY: Record<Part, string> = {
  morning: "صباح اليوم",
  noon: "ظهر اليوم",
  afternoon: "عصر اليوم",
  evening: "مساء اليوم",
  night: "الليلة",
};
const TOMORROW: Record<Part, string> = {
  morning: "صباح الغد",
  noon: "ظهر الغد",
  afternoon: "عصر الغد",
  evening: "مساء الغد",
  night: "ليلة الغد",
};

const partOf = (hour: number): Part =>
  hour < 4
    ? "night"
    : hour < 12
      ? "morning"
      : hour < 15
        ? "noon"
        : hour < 18
          ? "afternoon"
          : hour < 21
            ? "evening"
            : "night";

/** The channel's own day a moment belongs to. */
const channelDay = (ms: number) => dayOf(ms - DAY_TURNS * HOUR_MS);

const two = (n: number) => String(n).padStart(2, "0");

export type When = {
  /** the part of its day; null for a film too far off to be told of so */
  day: string;
  /** 22:05 */
  hour: string;
  /** what the narrator says for it, clip after clip */
  said: string[];
};

/** `at`: the film's start; `now`: when it is said. A film is told of a day ahead at most. */
export function when(at: number, now: number): When {
  const minutes = Math.round((at % DAY_MS) / 60_000);
  const [hour, minute] = [Math.floor(minutes / 60) % 24, minutes % 60];
  const part = partOf(hour);
  // before six it is the night that began yesterday, unless morning has come: then it is the morning of its own date
  const early = part === "morning" && hour < DAY_TURNS;
  const days = early ? dayOf(at) - dayOf(now) : channelDay(at) - channelDay(now);
  const later = days > 0;
  // past the half hour's third the next hour is named: twenty to eleven, a quarter to eleven
  const spoken = (minute >= 40 ? hour + 1 : hour) % 12 || 12;
  return {
    day: (later ? TOMORROW : TODAY)[part],
    hour: `${two(hour)}:${two(minute)}`,
    said: [later ? `${part}2` : part, `h${spoken}`, ...(minute ? [`m${minute}`] : [])],
  };
}
