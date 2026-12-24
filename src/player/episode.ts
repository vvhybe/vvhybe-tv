// The episode's player. It changes only its size and place, plays only while it shows, and is cued, never playing,
// while hidden. It is never smaller than YouTube's 200×200 real pixels.
import type { Rect } from "../break/timeline";
import { MIN_PX, placePlayer, STATE, type MakePlayer, type YTPlayerLike } from "./youtube";

export class EpisodePlayer {
  private player: YTPlayerLike;
  private ready = false;
  private visible = false;
  private pending: { video: string; at: number } | null = null;
  private at: string | null = null; // the place it stands, so a frame that doesn't move it changes nothing
  private volume = 100;
  private muted = true; // as YouTube's starts (PLAYER_VARS); asked before it is ready, it is kept till it is
  private ended: () => void = () => {};
  private failed: (code: number) => void = () => {};

  constructor(
    private host: HTMLElement,
    make: MakePlayer,
  ) {
    host.style.visibility = "hidden";
    this.player = make(host, {
      onReady: () => {
        this.ready = true;
        if (!this.muted) this.player.unMute();
        if (this.pending) this.cue(this.pending.video, this.pending.at);
      },
      onStateChange: (state) => state === STATE.ENDED && this.ended(),
      onError: (code) => this.failed(code),
    });
  }

  /** false, and nothing changes, for a place under 200×200 real pixels */
  place(rect: Rect, scale: number): boolean {
    if (rect[2] * scale < MIN_PX || rect[3] * scale < MIN_PX) return false;
    if (this.at === rect.join()) return true;
    this.at = rect.join();
    placePlayer(this.host, this.player, rect);
    return true;
  }

  show() {
    if (this.visible) return;
    this.visible = true;
    this.host.style.visibility = "visible";
  }

  hide() {
    if (!this.visible) return; // hidden, it can't be playing
    this.pause();
    this.visible = false;
    this.host.style.visibility = "hidden";
  }

  cue(video: string, at: number) {
    if (!this.ready) {
      this.pending = { video, at };
      return;
    }
    this.pending = null;
    this.player.cueVideoById({ videoId: video, startSeconds: at });
  }

  /** false while hidden: a player plays only while it is seen */
  play(): boolean {
    if (!this.visible || !this.ready) return false;
    this.player.playVideo();
    return true;
  }

  pause() {
    if (this.ready) this.player.pauseVideo();
  }

  time(): number {
    return this.ready ? this.player.getCurrentTime() : 0;
  }

  state(): number {
    return this.ready ? this.player.getPlayerState() : STATE.UNSTARTED;
  }

  /** 1 whole, 0 gone: its picture's opacity and its sound's volume together, for a fade */
  level(k: number) {
    const volume = Math.round(k * 100);
    if (volume === this.volume || !this.ready) return;
    this.volume = volume;
    this.host.style.opacity = String(volume / 100);
    this.player.setVolume(volume);
  }

  mute(on: boolean) {
    this.muted = on;
    if (!this.ready) return;
    if (on) this.player.mute();
    else this.player.unMute();
  }

  onEnd(cb: () => void) {
    this.ended = cb;
  }

  onError(cb: (code: number) => void) {
    this.failed = cb;
  }
}
