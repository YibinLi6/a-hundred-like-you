// What our free AI may still take today. Everybody shares it, and our relay counts.

const PATIENCE = 3_000; // milliseconds, to hear how much is left
const today = () => new Date().toISOString().slice(0, 10);

export class FreeShare {
  #emptyOn = ""; // the day on which it was used up. The next one begins at 00:00 UTC, as the relay counts them
  #onEmpty;

  /** onEmpty() is called when somebody has asked how much is left, and it is nothing. */
  constructor(onEmpty) {
    this.#onEmpty = onEmpty;
  }

  /** Whether the day's share is used up, as far as our relay has said. */
  get isUsedUp() {
    return this.#emptyOn === today();
  }

  /** The relay has said that nothing is left. */
  useUp() {
    this.#emptyOn = today();
  }

  /** How many percent of it are left for everybody, or null when the relay at this address doesn't say. Without an address nobody is asked. */
  async left(relay) {
    if (this.isUsedUp) return 0;
    if (!relay) return null; // the manifest that names it is still on its way
    try {
      const reply = await fetch(`${relay}/allowance`, { credentials: "omit", signal: AbortSignal.timeout(PATIENCE) });
      const { percent_left: left = null } = await reply.json();
      if (left === 0) {
        // so nobody has to send a message to find out
        this.useUp();
        this.#onEmpty();
      }
      return left;
    } catch {
      return null; // it is no reason to say nothing about the rest
    }
  }
}
