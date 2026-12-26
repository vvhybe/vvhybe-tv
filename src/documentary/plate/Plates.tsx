// The plates the films of a break are told of in: each lies over its picture, and goes where it goes (cut/between.ts). It
// throws a shadow into the room behind it, and is in the shade itself while it waits.
import { memo, useEffect, useRef } from "react";
import type { Picture } from "../cut/types";
import { Plate } from "./Plate";

export type PlatesView = { draw(pictures: readonly Picture[]): void };

/** One that leaves, one that is told of, one that waits, and one that comes to wait. */
const PLATES = [0, 1, 2, 3];
/** They are drawn about as large as they are seen: an old television has little room for more. */
const SIZE = 0.56;
const BOX = { width: 1920 * SIZE, height: 1080 * SIZE, left: 960 * (1 - SIZE), top: 540 * (1 - SIZE) };

const createPlates = (plates: readonly HTMLElement[]): PlatesView => ({
  draw(pictures) {
    const on = pictures.filter((p) => p.plate);
    plates.forEach((el, i) => {
      const seen = on[i] ? "visible" : "hidden";
      if (el.style.visibility !== seen) el.style.visibility = seen;
      if (!on[i]) return;
      const { k, x, y, plate } = on[i];
      const size = (k / SIZE).toFixed(4);
      el.style.transform = `translate(${(x * 1920).toFixed(1)}px,${(y * 1080).toFixed(1)}px) scale(${size})`;
      (el.firstElementChild as HTMLElement).style.opacity = plate!.shade.toFixed(3);
    });
  },
});

export const Plates = memo(function Plates({ onView }: { onView: (v: PlatesView) => void }) {
  const plates = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => onView(createPlates(plates.current.filter((el) => el !== null))), [onView]);
  return PLATES.map((i) => (
    <div
      key={i}
      ref={(el) => void (plates.current[i] = el)}
      data-plate
      style={BOX}
      className="pointer-events-none invisible absolute z-3 [box-shadow:0_0_70px_46px_#000] will-change-transform"
    >
      <div className="absolute inset-0 bg-black opacity-0 will-change-[opacity]" />
      <Plate />
    </div>
  ));
});
