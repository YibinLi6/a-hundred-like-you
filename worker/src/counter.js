// Counts the neurons of a day for all visitors together. Cloudflare runs many copies of the relay,
// but only one of these, so its sum is right. The sum and its date are all that it keeps.

export class DayCounter {
  #kept;

  constructor({ storage }) {
    this.#kept = storage.kv;
  }

  // A copy of the relay sends { spent, date, wants, limit }: what it has used since it last wrote, the
  // day of those calls, what its next call will take at a guess, and the most for a day. It gets
  // { used, fits }: the sum of today, and whether that call may begin. If it may, the sum has it already.
  async fetch(request) {
    const { spent, date, wants, limit } = await request.json();
    // Nothing waits from here on, so no other copy comes in between.
    const day = new Date().toISOString().slice(0, 10); // it begins at 00:00 UTC, like Cloudflare's
    const last = this.#kept.get("day"),
      sum = last?.day === day ? last.used : 0;
    const isTooLate = spent < 0 && date !== day; // a guess of yesterday was too high. That leaves no more for today
    let used = isTooLate ? sum : Math.max(0, sum + spent);
    const fits = used + wants <= limit;
    if (fits) used += wants;
    if (used !== sum) this.#kept.put("day", { day, used });
    return Response.json({ used, fits });
  }
}
