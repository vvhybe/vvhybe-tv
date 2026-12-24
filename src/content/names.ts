// What the two channels are called, on the door and in the browser's tab.
import type { ChannelName } from "../site/route";

export const CHANNEL_NAME: Record<ChannelName, string> = {
  kids: "قناة الأطفال",
  documentary: "القناة الوثائقية",
};

export const DOOR = {
  title: "vvhybe tv · اختر قناتك",
  now: "يُعرَض الآن",
  soon: "بعد قليل",
  about: "عن القناتين",
} as const;
