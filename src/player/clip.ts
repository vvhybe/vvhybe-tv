// The clips' own player: one YouTube player moved to each show's picture in the break. It is cued while hidden as
// a picture waits for its seconds, plays one show at a time, and if a clip isn't playing a second and a half after
// its start (an ad, a slow network), it hides and the picture stays.
import { CLIP_S, type CardKey, type Rect } from "../break/timeline";
import { placePlayer, STATE, type MakePlayer, type YTPlayerLike } from "./youtube";

export type Cut = { video: string; start: number };
const GIVE_UP_S = 1.5;

export class ClipPlayer {
  private player: YTPlayerLike;
  private ready = false;
  private muted = false;
  private cued: Cut | null = null;
  private on: { key: CardKey; failed: boolean } | null = null;

  constructor(
    private host: HTMLElement,
    make: MakePlayer,
  ) {
    host.style.visibility = "hidden";
    this.player = make(host, { onReady: () => (this.ready = true), onStateChange: () => {}, onError: () => {} });
  }

  /** Cues a show's seconds in the hidden player, in its picture's place. */
  cue(cut: Cut, rect: Rect) {
    if (!this.ready) return;
    this.off();
    placePlayer(this.host, this.player, rect);
    this.player.cueVideoById({ videoId: cut.video, startSeconds: cut.start, endSeconds: cut.start + CLIP_S });
    this.cued = cut;
  }

  /** Shows and plays a show's seconds; again for the same show changes nothing. */
  start(key: CardKey, cut: Cut, rect: Rect) {
    if (!this.ready || this.on?.key === key) return;
    this.off();
    placePlayer(this.host, this.player, rect);
    this.host.style.visibility = "visible";
    const wasCued = this.cued?.video === cut.video && this.cued.start === cut.start;
    if (wasCued) this.player.playVideo();
    else this.player.loadVideoById({ videoId: cut.video, startSeconds: cut.start, endSeconds: cut.start + CLIP_S });
    this.cued = null;
    if (this.muted) this.player.mute();
    else {
      this.player.unMute();
      this.player.setVolume(100);
    }
    this.on = { key, failed: false };
  }

  /** Whether the clip shows, `sinceClip` seconds after its start; false once it has given up. */
  tick(sinceClip: number): boolean {
    if (!this.on) return false;
    if (!this.on.failed && sinceClip > GIVE_UP_S && this.player.getPlayerState() !== STATE.PLAYING) {
      this.player.pauseVideo();
      this.host.style.visibility = "hidden";
      this.on.failed = true;
    }
    return !this.on.failed;
  }

  off() {
    if (this.on && this.ready) this.player.pauseVideo();
    this.on = null;
    this.host.style.visibility = "hidden";
  }

  mute(on: boolean) {
    this.muted = on;
    if (!this.ready || !this.on) return;
    if (on) this.player.mute();
    else this.player.unMute();
  }
}
