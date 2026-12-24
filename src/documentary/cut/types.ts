// What is on the screen at one moment of a cut. A cut is a pure function of its own clock, in seconds, so any moment of
// it can be asked for, drawn and tested alone; what draws it (src/documentary/screen.ts) keeps no time of its own.
import type { Frame } from "../../player/posters";
import type { Creature } from "../eye/creatures";

export type XY = readonly [number, number];
export type XYZ = readonly [number, number, number];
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
export type Picture = Place & { shot: Shot; o: number; filter?: string };

export type EyeLook = {
  of: Creature;
  /** how close: 1 is the whole iris, 330 px each side of the middle */
  near: number;
  /** the pupil's size, 1 as it was photographed */
  pupil: number;
  /** 0 to 1: how far the pupil is a hole, with the film behind it */
  hole?: number;
  /** where it looks, in irises */
  look?: XY;
  /** what the camera is over, in irises from the iris's middle … */
  pan?: XY;
  /** … or, 0 to 1, how far it has moved from there to the pupil's own middle */
  into?: number;
  light?: number;
};

export type EyesLook = {
  a: EyeLook | null;
  /** the next eye, growing out of the pupil of `a`, or out of the film where there is none */
  b?: EyeLook | null;
  /** how far it has grown, in irises */
  edge?: number;
  /** the blur of coming closer, how dark it is round the eye, how open the lids are, how low the camera leans */
  rush?: number;
  dusk?: number;
  lids?: number;
  tilt?: number;
  tone?: RGB;
  o?: number;
  /** how far above the middle all of it stands, in pixels */
  rise?: number;
};

export type Tint = { deep: RGB; mid: RGB; tip: RGB; ring: RGB };

/** The iris as a landscape, drawn behind the mark. */
export type IrisLook = {
  from: XYZ;
  up: XYZ;
  pupil: number;
  radius: number;
  light: number;
  core: number;
  burst: number;
  sclera: number;
  focus: number;
  aperture: number;
};

/** Solid metal in front of it all: a film's name, or the mark. */
export type SolidLook = {
  of: "title" | "mark";
  far: number;
  yaw: number;
  pitch: number;
  rise: number;
  sweep: number;
  lit: number;
  seen?: number;
};

/** What a film is given at the end: its bars, its grain, the light that strikes it. */
export type Finish = {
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
  picture?: Picture;
  /** a second picture over it, one dissolving into the other */
  over?: Picture;
  /** where the channel's own film is, when the cut opens onto it */
  film?: Place;
  eyes?: EyesLook;
  iris?: IrisLook;
  solid?: SolidLook;
  tint?: Tint;
  finish: Partial<Finish>;
};
