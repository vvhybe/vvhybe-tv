// The hard trailer, for crime, war and the ancients, cut to the blows of its music from the first second: a quiet
// picture; a ground that turns out to be an eye; the film, quicker and quicker; silence; the name, which slams.
import { ease, lerp, span } from "../../lib/motion";
import { CREATURES } from "../eye/creatures";
import { behind, gaze, hit, in3, jolt, out5, rise, shotAt } from "./curves";
import type { Grade, Look, Place, RGB, Shot } from "./types";

/** When it goes to black: the hour has been said by then. */
export const HARD_S = 26.4;

/** Where its shots go, on its clock: first the quiet one, then the one in the pupil, the film on the beat, the one
 *  held, and the one behind the name. Between them the eye itself has two beats. */
export const HARD_SLOTS: readonly (readonly [number, number])[] = [
  [0, 2.2],
  [5.9, 8.95],
  [8.95, 9.96],
  [9.96, 10.96],
  [10.96, 11.98],
  [11.98, 12.97],
  [12.97, 13.97],
  [13.97, 14.47],
  [14.47, 14.97],
  [14.97, 15.47],
  [15.47, 15.97],
  [15.97, 16.22],
  [16.47, 16.72],
  [16.72, 16.97],
  [17.22, 17.47],
  [17.47, 19.7],
  [20.42, HARD_S],
];
const EYE_BEATS = [16.22, 16.97];
const ACCENTS = [9.96, 10.6, 12.2, 12.6];

export type HardCut = {
  shots: readonly Shot[];
  grade: Grade;
  /** the same, as dark as the ground of a name */
  held: Grade;
  /** in the held shot, what becomes the eye: where it is, 0 to 1, and how large to make it */
  match: Place;
};

const FIRELIGHT: RGB = [1.2, 0.9, 0.52]; // the eye in the light of a tomb
const LOW = 0.1; // under the bars the film sits a little low, so that its channel's own logo shows whole

/** The name slams at this second, and the film is only its ground from then on. */
const NAME = 20.42;

export function hard(cut: HardCut, t: number): Look {
  const look = drawn(cut, t);
  return look.picture ? { ...look, finish: { ...(t < NAME ? cut.grade : cut.held), ...look.finish } } : look;
}

function drawn(cut: HardCut, t: number): Look {
  const shot = shotAt(cut.shots, t);
  const film = (p: Partial<Place> = {}) => shot && { shot, k: 1.04, x: 0, y: LOW, o: 1, ...p };
  const black: Look = { finish: { dark: 1 } };

  if (t < 2.2)
    return {
      picture: film({ k: 1.05 + 0.03 * t }),
      finish: { dark: 1 - rise(t, 0.02, 0.75) + rise(t, 1.95, 2.2), streak: 0.25 * hit(t, 0.6, 3) },
    };

  if (t < 4.4) {
    // low over a desert with dry rivers in it, faster and faster towards a pit; nothing says yet what the ground is
    const u = span(t, 2.2, 4.4);
    const k = u ** 1.6;
    return {
      eyes: {
        a: {
          of: "human",
          near: lerp(4.6, 3.4, u),
          pan: [lerp(-0.3, -0.1, k), lerp(0.62, 0.2, k)],
          pupil: 1.15,
          light: 1.35 * rise(t, 2.2, 2.6),
        },
        tilt: 0.62 - 0.2 * u,
        dusk: 0.62,
        rush: 0.05 + 0.16 * in3(u),
        tone: FIRELIGHT,
      },
      finish: { streak: 0.5 * hit(t, 2.6, 4) + 0.7 * hit(t, 3.95, 6), shake: jolt(t, 0.35 * u * u) },
    };
  }

  if (t < 8.95) {
    // out of the pit: it was an eye, and it has seen you; the film is in its pupil, and the camera goes in
    const back = out5(span(t, 4.4, 6.3));
    const dive = in3(span(t, 8.25, 8.9));
    const wake = rise(t, 5.9, 6.15);
    const [px, py] = CREATURES.human.pupil;
    const into = rise(dive, 0, 0.3);
    const eye = {
      of: "human" as const,
      near: lerp(3.4, 1.06, back) + 0.03 * span(t, 6.4, 8.3) + 10 * dive,
      pan: [lerp(-0.1, 0, back) + px * into, lerp(0.2, 0, back) + py * into] as const,
      pupil: lerp(1.15, 1.9, wake) - 0.28 * hit(t, 6.95, 3.5) + 0.03 * Math.sin(t * 5.2) + 0.7 * dive,
      hole: wake,
      look: gaze(t, 0.7 * back * (1 - dive)),
      into,
    };
    return {
      picture: film(behind(eye, 1.05, LOW * dive)),
      eyes:
        dive < 1
          ? {
              a: eye,
              tilt: 0.42 * (1 - back),
              dusk: lerp(0.62, 1, back) * (1 - dive),
              rush: 0.25 * hit(t, 4.4, 5) + 0.3 * dive * (1 - dive),
              tone: FIRELIGHT,
            }
          : undefined,
      finish: {
        flash: 0.1 * hit(t, 4.4, 7),
        streak: 0.9 * hit(t, 4.4, 3.5) + 0.45 * hit(t, 6.95, 4),
        shake: jolt(t, hit(t, 4.4, 4) + 0.5 * hit(t, 6.95, 6)),
      },
    };
  }

  if (t < 17.47) {
    // the film, on the beat; and twice, among its pictures, the eye, which the light has struck
    const since = shot ? shot.from : t < 16.4 ? EYE_BEATS[0] : EYE_BEATS[1];
    const age = t - since;
    const accent = Math.max(...ACCENTS.map((at) => hit(t, at, 6)));
    const shake = jolt(t, 0.5 * hit(t, since, 9) + 0.6 * accent);
    return {
      picture: film({ k: 1.05 + 0.06 * hit(t, since, 9) + 0.022 * age, x: shake[0], y: LOW + shake[1] }),
      eyes: shot
        ? undefined
        : {
            a: {
              of: "human",
              near: 2 + 0.08 * hit(t, since, 9),
              pan: since === EYE_BEATS[0] ? [0.3, 0.05] : [-0.28, -0.05],
              pupil: 1.5 - 0.6 * rise(age, 0, 0.16),
            },
            dusk: 0.8,
            tone: FIRELIGHT,
          },
      finish: {
        flash: 0.05 * hit(t, since, 12),
        streak: 0.3 * hit(t, since, 7) + 0.4 * accent,
        ca: 0.004 + 0.02 * hit(t, since, 9),
      },
    };
  }

  if (t < 19.72) {
    // one picture held; its eye becomes this one, and shuts
    const u = rise(t, 17.47, 19.6);
    const { x, y, k } = cut.match;
    const see = rise(t, 18.15, 19.15);
    return {
      picture: film({
        k: lerp(1.08, k, u),
        x: lerp(0, (0.5 - x) * k, u),
        y: lerp(LOW, (0.5 - y) * k, u),
      }),
      eyes:
        see > 0
          ? {
              a: {
                of: "human",
                near: lerp(0.9, 1.1, rise(t, 18.1, 19.6)),
                pupil: lerp(2, 0.8, rise(t, 18.3, 19.5)),
                hole: 1 - rise(t, 18.5, 19.2),
              },
              lids: 1 - rise(t, 19.46, 19.61),
              tone: FIRELIGHT,
              o: see,
            }
          : undefined,
      finish: { flash: 0.1 * hit(t, 17.47, 8), streak: 0.5 * hit(t, 17.47, 4), dark: t > 19.63 ? 1 : 0 },
    };
  }

  if (t < NAME || t >= HARD_S) return black; // nothing at all

  const age = t - NAME;
  const blow = hit(t, NAME, 2.6);
  const out = rise(t, HARD_S - 0.4, HARD_S - 0.05);
  return {
    picture: film({ k: 1.05 + 0.008 * age }),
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
