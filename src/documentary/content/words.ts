// What the channel writes on the screen besides the films' own names.
export const WORDS = {
  soon: "بعد قليل",
  startsIn: (clock: string) => `يبدأ بعد ${clock}`,
  from: (channel: string) => `من قناة ${channel} على يوتيوب`,
  offline: "انقطع الاتصال. نعود معه.",
} as const;
