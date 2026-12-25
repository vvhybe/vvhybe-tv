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

/** The page of the channel's moments (moments/). */
export const MOMENTS = {
  title: "لحظات القناة الوثائقية",
  how: "بلا انتظار: اختر لحظةً، وشاهدها كما تُعرَض",
  all: "كل المقدمات",
  ready: "لحظةً، ونبدأ",
  back: "رجوع",
  kinds: {
    break: { title: "فاصل كامل", about: "من آخر فيلم إلى أول ما يليه" },
    opening: { title: "افتتاح القناة", about: "العيون، ثم العلامة" },
    hard: { title: "مقدمة قوية", about: "للتاريخ والجريمة" },
    quiet: { title: "مقدمة هادئة", about: "للحياة البرية" },
    next: { title: "التالي", about: "ما يُعرَض بعد قليل" },
    now: { title: "الآن", about: "يبدأ الفيلم، ويظهر اسمه" },
  },
} as const;
