// How many times one address has guessed wrong lately. Kept in Cloudflare's cache, so each of its cities counts alone and
// may forget: it slows guessing down. What stops it is the length of the password (login.ts).
export type Attempts = {
  /** wrong guesses in the last quarter of an hour */
  of(address: string): Promise<number>;
  add(address: string): Promise<void>;
  forget(address: string): Promise<void>;
};

export const TRIES = 5;
export const REST_S = 15 * 60;

/** One household: with the new kind of address (IPv6) each has as many as it likes, all beginning alike. */
export const household = (address: string) =>
  address.includes(":") ? address.split(":").slice(0, 4).join(":") : address;

async function keyOf(address: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(household(address)));
  const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `https://attempts.studio.invalid/${hex}`;
}

export function attemptsIn(cache: Pick<Cache, "match" | "put" | "delete">): Attempts {
  const of = async (address: string) => Number(await (await cache.match(await keyOf(address)))?.text()) || 0;
  return {
    of,
    async add(address) {
      const n = (await of(address)) + 1;
      const headers = { "cache-control": `max-age=${REST_S}` };
      await cache.put(await keyOf(address), new Response(String(n), { headers }));
    },
    forget: async (address) => void (await cache.delete(await keyOf(address))),
  };
}
