// The studio's front page: the mark, a name and a password, and Turnstile, whose script is the only one. Nothing of the
// studio itself is in it, and nothing that comes from whoever asks for it. In English: one person reads it, and it is not
// part of the channels.
import { ACTION, CHALLENGES } from "./human.ts";

export type Said = "wrong" | "wait" | "robot" | "closed" | null;

const SAID: Record<Exclude<Said, null>, string> = {
  wrong: "Wrong name or password.",
  wait: "Too many attempts. Try again in 15 minutes.",
  robot: "Could not confirm you are human. Try again.",
  closed: "The studio is closed until its login is set.",
};

const form = (sitekey: string) => `<form method="post" action="/studio/login">
<label>Name<input name="user" autocomplete="username" required autofocus maxlength="100"></label>
<label>Password<input name="password" type="password" autocomplete="current-password" required maxlength="200"></label>
<div class="cf-turnstile" data-sitekey="${sitekey}" data-action="${ACTION}" data-theme="dark" data-language="en" data-size="flexible"></div>
<noscript><p>Signing in needs JavaScript.</p></noscript>
<button>Sign in</button>
</form>`;

/** `sitekey`: null where the studio is closed, and there is nothing to fill in. */
export const frontPage = (said: Said, sitekey: string | null) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="color-scheme" content="dark">
<title>vvhybe · studio</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;justify-content:center;background:#000 url(/lens/mark.webp) center 3vh/auto 56vh no-repeat;color:#f3e9d8;font:18px/1.6 system-ui,sans-serif}
main{width:320px;padding:43vh 0 24px}
h1{margin:0 0 14px;font-size:30px;font-weight:500;text-align:center}
p{margin:0 0 14px;text-align:center;color:#ffb066}
label{display:block;margin-bottom:12px;font-size:15px;color:rgb(243 233 216/.7)}
input{display:block;width:100%;margin-top:4px;padding:10px 12px;border:1px solid rgb(243 233 216/.3);border-radius:8px;background:#0b0907;color:inherit;font:inherit}
input:focus{outline:2px solid #ffb066;outline-offset:1px}
.cf-turnstile{min-height:65px;margin-top:4px}
button{width:100%;margin-top:6px;padding:11px;border:0;border-radius:8px;background:#ffb066;color:#160d04;font:inherit;font-weight:600;cursor:pointer}
</style>
${sitekey ? `<script src="${CHALLENGES}/turnstile/v0/api.js" async defer></script>\n` : ""}</head>
<body>
<main>
<h1>Studio</h1>
${said ? `<p role="alert">${SAID[said]}</p>\n` : ""}${sitekey ? form(sitekey) : ""}
</main>
</body>
</html>
`;
