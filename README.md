# vvhybe, the channel

A children's television channel in Arabic, for the web browser of a smart TV: cartoons from their rights holders'
official YouTube channels, in YouTube's own player, on one clock. Nobody picks: switch it on and you join whatever
is on, at the second it has reached.

The design is in [`docs/superpowers/specs/2026-12-14-the-channel-design.md`](docs/superpowers/specs/2026-12-14-the-channel-design.md),
and [`mockup/`](mockup/) is where it was found.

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

- **YouTube's rules.** The cartoons play in YouTube's own IFrame player, in privacy-enhanced mode
  (`youtube-nocookie.com`), from their rights holders' official channels. Nothing is ever drawn over the player: it
  only changes size and place, is never smaller than 200×200, and plays only while it can be seen.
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
