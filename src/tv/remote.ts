// The remote. The channel is on from the start, its sound off: browsers allow sound only after a key, so the first
// key turns it on; after that there is nothing to pick, and only Back does anything: it leaves.

const BACK = new Set(["Escape", "Backspace", "GoBack", "BrowserBack"]);

/** What a click, a touch or a key pressed before the channel stands for: any key but Back. */
export const ANY_KEY = { key: "Unidentified" } as KeyboardEvent;

export const isBack = (e: Pick<KeyboardEvent, "key">) => BACK.has(e.key);

export function createRemote(on: { wake(): void; back(): void }) {
  let awake = false;
  return (e: Pick<KeyboardEvent, "key">) => {
    if (isBack(e)) return on.back();
    if (awake) return;
    awake = true;
    on.wake();
  };
}
