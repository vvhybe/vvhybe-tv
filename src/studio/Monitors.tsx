// The two channels side by side, each with its picture, how far it has got, and what follows. Either opens its channel.
import { useEffect, useState } from "react";
import type { Clock } from "../clock/clock";
import { CHANNEL_NAME } from "../content/names";
import { Plate } from "../documentary/plate/Plate";
import { cx } from "../lib/cx";
import { showFrame, showPoster } from "../player/posters";
import type { ChannelName } from "../site/route";
import { monitors, type Monitor } from "./monitors";
import { STUDIO } from "./words";

const CHANNELS: ChannelName[] = ["kids", "documentary"];
const TICK_MS = 1000;

function useMonitors(clock: Clock | null) {
  const [seen, setSeen] = useState<{ now: number; on: Record<ChannelName, Monitor> } | null>(null);
  useEffect(() => {
    if (!clock) return;
    const look = () => setSeen({ now: clock.now(), on: monitors(clock.now()) });
    look();
    const timer = setInterval(look, TICK_MS);
    return () => clearInterval(timer);
  }, [clock]);
  return seen;
}

function One({ channel, monitor: { on, gone, next } }: { channel: ChannelName; monitor: Monitor }) {
  const { video, frame } = on.picture;
  const mine = channel === "documentary";
  return (
    <a
      href={`/${channel}/`}
      data-monitor={channel}
      className="group flex w-[868px] gap-8 outline-none focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-ember"
    >
      <span className="relative block h-[243px] w-[432px] flex-none overflow-hidden bg-black">
        <img
          key={video}
          ref={(img) => void (img && (mine ? showFrame(img, video, frame ?? 2) : showPoster(img, video)))}
          alt=""
          className={cx("h-full w-full object-cover group-hover:opacity-80", on.asleep && "opacity-30")}
        />
        {mine && <Plate />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[20px] leading-[1.5] text-sand/60">
          {CHANNEL_NAME[channel]} {on.kick && <b className="mr-2 font-medium text-ember">{on.kick}</b>}
        </span>
        <b className="block truncate pb-2 text-[34px] leading-[1.5] font-medium">{on.name}</b>
        <span className="block h-0.5 bg-sand/15">
          {gone !== null && (
            <span className="block h-full origin-right bg-ember" style={{ transform: `scaleX(${gone.toFixed(4)})` }} />
          )}
        </span>
        <span className="mt-4 block text-[18px] leading-[1.5] text-sand/60">{STUDIO.next}</span>
        {next.map(({ at, name }) => (
          <span key={at} className="block truncate pb-1 text-[21px] leading-[1.45]">
            <span className="ml-4 text-ember tabular-nums">{at}</span> {name}
          </span>
        ))}
      </span>
    </a>
  );
}

export function Monitors({ clock }: { clock: Clock | null }) {
  const seen = useMonitors(clock);
  return (
    <>
      <time className="absolute top-[52px] left-[76px] text-[54px] leading-[1.3] font-light tabular-nums" dir="ltr">
        {seen && new Date(seen.now).toISOString().slice(11, 19)}
      </time>
      <div className="absolute inset-x-[76px] top-[196px] flex justify-between">
        {seen && CHANNELS.map((c) => <One key={c} channel={c} monitor={seen.on[c]} />)}
      </div>
    </>
  );
}
