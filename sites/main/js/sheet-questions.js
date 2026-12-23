// Which questions go on the sheet. An appointment is short, so a goal gets at most three, best
// first: what makes it more or less likely, the piece of research that fits it best, and one
// for the hospital or the first weeks. What is left over can still be added by hand.

import { findCards } from "../agents/cards.js";
import { contentWords, findExact, fold } from "../agents/quotes.js";
import { guard } from "../guard/guard.js";
import { readReference } from "../guard/references.js";

const MOST = 9;
// The place of a question among the three of its goal.
const PLACE = { goal: 0, evidence: 1, hospital: 2, weeks: 2 };

const ABOUT_A_GOAL = "What could make this more or less likely for me?";
const ABOUT_A_HOSPITAL = "How did this go for people like me that you operated on here?";

// Two goals should not get the same question, so each card goes to one of them. First every goal
// gets the card that fits it best.
function shareOut(cards, goals, finder) {
  const left = [...cards].sort((one, other) => (one.when === "urgent") - (other.when === "urgent"));
  const shared = [];
  const give = (card, goal) => {
    left.splice(left.indexOf(card), 1);
    shared.push({ card, goal });
  };
  const isFor = (card, goal) => card.goals?.includes(goal.question);
  for (const goal of goals) {
    const { joint } = finder.byId.get(goal.question);
    const [best] = findCards(left.filter((card) => isFor(card, goal)), finder, { joint, about: goal.question });
    if (best) give(best, goal.id);
  }
  for (const card of [...left]) give(card, goals.find((goal) => isFor(card, goal))?.id ?? null);
  return shared;
}

/**
 * Every question that is ready, in English, best first within its kind:
 * [{ id, kind, goal, source, about, asked, ask }].
 *
 * id     what an agent calls the line: "g1", "E07" or "hospital:knee-kneel", which does not say
 *        which hospital it is
 * goal   the goal it belongs to, or null
 * asked  false for a goal nobody was asked about
 */
export function readyQuestions({ goals, cards, figures, finder }) {
  const name = (id) => finder.byId.get(id).name;
  const asked = goals.filter((goal) => goal.question);
  const fromCards = (desk, kind) => shareOut(cards.filter((card) => card.desk === desk && card.ask), asked, finder)
    .map(({ card, goal }) => ({ id: card.ref, kind, goal, source: card.ref, about: card.title, asked: true, ask: card.ask }));
  return [
    ...goals.map(({ id, quote, question }) => ({
      id, kind: "goal", goal: id, source: question ? `count:${question}` : "words", about: quote ?? name(question), asked: question !== null,
      ask: question ? ABOUT_A_GOAL : `I said: "${quote}". Is that realistic for me, and when?`,
    })),
    ...fromCards("evidence", "evidence"),
    ...figures.map(({ ref, question }) => ({
      id: `hospital:${question}`, kind: "hospital", goal: asked.find((goal) => goal.question === question)?.id ?? null, source: ref, about: name(question), asked: true, ask: ABOUT_A_HOSPITAL,
    })),
    ...fromCards("recovery", "weeks"),
  ];
}

/**
 * Splits the ready questions into { questions, more }: what goes on the sheet and what is left over.
 *
 * :param wishes: a Map from the id of a question to true or false, for what the visitor added
 *   or took off by hand
 */
export function pickQuestions(ready, goals, wishes = new Map()) {
  const rows = [...goals.map(({ id }) => id), null].map((goal) => {
    const row = [];
    for (const line of ready) if (line.goal === goal && wishes.get(line.id) !== false) row[PLACE[line.kind]] ??= line;
    return row;
  });
  // All goals get their first question before one gets a second. What belongs to no goal, such
  // as living alone, comes before the general advice for the first weeks.
  const inTurn = [0, 1, 2].flatMap((place) => (place === 2 ? [rows.at(-1), ...rows.slice(0, -1)] : rows).map((row) => row[place])).filter(Boolean);
  const chosen = new Set([...inTurn.slice(0, MOST), ...ready.filter(({ id }) => wishes.get(id))]);
  const byGoal = [...goals.map(({ id }) => id), null].flatMap((goal) => ready.filter((line) => line.goal === goal));
  return { questions: byGoal.filter((line) => chosen.has(line)), more: byGoal.filter((line) => !chosen.has(line)) };
}

const isSame = (one, other) => fold(one).text === fold(other).text;

// Something to ask, not the visitor's own words sent back.
function isQuestion(ask, { english, typed }) {
  const repeated = contentWords(ask).length > 0 && findExact(ask.replace(/[?？]\s*$/, ""), typed);
  return !repeated && (!english || /[?？]/.test(ask));
}

// An agent's text without references, or null when it holds a statistic.
function plain(text, typed) {
  const parts = guard(text, { visitorText: typed });
  if (parts.some((part) => part.type === "struck")) return null;
  return parts.filter((part) => part.type === "text").map((part) => part.text).join("").replace(/\s+([?.!,])/g, "$1").replace(/\s{2,}/g, " ").trim();
}

// The line a source stands for: "g1", "E07", "[count:knee-kneel]", "hospital:knee-kneel".
function lineFor(raw, ready) {
  const source = String(raw ?? "").trim().replace(/^\[|\]$/g, "");
  const ref = readReference(source)?.ref;
  return ready.find(({ id }) => id.toLowerCase() === source.toLowerCase()) ?? ready.find((line) => ref && line.source === ref) ?? null;
}

/** The sheet as it was written: an agent's words for the ready questions, and the visitor's wishes. */
export class Paper {
  #language = "en";
  #texts = new Map(); // id of a question > { ask, askEn }

  /** Takes a snapshot() back. */
  constructor({ language = "en", texts = [], wishes = [] } = {}) {
    this.#language = language;
    this.#texts = new Map(texts);
    /** The id of a question > whether the visitor wants it on the sheet. */
    this.wishes = new Map(wishes);
  }

  snapshot() {
    return { language: this.#language, texts: [...this.#texts], wishes: [...this.wishes] };
  }

  wish(id, wanted) {
    this.wishes.set(id, wanted);
  }

  /**
   * Takes what an agent wrote: { language, questions: [{ ask, ask_en, source }] }, one question
   * for each source and no statistic in it. In another language each has its English beside it.
   * Returns { accepted: [{ ask, askEn, source, goal }], refused: [{ ask, why }] }.
   */
  write({ language = "en", questions = [] }, ready, typed) {
    const english = /^en\b|^english$/i.test(String(language).trim());
    const texts = new Map();
    const refused = [];
    for (const item of Array.isArray(questions) ? questions : [questions]) {
      const refuse = (why) => refused.push({ ask: String(item?.ask ?? "").slice(0, 80), why });
      const line = lineFor(item?.source, ready);
      if (!line) {
        refuse(`The source is not on the page. Use one of: ${ready.map(({ id }) => id).join(", ") || "none yet"}.`);
        continue;
      }
      let ask = plain(item?.ask ?? "", typed);
      // One question copied for two lines is wrong for one of them.
      const isCopy = ask && !isSame(ask, line.ask) && [...texts.values()].some((one) => isSame(ask, one.ask));
      if (ask && (isCopy || !isQuestion(ask, { english, typed }))) ask = english ? line.ask : "";
      const askEn = english ? ask : plain(item?.ask_en ?? "", typed) || line.ask;
      if (ask === null) refuse("Leave out numbers and shares.");
      else if (!ask) refuse("Write a question for the surgeon, not what the visitor said.");
      else if (ask.length > 300) refuse("Keep it to one sentence.");
      else if (texts.has(line.id)) refuse("There is a question for this source already.");
      else texts.set(line.id, { ask, askEn });
    }
    if (texts.size) {
      const code = english ? "en" : String(language).trim();
      this.#texts = new Map([...(code === this.#language ? this.#texts : []), ...texts]);
      this.#language = code;
    }
    return { accepted: ready.filter(({ id }) => texts.has(id)).map(({ id, source, goal }) => ({ ...texts.get(id), source, goal })), refused };
  }

  /**
   * The sheet for the questions that are ready now. In another language, one that nobody has put
   * into it yet waits in `more`. What nobody was asked about is on the sheet all the same,
   * because only the surgeon can answer it.
   */
  layOut(ready, goals) {
    const { questions, more } = pickQuestions(ready, goals, this.wishes);
    const canStand = ({ id, asked }) => this.#language === "en" || this.#texts.has(id) || !asked || this.wishes.get(id) === true;
    const said = ({ id, kind, goal, source, ask }) => ({ id, kind, goal, source, ask, askEn: ask, ...this.#texts.get(id) });
    return {
      language: this.#language,
      by: this.#texts.size ? "agent" : "page",
      questions: questions.filter(canStand).map(said),
      more: [...questions.filter((line) => !canStand(line)), ...more].map(said),
    };
  }
}
