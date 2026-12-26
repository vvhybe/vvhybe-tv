// Packs the built studio (dist-studio) into the function that guards it (server/studio/site.js), after `vite build --mode
// studio`. It is never put among the site's own files, where anyone could ask for it. Only its fonts are not packed: they
// are the site's, the same to the byte, and are asked for there.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const FROM = "dist-studio";
const PUBLIC = "dist";
const TO = "server/studio/site.js";
const TYPE: Record<string, string> = { js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8" };

/** The headers of every page of the site: the first block of public/_headers. */
const headers = Object.fromEntries(
  readFileSync("public/_headers", "utf8")
    .split("\n")
    .flatMap((line) => {
      const [, name, value] = /^\s+([\w-]+):\s*(.+)$/.exec(line) ?? [];
      return name ? [[name.toLowerCase(), value.trim()] as const] : [];
    }),
);
const policy = headers["content-security-policy"];
if (!policy) throw new Error("public/_headers has no content security policy for the studio to live under");

const page = readFileSync(`${FROM}/studio/index.html`, "utf8");
for (const [, attributes, code] of page.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
  if (/\ssrc=/.test(attributes) || !code) continue;
  const hash = `'sha256-${createHash("sha256").update(code).digest("base64")}'`;
  if (!policy.includes(hash)) throw new Error(`the policy would refuse a script of the studio's page: ${hash}`);
}

const files: Record<string, { type: string; body: string }> = {
  "/studio/": { type: "text/html; charset=utf-8", body: page },
};
for (const name of readdirSync(`${FROM}/assets`)) {
  const path = `${FROM}/assets/${name}`;
  const type = TYPE[name.split(".").pop()!];
  if (type) files[`/studio/assets/${name}`] = { type, body: readFileSync(path, "utf8") };
  else if (
    !existsSync(`${PUBLIC}/assets/${name}`) ||
    !readFileSync(path).equals(readFileSync(`${PUBLIC}/assets/${name}`))
  )
    throw new Error(`${name} is not a file of the site's own: say how the studio is to have it`);
}
for (const file of Object.values(files))
  file.body = file.body.replaceAll(/\/studio\/(assets\/[\w.-]+\.woff2?)/g, "/$1");

writeFileSync(TO, `// written by scripts/pack-studio.ts\nexport const site = ${JSON.stringify({ headers, files })};\n`);
const size = Object.values(files).reduce((sum, { body }) => sum + body.length, 0);
console.log(`the studio: ${Object.keys(files).length} files, ${Math.round(size / 1024)} KB, packed behind its login`);
