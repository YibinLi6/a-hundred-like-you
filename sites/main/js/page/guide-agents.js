// The agents of the visit, as the guide of this page has them.

import { VisitAgents } from "../agents.js";

/** They have a switch for those who want no AI at all, not even a free one. */
export class GuideAgents extends VisitAgents {
  #off = false;

  get mode() {
    const mode = super.mode;
    return this.#off && mode === "free" ? "none" : mode;
  }

  get off() {
    return this.#off;
  }

  rest(off) {
    this.#off = off;
    this.emit("change", { mode: this.mode });
  }

  snapshot() {
    return { ...super.snapshot(), off: this.#off };
  }

  restore({ off = false, ...rest }) {
    super.restore(rest);
    this.#off = off;
  }
}
