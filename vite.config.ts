import tailwindcss from "@tailwindcss/vite";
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
  plugins: [react(), tailwindcss(), timeApi()],
  // two pages: the channel, and its about page (privacy and credits), which wears the apps' frame
  build: {
    rolldownOptions: { input: { channel: "index.html", about: "about/index.html" } },
    // fonts are always files, never inlined into the CSS as data: (the content security policy's font-src is 'self')
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
  },
  test: { include: ["src/**/*.test.ts", "functions/**/*.test.ts"] },
});
