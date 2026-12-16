// A television doesn't doze off: once switched on, the channel holds a screen wake lock, so the computer or TV
// showing it stays awake between shows, when no video holds it awake. The browser lets go of the lock whenever the
// page is hidden, so it is taken again each time the page is seen. Browsers without one, or that refuse it, go on
// as before.
type WakeLock = { request(type: "screen"): Promise<unknown> };

export function keepAwake(
  nav: { wakeLock?: WakeLock } = navigator as { wakeLock?: WakeLock },
  page: EventTarget = document,
  visible: () => boolean = () => document.visibilityState === "visible",
): () => void {
  const take = () => void nav.wakeLock?.request("screen").catch(() => {});
  const seen = () => visible() && take();
  take();
  page.addEventListener("visibilitychange", seen);
  return () => page.removeEventListener("visibilitychange", seen);
}
