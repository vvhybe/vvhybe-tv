/*
 * His mark as the pieces of a frame. The B's two bowls split into the four corners he frames his photos and video
 * with (the top bowl gives the top corners, square on the left and cut on the right; the lower bowl the bottom
 * ones); the Y, the slash and the stem are the middle. Logo units, y down, from the strokes in ./mark.ts.
 */
export type Pt = readonly [number, number];
export type Piece = "tl" | "tr" | "bl" | "br" | "y" | "slash" | "stem";

export const PIECES: Record<Piece, readonly Pt[]> = {
  tl: [
    [486, 900],
    [486, 119],
    [748, 119],
  ],
  tr: [
    [748, 119],
    [1010, 119],
    [1329, 398],
    [1329, 606],
  ],
  bl: [
    [446, 2180],
    [446, 2808],
    [711, 2808],
  ],
  br: [
    [711, 2808],
    [976, 2808],
    [1320, 2489],
    [1320, 2138],
  ],
  y: [
    [122, 710],
    [860, 1404],
    [1600, 712],
  ],
  slash: [
    [1488, 1192],
    [446, 2180],
  ],
  stem: [
    [855, 1780],
    [851, 2545],
  ],
};
/** The Y's point, where the middle gathers as the mark opens. */
export const VERTEX: Pt = [860, 1404];
export const CORNERS = ["tl", "tr", "bl", "br"] as const;
export const MIDDLE: ReadonlySet<Piece> = new Set<Piece>(["y", "slash", "stem"]);
