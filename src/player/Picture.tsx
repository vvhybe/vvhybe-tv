// Where the episode plays: the picture. It clips the top and the foot of YouTube's player, where YouTube draws its
// title and its logo (see reach), and lets no pointer reach the player. Everything inside it is YouTube's; the
// channel's own mark lies on it in the band, as a television's does.
import type { Ref } from "react";
import { cx } from "../lib/cx";

type Props = {
  ref: Ref<HTMLDivElement>;
  /** it fades and moves often: the browser keeps it apart, so that nothing under it is painted again */
  moves?: boolean;
};

export function Picture({ ref, moves = false }: Props) {
  return (
    <div
      data-player
      ref={ref}
      className={cx(
        "pointer-events-none absolute z-2 flex items-center justify-center overflow-hidden bg-black",
        moves && "will-change-[opacity]",
      )}
    />
  );
}
