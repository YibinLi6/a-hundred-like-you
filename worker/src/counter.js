// Counts the neurons of a day for all visitors together. Cloudflare runs many copies of the relay,
// but only one of these, so its sum is right. The sum and its date are all that it keeps.

export class DayCounter {
  #kept;

  constructor({ storage }) {
    this.#kept = storage.kv;
  }

  // A copy of the relay sends { spent, wants, limit }: what it has used since it last wrote, what
  // its next call will take at a guess, and the most for a day. It gets { used, fits }: the sum of
  // today, and whether that call may begin. If it may, the sum has it already.
  async fetch(request) {
    const { spent, wants, limit } = await request.json();
    // Nothing waits from here on, so no other copy comes in between.
    const day = new Date().toISOString().slice(0, 10); // it begins at 00:00 UTC, like Cloudflare's
    const last = this.#kept.get("day");
    let used = Math.max(0, (last?.day === day ? last.used : 0) + spent);
    const fits = used + wants <= limit;
    if (fits) used += wants;
    this.#kept.put("day", { day, used });
    return Response.json({ used, fits });
  }
}
