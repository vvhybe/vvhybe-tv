# vvhybe, the documentary channel: design

Status: 2026-12-24. The owner approved the look, the two tones, the narrators, the typeface and the on-air reminder in
the mockup, chose how to build it (one address that opens on a choice of channel) and asked for the work to start. This
is the record the build follows.

Since 2026-12-25 the opening is another one, with idents and bumpers beside it:
[their design](2026-12-25-on-air-package-design.md).

The mockup it was found in is not in the repository: it carries pictures and takes the channel does not use.

## What it is

`tv.vvhybe.app` becomes a television with two channels. Opening it asks one thing: children, or documentaries. The
children's channel is the one that is live today, unchanged. The second plays documentaries, voiced in Arabic, from
their makers' official YouTube channels, on the same server clock: whoever opens it joins the film that is on, at the
second it has reached.

## Who it is for

Grown-ups at home, parents and grandparents first, on the family's television with its remote. Some of them don't
read, so the voice carries everything: only films spoken in Arabic air, the trailers have a narrator, and captions are
the last resort.

## Goals

- **One question at the door.** Two choices, reached with the arrows and OK, a mouse or a finger. Each shows what is on
  now. The key that chooses is also the one that lets the sound start and the screen fill.
- **A channel, not a library.** No list, no search. One running order, the same on every television.
- **Its own dress.** Cinema and suspense: the mark as a window onto the film, a metal title, a narrator. Nothing of
  the children's channel but the mark in the corner and the clock.
- **Two tones.** Hard for history, war and crime; quiet for the living world. A science film takes whichever suits it.
- **The film is left alone.** On air there is the mark. The film's name comes out of it a moment after each break and
  about every ten minutes, stays some seconds and goes.
- **Decent for the whole family.** No sexual content: titles, descriptions and the film's own preview frames are looked
  through before it enters the list. Crime starts only from 22:00 to 04:00.

## Non-goals

Choosing a film, accounts, history, recommendations, downloads. English films with captions. The children's channel's
behaviour, look or schedule.

## What makes it a failure

A weak television that stutters through a trailer; a trailer that promises a film which then isn't on at that hour; a
grandparent who can't get past the door; an unsuitable scene.

## Approaches

1. **One site, a door in front, shared engine (chosen by the owner).** One address to remember. The channels share the
   clock, the player, the stage and the mark, and each loads its own code only when chosen. The children's channel gains
   one key press before it.
2. A second site with its own address on the same engine: the children's channel stays one step away, but a family has
   two addresses to keep.
3. A separate project: free of the first one, and every fix made twice.

## How it is built

**Addresses.** `/` is the door, `/kids` and `/documentary` are the channels, each its own page for a direct visit and
for sharing, all running the same script so that going from the door to a channel stays in one document (the browser
then keeps the key press that allows sound). Back leaves a channel for the door, and the door for wherever the visitor
came from.

**The running order** (`src/documentary/schedule`). A day starts at 06:00. Its parts name subjects: the living world in
the morning, science, the ancient world, Morocco and the world, history in the evening, crime late. Each part takes two
or three subjects in turn, shared out so that no film comes back much more often than another. It runs on from its first
day, film after film: at each film's end the hour says which subject is next, and the subject's films take turns.
A film starts on the next five minutes that leave at least 100 seconds after the one before it, so the hours announced
are round ones. All of it is worked out from the list and the clock, so every television agrees and nothing is stored.

**A film's hour.** The film from its first frame to its end, never interrupted, then a break of 100 seconds to six and a
half minutes. An advertisement of YouTube's pushes the film's end back and shortens the break, never the film; the next
film's hour is kept to the second.

**A break** (`src/documentary/break`) is trailers, each followed by what is next and what follows, told in plates;
then the channel's opening, which ends as the film begins. The next film's own trailer comes first if it has one; the
others take turns by the hour. Crime is told of from 20:00 to 04:00 only. A television switched on in the middle joins
the same break.

**A trailer** is data: the film, its tone, the seconds of its shots, its lines, its title and what that is made of. Two
cuts, hard and quiet, play that data; each is a pure function of its own clock, so any moment can be drawn and tested
alone. The shots are the film itself, played without sound by a few YouTube players that take turns, each sent ahead to
its next shot; where one is not there in time the film's still stands in.

**The narrator** says every name and every hour, for whoever does not read. The hours are put together from clips (the
part of the day, the hour, the minutes) out of the running order, so a trailer never promises an hour the film is not on
at. The warm voice tells of the living world, of places and of science; the dark one of the past and of crime, and
every hard trailer. He also names each channel when a remote looks at it on the door, and a film to whoever joins it in
its middle, once there is sound; a film whose break has just told of it is not named again.

**Weak televisions.** Three levels, as on the children's channel, measured while it plays: everything; everything at
fewer pixels and with fewer films at once; or the same cuts drawn flat, from the films' stills,
with no player but the film's own.
A browser of before 2021 (Chromium under 76; the family's set is of 2018) is drawn flat from the first: trying more would
hold it up. Drawn flat, a thing that moves is painted once and then only moved: no filter over the pictures, no blur, the
next stills ready before their cut, the film left where it is. A test counts what is painted in every kind of moment.

**What a break may cost.** Measured on 2026-12-26 in Firefox and Chrome at 1920×1080, on a PC with Intel graphics and films
running in a trailer: 21 frames a second in the quick cuts, and visible hitches. Three rules came of it. A film is graded by a
colour laid over it by the canvas that is already there, never by a filter of the style sheet, which has the browser draw
the whole screen twice. A canvas is no larger than what is drawn on it: a name in metal has a band of the screen
(`title/band.ts`), and the light, which is soft, a small canvas stretched. And three films run at once, not five; only the
hard trailer's shots under half a second go to stills for it. The same trailer then keeps to 60.

**The mark in the eye's place.** The first design opened every film through a photographed eye. The owner had it taken out of
the opening on 2026-12-25 and of all the rest on 2026-12-26 ("no good and creepy"), the animals' with it. What stands there
now is the mark's own shape, as in the opening. The plate, the frame of its two bowls, holds the film that is told of
between two trailers and, on its left, the one that comes after (`plate/`, `cut/between.ts`), in a dark room with the
opening's places far behind. The lens, the mark in silver with its upper bowl cut open, waits for a film, and is the way
into it (`lens/`). The trailers have no device at all: only the film. The seconds picked for each are the same; what the eye
filled is filled by the film's `glimpse` and by its shortest shots, seen a first time in the dark.

**The studio** (`src/studio`, at `/studio/`). The maker's own page: what both channels show this second, how far it has got and what
follows; and the documentary channel's moments, twelve kinds and every trailer, for whoever does not want to wait an hour
for a break. It holds no copy of any of them: it looks through the running order still to come for where each is aired, and
runs the channel itself on a clock that stands there, under a cover for the eight seconds its films take to load. So what
it shows is what is aired. It only shows: what the channels air is in the code, and changes only when a new version is
published.

**Its login** (`server/studio`, `functions/studio`). One name and one password, kept as secrets in Cloudflare's settings
(`STUDIO_USER`, `STUDIO_PASSWORD`) and nowhere else. With none set, or a password under 16 letters, the studio is closed to
everybody. A session is a signed note of when it ends (12 hours), in a cookie no script can read; the key is made from the
login, so a new password ends every session. Turnstile, Cloudflare's own test of whether it is a person, comes before the
password: the function asks Cloudflare what each token is worth, and takes only one made on this page of this host, so a
program never learns whether a password was right. Its two keys are kept with the login (`TURNSTILE_SITEKEY`,
`TURNSTILE_SECRET`), and without them the studio is closed too. Five wrong guesses rest an address for a quarter of an hour. It answers to
`tv.vvhybe.app` only, not to Cloudflare's copies of each version.

Its files are packed into the function that guards them (`scripts/pack-studio.ts`), not put among the public ones. Measured in
Cloudflare's own engine on 2026-12-26: an address such as `/%73tudio/…` goes round a function to the public files. There is
nothing of the studio there to find, and `tests/e2e/published.spec.ts` keeps it so.

**What can't play here.** A film refused by YouTube on this television gives its time to another of its subject. The
weekly check (`pnpm schedule`) asks YouTube after every film, and fails when one is gone or closed to other sites.

**Stills and people.** A trailer about a criminal never falls back on YouTube's frames of whoever is interviewed: under
its words they would be taken for him. It names the film's own poster instead (`stills`). The same goes for any
film whose three frames are only people talking, or show a kill. A poster has the film's name lettered on it, so it goes
dark where the trailer's first line and its name stand over it.

**Dubbed channels, not aired yet.** Yarnhub, Veritasium, Dr Insanity and BBC Earth give some films an Arabic voice as a
second sound track. YouTube's player has no documented way to choose it, and whether it chooses by itself can only be
heard: `mockup/dubbed.html`, opened with `pnpm dev` at `/mockup/dubbed.html`, plays one of each and asks.

## Rights

Films are played by YouTube's own player from their makers' channels, and each is credited. The photographs are under
Unsplash's licence. The music is the owner's choice: "Avalanche" by ArcticFoxMusic for the hard trailers, free with credit, and
"The Great Sea" by Scott Buckley, CC BY 4.0, for the quiet ones and between them. All are credited on the about page.
Alexandria is under the Open Font License. The narrators are designed voices; no real person's voice is copied.
