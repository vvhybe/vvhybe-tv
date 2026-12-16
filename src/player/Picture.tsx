// Where the episode plays: the picture. It clips the top and the foot of YouTube's player, where YouTube draws its
// title and its logo (see reach), and lets no pointer reach the player. Everything inside it is YouTube's; the
// channel's own mark lies on it in the band, as a television's does.
import type { Ref } from "react";

export function Picture({ ref }: { ref: Ref<HTMLDivElement> }) {
  return (
    <div
      data-player
      ref={ref}
      className="pointer-events-none absolute z-2 flex items-center justify-center overflow-hidden bg-black"
    />
  );
}
