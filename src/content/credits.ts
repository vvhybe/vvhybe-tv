// Whose every font, sound, music and photograph the two channels use, as the about page credits them. The sounds are
// the ones in public/sfx, with the sources its CREDITS.md gives; the NOTICE names the same (credits.test.ts checks).
import { CREATURES } from "../documentary/eye/creatures";

export type Font = { name: string; authors: string; source: string; licence: string; use: string };
export type Sound = {
  file: string;
  /** as it is named where it came from */
  title: string;
  library: "BigSoundBank" | "Freesound";
  source: string;
  licence: string;
  /** what it does on the channel, in Arabic */
  use: string;
};

const OFL = "SIL Open Font License 1.1";

export const FONTS: readonly Font[] = [
  {
    name: "Baloo Bhaijaan 2",
    authors: "The Baloo 2 Project Authors",
    source: "https://github.com/EkType/Baloo2",
    licence: OFL,
    use: "الكلام العربي على الشاشة",
  },
  {
    name: "Alexandria",
    authors: "The Alexandria Project Authors",
    source: "https://github.com/Gue3bara/Alexandria",
    licence: OFL,
    use: "كلّ ما يُكتب في قناة الوثائقيات",
  },
  {
    name: "Aref Ruqaa",
    authors: "The Aref Ruqaa Project Authors",
    source: "https://github.com/alif-type/aref-ruqaa",
    licence: OFL,
    use: "خطّ اليد",
  },
  {
    name: "Funnel Sans",
    authors: "The Funnel Project Authors",
    source: "https://github.com/Dicotype/Funnel",
    licence: OFL,
    use: "الحروف اللاتينية",
  },
  {
    name: "Funnel Display",
    authors: "The Funnel Project Authors",
    source: "https://github.com/Dicotype/Funnel",
    licence: OFL,
    use: "الساعة واسم القناة",
  },
];

const CC0 = "CC0 1.0";

export const SOUNDS: readonly Sound[] = [
  {
    file: "pen-click.wav",
    title: "Clicks pen",
    library: "BigSoundBank",
    source: "https://bigsoundbank.com/clicks-pen-s0810.html",
    licence: CC0,
    use: "الشاشة تنطفئ في أول الفاصل، وتعود في آخره",
  },
  {
    file: "book-land.wav",
    title: "Closed book #2",
    library: "BigSoundBank",
    source: "https://bigsoundbank.com/closed-book-2-s1411.html",
    licence: CC0,
    use: "الشعار يحطّ على الأرض",
  },
  {
    file: "chimes-star.wav",
    title: "Chimes 'butterfly' #1",
    library: "BigSoundBank",
    source: "https://bigsoundbank.com/chimes-butterfly-1-s2087.html",
    licence: CC0,
    use: "النجمة تُرسم على برنامج الأسبوع",
  },
  {
    file: "map-open.wav",
    title: "Unfold a map",
    library: "Freesound",
    source: "https://freesound.org/people/Breviceps/sounds/447931/",
    licence: CC0,
    use: "الشعار ينفتح حول البرنامج",
  },
  {
    file: "whoosh-close.wav",
    title: "Whoosh stereo light (transition)",
    library: "Freesound",
    source: "https://freesound.org/people/xkeril/sounds/701104/",
    licence: CC0,
    use: "الإطار ينطوي عائدًا إلى الشعار",
  },
  {
    file: "pen-write.wav",
    title: "PEN SIGNATURE SIGNING 2.wav",
    library: "Freesound",
    source: "https://freesound.org/people/ListenTonyBoy/sounds/326961/",
    licence: CC0,
    use: "اسم البرنامج يُكتب",
  },
  {
    file: "xylophone-logo.wav",
    title: "Wood Xylophone Soft Music",
    library: "Freesound",
    source: "https://freesound.org/people/el_boss/sounds/788613/",
    licence: CC0,
    use: "نغمة القناة، تختم كل انتقال من برنامج إلى آخر",
  },
];

export type Music = {
  files: readonly string[];
  title: string;
  author: string;
  source: string;
  licence: string;
  /** the licence's own page; none for a maker who asks, on the track's, only to be named */
  deed?: string;
};

/** The documentary channel's, in public/music. */
export const MUSIC: readonly Music[] = [
  {
    files: ["quiet.mp3", "between.mp3"],
    title: "The Great Sea",
    author: "Scott Buckley",
    source: "https://www.scottbuckley.com.au/library/the-great-sea/",
    licence: "CC BY 4.0",
    deed: "https://creativecommons.org/licenses/by/4.0/",
  },
  {
    files: ["hard.mp3"],
    title: "Avalanche",
    author: "ArcticFoxMusic",
    source: "https://www.youtube.com/watch?v=lJyv9uFBoog",
    licence: "free to use with credit",
  },
  {
    files: ["opening.mp3"],
    title: "Hide and Shoot",
    author: "Soundridemusic",
    source: "https://www.youtube.com/watch?v=i-NoU5Sedyw",
    licence: "free to use with credit",
  },
];

/** Who photographed the eyes of the documentary channel, in public/eyes. */
export const PHOTOGRAPHERS: readonly string[] = Object.values(CREATURES).map((c) => c.by);
