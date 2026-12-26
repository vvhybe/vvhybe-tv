// The director of the documentary channel: film after film on the server's clock, and between two of them a break that
// is worked out from the same clock, so every television shows the same one. It joins wherever the channel is; follows
// a film by the film's own time, so an advertisement of YouTube's pushes its end back and the break grows shorter,
// never the film; and keeps the next film's hour, which has been told, to the second.
import { actOf, type Act } from "./break/acts";
import { clockIn, closingOf, pieceAt, planBreak } from "./break/plan";
import { rise } from "./cut/curves";
import { ENTER_S, joining } from "./cut/joining";
import type { Look } from "./cut/types";
import { WORDS } from "./content/words";
import type { Reel } from "./film/reel";
import type { Programme } from "./schedule/programme";
import type { Film, Showing } from "./schedule/types";
import type { Screen } from "./screen";
import type { Sound } from "./sound/engine";
import { sayFilm, sentence, sentenceClock } from "./sound/narrators";
import type { SpotPlayer } from "./spots/player";
import { SPOT_S } from "./spots/spots";
import type { EpisodePlayer } from "../player/episode";
import { STATE } from "../player/youtube";
import { createRemote } from "../tv/remote";
import { smallMode } from "../tv/small";
import type { Rect } from "../break/timeline";

export type DirectorDeps = {
  clock: { now(): number };
  programme: Programme;
  episode: Pick<
    EpisodePlayer,
    "place" | "show" | "hide" | "cue" | "play" | "time" | "state" | "onError" | "mute" | "level"
  >;
  reel: Pick<Reel, "open" | "take" | "tick" | "close">;
  sound: Sound;
  /** the channel's own films */
  spots: SpotPlayer;
  screen: Screen;
  /** the stage's scale on this screen */
  scale(): number;
  online(): boolean;
  back(): void;
};

const FULL: Rect = [0, 0, 1920, 1080];
/** A film that can't play: removed, not embeddable, or blocked here. */
const UNPLAYABLE = new Set([100, 101, 150]);
/** The players of a break are made this long before the film ends, and given their shots this long before. */
const OPEN_S = 40;
/** One of the channel's own films stands ready this long before its turn. */
const READY_S = 4;
const PLAN_S = 8;
/** How many of the films to come a break may tell of: nearly a day of them. */
export const TOLD_OF = 26;
/** The next film is asked for this long before its hour: a little before the opening, during which an old television has
 *  no time for what YouTube does then. */
const CUE_S = SPOT_S.opening + 6;
/** How long a film takes to leave, picture and sound. */
const FADE_S = 0.8;
/** A film just begun starts at its beginning, not a second into it. */
const JUST_S = 4;
/** With less than this left of a film, a television that is switched on goes to what follows. */
const LITTLE_S = 20;
/** After the break, a film that is this late is waited for behind the mark. */
const PATIENCE_S = 2.5;
/** Time that leaps this far between two frames, either way: the television slept, or its clock was put right. */
const LEAP_S = 60;
/** How long a film may stand still before it is asked to play again. */
const STALL_S = 3;
/** … and one that waits at its first second, for a player that was not there yet when it was asked. */
const WAITING_S = 0.3;
const AIR_FADE_S = 1.2;
/** A film joined in its middle is named aloud this long after it is seen, the film's own sound low for as long as that takes. */
const NAMED_S = 1.2;
const NAMING_S = 5;
const LOW_LEVEL = 0.3;
const RUNNING: ReadonlySet<number> = new Set([STATE.PLAYING, STATE.BUFFERING, STATE.ENDED]);

type Planned = { from: number; acts: Act[] };
/** A film on the air: `ready`, when it began to play; `lensAt`, when the mark comes up to wait for it. */
type OnAir = {
  kind: "film";
  showing: Showing;
  film: Film;
  /** when its video's first second would have been on, by the clock */
  origin: number;
  lensAt: number;
  ready: number | null;
  /** joined in its middle, by someone who has not been told its name: when it was said, once it is */
  named: number | "not yet" | null;
  next: Planned | null;
};
type InBreak = { kind: "break"; acts: Act[]; until: number; act: Act | null; cued: boolean };

const DARK: Look = { finish: { dark: 1, bars: 0, vignette: 0, grain: 0 } };
const LOST_WORDS = { words: [{ text: WORDS.offline, style: "low", from: 1, to: Infinity }] } satisfies Pick<
  Act,
  "words"
>;

export function createDirector(d: DirectorDeps) {
  let on: OnAir | InBreak | null = null;
  let offlineSince: number | null = null;
  let last = 0; // the frame before
  let askedAt = 0; // when the film was last seen running, or asked to
  let cued: string | null = null; // the video last asked for, whose error an error is
  const cannot = new Set<string>(); // the films that couldn't play here

  const filmOf = (s: Showing) => (cannot.has(s.film.video) ? d.programme.standIn(s, cannot) : s.film);
  const cue = (video: string, at: number) => {
    cued = video;
    d.episode.cue(video, at);
  };

  d.episode.onError((code) => {
    if (!UNPLAYABLE.has(code) || cued === null) return;
    cannot.add(cued);
    if (on?.kind === "film")
      on = null; // taken up again from the clock, with what can stand in for it
    else if (on) on.cued = false;
  });

  const remote = createRemote({
    wake: () => {
      d.sound.wake();
      d.spots.wake();
      d.episode.mute(false);
    },
    back: () => d.back(),
  });

  // ---------------------------------------------------------------- a break

  const plan = (from: number, until: number, now: number): Planned => {
    const acts = planBreak(from, until, d.programme.after(now, TOLD_OF)).map((p) => actOf(p, until));
    d.reel.open();
    d.reel.take(
      acts.flatMap(({ piece, shots }) =>
        shots.map((shot) => ({
          shot,
          from: piece.from + (shot.from - piece.clock) * 1000,
          to: piece.from + (shot.to - piece.clock) * 1000,
        })),
      ),
    );
    d.sound.load(acts.map((a) => a.score));
    d.spots.load(acts.flatMap((a) => a.spot ?? []));
    return { from, acts };
  };

  function startBreak({ acts }: Planned, until: number) {
    d.episode.hide();
    d.screen.air(null);
    on = { kind: "break", acts, until, act: null, cued: false };
  }

  function followBreak(b: InBreak, now: number) {
    if (now >= b.until) return startFilm(now, now + PATIENCE_S * 1000, b.cued);
    if (!b.cued && b.until - now < CUE_S * 1000) {
      b.cued = true;
      const next = d.programme.after(now, 1)[0];
      const film = filmOf(next);
      if (film) cue(film.video, film.start);
    }
    d.reel.tick(now);
    const piece = pieceAt(
      b.acts.map((a) => a.piece),
      now,
    );
    const act = b.acts.find((a) => a.piece === piece) ?? null;
    if (act !== b.act) {
      b.act = act;
      d.screen.act(act);
      const clock = () => (act ? clockIn(act.piece, d.clock.now()) : 0);
      if (act) d.sound.play(act.score, clock);
      else d.sound.stop();
      if (act?.spot) d.spots.play(act.spot, clock);
      else d.spots.stop();
    }
    const coming = b.acts.find((a) => a.piece.from > now);
    if (coming?.spot && !act?.spot && coming.piece.from - now < READY_S * 1000) d.spots.ready(coming.spot);
    const t = act ? clockIn(act.piece, now) : 0;
    d.screen.look(act ? act.look(t) : DARK, t);
  }

  // ---------------------------------------------------------------- a film

  /** Takes up the film whose time it is, where the clock has it. `cuedAhead`: it waits at its first second already. */
  function startFilm(now: number, lensAt: number, cuedAhead = false) {
    const showing = d.programme.at(now);
    const film = filmOf(showing);
    const gone = (now - showing.start) / 1000;
    const into = gone < JUST_S ? 0 : gone;
    d.sound.stop();
    d.spots.stop();
    d.screen.act(null);
    if (!film || film.start + into > film.end - LITTLE_S)
      return startBreak(plan(film ? now : showing.start, showing.until, now), showing.until);
    d.reel.close();
    d.sound.forget();
    // before anything is asked of the player, which may refuse there and then
    const origin = showing.start - film.start * 1000;
    on = { kind: "film", showing, film, origin, lensAt, ready: null, named: into ? "not yet" : null, next: null };
    askedAt = now;
    if (!cuedAhead || into || cued !== film.video) cue(film.video, film.start + into);
    d.episode.place(FULL, d.scale());
    d.episode.show();
    d.episode.level(0);
    d.episode.play();
  }

  /** The way in, `r` seconds after it began to play: through the mark that waited, or simply out of the dark. */
  function comeIn(f: OnAir, now: number) {
    const r = f.ready === null ? null : (now - f.ready) / 1000;
    const waited = f.lensAt <= (f.ready ?? now);
    if (waited) d.screen.look(r !== null && r >= ENTER_S ? null : joining((now - f.lensAt) / 1000, r), 0);
    else d.screen.look(r === null ? DARK : r >= 1 ? null : { finish: { ...DARK.finish, dark: 1 - rise(r, 0, 1) } }, 0);
    d.episode.level(r === null ? 0 : rise(r, 0, 0.8));
  }

  /** Says the name of a film joined in its middle, once there is sound; and how loud the film is meanwhile. */
  function name(f: OnAir, now: number) {
    if (f.named === "not yet" && f.ready !== null && now - f.ready > NAMED_S * 1000 && d.sound.awake()) {
      f.named = now;
      d.sound.play(
        sentence(sayFilm(f.film)),
        sentenceClock(() => (d.clock.now() - now) / 1000),
      );
    }
    if (typeof f.named !== "number") return 1;
    const t = (now - f.named) / 1000;
    return 1 - (1 - LOW_LEVEL) * (rise(t, 0, 0.3) - rise(t, NAMING_S, NAMING_S + 0.8));
  }

  function followFilm(f: OnAir, now: number, leapt: boolean) {
    const { film, showing } = f;
    const state = d.episode.state();
    const v = d.episode.time();
    const behind = (now - f.origin) / 1000 - v;
    if (now >= showing.until || (leapt && Math.abs(behind) > LEAP_S)) return begin(now);
    if (f.ready === null && state === STATE.PLAYING) f.ready = now;

    if (RUNNING.has(state)) askedAt = now;
    else if (now - askedAt >= (f.ready === null && state === STATE.CUED ? WAITING_S : STALL_S) * 1000) {
      d.episode.play();
      askedAt = now;
    }

    // it ends when it ends, and always in time for what the next one begins with
    const latest = showing.until - SPOT_S[closingOf(d.programme.after(now, 1)[0])] * 1000;
    const ends = f.next?.from ?? Math.min(latest, f.ready === null ? Infinity : now + (film.end - v) * 1000);
    const left = (ends - now) / 1000;
    if (left < OPEN_S) {
      d.reel.open();
      d.spots.load(["leave"]);
    }
    if (!f.next && left < PLAN_S) f.next = plan(Math.max(now, ends), showing.until, now);
    if (f.next) {
      d.reel.tick(now);
      if (now >= f.next.from) return startBreak(f.next, showing.until);
    }

    comeIn(f, now);
    const level = name(f, now);
    const seen = f.ready === null ? 0 : (now - f.ready) / 1000 - ENTER_S;
    const going = f.next ? rise(left, 0, FADE_S) : 1;
    if (going < 1 || level < 1) d.episode.level(going * level);
    d.screen.air({ film, t: Math.max(0, seen), seen: rise(seen, 0, AIR_FADE_S) * going });
  }

  // ----------------------------------------------------------------

  /** Takes up the channel where the clock has it. */
  function begin(now: number) {
    const showing = d.programme.at(now);
    d.sound.stop();
    d.spots.stop();
    d.screen.act(null);
    if (now < showing.ends) return startFilm(now, now);
    startBreak(plan(showing.ends, showing.until, now), showing.until);
  }

  function dropAll() {
    d.episode.hide();
    d.reel.close();
    d.sound.stop();
    d.spots.stop();
    d.screen.air(null);
    on = null;
  }

  return {
    frame() {
      const now = d.clock.now();
      const leapt = Math.abs(now - last) > LEAP_S * 1000;
      last = now;
      const small = smallMode(d.scale()) === "too-small";
      d.screen.tooSmall(small);
      if (small) {
        if (on) dropAll();
        d.screen.act(null);
        d.screen.look(null, 0);
        return;
      }
      if (!d.online()) {
        // the network dropped: the mark waits in the dark until it is back, and the channel is taken up at the clock
        if (offlineSince === null) dropAll();
        const t = (now - (offlineSince ??= now)) / 1000;
        d.screen.act(LOST_WORDS);
        d.screen.look(joining(t, null), t);
        return;
      }
      offlineSince = null;
      if (!on || (leapt && on.kind === "break")) begin(now);
      if (on?.kind === "film") followFilm(on, now, leapt);
      if (on?.kind === "break") followBreak(on, now);
    },
    key: (e: Pick<KeyboardEvent, "key">) => remote(e),
  };
}
