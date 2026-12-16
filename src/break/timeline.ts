/*
 * The break, as a function of its second. His mark is a frame folded up: its two bowls split into the four corners
 * he frames his photos and his video with, and the Y, the slash and the stem gather in the middle. For each show
 * the mark opens round one fixed frame, the show's picture cuts in, its name is written, its five seconds play,
 * and the frame folds back into the mark. Nothing is ever laid on a picture or a player: the corners stand outside
 * them, the white is a screen switching on or off, and the words go beside.
 *
 * Everything here is pure: the renderers only apply what it returns, and the tests sweep it every 0.05 s.
 */
import { ease, lerp, span } from "../lib/motion";
import { BAR, BEAT } from "../sound/music";

export type Rect = readonly [x: number, y: number, w: number, h: number];
export type CardKey = "next" | "la" | "lb" | "promo";
export const CARD_KEYS: readonly CardKey[] = ["next", "la", "lb", "promo"];

export const OPEN = 0.95;
export const CLOSE = 1.05;
/** How long each show sounds: five seconds of its own opening, in its picture's place. */
export const CLIP_S = 5;

/** The one frame every show opens in; the words stand on its right, where an Arabic reader starts. */
export const FRAME: Rect = [120, 130, 960, 540];
/** The player on air: the whole screen, the band on it. */
export const ONAIR: Rect = [0, 0, 1920, 1080];
/** Where the player steps back to as the break starts, and grows back from at its end. */
export const SMALL: Rect = [560, 200, 800, 450];

/** The corners stand GAP outside a picture, with legs of LEG; the right-hand ones are cut by CH, as in the mark. */
export const GAP = 18;
export const LEG = 96;
export const CH = 30;

const shrink = [0, 1.2] as const;
const off = 2 * BEAT;
const first = 1.6; // the first fold runs slower, so the mark lands on the second bar's downbeat
const backOn = 14 * BAR;
const home = backOn + 3 * BEAT;
const on = home + OPEN;

export const BK = {
  ms: 16 * BAR * 1000,
  /** the player steps back to its small place, framed by his corners, as the floor comes up */
  shrink,
  /** the player hides: white in its place, folding into the mark */
  off,
  first,
  /** the mark's first landing, on the second bar's downbeat */
  land: off + 0.9 * first,
  /** «سنعود بعد قليل» */
  back: [BAR + 0.1, 2 * BAR - 0.16] as const,
  /** «عدنا», on the music's second rise: the floor comes back on, a step on each beat */
  backOn,
  again: [backOn + 0.15, backOn + 2.4 * BEAT] as const,
  /** the mark opens one last time, round the player's small place */
  home,
  /** the player shows inside the corners and plays */
  on,
  grow: [on + 0.07, on + 1.07] as const,
  /** his star on the week's promo, drawn once its name is written */
  star: [0, 0] as readonly [number, number],
};

export type Card = { open: number; in: number; clip: number; close: number; rect: Rect };
/** One value for each of the break's four shows. */
const byCard = <T>(f: (k: CardKey, i: number) => T) =>
  Object.fromEntries(CARD_KEYS.map((k, i) => [k, f(k, i)])) as Record<CardKey, T>;
/** Each show, three bars apart from the music's first rise. */
export const CARD = byCard<Card>((_, i) => {
  const open = 2 * BAR + 3 * BAR * i;
  return { open, in: open + OPEN, clip: open + 2.0, close: open + 7.02, rect: FRAME };
});
/** When each show's words stand on the right. */
export const SAY = byCard<readonly [number, number]>((k) => [CARD[k].open + 0.15, CARD[k].close - 0.1]);
/** When his hand writes each show's name: once its picture is in, before its seconds play. */
export const WRITE = byCard<readonly [number, number]>((k) => [CARD[k].open + 1.05, CARD[k].open + 1.95]);
BK.star = [WRITE.promo[1] + 0.05, WRITE.promo[1] + 0.65];

/** When the silver mark lands on the floor: first after the switch-off, then after each show folds away. */
export const LANDS = [BK.land, ...CARD_KEYS.map((k) => CARD[k].close + 0.9)];
/** Each opening and each landing sends a ring of light across the floor. */
export const RINGS = [BK.land, ...CARD_KEYS.flatMap((k) => [CARD[k].open, CARD[k].close + 0.9]), BK.home].sort(
  (a, b) => a - b,
);
/** «عدنا» switches the floor back on a step further on each beat. */
export const ON_BEATS = [0, 1, 2, 3].map((b) => BK.backOn + b * BEAT);

/**
 * How folded the mark's lines are. m unfolds the corners from the mark (0) to the frame (1); s gathers the middle
 * into the Y's point; go carries that point to the frame's centre; flat lays it out as the line a screen dies to;
 * fill thickens the lines from a 5 px line (0) to the mark's own stroke (1).
 */
export type Fold = { m: number; s: number; go: number; flat: number; fill: number; opacity: number; noMiddle: boolean };

export type BreakState = {
  /** his four corners standing round a rect: a picture, the player, or its small place */
  corners?: { rect: Rect; leg: number; opacity: number };
  /** the mark folding to or from a rect */
  fold?: { rect: Rect; f: Fold };
  /** the white of a screen switching on or off */
  white: Rect | null;
  /** the silver mark standing on the floor */
  mark: boolean;
};

const e = ease.inOut;
/** White, the height of a line or of the whole picture, as a screen switches on or off. */
const whiteRect = ([x, y, w, h]: Rect, k: number): Rect => {
  const hh = lerp(6, h, k);
  return [x, y + (h - hh) / 2, w, hh];
};

function openAt(rect: Rect, p: number): BreakState {
  if (p >= 0.75) {
    return {
      fold: { rect, f: { m: 1, s: 1, go: 1, flat: 1, fill: 0, opacity: 1, noMiddle: true } },
      white: whiteRect(rect, e(span(p, 0.75, OPEN))),
      mark: false,
    };
  }
  const f = {
    m: e(span(p, 0.15, 0.6)),
    s: e(span(p, 0.12, 0.42)),
    go: e(span(p, 0.3, 0.6)),
    flat: e(span(p, 0.6, 0.75)),
    fill: 1 - e(span(p, 0, 0.15)),
    opacity: span(p, 0, 0.06),
    noMiddle: false,
  };
  return { fold: { rect, f }, white: null, mark: p < 0.08 };
}

function closeAt(rect: Rect, q: number, slower = 1): BreakState {
  q /= slower;
  const f = {
    m: 1 - e(span(q, 0.3, 0.75)),
    s: 1 - e(span(q, 0.45, 0.75)),
    go: 1 - e(span(q, 0.3, 0.6)),
    flat: 1 - e(span(q, 0.15, 0.3)),
    fill: e(span(q, 0.75, 0.9)),
    opacity: 1 - span(q, 0.9, CLOSE),
    noMiddle: q < 0.15,
  };
  return { fold: { rect, f }, white: q < 0.15 ? whiteRect(rect, 1 - e(span(q, 0, 0.15))) : null, mark: q >= 0.9 };
}

/**
 * The player's place: it steps back to its small place at the start and grows back to its on-air place at the end.
 * On a screen too small for the small place, `small` is ONAIR, and the player cuts out and back in where it is.
 */
export function playerRect(t: number, small: Rect = SMALL): Rect {
  const k = t < BK.on ? e(span(t, ...BK.shrink)) : 1 - e(span(t, ...BK.grow));
  return ONAIR.map((v, i) => Math.round(lerp(v, small[i], k))) as unknown as Rect;
}

/** The player hides from the switch-off to the switch-on: it is never seen while paused. */
export const playerHidden = (t: number) => t >= BK.off && t < BK.on;

/** What the break shows at a second: the corners round the player, a fold, a show's frame, or the mark standing. */
export function stateAt(t: number, small: Rect = SMALL): BreakState {
  if (t < BK.off)
    return {
      corners: { rect: playerRect(t, small), leg: ease.out3(span(t, 0.2, 0.8)), opacity: 1 },
      white: null,
      mark: false,
    };
  if (t < BK.off + CLOSE * BK.first) return closeAt(small, t - BK.off, BK.first);
  for (const k of CARD_KEYS) {
    const c = CARD[k];
    if (t >= c.open && t < c.in) return openAt(c.rect, t - c.open);
    if (t >= c.in && t < c.close) return { corners: { rect: c.rect, leg: 1, opacity: 1 }, white: null, mark: false };
    if (t >= c.close && t < c.close + CLOSE) return closeAt(c.rect, t - c.close);
  }
  if (t >= BK.home && t < BK.on) return openAt(small, t - BK.home);
  if (t >= BK.on) {
    const opacity = 1 - span(t, BK.grow[1], BK.grow[1] + 0.4);
    return { corners: { rect: playerRect(t, small), leg: 1, opacity }, white: null, mark: false };
  }
  return { white: null, mark: true };
}

/** A show's picture is in from the moment its frame is fully open until it starts to fold. */
export const pictureShown = (k: CardKey, t: number) => t >= CARD[k].in && t < CARD[k].close;

/** Whose five seconds are playing, if any's. */
export const clipOn = (t: number): CardKey | null =>
  CARD_KEYS.find((k) => t >= CARD[k].clip && t < CARD[k].clip + CLIP_S) ?? null;

/** The four corners round a rect: GAP from it, legs of leg, the right-hand ones cut as in the mark. */
export function cornersOf([x, y, w, h]: Rect, leg = LEG) {
  type Pt = [number, number];
  return {
    tl: [
      [x - GAP, y + leg],
      [x - GAP, y - GAP],
      [x + leg, y - GAP],
    ] as Pt[],
    tr: [
      [x + w - leg, y - GAP],
      [x + w + GAP - CH, y - GAP],
      [x + w + GAP, y - GAP + CH],
      [x + w + GAP, y + leg],
    ] as Pt[],
    bl: [
      [x - GAP, y + h - leg],
      [x - GAP, y + h + GAP],
      [x + leg, y + h + GAP],
    ] as Pt[],
    br: [
      [x + w - leg, y + h + GAP],
      [x + w + GAP - CH, y + h + GAP],
      [x + w + GAP, y + h + GAP - CH],
      [x + w + GAP, y + h - leg],
    ] as Pt[],
  };
}
