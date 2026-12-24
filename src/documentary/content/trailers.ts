// The films that have a trailer, and what each is made of: seconds of the film, one for every place in its tone's cut
// (HARD_SLOTS, QUIET_SLOTS), picked by eye from YouTube's own preview pictures; the lines, written and said; and what
// its name is made of. The films are played from their channels, never copied.
import type { Frame } from "../../player/posters";
import type { HardCut } from "../cut/hard";
import type { QuietCut } from "../cut/quiet";
import type { Name } from "../title/solid";

type Base = {
  video: string;
  seconds: readonly number[];
  /** written; the narrator says them from his own copy, with its vowels (public/voice/<narrator>/<video>.<n>.mp3) */
  lines: readonly string[];
  name: Name;
  /** what stands under the name */
  under: string;
  /** what stands for its shots where the film can't run, the best first; YouTube's three frames of it, if not said.
   *  Never whoever is interviewed under words about a criminal: they would be taken for him. */
  stills?: readonly Frame[];
};
export type HardTrailer = Base & Pick<HardCut, "tint" | "grade" | "held" | "match"> & { tone: "hard" };
export type QuietTrailer = Base & Pick<QuietCut, "tint" | "first" | "kin"> & { tone: "quiet" };
export type Trailer = HardTrailer | QuietTrailer;

const GOLD: Pick<Name, "face" | "rough" | "dents"> = { face: [1, 0.66, 0.25], rough: 0.27, dents: 3 };
const STEEL: Pick<Name, "face" | "rough"> = { face: [0.62, 0.7, 0.78], rough: 0.24 };
const RUST: Pick<Name, "face" | "rough" | "dents"> = { face: [0.86, 0.42, 0.24], rough: 0.36, dents: 4 };
const HONEY: Pick<Name, "face" | "rough"> = { face: [1, 0.78, 0.45], rough: 0.22 };
const ICE: Pick<Name, "face" | "rough"> = { face: [0.78, 0.88, 1], rough: 0.2 };

/** Sand, and it is an eye. */
const SAND = {
  deep: [0.03, 0.01, 0.002],
  mid: [0.42, 0.17, 0.03],
  tip: [1, 0.72, 0.36],
  ring: [0.95, 0.34, 0.03],
} as const;
/** Honey, with a little olive round the pupil. */
const WARM = {
  deep: [0.03, 0.013, 0.003],
  mid: [0.36, 0.19, 0.045],
  tip: [1, 0.84, 0.52],
  ring: [0.3, 0.34, 0.12],
} as const;

const ANCIENT = {
  grade: "contrast(1.18) saturate(.82) sepia(.12) brightness(.92)",
  held: "contrast(1.25) saturate(.8) sepia(.2) brightness(.36)",
};
const COLD = {
  grade: "contrast(1.2) saturate(.72) brightness(.9)",
  held: "contrast(1.25) saturate(.6) brightness(.34)",
};

export const TRAILERS: readonly Trailer[] = [
  {
    tone: "quiet",
    video: "yEHV2LR_N68",
    seconds: [39.6, 69.5, 1151, 1231, 963, 1061.5, 496, 2224],
    lines: ["خطوةٌ صغيرة…", "…نحو بحرٍ لا ينتهي"],
    name: { text: "كوكب عدائي", weight: 500, ...HONEY },
    under: "المحيطات: عواصف التغيير",
    tint: WARM,
    first: { x: 0.415, y: 0.43, k: 1.7 },
    kin: "lion",
  },
  {
    tone: "quiet",
    video: "kGGbxIZrEQA",
    seconds: [9.5, 109, 41, 2868, 1948, 2328, 88, 2847],
    lines: ["فوق الغيوم…", "…بيتٌ على حافة السماء"],
    name: { text: "النسر الذهبي", weight: 500, ...HONEY },
    under: "وهج الشمس الأول",
    tint: WARM,
    first: { x: 0.39, y: 0.36, k: 1.7 },
    kin: "hawk",
  },
  {
    tone: "quiet",
    video: "esBQncN1t2s",
    seconds: [158, 358, 598, 1008, 2738, 2618, 1048, 2817],
    lines: ["في آخر الشمال…", "…جزيرةٌ من ثلجٍ وضوء"],
    name: { text: "جزيرة بافن", weight: 500, ...ICE },
    under: "أسرار البقاء في أقصى شمال العالم",
    tint: WARM,
    first: { x: 0.65, y: 0.33, k: 1.7 },
    kin: "wolf",
  },
  {
    tone: "hard",
    video: "buZ5EApEKxo",
    seconds: [2177.5, 368, 1183, 706, 686, 805, 2367, 1034, 1969, 1651, 2078, 447, 1999, 2058, 1432, 89, 736],
    lines: ["ثلاثة آلاف عام من الصمت", "ثم فُتح الباب", "ملكٌ من ذهب", "لم يبلغ العشرين"],
    name: { text: "توت عنخ آمون", weight: 800, ...GOLD },
    under: "الفرعون الأخير",
    stills: [0, 1, 2],
    tint: SAND,
    ...ANCIENT,
    match: { x: 0.5, y: 0.42, k: 1.5 },
  },
  {
    tone: "hard",
    video: "gL9Al9u0zr4",
    seconds: [1739, 69, 2789, 40, 760, 1480, 1569, 2540, 1870, 2820, 2830, 1530, 2840, 2800, 1360, 2119, 1779],
    lines: ["بحرٌ متجمّد، وليلٌ لا ينتهي", "ثم تحرّكت البوارج", "سفنٌ من فولاذ", "ورجالٌ لم يعودوا"],
    name: { text: "صراع البوارج", weight: 800, ...STEEL },
    under: "أسطول الحلفاء في مواجهة هتلر",
    tint: SAND,
    ...COLD,
    match: { x: 0.5, y: 0.5, k: 1.15 },
  },
  {
    tone: "hard",
    video: "GfehIAB9TYg",
    seconds: [29, 989, 80, 300, 1210, 690, 1720, 600, 1980, 2070, 2280, 1770, 2960, 2990, 1160, 1589, 3038],
    lines: ["ليلةٌ هادئة، في مدينةٍ نائمة", "ثم اشتعل كلُّ شيء", "عدوٌّ لا يُرى", "ولا يُسمَع"],
    name: { text: "تشيرنوبل", weight: 800, ...RUST },
    under: "كيف وقعت الكارثة؟",
    tint: SAND,
    ...COLD,
    match: { x: 0.45, y: 0.62, k: 1.6 },
  },
  {
    tone: "hard",
    video: "Lpp03otHjVQ",
    seconds: [9, 19, 480, 90, 30, 1110, 1150, 1830, 2260, 2300, 1950, 1470, 360, 560, 2510, 119, 21],
    lines: ["قالوا: إنها لا تغرق", "ثم جاء الليل", "قرنٌ من الأسئلة", "وعشرون عامًا من البحث"],
    name: { text: "تيتانيك", weight: 800, ...STEEL },
    under: "عشرون عامًا مع جيمس كاميرون",
    tint: SAND,
    ...COLD,
    match: { x: 0.5, y: 0.5, k: 1.4 },
  },
  {
    tone: "hard",
    video: "j6CKYxKyuT8",
    seconds: [939, 40, 1959, 710, 270, 1290, 800, 360, 850, 1030, 490, 100, 580, 3100, 2500, 979, 2009],
    lines: ["ثلاثون عامًا… وهو ظلّ", "وجهٌ لا يعرفه أحد", "المطلوب الأول", "آخر الزعماء"],
    name: { text: "دينارو", weight: 800, ...STEEL },
    under: "آخر زعماء المافيا",
    stills: [0],
    tint: SAND,
    ...COLD,
    match: { x: 0.44, y: 0.36, k: 1.7 },
  },
  {
    tone: "quiet",
    video: "THVEaJvCyqo",
    seconds: [2241, 60, 1050, 830, 2931, 2110, 2890, 110],
    lines: ["نظرنا إلى السماء…", "…فرأينا ما كان قبل الأرض"],
    name: { text: "تلسكوب هابل", weight: 500, ...ICE },
    under: "ماذا رأى في أعماق الكون؟",
    stills: [0],
    tint: WARM,
    first: { x: 0.5, y: 0.5, k: 1.7 },
    kin: "owl",
  },
  {
    tone: "hard",
    video: "ivuI9tfFVJw",
    seconds: [110, 968, 22, 140, 290, 1260, 861, 900, 2080, 1760, 1870, 680, 720, 1830, 2480, 29, 2470],
    lines: ["لا يكسر بابًا، ولا يترك أثرًا", "ثم انطفأت الشاشات", "وجهٌ خلف قناع", "والغنيمة: أنت"],
    name: { text: "القرصنة السيبرانية", weight: 800, ...STEEL },
    under: "الذات المسروقة",
    stills: [0],
    tint: SAND,
    ...COLD,
    match: { x: 0.47, y: 0.39, k: 1.6 },
  },
  {
    tone: "quiet",
    video: "7oK8jXW8YVs",
    seconds: [1290, 80, 490, 2380, 1050, 520, 310, 2370],
    lines: ["وحيدًا يمشي…", "…في أرضٍ يملكها غيره"],
    name: { text: "الأسد المنبوذ", weight: 500, ...HONEY },
    under: "صيادو أفريقيا",
    stills: [2, 1],
    tint: WARM,
    first: { x: 0.38, y: 0.32, k: 1.7 },
    kin: "lion",
  },
  {
    tone: "quiet",
    video: "g2Su6so8LVQ",
    seconds: [1680, 2120, 1970, 2430, 1900, 2470, 360, 50],
    lines: ["عشر سنواتٍ من الخطى…", "…ولا أحد يسمعها"],
    name: { text: "مذكرات نمر", weight: 500, ...HONEY },
    under: "في العاشرة من عمره",
    stills: [0],
    tint: WARM,
    first: { x: 0.44, y: 0.31, k: 1.7 },
    kin: "leopard",
  },
  {
    tone: "quiet",
    video: "batv_9Wdk8M",
    seconds: [2490, 60, 2400, 740, 2450, 1090, 350, 2580],
    lines: ["تشتعل هناك…", "…فترقص السماء هنا"],
    name: { text: "ملاحقة الشفق", weight: 500, ...HONEY },
    under: "الشمس، النجم الأعظم",
    stills: [0],
    tint: WARM,
    first: { x: 0.5, y: 0.5, k: 1.2 },
    kin: "owl",
  },
  {
    tone: "quiet",
    video: "uadUeyu_KMU",
    seconds: [10, 2350, 2160, 380, 1060, 530, 2010, 2600],
    lines: ["حيث يولد الصباح…", "…من حجرٍ ونار"],
    name: { text: "الهقار", weight: 500, ...HONEY },
    under: "أرض العجائب البركانية",
    stills: [0, 1],
    tint: WARM,
    first: { x: 0.5, y: 0.4, k: 1.9 },
    kin: "cheetah",
  },
  {
    tone: "hard",
    video: "wJjhB9jNgsk",
    seconds: [110, 490, 130, 1950, 3040, 60, 1640, 40, 2950, 3030, 1330, 2880, 3060, 440, 1600, 1860, 3040],
    lines: ["عشر سنواتٍ من الحصار", "ثم جاء الحصان", "مدينةٌ من أسطورة", "وحجارةٌ من حقيقة"],
    name: { text: "طروادة", weight: 800, ...GOLD },
    under: "المدينة التي أشعلت الحرب",
    stills: [0],
    tint: SAND,
    ...ANCIENT,
    match: { x: 0.53, y: 0.36, k: 1.6 },
  },
  {
    tone: "hard",
    video: "aQsEWE7_3Hc",
    seconds: [20, 2600, 30, 820, 100, 1100, 3110, 3170, 3180, 1830, 910, 3070, 3140, 80, 2190, 2100, 2870],
    lines: ["مدينةٌ حكمت العالم", "ثم ابتلعها الزمن", "حجرًا فوق حجر", "تنهض من جديد"],
    name: { text: "روما القديمة", weight: 800, ...GOLD },
    under: "كما لم ترها من قبل",
    stills: [0],
    tint: SAND,
    ...ANCIENT,
    match: { x: 0.61, y: 0.31, k: 1.7 },
  },
  {
    tone: "hard",
    video: "GXTquooU3s8",
    seconds: [1000, 300, 2110, 1520, 330, 1190, 2410, 440, 1590, 2000, 1700, 960, 1370, 2420, 1330, 150, 2480],
    lines: ["وعدوهم بحربٍ قصيرة", "ثم انفتحت الأرض", "خنادق من طين", "وسماءٌ من نار"],
    name: { text: "الجحيم", weight: 800, ...STEEL },
    under: "الحرب العالمية الأولى",
    stills: [0, 2, 3],
    tint: SAND,
    ...COLD,
    match: { x: 0.5, y: 0.4, k: 1.5 },
  },
  {
    tone: "hard",
    video: "mMzCKFX9lDY",
    seconds: [180, 890, 20, 620, 40, 2990, 90, 1150, 1550, 1640, 2040, 1420, 2350, 2660, 980, 2570, 1820],
    lines: ["حكمت الأرض ملايين السنين", "ثم اختفت", "جاء الموت من السماء؟", "أم من الأرض؟"],
    name: { text: "الديناصورات", weight: 800, ...RUST },
    under: "لغز الاختفاء",
    stills: [0],
    tint: SAND,
    ...ANCIENT,
    match: { x: 0.39, y: 0.31, k: 1.7 },
  },
  {
    tone: "hard",
    video: "0Ve1nMXt1Lk",
    seconds: [1860, 90, 1180, 3110, 860, 1360, 30, 2130, 3090, 770, 910, 1810, 3060, 3150, 140, 3000, 3160],
    lines: ["يضرب في طرفة عين", "ثم يختفي", "على حافة الفضاء", "طيارٌ يطارد الضوء"],
    name: { text: "أسرار البرق", weight: 800, ...ICE },
    under: "ماذا يحدث فوق العاصفة؟",
    stills: [0],
    tint: SAND,
    ...COLD,
    match: { x: 0.72, y: 0.48, k: 1.85 },
  },
  {
    tone: "hard",
    video: "Us0wQ05wAGI",
    seconds: [2020, 1930, 1190, 2500, 310, 220, 570, 750, 1760, 440, 1890, 880, 2240, 2770, 1980, 110, 2640],
    lines: ["ثلاثة عشر يومًا من الخوف", "ثم اقتربت السفن", "زرٌّ واحد", "وينتهي العالم"],
    name: { text: "أزمة الصواريخ", weight: 800, ...RUST },
    under: "كواليس التاريخ",
    stills: [0],
    tint: SAND,
    ...COLD,
    match: { x: 0.625, y: 0.46, k: 1.4 },
  },
];

/** The channel's opening: each channel's name, and two seconds of what it saw. */
export const OPENING = {
  names: ["ناشونال جيوغرافيك أبوظبي", "الجزيرة الوثائقية", "الشرق الوثائقية", "وثائقية دي دبليو"],
  shots: [
    { video: "FCxh2zo-xws", at: 318, from: 19.06, to: 20.28, still: 1 },
    { video: "FCxh2zo-xws", at: 895, from: 20.28, to: 21.53, still: 3 },
    { video: "esBQncN1t2s", at: 1048, from: 21.53, to: 22.78, still: 1 },
    { video: "PkXXawrDVU4", at: 80, from: 22.78, to: 24.03, still: 2 },
    { video: "KYFuN4VCs8M", at: 8, from: 24.03, to: 25.28, still: 3 },
    { video: "MGovdzgqXwY", at: 78, from: 25.28, to: 26.53, still: 3 },
    { video: "53HrQysmhT8", at: 20, from: 26.53, to: 27.53, still: 1 },
    { video: "5jh9BNZoVLk", at: 880, from: 27.53, to: 28.53, still: 3 },
  ],
} as const;
