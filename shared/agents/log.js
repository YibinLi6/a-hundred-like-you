// Everything that left the page for an AI or another site. The page shows it to the visitor.

export class Log {
  /** Oldest first. */
  entries = [];
  #next = 1;
  #onEntry;

  /** onEntry(entry) is called as soon as something goes out. */
  constructor(onEntry) {
    this.#onEntry = onEntry;
  }

  /** Whatever goes out is written down here first. What comes back goes into the entry that this returns. */
  write(entry) {
    const full = { id: this.#next, at: new Date().toISOString(), ...entry };
    this.#next += 1;
    this.entries.push(full);
    this.#onEntry(full);
    return full;
  }

  /** Puts back what was kept. What had gone out stays, also if the page was loaded again before anybody answered. */
  restore(entries) {
    this.entries = entries.map((entry) =>
      entry.reply || entry.failed ? entry : { ...entry, failed: "The page was loaded again before an answer came." },
    );
    this.#next = 1 + Math.max(0, ...entries.map(({ id }) => id));
  }
}
