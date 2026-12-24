// What draws a cut over the films: in WebGL (webgl.ts), or flat, for a television that has none or is too slow for it
// (flat.ts). Both draw the same looks at the same seconds.
import type { Look } from "../cut/types";
import type { Name } from "../title/solid";

export type Cuts = {
  /** makes a film's name ready, to be drawn as the look's "title" */
  name(n: Name): void;
  /** draws one moment; null, and none of it shows */
  draw(look: Look | null, t: number): void;
  /** draws with less from now on; false where it already draws with the least it can */
  lighten(): boolean;
  dispose(): void;
};
