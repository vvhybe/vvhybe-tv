// A stand-in for YouTube's IFrame API, routed in by the e2e tests for https://www.youtube.com/iframe_api, so the
// channel can be driven without the network and its players watched. Each player is a plain <div class="yt-fake">
// in the iframe's place, whose data-state, data-video, data-time and data-muted say what it is doing. window.ytFake lets a
// test slow a start down (an ad, a slow network) or fail a video.
(() => {
  const fake = (window.ytFake = { players: [], adMs: 0, failing: new Set() });

  class Player {
    constructor(el, opts) {
      this.opts = opts;
      this.state = -1;
      this.video = null;
      this.t = 0;
      this.since = null; // performance.now() when it started playing
      this.muted = Boolean(opts.playerVars?.mute); // as YouTube's, muted from the start if asked
      this.calls = [];
      this.el = document.createElement("div");
      this.el.className = "yt-fake";
      this.el.id = el.id;
      this.el.style.cssText = "flex:none;background:#123"; // sized and laid out as YouTube's iframe is
      el.replaceWith(this.el);
      this.setSize(opts.width ?? 640, opts.height ?? 360);
      this.show();
      fake.players.push(this);
      setTimeout(() => opts.events?.onReady?.({ target: this }), 0);
    }
    show() {
      Object.assign(this.el.dataset, {
        state: String(this.state),
        video: this.video ?? "",
        time: String(this.t),
        muted: String(this.muted),
      });
    }
    set(state) {
      this.state = state;
      this.show();
      this.opts.events?.onStateChange?.({ data: state, target: this });
    }
    cueVideoById({ videoId, startSeconds = 0 }) {
      this.calls.push(["cue", videoId, startSeconds]);
      this.video = videoId;
      this.t = startSeconds;
      this.since = null;
      this.set(5);
    }
    loadVideoById(o) {
      this.calls.push(["load", o.videoId, o.startSeconds ?? 0]);
      this.cueVideoById(o);
      this.playVideo();
    }
    playVideo() {
      this.calls.push(["play"]);
      if (fake.failing.has(this.video)) {
        this.opts.events?.onError?.({ data: 150, target: this });
        return;
      }
      const go = () => {
        this.since = performance.now();
        this.set(1);
      };
      if (fake.adMs) {
        this.set(3);
        setTimeout(go, fake.adMs);
      } else go();
    }
    pauseVideo() {
      this.calls.push(["pause"]);
      this.t = this.getCurrentTime();
      this.since = null;
      this.set(2);
    }
    seekTo(s) {
      this.calls.push(["seek", s]);
      this.t = s;
      if (this.since !== null) this.since = performance.now();
      this.show();
    }
    getCurrentTime() {
      return this.since === null ? this.t : this.t + (performance.now() - this.since) / 1000;
    }
    getPlayerState() {
      return this.state;
    }
    setSize(w, h) {
      this.calls?.push(["setSize", w, h]);
      Object.assign(this.el.style, { width: `${w}px`, height: `${h}px` });
    }
    mute() {
      this.muted = true;
      this.show();
    }
    unMute() {
      this.muted = false;
      this.show();
    }
    isMuted() {
      return this.muted;
    }
    setVolume() {}
    getIframe() {
      return this.el;
    }
  }

  window.YT = { Player, PlayerState: { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 } };
  window.onYouTubeIframeAPIReady?.();
})();
