// What the agents of the page are told about it, and what the guard has to know that it says.

import { joined } from "../agents/caption.js";
import { sentencesIn } from "./sentences.js";

// Never a tap, never a count, and nothing that depends on one: the sentence on stage has a
// reference where the figure stands, and it is the same for everybody.
export function pageState(visit) {
  const { joint, goals, sheet } = visit.describe();
  const goal = ({ id, quote, question, closest = [], only_closest_to: wish, state }) =>
    `${id} "${quote ?? visit.questions.get(question).name}" ${question ?? `(nobody was asked; closest ${closest.join(", ") || "none"})`}${wish ? ` (only the closest question to ${wish}, which has no figure)` : ""}${state === "kept" ? "" : " (not kept yet)"}`;
  return [
    "The page right now, for you to know. The visitor sees it, so do not describe it.",
    `Joint: ${joint}. ${goals.length ? `Goals: ${goals.map(goal).join("; ")}.` : "No goals yet."}`,
    `On screen: ${onScreen(visit)}`,
    visit.cards.length
      ? `Cards: ${visit.cards.map((card) => `[${card.ref}] ${card.title}${visit.isWithdrawn(card) ? " (withdrawn, so don't use it)" : ""}`).join("; ")}.`
      : "",
    `Sheet: ${sheet}.`,
  ]
    .filter(Boolean)
    .join("\n");
}

function onScreen(visit) {
  const shown = visit.scene === "answer" && visit.shown(visit.question);
  if (shown)
    return joined([
      sentencesIn("en").figureOf(visit.questions.get(visit.question), shown.asked),
      notTheirs(visit, visit.question),
    ]);
  return {
    arrive: "the start, with a box for what they want to do again.",
    heard: "the goals, for them to keep or drop.",
    about: "a few questions about them, to answer by tapping.",
    answer: "the desks are counting.",
    sheet: "the sheet for the appointment.",
  }[visit.scene];
}

// The figure on stage can be that of the closest question to what they said. Nobody may take it for theirs.
function notTheirs(visit, id) {
  const wishes = visit.standsFor(id);
  return wishes.length
    ? `That is only the closest question. ${sentencesIn("en").whatWasHeard([], wishes)} So never say this figure of that.`
    : "";
}

/** What the sheet writer works from: their words, and the lines that it may put into a question. */
export function forTheSheet(visit) {
  const { goals } = visit.describe(),
    isClosest = (id) => goals.some((goal) => goal.id === id && goal.only_closest_to);
  return [
    `The visitor wrote: "${visit.words.join(" ").slice(0, 600)}"`,
    "The list:",
    ...visit
      .material()
      .map(
        ({ id, about, asked, ask }) =>
          `${id} | ${about}${asked ? "" : ", nobody was asked about this"}${isClosest(id) ? ", only the closest question to what they said" : ""} | ${ask}`,
      ),
  ].join("\n");
}

// What the page says of the goals and of the question on stage. Some have a time in them: "on no
// more than one or two nights in four weeks".
export function sentencesOnPage(visit) {
  const ids = new Set([...visit.goals.map(({ question }) => question), visit.question]);
  return [...ids]
    .flatMap((id) => visit.questions.get(id) ?? [])
    .map((question) => sentencesIn("en").figureOf(question, "everyone"));
}
