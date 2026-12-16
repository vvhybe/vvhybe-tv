import { describe, expect, it } from "vitest";
import { BAR, BEAT } from "../sound/music";
import {
  BK,
  CARD,
  CLIP_S,
  cornersOf,
  FRAME,
  GAP,
  ON_BEATS,
  ONAIR,
  playerHidden,
  playerRect,
  pictureShown,
  SMALL,
  stateAt,
  WRITE,
  clipOn,
  type CardKey,
  type Rect,
} from "./timeline";

const KEYS: CardKey[] = ["next", "la", "lb", "promo"];
const times = () => Array.from({ length: Math.round(46.08 / 0.05) + 1 }, (_, i) => i * 0.05);
const inside = ([x, y]: readonly number[], [rx, ry, rw, rh]: Rect) => x > rx && x < rx + rw && y > ry && y < ry + rh;
const contains = ([ox, oy, ow, oh]: Rect, [x, y, w, h]: Rect) =>
  x >= ox - 0.01 && y >= oy - 0.01 && x + w <= ox + ow + 0.01 && y + h <= oy + oh + 0.01;

describe("the break's times, on the music's bars", () => {
  it("is sixteen bars of 2.88 s", () => {
    expect(BEAT).toBe(0.72);
    expect(BAR).toBeCloseTo(2.88);
    expect(BK.ms).toBeCloseTo(46080);
  });

  it("switches off on the first bar's third beat and lands on the second bar's downbeat", () => {
    expect(BK.off).toBeCloseTo(1.44);
    expect(BK.land).toBeCloseTo(2.88);
  });

  it("opens round each show three bars apart, from the music's first rise", () => {
    expect(CARD.next.open).toBeCloseTo(5.76);
    expect(CARD.la.open).toBeCloseTo(14.4);
    expect(CARD.lb.open).toBeCloseTo(23.04);
    expect(CARD.promo.open).toBeCloseTo(31.68);
    expect(CARD.promo.clip).toBeCloseTo(33.68);
    expect(CARD.promo.close).toBeCloseTo(38.7);
    expect(WRITE.next[0]).toBeCloseTo(6.81);
    expect(WRITE.next[1]).toBeCloseTo(7.71);
    expect(BK.star[0]).toBeCloseTo(33.68);
    expect(BK.star[1]).toBeCloseTo(34.28);
  });

  it("comes back on the music's second rise, a step on each beat", () => {
    expect(BK.backOn).toBeCloseTo(40.32);
    expect(ON_BEATS.map((b) => +b.toFixed(2))).toEqual([40.32, 41.04, 41.76, 42.48]);
    expect(BK.home).toBeCloseTo(42.48);
    expect(BK.on).toBeCloseTo(43.43);
    expect(BK.grow[1]).toBeCloseTo(44.5);
  });
});

describe("what never touches a picture or a player", () => {
  it("keeps the corners outside every picture, the player and its small place", () => {
    for (const rect of [FRAME, SMALL, [96, 84, 1728, 972] as Rect, ONAIR]) {
      for (const pts of Object.values(cornersOf(rect))) {
        for (let i = 0; i < pts.length - 1; i++) {
          for (let k = 0; k <= 10; k++) {
            const p = [
              pts[i][0] + ((pts[i + 1][0] - pts[i][0]) * k) / 10,
              pts[i][1] + ((pts[i + 1][1] - pts[i][1]) * k) / 10,
            ];
            expect(inside(p, rect)).toBe(false);
          }
        }
        const [x, y, w, h] = rect;
        expect(
          pts.every(
            ([px, py]) =>
              px <= x - GAP + 0.01 || px >= x + w + GAP - 0.01 || py <= y - GAP + 0.01 || py >= y + h + GAP - 0.01,
          ),
        ).toBe(true);
      }
    }
  });

  it("holds every 0.05 s of the break", () => {
    for (const t of times()) {
      const st = stateAt(t);
      const shown = KEYS.filter((k) => pictureShown(k, t));
      // the white is a screen switching on or off: inside its own frame, and never with a picture showing
      if (st.white) {
        expect(contains(FRAME, st.white) || contains(SMALL, st.white)).toBe(true);
        expect(shown).toEqual([]);
      }
      // a picture shows only inside its open corners, still, and one at a time
      expect(shown.length).toBeLessThanOrEqual(1);
      if (shown.length) expect(st.corners?.rect).toEqual(FRAME);
      // one show sounds at a time
      expect(KEYS.filter((k) => t >= CARD[k].clip && t < CARD[k].clip + CLIP_S).length).toBeLessThanOrEqual(1);
      if (clipOn(t)) expect(pictureShown(clipOn(t)!, t)).toBe(true);
      // nothing folds while a name is being written
      if (KEYS.some((k) => t >= WRITE[k][0] && t < WRITE[k][1])) expect(st.fold).toBeUndefined();
      // the player: hidden from the switch-off to the switch-on, never smaller than its small place when shown
      expect(playerHidden(t)).toBe(t >= BK.off && t < BK.on);
      if (!playerHidden(t)) {
        const [, , w, h] = playerRect(t);
        expect(w).toBeGreaterThanOrEqual(800);
        expect(h).toBeGreaterThanOrEqual(450);
      }
    }
  });

  it("stands the silver mark only between the shows", () => {
    expect(stateAt(4).mark).toBe(true);
    expect(stateAt(10).mark).toBe(false);
    expect(stateAt(13.9).mark).toBe(true);
    expect(stateAt(41).mark).toBe(true);
    expect(stateAt(45).mark).toBe(false);
  });

  it("brings the player back to its exact on-air place, the whole screen", () => {
    expect(playerRect(0)).toEqual([0, 0, 1920, 1080]);
    expect(playerRect(1.2)).toEqual(SMALL);
    expect(playerRect(46.08)).toEqual([0, 0, 1920, 1080]);
  });
});

describe("a small screen", () => {
  it("cuts the player out and back in its on-air place, never through its small place", () => {
    for (let t = 0; t <= BK.ms / 1000; t += 0.05) {
      expect(playerRect(t, ONAIR)).toEqual(ONAIR);
      const st = stateAt(t, ONAIR);
      const rect = st.corners?.rect ?? st.fold?.rect;
      expect(rect).not.toEqual(SMALL);
    }
  });
});
