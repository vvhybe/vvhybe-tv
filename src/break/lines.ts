/*
 * The mark drawn as his ink: where its seven pieces stand at a moment of a fold, on screen. The projection puts a
 * logo point where the silver mark stands (its front face), so the ink lands exactly on the silver; with no 3D it
 * is a flat drawing of the mark.
 */
import { lerp } from "../lib/motion";
import { CORNERS, PIECES, VERTEX, type Piece, type Pt } from "../mark/pieces";
import { cornersOf, type Fold, type Rect } from "./timeline";

export const LINE_W = 5;
const INK = [74, 124, 255];
const BONE = [236, 235, 230];
/** Ink near the mark, bone as the lines reach the frame. */
export const tint = (k: number) => `rgb(${INK.map((c, i) => Math.round(lerp(c, BONE[i], k))).join(",")})`;

type P = [number, number];
const lerpPts = (a: readonly P[], b: readonly P[], k: number): P[] =>
  a.map((p, i) => [lerp(p[0], b[i][0], k), lerp(p[1], b[i][1], k)]);

export type Lines = {
  pts: Record<Piece, P[]>;
  /** the slash and the stem fade as they gather into the Y's point */
  fade: Partial<Record<Piece, number>>;
  width: number;
  color: string;
  opacity: number;
  noMiddle: boolean;
};

export function foldLines(rect: Rect, f: Fold, project: (p: Pt) => P, fillW: number): Lines {
  const mk = Object.fromEntries(Object.entries(PIECES).map(([k, pts]) => [k, pts.map(project)])) as Record<Piece, P[]>;
  const frame = cornersOf(rect);
  const pts = {} as Record<Piece, P[]>;
  for (const k of CORNERS) pts[k] = lerpPts(mk[k], frame[k], f.m);
  const V = project(VERTEX);
  const [x, y, w, h] = rect;
  const C: P = [x + w / 2, y + h / 2];
  const shift = [(C[0] - V[0]) * f.go, (C[1] - V[1]) * f.go];
  const gather = (ps: P[], to: number): P[] =>
    ps.map(([px, py]) => [lerp(px, V[0], to) + shift[0], lerp(py, V[1], to) + shift[1]]);
  pts.y = gather(mk.y, 0.86 * f.s);
  if (f.flat > 0) pts.y = lerpPts(pts.y, [[C[0] - w / 2, C[1]], C, [C[0] + w / 2, C[1]]], f.flat);
  pts.slash = gather(mk.slash, f.s);
  pts.stem = gather(mk.stem, f.s);
  return {
    pts,
    fade: { slash: 1 - f.s, stem: 1 - f.s },
    width: lerp(LINE_W, fillW, f.fill),
    color: tint(f.m),
    opacity: f.opacity,
    noMiddle: f.noMiddle,
  };
}
