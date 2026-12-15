// GET /api/time: the server's UTC and the channel's offset in minutes. Morocco keeps GMT+0 all year since
// 20 September 2026; if its clocks ever change again, only this number changes, and no TV needs an update.
const OFFSET_MIN = 0;

export const onRequestGet = () =>
  new Response(JSON.stringify({ utc: Date.now(), offset: OFFSET_MIN }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
