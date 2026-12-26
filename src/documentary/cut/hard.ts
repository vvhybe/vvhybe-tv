// The hard trailer, for crime, war and the ancients, cut to the blows of its music from the first second: a quiet
// picture; the dark, and glimpses in it; a blow, and the film, quicker and quicker; one picture held; silence; the name,
// which slams. Nothing is in it but the film.
import { ease, lerp, span } from "../../lib/motion";
import { hit, in3, jolt, out5, rise, shotAt } from "./curves";
import type { Grade, Look, Place, Shot, Slot } from "./types";

/** When it goes to black: the hour has been said by then. */
export const HARD_S = 26.4;
/** The first blow, which the glimpses lead to; and the last, on which the name slams. */
const BLOW = 4.4;
const NAME = 20.42;

/**
 * Where its shots go, on its clock. Seventeen seconds of the film are picked for it; the shortest come back in the dark
 * before the blow, and between the quickest cuts, where the music has a beat more than there are pictures.
 */
export const HARD_SLOTS: readonly Slot[] = [
  { from: 0, to: 2.2, of: 0 },
  { from: 2.6, to: 2.95, of: 7 },
  { from: 3.95, to: BLOW, of: 9 },
  { from: BLOW, to: 5.9, of: "glimpse", later: 6 },
  { from: 5.9, to: 8.95, of: 1 },
  { from: 8.95, to: 9.96, of: 2 },
  { from: 9.96, to: 10.96, of: 3 },
  { from: 10.96, to: 11.98, of: 4 },
  { from: 11.98, to: 12.97, of: 5 },
  { from: 12.97, to: 13.97, of: 6 },
  { from: 13.97, to: 14.47, of: 7 },
  { from: 14.47, to: 14.97, of: 8 },
  { from: 14.97, to: 15.47, of: 9 },
  { from: 15.47, to: 15.97, of: 10 },
  { from: 15.97, to: 16.22, of: 11 },
  { from: 16.22, to: 16.47, of: 3, later: 0.5 },
  { from: 16.47, to: 16.72, of: 12 },
  { from: 16.72, to: 16.97, of: 13 },
  { from: 16.97, to: 17.22, of: 5, later: 0.5 },
  { from: 17.22, to: 17.47, of: 14 },
  { from: 17.47, to: 19.7, of: 15 },
  { from: NAME, to: HARD_S, of: 16 },
];
const GLIMPSES = [2.6, 3.95];
const ACCENTS = [9.96, 10.6, 12.2, 12.6];

export type HardCut = {
  shots: readonly Shot[];
  grade: Grade;
  /** the same, as dark as the ground of a name */
  held: Grade;
};

const LOW = 0.1; // under the bars the film sits a little low, so that its channel's own logo shows whole

export function hard(cut: HardCut, t: number): Look {
  const look = drawn(cut, t);
  return look.pictures ? { ...look, finish: { ...(t < NAME ? cut.grade : cut.held), ...look.finish } } : look;
}

function drawn(cut: HardCut, t: number): Look {
  const shot = shotAt(cut.shots, t);
  const film = (p: Partial<Place> = {}) => shot && [{ shot, k: 1.04, x: 0, y: LOW, o: 1, ...p }];

  if (t < 2.2)
    return {
      pictures: film({ k: 1.05 + 0.03 * t }),
      finish: { dark: 1 - rise(t, 0.02, 0.75) + rise(t, 1.95, 2.2), streak: 0.25 * hit(t, 0.6, 3) },
    };

  if (t < BLOW) {
    // the dark, and the film flashing out of it; the second time it does not go down again
    const age = shot ? t - shot.from : 0;
    const strike = Math.max(...GLIMPSES.map((at) => hit(t, at, 6)));
    return {
      pictures: film({ k: 1.1 + 0.08 * age }),
      finish: {
        dark: shot === cut.shots[1] ? rise(age, 0.08, 0.35) : 0,
        streak: 0.7 * strike,
        shake: jolt(t, 0.5 * strike),
        ca: 0.004 + 0.02 * strike,
      },
    };
  }

  if (t < 8.95) {
    // the blow throws the film back; then it comes closer, and closer
    const thrown = out5(span(t, BLOW, 5.9));
    const push = in3(span(t, 7.6, 8.95));
    const since = shot?.from ?? t;
    return {
      pictures: film({ k: since < 5.9 ? lerp(1.24, 1.05, thrown) : 1.05 + 0.02 * (t - 5.9) + 0.16 * push }),
      finish: {
        flash: 0.16 * hit(t, BLOW, 7) + 0.04 * hit(t, 5.9, 12),
        streak: 0.9 * hit(t, BLOW, 3.5) + 0.45 * hit(t, 6.95, 4),
        shake: jolt(t, hit(t, BLOW, 4) + 0.5 * hit(t, 6.95, 6)),
        ca: 0.004 + 0.02 * hit(t, BLOW, 6),
      },
    };
  }

  if (t < 17.47) {
    // the film, on the beat
    const since = shot?.from ?? t;
    const age = t - since;
    const accent = Math.max(...ACCENTS.map((at) => hit(t, at, 6)));
    const shake = jolt(t, 0.5 * hit(t, since, 9) + 0.6 * accent);
    return {
      pictures: film({ k: 1.05 + 0.06 * hit(t, since, 9) + 0.022 * age, x: shake[0], y: LOW + shake[1] }),
      finish: {
        flash: 0.05 * hit(t, since, 12),
        streak: 0.3 * hit(t, since, 7) + 0.4 * accent,
        ca: 0.004 + 0.02 * hit(t, since, 9),
      },
    };
  }

  if (t < 19.72)
    // one picture, held; closer; and the dark shuts on it
    return {
      pictures: film({ k: lerp(1.08, 1.22, rise(t, 17.47, 19.7)) }),
      finish: { flash: 0.1 * hit(t, 17.47, 8), streak: 0.5 * hit(t, 17.47, 4), dark: rise(t, 19.25, 19.63) },
    };

  if (t < NAME || t >= HARD_S) return { finish: { dark: 1 } }; // nothing at all

  const age = t - NAME;
  const blow = hit(t, NAME, 2.6);
  const out = rise(t, HARD_S - 0.4, HARD_S - 0.05);
  return {
    pictures: film({ k: 1.05 + 0.008 * age }),
    solid: {
      far: 3.15 - 1.5 * hit(t, NAME, 9) + 0.05 * age,
      yaw: -0.15 + 0.045 * age,
      pitch: 0.07,
      rise: 0.12,
      sweep: -1.5 + 0.75 * age,
      lit: (1.25 + blow) * (1 - out),
    },
    finish: {
      flash: 0.3 * hit(t, NAME, 6),
      streak: 1.5 * blow,
      rays: 0.12 + 0.6 * blow,
      shake: jolt(t, 1.3 * hit(t, NAME, 4)),
      ca: 0.004 + 0.03 * blow,
      dark: ease.inOut(out),
    },
  };
}
