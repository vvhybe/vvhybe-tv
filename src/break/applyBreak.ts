// The break on screen: startBreak fills it in for the four shows it names, applyBreak sets every element for a
// second of it, endBreak clears it. Only the episode's player changes size and place; the clips play in their
// picture's place; his lines, the words, the white and the star stay off every picture and player.
import { WORDS } from "../content/words";
import { ease, span } from "../lib/motion";
import { MIDDLE } from "../mark/pieces";
import type { ClipPlayer } from "../player/clip";
import type { EpisodePlayer } from "../player/episode";
import { showPoster } from "../player/posters";
import type { Promo, Show, When } from "../schedule/types";
import { musicLevelAt } from "../sound/cues";
import type { SoundEngine } from "../sound/engine";
import type { Stage } from "../stage/stage";
import { PIECE_NAMES, type BreakView } from "./BreakLayer";
import { foldLines, LINE_W, tint } from "./lines";
import {
  BK,
  CARD,
  CARD_KEYS,
  clipOn,
  cornersOf,
  LEG,
  ONAIR,
  pictureShown,
  playerHidden,
  playerRect,
  SAY,
  SMALL,
  stateAt,
  WRITE,
  type BreakState,
  type CardKey,
} from "./timeline";

export type Card = { show: Show; at: string; when: When; promo?: Promo };
export type BreakDeps = {
  stage: Pick<Stage, "breakFrame" | "project" | "fillW">;
  clip: Pick<ClipPlayer, "cue" | "start" | "tick" | "off">;
  sound: Pick<SoundEngine, "level">;
  episode: Pick<EpisodePlayer, "place" | "show" | "hide">;
  /** the stage's scale on this screen */
  scale: number;
};
/** "cuts" on a screen too small for the player's small place: it cuts out and back in where it is. */
export type BreakMode = "full" | "cuts";
export const breakMode = (scale: number): BreakMode => (scale < 0.45 ? "cuts" : "full");

const text = (el: Element, sel: string, value: string) => void (el.querySelector(sel)!.textContent = value);

export function startBreak(view: BreakView, cards: Record<CardKey, Card>) {
  for (const k of CARD_KEYS) {
    const { show, at, when, promo } = cards[k];
    showPoster(view.pics[k], show.face.poster);
    const say = view.say[k];
    text(say, "[data-hand]", show.name);
    text(say, "[data-c]", WORDS.from(show.from));
    if (promo) {
      text(say, "[data-k]", promo.kick);
      text(say, "[data-d]", promo.days);
      text(say, "[data-t]", promo.at);
    } else text(say, "[data-t]", WORDS.at(at, when));
  }
  view.star.style.display = cards.promo.promo?.star ? "" : "none";
  view.run = { cuts: Object.fromEntries(CARD_KEYS.map((k) => [k, cards[k].show.face.clip])) as never, cued: null };
}

function drawLines(view: BreakView, st: BreakState, stage: BreakDeps["stage"]) {
  type P = [number, number];
  let look: { pts: Partial<Record<string, P[]>>; width: number; color: string; opacity: number; noMiddle: boolean };
  let fade: Partial<Record<string, number>> = {};
  if (st.fold) {
    const l = foldLines(st.fold.rect, st.fold.f, stage.project, stage.fillW());
    look = l;
    fade = l.fade;
  } else if (st.corners) {
    const { rect, leg, opacity } = st.corners;
    look = {
      pts: cornersOf(rect, LEG * leg),
      width: LINE_W,
      color: tint(1),
      opacity: opacity * Math.min(1, leg * 3),
      noMiddle: true,
    };
  } else {
    view.lines.style.visibility = "hidden";
    return;
  }
  view.lines.style.visibility = look.opacity > 0.001 ? "visible" : "hidden";
  Object.assign(view.lines.style, { opacity: String(look.opacity), stroke: look.color, strokeWidth: `${look.width}` });
  for (const n of PIECE_NAMES) {
    const p = look.pts[n];
    const hide = !p || (look.noMiddle && MIDDLE.has(n));
    view.paths[n].setAttribute("d", hide ? "" : "M" + p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L"));
    view.paths[n].style.opacity = n in fade ? String(fade[n]) : "";
  }
}

const shownIf = (el: Element, on: boolean) => el.toggleAttribute("data-on", on);
const visible = (el: HTMLElement | SVGElement, on: boolean) => (el.style.visibility = on ? "visible" : "hidden");

export function applyBreak(view: BreakView, t: number, deps: BreakDeps, mode: BreakMode) {
  const small = mode === "cuts" ? ONAIR : SMALL;
  deps.stage.breakFrame(t);
  const st = stateAt(t, small);
  drawLines(view, st, deps.stage);

  visible(view.white, !!st.white);
  if (st.white) {
    const [x, y, w, h] = st.white;
    Object.assign(view.white.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
  }

  // the episode: it steps back to its small place, hides, and comes back the same way
  if (playerHidden(t)) deps.episode.hide();
  else if (deps.episode.place(playerRect(t, small), deps.scale)) deps.episode.show();
  view.fade.style.opacity = String(span(t, BK.on + 0.35, BK.on + 1.15));

  // each show's five seconds in its picture's place; while a picture waits for its seconds, they are cued, hidden
  const on = clipOn(t);
  let live = false;
  if (view.run && on) {
    deps.clip.start(on, view.run.cuts[on], CARD[on].rect);
    live = deps.clip.tick(t - CARD[on].clip);
    view.run.cued = null;
  } else if (view.run) {
    deps.clip.off();
    const soon = CARD_KEYS.find((k) => t >= CARD[k].open && t < CARD[k].clip);
    if (soon && view.run.cued !== soon) {
      deps.clip.cue(view.run.cuts[soon], CARD[soon].rect);
      view.run.cued = soon;
    }
  }
  for (const k of CARD_KEYS) visible(view.pics[k], pictureShown(k, t) && !(k === on && live));
  deps.sound.level(musicLevelAt(t, !!on));

  // the words on the right, the names written once the picture is in
  shownIf(view.say.back, t >= BK.back[0] && t < BK.back[1]);
  for (const k of CARD_KEYS) {
    shownIf(view.say[k], t >= SAY[k][0] && t < SAY[k][1]);
    const hand = view.say[k].querySelector<HTMLElement>("[data-hand]")!;
    hand.style.clipPath = `inset(0 0 0 ${((1 - ease.inOut(span(t, ...WRITE[k]))) * 100).toFixed(2)}%)`;
  }
  shownIf(view.again, t >= BK.again[0] && t < BK.again[1]);
  // his star, drawn beside the week's pick, above its frame, never on the picture
  view.star.style.opacity = t >= BK.star[0] && t < SAY.promo[1] ? "1" : "0";
  view.star.querySelector("path")!.style.strokeDashoffset = String(1 - ease.inOut(span(t, ...BK.star)));
}

export function endBreak(view: BreakView, deps: Pick<BreakDeps, "clip">) {
  deps.clip.off();
  for (const k of CARD_KEYS) visible(view.pics[k], false);
  visible(view.white, false);
  visible(view.lines, false);
  for (const el of [...Object.values(view.say), view.again]) shownIf(el, false);
  view.star.style.opacity = "0";
  view.fade.style.opacity = "0";
  view.run = null;
}
