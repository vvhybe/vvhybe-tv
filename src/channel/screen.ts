// The screen the director plays on: its requests, mapped onto the scenes' views. Each scene shows only its own
// layers; leaving the break or the gap clears the break's layer.
import { applyBreak, endBreak, startBreak } from "../break/applyBreak";
import type { BreakView } from "../break/BreakLayer";
import type { ClipPlayer } from "../player/clip";
import type { EpisodePlayer } from "../player/episode";
import type { SoundEngine } from "../sound/engine";
import type { Stage } from "../stage/stage";
import {
  applyIdent,
  applySwitchOn,
  createSnow,
  setAsleep,
  setBand,
  setCredits,
  setLastMinute,
  shown,
} from "../tv/apply";
import type { AsleepView } from "../tv/Asleep";
import type { BandView } from "../tv/Band";
import type { CreditsView } from "../tv/EndCredits";
import type { IdentView } from "../tv/IdentWord";
import type { SwitchOnView } from "../tv/SwitchOn";
import type { Scene, Screen } from "./director";

export type Views = {
  band: BandView;
  credits: CreditsView;
  signal: HTMLCanvasElement;
  ident: IdentView;
  brk: BreakView;
  off: SwitchOnView;
  asleep: AsleepView;
  tooSmall: HTMLElement;
};

const BAND: Scene[] = ["signal", "onair", "next", "credits"];
const STAGE: Scene[] = ["break", "gap", "ident", "asleep", "off", "too-small"];

export function createScreen(
  v: Views,
  d: { stage(): Stage; clip: ClipPlayer; sound: SoundEngine; episode: EpisodePlayer; scale(): number },
): Screen & { stageShown(): boolean } {
  const snow = createSnow(v.signal);
  let current: Scene | null = null;
  return {
    scene(s) {
      if (s === current) return;
      if ((current === "break" || current === "gap") && s !== "break" && s !== "gap") endBreak(v.brk, d);
      current = s;
      shown(v.band.root, BAND.includes(s));
      shown(v.signal, s === "signal");
      if (s !== "credits") shown(v.credits.root, false);
      shown(v.ident.root, s === "ident");
      shown(v.tooSmall, s === "too-small");
      if (s === "too-small") shown(v.off.root, false);
      if (s !== "asleep") setAsleep(v.asleep, null);
    },
    stageShown: () => current !== null && STAGE.includes(current),
    band: (b) => setBand(v.band, b),
    lastMinute: (b, clock, p) => setLastMinute(v.band, b, clock, p),
    credits(c, on) {
      shown(v.credits.root, on);
      if (on) setCredits(v.credits, c);
    },
    snow: () => snow.frame(),
    ident: (name, t, state) => applyIdent(v.ident, name, t, state),
    breakStart: (cards) => startBreak(v.brk, cards),
    breakFrame: (t, mode) => applyBreak(v.brk, t, { ...d, stage: d.stage(), scale: d.scale() }, mode),
    breakEnd: () => endBreak(v.brk, d),
    switchOn: (t) => applySwitchOn(v.off, t),
    asleep: (words) => setAsleep(v.asleep, words),
  };
}
