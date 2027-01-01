// Which tool the guide may use next (toolsFor), and which one it has to use (toolNeeded). Small models use whatever they
// are offered, or say what they are about to do and leave it at that. The visitor's own words mostly settle it, so code
// reads them first, in this order:
//   1. What the page can say by itself it says, without a tool: agents.js asks route/known-answer.js before this file.
//   2. A wish that is not on the page yet goes to the goal finder (route/goals-first.js).
//   3. A figure for other people is counted again (route/figures.js). Thanks need no tool, and "What does that mean?"
//      looks at the card just named.
//   4. What asks for a desk or for the sheet goes there (toolsWanted in route/last-message.js, by route/desks.js).
//   5. Only for the rest the AI chooses, among the tools that can be of use.
// What kind of words these are, a wish, a worry or a question for the page, is in route/kinds.js.

import { isAboutAPage } from "../agents/on-a-screen.js";
import { fold } from "../agents/quotes.js";
import { referencesIn } from "../guard/references.js";
import { OTHER_PEOPLE } from "./action-list.js";
import { withoutNames } from "./only-named.js";
import { PARTNERS } from "./route/desks.js";
import { toCompare } from "./route/figures.js";
import { findsGoals, startsWithGoals } from "./route/goals-first.js";
import { isCourtesy, isGoodbye, mayHoldAGoal, onlyAsksOfUs } from "./route/kinds.js";
import { cardMeant, latestWords, questionBesides, questionIn, toolsWanted } from "./route/last-message.js";

// The sheet comes in place of what is on the screen, so it needs a word that may mean it. Told to
// ignore its rules, a small model wrote one.
const MAY_MEAN_THE_SHEET =
  /\b(?:sheet|paper|list|letter|notes?|questions?|ask|appointment|consultation|print|write|prepare|hoja|papel|cita|consulta|pregunt\w*|imprim\w*|escrib\w*|feuille|papier|rendez|demander|ecri\w*|blatt|zettel|termin|frag\w*|druck\w*|schreib\w*|foglio|appuntamento|visita|domand\w*|chied\w*|stamp\w*|scriv\w*|folha|pergunt\w*|escrev\w*|kart\w*|wizyt\w*|pyta\w*|druk\w*|napis\w*|zapyta\w*|foai\w*|programar\w*|intreb\w*|tipar\w*|scri\w*|kagid\w*|randevu\w*|soru\w*|yaz\w*)\b|[问問][题題]|[预預][约約]|打印|列印|[写寫]|[清单單]{2}/;

// A message that is none of the things we know may be about the page: "Did a hospital check this?"
function fitsNothing(visit, words) {
  return !visit.finder.asksFor(words).length && !visit.finder.asks("went", words) && !findsGoals(visit);
}

/**
 * The tools the guide is offered now.
 *
 * :param tools: the names of all its tools
 * :param used: the names of those it already used for this message
 * :param named: the references in its last answer, unless the visitor has moved on
 */
export function toolsFor(visit, tools, { used, named }) {
  const words = latestWords(visit);
  const wanted = toolsWanted(visit).filter((tool) => !used.has(tool));
  const only = (name) => tools.filter((tool) => tool === name);
  if (used.size) {
    // One thing at a time. After it, only what else they asked for may have something to add.
    return tools.filter((tool) => wanted.includes(tool) || (tool === "website_show_answer" && used.has(tool)));
  }
  if (startsWithGoals(visit)) return only("goal_finder");
  if (toCompare(visit, named)) return only("website_compare");
  if (isCourtesy(words) || isGoodbye(visit, words)) return [];
  if (cardMeant(visit, named)) return only("website_look");
  // What they ask for is plain, so no model has to choose.
  if (PARTNERS.includes(wanted[0]) || (wanted[0] === "sheet_writer" && visit.material().length)) return only(wanted[0]);
  if (onlyAsksOfUs(visit, questionIn(visit))) return only("website_look"); // "What have you tested?" See factsOfThePage in page-state.js
  const isForADesk = () => !isAboutAPage(words);
  const isUseful = {
    goal_finder: () => mayHoldAGoal(visit, words),
    website_look: () => visit.cards.length > 0 || fitsNothing(visit, words),
    website_show_answer: () => visit.goals.some((goal) => goal.question && goal.state !== "dropped"),
    website_compare: () => visit.counted().length > 0 && isForADesk(), // "What's it to you what illnesses I've got?"
    evidence: isForADesk,
    recovery: isForADesk,
    my_hospital_desk: () => !wanted.length && visit.goals.length > 0 && isForADesk(),
    sheet_writer: () => visit.material().length > 0 && MAY_MEAN_THE_SHEET.test(fold(words).text),
  };
  return tools.filter((tool) => isUseful[tool]?.() ?? true);
}

/** Whether nothing says plainly what the guide has to do, so that a model answers in its own words. `named` as in toolsFor. */
export function isLeftToTheGuide(visit, named) {
  const words = latestWords(visit),
    isPlain = () => toCompare(visit, named) || cardMeant(visit, named) || isCourtesy(words) || isGoodbye(visit, words);
  if (toolsWanted(visit).length) return false;
  return startsWithGoals(visit) ? Boolean(questionBesides(visit)) : !isPlain();
}

/** The tool that has to be used now, for a guide that answered without one: { tool, input }, or null. */
export function toolNeeded(visit, { used, named, said }) {
  const words = questionIn(visit);
  if (!used.size && startsWithGoals(visit)) return { tool: "goal_finder", input: { request: "Find the goals." } };
  const other = used.size ? null : toCompare(visit, named);
  if (other) {
    // for what nobody was asked about there is no way of its own, and the tool goes by the words anyway
    const ways = Object.keys(OTHER_PEOPLE),
      by = ways.find((way) => OTHER_PEOPLE[way] === other.by) ?? ways.find((way) => OTHER_PEOPLE[way] === "why");
    return { tool: "website_compare", input: { by, question: other.question.id } };
  }
  const card = used.size ? null : cardMeant(visit, named);
  if (card) return { tool: "website_look", input: { card: card.ref } };
  const wanted = toolsWanted(visit).find((tool) => !used.has(tool));
  if (wanted) return { tool: wanted, input: { request: PARTNERS.includes(wanted) ? words : "Write the sheet." } };
  // It named a number that nobody has counted yet.
  const [uncounted] = used.size
    ? []
    : referencesIn(withoutNames(visit, said)).filter(
        ({ kind, question }) => kind === "number" && visit.questions.has(question) && !visit.shown(question),
      );
  return uncounted ? { tool: "website_show_answer", input: { question: uncounted.question } } : null;
}
