// Checks the week before it airs: `pnpm schedule`. With YOUTUBE_API_KEY set, it also asks YouTube about every
// video the week plays or shows (videos.list; the key goes in a header, never the URL). Exits 1 on any fail.
import { SCHEDULE } from "../src/content/schedule.ts";
import { checkStatic, checkVideos, factsFrom, videoIds, type VideoFacts } from "../src/schedule/check.ts";

async function ask(ids: string[], key: string): Promise<VideoFacts[]> {
  const facts: VideoFacts[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const url = new URL("https://www.googleapis.com/youtube/v3/videos");
    url.searchParams.set("part", "status,contentDetails");
    url.searchParams.set("id", ids.slice(i, i + 50).join(","));
    url.searchParams.set("maxResults", "50");
    const res = await fetch(url, { headers: { "x-goog-api-key": key } });
    if (!res.ok) throw new Error(`YouTube answered ${res.status}: ${await res.text()}`);
    const body = (await res.json()) as { items: Parameters<typeof factsFrom>[0][] };
    facts.push(...body.items.map((item) => factsFrom(item)));
  }
  return facts;
}

const problems = checkStatic(SCHEDULE);
const key = process.env.YOUTUBE_API_KEY;
if (key) problems.push(...checkVideos(SCHEDULE, await ask(videoIds(SCHEDULE), key)));
else console.log("No YOUTUBE_API_KEY: the week is checked, its videos aren't.");

for (const p of problems) console.log(`${p.level === "fail" ? "FAIL" : "warn"}  ${p.where}: ${p.what}`);
const failed = problems.filter((p) => p.level === "fail").length;
console.log(failed ? `${failed} to fix before this week airs.` : "The week can air.");
process.exit(failed ? 1 : 0);
