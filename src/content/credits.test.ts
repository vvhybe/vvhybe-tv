import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FONTS, MATERIAL, MUSIC, PHOTOGRAPHERS, SOUNDS } from "./credits";

// The credits the about page shows are the ones the repository keeps: every sound in public/sfx, from the source
// its CREDITS.md and the NOTICE name.
describe("the credits", () => {
  const files = readdirSync("public/sfx").filter((f) => f.endsWith(".wav"));
  const credits = readFileSync("public/sfx/CREDITS.md", "utf8");
  const notice = readFileSync("NOTICE", "utf8");

  it("name every sound the channel plays, and no other", () => {
    expect(SOUNDS.map((s) => s.file).sort()).toEqual(files.sort());
  });

  it("give each sound the source and licence its CREDITS.md and the NOTICE give it", () => {
    for (const s of SOUNDS) {
      const row = credits.split("\n").find((l) => l.includes(`\`${s.file}\``));
      expect(row, s.file).toContain(s.source);
      expect(row, s.file).toContain(s.licence);
      expect(notice, s.file).toContain(s.source);
    }
  });

  it("name every music the documentary channel plays, and who made it, as its licence asks", () => {
    const kept = readdirSync("public/music").filter((f) => f.endsWith(".mp3") && f !== "break.mp3"); // the children's
    const files = MUSIC.flatMap((m) => m.files);
    expect(files.filter((f) => f.endsWith(".mp3")).sort()).toEqual(kept.sort());
    for (const f of files.filter((f) => f.endsWith(".mp4"))) expect(existsSync(`public/onair/${f}`), f).toBe(true);
    for (const m of MUSIC) for (const part of [m.title, m.author, m.source, m.licence]) expect(notice).toContain(part);
  });

  it("name whatever the documentary channel's own films are made of", () => {
    for (const m of MATERIAL) for (const part of [m.title, m.author, m.licence]) expect(notice).toContain(part);
    const score = JSON.parse(readFileSync("onair/score.json", "utf8")) as { sounds: Record<string, [string, string]> };
    const recordings = Object.values(score.sounds).filter(([, kind]) => kind === "place" || kind === "hit");
    expect(MATERIAL.filter((m) => /freesound|pixabay/.test(m.source))).toHaveLength(recordings.length);
  });

  it("name whoever photographed the eyes", () => {
    for (const by of PHOTOGRAPHERS) expect(notice).toContain(by);
  });

  it("put every font under the licence the NOTICE names", () => {
    for (const f of FONTS) expect(notice).toContain(f.name);
    expect(notice).toContain("SIL Open Font License");
  });
});
