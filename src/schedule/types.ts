export type Day = 1 | 2 | 3 | 4 | 5 | 6 | 7; // 1 = Monday

export type Episode = {
  video: string;
  label: string; // written by hand: «الحلقة الأولى», or a title
  name?: string; // a short of another show of the same channel: that show's name, for the band
  start: number; // seconds into the video
  end: number;
  break?: number; // default: the middle; none under NO_BREAK_UNDER
  credits?: number; // default: CREDITS_DEFAULT before the end
};

export type Show = {
  id: string;
  name: string; // as its channel writes it
  short?: string; // under small pictures
  from: string; // the channel it comes from, credited in the break: «من قناة … على يوتيوب»
  face: { poster: string; clip: { video: string; start: number } };
  episodes: Episode[];
  /** clips of a minute or a few, to fill a gap between slots near the show's own (see resolve's shortAfter) */
  shorts?: Episode[];
  /** played after the signal, before each of its episodes */
  intro?: Intro;
  anchor: { date: string; episode: number }; // its nth airing on or after date plays episode + n
};

export type Slot = { day: Day; time: string; show: string };

export type Promo = { show: string; kick: string; days: string; at: string; star?: boolean };

export type Schedule = {
  shows: Show[];
  week: Slot[];
  promos: Promo[];
  hours: { days: number[]; from: string; to: string }[];
  /** the shows whose shorts are the fun facts, taking turns: no slot's own, one opens each gap it fits (see resolve) */
  facts?: string[];
};

export type Phase = "signal" | "intro" | "onair" | "break" | "next" | "credits" | "ident" | "gap" | "asleep";

/** a stretch of a video, seconds from its start: a show's opening titles */
export type Intro = { video: string; start: number; end: number };

export type Ident = "drop" | "spin" | "draw";

export type Airing = {
  slot: Slot;
  show: Show;
  episode: Episode;
  index: number; // of the episode in the show's episodes, or, for a gap's short, in its shorts
  intro?: Intro; // the show's, before the episode; a gap's short has none
  start: number; // ms of channel time
  plan: { phase: Phase; from: number; to: number }[]; // seconds from start
};

// what a slot says about when: «اليوم», «غدًا», or the day's name
export type When = "today" | "tomorrow" | Day;
