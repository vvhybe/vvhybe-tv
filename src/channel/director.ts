// The director: one slot after another on the server's clock. Each frame it reads where the clock says the channel
// is, joins it there whenever it wasn't already following it (switching on, a new slot, the network back), and
// otherwise follows the episode by the player's own time: ads push the break and the credits later, and only the
// slot's end is kept by the clock, so the credits absorb the delay. It never seeks forward inside an episode. At the
// credits the show fades out where it is, and the next show's own seconds play in its place beside what's next.
import type { Card } from "../break/applyBreak";
import { ONAIR, WRITE, type CardKey } from "../break/timeline";
import { ease, span } from "../lib/motion";
import type { EpisodePlayer } from "../player/episode";
import { STATE } from "../player/youtube";
import { airing, identFor, phaseAt, SIGNAL_S, BREAK_S, standIns, upcoming, videoOf } from "../schedule/resolve";
import type { Airing, Ident, Phase, Schedule } from "../schedule/types";
import type { SoundEngine } from "../sound/engine";
import type { Stage } from "../stage/stage";
import { createRemote } from "../tv/remote";
import {
  asleepWords,
  clockOf,
  creditsCard,
  dayName,
  lastMinuteBand,
  onAirBand,
  type BandText,
  type CreditsCard,
} from "../tv/scenes";
import { breakMode, creditsRect, smallMode, type BreakMode } from "../tv/small";

export type Scene =
  "off" | "too-small" | "signal" | "onair" | "next" | "credits" | "break" | "ident" | "gap" | "asleep";

/** What the director asks of the screen; the DOM behind it is the screen's (screen.ts). */
export type Screen = {
  scene(s: Scene): void;
  band(b: BandText): void;
  lastMinute(b: ReturnType<typeof lastMinuteBand>, clock: Pick<BandText, "day" | "time">, p: number | null): void;
  credits(c: CreditsCard, shown: boolean): void;
  snow(): void;
  ident(name: Ident, t: number, state: { word: boolean; out: boolean }): void;
  breakStart(cards: Record<CardKey, Card>): void;
  breakFrame(t: number, mode: BreakMode): void;
  breakEnd(): void;
  /** the switched-off screen (t null) or the tube t seconds after the key; true once it has given way */
  switchOn(t: number | null): boolean;
  asleep(words: string): void;
};

export type DirectorDeps = {
  clock: { now(): number };
  schedule: Schedule;
  episode: Pick<
    EpisodePlayer,
    "place" | "show" | "hide" | "cue" | "play" | "pause" | "time" | "state" | "onError" | "mute" | "level"
  >;
  stage: Pick<Stage, "ident" | "still">;
  sound: Pick<SoundEngine, "wake" | "break" | "ident" | "stop">;
  screen: Screen;
  /** the stage's scale on this screen */
  scale(): number;
  online(): boolean;
  back(): void;
};

/** An episode that can't play: removed, not embeddable, or blocked here. */
const UNPLAYABLE = new Set([100, 101, 150]);
const FAILED_SIGNAL_S = 5;
/** How long a shown episode may stand still (paused, cued, refused its autoplay) before it is asked to play again. */
const STALL_S = 3;
const RUNNING: ReadonlySet<number> = new Set([STATE.PLAYING, STATE.BUFFERING, STATE.ENDED]);
/** how long the show takes to fade out, picture and sound, when its credits come */
const FADE_S = 0.5;
/** the gap's view: the break held where its first card is open, the name written, before its clip */
const GAP_T = WRITE.next[1] + 0.01;

/** Where the episode's own time crosses into the break, the last minute and the credits, and when the slot ends. */
function pointsOf(a: Airing) {
  const video: Partial<Record<Phase, number>> = {};
  let v = a.episode.start;
  for (const p of a.plan) {
    video[p.phase] ??= v;
    if (p.phase === "onair" || p.phase === "next" || p.phase === "credits") v += p.to - p.from;
  }
  const ident = a.plan.find((p) => p.phase === "ident")!;
  return {
    breakAt: video.break,
    nextAt: video.next ?? video.credits!,
    creditsAt: video.credits!,
    /** where the last minute's strip fills: the credits, or the end of a short, which has none */
    lastAt: video.credits ?? a.episode.end,
    identStart: a.start + ident.from * 1000,
  };
}

function cardsAt(s: Schedule, now: number): Record<CardKey, Card> {
  const [next, la, lb] = upcoming(s, now, 3).map(({ show, at, when }) => ({ show, at, when }));
  const promo = s.promos[Math.floor(now / 3_600_000) % s.promos.length]; // the same on every TV, a new one each hour
  const show = s.shows.find((x) => x.id === promo.show)!;
  return { next, la, lb, promo: { show, at: promo.at, when: "today", promo } };
}

export function createDirector(d: DirectorDeps) {
  /** on from the start, the way a tube television comes on (see SwitchOn) */
  let tubeFrom: number | null = d.clock.now();
  let joined = false;
  let a: Airing | null = null;
  /** What the channel joined: its slot, or, between slots, the phase (a gap or sleep), so either change rejoins. */
  let joinedAs: number | Phase | null = null;
  let pts: ReturnType<typeof pointsOf> | null = null;
  let scene: Scene = "off";
  let since = 0; // when the scene began, in the channel's time
  let breakDone = false;
  /** Whether the player holds the show's intro, before the episode. */
  let inIntro = false;
  let failedAt: number | null = null;
  let identName: Ident = "drop";
  let askedAt = 0; // when the episode was last asked to play
  /** the videos that couldn't play here; each one's airings go to its show's next episode (standIns) */
  const cannot = new Set<string>();
  let schedule = d.schedule;
  let cued: string | null = null; // the video last loaded, whose error an error is
  /** Whether the player holds the next show's own seconds, in the credits, in place of the faded show. */
  let previewing = false;

  /** Asks the episode to play; false if it failed there and then, its error handled before play returned. */
  const playing = () => {
    d.episode.play();
    return failedAt === null;
  };

  const cue = (video: string, at: number) => {
    cued = video;
    d.episode.cue(video, at);
    d.episode.level(1); // whole again after a fade
  };

  /** Cues, in the credits, the next show's own seconds, as its picture in the break plays them; false if none. */
  const cuePreview = (now: number) => {
    previewing = true;
    const clip = upcoming(schedule, now, 1)[0]?.show.face.clip;
    if (clip) cue(clip.video, clip.start);
    return !!clip;
  };

  const enter = (s: Scene, at: number) => {
    scene = s;
    since = at;
  };

  d.episode.onError((code) => {
    if (!UNPLAYABLE.has(code) || cued === null) return;
    cannot.add(cued);
    schedule = standIns(d.schedule, cannot);
    if (previewing) return d.episode.hide(); // the next show's seconds: what's next stays up without them
    // in an ident, the next slot's episode was cued ahead: that slot takes up its stand-in when it starts
    if (failedAt !== null || scene === "ident") return;
    failedAt = d.clock.now();
    d.episode.hide();
    enter("signal", failedAt);
  });

  const remote = createRemote({
    wake: () => {
      d.sound.wake();
      d.episode.mute(false);
    },
    back: () => d.back(),
  });

  function startBreak(now: number, t: number, cards = cardsAt(schedule, now)) {
    d.screen.breakStart(cards);
    enter("break", now - t * 1000);
  }

  function startIdent(now: number, t: number) {
    d.episode.hide();
    previewing = false;
    identName = identFor(schedule, a!);
    if (t < 0.5) d.sound.ident(identName);
    // what airs next, a gap's short or the next slot's episode, cued and hidden, so it is ready when its signal ends
    const [next] = upcoming(schedule, now, 1);
    const coming = airing(schedule, a!.start + a!.plan.at(-1)!.to * 1000) ?? (next && airing(schedule, next.start));
    if (coming) cue(videoOf(coming, "signal"), coming.intro?.start ?? coming.episode.start);
    enter("ident", now - t * 1000);
  }

  function startGap(now: number) {
    d.sound.stop();
    d.screen.breakStart(cardsAt(schedule, now));
    enter("gap", now);
  }

  /** Takes up the channel where the clock has it. */
  function join(now: number) {
    joined = true;
    breakDone = false;
    failedAt = null;
    const ph = phaseAt(schedule, now);
    a = ph.airing;
    joinedAs = a?.start ?? ph.phase;
    pts = a && pointsOf(a);
    if (!a) {
      d.episode.hide();
      if (ph.phase === "gap") startGap(now);
      else enter("asleep", now);
      return;
    }
    if (ph.phase === "ident") return startIdent(now, ph.t);
    d.episode.hide();
    inIntro = videoOf(a, ph.phase) !== a.episode.video;
    previewing = false;
    // in the credits, what's next and its own seconds: never the end of the show
    if (ph.phase !== "credits") cue(videoOf(a, ph.phase), ph.videoAt ?? a.episode.start);
    else cuePreview(now);
    if (ph.phase === "break") {
      d.sound.break(ph.t);
      return startBreak(now, ph.t);
    }
    // on air, the last minute or the credits: the episode loads at the clock's second behind the signal
    breakDone =
      inIntro || ph.phase === "signal" ? false : ph.phase !== "onair" || (pts!.breakAt ?? Infinity) < (ph.videoAt ?? 0);
    enter("signal", ph.phase === "signal" ? now - ph.t * 1000 : now);
  }

  /** Follows the episode by its own time, and the slot's end by the clock. */
  function follow(now: number) {
    const t = (now - since) / 1000;
    if (failedAt !== null) {
      if (scene !== "signal" || t < FAILED_SIGNAL_S) return;
      // the show's next episode takes the slot up where the clock has it; with none that can play, the gap
      const standIn = phaseAt(schedule, now).airing;
      if (standIn && !cannot.has(standIn.episode.video)) join(now);
      else startGap(now);
      return;
    }
    if (scene === "gap" || scene === "asleep" || !a || !pts) return;
    if (scene !== "ident" && now >= pts.identStart) return startIdent(now, (now - pts.identStart) / 1000);
    const v = d.episode.time();
    if (scene === "signal") {
      if (t < SIGNAL_S || d.episode.state() === STATE.UNSTARTED) return; // static until its signal ends and it's loaded
      d.episode.place(ONAIR, d.scale());
      d.episode.show();
      if (!playing()) return; // refused there and then: the signal it failed to
      enter(inIntro ? "onair" : previewing || v >= pts.creditsAt ? "credits" : v >= pts.nextAt ? "next" : "onair", now);
    } else if (scene === "onair" && inIntro) {
      if (v < a.intro!.end) return;
      inIntro = false; // the intro is over: the episode, from its start, in the same picture
      cue(a.episode.video, a.episode.start);
      playing();
    } else if (scene === "onair") {
      if (!breakDone && pts.breakAt !== undefined && v >= pts.breakAt) {
        d.episode.pause();
        d.sound.break(0);
        startBreak(now, 0);
      } else if (v >= pts.nextAt) enter("next", now);
    } else if (scene === "break") {
      if (t < BREAK_S) return;
      d.screen.breakEnd();
      breakDone = true;
      d.episode.place(ONAIR, d.scale()); // where the break left it, shown: it only plays while seen
      d.episode.show();
      if (!playing()) return;
      enter(v >= pts.nextAt ? "next" : "onair", now);
    } else if (scene === "next" && v >= pts.creditsAt) enter("credits", now);
    else if (scene === "credits" && !previewing && t >= FADE_S) {
      // the show has faded out: it stops, and the next show's seconds play in its place
      d.episode.pause();
      if (!cuePreview(now)) d.episode.hide();
      else {
        d.episode.place(creditsRect(smallMode(d.scale())), d.scale());
        playing();
      }
    }
    // a television keeps playing: an episode that stands still on screen is asked again
    if ((scene === "onair" || scene === "next" || scene === "credits") && !RUNNING.has(d.episode.state())) {
      if (now - askedAt >= STALL_S * 1000) {
        d.episode.play();
        askedAt = now;
      }
    } else askedAt = now;
  }

  /** What each scene puts on screen this frame. */
  function show(now: number, mode: ReturnType<typeof smallMode>) {
    const t = (now - since) / 1000;
    d.screen.scene(scene);
    const clock = { day: dayName(now), time: clockOf(now) };
    if (a && (scene === "signal" || scene === "onair")) d.screen.band(onAirBand(a, now));
    if (scene === "signal" && Math.round(t * 30) % 2 === 0) d.screen.snow();
    if (scene === "next" && pts) {
      const p = (d.episode.time() - pts.nextAt) / Math.max(1, pts.lastAt - pts.nextAt);
      d.screen.lastMinute(lastMinuteBand(schedule, now), clock, p);
    }
    if (scene === "credits" && a) {
      const full = mode === "full";
      if (full) d.screen.band(onAirBand(a, now));
      else d.screen.lastMinute(lastMinuteBand(schedule, now), clock, null);
      d.screen.credits(creditsCard(schedule, now), full);
      if (previewing) d.episode.place(creditsRect(mode), d.scale());
      else {
        d.episode.place(ONAIR, d.scale()); // fading out where it is, never squeezed while it plays
        d.episode.level(1 - ease.inOut(span(t, 0, FADE_S)));
      }
    }
    if (scene === "onair" || scene === "next") d.episode.place(ONAIR, d.scale());
    if (scene === "break") d.screen.breakFrame(t, breakMode(d.scale()));
    if (scene === "gap") d.screen.breakFrame(GAP_T, breakMode(d.scale()));
    if (scene === "ident") d.screen.ident(identName, t, d.stage.ident(identName, t));
    if (scene === "asleep") {
      d.stage.still("asleep", now / 1000);
      d.screen.asleep(asleepWords(schedule, now));
    }
  }

  return {
    frame() {
      const now = d.clock.now();
      const mode = smallMode(d.scale());
      if (mode === "too-small") {
        d.episode.hide();
        d.stage.still("standing", now / 1000);
        d.screen.scene("too-small");
        return;
      }
      if (tubeFrom !== null && d.screen.switchOn((now - tubeFrom) / 1000)) tubeFrom = null;
      if (!d.online()) {
        // the network dropped: the signal's static, until it's back and the channel rejoins at the clock
        if (joined) d.episode.hide();
        joined = false;
        enter("signal", now);
        d.screen.scene("signal");
        d.screen.snow();
        return;
      }
      const ph = phaseAt(schedule, now);
      if (!joined || (ph.airing?.start ?? ph.phase) !== joinedAs) join(now);
      else follow(now);
      show(now, mode);
    },
    key: (e: Pick<KeyboardEvent, "key">) => remote(e),
  };
}
