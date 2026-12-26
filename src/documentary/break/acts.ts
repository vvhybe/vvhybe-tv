// One piece of a break, ready to be played: what it shows at any second, the shots it is made of, what is written and
// what is said. Whoever cannot read hears all of it: the name of every film told of, and its hour.
import type { Trailer } from "../content/trailers";
import { when } from "../content/when";
import { WORDS } from "../content/words";
import { between, cardShots } from "../cut/between";
import { hard, HARD_S, HARD_SLOTS } from "../cut/hard";
import { quiet, QUIET_FROM, QUIET_SLOTS, QUIET_TO } from "../cut/quiet";
import type { Look, Shot } from "../cut/types";
import type { Film, Showing } from "../schedule/types";
import { NARRATOR } from "../sound/narrators";
import type { Narrator, Score } from "../sound/score";
import type { Spot } from "../spots/spots";
import type { Name } from "../title/solid";
import type { Frame } from "../../player/posters";
import type { Word } from "../words/styles";
import type { Piece } from "./plan";

export type Act = {
  piece: Piece;
  /** null while one of the channel's own films is on, which is all there is to see */
  look(t: number): Look | null;
  shots: readonly Shot[];
  words: readonly Word[];
  score: Score;
  /** the film's name, to be made in metal */
  name?: Name;
  /** one of the channel's own films, which has its sound in it */
  spot?: Spot;
};

/** What stands for each shot of a film that can't run: its best still for the first and the last, and each in turn
 *  between them, so that a trailer made of stills is still cut. */
function stillsOf({ stills }: Trailer, best: Frame, shots: number) {
  const three = [best, (best % 3) + 1, ((best + 1) % 3) + 1] as Frame[];
  const all = stills ?? three;
  return Array.from({ length: shots }, (_, i) => all[i === shots - 1 ? 0 : i % all.length]);
}

/** 2:05 */
export function countdown(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** When a film is on, written and said; the next one is simply soon. */
function told(of: Showing, now: number, until: number) {
  if (of.start <= until) return { written: WORDS.soon, said: ["soon"] };
  const { day, hour, said } = when(of.start, now);
  return { written: `${day} ${hour}`, said };
}

function trailerAct(piece: Piece & { kind: "trailer" }, until: number): Act {
  const { trailer, of } = piece;
  const { film } = of;
  const slots = trailer.tone === "hard" ? HARD_SLOTS : QUIET_SLOTS;
  const stills = stillsOf(trailer, film.frame, slots.length);
  const shots = slots.map(({ from, to, of: which, later = 0 }, i): Shot => ({
    video: trailer.video,
    at: (which === "glimpse" ? film.glimpse : trailer.seconds[which]) + later,
    from,
    to,
    still: stills[i],
    // a film's own picture has lettering on it already, and the first line and the name stand on these two
    dim: stills[i] === 0 && (i === 0 || i === slots.length - 1),
  }));
  const who = trailer.tone === "hard" ? "dark" : "warm"; // a science film can be told either way
  const time = told(of, piece.from, until);
  return {
    piece,
    shots,
    name: trailer.name,
    ...(trailer.tone === "hard"
      ? { look: (t: number) => hard({ ...trailer, shots }, t), ...hardLines(trailer, who, time, film) }
      : { look: (t: number) => quiet({ shots }, t), ...quietLines(trailer, who, time, film) }),
  };
}

type Told = ReturnType<typeof told>;
type Lines = Pick<Act, "words" | "score">;

const hardLines = ({ video, lines, under }: Trailer, who: Narrator, time: Told, film: Film): Lines => ({
  words: [
    { text: lines[0], style: "line", from: 0.5, to: 3.9 },
    { text: lines[1], style: "below", from: 5, to: 8.3 },
    { text: lines[2], style: "below", from: 9.05, to: 11.9 },
    { text: lines[3], style: "below", from: 12.05, to: 14.9 },
    { text: under, style: "under", from: 21, to: HARD_S - 0.5 },
    { text: time.written, style: "hour", from: 21.5, to: HARD_S - 0.5 },
    { text: WORDS.from(film.from), style: "credit", from: 22, to: HARD_S - 0.5 },
  ],
  score: {
    said: [
      ...[0.55, 5.05, 9.12, 12.1, 17.6].map((at, n) => ({ at, clips: [`${who}/${video}.${n}`] })),
      { at: 20.8, clips: [`${who}/${video}.5`, ...time.said.map((s) => `${who}/${s}`)] },
    ],
    music: { src: "/music/hard.mp3", from: 0, in: [0, 0.4], out: [HARD_S - 1.2, HARD_S] },
    under: 0.26,
  },
});

const quietLines = ({ video, lines, under }: Trailer, who: Narrator, time: Told, film: Film): Lines => ({
  words: [
    { text: lines[0], style: "calmLine", from: 44.6, to: 47.7 },
    { text: lines[1], style: "calmLine", from: 55, to: 58.6 },
    { text: under, style: "calmUnder", from: 71.3, to: QUIET_TO - 1.1 },
    { text: time.written, style: "calmHour", from: 72.1, to: QUIET_TO - 1.1 },
    { text: WORDS.from(film.from), style: "calmCredit", from: 72.7, to: QUIET_TO - 1.1 },
  ],
  score: {
    said: [
      ...[44.75, 55.05, 60.6, 64.9].map((at, n) => ({ at, clips: [`${who}/${video}.${n}`] })),
      { at: 70.3, clips: [`${who}/${video}.4`, ...time.said.map((s) => `${who}/${s}`)] },
    ],
    // cut to its music: the clock of the picture is the clock of the piece
    music: { src: "/music/quiet.mp3", from: QUIET_FROM - 1, in: [QUIET_FROM, 44.4], out: [74.2, QUIET_TO] },
    under: 0.36,
  },
});

function betweenAct(piece: Piece & { kind: "between" }, until: number): Act {
  const seconds = (piece.to - piece.from) / 1000;
  const each = seconds / piece.films.length;
  const shots = cardShots(
    piece.films.map((s) => s.film),
    seconds,
  );
  const cards = piece.films.map(({ film, ...of }, i) => {
    const who = NARRATOR[film.subject];
    const from = i * each;
    const time = told({ film, ...of }, piece.from + from * 1000, until);
    const next = of.start <= until;
    const span = { from: from + 2.1, to: from + each - 0.9 };
    const clips = next ? ["soon", film.video] : [...(i === 1 ? ["then"] : []), film.video, ...time.said];
    return {
      said: { at: from + 2.2, clips: clips.map((c) => `${who}/${c}`) },
      words: [
        { text: "", style: "veil", from: span.from - 0.5, to: span.to },
        {
          text: next ? (t: number) => WORDS.startsIn(countdown(until - piece.from - t * 1000)) : time.written,
          style: "kick",
          ...span,
        },
        { text: film.title, style: "title", ...span, from: span.from + 0.25 },
        { text: WORDS.from(film.from), style: "from", ...span, from: span.from + 0.6 },
      ] satisfies Word[],
    };
  });
  return {
    piece,
    shots,
    look: (t) => between(shots, seconds, t),
    words: cards.flatMap((c) => c.words),
    score: {
      said: cards.map((c) => c.said),
      music: { src: "/music/between.mp3", from: 0, in: [0, 2], out: [seconds - 1.8, seconds], bed: true },
      under: 0.4,
    },
  };
}

const spotAct = (piece: Piece & { kind: "spot" }): Act => ({
  piece,
  shots: [],
  look: () => null,
  words: [],
  score: { said: [], under: 1 },
  spot: piece.spot,
});

/** `until`: when the break ends and the next film begins. */
export const actOf = (piece: Piece, until: number): Act =>
  piece.kind === "trailer"
    ? trailerAct(piece, until)
    : piece.kind === "between"
      ? betweenAct(piece, until)
      : spotAct(piece);
