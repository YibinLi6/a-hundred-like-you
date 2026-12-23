// The agents of the main page: shared/agents bound to one visit.

import { Agents } from "../agents/agents.js";
import { speaksOfData } from "../agents/caption.js";
import { callsForHelp } from "../agents/help.js";
import { isAdvice, notHarmless } from "../agents/no-advice.js";
import { referencesIn } from "../guard/references.js";
import { visitActions } from "./actions.js";
import { hospitalHint, hospitalMeant, requestForHospital } from "./hospital-desk.js";
import { learnLife } from "./life.js";
import { Offers } from "./offers.js";
import { showReply } from "./replies.js";
import { requestForDesk } from "./requests.js";
import { findsGoals, knownAnswer, latestWords, toolNeeded, toolsFor } from "./route.js";
import { learn, sentencesIn, withTheTaps, worriesOf } from "./sentences.js";

// Without an example to copy: a small model sends the example.
const TOOL_NOTES = {
  evidence: "The evidence desk, another site. It knows the research on what helps before or after a new hip or knee. Ask about the one thing the visitor asked about.",
  recovery: "The recovery desk, another site. It knows official advice on getting ready and on the weeks after: stairs, living alone, driving, sleep, pain, the wound. Ask about the one thing the visitor asked about.",
  my_hospital_desk: "The desk for the visitor's own hospital, another site. It knows how things went for people operated on there. The visitor picks the hospital on the page. Ask how one goal went.",
};

const KEEP = "Keep"; // the word on the page's button, which the guide may name in quotes
const BY_WORDS = "I looked for key words in what you wrote. Please keep what fits and drop the rest.";
const NO_AI = "No AI is set up, so I matched your words one by one. I may have missed something.";

// The first call of an hour can take ten seconds, until the model is there. Nobody has to wait so long
// for goals that our own words are sure of. An AI of the visitor's own may think first, or run on a slow
// computer. In milliseconds.
const PATIENCE = { free: 5_000, own: 12_000 };
const NOTHING_NEW = { emergency: "no", joint: "not said", goals: [], unasked: [], also: [] }; // then the words count

/** It has one more event than the others: "offers", when the guide offers to ask something else. */
export class VisitAgents extends Agents {
  #visit;
  #offers;
  #offered = "[]"; // the offers, as the page last heard of them
  #named = []; // the references in the guide's last answer, until the visitor goes on
  #askedAt = new Set(); // the hospitals whose desks the guide has asked
  #isCalm = false; // the visitor has said that nothing urgent is happening
  #guessed = null; // the code of the hospital that only their words named so far
  #notMeant = new Set(); // hospitals they said they did not mean

  /** base is the address of the page's folder, partners an open Partners. */
  constructor({ visit, base = new URL("./", document.baseURI).href, partners = visit.partners }) {
    super({
      base,
      actions: visitActions(visit, { isCalm: () => this.#isCalm, notice: (also) => this.#offers.notice(latestWords(visit), also) }),
      guardData: () => ({
        numbers: visit.numbers(),
        cards: cardsOf(visit),
        visitorText: visit.text,
        names: [KEEP, ...[...visit.catalogue.questions, ...visit.cards].map(({ name, title }) => name ?? title)],
        told: sentencesOnPage(visit).join("\n"),
      }),
      context: {
        guide: (message) => ({ message, state: [pageState(visit), this.#answerIn()].filter(Boolean).join("\n") }),
        goal_finder: () => `${visit.joint ? `It is about the ${visit.joint}.\n` : ""}The visitor wrote:\n"""\n${latestWords(visit)}\n"""`,
        sheet_writer: () => `${forTheSheet(visit)}\nWrite the questions in ${this.language ? `${this.language.name} (${this.language.code})` : "the visitor's language"}.`,
      },
      toolNotes: TOOL_NOTES,
      offer: { guide: (tools, used) => toolsFor(visit, tools, { used, named: this.#named }) },
      insist: { guide: (used, said) => toolNeeded(visit, { used, said, named: this.#named }) },
      known: { guide: () => knownAnswer(visit, { named: this.#named, askedAt: this.#askedAt }) },
      instead: {
        guide: (said, { isStruck }) => {
          const { finder, text: visitorText } = visit;
          const { notOurs, whatThisIs, noRanking } = sentencesIn(finder.language);
          if (speaksOfData(said)) return whatThisIs;
          if (isStruck("calm")) return notHarmless(finder.language);
          if (isStruck("praise")) return noRanking;
          return isAdvice(said, { asked: finder.isAboutTheChoice(latestWords(visit)), language: finder.language, visitorText }) ? notOurs : null;
        },
      },
      requests: {
        my_hospital_desk: (request) => requestForHospital(visit, request),
        evidence: (request) => requestForDesk(visit, "evidence", request),
        recovery: (request) => requestForDesk(visit, "recovery", request),
      },
      whenSlow: {
        goal_finder: () => (findsGoals(visit, { onlyStrong: true })
          ? { after: PATIENCE[this.mode], tool: "website_propose_goals", input: NOTHING_NEW, say: sentencesIn(visit.finder.language).slow } : null),
      },
      prepare: async (words) => {
        await Promise.all([prepare(visit, words), learnLife(visit.finder, words)]);
        this.#offers.notice(words);
      },
      slots: { guide: ["my_hospital_desk"] },
      linkFor: async (slot, { asked }) => this.#hospitalFor({ asked }),
      linkHint: () => hospitalHint(visit, { notMeant: this.#notMeant }),
      siteOf: (host) => {
        const site = partners?.siteOf(host, visit.hospital) ?? { kind: "partner", name: host };
        return site.kind === "hospital" && site.code === this.#guessed ? { ...site, guessed: true } : site;
      },
      onPartnerReply: (reply) => {
        if (reply.site?.kind === "hospital") this.#settleHospital(reply);
        else if (reply.site && !reply.failed) this.#offers.settle(reply.site.kind, reply.request);
        return showReply(visit, reply);
      },
    });
    this.#visit = visit;
    this.#offers = new Offers(visit);
    this.on("said", ({ who, parts }) => { if (who === "guide") this.#named = parts.flatMap(({ ref }) => ref ?? []); });
    this.on("change", () => this.#tellOffers());
    visit.on("change", ({ what }) => {
      if (what === "scene") this.#named = [];
      this.#tellOffers();
    });
  }

  // --- What it offers to ask ----------------------------------------------------------------------

  /**
   * What the guide would ask other sites, for a yes or a no: [{ id, quote, request, site }]. quote is what
   * the visitor wrote that it is about, or null when it is about one of their goals. request goes out as it
   * is. Without an AI there are none.
   */
  get offers() {
    const { partners } = this.#visit;
    if (!partners || this.mode === "none") return [];
    return this.#offers.open.map(({ desk, ...offer }) => ({ ...offer, site: partners.desk(desk) })).filter(({ site }) => site);
  }

  /** Asks what the visitor said yes to: offers, by their ids. Returns what send() returns. */
  async ask(ids, options = {}) {
    const taken = this.busy ? [] : this.#offers.take(ids);
    const { unanswered, ...turn } = await this.askSites(taken.map(({ desk, request }) => ({ tool: desk, host: this.#visit.partners.desk(desk).host, request })), options);
    this.#offers.putBack(taken.filter(({ request }) => unanswered.some((one) => one.request === request)));
    this.#tellOffers();
    return turn;
  }

  /** The visitor would rather not ask these. */
  decline(ids) {
    this.#offers.decline(ids);
    this.#tellOffers();
  }

  #tellOffers() {
    const now = JSON.stringify(this.offers);
    if (now === this.#offered) return;
    this.#offered = now;
    this.emit("offers", {});
  }

  snapshot() {
    return { ...super.snapshot(), offers: this.#offers.snapshot() };
  }

  restore({ offers, ...rest }) {
    super.restore(rest);
    this.#offers.restore(offers);
  }

  // --- The hospital --------------------------------------------------------------------------------

  // The address of the desk for the hospital they mean, or null when the page has to ask for it.
  #hospitalFor({ asked }) {
    const meant = hospitalMeant(this.#visit, { asked, notMeant: this.#notMeant });
    if (!meant) return null;
    if (asked) this.#guessed = null;
    if (meant.code !== this.#visit.hospital?.code) {
      this.#visit.setHospital(meant.code);
      this.#guessed = meant.code;
    }
    return this.#visit.partners.deskNetwork(meant);
  }

  // A hospital that was only guessed is the right one when they send something there.
  #settleHospital({ site: { code }, declined, another }) {
    if (!declined) this.#askedAt.add(code);
    if (another) {
      this.#notMeant.add(code);
      this.#visit.setHospital(null);
    }
    if (another || !declined) this.#guessed = null;
  }

  // Small models answer in English unless the language has a name.
  #answerIn() {
    const { name, code } = this.language ?? {};
    return name && code !== "en" ? `The visitor writes in ${name}. Answer in ${name}.` : "";
  }

  /** Takes what the visitor typed, with or without AI. Returns what Agents.send returns. */
  async send(text, options = {}) {
    if (this.busy) return super.send(text, options);
    const visit = this.#visit;
    if (!options.goOn) visit.say(text); // keeps it, unless it is empty or holds a key
    const things = () => visit.goals.length + visit.references().length;
    const before = things();
    this.#isCalm = options.goOn === true;
    const turn = await super.send(text, options);
    if (turn.urgent) visit.reword(turn.urgent.rest);
    if (visit.goals.length || things() > before || !turn.ok || turn.urgent || turn.byWords || turn.asked || callsForHelp(turn.text)) return turn;
    // The AI answered and put nothing on the page. If the words leave no doubt, the page does.
    if (!visit.matchWords().understood) return turn;
    this.note(BY_WORDS);
    const parts = [{ type: "text", text: BY_WORDS }];
    options.onCaption?.(parts, { final: true });
    return { ...turn, parts, text: BY_WORDS, byWords: true };
  }

  // The guide speaks of people like the visitor. When there are too few of them, the figure is
  // everyone's, and only the page may say so: it would tell the AI something about the taps.
  finished(text) {
    const known = withTheTaps(this.#visit, text);
    if (known !== text) return known;
    const { finder, goals, joint } = this.#visit;
    const say = sentencesIn(finder.language);
    // Whoever has tapped "My hip" while the guide was writing is not asked for it once more.
    if (joint && text.includes(say.whichJoint)) return text.replace(say.whichJoint, say.keep(goals.filter(({ question }) => question).length > 1));
    const everyones = referencesIn(text).find(({ ref, question }) => ref.startsWith("count:") && this.#visit.shown(question)?.step === "everyone");
    if (!everyones) return text;
    return `${say.figureOf(this.#visit.questions.get(everyones.question), "everyone")} ${say.tooFew}`;
  }

  /** Without an AI, or when it failed, key words still find goals, and the page knows a few answers. */
  async withoutAi(words, code) {
    const { understood, say } = this.#visit.matchWords(words);
    const wasAQuestion = code !== "no-ai" && this.#visit.goals.length > 0;
    if (!understood) {
      await prepare(this.#visit, words);
      return knownAnswer(this.#visit, { named: this.#named, askedAt: this.#askedAt }) ?? (wasAQuestion ? null : say);
    }
    return code === "no-ai" ? `${NO_AI} Please keep what fits and drop the rest.` : BY_WORDS;
  }
}

// Loads what code needs to answer by itself.
async function prepare(visit, words) {
  const { finder, joint } = visit;
  await Promise.all([learn(finder.language), finder.learn(words)]);
  if (finder.asksFor(words).includes("sheet")) await visit.gather();
  if (finder.asks("wrong", words)) await visit.countEveryone(worriesOf(joint));
}

const cardsOf = (visit) => new Map([...visit.references().map((ref) => [ref, null]), ...visit.cards.map((card) => [card.ref, card])]);

// --- What the agents know about the page ---------------------------------------------------------

// Never a tap, never a count, and nothing that depends on one: the sentence on stage has a
// reference where the figure stands, and it is the same for everybody.
export function pageState(visit) {
  const { joint, goals, sheet } = visit.describe();
  const goal = ({ id, quote, question, closest = [], state }) =>
    `${id} "${quote ?? visit.questions.get(question).name}" ${question ?? `(nobody was asked; closest ${closest.join(", ") || "none"})`}${state === "kept" ? "" : " (not kept yet)"}`;
  return [
    "The page right now, for you to know. The visitor sees it, so do not describe it.",
    `Joint: ${joint}. ${goals.length ? `Goals: ${goals.map(goal).join("; ")}.` : "No goals yet."}`,
    `On screen: ${onScreen(visit)}`,
    visit.cards.length ? `Cards: ${visit.cards.map(({ ref, title }) => `[${ref}] ${title}`).join("; ")}.` : "",
    `Sheet: ${sheet}.`,
  ].filter(Boolean).join("\n");
}

// What the page says of the goals and of the question on stage. Some have a time in them: "on no
// more than one or two nights in four weeks".
function sentencesOnPage(visit) {
  const ids = new Set([...visit.goals.map(({ question }) => question), visit.question]);
  return [...ids].flatMap((id) => visit.questions.get(id) ?? []).map((question) => sentencesIn("en").figureOf(question, "everyone"));
}

function onScreen(visit) {
  const shown = visit.scene === "answer" && visit.shown(visit.question);
  if (shown) return sentencesIn("en").figureOf(visit.questions.get(visit.question), shown.asked);
  return {
    arrive: "the start, with a box for what they want to do again.",
    heard: "the goals, for them to keep or drop.",
    about: "a few questions about them, to answer by tapping.",
    answer: "the desks are counting.",
    sheet: "the sheet for the appointment.",
  }[visit.scene];
}

function forTheSheet(visit) {
  return [
    `The visitor wrote: "${visit.words.join(" ").slice(0, 600)}"`,
    "The list:",
    ...visit.material().map(({ id, about, asked, ask }) => `${id} | ${about}${asked ? "" : ", nobody was asked about this"} | ${ask}`),
  ].join("\n");
}
