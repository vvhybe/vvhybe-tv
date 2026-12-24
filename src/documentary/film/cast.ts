// Which player plays which shot. A few players take turns: each is sent ahead to its next shot while another is seen,
// so that every shot is already moving when it comes. A shot none is free for in time shows the film's still instead.
import type { Shot } from "../cut/types";

/** How long before its shot a player is sent there: YouTube takes a second or two to start. */
export const LEAD_MS = 3400;
/** The least it needs between two shots. */
const TURN_MS = 1600;

/** A shot on the channel's own clock, in ms. */
export type Take = { shot: Shot; from: number; to: number };
export type Role = Take & { player: number; go: number };

export function cast(takes: readonly Take[], players: number): Role[] {
  const free = Array.from({ length: players }, () => -Infinity);
  const roles: Role[] = [];
  for (const take of [...takes].sort((a, b) => a.from - b.from)) {
    if (!players) break;
    const player = free.indexOf(Math.min(...free));
    if (take.from - free[player] < TURN_MS) continue;
    roles.push({ ...take, player, go: Math.max(free[player] + 50, take.from - LEAD_MS) });
    free[player] = take.to;
  }
  return roles;
}
