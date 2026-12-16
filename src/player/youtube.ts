// YouTube's IFrame API, as the channel uses it: privacy-enhanced mode, no controls, nothing of YouTube's own drawn
// over the picture: no captions, and its title and logo clipped off (see reach). Only the calls the channel makes
// are typed here.
import type { Rect } from "../break/timeline";

export type YTPlayerLike = {
  cueVideoById(o: { videoId: string; startSeconds?: number; endSeconds?: number }): void;
  loadVideoById(o: { videoId: string; startSeconds?: number; endSeconds?: number }): void;
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getPlayerState(): number;
  setSize(width: number, height: number): void;
  mute(): void;
  unMute(): void;
  setVolume(volume: number): void;
  setOption(module: string, option: string, value: unknown): void;
  unloadModule(module: string): void;
};

export type PlayerEvents = { onReady(): void; onStateChange(state: number): void; onError(code: number): void };
/** Puts a player inside `host` and returns it; YouTube's own, or a fake in tests. */
export type MakePlayer = (host: HTMLElement, events: PlayerEvents) => YTPlayerLike;

export const STATE = { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 } as const;
export const HOST = "https://www.youtube-nocookie.com";
// muted from the start: before a key, a browser plays a video by itself only without sound
export const PLAYER_VARS = {
  controls: 0,
  disablekb: 1,
  rel: 0,
  playsinline: 1,
  iv_load_policy: 3,
  fs: 0,
  mute: 1,
} as const;
/** YouTube's smallest player, in real pixels. */
export const MIN_PX = 200;

type YTNamespace = {
  Player: new (
    el: HTMLElement,
    o: {
      host: string;
      width: number;
      height: number;
      playerVars: typeof PLAYER_VARS;
      events: {
        onReady(): void;
        onStateChange(e: { data: number }): void;
        onError(e: { data: number }): void;
        onApiChange(): void;
      };
    },
  ) => YTPlayerLike;
};
type WithYouTube = typeof window & { YT?: YTNamespace; onYouTubeIframeAPIReady?: () => void };

let api: Promise<YTNamespace> | null = null;

/** Injects YouTube's IFrame API once. */
export function loadYouTube(): Promise<YTNamespace> {
  api ??= new Promise((resolve, reject) => {
    const w = window as WithYouTube;
    const before = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => {
      before?.();
      resolve(w.YT!);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      api = null; // the next call tries again
      reject(new Error("YouTube's player didn't load"));
    };
    document.head.append(script);
  });
  return api;
}

export const youTubeMaker =
  (YT: YTNamespace): MakePlayer =>
  (host, events) => {
    const el = document.createElement("div");
    host.append(el);
    const player: YTPlayerLike = new YT.Player(el, {
      host: HOST,
      width: 640,
      height: 360,
      playerVars: PLAYER_VARS,
      events: {
        onReady: () => events.onReady(),
        onStateChange: (e) => events.onStateChange(e.data),
        onError: (e) => events.onError(e.data),
        // captions are never drawn over the picture: YouTube loads its captions module with a video, even one whose
        // uploader turned them on, and the channel takes them off and unloads the module each time it does
        onApiChange: () => {
          player.setOption("captions", "track", {});
          player.unloadModule("captions");
        },
      },
    });
    return player;
  };

/**
 * How far a player reaches past its picture, above and below: YouTube draws its title along the player's top and its
 * logo along its foot, both outside the picture then, which its host clips (the host centres the player and hides what
 * overflows). A 16:9 video still fills the picture exactly: YouTube fits it to the width and letterboxes the rest.
 */
export const reach = (h: number) => Math.round(Math.max(h * 0.12, 72));

/** Moves and sizes a player: the only things the channel ever changes about it. */
export function placePlayer(host: HTMLElement, player: YTPlayerLike, [x, y, w, h]: Rect) {
  player.setSize(w, h + 2 * reach(h));
  Object.assign(host.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
}
