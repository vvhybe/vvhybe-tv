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

/** The documentary channel's, in public/music, and in the films of its own that have some (public/onair). */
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
    files: ["opening.mp4"],
    title: "Golden Hour",
    author: "Scott Buckley",
    source: "https://www.scottbuckley.com.au/library/golden-hour/",
    licence: "CC BY 4.0",
    deed: "https://creativecommons.org/licenses/by/4.0/",
  },
  {
    files: ["leave.mp4", "enter.mp4"],
    title: "Desert City",
    author: "Kevin MacLeod (incompetech.com)",
    source: "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100564",
    licence: "CC BY 4.0",
    deed: "https://creativecommons.org/licenses/by/4.0/",
  },
];

export type Material = { title: string; author: string; source: string; licence: string; use: string };

const PIXABAY = "Pixabay Content License";
const FREESOUND = "https://freesound.org/people";

/** What the documentary channel's own films (public/onair) are made of besides their music: footage, then sounds. */
export const MATERIAL: readonly Material[] = [
  {
    title: "Camels walking in the desert",
    author: "Mixkit",
    source: "https://mixkit.co/free-stock-video/camels-walking-in-the-desert-4285/",
    licence: "Mixkit Stock Video Free License",
    use: "الصحراء",
  },
  {
    title: "Fortress near the sea",
    author: "Coverr",
    source: "https://coverr.co/videos/fortress-near-the-sea-4ba3ilxoox",
    licence: "Coverr License",
    use: "آثار التاريخ",
  },
  {
    title: "Time-lapse of VLT",
    author: "ESO/J. Colosimo",
    source: "https://www.eso.org/public/videos/colosimo_paranal_03/",
    licence: "CC BY 4.0",
    use: "السماء",
  },
  {
    title: "Woman making a clay pot",
    author: "Coverr",
    source: "https://coverr.co/videos/woman-making-a-clay-pot-svtsrskxwd",
    licence: "Coverr License",
    use: "الفخّار",
  },
  {
    title: "4K Earth Views Extended Cut for Earth Day 2021",
    author: "NASA",
    source:
      "https://images.nasa.gov/details/jsc2021m000138_4K_Earth_Views_Extended_Cut_for_Earth_Day_%202021_210422-4KMP4",
    licence: "public domain",
    use: "الأرض",
  },
  {
    title: "Reveal Logo Bumper (524252)",
    author: "alexzavesa",
    source: "https://pixabay.com/sound-effects/",
    licence: PIXABAY,
    use: "ظهور الشعار",
  },
  {
    title: "#8 Oud Motif F#3.wav",
    author: "tarane468",
    source: `${FREESOUND}/tarane468/sounds/550882/`,
    licence: CC0,
    use: "نغمة العود",
  },
  {
    title: "sand walk (106366)",
    author: "freesound_community",
    source: "https://pixabay.com/sound-effects/",
    licence: PIXABAY,
    use: "الخطى في الرمل",
  },
  {
    title: "Chergui wind in Agadir",
    author: "clement.bernardeau",
    source: `${FREESOUND}/clement.bernardeau/sounds/718973/`,
    licence: CC0,
    use: "ريح الشرقي في أكادير",
  },
  {
    title: "Gentle ocean waves birdsong and gull.WAV",
    author: "jackmichaelking",
    source: `${FREESOUND}/jackmichaelking/sounds/518637/`,
    licence: CC0,
    use: "البحر",
  },
  {
    title: "Rotating tank turret planetary electric motor",
    author: "lorefold",
    source: `${FREESOUND}/lorefold/sounds/607310/`,
    licence: CC0,
    use: "قبّة المرصد تدور",
  },
  {
    title: "ceramics_wheel.wav",
    author: "vasifer",
    source: `${FREESOUND}/vasifer/sounds/262251/`,
    licence: CC0,
    use: "دولاب الفخّار",
  },
  {
    title: "Ambient Rumble",
    author: "Fission9",
    source: `${FREESOUND}/Fission9/sounds/460459/`,
    licence: CC0,
    use: "صمت الفضاء",
  },
  {
    title: "Whoosh stereo light (transition)",
    author: "xkeril",
    source: `${FREESOUND}/xkeril/sounds/701104/`,
    licence: CC0,
    use: "الهواء حين تتحرك اللقطات",
  },
  {
    title: "Zenit ET.wav",
    author: "kulmajaba",
    source: `${FREESOUND}/kulmajaba/sounds/588610/`,
    licence: CC0,
    use: "غالق الكاميرا",
  },
];

/** Who photographed the eyes of the documentary channel, in public/eyes. */
export const PHOTOGRAPHERS: readonly string[] = Object.values(CREATURES).map((c) => c.by);
