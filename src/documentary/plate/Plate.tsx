// The channel's window: the frame of the mark's two bowls, square on its left and cut on its right at the mark's own
// slope, as its opening and idents have it (onair/shape.js). A picture lies under it, as large as it, and it hides the
// picture's corners: nothing cuts the picture itself, which an old television has no time for.
const W = 1920;
const H = 1080;
/** The mark's slope; and how far along its top a corner is cut. */
const SLOPE = 279 / 319;
const CUT = 268;
const [X, D] = [W - CUT, CUT * SLOPE];
const EDGE = `M0 0H${X}L${W} ${D}V${H - D}L${X} ${H}H0Z`;
/** A little past the picture's own edges, so that no line of it is left. */
const CORNERS = `M${X} -4H${W + 4}V${D}ZM${X} ${H + 4}H${W + 4}V${H - D}Z`;

export function Plate() {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden className="absolute inset-0 h-full w-full overflow-visible">
      <path d={CORNERS} fill="#000" />
      <path d={EDGE} fill="none" stroke="#f3e9d8" strokeOpacity=".5" strokeWidth="4" />
    </svg>
  );
}
