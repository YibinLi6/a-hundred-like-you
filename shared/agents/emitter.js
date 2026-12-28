// The smallest way to tell others that something changed.
export class Emitter {
  #listeners = new Map();

  /** Calls fn on every event of that name. Returns a function that stops it. */
  on(name, fn) {
    if (!this.#listeners.has(name)) this.#listeners.set(name, new Set());
    this.#listeners.get(name).add(fn);
    return () => this.#listeners.get(name).delete(fn);
  }

  emit(name, detail) {
    for (const fn of [...(this.#listeners.get(name) || [])]) {
      // One listener's fault must not stop a visit or the other listeners.
      try {
        fn(detail);
      } catch (error) {
        console.error(error);
      }
    }
  }
}
