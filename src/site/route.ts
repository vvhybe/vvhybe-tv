// Where the visitor is: the door, one of the two channels, or the page of the documentary channel's moments. The address
// says it, so a channel can be opened, shared and left with the remote's own Back.
export type ChannelName = "kids" | "documentary";
export type Route = "door" | ChannelName | "moments";

const PATH: Record<Route, string> = { door: "/", kids: "/kids/", documentary: "/documentary/", moments: "/moments/" };

export const routeOf = (path: string): Route =>
  (/^\/(kids|documentary|moments)\/?$/.exec(path)?.[1] as Route | undefined) ?? "door";

type Page = Pick<Window, "history" | "location">;

/** Opens a channel from the door: one step on, which Back undoes. */
export function enter(to: ChannelName, page: Page = window) {
  page.history.pushState({ fromDoor: true }, "", PATH[to] + page.location.search);
}

/** Leaves a channel for the door: back through it, or, for a channel opened by its own address, to it. */
export function leave(page: Page = window) {
  if ((page.history.state as { fromDoor?: boolean } | null)?.fromDoor) page.history.back();
  else page.history.replaceState(null, "", PATH.door + page.location.search);
}
