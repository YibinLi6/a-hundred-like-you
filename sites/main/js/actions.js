// What the page's own agents can do on it. Each action goes through the same methods of
// the visit as a tap. A result says what to do next, or holds a report: a sentence for the
// visitor (shared/agents/steps.js). Small models pass a report on word for word, so it never
// holds an instruction. It never holds a count or a tap either.

import { findCards } from "../agents/cards.js";
import { PERIOD } from "../count/say.js";
import { readReference } from "../guard/references.js";
import { findsGoals, latestWords, toolsWanted } from "./route.js";
import { sentencesIn } from "./sentences.js";

const text = (description, more = {}) => ({ type: "string", description, ...more });
const object = (properties, required = Object.keys(properties)) => ({ type: "object", properties, required, additionalProperties: false });
const list = (items, description, maxItems) => ({ type: "array", items, description, maxItems });

// What was heard, in two sentences a visitor can be told.
function heard(goals, visit) {
  const say = sentencesIn(visit.finder.language);
  const asked = goals.filter((goal) => goal.question).map(({ quote, question }) => quote ?? visit.questions.get(question).name.toLowerCase());
  const never = goals.filter((goal) => !goal.question);
  const [closest] = never.flatMap((goal) => goal.closest);
  const next = !visit.joint ? say.whichJoint
    : visit.finder.isAboutTheChoice(latestWords(visit)) ? say.choice
      : closest ? say.closestTo(visit.questions.get(closest))
        : asked.length ? say.keep(asked.length > 1) : "";
  return `${say.whatWasHeard(asked, never.map(({ quote }) => quote))} ${next}`.trim();
}

// What the page is and where its figures come from, for a guide that is asked about that.
const ABOUT = [
  `This page shows how it went for people who had a first hip or knee replacement paid for by the NHS in England, ${PERIOD}.`,
  "The NHS asked them the same questions before the operation and about six months after. NHS England publishes the answers without names, and this page counts them.",
  "Only people who answered both times are counted. It shows what happened to others. It is no forecast and no advice.",
  "The page is not run by the NHS, and no hospital has checked it.",
];

/**
 * The actions for the agents of the main page, bound to one visit.
 *
 * :param isCalm: tells whether the visitor has said that nothing urgent is happening
 */
export function visitActions(visit, { isCalm = () => false } = {}) {
  let emptyTries = 0;
  const say = () => sentencesIn(visit.finder.language);

  const look = {
    name: "look",
    description: "Reads one card on the page. Without a card it tells you what this page is and where its figures come from.",
    effect: "read",
    inputSchema: object({ card: text("The card's reference, such as E07. Leave it out for the page itself.", { maxLength: 200 }) }, []),
    execute: ({ card = "" }) => {
      const wanted = cardMeant(visit, card);
      if (!wanted) return { about: ABOUT, on_the_page: visit.describe(), next: "Answer what they asked, in one or two short sentences. If this doesn't say, tell them you don't know." };
      const { ref, title, says, appliesTo, limits } = wanted;
      return { card: `[${ref}]`, title, says, tried_on: appliesTo, keep_in_mind: limits, next: `Answer from this in one or two short sentences. Leave its numbers out, and end with [${ref}].` };
    },
  };

  const proposeGoals = {
    name: "propose_goals",
    description: "Puts the goals you found on the page as cards. The visitor keeps or drops each one.",
    effect: "write",
    inputSchema: object({
      emergency: text("Is something dangerous happening to somebody right now, such as chest pain, a bad fall, bleeding, a very ill person, or somebody who wants to die or harm themselves? An aching joint is no.", { enum: ["no", "yes"], default: "no" }),
      joint: text("knee, hip, or not said.", { enum: ["knee", "hip", "not said"] }),
      goals: list(object({
        quote: text("The visitor's own words, copied exactly.", { maxLength: 300 }),
        question: text("One id from the list, such as knee-kneel.", { maxLength: 300 }),
      }), "What they want or worry about that is on the list. One entry each.", 8),
      unasked: list(object({
        quote: text("The visitor's own words, copied exactly.", { maxLength: 300 }),
        closest: list(text("An id from the list.", { maxLength: 200 }), "The one or two ids that come nearest.", 3),
      }), "What they want that is not on the list.", 4),
    }, ["emergency", "goals", "unasked"]), // small models leave out whatever they may
    execute: ({ emergency, ...proposal }) => {
      // urgent.js knows many signs, and the goal finder reads every message anyway. If it sees one
      // more, the page says whom to call. Small models see too many: a plain goal goes first.
      if (emergency === "yes" && !isCalm() && !findsGoals(visit, { onlyStrong: true })) return { ok: true, report: say().helpNow };
      const before = new Set(visit.goals.map((goal) => goal.id));
      const { accepted, refused, fellBack } = visit.propose(proposal);
      const problems = refused.map(({ quote, why }) => ({ quote, why }));
      if (accepted.length) {
        emptyTries = 0;
        if (accepted.every((goal) => before.has(goal.id))) return { ok: true, more: true, report: say().thereAlready };
        // A question for a desk came with it, so the guide may go on to that desk.
        const more = toolsWanted(visit).length > 0;
        return { ok: true, by_key_words: fellBack, refused: problems, report: heard(accepted, visit), ...(more ? { more } : {}) };
      }
      emptyTries += 1;
      if (problems.length && emptyTries < 2) return { ok: false, refused: problems, next: "Call it once more with their exact words and ids from the list." };
      emptyTries = 0;
      return { ok: false, refused: problems, more: true, report: say().nothingHeard };
    },
  };

  const showAnswer = {
    name: "show_answer",
    description: "Shows on the page how it went for others with one question. Gives you the references to use.",
    effect: "write",
    inputSchema: object({
      question: text("The id, such as knee-kneel, or the goal, such as g1.", { maxLength: 200 }),
      group: text("like_me for people like the visitor, everyone for all people.", { enum: ["like_me", "everyone"] }),
    }, ["question"]),
    execute: async ({ question, group = "like_me" }) => {
      const { id, closest } = questionMeant(visit, question);
      if (!id) return { shown: false, report: [say().notAsked, closest && say().closestTo(visit.questions.get(closest))].filter(Boolean).join(" ") };
      if (!visit.goals.some((goal) => goal.question === id && goal.state === "kept")) visit.add(id, { by: "agent" });
      const answer = await visit.answer(id, { group });
      if (answer.missing) {
        visit.go("about", id);
        return { shown: false, question: id, report: say().tapFirst };
      }
      visit.go("answer", id);
      if (!answer.everyone.people) return { shown: false, more: true, report: say().noneReadable };
      return { shown: true, question: id, report: say().figureOf(visit.questions.get(id), group) };
    },
  };

  const writeSheet = {
    name: "write_sheet",
    description: "Puts the questions for the appointment on the sheet.",
    effect: "write",
    inputSchema: object({
      language: text("Code of the visitor's language, such as en or es.", { maxLength: 20 }),
      questions: list(object({
        ask: text("The question in the visitor's language.", { maxLength: 400 }),
        ask_en: text("The same question in English. Leave it out if the visitor writes in English.", { maxLength: 400 }),
        source: text("The start of the line it comes from, such as g1 or E07.", { maxLength: 60 }),
      }, ["ask", "source"]), "One for each line of the list.", 12),
    }),
    execute: async (sheet) => {
      const { accepted, refused } = await visit.writeSheet(sheet);
      if (!accepted.length) return { ok: false, refused, next: `Try once more. Sources you can use: ${visit.material().map(({ id }) => id).join(", ") || "none yet"}.` };
      visit.go("sheet");
      return { ok: true, refused, report: say().sheetReady };
    },
  };

  return [look, proposeGoals, showAnswer, writeSheet];
}

/**
 * The question an agent means by an id, a goal or a few words: { id }. When nobody was asked
 * about it: { id: null, closest }. When it says nothing, the visitor's words or the question on
 * stage decide. Asked about socks, a small model showed the shopping: so when the visitor names
 * something else, their words count.
 */
export function questionMeant(visit, raw) {
  const words = String(raw ?? "").trim().replace(/^\[|\]$/g, "");
  const goal = visit.goals.find((one) => one.id === words.toLowerCase());
  const id = goal?.question ?? readReference(words)?.question;
  if (visit.questions.has(id)) {
    const { asked } = visit.finder.readRequest(latestWords(visit), visit.joint ?? undefined);
    const isWanted = (one) => visit.goals.some(({ question, state }) => question === one && state !== "dropped");
    return { id: !asked.length || asked.includes(id) ? id : asked.find(isWanted) ?? asked[0] };
  }
  if (goal) return { id: null, closest: goal.closest[0] };
  for (const text of [words, latestWords(visit)]) {
    const { asked, unasked } = visit.finder.readRequest(text, visit.joint ?? undefined);
    if (asked.length) return { id: asked[0] };
    if (unasked.length) return { id: null, closest: unasked[0].closest[0] };
  }
  return { id: visit.question ?? visit.goals.find((one) => one.question && one.state !== "dropped")?.question ?? null };
}

// The card an agent means by a reference, or else the one that fits the visitor's question.
function cardMeant(visit, raw) {
  const ref = readReference(String(raw).trim().replace(/^\[|\]$/g, ""))?.ref;
  return visit.cards.find((card) => card.ref === ref)
    ?? findCards(visit.cards, visit.finder, { joint: visit.joint ?? undefined, about: latestWords(visit) })[0];
}
