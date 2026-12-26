import { describe, expect, it, vi } from "vitest";
import { attemptsIn, household, REST_S, TRIES } from "./attempts";
import { studio, type Env, type StudioSite } from "./gate";
import { openSession, SESSION_S } from "./login";

const ORIGIN = "https://tv.vvhybe.app";
const NOW = Date.UTC(2026, 11, 26, 12);
const LOGIN = { user: "director", password: "sixteen letters, at least" };
const SITEKEY = "0x4AAAAAAAexampleKey";
const TURNSTILE_SECRET = "turnstile's own secret";
const ENV: Env = { STUDIO_USER: LOGIN.user, STUDIO_PASSWORD: LOGIN.password, TURNSTILE_SECRET };
const TOKEN = "a person's token";
const SECRET = "the studio itself";
const site: StudioSite = {
  headers: { "content-security-policy": "default-src 'self'" },
  files: {
    "/studio/": { type: "text/html; charset=utf-8", body: SECRET },
    "/studio/assets/app.js": { type: "text/javascript; charset=utf-8", body: SECRET },
  },
};

/** Cloudflare's cache, faked: it forgets when it is told to. */
function fakeCache(now: () => number) {
  const kept = new Map<string, { text: string; until: number }>();
  return {
    match: async (key: string) => {
      const hit = kept.get(key);
      return hit && hit.until > now() ? new Response(hit.text) : undefined;
    },
    put: async (key: string, r: Response) => {
      const age = Number(/max-age=(\d+)/.exec(r.headers.get("cache-control")!)![1]);
      kept.set(key, { text: await r.text(), until: now() + age * 1000 });
    },
    delete: async (key: string) => kept.delete(key),
  } as unknown as Pick<Cache, "match" | "put" | "delete">;
}

/** What Cloudflare says of a token, faked: yes to one, and only when it is asked as it should be. */
const yes = { success: true, action: "studio-login", hostname: "tv.vvhybe.app" };
const cloudflare = (said: unknown = yes, status = 200) =>
  vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    const asked = init!.body as URLSearchParams;
    expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    expect(asked.get("secret")).toBe(TURNSTILE_SECRET);
    return Response.json(asked.get("response") === TOKEN ? said : { success: false }, { status });
  });

function gate(env: Env = ENV, askCloudflare: typeof fetch = cloudflare()) {
  let now = NOW;
  const pause = vi.fn(async () => {});
  const attempts = attemptsIn(fakeCache(() => now));
  const ask = (path: string, init: RequestInit & { ip?: string } = {}, origin = ORIGIN) => {
    const headers = new Headers(init.headers);
    headers.set("cf-connecting-ip", init.ip ?? "192.0.2.7");
    return studio(new Request(origin + path, { ...init, headers }), env, {
      site,
      attempts,
      now: () => now,
      pause,
      hosts: new Set(["tv.vvhybe.app"]),
      sitekey: SITEKEY,
      ask: askCloudflare,
    });
  };
  const signIn = (
    user: string,
    password: string,
    { ip = "192.0.2.7", token = TOKEN, ...headers }: Record<string, string> = {},
  ) =>
    ask("/studio/login", {
      method: "POST",
      ip,
      headers: { origin: ORIGIN, "content-type": "application/x-www-form-urlencoded", ...headers },
      body: new URLSearchParams({ user, password, "cf-turnstile-response": token }).toString(),
    });
  const withCookie = (cookie: string, path = "/studio/") => ask(path, { headers: { cookie } });
  return { ask, signIn, withCookie, pause, wait: (s: number) => void (now += s * 1000) };
}
const cookieOf = (r: Response) => r.headers.get("set-cookie")!.split(";")[0];

describe("the studio's gate", () => {
  it("lets in whoever has the login, and shows them the studio and its files", async () => {
    const g = gate();
    const r = await g.signIn(LOGIN.user, LOGIN.password);
    expect([r.status, r.headers.get("location")]).toEqual([303, "/studio/"]);
    for (const path of ["/studio/", "/studio/assets/app.js"]) {
      const page = await g.withCookie(cookieOf(r), path);
      expect([page.status, await page.text()]).toEqual([200, SECRET]);
      expect(page.headers.get("content-security-policy")).toBe("default-src 'self'");
      expect(page.headers.get("cache-control")).toBe("private, no-store");
    }
  });

  it("gives a session no script can read, that goes to this host only, over HTTPS only, and ends", async () => {
    const cookie = (await gate().signIn(LOGIN.user, LOGIN.password)).headers.get("set-cookie")!;
    expect(cookie).toMatch(/^__Host-studio=[\w.-]+; Path=\/; Max-Age=43200; Secure; HttpOnly; SameSite=Strict$/);
    expect(cookie).not.toContain(LOGIN.password);
  });

  it("is closed to everybody where the login or Turnstile's secret is missing, or the password is short", async () => {
    for (const env of [
      {},
      ...Object.keys(ENV).flatMap((name) => [
        { ...ENV, [name]: undefined },
        { ...ENV, [name]: "" },
      ]),
      { ...ENV, STUDIO_PASSWORD: "fifteen letters" },
    ] as Env[]) {
      const g = gate(env);
      for (const r of [
        await g.ask("/studio/"),
        await g.ask("/studio/assets/app.js"),
        await g.signIn(env.STUDIO_USER ?? "", env.STUDIO_PASSWORD ?? ""),
        await g.signIn("undefined", "undefined"),
      ]) {
        expect(r.status).toBe(503);
        expect(r.headers.get("set-cookie")).toBeNull();
        const text = await r.text();
        expect(text).not.toContain(SECRET);
        expect(text).not.toContain("<script");
      }
    }
  });

  it("does not look at a password before Cloudflare has said it is a person", async () => {
    for (const [said, status] of [
      [{ ...yes, success: false }, 200],
      [{ ...yes, success: "true" }, 200],
      [{ ...yes, action: "contact" }, 200], // a token of another page
      [{ ...yes, hostname: "example.com" }, 200], // of another site, or Cloudflare's own for testing
      [{ success: true }, 200],
      [yes, 500],
      [null, 200],
    ] as const) {
      const g = gate(ENV, cloudflare(said, status));
      const right = await g.signIn(LOGIN.user, LOGIN.password);
      const wrong = await g.signIn(LOGIN.user, "a wrong password, as long");
      for (const r of [right, wrong]) expect([r.status, r.headers.get("set-cookie")]).toEqual([403, null]);
      expect(await right.text()).toBe(await wrong.text());
    }
  });

  it("stays shut when Cloudflare does not answer, or there is no token to ask about", async () => {
    const silent = gate(ENV, () => Promise.reject(new Error("no network")));
    expect((await silent.signIn(LOGIN.user, LOGIN.password)).status).toBe(403);
    const ask = cloudflare();
    const g = gate(ENV, ask);
    for (const token of ["", "x".repeat(2049)])
      expect((await g.signIn(LOGIN.user, LOGIN.password, { token })).status).toBe(403);
    expect(ask).not.toHaveBeenCalled();
  });

  it("tells the page its sitekey, and nobody the secret", async () => {
    const g = gate();
    for (const r of [await g.ask("/studio/"), await g.signIn("x", "y"), await g.signIn("x", "y", { token: "no" })]) {
      const text = await r.text();
      expect(text).toContain(`data-sitekey="${SITEKEY}" data-action="studio-login"`);
      expect(text).not.toContain(TURNSTILE_SECRET);
    }
  });

  it("shows nothing but its front page to whoever is not signed in, whatever the address", async () => {
    const g = gate();
    for (const path of [
      ...["/studio", "/studio/", "/studio/index.html", "/studio/assets/app.js", "/studio/assets/../assets/app.js"],
      ...["/studio//assets/app.js", "/studio/%61ssets/app.js", "/studio/assets%2Fapp.js", "/studio/assets/app.js?x=1"],
      ...["/studio/__proto__", "/studio/constructor", "/studio/login", "/studio/logout"],
    ]) {
      const r = await g.ask(path);
      expect([path, r.status]).toEqual([path, 401]);
      expect(await r.text()).not.toContain(SECRET);
    }
  });

  it("takes no notice of a line break or a space that came along when a value was pasted", async () => {
    const g = gate({
      STUDIO_USER: `${LOGIN.user}\n`,
      STUDIO_PASSWORD: ` ${LOGIN.password}\r\n`,
      TURNSTILE_SECRET: `${TURNSTILE_SECRET}\n`,
    });
    expect((await g.signIn(LOGIN.user, LOGIN.password)).status).toBe(303);
    expect((await g.signIn(LOGIN.user, `${LOGIN.password} `)).status).toBe(303);
    expect((await gate({ ...ENV, STUDIO_PASSWORD: `fifteen letters\n` }).ask("/studio/")).status).toBe(503);
    expect((await gate({ ...ENV, TURNSTILE_SECRET: "\n" }).ask("/studio/")).status).toBe(503);
  });

  it("turns away a wrong name, a wrong password, and both, with one and the same answer", async () => {
    const g = gate();
    const answers = [
      await g.signIn("somebody", LOGIN.password, { ip: "192.0.2.1" }),
      await g.signIn(LOGIN.user, "sixteen letters, at leasT", { ip: "192.0.2.2" }),
      await g.signIn("", "", { ip: "192.0.2.3" }),
    ];
    expect(answers.map((r) => r.status)).toEqual([401, 401, 401]);
    expect(answers.some((r) => r.headers.has("set-cookie"))).toBe(false);
    expect(new Set(await Promise.all(answers.map((r) => r.text()))).size).toBe(1);
    expect(g.pause).toHaveBeenCalledTimes(3);
  });

  it("refuses a session that is made up, altered, stretched, over, or signed with another password", async () => {
    const g = gate();
    const good = cookieOf(await g.signIn(LOGIN.user, LOGIN.password)).split("=")[1];
    const [ends, chance, signature] = good.split(".");
    const other = await openSession({ ...LOGIN, password: "another password, as long" }, NOW);
    const elsewhere = await openSession({ ...LOGIN, user: "someone" }, NOW);
    const forever = await openSession(LOGIN, NOW + 365 * 86_400_000);
    for (const bad of [
      ...["", "x", "true", `${ends}.${chance}.`, `${ends}.${chance}`, `${Number(ends) + 3600}.${chance}.${signature}`],
      ...[
        `${ends}.${"A".repeat(22)}.${signature}`,
        `${ends}.${chance}.${"A".repeat(43)}`,
        `${good}A`,
        other,
        elsewhere,
      ],
      forever,
    ])
      expect([bad, (await g.withCookie(`__Host-studio=${bad}`)).status]).toEqual([bad, 401]);
    expect((await g.withCookie(`__Host-studio=${good}`)).status).toBe(200);
    g.wait(SESSION_S + 1);
    expect((await g.withCookie(`__Host-studio=${good}`)).status).toBe(401);
  });

  it("stops listening to an address after five wrong guesses, even to the right one, for a quarter of an hour", async () => {
    const g = gate();
    for (let i = 0; i < TRIES; i++) expect((await g.signIn("director", `guess ${i}`)).status).toBe(401);
    expect((await g.signIn(LOGIN.user, LOGIN.password)).status).toBe(429);
    expect((await g.signIn(LOGIN.user, LOGIN.password, { ip: "198.51.100.4" })).status).toBe(303); // another household
    g.wait(REST_S + 1);
    expect((await g.signIn(LOGIN.user, LOGIN.password)).status).toBe(303);
  });

  it("takes all the addresses of one household for one", () => {
    expect(household("2001:db8:1:2:aaaa::1")).toBe(household("2001:db8:1:2:bbbb:cccc::9"));
    expect(household("2001:db8:1:2::1")).not.toBe(household("2001:db8:1:3::1"));
    expect(household("192.0.2.7")).toBe("192.0.2.7");
  });

  it("does nothing another site asks for", async () => {
    const g = gate();
    for (const origin of ["https://evil.example", "null", "http://tv.vvhybe.app", "https://tv.vvhybe.app.evil.example"])
      expect((await g.signIn(LOGIN.user, LOGIN.password, { origin })).status).toBe(403);
    const bare = await g.ask("/studio/login", { method: "POST", body: "user=director" });
    expect(bare.status).toBe(403);
  });

  it("takes only a short form, and only the methods it has", async () => {
    const g = gate();
    const post = (body: string, type: string) =>
      g.ask("/studio/login", { method: "POST", headers: { origin: ORIGIN, "content-type": type }, body });
    expect((await post(JSON.stringify(LOGIN), "application/json")).status).toBe(400);
    expect((await post("x".repeat(5000), "application/x-www-form-urlencoded")).status).toBe(400);
    for (const method of ["PUT", "DELETE", "PATCH"]) expect((await g.ask("/studio/", { method })).status).toBe(405);
    expect((await g.ask("/studio/", { method: "POST", headers: { origin: ORIGIN } })).status).toBe(405);
  });

  it("answers to the channel's own name only, not to the copies Cloudflare keeps of every version", async () => {
    const g = gate();
    for (const host of ["https://vvhybe-tv.pages.dev", "https://c3aef1ae.vvhybe-tv.pages.dev"])
      expect((await g.ask("/studio/", {}, host)).status).toBe(404);
  });

  it("signs out", async () => {
    const r = await gate().ask("/studio/logout", { method: "POST", headers: { origin: ORIGIN } });
    expect(r.headers.get("set-cookie")).toMatch(/^__Host-studio=; Path=\/; Max-Age=0;/);
  });

  it("is never put in a frame, in a search, or in a shared cache", async () => {
    const r = await gate().ask("/studio/");
    expect(r.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(r.headers.get("content-security-policy")).toContain("default-src 'none'");
    expect(r.headers.get("x-robots-tag")).toContain("noindex");
    expect(r.headers.get("cache-control")).toContain("no-store");
    // Turnstile's script is the only one there is, or may be
    expect(r.headers.get("content-security-policy")).toContain("script-src https://challenges.cloudflare.com;");
    expect((await r.text()).match(/<script[^>]*>/g)).toEqual([
      '<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer>',
    ]);
  });
});
