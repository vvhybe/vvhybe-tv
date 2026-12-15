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
  test: { include: ["src/**/*.test.ts", "functions/**/*.test.ts"] },
});
