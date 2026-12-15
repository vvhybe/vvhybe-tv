import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FONTS, SOUNDS } from "./credits";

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

  it("put every font under the licence the NOTICE names", () => {
    for (const f of FONTS) expect(notice).toContain(f.name);
    expect(notice).toContain("SIL Open Font License");
  });
});
