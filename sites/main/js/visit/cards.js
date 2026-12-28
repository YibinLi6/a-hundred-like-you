// The cards of our desks that are on the page, and what they say in the visitor's language.

import { readReference } from "../../guard/references.js";
import { deskOf } from "../partners.js";

const list = (value) => (Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]);

/** How long a card waits for what it says in the visitor's language. After that it stands there in English until it comes. */
const A_MOMENT = 1500;
const forAMoment = (promise) =>
  new Promise((go) => {
    const late = setTimeout(go, A_MOMENT);
    promise.then(() => {
      clearTimeout(late);
      go();
    });
  });

export class Cards {
  #partners;
  #finder;
  #changed;
  #cards = new Map(); // ref > the card, or null while its desk has not sent it
  #spoken = null; // the language of the page, unless it is English
  #translations = new Map(); // a language > what the cards of our desks say in it, as far as it has come

  /**
   * :param partners: returns our desks (../partners.js), or null until they are open
   * :param finder: the Words of the visit, which know the language of the guide
   * :param changed: called with "cards" or "translation"
   */
  constructor({ partners, finder, changed }) {
    this.#partners = partners;
    this.#finder = finder;
    this.#changed = changed;
  }

  /** Those that are here. */
  get all() {
    return [...this.#cards.values()].filter(Boolean);
  }

  /** The refs of those whose desk has not sent them yet. */
  get missing() {
    return [...this.#cards].filter(([, card]) => !card).map(([ref]) => ref);
  }

  // --- From their desks ------------------------------------------------------------------

  /** Fetches cards from the desks that own them. Those of one desk come together, and no desk waits for the other. Returns { shown, refused }. */
  async show(refs) {
    const wanted = [...new Set(list(refs).map((raw) => readReference(raw)?.ref ?? String(raw)))];
    const wereHere = new Set(wanted.filter((ref) => this.#cards.has(ref))); // some of them only before a reload
    for (const ref of wanted) if (!wereHere.has(ref)) this.#cards.set(ref, null); // each has its place already, so it comes once, however many ask for it
    await Promise.all(
      [...new Set(wanted.map(deskOf))].map((desk) =>
        this.#bring(
          desk,
          wanted.filter((ref) => deskOf(ref) === desk),
          wereHere,
        ),
      ),
    );
    const isHere = (ref) => Boolean(this.#cards.get(ref));
    return {
      shown: wanted.filter(isHere),
      refused: wanted.filter((ref) => !isHere(ref)).map((ref) => ({ ref, why: "The desk has no such card." })),
    };
  }

  async #bring(desk, refs, wereHere) {
    const coming = refs.map(
      (ref) =>
        this.#cards.get(ref) ??
        this.#partners()
          ?.card(ref)
          .catch(() => undefined),
    ); // null when its desk has no such card
    const translated = this.#translate([desk]),
      cards = await Promise.all(coming);
    // So they are in the visitor's language from their first moment on the page. But signs that need a call wait for
    // nothing. The page can say those by itself.
    if (cards.some(Boolean) && !cards.some((card) => card?.when === "urgent")) await forAMoment(translated);
    let isNew = false;
    for (const [i, ref] of refs.entries()) {
      if (this.#cards.get(ref)) continue;
      if (cards[i]) this.#cards.set(ref, { ...cards[i], ref });
      else if (cards[i] === null || !wereHere.has(ref)) this.#cards.delete(ref);
      isNew ||= Boolean(cards[i]);
    }
    if (isNew) this.#changed("cards");
  }

  // --- In the visitor's language ---------------------------------------------------------

  /**
   * Learns what the cards of these desks say in the languages of the page and of the guide. Nobody is asked for that who
   * hasn't been asked for a card. It is over when all of it is here or can't be had. Then nobody asks again before the next
   * answer. What comes late is a change of its own, because the cards stand there in English by then.
   */
  async #translate(desks) {
    const codes = [...new Set([this.#spoken?.code, this.#finder.language])].filter(Boolean);
    await Promise.all(
      codes.flatMap((code) =>
        desks.map(async (desk) => {
          const lines = await this.#partners()
              ?.translated(desk, code)
              .catch(() => null),
            known = this.#translations.get(code) ?? {};
          if (!lines || Object.keys(lines).every((text) => Object.hasOwn(known, text))) return;
          this.#translations.set(code, { ...known, ...lines });
          if (this.#spoken?.code !== code) return;
          Object.assign(this.#spoken.sentences, lines);
          if (this.all.some((card) => card.desk === desk)) this.#changed("translation");
        }),
      ),
    );
  }

  /** The page speaks another language now, or English again without one. Its cards turn after it. */
  speak(language) {
    this.#spoken = language;
    if (language) Object.assign(language.sentences ?? {}, this.#translations.get(language.code));
    this.#translate([...new Set([...this.#cards.keys()].map(deskOf))]);
  }

  /** What a sentence on a card is in the guide's language, or undefined while there is nothing for it. */
  translationOf(sentence) {
    const { language } = this.#finder;
    return (language === this.#spoken?.code ? this.#spoken.sentences : this.#translations.get(language))?.[sentence];
  }

  // --- Over a reload -----------------------------------------------------------------

  /** Only their refs. The desks are asked again. */
  snapshot() {
    return [...this.#cards.keys()];
  }

  restore(refs = []) {
    this.#cards = new Map(refs.map((ref) => [ref, null]));
  }
}
