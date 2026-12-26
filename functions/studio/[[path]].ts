// /studio, and everything under it: only for whoever has the login (server/studio/gate.ts).
import { attemptsIn } from "../../server/studio/attempts.ts";
import { studio, type Env } from "../../server/studio/gate.ts";
import { site } from "../../server/studio/site.js";

const HOSTS = new Set(["tv.vvhybe.app"]);
/** The widget made for this page; its secret is TURNSTILE_SECRET, in Cloudflare's settings. */
const SITEKEY = "0x4AAAAAAHCZzsMgvZ5NUJC9";
const PAUSE_MS = 1000;

export const onRequest = ({ request, env }: { request: Request; env: Env }) =>
  studio(request, env, {
    site,
    attempts: attemptsIn((caches as unknown as { default: Cache }).default),
    now: () => Date.now(),
    pause: () => new Promise((done) => setTimeout(done, PAUSE_MS)),
    hosts: HOSTS,
    sitekey: SITEKEY,
    ask: (...request) => fetch(...request),
  });
