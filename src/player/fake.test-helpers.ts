// A stand-in for YouTube's player that records what it is asked, for the players' unit tests.
import type { MakePlayer, PlayerEvents, YTPlayerLike } from "./youtube";

export type Call = [name: string, ...args: unknown[]];

export function fakeYouTube() {
  const calls: Call[] = [];
  let events: PlayerEvents | null = null;
  let state = -1;
  const rec =
    (name: string) =>
    (...args: unknown[]) =>
      void calls.push([name, ...args]);
  const player: YTPlayerLike = {
    cueVideoById: rec("cueVideoById"),
    loadVideoById: rec("loadVideoById"),
    playVideo: rec("playVideo"),
    pauseVideo: rec("pauseVideo"),
    seekTo: rec("seekTo"),
    getCurrentTime: () => 12.5,
    getPlayerState: () => state,
    setSize: rec("setSize"),
    mute: rec("mute"),
    unMute: rec("unMute"),
    setVolume: rec("setVolume"),
    setOption: rec("setOption"),
    unloadModule: rec("unloadModule"),
  };
  const make: MakePlayer = (_host, e) => {
    events = e;
    return player;
  };
  const host = { style: {} as Record<string, string> } as unknown as HTMLElement & { style: Record<string, string> };
  return {
    make,
    host,
    calls,
    names: () => calls.map((c) => c[0]),
    clear: () => void calls.splice(0),
    ready: () => events!.onReady(),
    state: (s: number) => {
      state = s;
      events!.onStateChange(s);
    },
    error: (code: number) => events!.onError(code),
  };
}
