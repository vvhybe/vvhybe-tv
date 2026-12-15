/*
 * The break's music. "Fun is Fun" (Aylex) runs at 83.33 beats a minute: a beat is 0.72 s, a bar 2.88 s, and the
 * break is sixteen of its bars. The track has three quiet bars, rises at 9.115 s into a full section, winds down at
 * 55.2 s into a quiet middle part, and rises again at 63.835 s. The break plays it in two parts: from 3.355 s, so the
 * first rise falls on the first show (5.76 s); then, cut under the last show's own five seconds, from the middle
 * part, so the second rise falls on «عدنا» (40.32 s).
 *
 * The file is not in the repository: its licence forbids passing it on. Without it the break plays its effects only.
 */
export const BEAT = 0.72;
export const BAR = 4 * BEAT;

export const MUSIC = {
  src: "/music/break.mp3",
  parts: [
    { at: 0, from: 3.355 },
    { at: 12 * BAR, from: 58.075 },
  ],
} as const;
