// What the channel writes on the screen besides the films' own names.
export const WORDS = {
  soon: "بعد قليل",
  startsIn: (clock: string) => `يبدأ بعد ${clock}`,
  from: (channel: string) => `من قناة ${channel} على يوتيوب`,
  presents: "vvhybe tv تقدّم إليكم",
  oneEye: "العالم كلّه… في عينٍ واحدة",
  collection: "المجموعة الوثائقية",
  official: "تُعرَض من قنواتها الرسمية على يوتيوب",
  offline: "انقطع الاتصال. نعود معه.",
} as const;
