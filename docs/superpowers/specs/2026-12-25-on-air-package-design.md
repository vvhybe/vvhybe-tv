# The documentary channel's opening, idents and bumpers: design

Status: 2026-12-25. The owner saw all seven films in a mockup, approved them, asked for the music to be louder without
burying the effects, and asked for the work to be finished. It replaces the opening of
[the channel's design](2026-12-24-documentary-channel-design.md).

## What it is

Seven short films of the channel's own, in one idea: **the mark is a lens**.

| Film | Length | What happens | When it airs |
| --- | --- | --- | --- |
| opening | 26.8 s | five places come together in depth out of pieces cut to the mark's shape; the mark lands in metal | before the first film of each part of the day |
| four idents: desert, ruin, sky, earth | 10.4 s | the mark stands inside a real place | in the middle of a break of 150 s or more, at the place the next film belongs to |
| leave | 8.2 s | through the mark, out of one world; «بعد قليل» | as a film ends |
| enter | 8.2 s | through the mark, into the next; «والآن» | as any other film begins |

The promise, said and written: «العالم كلّه… بلغتك».

## Why

The old opening was of eyes, which the owner found creepy; and three things were missing: the places made no sound, all
of it lay on one plane, and nothing said what this channel is for. Its viewers are parents and grandparents who
want the world told in Arabic.

## Sound

One signature: the reveal the owner chose, and one note of an oud ringing out of it, the same in every film. Every place
is heard before it is seen. The music (the opening's and the bumpers') is there from the first second, steps back 3 dB under the voice and
never under an effect. All seven are mastered to -14 LUFS with peaks under -1.5 dB, as loud as the trailers beside them.

## Approaches

1. **Drawn once, served as video (chosen).** Every television shows the same picture, the weakest included: decoding a
   film is what a television is best at. A change means drawing it again.
2. Drawn live in WebGL, as the trailers are. Nothing to download, but the family's television of 2018 would show it
   flat, without the depth that is the point of it.
3. Live on strong machines, video on weak ones: two of everything to keep alike.

## How it is built

- `onair/` draws and mixes the films (its README says how). The recordings and the footage are not in the repository.
- `public/onair/` is what is served: each film (H.264, 1080p60) and a still that stands for it where it can't play. In
  `light/`, the same films at 30 frames a second and level 4.0, for a television drawn for lightly: Samsung promises
  level 4.1, no more, on its sets of 2018. One that is refused is asked for once more, in case the television has not
  let go of the last film yet.
- `src/documentary/spots/` plays them on the channel's clock. They are fetched ahead, a television switched on in the
  middle of one joins it there, and one that falls behind goes to where the clock is.
- The running order marks the first film of each part of the day (`opens`), so every television agrees on which film
  gets the opening.
- The studio plays each of the seven on request.

## Since then

The eyes left the rest of the channel too, on 2026-12-26: see "The mark in the eye's place" in
[the channel's design](2026-12-24-documentary-channel-design.md).

## Not known yet

Whether the family's television of 2018 plays the light films as it should: nobody has seen it yet. If one does not
start within a second and a half, its still is shown until it does.
