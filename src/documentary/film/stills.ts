// The stills that stand for films that are not running. Each is fetched and painted, under the plate, before its shot
// comes, so that a cut has nothing left to do but show it: an old television has no time for more.
import { showFrame } from "../../player/posters";
import type { Shot } from "../cut/types";

export type Stills = {
  /** has the pictures of these shots ready, the soonest first, as many as there is room for */
  ready(shots: readonly Shot[]): void;
  /** the picture of a shot, on a place that is not one of the `busy` */
  of(shot: Shot, busy: readonly HTMLImageElement[]): HTMLImageElement;
};

const pictureOf = (s: Shot) => `${s.video}/${s.still}`;

export function createStills(places: readonly HTMLImageElement[]): Stills {
  const holds = new Map<HTMLImageElement, string>();
  let wanted: string[] = [];

  function put(img: HTMLImageElement, shot: Shot) {
    const picture = pictureOf(shot);
    if (holds.get(img) === picture) return;
    holds.set(img, picture);
    img.removeAttribute("src"); // until it comes, nothing rather than another film
    showFrame(img, shot.video, shot.still);
  }
  /** The place that will be missed least: one whose picture is not wanted soon, else the one wanted last. */
  const spare = (free: readonly HTMLImageElement[]) => {
    const turn = (img: HTMLImageElement) => {
      const at = wanted.indexOf(holds.get(img) ?? "");
      return at < 0 ? Infinity : at;
    };
    return free.reduce((best, img) => (turn(img) > turn(best) ? img : best));
  };

  return {
    ready(shots) {
      const next = new Map<string, Shot>();
      for (const shot of shots) {
        if (next.size === places.length) break;
        if (!next.has(pictureOf(shot))) next.set(pictureOf(shot), shot);
      }
      wanted = [...next.keys()];
      const held = new Set(holds.values());
      for (const [picture, shot] of next) if (!held.has(picture)) put(spare(places), shot);
    },
    of(shot, busy) {
      const free = places.filter((img) => !busy.includes(img));
      const img = free.find((i) => holds.get(i) === pictureOf(shot)) ?? spare(free.length ? free : places);
      put(img, shot);
      return img;
    },
  };
}
