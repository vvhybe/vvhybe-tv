# vvhybe, the channel

Television in Arabic, for the web browser of a smart TV. It opens on a door with two channels behind it: cartoons for
children, and documentaries for grown-ups, both from their rights holders' official YouTube channels, in YouTube's own
player, on one clock. Past the door nobody picks: you join whatever is on, at the second it has reached.

The designs are in [`docs/superpowers/specs/`](docs/superpowers/specs/)
([the children's channel](docs/superpowers/specs/2026-12-14-the-channel-design.md),
[the documentary channel](docs/superpowers/specs/2026-12-24-documentary-channel-design.md)), and
[`mockup/`](mockup/) is where they were found.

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

## The documentary channel

For the parents and the grandparents, some of whom don't read: every film is spoken in Arabic, and so is everything
around it. Between two films a narrator says what is coming and at what hour, over trailers cut live from the films
themselves: a few YouTube players take turns, each sent ahead to its next shot, so nothing is copied. The films are in
[`src/documentary/content/films.ts`](src/documentary/content/films.ts), each looked through before it went in; the
running order is worked out from them and the clock, so there is no week to write. Crime waits for the night.

A television too weak for it gets the same cuts drawn flat, from stills. `pnpm schedule` asks YouTube after every film,
as it checks the children's week.

## Run it

```sh
pnpm install
pnpm dev
```

The door answers at [localhost:5173](http://localhost:5173), the channels at `/kids/` and `/documentary/`, and the about
page (privacy and credits) at [`/about/`](http://localhost:5173/about/). Hours are in Morocco's time; the children's
channel sleeps outside them, the documentaries don't. 

`/studio/` is the maker's own page, behind a login: what both channels show this second, and every moment of the documentary
channel, played on request. Three secrets in Cloudflare's settings open it: `STUDIO_USER`, `STUDIO_PASSWORD` (16 letters or more), and
`TURNSTILE_SECRET`, of the Turnstile widget whose sitekey is in `functions/studio`. Until all three are set, and a version has
been published since, it is closed to everybody. Every secret and where it is read is in [`.env.example`](.env.example). `pnpm studio` opens it on this
machine alone, at [localhost:4186/studio/](http://localhost:4186/studio/), without one.

```sh
pnpm check       # lint, types, formatting
pnpm test        # unit tests, then the end-to-end tests against the build
pnpm schedule    # checks src/content/schedule.ts
```

In development, `/?scene=onair|next|credits|signal|off|asleep|ident@drop` shows one scene, `/?break` the break and
`/?stage` the 3D stage; `&tier=flat` draws them without WebGL. `/documentary/?at=2026-12-24T22:15:29` puts the
documentary channel at any moment, `&hold` keeps it there, and `&quality=0.5` draws it at that size on a machine that is
too slow. None of these is in the build.

## The music

The children's break's music, Aylex's "Fun is Fun", is not in this repository: its licence doesn't allow passing the file on.
Put it at `public/music/break.mp3` (git-ignored) to hear the break with it; without it the break plays its sound
effects alone. A build made with the file in place carries it in `dist/`, so don't deploy that build until the
licence is settled.

## What it keeps

- **Official sources.** The cartoons play in YouTube's own IFrame player, in privacy-enhanced mode
  (`youtube-nocookie.com`), from their rights holders' official channels, checked one by one.
- **Old TVs.** One build serves every browser, down to a 2018 smart TV's (Chromium 56): old JavaScript with its
  polyfills, and Tailwind's layers flattened (see `vite.config.ts`). `/check/` shows what a TV's browser can do,
  YouTube's player included.
- **Privacy.** No analytics, no cookies, and no third party but YouTube; all it keeps in the browser is how much 3D the
  television can draw; fonts, scripts, the
  mark and the sounds are served from the channel itself. `public/_headers` sets a content security policy that
  allows nothing else.
- **One clock.** Channel time comes from the server (`functions/api/time.ts`), so every TV shows the same second.

## Assets

- `public/mark.bin`, the 3D mark, is built from `src/mark/mark.ts` before every dev and build run.
- The icons are drawn from the same mark with `node scripts/icons.ts` ([resvg](https://github.com/linebender/resvg)
  renders them).
- `public/onair/`, the documentary channel's opening, idents and bumpers, are drawn and mixed in [`onair/`](onair/).
- `public/og.png` and `public/og-documentary.jpg` are moments of the two channels' idents, taken with
  `node scripts/og.ts` (the first from the dev server, the second from the film itself, with ffmpeg).

## Licence

The code is MIT ([`LICENSE`](LICENSE)). The vvhybe name and mark, the cartoons, and the fonts and sounds the
channel uses are not: [`NOTICE`](NOTICE) says whose they are, and under which licence.
