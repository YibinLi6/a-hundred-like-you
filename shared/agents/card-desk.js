// The evidence desk and the recovery desk: a shelf of cards and an agent that picks from it.
// The same search serves the desk's own page and, through the bridge, every other site.

import { Agents } from "./agents.js";
import { joined, sentencesOf } from "./caption.js";
import { answersFrom, findCards, NO_CARD } from "./cards.js";
import { LanguageFiles } from "./language-files.js";
import { languageNamed } from "./language.js";
import { isAdvice, notHarmless, notOurs } from "./no-advice.js";
import { plain } from "./phrases.js";
import { withReference } from "./told.js";
import { learnCards } from "./topics.js";
import { referencesIn } from "../guard/references.js";

async function readJson(path) {
  const reply = await fetch(new URL(path, import.meta.url), { credentials: "omit" });
  if (!reply.ok) throw new Error("The desk's cards could not be loaded. Please reload the page.");
  return reply.json();
}

// Loads something once, and tries again when that failed.
function once(load) {
  let loaded = null;
  return () =>
    (loaded ??= load().catch((error) => {
      loaded = null;
      throw error;
    }));
}

/** Loads the desk's shelf: { cards, words() }. The key words follow when somebody asks something. */
export const openShelf = once(async () => {
  const [file, catalogue] = await Promise.all([readJson("../cards.json"), readJson("../catalogue/catalogue.json")]);
  const words = once(async () => {
    const { Words } = await import("./words.js").catch(() => {
      throw new Error("The desk's search could not be loaded. Please try again.");
    });
    await learnCards();
    return new Words(catalogue);
  });
  return { cards: Array.isArray(file) ? file : file.cards, words };
});

/** Loads what the desk says to do in the months around the operation: see plan.js. */
export const openPlan = once(async () => (await readJson("../plan.json")).lines);

const IN_REPORT = 3; // cards
// "I have no card on this", as an agent says it in the visitor's language, without capitals and accents.
const HAS_NONE =
  /\bno (?:\w+ ){0,2}cards?\b|\b(?:not|dont|cant|cannot) (?:have |find |see )?(?:a|any) (?:\w+ ){0,2}cards?\b|\bkeine? (?:\w+ ){0,2}karten?\b|\b(?:ningun\w*|no (?:tengo|tenemos|hay)) (?:\w+ ){0,2}(?:fichas?|tarjetas?)\b|\b(?:aucune|pas de) (?:fiche|carte)s?\b|\b(?:nessuna|non (?:ho|abbiamo|c e)) (?:\w+ ){0,2}(?:sched[ae]|cart[ae])\b|\b(?:nenhum\w*|nao (?:tenho|temos|ha)) (?:\w+ ){0,2}(?:fichas?|cart\w+)\b|\b(?:zadnej|nie mam\w*) (?:\w+ ){0,2}kart\w*|\b(?:nicio|nu am\w*|nu exista) (?:\w+ ){0,2}(?:fis\w*|card\w*)|\bkart(?:im\w*)? yok\b|(?:没有|沒有).{0,8}卡/;

/** What such a desk says by itself. Whoever writes in another language gets the line for it from the page (see wordsIn). */
export const SAYS = {
  // About its guide and about who reads a question, by the AI that is on.
  guide: {
    own: "I am an AI, not a person and not a doctor. I look for the cards that fit your question.",
    none: "No AI is on, and nobody sits here. The page looks for your words in its cards.",
  },
  privacy: {
    free: "An AI reads what you type here, and looks for the cards that fit. We keep none of it.",
    own: "The AI that you have set up reads what you type here. It goes nowhere else.",
    none: "What you type stays on this page. No AI is on, so the page looks for your words in its cards.",
  },
  noCard: NO_CARD,
  closest: "The closest:",
  // When no AI answers: it looks for the words itself.
  nothing: "I found no card for these words. All cards are on this page.",
  byWords: "No AI is on, so I looked for your words in the cards. These come closest.",
  meanwhile: "Meanwhile I looked for your words in the cards. These come closest.",
};

/** Somebody who wants no AI has said so for as long as this tab is open, also when they load the page again. */
const NO_AI = "hundred-no-ai";
function wantsNoAi() {
  try {
    return sessionStorage.getItem(NO_AI) !== null;
  } catch {
    // a browser may keep nothing
    return false;
  }
}
function remember(off) {
  try {
    if (off) sessionStorage.setItem(NO_AI, "yes");
    else sessionStorage.removeItem(NO_AI);
  } catch {
    /* then it holds for this page */
  }
}

// What the desk says about cards: what stands on them, and nothing else. With the words of the visitor
// it is the sentences that answer them, and without them the titles. `say` puts a sentence into the visitor's language.
function sayCards(cards, { words, typed, most = IN_REPORT, say = (text) => text } = {}) {
  const lines = words
    ? answersFrom(cards, words, typed)
    : cards.slice(0, most).map(({ ref, title }) => ({ ref, text: title }));
  return joined(lines.map(({ ref, text }) => withReference(say(text), ref)));
}

// A letter from our main page can have more than one question. Each of them names the joint, so it can be read alone, and
// brings cards of its own: the best one for each, and then the next best. Everything else is searched for as a whole.
function questionsIn(request, words) {
  const questions = sentencesOf(request).filter((sentence) => sentence.endsWith("?") && words.jointIn(sentence));
  return questions.length > 1 ? questions : [request];
}
const OF_EACH = 2; // cards
const inTurn = (lists) => [
  ...new Set([...Array(OF_EACH).keys()].flatMap((i) => lists.flatMap((list) => list[i] ?? []))),
];

/**
 * The search as an action for agents. For other sites it ends with a report, so that on our own
 * main page no second call to a model is needed: that page only takes the references. Other
 * sites' agents find everything about the cards next to it.
 *
 * :param name: "find_evidence" or "first_weeks"
 * :param description: what the search is for
 * :param about: what goes into the field "about"
 * :param facts(card): what the agent should know about a card besides its title
 * :param back: for a desk that may ask something back, with asks-back.js: { field, QUESTIONS, cardFor, questionFor }. field
 *     tells the agent what it can ask
 * :param found(cards, { words, request, question }): called with the cards that were found for a request, and with
 *     a Words that has learnt it. question is what the desk asks back, by its id, or null
 * :param typed(): what the visitor typed, on the desk's own page. Code finds more with it than with
 *     the two words an agent makes of it. A request from another page has it in the field "about"
 * :param share: true for the bridge, where any site may use it
 */
export function searchAction({
  name,
  description,
  about: field,
  facts,
  back = null,
  found = () => {},
  typed = () => "",
  share = false,
}) {
  return {
    name,
    description,
    effect: "read",
    ...(share ? { availability: "bridge", callerOrigins: ["*"] } : {}),
    inputSchema: {
      type: "object",
      properties: {
        joint: {
          type: "string",
          enum: ["knee", "hip", "not said"],
          description: "knee or hip. If it is about both, or nobody said: not said.",
        },
        about: { type: "string", description: field, maxLength: 200 },
        ...(back && { ask_back: { type: "string", description: back.field } }),
      },
      required: ["about"],
      additionalProperties: false,
    },
    execute: async ({ joint, about, ask_back: wish }) => {
      const { cards, words: open } = await openShelf();
      const words = await open();
      const request = `${typed()} ${about}`.trim();
      await words.learn(request);
      const wanted = { joint: words.jointIn(request) ?? (joint === "not said" ? undefined : joint), about: request };
      // An agent often repeats what they typed. That makes one question no two, which would each be read without the rest.
      const questions = questionsIn(typed() || about, words),
        isLetter = questions.length > 1,
        answer = back?.cardFor(request);
      const forEach = isLetter
        ? inTurn(questions.map((about) => findCards(cards, words, { ...wanted, about }).slice(0, OF_EACH)))
        : [];
      const picked = answer
        ? cards.filter(({ ref }) => ref === answer)
        : forEach.length
          ? forEach
          : findCards(cards, words, wanted);
      // Whoever answers us is asked nothing more, and neither is a site that only sends key words.
      const mayAsk = picked.length > 0 && !answer && (!share || /[?？]/.test(request)),
        question = (mayAsk && back?.questionFor(request, picked, wish)) || null;
      found(picked, { words, request, question });
      const report = (text) => (share ? { report: text } : {});
      const link = ({ ref }) => (share ? { link: new URL(`../#${ref}`, import.meta.url).href } : {});
      if (!picked.length) return { ...report(NO_CARD), cards: [], next: `${NO_CARD} Say so.` };
      return {
        ...report(
          joined([
            sayCards(picked, isLetter ? { most: OF_EACH * questions.length } : {}),
            question ? back.QUESTIONS[question].asks : "",
          ]),
        ),
        cards: picked.map((card) => ({ reference: `[${card.ref}]`, title: card.title, ...facts(card), ...link(card) })),
        next: `Choose one to three. Answer with their references in square brackets, one or two short sentences${share ? ", and the links" : ""}.`,
      };
    },
  };
}

/**
 * The agents of such a desk, for its own page. Besides everything Agents offers:
 * cards     all cards of the desk
 * shown     the cards the last answer is about, best first; event "shown" when that changes
 * question  what the desk would ask back after that answer, by its id in asks-back.js, or null
 */
export class CardDesk extends Agents {
  #shelf;
  #back = null;
  #about = {};
  #hasFreeAi = false;
  #off = wantsNoAi();
  #ofThePage = null; // its language, when that isn't English
  #lines; // what the desk and its cards say in other languages, by the English text

  /**
   * base is the desk's address, search the desk's own part of searchAction and the name of its
   * agent. topicsOnly is true when the titles of its cards are no answers but name a topic. about is
   * what the desk says when somebody asks about the desk itself (Words.asksAboutThePage), and
   * notOurs what it says instead of advice. hasFreeAi is true where our free AI is on. The page
   * knows that before the agents have loaded, and says so. language is the code of the language that
   * the page is in, and wordsIn(code) fetches what the desk and its cards say in another one, by the
   * English text, or null when the desk has none of it.
   */
  static async open({
    base,
    search: { agent, topicsOnly = false, ...search },
    about,
    hasFreeAi = false,
    language = "en",
    wordsIn = async () => null,
  }) {
    let desk = null;
    // The visitor's last words, what we have for them, and what the agent found.
    let last = { typed: "", words: null, fitting: [], known: null, asked: false, found: [] };
    const found = (cards, { question }) => {
      Object.assign(last, { found: cards, hasLooked: true });
      desk.question = question;
      desk.show(cards.map((card) => card.ref));
    };
    // The agent picks cards, and the desk says what stands on them. A small model retells a
    // study as it likes: 95 people in Spain became "one person". What it says about a study
    // without naming the card, and with a figure in it, says nothing.
    const inOurWords = (said, { isStruck }) => {
      const named = new Set(referencesIn(said).map(({ ref }) => ref));
      // In the order of the search, which has the best one first.
      const cards = [...new Set([...last.found, ...desk.cards])].filter(({ ref }) => named.has(ref));
      const say = (text) => desk.inTheirs(text),
        sayAbout = (some) => sayCards(some, { ...(topicsOnly && last), say });
      if (cards.length) return sayAbout(cards);
      // It has read the cards that were found, and none is about this.
      if (last.found.length && sentencesOf(said).some((sentence) => HAS_NONE.test(plain(sentence)))) {
        desk.question = null; // it belongs to cards that fit
        return joined([say(SAYS.noCard), say(SAYS.closest), sayCards(last.found, { say })]);
      }
      // An answer that names no card may be about anything. What stands on the cards it found is about this.
      if (last.found.length) return sayAbout(last.found);
      // What it looked for was on no card, and what the visitor typed is.
      if (last.hasLooked && last.fitting.length) return sayAbout(last.fitting);
      if (isStruck()) return isStruck("calm") ? notHarmless(desk.language?.code) : say(SAYS.noCard);
      return isAdvice(said, { asked: last.asked, language: desk.language?.code, visitorText: desk.typed })
        ? notOurs(about, desk.language)
        : null;
    };
    const actions = [searchAction({ ...search, found, typed: () => last.typed })];
    desk = new CardDesk({
      base,
      actions,
      prepare: async (typed) => {
        const have = await desk.#haveFor(typed).catch(() => ({ fitting: [], known: null, asked: false }));
        last = { typed, found: [], ...have };
      },
      known: { [agent]: () => last.known },
      // Asked "How many people drive after 6 weeks?", small models say that they give no numbers,
      // and do not look.
      insist: {
        [agent]: (used, said) =>
          said && !used.size && last.fitting.length
            ? { tool: `website_${search.name}`, input: { about: last.typed } }
            : null,
      },
      instead: { [agent]: (...given) => (last.said = inOurWords(...given)) },
      // The guard reads the cards in English. So it is told what the desk has just said of them in another language.
      guardData: () => ({
        cards: new Map(desk.cards.map((card) => [card.ref, card])),
        visitorText: desk.typed,
        names: desk.cards.map((card) => card.title),
        told: last.said,
      }),
    });
    desk.#shelf = await openShelf();
    desk.#back = search.back ?? null;
    desk.#about = about;
    desk.#hasFreeAi = hasFreeAi;
    desk.#ofThePage = language === "en" ? null : languageNamed(language);
    desk.#lines = new LanguageFiles(
      null,
      async (code) => ({ default: await wordsIn(code) }),
      (code) => `What this desk says in "${code}" did not load, so an AI has to translate it.`,
    );
    return desk;
  }

  shown = [];
  question = null; // its agent decides that with its search, and code without one

  /** As in Agents. Our free AI counts from the start, so the first message waits for the agents. */
  get mode() {
    const mode = super.mode,
      isFree = mode === "free" || (mode === "none" && !this.manifest && this.#hasFreeAi);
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

  /** As in Agents. One word alone can be too little to know a language by. Then it is that of the page. */
  get language() {
    return super.language ?? this.#ofThePage;
  }

  /** An English text of the desk or of its cards in the visitor's language. A sentence without a line stays as it is. */
  inTheirs(text) {
    const lines = this.#lines.get(this.language?.code);
    return lines ? (lines[text] ?? joined(sentencesOf(text).map((sentence) => lines[sentence] ?? sentence))) : text;
  }

  /** Everything the visitor typed here. */
  get typed() {
    return this.transcript
      .filter((line) => line.who === "visitor")
      .map((line) => line.text)
      .join("\n");
  }

  show(refs) {
    this.shown = [...new Set(refs)].map((ref) => this.cards.find((card) => card.ref === ref)).filter(Boolean);
    this.emit("shown", { cards: this.shown });
  }

  /** Sends the visitor's words, and shows the cards the answer names. */
  async send(text, options) {
    this.question = null;
    const turn = await super.send(text, options);
    const named = turn.parts.filter((part) => part.type === "card").map((part) => part.ref);
    if (named.length) this.show(named);
    return turn;
  }

  // The cards that fit, or what the desk says by itself: about the desk, and to somebody who asks
  // whether to have the operation. asked: whether that may be in what they ask.
  async #haveFor(typed) {
    const words = await this.#shelf.words();
    await Promise.all([words.learn(typed), this.#lines.learn([this.language?.code])]);
    return {
      words,
      fitting: findCards(this.cards, words, { joint: words.jointIn(typed) ?? undefined, about: typed }),
      known: words.asksWhetherToOperate(typed)
        ? notOurs(this.#about, this.language)
        : await this.#aboutItself(words, typed),
      asked: words.isAboutTheChoice(typed),
    };
  }

  async #aboutItself(words, typed) {
    const topic = words.asksAboutThePage(typed),
      { mode } = this;
    if (topic === "ai") return this.aboutTheAi();
    const says =
      topic === "guide"
        ? (SAYS.guide[mode] ?? SAYS.guide.own)
        : (this.#about[topic] ?? (words.asks("privacy", typed) ? SAYS.privacy[mode] : null));
    return says && this.inTheirs(says);
  }

  /** Without an AI the same search still finds cards by key words. */
  async withoutAi(typed, code) {
    const { fitting, known } = await this.#haveFor(typed).catch(() => ({}));
    if (!fitting || known) return known ?? null;
    this.show(fitting.map((card) => card.ref));
    this.question = (fitting.length && this.#back?.questionFor(typed, fitting)) || null;
    return this.inTheirs(!fitting.length ? SAYS.nothing : code === "no-ai" ? SAYS.byWords : SAYS.meanwhile);
  }
}
