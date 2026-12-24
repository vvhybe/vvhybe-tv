import cascadeLayers from "@csstools/postcss-cascade-layers";
import tailwindcss from "@tailwindcss/vite";
import legacy from "@vitejs/plugin-legacy";
import react from "@vitejs/plugin-react";
import type { Connect, Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { onRequestGet } from "./functions/api/time.ts";

// answers /api/time in dev and preview the way the Pages Function does in production
function timeApi(): Plugin {
  const answer: Connect.NextHandleFunction = async (req, res, next) => {
    if (req.url?.split("?")[0] !== "/api/time") return next();
    const r = onRequestGet();
    r.headers.forEach((value, name) => res.setHeader(name, value));
    res.end(await r.text());
  };
  return {
    name: "api-time",
    configureServer: (server) => void server.middlewares.use(answer),
    configurePreviewServer: (server) => void server.middlewares.use(answer),
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // one build for every browser, down to a 2018 Samsung TV's (Chromium 56, no module scripts): old JavaScript, its
    // polyfills, SystemJS for the chunks, and the CSS lowered to match; each page's styles ride in its script. Not a
    // second, modern build beside it: that one guards its chunks with a data: import, which the content security
    // policy refuses (public/_headers)
    legacy({ targets: ["chrome >= 56"], renderModernChunks: false }),
    timeApi(),
  ],
  css: {
    // Tailwind 4 puts its styles in cascade layers, which a browser before Chromium 99 skips whole: flattened, with
    // the same order kept by specificity
    postcss: { plugins: [cascadeLayers()] },
  },
  // the door and the two channels, each a page of its own for a direct visit and for sharing, all running the same
  // script (src/site); and the about page (privacy and credits), which wears the apps' frame
  build: {
    rolldownOptions: {
      input: {
        door: "index.html",
        kids: "kids/index.html",
        documentary: "documentary/index.html",
        about: "about/index.html",
      },
    },
    // fonts are always files, never inlined into the CSS as data: (the content security policy's font-src is 'self')
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
  },
  test: { include: ["src/**/*.test.ts", "functions/**/*.test.ts"] },
});
