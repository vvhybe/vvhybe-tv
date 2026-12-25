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
const Moments = lazy(() => import("../documentary/moments/Moments").then((m) => ({ default: m.Moments })));
/** Loads a channel's code ahead; what fails here is asked for again when it opens. */
const ahead = (channel: ChannelName) => void load[channel]().catch(() => {});

/** Whose page it is: the moments are the documentary channel's. */
const channelOf = (route: Exclude<Route, "door">): ChannelName => (route === "moments" ? "documentary" : route);

export function Site({ flat }: { flat: boolean }) {
  const [route, setRoute] = useState<Route>(() => routeOf(location.pathname));
  const [last, setLast] = useState<ChannelName>(route === "door" ? "kids" : channelOf(route));
  const [throughDoor, setThroughDoor] = useState(false);

  useEffect(() => {
    const read = () => setRoute(routeOf(location.pathname));
    addEventListener("popstate", read);
    return () => removeEventListener("popstate", read);
  }, []);
  useEffect(() => {
    document.title = route === "door" ? DOOR.title : `vvhybe · ${CHANNEL_NAME[channelOf(route)]}`;
  }, [route]);

  const open = useCallback((channel: ChannelName) => {
    enter(channel);
    setLast(channel);
    setThroughDoor(true);
    setRoute(channel);
  }, []);
  const back = useCallback(() => {
    leave();
    setRoute(routeOf(location.pathname)); // popstate says the rest, when the door is a step back
  }, []);

  if (route === "door") return <Door first={last} onLook={ahead} onOpen={open} />;
  if (route === "moments")
    return (
      <Suspense>
        <Moments flat={flat} onBack={back} />
      </Suspense>
    );
  const Channel = CHANNEL[route];
  return (
    <Suspense>
      <Channel key={route} flat={flat} awake={throughDoor} onBack={back} />
    </Suspense>
  );
}
