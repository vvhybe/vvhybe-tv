import { pathToFileURL } from "node:url";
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

// the studio, in preview only: straight from its build for `pnpm studio`, which this machine alone can reach; otherwise
// behind its login, as in production (functions/studio), so the tests go through the real gate
function studioGate(): Plugin {
  const guesses = new Map<string, Response>();
  const cache = {
    match: async (key: string) => guesses.get(key)?.clone(),
    put: async (key: string, r: Response) => void guesses.set(key, r),
    delete: async (key: string) => guesses.delete(key),
  } as unknown as Pick<Cache, "match" | "put" | "delete">;
  return {
    name: "studio-gate",
    configurePreviewServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!/^\/studio(\/|$)/.test(req.url ?? "")) return next();
        const [{ site }, { studio }, { attemptsIn }] = await Promise.all([
          import(pathToFileURL("server/studio/site.js").href) as Promise<typeof import("./server/studio/site.js")>,
          import("./server/studio/gate.ts"),
          import("./server/studio/attempts.ts"),
        ]);
        const url = new URL(req.url!, `http://${req.headers.host}`);
        if (process.env.STUDIO_OPEN) {
          const file = site.files[url.pathname === "/studio" ? "/studio/" : url.pathname];
          if (!file) return next();
          res.setHeader("content-type", file.type);
          return void res.end(file.body);
        }
        const body: Buffer[] = [];
        for await (const chunk of req) body.push(chunk as Buffer);
        const answer = await studio(
          new Request(url, {
            method: req.method,
            headers: req.headers as Record<string, string>,
            ...(body.length && { body: Buffer.concat(body) }),
          }),
          process.env,
          {
            site,
            attempts: attemptsIn(cache),
            now: Date.now,
            pause: async () => {},
            hosts: new Set(["localhost"]),
            sitekey: "1x00000000000000000000AA", // Cloudflare's own, for testing
            // the tests' stand-in for Cloudflare's answer (tests/e2e/login.spec.ts)
            ask: async (_, init) => {
              const success = (init?.body as URLSearchParams).get("response") === "the tests' token";
              return Response.json({ success, action: "studio-login", hostname: "localhost" });
            },
          },
        );
        res.statusCode = answer.status;
        answer.headers.forEach((value, name) => res.setHeader(name, value));
        res.end(Buffer.from(await answer.arrayBuffer()));
      });
    },
  };
}

// `--mode studio` builds the maker's own page, at /studio/, to be packed behind its login (scripts/pack-studio.ts)
export default defineConfig(({ mode }) => ({
  base: mode === "studio" ? "/studio/" : "/",
  plugins: [
    react(),
    tailwindcss(),
    // one build for every browser, down to a 2018 Samsung TV's (Chromium 56, no module scripts): old JavaScript, its
    // polyfills, SystemJS for the chunks, and the CSS lowered to match; each page's styles ride in its script. Not a
    // second, modern build beside it: that one guards its chunks with a data: import, which the content security
    // policy refuses (public/_headers)
    legacy({ targets: ["chrome >= 56"], renderModernChunks: false }),
    timeApi(),
    studioGate(),
  ],
  css: {
    // Tailwind 4 puts its styles in cascade layers, which a browser before Chromium 99 skips whole: flattened, with
    // the same order kept by specificity
    postcss: { plugins: [cascadeLayers()] },
  },
  // the door and the two channels, each a page of its own for a direct visit and for sharing, all running the same
  // script (src/site); and the about page (privacy and credits), which wears the apps' frame
  build: {
    ...(mode === "studio" && { outDir: "dist-studio", copyPublicDir: false }),
    rolldownOptions: {
      input:
        mode === "studio"
          ? "studio/index.html"
          : {
              door: "index.html",
              kids: "kids/index.html",
              documentary: "documentary/index.html",
              about: "about/index.html",
            },
    },
    // fonts are always files, never inlined into the CSS as data: (the content security policy's font-src is 'self')
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
  },
  test: { include: ["src/**/*.test.ts", "functions/**/*.test.ts", "server/**/*.test.ts"] },
}));
