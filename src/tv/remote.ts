// The remote. Its first key switches the channel on (browsers allow sound only after one); after that there is
// nothing to pick, and only Back does anything: it leaves.

const BACK = new Set(["Escape", "Backspace", "GoBack", "BrowserBack"]);

export const isBack = (e: Pick<KeyboardEvent, "key">) => BACK.has(e.key);

export function createRemote(on: { switchOn(): void; back(): void; mayStart(): boolean }) {
  let started = false;
  return (e: Pick<KeyboardEvent, "key">) => {
    if (isBack(e)) return on.back();
    if (started || !on.mayStart()) return;
    started = true;
    on.switchOn();
  };
}
