/** The television is a 1920×1080 stage: it scales to fit the window whole, centred, with black round it. */
export const STAGE_W = 1920;
export const STAGE_H = 1080;

/** So little of a pixel is only how a computer divides. */
const NOTHING = 1e-6;

/**
 * `cut`: the whole pixels inside the stage, which are all that is shown of it. A last pixel that is only partly the
 * stage's would blend every layer with what is under it, and a line of that would show along the edge.
 */
export function fitStage(w: number, h: number) {
  const scale = Math.min(w / STAGE_W, h / STAGE_H);
  const left = (w - STAGE_W * scale) / 2;
  const top = (h - STAGE_H * scale) / 2;
  const [x, y] = [Math.floor(left + 1 - NOTHING), Math.floor(top + 1 - NOTHING)];
  const [right, foot] = [Math.floor(w - left + NOTHING), Math.floor(h - top + NOTHING)];
  return { scale, left, top, cut: { left: x, top: y, width: right - x, height: foot - y } };
}
