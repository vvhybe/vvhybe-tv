// The shots of a break: the films themselves, played from their channels a few seconds at a time, without sound, by a
// few YouTube players that take turns (cast.ts). A shot whose player is not running when it comes shows the film's
// still; if the film arrives while it is on, it takes its place. The players are made for a break and gone after it.
// For a television that can do no more, it is `plain`: its pictures are only moved and faded, never filtered.
import type { Picture, Shot } from "../cut/types";
import { placePlayer, STATE, type MakePlayer, type YTPlayerLike } from "../../player/youtube";
import { cast, type Role, type Take } from "./cast";
import { createStills } from "./stills";

/** A film that is this close to its shot's second is its shot. */
const NEAR_S = 9;
/** With less than this left of a shot, its still stays. */
const WORTH_S = 0.45;
/** What is on stands over the plate, everything else under it: a player sent ahead goes on playing there. */
const OVER_PLATE = 2;
/** The light left to a still with lettering on it, where our own words stand. */
const DIM = 0.35;

/** How much of a picture's light a filter leaves it: all that is kept of the filter where it is plain. */
const lightOf = (filter: string) =>
  filter.split("brightness(").reduce((k, part, i) => (i ? k * parseFloat(part) : k), 1);

type Player = { box: HTMLElement; api: YTPlayerLike; ready: boolean; video: string | null };
type Part = Role & { sent?: boolean; done?: boolean };

export type ReelView = {
  root: HTMLElement;
  /** the pictures that stand for a film that is not running */
  stills: readonly HTMLImageElement[];
  /** a new place for a player, in the root */
  makeBox(): HTMLElement;
};

export type Reel = {
  /** makes the players, a little before they are needed */
  open(): void;
  /** gives them their shots */
  take(takes: readonly Take[]): void;
  /** sends each ahead to its next shot; every frame */
  tick(now: number): void;
  /** shows these pictures, each over the one before, and nothing where there are none */
  show(pictures: readonly Picture[], now: number): void;
  close(): void;
};

export function createReel(
  { root, stills, makeBox }: ReelView,
  make: MakePlayer,
  count: () => number,
  plain = false,
): Reel {
  const pictureOf = createStills(stills);
  let players: Player[] = [];
  let parts: Part[] = [];
  /** the shots no player plays, in their order */
  let still: Take[] = [];
  const refused = new Set<string>(); // films that can't play here
  const seen = new Map<Shot, { live: boolean; still: HTMLImageElement | null }>(); // no still where it ran at once
  let graded = "";
  let ahead: number | null = null; // which of them the stills are ready from

  function open() {
    if (players.length) return;
    players = Array.from({ length: count() }, () => {
      const box = makeBox();
      const p: Player = {
        box,
        ready: false,
        video: null,
        api: make(box, {
          onReady: () => {
            p.ready = true;
            placePlayer(box, p.api, [0, 0, 1920, 1080]);
          },
          onStateChange: () => {},
          onError: () => p.video && refused.add(p.video),
        }),
      };
      return p;
    });
  }

  function send({ player, shot, from }: Part, now: number) {
    const p = players[player];
    const start = Math.max(0, shot.at - (from - now) / 1000); // at its second just when it comes
    if (p.video === shot.video) {
      p.api.seekTo(start, true);
      p.api.playVideo();
    } else p.api.loadVideoById({ videoId: shot.video, startSeconds: start });
    p.video = shot.video;
  }

  function running({ sent, player, shot, from }: Part, now: number) {
    const p = players[player];
    if (!sent || p.video !== shot.video || p.api.getPlayerState() !== STATE.PLAYING) return false;
    return Math.abs(p.api.getCurrentTime() - (shot.at + (now - from) / 1000)) < NEAR_S;
  }

  return {
    open,
    take(takes) {
      open();
      const can = takes.filter((t) => !refused.has(t.shot.video));
      parts = cast(can, players.length);
      still = takes.filter((t) => !parts.some((p) => p.shot === t.shot)).sort((a, b) => a.from - b.from);
      ahead = null;
    },
    tick(now) {
      const at = still.findIndex((t) => now < t.to);
      if (at !== ahead) pictureOf.ready(at < 0 ? [] : still.slice(at).map((t) => t.shot));
      ahead = at;
      for (const part of parts) {
        if (part.done) continue;
        const p = players[part.player];
        if (!part.sent && now >= part.go && now < part.to && p.ready) {
          send(part, now);
          part.sent = true;
        }
        if (now < part.to) continue;
        part.done = true;
        if (part.sent) p.api.pauseVideo();
      }
    },
    show(pictures, now) {
      for (const shot of [...seen.keys()]) if (!pictures.some((p) => p.shot === shot)) seen.delete(shot);
      const on = new Map<HTMLElement, number>();
      pictures.forEach(({ shot, o, k, x, y, filter }, i) => {
        const part = parts.find((r) => r.shot === shot);
        let s = seen.get(shot);
        if (!s) {
          const busy = [...seen.values()].flatMap((other) => other.still ?? []);
          const live = !!part && running(part, now);
          s = { live, still: live ? null : pictureOf.of(shot, busy) };
          seen.set(shot, s);
          if (s.still && !plain) s.still.style.filter = shot.dim ? `brightness(${DIM})` : "";
        } else if (!s.live && part && (part.to - now) / 1000 > WORTH_S) s.live = running(part, now);
        const el = s.still && !s.live ? s.still : players[part!.player].box;
        on.set(el, OVER_PLATE + i);
        // over the plate, which is black, less of a picture is a darker one
        const light = plain ? Math.min(1, lightOf(filter ?? "")) * (shot.dim ? DIM : 1) : 1;
        el.style.opacity = String(+(o * light).toFixed(3));
        el.style.transform = `translate(${(x * 1920).toFixed(1)}px,${(y * 1080).toFixed(1)}px) scale(${k.toFixed(4)})`;
      });
      for (const el of [...stills, ...players.map((p) => p.box)]) {
        const z = String(on.get(el) ?? 0);
        if (el.style.zIndex !== z) el.style.zIndex = z;
      }
      const asked = plain ? "" : (pictures[0]?.filter ?? "");
      if (asked !== graded) root.style.filter = graded = asked;
    },
    close() {
      for (const p of players) p.box.remove();
      players = [];
      parts = [];
      still = [];
      seen.clear();
    },
  };
}
