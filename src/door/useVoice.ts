// The door says the channel a remote looks at, for whoever does not read it. It takes a key to be allowed a sound at
// all, so the first channel, already looked at when the door opens, is said once an arrow is pressed.
import { useCallback, useEffect, useRef } from "react";
import { createSound, type Sound } from "../documentary/sound/engine";
import { sentence, sentenceClock } from "../documentary/sound/narrators";
import type { ChannelName } from "../site/route";
import type { NowOn } from "./nowOn";

export function useVoice(on: Record<ChannelName, NowOn> | null) {
  const sound = useRef<Sound | null>(null);
  const said = useRef(on);
  useEffect(() => {
    said.current = on;
  }, [on]);
  const hush = useCallback(() => sound.current?.stop(), []);
  useEffect(() => hush, [hush]);

  const say = useCallback((channel: ChannelName) => {
    const clips = said.current?.[channel].said;
    if (!clips) return;
    sound.current ??= createSound();
    sound.current.wake();
    sound.current.stop();
    const asked = performance.now();
    sound.current.play(
      sentence(clips),
      sentenceClock(() => (performance.now() - asked) / 1000),
    );
  }, []);
  return { say, hush };
}
