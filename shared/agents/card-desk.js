// The evidence desk and the recovery desk: a shelf of cards and an agent that picks from it.
// The same search serves the desk's own page and, through the bridge, every other site.

import { Agents } from "./agents.js";
import { sentencesOf } from "./caption.js";
import { answersFrom, closestCards, findCards, NO_CARD } from "./cards.js";
import { isAdvice, notHarmless, notOurs } from "./no-advice.js";
import { plain } from "./phrases.js";
import { withReference } from "./told.js";
import { referencesIn } from "../guard/references.js";

async function readJson(path) {
  const reply = await fetch(new URL(path, import.meta.url), { credentials: "omit" });
  if (!reply.ok) throw new Error("The desk's cards could not be loaded. Please reload the page.");
  return reply.json();
}

// Loads something once, and tries again when that failed.
function once(load) {
  let loaded = null;
  return () => (loaded ??= load().catch((error) => {
    loaded = null;
    throw error;
  }));
}

/** Loads the desk's shelf: { cards, words() }. The key words follow when somebody asks something. */
export const openShelf = once(async () => {
  const [file, catalogue] = await Promise.all([readJson("../cards.json"), readJson("../catalogue/catalogue.json")]);
  const words = once(async () => {
    const { Words } = await import("./words.js").catch(() => { throw new Error("The desk's search could not be loaded. Please try again."); });
    return new Words(catalogue);
  });
  return { cards: Array.isArray(file) ? file : file.cards, words };
});

/** Loads what the desk says to do in the months around the operation: see plan.js. */
export const openPlan = once(async () => (await readJson("../plan.json")).lines);

const IN_REPORT = 3; // cards
// "I have no card on this", as an agent says it in the visitor's language, without capitals and accents.
const HAS_NONE = /\bno (?:\w+ ){0,2}cards?\b|\b(?:not|dont|cant|cannot) (?:have |find |see )?(?:a|any) (?:\w+ ){0,2}cards?\b|\bkeine? (?:\w+ ){0,2}karten?\b|\b(?:ningun\w*|no (?:tengo|tenemos|hay)) (?:\w+ ){0,2}(?:fichas?|tarjetas?)\b|\b(?:aucune|pas de) (?:fiche|carte)s?\b|\b(?:nessuna|non (?:ho|abbiamo|c e)) (?:\w+ ){0,2}(?:sched[ae]|cart[ae])\b|\b(?:nenhum\w*|nao (?:tenho|temos|ha)) (?:\w+ ){0,2}(?:fichas?|cart\w+)\b|\b(?:zadnej|nie mam\w*) (?:\w+ ){0,2}kart\w*|\b(?:nicio|nu am\w*|nu exista) (?:\w+ ){0,2}(?:fis\w*|card\w*)|\bkart(?:im\w*)? yok\b|(?:没有|沒有).{0,8}卡/;
const CARDS = "looks for your words in its cards";

// What such a desk says about its guide and about who reads a question, by the AI that is on.
const GUIDE = {
  own: "I am an AI, not a person and not a doctor. I look for the cards that fit your question.",
  none: `No AI is on, and nobody sits here. The page ${CARDS}.`,
};
const PRIVACY = {
  free: "An AI reads what you type here, and looks for the cards that fit. We keep none of it.",
  own: "The AI that you have set up reads what you type here. It goes nowhere else.",
  none: `What you type stays on this page. No AI is on, so the page ${CARDS}.`,
};

/** Somebody who wants no AI has said so for as long as this tab is open, also when they load the page again. */
const NO_AI = "hundred-no-ai";
function wantsNoAi() {
  try {
    return sessionStorage.getItem(NO_AI) !== null;
  } catch { // a browser may keep nothing
    return false;
  }
}
function remember(off) {
  try {
    if (off) sessionStorage.setItem(NO_AI, "yes");
    else sessionStorage.removeItem(NO_AI);
  } catch { /* then it holds for this page */ }
}

// What the desk says about cards: what stands on them, and nothing else. With the words of the visitor
// it is the sentences that answer them. Without, or when no card is about it, it is their titles.
function sayCards(cards, { fits, words, typed, most = IN_REPORT }) {
  const lines = fits && words ? answersFrom(cards, words, typed) : cards.slice(0, most).map(({ ref, title }) => ({ ref, text: title }));
  const said = lines.map(({ ref, text }) => withReference(text, ref)).join(" ");
  return fits ? said : `${NO_CARD} The closest: ${said}`;
}

// A letter from our main page can have more than one question. Each of them names the joint, so it can be read alone, and
// brings cards of its own: the best one for each, and then the next best. Everything else is searched for as a whole.
function questionsIn(request, words) {
  const questions = sentencesOf(request).filter((sentence) => sentence.endsWith("?") && words.jointIn(sentence));
  return questions.length > 1 ? questions : [request];
}
const OF_EACH = 2; // cards
const inTurn = (lists) => [...new Set([...Array(OF_EACH).keys()].flatMap((i) => lists.flatMap((list) => list[i] ?? [])))];

/**
 * The search as an action for agents. For other sites it ends with a report, so that on our own
 * main page no second call to a model is needed: that page only takes the references. Other
 * sites' agents find everything about the cards next to it.
 *
 * :param name: "find_evidence" or "first_weeks"
 * :param description: what the search is for
 * :param about: what goes into the field "about"
 * :param facts(card): what the agent should know about a card besides its title
 * :param found(cards, fits, { words, request }): called with what was found for a request, and with a
 *     Words that has learnt it. fits is false when no card is about it and these only come closest
 * :param typed(): what the visitor typed, on the desk's own page. Code finds more with it than with
 *     the two words an agent makes of it. A request from another page has it in the field "about"
 * :param share: true for the bridge, where any site may use it
 */
export function searchAction({ name, description, about: field, facts, found = () => {}, typed = () => "", share = false }) {
  return {
    name,
    description,
    effect: "read",
    ...(share ? { availability: "bridge", callerOrigins: ["*"] } : {}),
    inputSchema: {
      type: "object",
      properties: {
        joint: { type: "string", enum: ["knee", "hip", "not said"], description: "knee or hip. If it is about both, or nobody said: not said." },
        about: { type: "string", description: field, maxLength: 200 },
      },
      required: ["about"],
      additionalProperties: false,
    },
    execute: async ({ joint, about }) => {
      const { cards, words: open } = await openShelf();
      const words = await open();
      const request = `${typed()} ${about}`.trim();
      await words.learn(request);
      const wanted = { joint: words.jointIn(request) ?? (joint === "not said" ? undefined : joint), about: request };
      const questions = questionsIn(request, words), isLetter = questions.length > 1;
      const fitting = isLetter ? inTurn(questions.map((about) => findCards(cards, words, { ...wanted, about }).slice(0, OF_EACH))) : findCards(cards, words, wanted);
      const fits = fitting.length > 0;
      const picked = fits ? fitting : closestCards(cards, words, wanted);
      found(picked, fits, { words, request });
      const report = (text) => (share ? { report: text } : {});
      const link = ({ ref }) => (share ? { link: new URL(`../#${ref}`, import.meta.url).href } : {});
      if (!picked.length) return { ...report(NO_CARD), cards: [], next: `${NO_CARD} Say so.` };
      return {
        ...report(sayCards(picked, { fits, ...(isLetter && { most: OF_EACH * questions.length }) })),
        cards: picked.map((card) => ({ reference: `[${card.ref}]`, title: card.title, ...facts(card), ...link(card) })),
        next: `${fits ? "Choose one to three." : `${NO_CARD} Say so, then name what comes closest.`} Answer with their references in square brackets, one or two short sentences${share ? ", and the links" : ""}.`,
      };
    },
  };
}

/**
 * The agents of such a desk, for its own page. Besides everything Agents offers:
 * cards   all cards of the desk
 * shown   the cards the last answer is about, best first; event "shown" when that changes
 */
export class CardDesk extends Agents {
  #shelf;
  #about = {};
  #hasFreeAi = false;
  #off = wantsNoAi();

  /**
   * base is the desk's address, search the desk's own part of searchAction and the name of its
   * agent. topicsOnly is true when the titles of its cards are no answers but name a topic. about is
   * what the desk says when somebody asks about the desk itself (Words.asksAboutThePage), and
   * notOurs what it says instead of advice. hasFreeAi is true where our free AI is on. The page
   * knows that before the agents have loaded, and says so.
   */
  static async open({ base, search: { agent, topicsOnly = false, ...search }, about, hasFreeAi = false }) {
    let desk = null;
    // The visitor's last words, what we have for them, and what the agent found.
    let last = { typed: "", words: null, fitting: [], known: null, asked: false, found: [], fits: true };
    const found = (cards, fits) => {
      Object.assign(last, { found: cards, fits });
      desk.show(cards.map((card) => card.ref));
    };
    // The agent picks cards, and the desk says what stands on them. A small model retells a
    // study as it likes: 95 people in Spain became "one person". What it says about a study
    // without naming the card, and with a figure in it, says nothing.
    const inOurWords = (said, { isStruck }) => {
      const named = new Set(referencesIn(said).map(({ ref }) => ref));
      // In the order of the search, which has the best one first.
      const cards = [...new Set([...last.found, ...desk.cards])].filter(({ ref }) => named.has(ref));
      const say = (some) => sayCards(some, topicsOnly ? last : { fits: last.fits });
      if (cards.length) return say(cards);
      // It has read the cards that were found, and none is about this.
      if (last.found.length && sentencesOf(said).some((sentence) => HAS_NONE.test(plain(sentence)))) return sayCards(last.found, { fits: false });
      // An answer that names no card may be about anything. What stands on the cards it found is about this.
      if (last.found.length && (last.fits || isStruck())) return say(last.found);
      if (isStruck()) return isStruck("calm") ? notHarmless(desk.language?.code) : NO_CARD;
      return isAdvice(said, { asked: last.asked, language: desk.language?.code, visitorText: desk.typed }) ? notOurs(about, desk.language) : null;
    };
    const actions = [searchAction({ ...search, found, typed: () => last.typed })];
    desk = new CardDesk({
      base,
      actions,
      prepare: async (typed) => {
        const have = await desk.#haveFor(typed).catch(() => ({ fitting: [], known: null, asked: false }));
        last = { typed, found: [], fits: true, ...have };
      },
      known: { [agent]: () => last.known },
      // Asked "How many people drive after 6 weeks?", small models say that they give no numbers,
      // and do not look.
      insist: { [agent]: (used, said) => (said && !used.size && last.fitting.length ? { tool: `website_${search.name}`, input: { about: last.typed } } : null) },
      instead: { [agent]: inOurWords },
      guardData: () => ({ cards: new Map(desk.cards.map((card) => [card.ref, card])), visitorText: desk.typed, names: desk.cards.map((card) => card.title) }),
    });
    desk.#shelf = await openShelf();
    desk.#about = about;
    desk.#hasFreeAi = hasFreeAi;
    return desk;
  }

  shown = [];

  /** As in Agents. Our free AI counts from the start, so the first message waits for the agents. */
  get mode() {
    const mode = super.mode, isFree = mode === "free" || (mode === "none" && !this.manifest && this.#hasFreeAi);
    if (!isFree) return mode;
    return this.#off ? "none" : "free";
  }

  /** Whether our free AI rests, because the visitor wants none. rest(false) wakes it. */
  get off() {
    return this.#off;
  }

  rest(off) {
    this.#off = off;
    remember(off);
    this.emit("change", { mode: this.mode });
  }

  get cards() {
    return this.#shelf.cards;
  }

  /** Everything the visitor typed here. */
  get typed() {
    return this.transcript.filter((line) => line.who === "visitor").map((line) => line.text).join("\n");
  }

  show(refs) {
    this.shown = [...new Set(refs)].map((ref) => this.cards.find((card) => card.ref === ref)).filter(Boolean);
    this.emit("shown", { cards: this.shown });
  }

  /** Sends the visitor's words, and shows the cards the answer names. */
  async send(text, options) {
    const turn = await super.send(text, options);
    const named = turn.parts.filter((part) => part.type === "card").map((part) => part.ref);
    if (named.length) this.show(named);
    return turn;
  }

  // The cards that fit, or what the desk says by itself: about the desk, and to somebody who asks
  // whether to have the operation. asked: whether that may be in what they ask.
  async #haveFor(typed) {
    const words = await this.#shelf.words();
    await words.learn(typed);
    return {
      words,
      fitting: findCards(this.cards, words, { joint: words.jointIn(typed) ?? undefined, about: typed }),
      known: words.asksWhetherToOperate(typed) ? notOurs(this.#about, this.language) : await this.#aboutItself(words, typed),
      asked: words.isAboutTheChoice(typed),
    };
  }

  async #aboutItself(words, typed) {
    const topic = words.asksAboutThePage(typed), { mode } = this;
    if (topic === "ai") return this.aboutTheAi();
    if (topic === "guide") return GUIDE[mode] ?? GUIDE.own;
    return this.#about[topic] ?? (words.asks("privacy", typed) ? PRIVACY[mode] : null);
  }

  /** Without an AI the same search still finds cards by key words. */
  async withoutAi(typed, code) {
    const { fitting, known } = await this.#haveFor(typed).catch(() => ({}));
    if (!fitting || known) return known ?? null;
    this.show(fitting.map((card) => card.ref));
    if (!fitting.length) return "I found no card for these words. All cards are on this page.";
    return `${code === "no-ai" ? "No AI is on, so" : "Meanwhile"} I looked for your words in the cards. These come closest.`;
  }
}
