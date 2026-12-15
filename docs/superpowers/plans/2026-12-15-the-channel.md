# vvhybe, the channel: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the linear Arabic kids' channel at `tv.vvhybe.app` as the approved design describes: YouTube's player on a server clock, the 46.08 s mark break, the idents, and every scene of a slot.

**Architecture:** A Vite + React 19 app whose static markup is React. Everything that moves each frame is driven by plain TypeScript through refs. The timing is pure functions of time and is unit-tested: the slot's running order, the break's timeline, the sound's cues. The renderers (three.js, DOM, Web Audio, YouTube's IFrame API) only apply what those functions return. A director joins the server clock, the schedule, the players and the renderers. Playwright drives the built page with `page.clock` and routes stubs in for YouTube's API and `/api/time`, so no test hook ships in production.

**Tech Stack:**
- Built with Vite 8, TypeScript 5.9, React 19, Tailwind 4 and pnpm 10.33.2 on Node 24.12.0.
- three.js 0.169.0 (the portfolio's version, so the silver and the floor render as in the mockup).
- Fonts from Fontsource: Funnel Sans, Funnel Display, Baloo Bhaijaan 2, and Aref Ruqaa standing in for his hand.
- Tested with Vitest 5 and Playwright 1.65.
- Hosted on Cloudflare Pages, with a single Pages Function for the time.

**Spec:** `docs/superpowers/specs/2026-12-14-the-channel-design.md`, approved by the owner on 2026-12-15. The mockup
`mockup/` is the reference for every look and timing; port from it, don't reinvent.

## Global Constraints

- **YouTube's player:**
  - Nothing is ever drawn over it or its black bars.
  - Only its size and place change; it is never transformed, clipped or made translucent.
  - It is never under 200×200 real CSS pixels.
  - It plays only while visible; a hidden player is paused or cued.
  - It uses the `youtube-nocookie.com` host.
- Thumbnails are shown whole, at 16:9, with nothing drawn on them. The channel's words, lines and white stand beside them, never on them.
- **No tracking:** no analytics, no cookies or storage of our own, no third party but YouTube. Fonts, scripts, the mark, the music and the effects are served by the channel itself.
- **Sound:**
  - Nothing is composed, synthesised or generated: no `OscillatorNode` and no generated buffers.
  - Every sound is a file. A role without a file stays silent.
- **Channel time:** the server's UTC plus its offset, which is 0 (Morocco, GMT+0 all year). Never the TV's clock, never the TV's tz data.
- **The stage:** 1920×1080, scaled to fit, with a 96 px safe area.
- **Colours:** night #070708, bone #ecebe6, paper #efece4, ink #1150e3, ink-lit #4a7cff, dim #9d9c97. No glow, no gradient text, no glass on the channel.
- **Arabic:** copied exactly from the spec's "The words on screen". «الاثنين» with hamzat wasl. Show names as the rights holder's channel writes them.
- **Licence:** "Fun is Fun" never enters git (`.gitignore`). Its licence is the spec's Open 7. The channel runs without it: the effects only.
- **Commits:**
  - Commit as `vvhybe <95445743+vvhybe@users.noreply.github.com>`, set in the repo before the first commit.
  - Conventional messages, one feature per commit, each ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - No push, no GitHub repo, no deploy without the owner's OK (Task 14).
- **Code and tests:**
  - Code quality is part of the portfolio: feature folders, Tailwind for styling (a CSS file only for what utilities can't say), and a test with every behaviour.
  - `pnpm check`, `pnpm build` and `pnpm test` pass before every commit.

## Review Focus

1. **A TV switched on mid-break.** The episode stays hidden and is only cued, at its break point. The break joins at its second, the music and the effects join at the same second, and nothing plays twice. Test: Task 12, `joins a break at its second`.
2. **An ad before an episode or a clip.**
   - A clip that isn't playing 1.5 s after its start hides, and the picture stays.
   - An episode delayed by ads breaks at its own break point. The end credits absorb the delay, and the episode is cut at the slot's end; it is never sought forward.
   - Tests: Task 9, `gives up after 1.5 s`; Task 12, `ads push the break, credits absorb`.
3. **The TV's clock is hours off.** The slot still comes from the server's time. Test: Task 6, `ignores the device clock`.
4. **Small windows.**
   - At a scale under 0.45, the shrinks become cuts.
   - Under 0.21, the channel shows «افتحوا القناة على شاشة أكبر».
   - The player is never under 200×200 CSS px.
   - Test: Task 11, `small screens cut instead of shrinking`.
5. **The music file is absent** (its licence is pending). The break runs with the effects only, with no error. Test: Task 7, `runs without the music file`.

---

### Task 1: The repository and the stage

**Files:**
- Create from Photolab, adapted:
  - `package.json`: name `tv`, preview port 4178, `packageManager pnpm@10.33.2`.
  - The configs: `.node-version`, `.editorconfig`, `.gitignore`, `.prettierignore`, `prettier.config.mjs`, `eslint.config.js`, `tsconfig*.json`, `vite.config.ts`, `playwright.config.ts`.
  - `.github/workflows/ci.yml`, `LICENSE` (MIT, 2026), `NOTICE` (stub), `README.md` (stub).
- Create: `index.html`, `src/main.tsx`, `src/styles.css`, `src/tv/Television.tsx`, `src/tv/fit.ts`, `src/lib/cx.ts`.
- Test: `src/tv/fit.test.ts`, `tests/e2e/stage.spec.ts`.

**Interfaces:**
- Produces:
  - `fitStage(w: number, h: number): { scale: number; left: number; top: number }`.
  - `<Television>{children}</Television>`, a 1920×1080 `#tv` that scales and centres; it exposes the current scale through `useStageScale(): number`.
  - Tailwind tokens: `night`, `bone`, `paper`, `ink`, `ink-lit`, `dim`, `edge`; fonts `font-sans` (Funnel Sans), `font-display` (Funnel Display), `font-ar` (Baloo Bhaijaan 2), `font-hand` (Aref Ruqaa).

- [ ] **Step 1: Configure git and scaffold.** Run `git config user.name vvhybe && git config user.email 95445743+vvhybe@users.noreply.github.com` in `vvhybe-tv`. Copy Photolab's config files and adapt the names and the port.
  - The `.gitignore` adds: `public/music/*.mp3`, `mockup/music/fun-is-fun.mp3`, `public/mark.bin`, `.superpowers/`.
  - `vite.config.ts` builds two pages, `index.html` and `about/index.html`; the second is added in Task 13.
  - Run `pnpm add react@^19.3.1 react-dom@^19.3.1 three@0.169.0 @fontsource-variable/funnel-sans @fontsource-variable/funnel-display @fontsource-variable/baloo-bhaijaan-2 @fontsource/aref-ruqaa`.
  - Then add Photolab's devDependencies, plus `@types/three@0.169.0`.
- [ ] **Step 2: Write the failing test** in `src/tv/fit.test.ts`:
  - `fitStage(1920, 1080)` → `{ scale: 1, left: 0, top: 0 }`;
  - `fitStage(1280, 1024)` → scale `2/3`, left 0, top `(1024 − 720) / 2`;
  - `fitStage(3840, 2160)` → scale 2.
- [ ] **Step 3: Run it.** `pnpm vitest run src/tv/fit.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 4: Implement** `fitStage` and `Television`. Port `#tv` from the mockup: absolute, `transform-origin: 0 0`, `overflow: hidden`, night ground on a black page. Then the theme tokens in `src/styles.css`, with `--color-*: initial` as in Photolab. `index.html` uses `lang="ar"` and a title.
- [ ] **Step 5: Write the e2e test** `tests/e2e/stage.spec.ts`. At a 1280×720 viewport, `#tv`'s bounding box is 1280×720 at 0,0. At 1000×1000 it is 1000×562.5, centred vertically.
- [ ] **Step 6: Verify.** Run `pnpm check && pnpm build && pnpm test`. Expected: all pass.
- [ ] **Step 7: Commit.** Stage `docs mockup` and the scaffold; the mockup is committed as the reference. Message: `feat: the stage, a 1920×1080 television scaled to the window`.
  - Before staging, confirm `git status` doesn't list `mockup/music/fun-is-fun.mp3`.
  - Confirm `mockup/sfx/originals/` holds only CC0 files.

### Task 2: The break's timeline

**Files:**
- Create: `src/lib/motion.ts` (`ease`, `span`, `lerp`, `clamp01`, ported), `src/sound/music.ts`, `src/break/timeline.ts`.
- Test: `src/break/timeline.test.ts`.

**Interfaces:**
- Produces (from `src/sound/music.ts`):
  - `BEAT = 0.72`, `BAR = 2.88`;
  - `MUSIC = { src: "/music/break.mp3", parts: [{ at: 0, from: 3.355 }, { at: 12 * BAR, from: 58.075 }] }`.
- Produces (from `src/break/timeline.ts`):
  - `type Rect = readonly [x: number, y: number, w: number, h: number]`; `type CardKey = "next" | "la" | "lb" | "promo"`;
  - `OPEN = 0.95`, `CLOSE = 1.05`, `CLIP_S = 5`;
  - `FRAME: Rect = [120, 130, 960, 540]`, `ONAIR: Rect = [96, 84, 1728, 972]`, `SMALL: Rect = [560, 200, 800, 450]`;
  - `BK` (`ms`, `shrink`, `off`, `first`, `land`, `back`, `backOn`, `again`, `home`, `on`, `grow`, `star`), with the mockup's formulas;
  - `CARD: Record<CardKey, { open; in; clip; close; rect: Rect }>`, `SAY`, `WRITE`, `LANDS`, `RINGS`, `ON_BEATS`;
  - `type Fold = { m: number; s: number; go: number; flat: number; width: "line" | "fill" | number; opacity: number; noMiddle: boolean }`;
  - `type BreakState = { corners?: { rect: Rect; leg: number; opacity: number }; fold?: { rect: Rect; f: Fold }; white: Rect | null; mark: boolean }`;
  - `stateAt(t: number): BreakState`, `playerRect(t: number): Rect`, `playerHidden(t: number): boolean`;
  - `clipOn(t: number): CardKey | null`, `pictureShown(key: CardKey, t: number): boolean`;
  - `cornersOf(rect: Rect, leg?: number): Record<"tl" | "tr" | "bl" | "br", [number, number][]>`, with `GAP = 18`, `LEG = 96`, `CH = 30`.

- [ ] **Step 1: Write the failing tests** for the times in the spec's "The beats":
  - the break: `BK.ms === 46080`, `BK.off === 1.44`, `BK.land ≈ 2.88`;
  - the cards: `CARD.next.open ≈ 5.76`, `CARD.la.open ≈ 14.40`, `CARD.promo.clip ≈ 33.68`, `CARD.promo.close ≈ 38.70`;
  - «عدنا»: `BK.backOn ≈ 40.32`, `BK.home ≈ 42.48`, `BK.on ≈ 43.43`;
  - the beats and the star: `ON_BEATS ≈ [40.32, 41.04, 41.76, 42.48]`, `WRITE.next ≈ [6.81, 7.71]`, `BK.star ≈ [33.68, 34.28]`.
- [ ] **Step 2: Write the failing invariant sweep.** `it("never touches a picture or a player")` runs for t from 0 to 46.08 in steps of 0.05:
  - the white lies inside `FRAME`, `SMALL` or the player's rect;
  - every corner point from `cornersOf` is at least `GAP` outside its rect;
  - `clipOn` never returns two cards;
  - no `stateAt(t).fold` falls inside any `WRITE` window;
  - `playerRect(t)` is never under 800×450 while shown;
  - `playerHidden(t)` holds from `BK.off` until `BK.on`.
- [ ] **Step 3: Run.** `pnpm vitest run src/break`. Expected: FAIL.
- [ ] **Step 4: Implement** by porting `stateAt`, `openAt`, `closeAt`, `playerRect` and `cornersOf` from `mockup/channel.js` (lines 484–650).
  - Folds return `Fold` parameters, not points: the projection belongs to Task 3.
  - `width` is `"fill"` at the mark end and `"line"` (5 px) at the frame end, or a number in between: the mockup's `lerp(LINE_W, fillW, k)` becomes `k` here.
- [ ] **Step 5: Run.** Expected: PASS.
- [ ] **Step 6: Commit.** `feat(break): its timeline on the music's bars, and the rules no frame may break`.

### Task 3: The mark, as an asset and as lines

**Files:**
- Create:
  - `src/mark/mark.ts`, copied from the portfolio's `src/lib/mark.ts` with its generated-file header kept;
  - `src/mark/pieces.ts` (`PIECES`, `VERTEX`, `MIDDLE`, from the mockup);
  - `scripts/build-mark.ts` (port of `mockup/build-data.mjs`, mark only);
  - `src/mark/geometry.ts`, `src/break/lines.ts`.
- Test: `src/mark/geometry.test.ts`, `src/break/lines.test.ts`.

**Interfaces:**
- Produces:
  - `public/mark.bin`: a little-endian `Uint32 vertexCount`, then the positions (vertexCount × 3 f32), then the normals (the same). It is written by `node scripts/build-mark.ts`, run from the `predev` and `prebuild` scripts, and git-ignored.
  - `parseMarkBin(buf: ArrayBuffer): { position: Float32Array; normal: Float32Array }`.
  - `foldLines(rect: Rect, f: Fold, project: (p: readonly [number, number]) => [number, number], fillW: number): Record<PieceName, [number, number][] | null>`, where `null` means hidden (`noMiddle`).
  - `cornerLines(rect: Rect, leg: number)`.

- [ ] **Step 1: Write the failing tests.**
  - `parseMarkBin` round-trips a buffer built in the test.
  - `foldLines` with the identity projection:
    - at `m = 1, s = 1, go = 1, flat = 1` the corners equal `cornersOf(rect)`, and the Y lies flat across the rect's middle;
    - at `m = 0, s = 0, go = 0, flat = 0` the pieces equal `PIECES`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `build-mark.ts` uses `three`'s `ExtrudeGeometry` with depth 360, bevel thickness 36, size 28, offset −28 and 18 segments, then `toCreasedNormals` at 35°.
  - `foldLines` ports the mockup's `fold()` (lines 599–613).
  - Add `"predev": "node scripts/build-mark.ts"` and `"prebuild": "node scripts/build-mark.ts"`.
- [ ] **Step 4: Run** `pnpm vitest run src/mark src/break && node scripts/build-mark.ts`. Expected: PASS, and `public/mark.bin` is about 2.2 MB, with a vertex count matching the mockup's (`node build-data.mjs` printed it).
- [ ] **Step 5: Commit.** `feat(mark): his mark built once into an asset, and drawn as lines that fold`.

### Task 4: The schedule

**Files:**
- Create:
  - `src/schedule/types.ts`, `src/schedule/resolve.ts`;
  - `src/content/schedule.ts` (the draft week), `src/content/words.ts` (every word on screen, from the spec's table).
- Test: `src/schedule/resolve.test.ts`.

**Interfaces:**
- Produces:
  - `type Show = { id: string; name: string; short?: string; from: string; face: { poster: string; clip: { video: string; start: number } }; episodes: Episode[]; anchor: { date: string; episode: number } }`;
  - `type Episode = { video: string; label: string; start: number; end: number; break?: number; credits?: number }`;
  - `type Slot = { day: 1|2|3|4|5|6|7; time: string; show: string }`, with 1 = Monday;
  - `type Promo = { show: string; kick: string; days: string; at: string; star?: boolean }`;
  - `type Schedule = { shows: Show[]; week: Slot[]; promos: Promo[]; hours: { days: number[]; from: string; to: string }[] }`;
  - `IDENT_S = { drop: 6.2, spin: 6.2, draw: 6.6 }`, `SIGNAL_S = 2.7`, `BREAK_S = 46.08`, `CREDITS_DEFAULT = 40`, `NO_BREAK_UNDER = 480`;
  - `type Phase = "signal" | "onair" | "break" | "next" | "credits" | "ident" | "gap" | "asleep"`;
  - `airing(s: Schedule, at: number): Airing | null`, where `at` is ms of channel time and `Airing = { slot; show; episode; index; start: number; plan: { phase: Phase; from: number; to: number }[] }`;
  - `phaseAt(s, at): { phase: Phase; t: number; airing: Airing | null; videoAt?: number }`;
  - `upcoming(s, at, n): { show: Show; at: string; when: "today" | "tomorrow" }[]`;
  - `nextOpening(s, at): string`, the time «نلتقي غدًا، الساعة …» shows;
  - `identFor(s, airing): "drop" | "spin" | "draw"`, seeded by the slot's start, never the previous slot's ident.

- [ ] **Step 1: Get the draft's episode lengths.** Run `yt-dlp -j --skip-download <id>` for the mockup's episodes; metadata only. Read the durations into `src/content/schedule.ts`:
  - Sally `lbrQqdcgki4`, Remi `xDoB0r2MSEM`, Calimero `yNPuMdaLbSU`, Gumball `352q7xLNc-4`;
  - for Digimon, the classic series' first official episode from Spacetoon. If only the 2020 remake is official, leave Digimon out of the week; it stays a promo-free face.
  - Woody: one episode cut from `vPODx8RXEHg`.
  - Faces and clips come from the spec's tables, the week from the draft hours (16:00–20:00 daily, 09:00–12:00 Saturday and Sunday) filled with these shows, and the promos are the spec's two.
  - Mark the file `// a draft week: the owner drafts the real one (spec, Open 3)`.
- [ ] **Step 2: Write the failing tests**, on a small fixture schedule, not the draft:
  - the running order of a 22-minute episode, with each phase's length;
  - no break under 8 minutes;
  - joining 3 s into a break gives `phase: "break", t ≈ 3` and `videoAt` equal to the break point;
  - an anchor counts airings on or after its date: the 3rd airing plays `from.episode + 2`;
  - reruns from the first once the episodes run out;
  - outside hours the phase is `"asleep"`, with `nextOpening` giving the next hour;
  - `upcoming` crosses midnight with `when: "tomorrow"`;
  - `identFor` is deterministic and never equals the previous slot's;
  - a gap before the next slot gives the phase `"gap"`.
- [ ] **Step 3: Run.** `pnpm vitest run src/schedule`. Expected: FAIL.
- [ ] **Step 4: Implement `resolve.ts`.**
  - Do day arithmetic in UTC days of channel time (`Math.floor(at / 86400000)`) plus the slot's `HH:MM`; no `Date` local-time calls.
  - The phases in order:
    - `signal` (2.7 s);
    - `onair` from the episode's start to its break point;
    - `break` (46.08 s);
    - `onair` to `end − 60 s`, then `next` (the last minute) to the credits point;
    - `credits` to the end;
    - `ident`.
- [ ] **Step 5: Run.** Expected: PASS.
- [ ] **Step 6: Commit.** `feat(schedule): a week written once, and where any second of it falls`.

### Task 5: The schedule check

**Files:**
- Create: `scripts/check-schedule.ts`, `src/schedule/check.ts` (pure), `.github/workflows/schedule.yml` (weekly).
- Test: `src/schedule/check.test.ts`.

**Interfaces:**
- Consumes: `Schedule` (Task 4).
- Produces: `checkStatic(s): Problem[]` and `checkVideos(s, videos: VideoFacts[]): Problem[]`, with
  - `type Problem = { level: "fail" | "warn"; where: string; what: string }`;
  - `type VideoFacts = { id; public: boolean; embeddable: boolean; ageRestricted: boolean; madeForKids: boolean; duration: number; blockedIn: string[] }`.

- [ ] **Step 1: Write the failing tests.**
  - Static: an episode without a label fails; slots that overlap fail; a promo for a show the week doesn't air fails; a show that runs out within 28 days warns.
  - Per video: not public, not embeddable, age-restricted, not made for kids, blocked in `MA`, or a cut past the video's length: each fails.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The script runs `checkStatic` first.
  - With `YOUTUBE_API_KEY` set, it also calls `videos.list` (`part=status,contentDetails`; `contentDetails.regionRestriction`; `status.madeForKids`) for each video, in batches of 50.
  - It exits 1 on any fail and prints the warnings.
  - The workflow runs it on push and every Monday 06:00 UTC, with the key as a secret; without the secret it runs the static part (spec, Open 1).
  - Add `"schedule": "node scripts/check-schedule.ts"`.
- [ ] **Step 4: Run** `pnpm vitest run src/schedule && pnpm schedule`. Expected: PASS, and the draft passes its static checks.
- [ ] **Step 5: Commit.** `feat(schedule): a check that fails a week YouTube wouldn't play`.

### Task 6: The channel's clock

**Files:**
- Create: `functions/api/time.ts` (Cloudflare Pages Function), `src/clock/clock.ts`.
- Test: `src/clock/clock.test.ts`, `functions/api/time.test.ts` (in Vitest's include).

**Interfaces:**
- Produces:
  - `GET /api/time` → `{ utc: number; offset: number }`, with `cache-control: no-store` and `offset = 0`;
  - `createClock(get: () => Promise<{ utc: number; offset: number }>, perf: () => number): { sync(): Promise<void>; now(): number; ready: boolean }`.
  - `now()` is the server's UTC at the sync, plus the offset in ms, plus the elapsed `perf()`. The sync takes the midpoint of the request's round trip and keeps the one with the shortest trip out of 3 tries.
  - It resyncs every 5 minutes and on `online`.

- [ ] **Step 1: Write the failing tests.**
  - The midpoint of the round trip.
  - Shortest of three.
  - `it("ignores the device clock")`: with `Date.now` stubbed hours off, `now()` follows the server.
  - The function's JSON and headers.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** For `vite preview`, add a tiny Vite plugin (`configurePreviewServer` and `configureServer`) that answers `/api/time` the same way. The e2e tests route it anyway.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit.** `feat(clock): one channel time, from the server, never the television's`.

### Task 7: The sound

**Files:**
- Create: `src/sound/cues.ts`, `src/sound/engine.ts`.
- Copy: `mockup/sfx/*.wav` → `public/sfx/`, and `mockup/sfx/CREDITS.md` → `public/sfx/CREDITS.md`.
- Test: `src/sound/cues.test.ts`, `src/sound/engine.test.ts`.

**Interfaces:**
- Consumes: `BK`, `CARD`, `WRITE` (Task 2), `MUSIC` (Task 2).
- Produces:
  - `type Sfx = "click" | "open" | "close" | "land" | "write" | "star" | "logo"`, with `SFX: Record<Sfx, string | null>` (the `/sfx/*.wav` paths);
  - `breakCues(): { t: number; sfx: Sfx; k: number }[]` and `identCues(name): …`, with the mockup's times and levels (the spec's effects table);
  - `createSound(makeCtx = () => new AudioContext()): SoundEngine`, where `SoundEngine = { wake(): boolean; ready(): boolean; break(from: number): void; ident(name): void; level(v: number): void; mute(on: boolean): void; stop(): void; playing(): boolean; set onRun(fn) }`.

- [ ] **Step 1: Write the failing tests.**
  - Cues: 22 per break, at the spec's times (1.44 click, 2.51 close, 2.88 land, 5.76 open, 6.81 write, …, 43.43 click, each within 0.01).
  - The logo at word − 1.89 for each ident.
- [ ] **Step 2: Write the failing engine tests** with a fake `AudioContext` that records `createBufferSource`/`start` calls and throws on `createOscillator`:
  - `break(0)` schedules both music parts with a 20 ms crossfade at 34.54;
  - `break(10)` plays only the cues at or after 10;
  - `it("runs without the music file")`: when the music's fetch returns 404, the break schedules the effects and throws nothing;
  - no oscillator is ever created.
- [ ] **Step 3: Run.** Expected: FAIL.
- [ ] **Step 4: Implement** by porting the mockup's sound module (lines 320–471), typed. Each file is fetched once and decoded at load; the context resumes on the first key.
- [ ] **Step 5: Run.** Expected: PASS.
- [ ] **Step 6: Commit.** `feat(sound): the break's music and effects, every one a recording, cued on its bar`.

### Task 8: The 3D stage

**Files:**
- Create:
  - `src/stage/studio.ts`, `src/stage/floor.ts` (the shader, ported as is), `src/stage/markMesh.ts`, `src/stage/stage.ts`;
  - `src/stage/idents.ts` (drop, spin and draw, with `DROP`), `src/stage/breakPose.ts` (`camAt`, `poseMark`, `floorAt`), `src/stage/bug.ts`, `src/stage/tier.ts`.
- Test: `src/stage/tier.test.ts`, `src/stage/idents.test.ts`, `tests/e2e/stage3d.spec.ts`.

**Interfaces:**
- Consumes: `public/mark.bin` (Task 3), `BK`, `CARD`, `LANDS`, `RINGS`, `ON_BEATS` (Task 2).
- Produces:
  - `createStage(canvas: HTMLCanvasElement): Promise<Stage>`, where `Stage = { render(): void; resize(scale: number): void; ident(name, t): { word: boolean; out: boolean }; breakFrame(t): void; project: (p) => [number, number]; fillW(): number; floor: FloorUniforms }`;
  - `createBug(canvas): { frame(t: number): void; resize(scale): void }`;
  - `pickTier(gl: WebGL2RenderingContext | null, fps?: number): "full" | "lite" | "flat"`.
  - `"flat"` means no WebGL, or under 30 fps over the first 2 s. It draws the mark as a flat silver-grey SVG of `MARK_PATH` on a still field of dim zeros, with the same beats.

- [ ] **Step 1: Write the failing unit tests.**
  - `pickTier(null) === "flat"`; `pickTier(gl, 24) === "flat"`; `pickTier(gl, 58) === "full"`.
  - `DROP.hits` are increasing, with 4 of them. The drop's word shows from 2.9, the spin's from 3.3, the draw's from 4.6.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** by porting the mockup's lines 69–300 and 511–560 into these modules: renderers, studio, floor shader, idents, break pose. The pixel ratio is capped as in the mockup's `sizeRenderers`.
- [ ] **Step 4: Write the e2e test** `stage3d.spec.ts`. Mount the stage alone, through a dev-only route `/?stage=drop@4` that is tree-shaken out of production by `import.meta.env.DEV`. Expected: the canvas has bright pixels near the stage's centre (the silver), and the floor has blue pixels.
- [ ] **Step 5: Run.** `pnpm vitest run src/stage && pnpm build && pnpm test tests/e2e/stage3d.spec.ts`. Expected: PASS.
- [ ] **Step 6: Commit.** `feat(stage): the silver mark on its floor of zeros and ones, and three idents`.

### Task 9: YouTube's players

**Files:**
- Create: `src/player/youtube.ts`, `src/player/episode.ts`, `src/player/clip.ts`.
- Test: `src/player/episode.test.ts`, `src/player/clip.test.ts`, `tests/e2e/fake-youtube.js` (the fake IFrame API, routed in for `https://www.youtube.com/iframe_api`).

**Interfaces:**
- Produces:
  - `type YTPlayerLike = Pick<YT.Player, "cueVideoById" | "loadVideoById" | "playVideo" | "pauseVideo" | "seekTo" | "getCurrentTime" | "getPlayerState" | "setSize" | "mute" | "unMute" | "setVolume">`;
  - `loadYouTube(): Promise<typeof YT>`, which injects `https://www.youtube.com/iframe_api` once;
  - `new EpisodePlayer(host: HTMLElement, make: (el, opts) => YTPlayerLike)`, with methods `place(rect: Rect, scale: number)`, `show()`, `hide()`, `cue(video, at)`, `play()`, `pause()`, `time(): number`, `onEnd(cb)` and `onError(cb: (code: number) => void)`;
  - `new ClipPlayer(host, make)`, with methods `cue(cut, rect)`, `start(key: CardKey, cut, rect)`, `tick(sinceClip: number): boolean` (false once it has given up) and `off()`.
  - Both use the host `https://www.youtube-nocookie.com` and the playerVars `{ controls: 0, disablekb: 1, rel: 0, playsinline: 1, iv_load_policy: 3, fs: 0 }`.

- [ ] **Step 1: Write the failing tests** with a fake `YTPlayerLike` that records calls:
  - `play()` while hidden is refused (no `playVideo` call);
  - `hide()` pauses;
  - `place()` changes only `setSize` and the host's left, top, width and height, and refuses a rect under 200×200 real px (`rect × scale`);
  - the clip is cued while hidden and played on `start`;
  - `it("gives up after 1.5 s")`: `tick(1.6)` with the state still not 1 pauses, hides, and returns false;
  - one clip at a time.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement**, porting `clipAt` (mockup lines 695–756) into `ClipPlayer`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit.** `feat(player): YouTube's player, which only moves and grows, and plays only when seen`.

### Task 10: The break on screen

**Files:**
- Create: `src/break/BreakLayer.tsx` (the DOM: white, four pictures, the clip's host, the lines SVG, the say boxes, «عدنا», the star), `src/break/applyBreak.ts` (per frame), `src/break/star.ts`, `src/tv/Hand.tsx`.
- Test: `tests/e2e/break.spec.ts`.

**Interfaces:**
- Consumes: Task 2's timeline, Task 3's `foldLines`, Task 7's `SoundEngine`, Task 8's `Stage.project`/`fillW`, Task 9's `ClipPlayer`, and the content from Task 4.
- Produces:
  - `startBreak(view: BreakView, cards: Record<CardKey, { show: Show; at: string; when; promo?: Promo }>)`;
  - `applyBreak(view: BreakView, t: number, deps, mode: "full" | "cuts")`, which sets every element's state for second `t`;
  - `<Hand name={string} />`, his hand stand-in, revealed right to left by `clip-path` over `WRITE[k]`. Later swapped for traced strokes (spec, Open 4) without changing callers.

- [ ] **Step 1: Write the failing e2e test** with the fake YouTube and `/api/time` routed so that a break is due, and `page.clock` paused:
  - `it("never touches a picture or a player")`: every 0.05 s from 0 to 46.08 (`clock.runFor(50)`), no say box, «عدنا», star, line path's bounding box or white overlaps a visible `.pic`, the clip's host or the player, and the lines' boxes don't overlap a word.
  - `it("writes each name while nothing else moves")`.
  - `it("plays each show's five seconds in its picture's place")`: the fake YouTube logs `setSize(960, 540)` and the host at 120, 130.
  - The words: «سنعود بعد قليل» at 4.0, «التالي» at 7.0, «عدنا» at 41.0.
  - `it("cuts instead of shrinking on a small screen")`: at an 800×450 viewport (mode `"cuts"`), the player hides at once from its on-air place and comes back there, never through `SMALL`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Port the mockup's markup (index.html lines 92–131 and 173–184) as JSX with Tailwind classes.
  - Port `breakFrame` (channel.js lines 795–827) as `applyBreak`.
  - Pictures come from `i.ytimg.com/vi/<id>/maxresdefault.jpg`, falling back to `hqdefault`, and are never cropped (`object-fit: cover` on an exact 16:9 box).
- [ ] **Step 4: Run.** `pnpm build && pnpm test tests/e2e/break.spec.ts`. Expected: PASS.
- [ ] **Step 5: Commit.** `feat(break): his mark opens round each show, on screen`.

### Task 11: The other scenes

**Files:**
- Create:
  - `src/tv/Band.tsx` (bug, live dot, name over line, day and clock, the last minute's picture and counting strip);
  - `src/tv/EndCredits.tsx`, `src/tv/Signal.tsx` (canvas static with a rolling band), `src/tv/IdentWord.tsx`;
  - `src/tv/SwitchOn.tsx`, `src/tv/Asleep.tsx`, `src/tv/TooSmall.tsx`, `src/tv/small.ts`.
- Test: `src/tv/small.test.ts`, `tests/e2e/scenes.spec.ts`.

**Interfaces:**
- Produces:
  - `smallMode(scale: number): "full" | "cuts" | "too-small"`, with thresholds 0.45 and 0.21;
  - each scene a component taking its content, with no timers of its own: the director drives time.

- [ ] **Step 1: Write the failing tests.**
  - `smallMode(0.45) === "full"`, `smallMode(0.44) === "cuts"`, `smallMode(0.2) === "too-small"`.
  - E2e (fake YouTube, routed time):
    - on air, the band says the show's name and «الحلقة …، من قناة … على يوتيوب» with the channel's time, from the routed server time, not the browser's;
    - the last minute shows «التالي: …» and its strip turns 0s to 1s right to left;
    - in the credits, the player is 896×504 at 96, 318, with the next card's picture and name;
    - before a key, the screen says «اضغط على أي زر لتشغيل القناة», and after one the channel tunes in;
    - outside hours, «نلتقي غدًا، الساعة …»;
    - `it("small screens cut instead of shrinking")`: at an 800×450 viewport (scale 0.417) the credits keep the player in place; at 400×225 the page says «افتحوا القناة على شاشة أكبر».
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement**, porting the mockup's CSS for each scene into Tailwind (index.html lines 22–58, 133–160).
  - Back (`Escape`, `Backspace`, `GoBack`/`BrowserBack`) leaves with `history.back()`; other keys do nothing after the switch-on.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit.** `feat(scenes): the band, the last minute, the credits, the signal, switching on and sleeping`.

### Task 12: The director

**Files:**
- Create: `src/channel/director.ts`, `src/channel/Channel.tsx` (it mounts everything and owns the `requestAnimationFrame` loop).
- Test: `src/channel/director.test.ts`, `tests/e2e/channel.spec.ts`.

**Interfaces:**
- Consumes: everything above.
- Produces: `createDirector(deps: { clock; schedule; episode: EpisodePlayer; clip: ClipPlayer; stage; sound; view }): { frame(): void; key(e: KeyboardEvent): void }`.
  - Each frame it reads `phaseAt(schedule, clock.now())` and enters a scene on a phase change.
  - It drives the episode from the player's own time for the break and credits points: ads push the break later, and the clock keeps only the slot's end.
  - On a player error 100, 101 or 150 it shows the signal for 5 s, then the next slot's face under «التالي» until that slot starts. This is the same view the `gap` phase shows: the mark opened round the next show's picture, with its time.
  - On `offline` it shows the signal, and on `online` it resyncs and rejoins at the clock.

- [ ] **Step 1: Write the failing unit tests** with fake clock, players, stage and sound:
  - `it("joins a break at its second")`: the episode is cued at the break point and hidden, `applyBreak` runs at t, and `sound.break(t)` is called once;
  - `it("ads push the break, credits absorb")`: the player's time lags the clock by 30 s, so the break starts at the video's break point, the credits shorten by 30 s, the slot ends at the clock, and no `seekTo` forward ever happens;
  - an error code goes to the signal and then the next slot's face;
  - idents follow `identFor`;
  - the break's player rect goes through `place` only.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the director, and `Channel.tsx`, which replaces the stage's placeholder in `main.tsx`.
- [ ] **Step 4: Write the e2e test** `channel.spec.ts`. Route a time 10 s before a slot and run the clock through it: the signal, then on air, then the break at the routed break point, with the player hidden throughout the break and back at 96, 84, 1728×972 by 44.5 s.
- [ ] **Step 5: Run.** `pnpm check && pnpm build && pnpm test`. Expected: PASS.
- [ ] **Step 6: Check by eye on :4178** (`pnpm preview`) in Chrome with the real YouTube, over http.
  - Switch on and watch an on-air minute, a break with sound (with `public/music/break.mp3` copied locally from the mockup), and an ident.
  - Note anything that differs from the mockup and fix it in this task.
- [ ] **Step 7: Commit.** `feat(channel): the director, one slot after another on the server's clock`.

### Task 13: About, privacy, credits and headers

**Files:**
- Copy from Photolab: `src/frame/` (as is), `about/index.html`, `src/about/main.tsx`, `src/about/About.tsx`, `src/app.ts`.
- Modify: `public/_headers`, `NOTICE`, `README.md`, `index.html` (meta, icons).
- Create: `public/manifest.webmanifest`, icons, `og.png`.
- Test: `tests/e2e/about.spec.ts`, `tests/e2e/headers.spec.ts`.

**Interfaces:**
- Produces: `/about/` in the apps' frame, with the channel's line, the privacy text in Arabic (the spec's "Privacy": privacy-enhanced YouTube, no analytics, no cookies or storage of our own, no third party but YouTube), and the credits (fonts under the OFL, each effect from `public/sfx/CREDITS.md`, and the music when it ships).

- [ ] **Step 1: Write the failing e2e tests.**
  - `/about/` has the privacy heading and lists every file in `public/sfx/`.
  - The channel page logs no CSP violation (no `Refused to` messages) while the fake YouTube loads.
  - `_headers` sets the `Content-Security-Policy`: `frame-src https://www.youtube-nocookie.com`; `script-src 'self' https://www.youtube.com https://s.ytimg.com`; `img-src 'self' https://i.ytimg.com data:`; `connect-src 'self'`; `media-src 'self'`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The NOTICE: MIT for the code only; the vvhybe name and mark all rights reserved; the fonts under the OFL; each effect CC0 with its source; the music's line pending (Open 7).
  - The README: what it is, the YouTube rules it keeps, how to run it, and the music file's local place.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit.** `feat(about): the channel's about page, its privacy and its credits`.

### Task 14: Review and hand-over

- [ ] **Step 1: Run the whole check:** `pnpm check && pnpm build && pnpm test`, then `pnpm schedule`.
- [ ] **Step 2: Final whole-branch review.** Use a fresh reviewer with this plan, the spec and the ledger's rulings. Fix Critical and Important findings test-first.
- [ ] **Step 3: Hand over to the owner, and stop.** Everything outward-facing waits for his OK:
  - creating the public GitHub repo `vvhybe/vvhybe-tv` and pushing;
  - the Cloudflare Pages project and the `tv.vvhybe.app` domain;
  - the Google Cloud project for the check's key and the notice to Google (spec, Open 1);
  - the music's licence (Open 7). The production build ships without `break.mp3` until it is settled.
