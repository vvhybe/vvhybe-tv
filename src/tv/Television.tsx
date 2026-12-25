import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { fitStage } from "./fit";

const StageScale = createContext(1);

/** How much the stage is scaled on this screen: YouTube's minimum size is in real pixels, not stage pixels. */
export function useStageScale() {
  return useContext(StageScale);
}

/** The television: a 1920×1080 stage, scaled whole to the window. Every scene is placed in stage pixels inside it. */
export function Television({ children }: { children?: ReactNode }) {
  const [fit, setFit] = useState(() => fitStage(window.innerWidth, window.innerHeight));
  useEffect(() => {
    const refit = () => setFit(fitStage(window.innerWidth, window.innerHeight));
    window.addEventListener("resize", refit);
    return () => window.removeEventListener("resize", refit);
  }, []);
  return (
    <StageScale value={fit.scale}>
      <div className="absolute overflow-hidden" style={fit.cut}>
        <div
          id="tv"
          className="absolute h-[1080px] w-[1920px] origin-top-left overflow-hidden bg-night"
          style={{ transform: `scale(${fit.scale})`, left: fit.left - fit.cut.left, top: fit.top - fit.cut.top }}
        >
          {children}
        </div>
      </div>
    </StageScale>
  );
}
