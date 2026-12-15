# vvhybe, the channel: design

Status: brought up to date on 2026-12-15 with the mockup the owner signed off ("I get what I want, time to start
the real work"). Waiting for his approval of this document; the plan follows it.

Mockup: [`mockup/index.html`](../../../mockup/index.html), the reference for the build, which ends there. Serve it over
http (`python3 -m http.server` in `mockup/`): opened from disk, YouTube refuses to play (error 153, since a file sends
no referrer), and each picture flips through YouTube's three stills of its five seconds instead, silent. Keys 1 to 6
jump to a scene, Space runs the channel, I replays an ident, F switches the Arabic face; the first key also switches
the sound on. In the console, `vvSeek("break", 14.8)` holds the break at 14.8 s, `vvSeek()` lets it run, `vvBreak`
holds the break's timings, and `vvClipLog` lists the clip player's states. The Aref Ruqaa face stands in for the
owner's handwriting until it is traced (see Open 4). Everything else on screen and in the speakers is what this
document describes.

## What it is

vvhybe is a children's television channel in Arabic, for the web browser of a smart TV, at `tv.vvhybe.app`. It plays
cartoons from their rights holders' official YouTube channels, in YouTube's own player, on a clock. As on broadcast
television, nobody picks: a child who switches it on joins whatever is on, at the second it has reached.

Around and between the shows, the channel has an identity built from the owner's own material:
- his YB mark in silver 3D (vvhybe.com's hero models it the same way), and its corners, which frame every show in
  the break as they frame his own photos and video;
- a floor of zeros and ones, from his line "i write scripts to draw zer0s and 0n1s";
- his blue ballpoint ink.

## Why

Families want the cartoons they grew up on (Spacetoon, MBC3, Cartoon Network in Arabic) without sitting beside a
child on YouTube, where every video ends in a wall of recommendations. A channel answers that: there is no feed and
no choice to make, only a show, a break and the next show.

It succeeds when a parent switches it on and walks away, and the child spends the afternoon on clean, official
cartoons. It must feel like television, not like an app.

## Who it is for

Children of 3 to 10, at home, on the family TV, about three metres away, with the TV's remote. Most can't read yet,
so pictures carry the meaning and words are few and big. The parents are the ones who put it on.

## Goals

- **A linear channel on one clock.** One schedule, in one channel time: Moroccan clocks, which are GMT+0 all year
  (the owner's call, 2026-12-14). The time comes from the server, never from the TV, whose clock can't be trusted.
  Every TV shows the same moment of the same show.
- **Curated official shows.** The owner picks them episode by episode, and only from the rights holder's verified
  YouTube channel.
- **A real channel identity.** The band, the break, the last minute, the end credits, the idents and the signal, as
  in the mockup and as below.
- **Proper Arabic.** Every word is grammatical and idiomatic Arabic, never a literal translation from English.
- **Smooth on a smart TV.** It runs smoothly in a smart TV's browser at 1920×1080.
- **Every show known by its face.** Each show has a face: its official picture, whole, with its name written beside
  it in the owner's ballpoint, and a few seconds of its own that give nothing of the story away (the owner,
  2026-12-14). These replace the frames from inside episodes, which could spoil them.
- **Original.** Inspired by other channels, never copying one: a reference gives a quality, never a device (the
  owner, 2026-12-14; see "Authenticity").

## Non-goals

- Picking a show, video on demand, search, accounts, favourites or profiles.
- An admin interface. The schedule is a file in this repository.
- Hosting, downloading or restreaming video. Blocking or skipping ads.
- A phone layout. A phone shows the same 16:9 television, scaled down, within YouTube's minimum size (see "Small
  screens").
- Any language but Arabic on screen.

## Anti-goals

Each of these would make it a failure even if everything worked:

- Anything drawn over YouTube's player, its black bars included, or a player playing while hidden.
- Schedules a child can't read, such as a grid of days and times. The mockup tried one, and the owner rejected it.
- Unofficial uploads, or anything political, religious, national or tied to a holiday.
- Arabic translated word for word from English.
- Tracking children: analytics, our own cookies, personalised ads.
- A flat look. The channel's grounds are a real 3D space with depth and light, never a tiled pattern.
- Extra complexity: one idea per moment on screen.

## Constraints

### YouTube

The channel lives or dies by these rules.

- **One player.** It is YouTube's IFrame Player API, one player for the whole channel.
- **Nothing over it.** Nothing is ever drawn over the player, its black bars included. Only its size and place
  change, through `setSize` and its container's position. It is never transformed, clipped, rotated or made
  translucent, and it is never smaller than 200×200 px.
- **Visible to play.** It plays only while visible. A hidden player is paused or only cued, never playing.
- **Rules for apps aimed at children.** The [YouTube API Services Developer Policies](https://developers.google.com/youtube/terms/developer-policies)
  apply:
  - Section III.J, for clients aimed at children: comply with COPPA and the GDPR, notify Google that the client
    is aimed at children, show no personalised or remarketing ads, and offer no write actions.
  - Section III.E.4.j, for embedding videos made for kids: tracking must be off. The player therefore runs in
    privacy-enhanced mode (`youtube-nocookie.com`).
  - Notifying Google is done from the owner's account (see Open 1).
- **Ads.** Ads belong to YouTube and to the rights holder. The channel neither blocks nor covers them.
- **Thumbnails stay whole.** YouTube's [developer policies guide](https://developers.google.com/youtube/terms/developer-policies-guide)
  says a video's thumbnail and title must stay visible and unmodified. A thumbnail is therefore shown whole and
  uncropped, at its own 16:9. Nothing is drawn on it: no words, no star, no white of a screen switching on. The
  channel's words go beside it.

### Smart TVs

- **Browsers.** The targets are the TV browsers built on Chromium: Chrome on Google TV and Android TV, Samsung
  Internet on Tizen, and the webOS browser. The desktop browsers come second.
- **GPUs.** The graphics chips are weak, so the 3D has to hold its frame rate there.
- **The remote.** Arrows, OK and Back.
- **Sound.** Browsers block sound until the viewer presses a key (see "Switching the channel on").
- **Safe area.** Overscan eats the edges, so everything stays 96 px from the stage's edges (5%).

### The brand

- **Colours.** Night #070708 is the ground. Bone #ecebe6 is text. Ink-lit #4a7cff is the blue of his ink on night
  (#1150e3 on light grounds). Dim #9d9c97 is secondary text.
- **What the ink is for.** It has one job: what is live or chosen.
- **What never appears.** No glow, no gradient text, no glass panels.
- **Arabic type.** Baloo Bhaijaan 2: open, round letters, the shapes children learn at school.
  - Reem Kufi was set aside as too stylised for children.
  - Readex Pro drops the dots of a final ي.
- **His hand.** Show names are written in his blue ballpoint, traced from his own writing into SVG strokes in
  writing order, and drawn on stroke by stroke from right to left. Never the show's logo lettering.
- **Latin type and the clock.** Funnel Display and Funnel Sans.
- **Where the fonts come from.** All fonts are served by the channel itself.

### Content

These rules hold for every video:
- It comes from the rights holder's verified YouTube channel.
- It allows embedding and is public, with no age restriction.
- Its uploader has marked it made for kids (my call). On YouTube, that flag is what keeps personalised ads off a
  video, and the channel can't promise that otherwise. Shows whose uploads aren't marked leave the pool.
- Nothing in it is political, religious, national or tied to a holiday.
- Show names are written as the rights holder's channel writes them.

## Approaches considered

1. **The curated door.** A home screen with the handful of shows the owner picks. A child picks one, and it plays
   as a YouTube playlist. It is simple, but it brings back picking and the question of what comes next, and it is an
   app, not a channel. The owner set it aside.
2. **A linear channel on a clock, in YouTube's player.** A schedule and a clock, with the channel's identity
   around the player. It costs curation, and a clock that has to survive ads and errors. The owner chose it on
   2026-12-14.
3. **Restreaming.** Download, re-encode and serve the episodes ourselves. That is the only way to draw on the
   picture, but there are no rights for it, and it breaks YouTube's terms. Ruled out.

The break went through six looks in the mockup:
- A week's grid on paper. The owner rejected it: a child can't read it, and it was still flat.
- Grey televisions standing on the 3D floor, built after a study of how MBC3, Cartoon Network Arabic, Spacetoon and
  Nickelodeon run their breaks and show their programmes. The owner found them generic.
- The neighbourhood, a night street where every screen is a window. The owner turned it down as not simple enough:
  he was aiming for something simple, like Cartoon Network.
- A light page with flying slats, boxes of words and a checker of his zeros and ones between the beats: Cartoon
  Network Arabic's "Check It" breaks, redrawn in his material. The owner turned it down as a copy (2026-12-14): he
  wants originals, inspired by others, never copying them.
- The One taps the Zero: a gag with two actors, a silver 1 knocking each show out of a silver 0, built from his
  tagline. The owner replaced the digits the same day with his own mark: its corners already frame and clip his
  photos and his video.
- **His mark opens round each show**, described below. Built on 2026-12-15, re-timed the same day to the music he
  brought, and signed off: "I get what I want". A second idea, "four strokes, four shows", is kept for an ident (see
  "Authenticity").

What the four channels share, and this design learns from (qualities, not devices):
- The logo acts as a character.
- One idea per moment: one show, or three at most.
- The shows' own pictures, real and recognisable.
- A 3D place with a camera that never stops.
- The week told as one show's days and hour ("من الاثنين إلى الجمعة"), never as a grid.
- Short bumpers out and back in («سنعود بعد قليل», «عدنا»).

## The design

### The screen

The stage is 1920×1080 and scales to fit the window. Two pieces sit on it.

**The band** is a strip 84 px tall across the top, between the side margins, above the picture and never on it.
- On the left sit the bug, the live dot, then the show's name (38 px) over its line (19 px). The line reads
  «الحلقة الأولى، من قناة سبيستون على يوتيوب».
- The bug is the mark in 3D, 64×84 px. It turns slowly, and a sheen crosses it every 9 s.
- The live dot is ink-lit and breathes.
- On the right sit the day and the clock, in the channel's time.
- The band is hidden during the break and the idents.

**The player** sits at (96, 84), 1728×972, which is 90% of the screen, under the band. This is its on-air place.

### The schedule and the clock

The schedule is a file in this repository, written by hand and checked by a script (see "Checking the schedule").
It holds three things.

**Shows.** Each show has:
- its name, as its channel writes it;
- an optional short name, used under small pictures («غامبول» for «عالم غامبول المدهش الغريب»);
- the name of the channel it comes from, used in the band's line;
- its episodes in order.

Each episode is `{ video, label, start, end, break?, credits? }`, with times in seconds into the YouTube video.
- `label` is written by hand, as the band and the end credits show it: «الحلقة الأولى», «الحلقتان الأولى والثانية»,
  or a title such as «المراقبة». Arabic ordinals and duals are never generated (my call).
- One upload can give several episodes as cuts. Woody Woodpecker's uploads, for example, are 35 to 56-minute
  compilations.
- `break` is where the break falls. By default it is the middle of the episode. Episodes under 8 minutes have no
  break.
- `credits` is where the end credits start. By default it is 40 s before the end.

Each show also has its face. A face is a pair, never a composite: YouTube's picture, whole and untouched, and the
show's name written beside it in his hand. Official thumbnails vary too much to carry a name of their own (some
print the show's logo, some nothing, some «شارة البداية» or «الحلقة الأولى»), so the name is always his.
- **`poster`** is a video whose official thumbnail is a clean picture of the show: its heroes, its world, at most its
  channel's badge or the show's own logo, and no words that would lie on air. In order of preference:
  1. A thumbnail that prints neither «شارة» nor «الحلقة» nor an episode number: a trailer, a "watch now" or a
     collection upload from the show's own channel.
  2. One of the three stills YouTube takes from the opening-theme upload (`maxres1.jpg` to `maxres3.jpg`): frames of
     the theme, with no caption and no story. The owner picks the one where the hero's face is clearest. Before
     building, check which sizes exist for each video, and that the policy's "thumbnail" covers these stills.
  3. Failing both, the theme's thumbnail as it is, accepted by the owner.
  The picture comes from the channel the show is credited to, so its badge matches «من …» beside it (the owner's
  call, 2026-12-14). The mockup's picks, all public, embeddable, age 0, from verified channels:

  | Show | Video | Channel |
  | --- | --- | --- |
  | «سالي» | `R1Gaczzk4os` | Spacetoon go |
  | «دروب ريمي» | `MqGde9t_yWY` | Spacetoon |
  | «كاليميرو» | `mbXF8fw3FgM` | Spacetoon go |
  | «أبطال الديجيتال» | `mwspqsmeZ_Q` | Spacetoon |
  | «عالم غامبول المدهش الغريب» | `zSqu7gSqFV4` | its Cartoon Network Arabic channel (a picture of the original series, «عالم غامبول المدهش»: to replace with one of the new series) |
  | «وودي نقار الخشب» | `DXlhKB7BrEc` | its official Arabic channel |

- **`clip`** is `{ video, start }`: the five seconds the child will recognise, with nothing of the story in them,
  played with their own sound in every break that shows the show. It is a cut of the opening theme, otherwise the
  show's official trailer or the first episode's opening, from the show's own channel; the theme's upload may print
  «شارة» on its thumbnail, which is never shown, since only the video plays. The seconds are picked by looking at the
  video's frames, never from YouTube's "most replayed" curve: its peaks fell mid-song, on uploads' subscribe slates,
  and, for Woody Woodpecker, on a compilation with English credits (the owner: "wrongly put", 2026-12-15). He confirms
  them by ear.

  | Show | Video | From | What the five seconds show |
  | --- | --- | --- | --- |
  | «سالي» | `vdXCiJf566s`, the opening (Spacetoon go) | 0.5 s | its title card, «سالي» in the snow |
  | «دروب ريمي» | `8yHf-RIEiOU`, the opening (Spacetoon) | 0 s | the opening's first seconds (it has no title card) |
  | «كاليميرو» | `5bkTb_Xvrcw`, the opening (Spacetoon) | 12 s | the shell cracks, his eyes, the logo, after the upload's own slate |
  | «أبطال الديجيتال» | `-DH8UAlS5io`, the opening (Spacetoon) | 87.6 s | the chorus sings «أبطال الديجيتال»; a lyric video, so one still picture: the classic series has no animated official opening, and the animated uploads are the 2020 remake |
  | «عالم غامبول المدهش الغريب» | `352q7xLNc-4`, an episode (its channel) | 10.2 s | the opening up to its title card, before the credits |
  | «وودي نقار الخشب» | `vPODx8RXEHg`, one episode (its channel) | 14.7 s | the series' WOODY WOODPECKER title card |
- **The name, in his hand:** one traced drawing per show (see "The brand" and Open 4), spelled as the rights holder's
  channel spells it.

**Hours on air.** The channel keeps set hours (the owner's call). It is on from 08:00 to 23:00 every day (his call
on 2026-12-15; the first draft was 16:00 to 20:00, plus 09:00 to 12:00 at weekends). The day repeats one four-hour
block from 08:00, 12:00 and 16:00, and a three-hour version of it from 20:00. Outside those hours it sleeps:
- the mark lies down on a nearly black, still floor;
- «نلتقي غدًا، الساعة 08:00» shows the next opening hour;
- nothing moves but a slow breath of light, which is calm for a child up at night and safe for OLED screens.

**The week.** One week is written once and repeats every week (the owner's call). Its slots are
`{ day, time, show }`. A slot plays the show's next episode, and
every TV works it out the same way.
- Each show has an anchor, `from: { date, episode }`. Its nth airing on or after that date plays episode
  `from.episode + n`, so a series moves on day after day.
- When the episodes run out, the show starts again from the first, as reruns (my call). The check warns four weeks
  before a show runs out.
- Whoever changes a show's slots also moves its anchor to the date of the change and the episode due next. The
  count then never jumps or repeats.

**Promos.** One promo plays per break, in turn. A promo for a show the break already names as «التالي» or «لاحقًا»
is skipped for the next one, so no show is heard twice in a break. Each promo is `{ show, kick, days, at, star? }`,
written by hand because Arabic day ranges don't generate well. Two examples:
- «مسلسل الأسبوع» / «أبطال الديجيتال» / «كل يوم من الاثنين إلى الجمعة» / «الساعة 18:10», starred.
- «موعدكم مع» / «وودي نقار الخشب» / «كل سبت وأحد» / «الساعة 10:00».

**How long a slot lasts.** A slot's length is its episode's cut, plus the break (46.08 s) if it has one, plus an
ident (about 6.5 s), plus the signal (2.7 s).
- A slot must end before the next one starts, and the check fails otherwise.
- A gap before the next slot is filled with the break's floor: the mark opened round the next show's picture under
  «التالي», with its time (my call).

**The clock.** The channel asks its own server for the time when it starts, again every few minutes, and after
every network drop. It never trusts the TV's clock (the owner's call).
- The channel's time is Moroccan clocks: GMT+0 all year, with no summer time and no change for Ramadan. Morocco
  returned to GMT for good at 02:00 on 20 September 2026, by a decree of 25 June 2026, ending the GMT+1 it had kept
  since 2018.
- The server sends UTC and the channel's offset, which is 0. The channel adds the offset itself and never asks the
  TV's time-zone data: a TV's `Africa/Casablanca` may still carry the old GMT+1 rules, and some sets never update
  them.
- If Morocco's clocks ever change again, only the server's offset changes, and no TV needs an update.

From that time, the channel works out which slot is on and where in it the second falls. Days, «اليوم» and «غدًا», and every hour on screen
follow the channel's time. A TV
switched on in the middle of a break joins the break at that second, and the same goes for an ident or a signal.

Which ident plays is chosen from the slot, through a seed, so every TV shows the same one, never the same one twice
running (my call).

### The running order of a slot

1. **The signal (2.7 s).** The episode loads at the clock's second, cued, not playing. The player is hidden, and
   static fills its place with a bright band rolling through it. The picture appears once it plays.
2. **On air.** The episode plays.
3. **The break.** It comes once, at the episode's break point. See below.
4. **On air again.**
5. **The last minute.** The band's name becomes «التالي: [next show]», with the next show's picture (128×72) beside
   it and «الساعة [time]» under it. The band keeps its type, for the parents (my call). Along the band's foot, a strip
   of zeros turns into ones, from right to left, as the minute runs out.
6. **The end credits.** At the episode's credits point, the player shrinks to 896×504 on the left and keeps
   playing. On the right appear:
   - «التالي» in ink-lit;
   - the next show's picture (480×270);
   - its name in his hand, its episode and its time;
   - smaller, the two shows after it.
7. **The ident (about 6.5 s).** It fills the screen. The player is hidden, and the next episode is cued.

### The break (46.08 s)

The break is his mark at work. The mark's two bowls make four corners, square on the left and cut on the right. In
his own reel those corners frame each photo and video, then close into the mark (the owner's call, 2026-12-14, in
place of the One and the Zero). Here the silver mark stands on the floor between the shows. For each show it opens:
its corners go out to frame the show's picture, and once the show has been seen and heard, it folds back into the
mark.

Each show is seen first, then heard: its picture, its name in his hand, then five seconds of the show itself, its
opening with its own sound, in the picture's place (the owner, 2026-12-14: "show Conan's thumbnail, play 5 s of the
trailer or an episode or the opening, with its sound"). Light music plays under it all and dips under each show.

The break is sixteen bars of its music. "Fun is Fun" runs at 83.33 beats a minute: a beat is 0.72 s, a bar 2.88 s,
and the break 46.08 s. Every move lands on the track: the mark's first landing on the second bar's downbeat, each show
on a downbeat three bars apart, the music's first rise on «التالي» and its second on «عدنا» (see "The sound of the
break"). The player pauses at the break's first frame. While visible it changes only size and place, and it stays
hidden while paused for the rest of the break. The times below are in seconds from the break's start, as the mockup
runs them.

**The mark.**
- **Standing.** It is the silver mark of the idents, a little bigger, standing on the floor facing the camera and
  swaying a few degrees from side to side. Each time it closes it drops onto the floor and squashes a little as it
  lands. A soft dark shadow keeps it on the floor rather than floating over it.
- **As lines.** When it opens or closes, it is drawn as his ink, in six pieces:
  - the four corners, from the two bowls: top left and bottom left square, top right and bottom right cut;
  - the middle: the Y, the slash and the stem.
  The lines are 5 px wide. They are ink-lit near the mark and turn bone as they reach the frame.
- **Never a character.** No face, no voice, no story. It stands, opens and closes, and that is all.

**Closing (1.05 s), as his reel closes:**
1. The picture goes. White fills the frame, the screen it was, and closes to a line across its middle (0 to 0.15).
2. The line draws in to the Y's point, a ⌄ (0.15 to 0.3).
3. The corners come back from the frame to their places in the mark, and the Y, the slash and the stem grow back out
   of the point (0.3 to 0.75).
4. The lines thicken into the mark's own ink (0.75 to 0.9). The silver mark takes their place exactly where they
   stand, and the ink fades off it (0.9 to 1.05).

**Opening (0.95 s), the same in reverse:**
1. The silver gives way to its ink at once, and the ink thins to lines (0 to 0.15).
2. The corners go out to the frame (0.15 to 0.6). Meanwhile the middle gathers into the Y's point (0.12 to 0.42), and
   the point travels to the frame's centre (0.3 to 0.6).
3. The point flattens into a line across the frame (0.6 to 0.75), and the line opens into white (0.75 to 0.95).
4. The picture cuts in.

The first close, round the player's small place, runs 1.6 times slower, so the mark lands on the second bar's
downbeat.

**Where the corners stand.** The corners stand outside the picture, 18 px from its edges, with legs of 96 px. They
never cross a picture or the player, because YouTube forbids drawing on either. In his reel the corners clip the
photo itself. Here, only his own material could ever be clipped (his photos, his drawings), never a show's picture or
the player (my call).

**The ground.** His night floor of zeros and ones, as in the idents, with bigger bits so they still read far off.
- When the mark first lands (2.88), the floor goes out: a ring spreading from the mark turns every bit to a dim 0.
- Each opening and each landing sends a ring of light across it.
- At «عدنا» it comes back on, a step further on each beat.
- **The camera** pulls back from the player at the start, makes a slow arc round the mark through the break (about
  4° each way), and comes back in as the show returns.

**The pictures.** Each is the show's face (see "The schedule and the clock"): YouTube's own picture, whole, 16:9,
flat, face on, never turned.
- **One frame for every show:** 960×540, at 120, 130, on the left. The words stand on the right, where an Arabic
  reader starts.
- **In and out:** the picture cuts in once the frame's white is full, and cuts to white as the frame closes. It never
  moves, grows or shrinks.
- **The name:** beside the picture, never on it, his ballpoint writes the show's name from right to left once the
  picture is in.

**The show's five seconds.** Once a show's name is written, its `clip` plays in the picture's exact rectangle: a
second YouTube player, the only one besides the episode's.
- It is one player, moved to each picture's place in turn; only its size and place change. It never plays while
  hidden: while a picture waits, its clip is only cued in the hidden player, and it plays once it shows.
- It plays with its own sound, and the music dips under it. Only one show sounds at a time.
- When the five seconds end, the picture is back, still, until the frame closes.
- Each new video can start with a YouTube ad. If the clip isn't playing within a second and a half, the player hides,
  the picture stays, and the beat carries on. In the mockup, served over http and cued ahead, all twelve clips of
  three runs started within 0.28 to 0.66 s. In the 46.08 s break, two runs, all eight clips played, in the frame's
  exact place (2026-12-15).

**The beats.**

1. **The switch-off and «سنعود بعد قليل» (0 to 5.76).**
   - From 0 to 1.2 the camera pulls back, and the player steps back from its on-air place to 800×450 in the middle of
     the screen as the floor comes up around it. His four corners grow round it (0.2 to 0.8).
   - At 1.44 the player hides on his pen's click, white in its place, and the mark closes round it (1.44 to 3.12).
     The silver mark lands on the second bar's downbeat (2.88), and the floor goes out around it.
   - «سنعود بعد قليل» stands on the right, above the mark, from 2.98 to 5.6.
2. **«التالي» (5.76 to 14.40).**
   - On the third bar's downbeat, with the music's first rise, the mark opens round the frame (5.76 to 6.71), and the
     next show's picture cuts in.
   - On the right: «التالي», the show's name written in his hand (6.81 to 7.71), «الساعة …» and, smaller, «من قناة …
     على يوتيوب».
   - Its five seconds play from 7.76 to 12.76.
   - The frame closes (12.78 to 13.83), and the mark lands at 13.68.
3. **«لاحقًا», twice (14.40 to 23.04, then 23.04 to 31.68).** Two more shows, one at a time, each played like
   «التالي»:
   - The mark opens round the same frame (14.40, then 23.04).
   - On the right: «لاحقًا», the name written (15.45 to 16.35, then 24.09 to 24.99), the time and the channel.
   - Five seconds of the show (16.40 to 21.40, then 25.04 to 30.04).
   - The frame closes (21.42, then 30.06), and the mark lands (22.32, then 30.96).
   «التالي» and the two «لاحقًا» are the next three slots, whatever day they fall on. A slot that isn't today says
   «غدًا، الساعة …» (my call). If fewer than three are left before the channel sleeps, the break shows as many as
   there are.
4. **The promo (31.68 to 40.32).**
   - The mark opens round the week's show (31.68).
   - On the right: the kick, the name written (32.73 to 33.63), its days, its time and its channel.
   - The week's starred show gets his ballpoint star, drawn (33.68 to 34.28) above the frame's top-right corner,
     clear of it and never on the picture.
   - Its five seconds play from 33.68 to 38.68. The music cuts to its middle part under them (34.56).
   - The frame closes (38.70), and the mark lands at 39.60.
5. **«عدنا» (40.32 to 46.08).**
   - On the fifteenth bar's downbeat (40.32), with the music's second rise, the floor comes back on, a step further on
     each beat (40.32, 41.04, 41.76, 42.48). «عدنا» stands above the mark (40.47 to 42.05).
   - At 42.48 the mark opens one last time, round the player's small place in the middle, and its white is the
     screen switching back on.
   - At 43.43 the player shows inside the corners and plays, on his pen's click. With the camera's push it grows to
     its exact on-air place (43.50 to 44.50), and the corners follow it, fading as it arrives (44.50 to 44.90).
   - The floor darkens to night around it (43.78 to 44.58). The music is gone by 43.43; the show's own sound carries
     on to the break's end (46.08).

**What never touches a picture or a player.** At any frame:
- no word, name, the star, «عدنا», his lines or the white overlaps a picture, the clip player or the player;
- his lines never touch a word;
- the pictures never move, grow or shrink; they only cut in and out;
- nothing moves while a name is being written, and two clips never play together.

The mockup checks all of this every 0.05 s of the break, 922 frames with no fault. A run with faults planted on
purpose fails it: corners inside the frame, words moved onto the picture, and a frame opening while a name is being
written. The build's tests check the same (see "Tests").

**The sound of the break.** None of it is composed, synthesised or generated by us: the music and every effect
are recordings from free libraries (the owner, 2026-12-14 and 2026-12-15; see "Authenticity").
- **The music:** Aylex's "Fun is Fun" (the owner's pick, 2026-12-15; its licence is Open 7). The track has three
  quiet bars, rises at 9.115 s into a full section, winds down at 55.2 s into a quiet middle part, and rises again at
  63.835 s. The break plays it in two parts: from 3.355 s, so the first rise lands on «التالي» (5.76); then, at 12 bars
  (34.56), a 20 ms crossfade to 58.075 s, hidden under the promo's five seconds, so the middle part's quiet build
  closes the promo and the second rise lands on «عدنا» (40.32). It fades in over the first second, plays at 0.3,
  dips to 0.06 under each show's five seconds, and fades out from 41.76 to 43.43, before the player is back.
- **The effects**, one recording per role, each cut to one take with its hit at the file's start, the peak at
  −3 dBFS, the metadata removed (`mockup/sfx/`, credited in its `CREDITS.md`):

  | Moment | Sound | File | Level |
  | --- | --- | --- | --- |
  | The screen goes off (1.44) and on again (43.43) | his ballpoint's click: one press and release | `pen-click.wav` (BigSoundBank, CC0) | 0.8 |
  | Each close, and the first round the player | a light whoosh, peaking as the corners gather | `whoosh-close.wav` (Freesound, CC0) | 0.4 |
  | The mark lands (2.88, then 0.9 s into each close) | the slam of a closed book | `book-land.wav` (BigSoundBank, CC0) | 0.7, then 0.6 |
  | Each opening, and the last round the player | paper unfolding, its snap as the line opens into white | `map-open.wav` (Freesound, CC0) | 0.6 |
  | Each name being written | a ballpoint signing | `pen-write.wav` (Freesound, CC0) | 0.45 |
  | The promo's star | butterfly chimes, three strikes | `chimes-star.wav` (BigSoundBank, CC0) | 0.7 |

  The levels were set by measuring each sound against the music at its 0.3, and the owner tunes them by ear. The
  effects never sound over an episode; under a show's five seconds only the write and the star can, at the clip's
  first instant.

### The idents (about 6.5 s)

Three choreographies of the silver mark play on the floor of zeros and ones. Each ends on the word «vvhybe» with the
live dot, and on the sonic logo: a wooden xylophone phrase, "Wood Xylophone Soft Music" from Freesound (CC0,
`xylophone-logo.wav`, at 0.8), whose seventh and last note (1.89 s in) lands on the word. The drop's landings sound the
book's slam, softer at each bounce.

- **Drop.** The mark falls onto the floor and bounces. Each landing ripples the zeros and ones into ones and zeros.
- **Spin.** The mark spins like a coin set going on a table and settles facing you while the floor flips under it.
- **Draw.** His ballpoint draws the mark's four strokes on paper. The paper wipes away, and the ink stands in
  silver and hops onto its floor.

### Switching the channel on

Browsers block sound until the viewer presses a key, so the channel opens switched off.
- The screen shows the dark floor, the mark standing on it, and «اضغط على أي زر لتشغيل القناة».
- The first key press switches it on the way a tube television comes on, a dot, a line, then the white screen, into
  whatever the clock says is on.
- After that, keys do nothing but Back, which leaves. There is nothing to pick (my call).

### Small screens

The player is never under 200×200 real CSS pixels, so the stage's scale decides what plays (my call):
- **At scale 0.45 or more** (a window of 864×486 or more), everything plays as described. The break's small place,
  800×450, sets that floor: at 0.45 it is 360×203 real pixels.
- **Below 0.45, the shrinks become cuts.**
  - The end credits leave the player in its on-air place, and only the band says «التالي».
  - The break's first beat hides the player at once, and the mark closes from its on-air place.
  - The last beat opens the mark round the player's on-air place, and the player shows there.
- **Below 0.21,** where even the on-air player would drop under 200 px, the channel stays switched off and says
  «افتحوا القناة على شاشة أكبر».

The tests measure real CSS pixels, not stage pixels.

### When things go wrong

- **An episode can't play.** It may have been removed, have embedding turned off, or be blocked in the viewer's
  country, which shows as player errors 100, 101 or 150. The signal's static shows for 5 s. Then the break's mark
  holds the next slot's picture framed under «التالي» until that slot starts.
- **Ads delay the episode.** The end credits absorb the delay and are cut short. If the ads outran the credits, the
  episode's end is cut at the clock. The channel never seeks forward inside an episode, because skipping what a
  child is watching is worse than a short ending (my call).
- **The network drops.** The signal's static shows, and the channel rejoins at the clock once the network is back.
- **WebGL is missing or too slow.** The same beats play flat, with the same words, pictures, names and timings, but
  no depth: the mark is a flat silver-grey drawing of itself on a still field of dim zeros, and it opens and closes
  all the same, since its lines are flat already. What counts as too slow is the builder's call.

### The words on screen

| Where | Arabic |
| --- | --- |
| band, line | «الحلقة …، من قناة … على يوتيوب» |
| band, last minute | «التالي: …» and «الساعة …» |
| end credits | «التالي» |
| break, beat 1 | «سنعود بعد قليل» |
| break, beat 2 | «التالي», the name in his hand, «الساعة …», «من قناة … على يوتيوب» |
| break, beat 3 | for each of the two shows in turn: «لاحقًا», the name in his hand, «الساعة …» (or «غدًا، الساعة …») and «من قناة … على يوتيوب» |
| break, beat 4 | the promo's own lines, for example «موعدكم مع», «مسلسل الأسبوع», and the name in his hand |
| break, beat 5 | «عدنا» |
| switched off | «اضغط على أي زر لتشغيل القناة» |
| screen too small | «افتحوا القناة على شاشة أكبر» |
| asleep | «نلتقي غدًا، الساعة …» |
| days | الاثنين، الثلاثاء، الأربعاء، الخميس، الجمعة، السبت، الأحد (الاثنين with a hamzat wasl, never «الإثنين») |

Any new word gets the same care: grammatical and idiomatic. Verbs that refer to a show must agree with its name's
gender, and when that is uncertain the sentence is rephrased around «نحن» («نعود»). One show's name is never
shortened into another show's: «أبطال الكرة» is a different anime from «أبطال الكرة الفرسان».

### The lineup

- **Who chooses.** The owner chooses every show and checks episodes one by one, including the thumbnails YouTube
  shows for them.
  - One Woody Woodpecker upload has a showgirl in a carnival frame.
  - Some Woody titles are an egg hunt (tied to a holiday) or about dating.
- **The starting pool.**
  - The portfolio's `src/content/cartoons.ts`: 58 official cartoons, already checked for embedding, public, age 0.
  - The shows in the mockup.
  - Woody Woodpecker's official Arabic channel (UCne3lo_nGGA0LTiMP9SBHIQ), added by the owner on 2026-12-14. It is
    verified, and every upload checked allows embedding.
- **Out.** Maya the Bee's official Arabic channel can't be used: embedding is off on 28 of the 30 videos checked.

### Checking the schedule

A script checks the schedule before every change, and again weekly. It fails if:
- a video isn't public;
- it doesn't allow embedding;
- it is age-restricted;
- it isn't marked made for kids;
- it is blocked in one of the audience's countries;
- a cut falls outside its video;
- an episode has no label;
- a slot runs into the next one;
- a promo names a show the week doesn't air.

It also warns four weeks before a show runs out of episodes.

It reads YouTube's Data API (`videos.list`: status, content details, region restriction) with a key held as a CI
secret (see Open 1). Scraping watch pages is against YouTube's terms.

### Privacy

- The player runs in privacy-enhanced mode (`youtube-nocookie.com`).
- There are no analytics, no cookies or storage of our own, and no third party but YouTube.
- Fonts, scripts, the mark, the music and the sound effects are served from the channel itself. Posters come from `i.ytimg.com`, which is YouTube.
- A privacy page in Arabic says so (see Open 1).

### Build and hosting

- **The repository.** It is `vvhybe-tv`, this one, public like the other vvhybe.app apps. Commits use the GitHub
  noreply address.
- **Licence.** MIT covers the code. NOTICE excludes the vvhybe name and mark, lists the fonts under the SIL OFL,
  and credits each music track and sound effect with its licence (CC0 ones too, as a courtesy).
- **Stack.** The same as the vvhybe.app apps: Vite, TypeScript, React 19, Tailwind 4, pnpm 10.33.2, Node 24.12.0,
  Vitest and Playwright. three.js draws the 3D.
- **Hosting.** Cloudflare Pages at `tv.vvhybe.app`, built with `pnpm build` to `dist`.
- **No frame on the channel.** The channel itself does not wear the apps' shared frame (`src/frame`), because a
  television is full screen. An about page carries the frame and the privacy text (my call).
- **The mark.** It is modelled from the portfolio's `src/lib/mark.ts`, as its hero models it:
  - extruded 360 deep;
  - bevel thickness 36, size 28, offset −28, 18 segments;
  - normals creased at 35°;
  - material: physical, metalness 1, roughness 0.17, clearcoat 0.4, lit by a studio of soft boxes, two of them in
    his ink.
  It is built once into an asset at build time, not at runtime. `mockup/build-data.mjs` shows the modelling.
- **Tests.**
  - The clock: slot and second from a time, joining mid-break and mid-ident.
  - The schedule check.
  - The running order.
  - The player's rules, against a fake player:
    - no element ever overlaps the player's rectangle while it is visible;
    - it never plays while hidden;
    - it is never under 200×200;
    - after a break it is back in its exact on-air place.
  - The break's beats at their times.
  - The break, every 0.05 s: no picture leaves the frame or moves, and none, nor the clip player or the player, is
    overlapped by a word, a name, the star, «عدنا», his lines or the white. His lines never touch a word. Nothing
    moves while a name is being written. Each picture is shown whole: its box has the picture's own shape.
  - The clip player, against a fake player: it only ever changes size and place, is never overlapped while visible,
    is only cued while hidden, plays one show at a time, and hides within a second and a half when a clip doesn't
    start, leaving the picture.

## Left to the builder

- Code structure, the scene machine, and rendering details: easing, materials, light, how the 3D is shared between
  the break, the idents and the bug.
- Performance tiers for weak televisions: pixel ratio, materials, fewer vertices for the mark. Also the frame-rate
  test that triggers the flat fallback.
- The layout of the schedule file and of the check script, and running it weekly in CI.
- Loading the pictures only for the shows of the next break, and holding the next episode cued without playing it.
- His mark as lines. The mockup takes the corners, the Y, the slash and the stem from the strokes of the portfolio's
  `src/lib/mark.ts` (`PIECES` in `mockup/channel.js`), and projects them from the silver mark's front face each frame,
  so the ink lands exactly on the silver. The thick ink is the mark's own stroke width, projected the same way.
- The break's draw calls on weak televisions: the floor (instanced), the mark and its soft shadow, under ten. The
  floor's rings run in its shader, one uniform each. Pictures, names and words are DOM elements, and his lines one
  SVG, placed by rectangle, so a picture is never a texture and never filtered.

## Authenticity: the break, the sound and the music

The owner's read of the mockup on 2026-12-14: the grey televisions in 3D look generic. The channel needs something
authentic and creative, with sound effects and background music. Three directions were proposed: the neighbourhood
(every screen a lit window on a night street of cube houses), the televisions in his hand (drawn in ballpoint), and
the floor standing up (slabs of 0/1 hinging upright as screens).

He chose the neighbourhood, and it was built in the mockup. Seeing it, he turned it down: he was aiming for
something simpler, like Cartoon Network. A light page with slats, boxes of words and a checker of his zeros and ones
was built next, after Cartoon Network Arabic's "Check It" breaks. He turned that down too, the same day: he wants
originals, inspired by other channels and never copying them.

**The rule this sets.** A reference gives a quality, never a device. Simplicity, rhythm and a few bold elements can
be learnt from a channel. Its page, its slats, its wipe or its mascots can't be borrowed, even redrawn in his colours.
Every device comes from his own material: his line, his floor, his mark, his hand, his desk.

**Where the break comes from.** His mark, and the way he already uses it. In his own reel, its corners frame each
photo and video he shows, and at the end the picture dies to a line inside them, the line draws in to the Y's point,
and the corners close in to make the mark. The break does the same round every show. Before it, a silver 1 knocked
each show out of a silver 0, from his line "i write scripts to draw zer0s and 0n1s". The owner replaced the digits
with his mark on 2026-12-14: the mark already has the device, and it is his.

| He liked | In | Here |
| --- | --- | --- |
| Simplicity, a few bold elements | Cartoon Network's breaks | One mark and one picture on a dark floor |
| Rhythm | Cartoon Network's breaks | The mark opens and lands on the music's beat |
| The pull-back, the line and the dot | the grey televisions | Kept: the screen dies to a line, the line to the Y's point |
| Waves turning 1s to 0s | the grey televisions | The floor goes out as the mark lands; every opening sends a ring |
| His corners framing his photos and video | his own reel | They frame every show, and close into the mark |

**Checked against.**
- Corner marks round a picture are a common device (a camera's viewfinder, a focus frame). What makes these his: they
  are his mark's own bowls, square on one side and cut on the other, and they close into the mark the way his reel
  does.
- A logo that opens into a window on a picture is a known device of channel branding. No search has been made for one
  too close to this, and the owner may know one.
- Cartoon Network: no page, no slats, no boxes, no checker, no wipe. The ground is night, and the only transition is
  his mark opening and closing.

**The idea kept for an ident: "four strokes, four shows".** The mark lies on the floor in its four strokes, apart.
On each beat one stroke stands up with its note and one show's picture stands beside it; the fourth closes the mark
on «عدنا», and the logo is heard whole. It is more his on paper and weaker on screen: a logo assembling from its
parts is a known ident device (Channel 4's blocks), strokes are abstract to a child, and there is no gag.

**The sound.** The music is never composed by us, synthesised or generated (the owner, 2026-12-14). It comes from
free, open music libraries, light lofi first, and the channel's sound is built from the shows' own openings over it.
- **The break's music:** one light instrumental track under the break, dipping under each show's five seconds. Its
  tempo sets the break's beat. No vocals, nothing sad or tied to a holiday, nothing religious or national.
- **The sonic logo:** a short sting from the same kind of library, at the end of each ident. The bug never sounds.
- **The shows' own sound:** each show's five seconds in the break, at full voice.
- **Effects from sound libraries:** recordings only, CC0 first (BigSoundBank, Freesound), one per role (see "The
  sound of the break"). Never synthesised: the mockup's Web Audio taps, clicks and air were turned down by the owner
  on 2026-12-15 ("we look for soundeffect"), and no oscillator or generated sound is left.
- **Silence under the shows:** the channel never sounds over an episode's own audio.

**Where the music comes from.** Licences decide, because the repository is public and the files would sit in it:
- **CC0 first** (public domain, no credit needed, the files can live in the repository): HoliznaCC0's albums on the
  Free Music Archive, Bandcamp and OpenGameArt ("Spring At Last (LOFI TAPE)": four light instrumental tracks of two to
  three minutes; "Winter Lofi" is CC0 too but tagged Christmas, so it is out); the CC0 calm and lofi collections on
  OpenGameArt; Kenney's "Music Jingles", 85 short CC0 jingles. "Spring At Last" from that album (CC0 1.0) played in
  the mockup first and stays in `mockup/music/` for comparison.
- **The owner's pick:** Aylex's "Fun is Fun" (Free To Use Music, 2023, 1:57), which the break is now cut to. Its free
  "Free To Use License" covers videos on social platforms, excludes digital products such as web applications, and
  forbids passing the file on, so it can't sit in a public repository and doesn't cover the channel as it is. The
  mockup plays it locally, git-ignored (Open 7).
- **CC BY next**, credited on the about page and in NOTICE: tracks on Chosic and the Free Music Archive, each
  checked track by track.
- **Platform licences last:** Pixabay and Mixkit allow music in a website but forbid passing the files on as they
  are, so their tracks could not sit in a public repository.
- **Not usable here:** YouTube's audio library (for YouTube videos only), Uppbeat's and StreamBeats' free tiers
  (for creators' own videos and streams), Fesliyan (a paid licence for this use), and AI-made music.

## Open, for the owner

1. **A Google Cloud project for the channel.** It carries the notice to Google that the channel is for children
   (III.J) and the key the schedule check reads YouTube with. Both need the owner's account.
2. **Televisions to test on.** Which sets are at hand. Sound after a key press, and the remote's keys staying with
   the page and not the player, can only be proven on real ones.
3. **Who drafts the week.** The proposal: the first draft comes from the official uploads, with the frame grabber
   finding cut and credits points, and the owner approves every episode.
4. **His hand.** Each show's name written three times in blue ballpoint on white paper, the best traced to SVG
   strokes in writing order: six shows, one A4 page, about an hour, and one more line for each new show. Also one
   underline flick and one arrow (the star exists). Optional: one plain object per show in his line (a suitcase, an
   egg), never the show's own art.
5. **His own recordings, optional.** The library effects are in (see "The sound of the break"). His own pen's click
   or ballpoint could replace theirs later, one role at a time.
6. **A voice, his call.** «التالي», «لاحقًا», «عدنا» and each show's name, about twelve short takes. Most viewers can't
   read, and a voice does what the words can't.
7. **The music's licence.** "Fun is Fun" carries the break, but its free licence excludes web apps and forbids
   sharing the file. Either its Pro licence (about €50, one track for one product; check that it covers a website
   and the file's place in a public repository, or keep the file out of the repository and deploy it from elsewhere),
   or a CC0 track with the same shape (a quiet intro, a rise, a quiet middle part, a second rise), re-cut to the
   break. The build cannot ship the music until this is settled.
8. **The five seconds, by ear.** Each show's clip start, placed by its frames, confirmed by listening. And a
   picture of the new Gumball series for its face.
