import type { Schedule, Slot } from "./types";

// Channel time is plain ms since 1970 in the channel's zone: days are whole UTC days of it, and no
// local-time Date call is ever made, whatever the TV's own zone says.
export const DAY_MS = 86_400_000;
export const MONDAY = 4; // 1970-01-05, the first Monday
export const dayOf = (ms: number) => Math.floor(ms / DAY_MS);
export const dowOf = (day: number) => ((((day - MONDAY) % 7) + 7) % 7) + 1;
export const secs = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 3600 + m * 60;
};
export const slotStart = (day: number, slot: Slot) => day * DAY_MS + secs(slot.time) * 1000;
export const dateOf = (ms: number) => new Date(dayOf(ms) * DAY_MS).toISOString().slice(0, 10);
export const msOfDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
export const sorted = (s: Schedule) => [...s.week].sort((a, b) => a.day - b.day || secs(a.time) - secs(b.time));
