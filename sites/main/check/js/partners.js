// The partner sites, as the main page uses them, and where a card can be read.

import { Partners as MainPartners } from "../../js/partners.js";
import { SITE } from "./published.js";

export class Partners {
  #partners;
  #addresses;

  static async open(count) {
    const partners = new Partners();
    partners.#partners = await MainPartners.open({ base: SITE.href, count });
    const { cards } = await fetch(new URL("epoch.json", SITE)).then((response) => response.json());
    partners.#addresses = { E: cards.evidence?.url, H: cards.recovery?.url };
    return partners;
  }

  card(ref) {
    return this.#partners.card(ref);
  }

  cards(desk) {
    return this.#partners.cards(desk);
  }

  /** The page of a card, at the desk it belongs to. */
  addressOf(ref) {
    return new URL(`./#${ref}`, this.#addresses[ref[0]]).href;
  }
}
