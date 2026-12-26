// What is on the screen at one moment of a cut. A cut is a pure function of its own clock, in seconds, so any moment of
// it can be asked for, drawn and tested alone; what draws it (src/documentary/screen.ts) keeps no time of its own.
import type { Frame } from "../../player/posters";

export type XY = readonly [number, number];
export type RGB = readonly [number, number, number];

/** A few seconds of a film: which film, from which second of it, and when it is on, on the cut's clock. */
export type Shot = {
  video: string;
  at: number;
  from: number;
  to: number;
  /** YouTube's frame of the film that stands for it where the film itself cannot play */
  still: Frame;
  /** that still has lettering on it, and stands behind ours */
  dim?: boolean;
};

/** Where a film's picture is: `k` how large, `x` and `y` how far off its place in parts of the screen. */
export type Place = { k: number; x: number; y: number };
/** `plate`: it is seen in a plate, the window of the mark's bowls (plate/), so far in the `shade`, 0 to 1. */
export type Picture = Place & { shot: Shot; o: number; plate?: { shade: number } };

/** A place for a shot in a trailer, on its clock: which of the seconds picked for it goes there, or the glimpse there is
 *  of every film, begun `later` into it. */
export type Slot = { from: number; to: number; of: number | "glimpse"; later?: number };

/** The mark in silver, with what is behind it seen through its upper bowl (lens/). */
export type LensLook = {
  /** how close: 1, and all of the mark is seen; 17, and its bowl is wider than the screen */
  near: number;
  /** 0 to 1: how far the bowl has come to the middle of the screen */
  into: number;
  /** 0 to 1: how far the bowl is open */
  open: number;
  o: number;
};

/** Solid metal in front of it all: a film's name. */
export type SolidLook = {
  far: number;
  yaw: number;
  pitch: number;
  rise: number;
  sweep: number;
  lit: number;
  seen?: number;
};

/**
 * How a film is graded: a colour laid over it, and how much of it. Never a filter of the style sheet: over a playing film
 * that has the browser draw the whole screen twice, and halved the frame rate of every trailer.
 */
export type Grade = { veil: RGB; by: number };

/** What a film is given at the end: its grade, its bars, its grain, the light that strikes it. */
export type Finish = Grade & {
  shake: XY;
  ca: number;
  flash: number;
  streak: number;
  bars: number;
  grain: number;
  rays: number;
  bloom: number;
  dark: number;
  vignette: number;
};

export type Look = {
  /** each over the one before */
  pictures?: Picture[];
  /** the room the plates stand in: how far it has gone by, in pixels */
  room?: number;
  lens?: LensLook;
  solid?: SolidLook;
  finish: Partial<Finish>;
};
