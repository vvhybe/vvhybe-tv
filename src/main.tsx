import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Television } from "./tv/Television";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Television />
  </StrictMode>,
);
