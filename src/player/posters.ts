// YouTube's own pictures of a video, from i.ytimg.com: shown whole, never cropped or drawn on.
export const posterUrl = (id: string, size: "maxresdefault" | "hqdefault" = "maxresdefault") =>
  `https://i.ytimg.com/vi/${id}/${size}.jpg`;

/** Shows a video's largest picture, falling back to the 480×360 one where YouTube has no larger. */
export function showPoster(img: HTMLImageElement, id: string) {
  const fallback = () => {
    if (img.src !== posterUrl(id, "hqdefault")) img.src = posterUrl(id, "hqdefault");
  };
  img.onerror = fallback;
  // YouTube answers a missing size with a 120×90 grey placeholder
  img.onload = () => img.naturalWidth <= 120 && fallback();
  img.src = posterUrl(id);
}

/** One of the three frames YouTube keeps of a video, at a quarter, half and three quarters of it: no lettering on it.
 *  0 is the video's own picture, for the few that have none either. */
export type Frame = 0 | 1 | 2 | 3;

/** The same frame, small: 320×180, which YouTube has of every video. */
export const smallFrameUrl = (id: string, n: Frame) => `https://i.ytimg.com/vi/${id}/mq${n || "default"}.jpg`;

/** Shows a video's frame, large where YouTube has it so, else 480×360. */
export function showFrame(img: HTMLImageElement, id: string, n: Frame) {
  const url = (size: "maxres" | "hq") => `https://i.ytimg.com/vi/${id}/${size}${n || "default"}.jpg`;
  img.onerror = () => {
    if (img.src !== url("hq")) img.src = url("hq");
  };
  img.onload = () => img.naturalWidth <= 120 && img.onerror?.("");
  img.src = url("maxres");
}
