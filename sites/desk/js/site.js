// The agents of one hospital's desk, for its own page. The page lives in the desk's folder,
// such as /rrf/.

import { Agents } from "../agents/agents.js";
import { isAdvice, notOurs } from "../agents/no-advice.js";
import { aboutDesk, asksAboutPeople, openOutcome, outcomeAction, questionsFor } from "./outcome.js";

/**
 * Besides everything Agents offers:
 * outcome   what the desk knows: { code, name, statement, catalogue, words, figures }
 * shown     the ids of the questions the last answer is about; event "shown" when that changes
 */
export class OutcomeDesk extends Agents {
  static async open({ base = new URL("./", document.baseURI).href } = {}) {
    const outcome = openOutcome(base);
    let desk = null;
    const actions = [outcomeAction({ outcome: () => outcome, found: (ids) => desk.show(ids) })];
    let asked = "";
    desk = new OutcomeDesk({
      base,
      actions,
      prepare: async (typed) => {
        asked = typed;
        await desk.outcome.words.learn(typed);
      },
      known: { desk: () => desk.#aboutItself(asked) },
      // Small models say that they have no figures, and do not look.
      insist: { desk: (used, said) => (said && !used.size && asksAboutPeople(desk.outcome, asked) ? { tool: "website_how_did_it_go", input: { about: asked } } : null) },
      instead: { desk: (said) => (isAdvice(said, { asked: desk.outcome.words.isAboutTheChoice(asked), language: desk.language?.code, visitorText: desk.typed }) ? notOurs(aboutDesk(desk.outcome), desk.language) : null) },
      guardData: () => ({ cards: desk.references, visitorText: desk.typed, names: desk.outcome.catalogue.questions.map(({ name }) => name) }),
    });
    desk.outcome = await outcome;
    desk.references = desk.outcome.catalogue.questions.map(({ id }) => `${desk.outcome.code}:${id}`);
    return desk;
  }

  shown = [];

  /** Everything the visitor typed here. */
  get typed() {
    return this.transcript.filter((line) => line.who === "visitor").map((line) => line.text).join("\n");
  }

  show(questionIds) {
    this.shown = [...new Set(questionIds)];
    this.emit("shown", { questions: this.shown });
  }

  /** Sends the visitor's words, and shows the figures the answer names. */
  async send(text, options) {
    const turn = await super.send(text, options);
    const named = turn.parts.filter((part) => part.type === "card").map((part) => part.ref.slice(part.ref.indexOf(":") + 1));
    if (named.length) this.show(named);
    return turn;
  }

  // What the desk says by itself: about the desk, and to somebody who asks whether to have the
  // operation. Or null.
  #aboutItself(typed) {
    const { words } = this.outcome;
    const about = aboutDesk(this.outcome);
    return words.asksWhetherToOperate(typed) ? notOurs(about, this.language) : about[words.asksAboutThePage(typed)] ?? null;
  }

  /** Without an AI, key words still find the question. */
  async withoutAi(words, code) {
    await this.outcome.words.learn(words);
    const about = this.#aboutItself(words);
    if (about) return about;
    const { ids } = questionsFor(this.outcome, words);
    this.show(ids);
    if (!ids.length) return "Nobody was asked about this. All questions are on this page.";
    return `${code === "no-ai" ? "No AI is set up, so" : "Meanwhile"} I looked for key words. This comes closest.`;
  }
}

export const openDesk = (options) => OutcomeDesk.open(options);
