// The agents of the visit, as the guide of this page has them.

import { VisitAgents } from "../agents.js";
import { peopleLikeTheirs } from "./wording.js";

/** They have a switch for those who want no AI at all, not even a free one. */
export class GuideAgents extends VisitAgents {
  #off = false;
  /** Whose joint it is, as the page has it: "mum", or null for the visitor's own. No AI hears of it. */
  whose = () => null;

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

  finished(text) {
    return peopleLikeTheirs(super.finished(text), this.whose());
  }

  snapshot() {
    return { ...super.snapshot(), off: this.#off };
  }

  restore({ off = false, ...rest }) {
    super.restore(rest);
    this.#off = off;
  }
}
