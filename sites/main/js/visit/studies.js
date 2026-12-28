// What CiteGuard, another team's website, has said about the studies behind our cards: whether one has been withdrawn.

import { studiesBehind } from "../../agents/studies.js";

export class Studies {
  #said = new Map(); // link of a study > { isWithdrawn, … } as in shared/agents/withdrawn.js

  /** What it said about a study. Undefined as long as nobody has asked, or got an answer. */
  saidOf(url) {
    return this.#said.get(url);
  }

  /** It has answered: [[link, what it said]]. */
  learn(studies) {
    for (const [url, said] of studies) this.#said.set(url, said);
  }

  /** Those of the studies behind some cards that have been withdrawn. */
  withdrawnBehind(cards) {
    return studiesBehind(cards).filter(({ url }) => this.saidOf(url)?.isWithdrawn);
  }

  /** Whether one of the studies behind a card has been withdrawn. Then nobody should rely on it. */
  isWithdrawn(card) {
    return this.withdrawnBehind([card]).length > 0;
  }

  snapshot() {
    return [...this.#said];
  }

  restore(studies = []) {
    this.#said = new Map(studies);
  }
}
