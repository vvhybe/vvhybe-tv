import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { Television } from "./tv/Television";
import "./styles.css";

// development only, and left out of the build: the stage alone at one moment (src/stage/StageProbe.tsx)
const query = new URLSearchParams(location.search);
const probe = import.meta.env.DEV ? query.get("stage") : null;
const StageProbe = import.meta.env.DEV ? lazy(() => import("./stage/StageProbe")) : () => null;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {probe ? (
      <Suspense>
        <StageProbe spec={probe} flat={query.get("tier") === "flat"} />
      </Suspense>
    ) : (
      <Television />
    )}
  </StrictMode>,
);
