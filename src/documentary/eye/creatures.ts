// The eyes of the living world: photographs, each with its iris measured, so that every one can stand on the same
// centre at the same size and only the creature changes. All are from Unsplash, whose licence lets anyone use them.
export type Creature = "lion" | "hawk" | "leopard" | "owl" | "cheetah" | "wolf" | "human";

/** Half the width of an iris on the 1920×1080 stage. */
export const IRIS = 330;

type Eye = {
  /** in the photograph, from 0 to 1: the iris's middle, then half its width along each side */
  at: readonly [number, number, number, number];
  /** in irises: where the pupil is from the middle, half its width and half its height */
  pupil: readonly [number, number, number, number];
  /** turned so that its lids lie level */
  turn?: number;
  light?: number;
  /** how far in from the photograph's sides its light goes, where the face ends inside the picture */
  side?: number;
  by: string;
};

export const CREATURES: Record<Creature, Eye> = {
  lion: { at: [0.5, 0.5, 0.1481, 0.2635], pupil: [0.02, -0.05, 0.2, 0.2], by: "Michael Lefrancois" },
  hawk: { at: [0.5, 0.5, 0.1482, 0.2634], pupil: [-0.1, -0.03, 0.46, 0.62], by: "Oleksandr Sushko" },
  leopard: { at: [0.5002, 0.5, 0.1482, 0.2017], pupil: [0.02, 0.03, 0.28, 0.28], turn: 0.3, by: "Rod Long" },
  owl: { at: [0.4512, 0.5004, 0.1482, 0.1761], pupil: [0, 0, 0.33, 0.33], turn: 0.5, by: "Ahmed Badawy" },
  cheetah: { at: [0.5005, 0.5, 0.1482, 0.2635], pupil: [-0.13, 0, 0.18, 0.18], light: 1.7, by: "Nick Kwan" },
  wolf: { at: [0.5, 0.5, 0.1482, 0.2634], pupil: [0.04, 0.04, 0.36, 0.36], light: 1.35, by: "Honza Reznik" },
  human: {
    at: [0.475, 0.5506, 0.2183, 0.291],
    pupil: [0.05, -0.1, 0.25, 0.25],
    side: 0.24,
    by: "Matyi Molnár-Sáska",
  },
};

export const photoOf = (c: Creature) => `/eyes/${c}.webp`;
