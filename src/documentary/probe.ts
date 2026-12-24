// Development only: the channel at another time than the server's, /documentary/?at=2026-12-24T21:04:10 in the
// channel's own hours, standing still there with &hold (until <body data-at> names another), to look at any second of
// it; and &quality=0.5 to have it drawn at that size however slowly.
import type { Clock } from "../clock/clock";

export type Probe = { clock: Clock | null; quality: number | null };

export function probe(search = location.search): Probe {
  if (!import.meta.env.DEV) return { clock: null, quality: null };
  const query = new URLSearchParams(search);
  const at = Date.parse(`${query.get("at")}Z`);
  const held = () => (document.body.dataset.at ? Date.parse(`${document.body.dataset.at}Z`) : at);
  const born = performance.now();
  const now = () => (query.has("hold") ? held() : at + performance.now() - born);
  return {
    clock: Number.isNaN(at) ? null : { ready: true, sync: async () => {}, now },
    quality: Number(query.get("quality")) || null,
  };
}
