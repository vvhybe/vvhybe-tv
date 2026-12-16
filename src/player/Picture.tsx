// Where the episode plays: the picture. It clips the top and the foot of YouTube's player, where YouTube draws its
// title and its logo (see reach), lets no pointer reach the player, and wears the channel's bug in its corner, as a
// television's picture does. Everything inside it is YouTube's: the bug is drawn by CSS, so React keeps nothing there.
import type { CSSProperties, Ref } from "react";
import { MARK_H, MARK_PATH, MARK_W } from "../mark/mark";

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MARK_W} ${MARK_H}"><path d="${MARK_PATH}" fill="#eceef3"/></svg>`;
const BUG = {
  "--bug": `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
  "--bug-ratio": `${MARK_W} / ${MARK_H}`,
} as CSSProperties;

export function Picture({ ref }: { ref: Ref<HTMLDivElement> }) {
  return (
    <div
      data-player
      ref={ref}
      style={BUG}
      className="pointer-events-none absolute z-2 flex items-center justify-center overflow-hidden bg-black after:absolute after:top-[4%] after:right-[2.5%] after:aspect-(--bug-ratio) after:h-[10%] after:bg-(image:--bug) after:bg-contain after:bg-no-repeat after:opacity-60"
    />
  );
}
