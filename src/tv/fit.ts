/** The television is a 1920×1080 stage: it scales to fit the window whole, centred, with black round it. */
export const STAGE_W = 1920;
export const STAGE_H = 1080;

export function fitStage(w: number, h: number) {
  const scale = Math.min(w / STAGE_W, h / STAGE_H);
  return { scale, left: (w - STAGE_W * scale) / 2, top: (h - STAGE_H * scale) / 2 };
}
