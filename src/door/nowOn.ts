// What each channel is showing this minute, for the door: worked out as the channels do, from the same lists.
import { SCHEDULE } from "../content/schedule";
import { LISTING } from "../documentary/content/films";
import { createProgramme } from "../documentary/schedule/programme";
import { airing, upcoming } from "../schedule/resolve";
import { asleepWords } from "../tv/scenes";
import { DOOR } from "../content/names";
import type { Frame } from "../player/posters";
import type { ChannelName } from "../site/route";

/** A gap between two shows, not the night. */
const SOON_MS = 60 * 60_000;

export type NowOn = {
  kick: string;
  name: string;
  /** the video whose picture stands for it, and which of its frames; none, its own cover */
  picture: { video: string; frame?: Frame };
  /** the channel sleeps: `name` says when it wakes, and the picture is the morning's first show */
  asleep?: boolean;
};

const programme = createProgramme(LISTING);

function kids(now: number): NowOn {
  const on = airing(SCHEDULE, now);
  if (on) return { kick: DOOR.now, name: on.episode.name ?? on.show.name, picture: { video: on.show.face.poster } };
  const [next] = upcoming(SCHEDULE, now, 1);
  const picture = { video: next.show.face.poster };
  return next.start - now < SOON_MS
    ? { kick: DOOR.soon, name: next.show.name, picture }
    : { kick: "", name: asleepWords(SCHEDULE, now), picture, asleep: true };
}

function documentary(now: number): NowOn {
  const on = programme.at(now);
  const onAir = now < on.ends;
  const { film } = onAir ? on : programme.after(now, 1)[0];
  return {
    kick: onAir ? DOOR.now : DOOR.soon,
    name: film.title,
    picture: { video: film.video, frame: film.frame },
  };
}

export const nowOn = (now: number): Record<ChannelName, NowOn> => ({ kids: kids(now), documentary: documentary(now) });
