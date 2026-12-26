# The channel's own films

Where the documentary channel's opening, idents and bumpers are drawn and mixed. What comes out of here is served from
[`public/onair/`](../public/onair/) and played by [`src/documentary/spots/`](../src/documentary/spots/); why they are as
they are is in [the design](../docs/superpowers/specs/2026-12-25-on-air-package-design.md).

- `film.js` says what happens in each film and when; `opening.js`, `ident.js` and `bumper.js` lay it out in a room
  (`world.js`, `parts.js`) whose every plate has the mark's shape (`shape.js`, `mark.js`).
- `score.json` says what is heard and when: every recording, where in it a cue begins, how loud it is.

## Making them again

It takes a machine with a graphics card, Chrome, ffmpeg, and Python with numpy.

```sh
pnpm dev                                                   # the page they are drawn on
node onair/render.mjs /tmp/films opening desert            # about ten frames a second
python3 -I onair/mix.py /tmp/mixes opening desert          # prints how loud each part of it is
onair/finish.sh /tmp/films /tmp/mixes public/onair opening desert
```

`node onair/render.mjs /tmp/films desert@5.2` draws one moment of a film, to look at. A change of length goes into
`SPOT_S` too (`src/documentary/spots/spots.ts`; its test compares the two).

Two stills for the channel itself come from the same films: the mark as a lens, its upper bowl cut open, and the room the
plates of a break stand in.

```sh
node onair/render.mjs /tmp/films enter@6.1 opening@21.5
python3 onair/lens.py /tmp/films/enter-6.1.jpg public/lens/mark.webp    # needs numpy and Pillow; says where the bowl is
python3 onair/room.py /tmp/films/opening-21.5.jpg public/lens/room.webp
```

`finish.sh` writes each film twice: whole, and in `public/onair/light/` at 30 frames a second and H.264's level 4.0, for a
television that is drawn for lightly. Samsung promises level 4.1 on its sets of 2018, the family's among them.

## What they are made from

`onair/material/` is not in the repository: it holds other people's footage and recordings, whose sources and licences
are in [`NOTICE`](../NOTICE).

| Folder | Files |
| --- | --- |
| `clips/` | `camels.mp4`, `ruin.mp4`, `telescope.mp4`, `clay.mp4`, `earth.mp4`: each 1920×1080, cut to the seconds used |
| `sounds/` | the recordings named in `score.json` |
| `voice/` | the narrator's lines, one file each |
