// What to do about a television that is too slow for what is drawn: draw it smaller, and smaller again, and run fewer
// films at once; and only when the least of it is still far too much, twice running, draw it flat. One bad moment,
// another program at work, costs it some sharpness, never the channel's whole look.
import { tierFor } from "../../stage/tier";

const FAR_TOO_SLOW = 2;

/** Give it each measure of the frame rate. */
export function keepUp(on: { lighten(): boolean; fewer(): void; flat(): void }) {
  let slow = 0;
  return (fps: number) => {
    const tier = tierFor(fps);
    if (tier === "full") {
      slow = 0;
      return;
    }
    on.fewer();
    if (on.lighten()) return;
    slow = tier === "flat" ? slow + 1 : 0;
    if (slow === FAR_TOO_SLOW) on.flat();
  };
}
