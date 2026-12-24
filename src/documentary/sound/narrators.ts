// Who says what, for whoever does not read: the names of the channels, and of the film that is on.
import type { Film, Subject } from "../schedule/types";
import type { Narrator, Score } from "./score";

/** The warm voice tells of the living world and of science; the dark one of the past, and of crime. */
export const NARRATOR: Record<Subject, Narrator> = {
  wild: "warm",
  world: "warm",
  science: "warm",
  ancient: "dark",
  history: "dark",
  crime: "dark",
};

type Told = Pick<Film, "video" | "subject">;

/** «You are watching», or «soon», and the film's name. */
export const sayFilm = ({ video, subject }: Told, onAir = true) =>
  [onAir ? "watching" : "soon", video].map((clip) => `${NARRATOR[subject]}/${clip}`);
export const sayKids = () => ["warm/kids"];
export const sayDocumentary = (film: Told, onAir: boolean) => [
  `${NARRATOR[film.subject]}/documentary`,
  ...sayFilm(film, onAir),
];

/** How long the recordings may take to arrive before the sentence is dropped. */
const WAIT_S = 3;

/** A sentence said at once, on its own, over nothing: said when its recordings are here. */
export const sentence = (clips: readonly string[]): Score => ({ said: [{ at: 0, clips }], under: 1 });
/** Its clock, which stands at its first second while they are awaited; `gone`, seconds since it was asked for. */
export const sentenceClock = (gone: () => number) => () => Math.max(0, gone() - WAIT_S);
