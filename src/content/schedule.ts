// a draft week: the owner drafts the real one (spec, Open 3)
//
// One episode per show for now, each checked by the owner, so the draft reruns them. Lengths are the uploads' own
// (yt-dlp metadata); cut and credits points are his to find (spec, Open 8).
import type { Day, Schedule, Slot } from "../schedule/types";

const on = (days: Day[], lineup: [time: string, show: string][]): Slot[] =>
  days.flatMap((day) => lineup.map(([time, show]) => ({ day, time, show })));

const EVERY_DAY: Day[] = [1, 2, 3, 4, 5, 6, 7];
const WEEKEND: Day[] = [6, 7];
const ANCHOR = "2026-12-14";

export const SCHEDULE: Schedule = {
  shows: [
    {
      id: "sally",
      name: "سالي",
      from: "سبيستون",
      face: { poster: "R1Gaczzk4os", clip: { video: "vdXCiJf566s", start: 0.5 } },
      episodes: [{ video: "lbrQqdcgki4", label: "الحلقة الأولى", start: 0, end: 1718 }],
      anchor: { date: ANCHOR, episode: 0 },
    },
    {
      id: "remi",
      name: "دروب ريمي",
      from: "سبيستون",
      face: { poster: "MqGde9t_yWY", clip: { video: "8yHf-RIEiOU", start: 0 } },
      episodes: [{ video: "xDoB0r2MSEM", label: "الحلقة الأولى", start: 0, end: 1525 }],
      anchor: { date: ANCHOR, episode: 0 },
    },
    {
      id: "calimero",
      name: "كاليميرو",
      from: "سبيستون",
      face: { poster: "mbXF8fw3FgM", clip: { video: "5bkTb_Xvrcw", start: 12 } },
      episodes: [{ video: "yNPuMdaLbSU", label: "الحلقة الأولى", start: 0, end: 702 }],
      anchor: { date: ANCHOR, episode: 0 },
    },
    {
      // Spacetoon's only official episodes are the 2020 remake; its face is the classic's. Out of the week until
      // a classic episode is found.
      id: "digimon",
      name: "أبطال الديجيتال",
      from: "سبيستون",
      face: { poster: "mwspqsmeZ_Q", clip: { video: "-DH8UAlS5io", start: 87.6 } },
      episodes: [],
      anchor: { date: ANCHOR, episode: 0 },
    },
    {
      id: "gumball",
      name: "عالم غامبول المدهش الغريب",
      short: "غامبول",
      from: "كرتون نتورك بالعربية",
      // the poster is the original series («عالم غامبول المدهش»): to replace with one of the new series
      face: { poster: "zSqu7gSqFV4", clip: { video: "352q7xLNc-4", start: 10.2 } },
      episodes: [{ video: "352q7xLNc-4", label: "المراقبة", start: 0, end: 649 }],
      anchor: { date: ANCHOR, episode: 0 },
    },
    {
      id: "woody",
      name: "وودي نقار الخشب",
      from: "وودي نقار الخشب",
      face: { poster: "DXlhKB7BrEc", clip: { video: "vPODx8RXEHg", start: 14.7 } },
      episodes: [{ video: "vPODx8RXEHg", label: "مجنون الطبيعة", start: 0, end: 397 }],
      anchor: { date: ANCHOR, episode: 0 },
    },
  ],

  week: [
    ...on(EVERY_DAY, [
      ["16:00", "sally"],
      ["16:30", "calimero"],
      ["16:45", "woody"],
      ["16:55", "gumball"],
      ["17:10", "remi"],
      ["17:40", "woody"],
      ["17:50", "calimero"],
      ["18:05", "sally"],
      ["18:35", "gumball"],
      ["18:50", "remi"],
      ["19:20", "calimero"],
      ["19:35", "gumball"],
      ["19:50", "woody"],
    ]),
    ...on(WEEKEND, [
      ["09:00", "sally"],
      ["09:30", "calimero"],
      ["09:45", "gumball"],
      ["10:00", "woody"],
      ["10:10", "remi"],
      ["10:40", "sally"],
      ["11:10", "calimero"],
      ["11:25", "gumball"],
      ["11:40", "woody"],
    ]),
  ],

  promos: [
    { show: "sally", kick: "مسلسل الأسبوع", days: "كل يوم", at: "الساعة 16:00", star: true },
    { show: "woody", kick: "موعدكم مع", days: "كل سبت وأحد", at: "الساعة 10:00" },
  ],

  hours: [
    { days: EVERY_DAY, from: "16:00", to: "20:00" },
    { days: WEEKEND, from: "09:00", to: "12:00" },
  ],
};
