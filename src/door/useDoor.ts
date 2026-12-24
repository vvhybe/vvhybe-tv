// The door's own small life: which channel is looked at, which is chosen, and what each is showing.
import { useEffect, useState } from "react";
import { createClock, fetchTime } from "../clock/clock";
import type { ChannelName } from "../site/route";
import type { NowOn } from "./nowOn";

const TICK_MS = 20_000;

/** What is on, from the server's clock; null until it is known, and the door opens without it. */
export function useNowOn() {
  const [on, setOn] = useState<Record<ChannelName, NowOn> | null>(null);
  useEffect(() => {
    let timer = 0;
    let gone = false;
    const clock = createClock(fetchTime, () => performance.now());
    void Promise.all([import("./nowOn"), clock.sync()])
      .then(([{ nowOn }]) => {
        if (gone) return;
        const look = () => setOn(nowOn(clock.now()));
        look();
        timer = window.setInterval(look, TICK_MS);
      })
      .catch(() => {}); // no network yet: the channel itself says so once it is opened
    return () => {
      gone = true;
      clearInterval(timer);
    };
  }, []);
  return on;
}

const isTall = () => innerHeight > innerWidth;

/** The window's shape and how much the stage is scaled to fit it. */
export function useWindow() {
  const [win, setWin] = useState(() => ({ w: innerWidth, h: innerHeight, tall: isTall() }));
  useEffect(() => {
    const again = () => setWin({ w: innerWidth, h: innerHeight, tall: isTall() });
    addEventListener("resize", again);
    return () => removeEventListener("resize", again);
  }, []);
  return win;
}
