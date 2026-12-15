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
