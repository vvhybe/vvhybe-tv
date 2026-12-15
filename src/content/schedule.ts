// a draft week: the owner drafts the real one (spec, Open 3)
//
// One episode per show for now, each checked by the owner, so the draft reruns them. Lengths are the uploads' own
// (yt-dlp metadata); cut and credits points are his to find (spec, Open 8).
import type { Day, Schedule, Slot } from "../schedule/types";

const on = (days: Day[], lineup: [time: string, show: string][]): Slot[] =>
  days.flatMap((day) => lineup.map(([time, show]) => ({ day, time, show })));

const EVERY_DAY: Day[] = [1, 2, 3, 4, 5, 6, 7];
const ANCHOR = "2026-12-14";

/** Four hours of the channel, each show at its offset from the block's start. The day plays it three times. */
const FOUR_HOURS: [offset: string, show: string][] = [
  ["0:00", "sally"],
  ["0:30", "calimero"],
  ["0:45", "woody"],
  ["0:55", "gumball"],
  ["1:10", "remi"],
  ["1:40", "woody"],
  ["1:50", "calimero"],
  ["2:05", "sally"],
  ["2:35", "gumball"],
  ["2:50", "remi"],
  ["3:20", "calimero"],
  ["3:35", "gumball"],
  ["3:50", "woody"],
];
/** The night's last three hours: the same block without its last hour's Rémi, Calimero and Gumball. */
const LAST_THREE_HOURS: [offset: string, show: string][] = [...FOUR_HOURS.slice(0, 9), ["2:50", "woody"]];

const minutes = (hm: string) => Number(hm.split(":")[0]) * 60 + Number(hm.split(":")[1]);
const block = (start: string, lineup: [offset: string, show: string][]): [time: string, show: string][] =>
  lineup.map(([offset, show]) => {
    const m = minutes(start) + minutes(offset);
    return [`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`, show];
  });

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

  week: on(EVERY_DAY, [
    ...block("08:00", FOUR_HOURS),
    ...block("12:00", FOUR_HOURS),
    ...block("16:00", FOUR_HOURS),
    ...block("20:00", LAST_THREE_HOURS),
  ]),

  promos: [
    { show: "sally", kick: "مسلسل الأسبوع", days: "كل يوم", at: "الساعة 16:00", star: true },
    { show: "woody", kick: "موعدكم مع", days: "كل يوم", at: "الساعة 19:50" },
  ],

  hours: [{ days: EVERY_DAY, from: "08:00", to: "23:00" }],
};
