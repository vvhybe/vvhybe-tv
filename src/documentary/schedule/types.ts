import type { Frame } from "../../player/posters";

export type Subject = "wild" | "science" | "ancient" | "world" | "history" | "crime";

export type Film = {
  video: string;
  title: string; // the film's own, in Arabic
  series?: string; // the series it belongs to
  from: string; // the channel it comes from, as it writes its name
  subject: Subject;
  start: number; // seconds into the video: past what comes before the film
  end: number; // before what comes after it
  /** which of YouTube's three frames of it stands for it, chosen by eye */
  frame: Frame;
  /** a second of it worth a look, for the few seconds it is told of in a break; chosen by eye */
  glimpse: number;
};

/** From this hour, films of these subjects, in turn. */
export type Part = { from: string; subjects: Subject[] };

export type Listing = {
  films: Film[];
  parts: Part[]; // from the day's first hour; the night's runs on into the next day
  /** the running order's first day; its first film starts at the first part's hour */
  since: string;
};

/** One film's place in the running order, in ms of channel time. */
export type Showing = {
  film: Film;
  start: number;
  /** where its break begins */
  ends: number;
  /** the next film's start */
  until: number;
  /** the first film of a part of the day: the channel opens on it */
  opens?: true;
};
