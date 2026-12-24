// Everything a cut writes: one face, white as lamplight, always in the middle, and where each kind of line stands. The
// shadows and the gradient are written out whole, for the oldest televisions (see draw/Stage.tsx).
export type WordStyle = keyof typeof STYLE;

export type Word = {
  /** what it says; where it changes as it stands, from the clock of the piece */
  text: string | ((t: number) => string);
  style: WordStyle;
  from: number;
  to: number;
};

const DARK = "[text-shadow:0_0_34px_rgb(0_0_0/.75),0_2px_10px_rgb(0_0_0/.6)]";
const DUSK = "text-[#fff6e4] [text-shadow:0_2px_6px_rgb(20_12_4/.65),0_0_46px_rgb(20_12_4/.7)]";

export const STYLE = {
  // the hard trailer and the opening
  line: `top-[706px] text-[82px] font-light ${DARK}`,
  below: `top-[950px] text-[62px] font-light ${DARK}`,
  name: `top-[700px] text-[92px] font-medium ${DARK}`,
  low: `top-[858px] text-[76px] font-medium ${DARK}`,
  under: `top-[684px] text-[56px] font-light ${DARK}`,
  hour: `top-[786px] text-[50px] font-medium text-ember tabular-nums ${DARK}`,
  credit: `top-[880px] text-[30px] font-light text-sand/75 ${DARK}`,
  lowCredit: `top-[972px] text-[30px] font-light text-sand/75 ${DARK}`,
  // the quiet one
  calmLine: `top-[918px] text-[72px] font-normal ${DUSK}`,
  calmUnder: `top-[650px] text-[50px] font-normal ${DUSK}`,
  calmHour: `top-[744px] text-[46px] font-normal text-[#f6d9a6] tabular-nums ${DARK}`,
  calmCredit: `top-[940px] text-[30px] font-normal ${DUSK}`,
  // under the eyes, between two trailers, on the dark they go down into
  veil: "top-[560px] h-[520px] [background-image:linear-gradient(transparent,rgb(0_0_0/.85)_45%,#000)]",
  kick: "top-[748px] text-[46px] font-medium text-ember tabular-nums",
  title: "top-[812px] text-[88px] font-medium",
  from: "top-[948px] text-[34px] font-light text-sand/75",
} as const;
