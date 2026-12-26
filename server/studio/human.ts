// Whether it is a person at the front page: Cloudflare Turnstile. Its widget gives the browser a token, good once and for
// five minutes; what it is worth only Cloudflare can say, asked from here with the widget's secret, kept with the login in
// Cloudflare's settings. Its sitekey is no secret: every page that has the widget shows it.
export type Env = { TURNSTILE_SECRET?: string };

/** Where the widget comes from, and what the page has to allow. */
export const CHALLENGES = "https://challenges.cloudflare.com";
/** What the token was asked for: one from another page of the owner's is no good here. */
export const ACTION = "studio-login";
export const TOKEN_FIELD = "cf-turnstile-response";
const TOKEN_MAX = 2048;
const PATIENCE_MS = 10_000;

/** False for whatever Cloudflare does not say yes to, and where it does not answer. */
export async function isHuman(
  secret: string,
  token: string,
  { hostname, address }: { hostname: string; address: string | null },
  ask: typeof fetch,
): Promise<boolean> {
  if (!token || token.length > TOKEN_MAX) return false;
  try {
    const answer = await ask(`${CHALLENGES}/turnstile/v0/siteverify`, {
      method: "POST",
      signal: AbortSignal.timeout(PATIENCE_MS),
      body: new URLSearchParams({ secret, response: token, ...(address && { remoteip: address }) }),
    });
    if (!answer.ok) return false;
    const said = (await answer.json()) as { success?: unknown; action?: unknown; hostname?: unknown };
    return said.success === true && said.action === ACTION && said.hostname === hostname;
  } catch {
    return false;
  }
}
