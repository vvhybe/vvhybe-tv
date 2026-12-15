// How much 3D a television can carry. "flat" is no WebGL, or under 30 frames a second over the first two seconds:
// the same beats, drawn flat. "lite" keeps the 3D at a lower resolution.
export type Tier = "full" | "lite" | "flat";

export function pickTier(gl: WebGL2RenderingContext | WebGLRenderingContext | null, fps?: number): Tier {
  if (!gl) return "flat";
  if (fps === undefined) return "full";
  return fps < 30 ? "flat" : fps < 45 ? "lite" : "full";
}
