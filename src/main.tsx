import "./lib/olddom"; // first: the DOM methods an old TV lacks
import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { Channel } from "./channel/Channel";
import "./styles.css";

// development only, and left out of the build: the stage alone at one moment (/?stage=drop@4), a break played live
// (/?break), or one scene from the server's time (/?scene=credits); add &tier=flat for the flat drawing
const query = new URLSearchParams(location.search);
const flat = query.get("tier") === "flat";
const None = () => null;
const StageProbe = import.meta.env.DEV ? lazy(() => import("./stage/StageProbe")) : None;
const BreakProbe = import.meta.env.DEV ? lazy(() => import("./break/BreakProbe")) : None;
const SceneProbe = import.meta.env.DEV ? lazy(() => import("./tv/SceneProbe")) : None;
const probe = !import.meta.env.DEV ? null : query.has("scene") ? (
  <SceneProbe scene={query.get("scene")!} flat={flat} />
) : query.has("break") ? (
  <BreakProbe flat={flat} />
) : query.has("stage") ? (
  <StageProbe spec={query.get("stage")!} flat={flat} />
) : null;

createRoot(document.getElementById("root")!).render(
  <StrictMode>{probe ? <Suspense>{probe}</Suspense> : <Channel flat={flat} />}</StrictMode>,
);
