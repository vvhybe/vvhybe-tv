# vvhybe, the channel

A children's television channel in Arabic, for the web browser of a smart TV: cartoons from their rights holders'
official YouTube channels, in YouTube's own player, on one clock. Nobody picks: switch it on and you join whatever
is on, at the second it has reached.

The design is in [`docs/superpowers/specs/2026-12-14-the-channel-design.md`](docs/superpowers/specs/2026-12-14-the-channel-design.md),
and [`mockup/`](mockup/) is where it was found.

## Why I'm building it

I grew up in front of Spacetoon, MBC3, Jeem and Cartoon Network in Arabic. You switched the TV on and a show was
already playing. Between shows the channel had its own face, and you always knew what was on and what came next.
Nobody had to choose anything, and nobody had to watch over you.

Children now watch the same cartoons on YouTube, and that comes with a job for their parents. Every video ends in
a wall of recommendations, one tap away from whatever the algorithm serves next, so someone has to sit beside the
child and watch the screen with them.

I want to give families the clean cartoons we grew up on, without that burden. vvhybe is a channel, not an app: no
feed, no search, no picking, just a show, a break and the next show. Every episode is chosen by hand, from its
rights holder's official channel. It runs on the family TV, full screen, in the TV's own browser, old ones included.
A parent switches it on and walks away.

And it should be made with the care of a real production team. Its identity, its breaks, its sound and its Arabic
are built for its audience: children of 3 to 10, most of whom can't read yet.

## Run it

```sh
pnpm install
pnpm dev
```

The channel answers at [localhost:5173](http://localhost:5173), and its about page (privacy and credits) at
[`/about/`](http://localhost:5173/about/). On air hours are in Morocco's time, and the channel sleeps outside them.

```sh
pnpm check       # lint, types, formatting
pnpm test        # unit tests, then the end-to-end tests against the build
pnpm schedule    # checks src/content/schedule.ts
```

In development, `/?scene=onair|next|credits|signal|off|asleep|ident@drop` shows one scene, `/?break` the break and
`/?stage` the 3D stage; `&tier=flat` draws them without WebGL. None of these is in the build.

## The music

The break's music, Aylex's "Fun is Fun", is not in this repository: its licence doesn't allow passing the file on.
Put it at `public/music/break.mp3` (git-ignored) to hear the break with it; without it the break plays its sound
effects alone. A build made with the file in place carries it in `dist/`, so don't deploy that build until the
licence is settled.

## What it keeps

- **Official sources.** The cartoons play in YouTube's own IFrame player, in privacy-enhanced mode
  (`youtube-nocookie.com`), from their rights holders' official channels, checked one by one.
- **Old TVs.** One build serves every browser, down to a 2018 smart TV's (Chromium 56): old JavaScript with its
  polyfills, and Tailwind's layers flattened (see `vite.config.ts`). `/check/` shows what a TV's browser can do,
  YouTube's player included.
- **Privacy.** No analytics, no cookies or storage of its own, and no third party but YouTube; fonts, scripts, the
  mark and the sounds are served from the channel itself. `public/_headers` sets a content security policy that
  allows nothing else.
- **One clock.** Channel time comes from the server (`functions/api/time.ts`), so every TV shows the same second.

## Assets

- `public/mark.bin`, the 3D mark, is built from `src/mark/mark.ts` before every dev and build run.
- The icons are drawn from the same mark with `node scripts/icons.ts` ([resvg](https://github.com/linebender/resvg)
  renders them).
- `public/og.png` is the last moment of an ident, captured from the dev server with `node scripts/og.ts`.

## Licence

The code is MIT ([`LICENSE`](LICENSE)). The vvhybe name and mark, the cartoons, and the fonts and sounds the
channel uses are not: [`NOTICE`](NOTICE) says whose they are, and under which licence.
