// What a piece of a break sounds like: its music, and what the narrator says over it and when, all on the piece's own
// clock. Recordings only: the narrator's lines are clips in public/voice, the music in public/music.
export type Narrator = "warm" | "dark";

/** Clips said one after another, from this second. A clip is named by its narrator: "warm/h10". */
export type Said = {
  at: number;
  clips: readonly string[];
  /** one long recording laid on the piece's clock: it can be joined in its middle */
  tape?: true;
};

export type Score = {
  said: readonly Said[];
  music?: {
    src: string;
    /** the second of the clock the recording begins at, for one cut to its picture */
    from: number;
    /** it comes in and goes out between these seconds */
    in: readonly [number, number];
    out: readonly [number, number];
    /** a bed, which goes round for as long as the piece lasts, instead of music the piece is cut to */
    bed?: true;
    level?: number;
  };
  /** how low the music goes under the narrator */
  under: number;
};

export const clipUrl = (clip: string) => `/voice/${clip}.mp3`;
