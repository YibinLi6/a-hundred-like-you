// The agents of the main page: shared/agents bound to one visit.

import { Agents } from "../agents/agents.js";
import { callsForHelp } from "../agents/urgent.js";
import { readReference, referencesIn } from "../guard/references.js";
import { visitActions } from "./actions.js";
import { advises } from "./advice.js";
import { hospitalHint, hospitalLink, requestForHospital } from "./hospital-desk.js";
import { knownAnswer, latestWords, toolNeeded, toolsFor } from "./route.js";
import { learn, sentencesIn } from "./sentences.js";

// Without an example to copy: a small model sends the example.
const TOOL_NOTES = {
  evidence: "The evidence desk, another site. It knows the research on what helps before or after a new hip or knee. Ask about the one thing the visitor asked about.",
  recovery: "The recovery desk, another site. It knows official advice on getting ready and on the weeks after: stairs, living alone, driving, sleep, pain, the wound. Ask about the one thing the visitor asked about.",
  my_hospital_desk: "The desk for the visitor's own hospital, another site. It knows how things went for people operated on there. The visitor picks the hospital on the page. Ask how one goal went.",
};

const KEEP = "Keep"; // the word on the page's button, which the guide may name in quotes
const BY_WORDS = "I looked for key words in what you wrote. Please keep what fits and drop the rest.";
const NO_AI = "No AI is set up, so I matched your words one by one. I may have missed something.";

export class VisitAgents extends Agents {
  #visit;
  #named = []; // the references in the guide's last answer, until the visitor goes on
  #askedAt = new Set(); // the hospitals whose desks the guide has asked
  #isCalm = false; // the visitor has said that nothing urgent is happening

  /** base is the address of the page's folder, partners an open Partners. */
  constructor({ visit, base = new URL("./", document.baseURI).href, partners = visit.partners }) {
    super({
      base,
      actions: visitActions(visit, { isCalm: () => this.#isCalm }),
      guardData: () => ({ numbers: visit.numbers(), cards: visit.references(), visitorText: visit.text, names: [KEEP, ...[...visit.catalogue.questions, ...visit.cards].map(({ name, title }) => name ?? title)] }),
      context: {
        guide: (message) => ({ message, state: [pageState(visit), this.#answerIn()].filter(Boolean).join("\n") }),
        goal_finder: () => `${visit.joint ? `It is about the ${visit.joint}.\n` : ""}The visitor wrote:\n"""\n${latestWords(visit)}\n"""`,
        sheet_writer: () => `${forTheSheet(visit)}\nWrite the questions in ${this.language ? `${this.language.name} (${this.language.code})` : "the visitor's language"}.`,
      },
      toolNotes: TOOL_NOTES,
      offer: { guide: (tools, used) => toolsFor(visit, tools, { used, named: this.#named }) },
      insist: { guide: (used, said) => toolNeeded(visit, { used, said, named: this.#named }) },
      known: { guide: () => knownAnswer(visit, { named: this.#named, askedAt: this.#askedAt }) },
      instead: { guide: (said) => (advises(said, visit.finder.isAboutTheChoice(latestWords(visit))) ? sentencesIn(visit.finder.language).notOurs : null) },
      requests: { my_hospital_desk: (request) => requestForHospital(visit, request) },
      prepare: async (words) => {
        await learn(visit.finder.language);
        if (visit.finder.asksFor(words).includes("sheet")) await visit.gather();
      },
      linkFor: async (slot, { asked }) => hospitalLink(visit, partners, { asked }),
      linkHint: () => hospitalHint(visit),
      siteOf: (host) => partners?.siteOf(host, visit.hospital) ?? { kind: "partner", name: host },
      onPartnerReply: (reply) => {
        if (reply.site.kind === "hospital") this.#askedAt.add(reply.site.code);
        return showReply(visit, reply);
      },
    });
    this.#visit = visit;
    this.on("said", ({ who, parts }) => { if (who === "guide") this.#named = parts.flatMap(({ ref }) => ref ?? []); });
    visit.on("change", ({ what }) => { if (what === "scene") this.#named = []; });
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
    if (visit.goals.length || things() > before || !turn.ok || turn.urgent || turn.byWords || callsForHelp(turn.text)) return turn;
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
    const everyones = referencesIn(text).find(({ ref, question }) => ref.startsWith("count:") && this.#visit.shown(question)?.step === "everyone");
    if (!everyones) return text;
    const say = sentencesIn(this.#visit.finder.language);
    return `${say.figureOf(this.#visit.questions.get(everyones.question), "everyone")} ${say.tooFew}`;
  }

  /** Without an AI, or when it failed, key words still find goals. */
  withoutAi(words, code) {
    const { understood, say } = this.#visit.matchWords(words);
    const wasAQuestion = code !== "no-ai" && this.#visit.goals.length > 0;
    if (!understood) return wasAQuestion ? null : say;
    return code === "no-ai" ? `${NO_AI} Please keep what fits and drop the rest.` : BY_WORDS;
  }
}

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

// --- What a partner's reply does to the page ------------------------------------------------------

// Only references count, and only those the asked site may give: E cards from the evidence
// desk, H cards from the recovery desk, a hospital's own figures from its own desk.
async function showReply(visit, { site, request, refs, failed }) {
  if (failed) return {};
  if (site.kind === "hospital") return showFigures(visit, site, { request, refs });
  const letter = { evidence: "E", recovery: "H" }[site.kind];
  const { shown } = await visit.showCards(refs.filter((ref) => letter && readReference(ref)?.kind === "card" && ref.startsWith(letter)).slice(0, 4));
  return { shown: visit.cards.filter((card) => shown.includes(card.ref)).map(({ ref, title }) => ({ ref, title })) };
}

async function showFigures(visit, site, { request, refs }) {
  const say = sentencesIn(visit.finder.language);
  const named = refs.filter((ref) => ref.startsWith(`${site.code}:`));
  // Our request names a question, so the page knows which figure to fetch when the desk forgot it.
  const { asked, unasked } = visit.finder.readRequest(request, visit.joint ?? undefined);
  const [closest] = asked.length ? [] : unasked.flatMap((one) => one.closest);
  const wanted = named.length ? named.slice(0, 2) : asked.slice(0, 1).map((id) => `${site.code}:${id}`);
  const figures = (await Promise.all(wanted.map((ref) => visit.showHospital(ref)))).filter(Boolean);
  const shown = figures.filter(({ ok }) => ok).map(({ ref, question }) => ({ ref, title: visit.questions.get(question).name }));
  if (closest) return { shown, tell: `${say.notAsked} ${say.closestTo(visit.questions.get(closest))}` };
  if (!figures.length) return {};
  return { shown, tell: [...new Set(figures.map((figure) => say.atHospital(visit.questions.get(figure.question), figure, figures.length === 1)))].join(" ") };
}
