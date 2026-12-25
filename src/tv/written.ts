/** How far his hand may reach past its own box, in ems: the dots under «المحيط», the start of «بي بليد». */
const OVERHANG = 0.25;

/** The clip-path of a name written as far as `p`, from 0 to 1, right to left. */
export function written(p: number): string {
  const left = `calc(${((1 - p) * 100).toFixed(2)}% + ${(OVERHANG * (1 - 2 * p)).toFixed(4)}em)`;
  return `inset(${-OVERHANG}em ${-OVERHANG}em ${-OVERHANG}em ${left})`;
}
