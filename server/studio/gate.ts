// Everything asked for under /studio goes through here, and the studio's files are nowhere else: they are packed into this
// function (scripts/pack-studio.ts), never put among the site's public ones, so there is no address that goes round it.
// It only ever shows; there is nothing in it, or behind it, that changes what the channels air.
import { TRIES, type Attempts } from "./attempts.ts";
import { CHALLENGES, isHuman, TOKEN_FIELD, type Env as TurnstileEnv } from "./human.ts";
import {
  loginOf,
  matches,
  openSession,
  pasted,
  SESSION_S,
  sessionHolds,
  type Env as LoginEnv,
  type Login,
} from "./login.ts";
import { frontPage, type Said } from "./page.ts";

/** What its owner sets, in Cloudflare's settings: a name, a password, and Turnstile's secret. */
export type Env = LoginEnv & TurnstileEnv;

export type StudioSite = {
  /** the headers the site gives its own pages (public/_headers) */
  headers: Record<string, string>;
  /** by their address */
  files: Record<string, { type: string; body: string }>;
};
export type GateDeps = {
  site: StudioSite;
  attempts: Attempts;
  now(): number;
  /** a wrong guess is answered after this */
  pause(): Promise<void>;
  /** the only names the studio answers to: not the copies Cloudflare makes of every version, each at its own address */
  hosts: ReadonlySet<string>;
  /** of the Turnstile widget made for these hosts */
  sitekey: string;
  /** asks Cloudflare what a token is worth */
  ask: typeof fetch;
};

/** `__Host-`: a browser takes it over HTTPS only, and gives it back to this very host only. */
const COOKIE = "__Host-studio";
const HOME = "/studio/";
/** The most a name, a password and a token can take. */
const FORM_MAX = 4096;

const PRIVATE = {
  "cache-control": "private, no-store",
  "x-robots-tag": "noindex, nofollow",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "same-origin",
  "cross-origin-opener-policy": "same-origin",
  "cross-origin-resource-policy": "same-origin",
};
const FRONT_CSP = [
  "default-src 'none'",
  "img-src 'self'",
  "style-src 'unsafe-inline'",
  `script-src ${CHALLENGES}`,
  `frame-src ${CHALLENGES}`,
  "form-action 'self'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
].join("; ");

const plain = (status: number, text: string, headers: Record<string, string> = {}) =>
  new Response(text, { status, headers: { ...PRIVATE, "content-type": "text/plain; charset=utf-8", ...headers } });
const front = (status: number, said: Said, sitekey: string | null) =>
  new Response(frontPage(said, sitekey), {
    status,
    headers: {
      ...PRIVATE,
      "content-type": "text/html; charset=utf-8",
      "content-security-policy": FRONT_CSP,
    },
  });
const goHome = (cookie: string) =>
  new Response(null, { status: 303, headers: { ...PRIVATE, location: HOME, "set-cookie": cookie } });
const cookieOf = (value: string, seconds: number) =>
  `${COOKIE}=${value}; Path=/; Max-Age=${seconds}; Secure; HttpOnly; SameSite=Strict`;

function sessionIn(request: Request) {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [name, ...value] = part.trim().split("=");
    if (name === COOKIE) return value.join("=");
  }
  return "";
}

/** The form, if that is what was sent, and no more than it. */
async function formIn(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) return null;
  if (Number(request.headers.get("content-length") ?? 0) > FORM_MAX) return null;
  const text = await request.text();
  return text.length > FORM_MAX ? null : new URLSearchParams(text);
}

async function signIn(request: Request, login: Login, secret: string, d: GateDeps) {
  const { hostname } = new URL(request.url);
  const ip = request.headers.get("cf-connecting-ip");
  const address = ip ?? "nobody";
  if ((await d.attempts.of(address)) >= TRIES) return front(429, "wait", d.sitekey);
  const form = await formIn(request);
  if (!form) return plain(400, "");
  // before the password is looked at: a program does not learn even that it was wrong
  if (!(await isHuman(secret, form.get(TOKEN_FIELD) ?? "", { hostname, address: ip }, d.ask)))
    return front(403, "robot", d.sitekey);
  if (!(await matches(login, pasted(form.get("user")), pasted(form.get("password"))))) {
    await Promise.all([d.attempts.add(address), d.pause()]);
    return front(401, "wrong", d.sitekey);
  }
  await d.attempts.forget(address);
  return goHome(cookieOf(await openSession(login, d.now()), SESSION_S));
}

export async function studio(request: Request, env: Env, d: GateDeps): Promise<Response> {
  const { hostname, origin, pathname } = new URL(request.url);
  if (!d.hosts.has(hostname)) return plain(404, "");
  const login = loginOf(env);
  const secret = pasted(env.TURNSTILE_SECRET);
  if (!login || !secret) return front(503, "closed", null);

  if (request.method === "POST") {
    // only a page of this very site may ask for something to be done
    if (request.headers.get("origin") !== origin) return plain(403, "");
    if (pathname === "/studio/login") return signIn(request, login, secret, d);
    if (pathname === "/studio/logout") return goHome(cookieOf("", 0));
    return plain(405, "", { allow: "GET, HEAD" });
  }
  if (request.method !== "GET" && request.method !== "HEAD") return plain(405, "", { allow: "GET, HEAD" });

  if (!(await sessionHolds(login, sessionIn(request), d.now()))) return front(401, null, d.sitekey);
  const file = Object.hasOwn(d.site.files, pathname) ? d.site.files[pathname] : null;
  if (!file)
    return pathname === HOME
      ? plain(500, "")
      : new Response(null, { status: 302, headers: { ...PRIVATE, location: HOME } });
  return new Response(request.method === "HEAD" ? null : file.body, {
    headers: { ...d.site.headers, ...PRIVATE, "content-type": file.type },
  });
}
