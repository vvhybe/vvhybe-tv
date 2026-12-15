import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { APP } from "../app";
import { Frame } from "../frame/Frame";
import { About } from "./About";
import "./about.css";

// the frame speaks English in every app; the page inside it is Arabic, right to left
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <div dir="ltr" lang="en">
      <Frame app={APP}>
        <About />
      </Frame>
    </div>
  </StrictMode>,
);
