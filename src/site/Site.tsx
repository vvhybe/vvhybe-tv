// The site: the door, or the channel chosen there. All of it runs in one document, so the key that chose the channel
// still lets its sound start. Each channel's code is loaded when it is first looked at, never before.
import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { CHANNEL_NAME, DOOR } from "../content/names";
import { Door } from "../door/Door";
import { enter, leave, routeOf, type ChannelName, type Route } from "./route";

const load = {
  kids: () => import("../channel/Channel"),
  documentary: () => import("../documentary/Documentary"),
};
const CHANNEL = {
  kids: lazy(() => load.kids().then((m) => ({ default: m.Channel }))),
  documentary: lazy(() => load.documentary().then((m) => ({ default: m.Documentary }))),
};
/** The studio is the maker's own: in development, and in `pnpm studio`. What is published has none of it. */
const Studio =
  import.meta.env.DEV || import.meta.env.MODE === "studio"
    ? lazy(() => import("../studio/Studio").then((m) => ({ default: m.Studio })))
    : null;
const here = () => routeOf(location.pathname, !!Studio);
/** Loads a channel's code ahead; what fails here is asked for again when it opens. */
const ahead = (channel: ChannelName) => void load[channel]().catch(() => {});

const TITLE: Record<Route, string> = {
  door: DOOR.title,
  kids: `vvhybe · ${CHANNEL_NAME.kids}`,
  documentary: `vvhybe · ${CHANNEL_NAME.documentary}`,
  studio: "vvhybe · studio",
};

export function Site({ flat }: { flat: boolean }) {
  const [route, setRoute] = useState(here);
  const [last, setLast] = useState<ChannelName>(route === "documentary" ? route : "kids");
  const [throughDoor, setThroughDoor] = useState(false);

  useEffect(() => {
    const read = () => setRoute(here());
    addEventListener("popstate", read);
    return () => removeEventListener("popstate", read);
  }, []);
  useEffect(() => {
    document.title = TITLE[route];
  }, [route]);

  const open = useCallback((channel: ChannelName) => {
    enter(channel);
    setLast(channel);
    setThroughDoor(true);
    setRoute(channel);
  }, []);
  const back = useCallback(() => {
    leave();
    setRoute(here()); // popstate says the rest, when the door is a step back
  }, []);

  if (route === "door") return <Door first={last} onLook={ahead} onOpen={open} />;
  if (route === "studio")
    return (
      Studio && (
        <Suspense>
          <Studio flat={flat} onBack={back} />
        </Suspense>
      )
    );
  const Channel = CHANNEL[route];
  return (
    <Suspense>
      <Channel key={route} flat={flat} awake={throughDoor} onBack={back} />
    </Suspense>
  );
}
