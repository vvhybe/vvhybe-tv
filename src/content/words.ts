import type { Day, When } from "../schedule/types";

// Every word the channel puts on screen. Arabic ordinals and duals are never generated: episode labels and promo
// lines are written by hand in the schedule. Hours stay in Western digits, as the spec writes them.

export const DAYS: Record<Day, string> = {
  1: "الاثنين",
  2: "الثلاثاء",
  3: "الأربعاء",
  4: "الخميس",
  5: "الجمعة",
  6: "السبت",
  7: "الأحد",
};

const whenAt = (time: string, when: When) =>
  when === "today"
    ? `الساعة ${time}`
    : when === "tomorrow"
      ? `غدًا، الساعة ${time}`
      : `يوم ${DAYS[when]}، الساعة ${time}`;

export const WORDS = {
  // the band
  line: (label: string, from: string) => `${label}، من قناة ${from} على يوتيوب`,
  nextBand: (name: string) => `التالي: ${name}`,
  // the break and the end credits
  backSoon: "سنعود بعد قليل",
  next: "التالي",
  later: "لاحقًا",
  back: "عدنا",
  at: whenAt,
  from: (from: string) => `من قناة ${from} على يوتيوب`,
  // the screens around the channel
  switchedOff: "اضغط على أي زر لتشغيل القناة",
  soundOff: "اضغط على أي زر لتشغيل الصوت",
  tooSmall: "افتحوا القناة على شاشة أكبر",
  asleep: (time: string, when: When) =>
    `نلتقي ${when === "today" ? "اليوم" : when === "tomorrow" ? "غدًا" : `يوم ${DAYS[when]}`}، الساعة ${time}`,
} as const;
