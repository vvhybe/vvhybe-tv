// Who may open the studio: one login, kept in Cloudflare's own settings (STUDIO_USER and STUDIO_PASSWORD, as secrets) and
// nowhere in this repository. A session is a signed note of when it ends, signed with a key made from that login: change
// the password, and every session there is ends.
export type Env = { STUDIO_USER?: string; STUDIO_PASSWORD?: string };
export type Login = { user: string; password: string };

/** A guess a second for a thousand years does not get through this many letters, if they are not a word anyone would try. */
export const PASSWORD_MIN = 16;
export const SESSION_S = 12 * 3600;

/** A value without what a paste may bring along at its ends: Cloudflare's box for one takes line breaks, and shows none. */
export const pasted = (value: string | null | undefined) => value?.trim() ?? "";

/** The login, or null where none is set, or one that is too weak: then nobody may, rather than everybody. */
export function loginOf(env: Env): Login | null {
  const [user, password] = [pasted(env.STUDIO_USER), pasted(env.STUDIO_PASSWORD)];
  return user && password && password.length >= PASSWORD_MIN ? { user, password } : null;
}

const utf8 = new TextEncoder();
const HMAC = { name: "HMAC", hash: "SHA-256" } as const;

const encode = (bytes: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
const decode = (text: string) =>
  Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));

/** Whether two texts are the same, in a time that says nothing of where they part or how long they are. */
async function same(a: string, b: string) {
  const key = await crypto.subtle.importKey("raw", crypto.getRandomValues(new Uint8Array(32)), HMAC, false, [
    "sign",
    "verify",
  ]);
  return crypto.subtle.verify("HMAC", key, await crypto.subtle.sign("HMAC", key, utf8.encode(a)), utf8.encode(b));
}

/** Both are always compared, so a wrong name takes as long as a wrong password. */
export async function matches(login: Login, user: string, password: string) {
  const [u, p] = await Promise.all([same(login.user, user), same(login.password, password)]);
  return u && p;
}

async function keyOf({ user, password }: Login) {
  const secret = await crypto.subtle.importKey("raw", utf8.encode(password), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: utf8.encode("vvhybe-tv/studio"), info: utf8.encode(`session/1/${user}`) },
    secret,
    { ...HMAC, length: 256 },
    false,
    ["sign", "verify"],
  );
}

/** `now` in ms. */
export async function openSession(login: Login, now: number) {
  const note = `${Math.floor(now / 1000) + SESSION_S}.${encode(crypto.getRandomValues(new Uint8Array(16)))}`;
  return `${note}.${encode(await crypto.subtle.sign("HMAC", await keyOf(login), utf8.encode(note)))}`;
}

export async function sessionHolds(login: Login, token: string, now: number) {
  const [, note, ends, signature] = /^((\d{10})\.[\w-]{22})\.([\w-]{43})$/.exec(token) ?? [];
  if (!note) return false;
  const left = Number(ends) - now / 1000;
  if (left <= 0 || left > SESSION_S + 1) return false;
  return crypto.subtle.verify("HMAC", await keyOf(login), decode(signature), utf8.encode(note));
}
