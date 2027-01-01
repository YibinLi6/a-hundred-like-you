// What the page's own agents can do on it. Each action goes through the same methods of
// the visit as a tap. A result says what to do next, or holds a report: a sentence for the
// visitor (shared/agents/steps.js), which the page says word for word. It never holds an
// instruction, a count or a tap.

import { joined } from "../agents/caption.js";
import { findCards } from "../agents/cards.js";
import { fold } from "../agents/quotes.js";
import { nameOf } from "../agents/studies.js";
import { PERIOD } from "../count/say.js";
import { readReference } from "../guard/references.js";
import { COMPARE, LOOK, PROPOSE_GOALS, SHOW_ANSWER, WRITE_SHEET } from "./action-list.js";
import { isOnlyLife } from "./life.js";
import { forAnother } from "./route/for-another.js";
import { latestWords, questionIn, toolsWanted, wishIn } from "./route/last-message.js";
import { sentencesIn } from "./sentences.js";
import { since } from "./since.js";
import { NOT_THIS_JOINT } from "./visit/findings.js";

// "Can I send this to my daughter?"
const SENDING =
  /\b(?:send|share|forward|e ?mail|whatsapp|messenger|envi\w*|mand\w*|compart\w*|envoy\w*|partag\w*|schick\w*|send\w*|teil(?:e|en)|condivid\w*|invi(?:o|are|arl\w*)|partilh\w*|wysl\w*|wysyl\w*|udostepni\w*|trimit\w*|gonder\w*|paylas\w*)\b|[发發][给給到]|分享|微信|[转轉][发發]/;
const wantsToSend = (visit) => SENDING.test(fold(latestWords(visit)).text);

// What was heard, in two or three sentences a visitor can be told. The page shows it in large letters already. So whoever
// asks whether to have the operation gets the answer to that first, and whoever asks for two others that the page can't.
const MOST = 3;
function heard(goals, visit) {
  const say = sentencesIn(visit.finder.language);
  // About socks only people with a new hip were asked. Until the joint is known, nobody says "never".
  const isAsked = ({ quote, question }) =>
    question ||
    (!visit.joint &&
      ["knee", "hip"].some((joint) => visit.finder.match(quote, joint).goals.some(({ strong }) => strong)));
  const asked = goals
    .filter(isAsked)
    .map(({ quote, question }) => quote ?? visit.questions.get(question).name.toLowerCase());
  const never = goals.filter((goal) => !isAsked(goal));
  const [closest] = never.flatMap((goal) => visit.closestFor(goal.id) ?? goal.closest);
  const isOnTheChoice = visit.finder.isAboutTheChoice(latestWords(visit));
  const next = !visit.joint
    ? say.whichJoint
    : closest
      ? say.closestTo(visit.questions.get(closest))
      : asked.length && !isOnTheChoice
        ? say.ifRight
        : "";
  const what = say.whatWasHeard(
    asked,
    never.map(({ quote }) => quote),
  );
  const isForTwo = Boolean(visit.finder.openly?.asksForTwo(latestWords(visit)));
  const all = [isForTwo ? say.onePerson : "", isOnTheChoice ? say.choice : "", what, next].filter(Boolean);
  if (all.length > MOST) all.splice(visit.joint ? MOST : 1, 1); // which joint it is matters more than whose choice it is
  return joined(all);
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
 * :param notice: gets what else the goal finder noticed, for what the guide offers to ask
 * :param listener: tells what the listener has heard in the message, as Agents.heard does
 * :param stopping: returns the signal that the message is stopped by, as Agents.stopping does
 */
export function visitActions(visit, { notice = () => {}, listener = () => null, stopping = () => null } = {}) {
  let emptyTries = 0;
  const say = () => sentencesIn(visit.finder.language);

  const look = {
    ...LOOK,
    execute: ({ card = "" }) => {
      const wanted = cardMeant(visit, card);
      if (!wanted)
        return {
          about: ABOUT,
          on_the_page: visit.describe(),
          next: "Answer what they asked, in one or two short sentences. If this doesn't say, tell them you don't know.",
        };
      const { ref, title, says, appliesTo, limits } = wanted,
        gone = visit.withdrawnBehind([wanted]);
      if (gone.length > 0)
        return { card: `[${ref}]`, title, report: gone.map((study) => say().withdrawn(nameOf(study))).join(" ") };
      return {
        card: `[${ref}]`,
        title,
        says,
        tried_on: appliesTo,
        keep_in_mind: limits,
        next: `Answer from this in one or two short sentences. Leave its numbers out, and end with [${ref}].`,
      };
    },
  };

  const proposeGoals = {
    ...PROPOSE_GOALS,
    execute: ({ also, ...proposal }) => {
      const other = forAnother(visit);
      if (other) return { ok: false, more: true, report: other };
      notice(also);
      const isTheirs = ({ quote }) => !isOnlyLife(visit.finder, String(quote ?? ""));
      const before = new Set(visit.goals.map((goal) => goal.id));
      const { accepted, refused, fellBack } = visit.propose({
        ...proposal,
        goals: proposal.goals?.filter(isTheirs),
        unasked: proposal.unasked?.filter(isTheirs),
        words: wishIn(visit),
      });
      const problems = refused.map(({ quote, why }) => ({ quote, why }));
      if (accepted.length) {
        emptyTries = 0;
        if (accepted.every((goal) => before.has(goal.id)))
          return { ok: true, more: true, isSeen: true, report: say().thereAlready };
        // A question for a desk came with it, so the guide may go on to that desk.
        const more = toolsWanted(visit).length > 0;
        return {
          ok: true,
          by_key_words: fellBack,
          refused: problems,
          report: heard(accepted, visit),
          isSeen: true,
          ...(more ? { more } : {}),
        };
      }
      if (problems.length && problems.every(({ why }) => why === NOT_THIS_JOINT)) {
        emptyTries = 0;
        return { ok: false, refused: problems, more: true, report: say().otherJoint };
      }
      emptyTries += 1;
      if (problems.length && emptyTries < 2)
        return {
          ok: false,
          refused: problems,
          next: "Call it once more with their exact words and ids from the list.",
        };
      emptyTries = 0;
      // Nobody knows what such words are about. So the numbers to call come with it, unless the listener has read them. Then the page has said whom to call, if anybody has to.
      return {
        ok: false,
        refused: problems,
        more: true,
        report: joined([say().nothingHeard, listener() ? "" : say().ifHelpIsNeeded]),
      };
    },
  };

  const showAnswer = {
    ...SHOW_ANSWER,
    execute: async ({ question, group = "like_me" }) => {
      const { id, closest } = questionMeant(visit, question);
      if (!id)
        return {
          shown: false,
          report: [say().notAsked, closest && say().closestTo(visit.questions.get(closest))].filter(Boolean).join(" "),
        };
      const isKept = () => visit.goals.some((goal) => goal.question === id && goal.state === "kept");
      if (!isKept()) visit.add(id, { by: "agent" });
      const isStill = since(() => visit.joint),
        signal = stopping();
      const answer = await visit.answer(id, { group });
      signal?.throwIfAborted();
      if (!isStill()) return showAnswer.execute({ question, group }); // they have said it is the other joint
      if (!isKept()) return { shown: false, report: say().whatNext }; // they have left it out
      if (answer.missing) {
        visit.go("about", id);
        return { shown: false, question: id, report: say().tapFirst };
      }
      visit.go("answer", id);
      if (!answer.everyone.people) return { shown: false, more: true, report: say().noneReadable };
      return { shown: true, question: id, report: say().figureOf(visit.questions.get(id), group) };
    },
  };

  // What it does is in compare/, which the page loads when somebody wants it.
  const compare = {
    ...COMPARE,
    execute: async ({ by, question = "" }) => {
      const signal = stopping(),
        comparison = await visit.compared();
      signal?.throwIfAborted();
      const words = questionIn(visit),
        { asked } = visit.finder.readRequest(words, visit.joint ?? undefined);
      // "Geht es Männern besser?" Somebody who compares doesn't ask who felt much better than before.
      const isOnlyBetter = asked.length > 0 && asked.every((one) => one.endsWith("-better"));
      const about = comparison.asked(words)?.about; // "" for "Does my job matter?": that means the figure on the page, whatever an AI takes it for
      const { id } = questionMeant(visit, about === "" ? "" : question, about ?? (isOnlyBetter ? "" : words));
      return comparison.answer({ by, words, stopping: signal }, id, (one) => showAnswer.execute({ question: one }));
    },
  };

  const writeSheet = {
    ...WRITE_SHEET,
    execute: async (sheet) => {
      const signal = stopping(),
        { accepted, refused } = await visit.writeSheet(sheet);
      signal?.throwIfAborted();
      if (!accepted.length)
        return {
          ok: false,
          refused,
          next: `Try once more. Sources you can use: ${
            visit
              .material()
              .map(({ id }) => id)
              .join(", ") || "none yet"
          }.`,
        };
      visit.go("sheet");
      return { ok: true, refused, report: wantsToSend(visit) ? say().sheetToSend : say().sheetReady };
    },
  };

  return [look, proposeGoals, showAnswer, compare, writeSheet];
}

/**
 * The question an agent means by an id, a goal or a few words: { id }. When nobody was asked
 * about it: { id: null, closest }. When it says nothing, the visitor's words or the question on
 * stage decide. Asked about socks, a small model showed the shopping: so when the visitor names
 * something else, their words count. `latest` is what they wrote last.
 */
function questionMeant(visit, raw, latest = latestWords(visit)) {
  const words = String(raw ?? "")
    .trim()
    .replace(/^\[|\]$/g, "");
  const goal = visit.goals.find((one) => one.id === words.toLowerCase());
  const named = goal?.question ?? readReference(words)?.question;
  // It may name the question for the other joint, and that one was not asked about every question.
  const id = visit.questions.has(named)
    ? visit.finder.forJoint(named, visit.joint ?? visit.questions.get(named).joint)
    : null;
  const theirs = visit.finder.readRequest(latest, visit.joint ?? undefined);
  if (id) {
    const { asked } = theirs,
      isWanted = (one) => visit.goals.some(({ question, state }) => question === one && state !== "dropped");
    return { id: !asked.length || asked.includes(id) ? id : (asked.find(isWanted) ?? asked[0]) };
  }
  if (goal) return { id: null, closest: goal.closest[0] };
  const written = visit.finder.readRequest(words, visit.joint ?? undefined);
  for (const { asked, unasked } of visit.questions.has(named) ? [theirs, written] : [written, theirs]) {
    if (asked.length) return { id: asked[0] };
    if (unasked.length) return { id: null, closest: unasked[0].closest[0] };
  }
  return { id: visit.question ?? visit.goals.find((one) => one.question && one.state !== "dropped")?.question ?? null };
}

// The card an agent means by a reference, or else the one that fits the visitor's question.
function cardMeant(visit, raw) {
  const ref = readReference(
    String(raw)
      .trim()
      .replace(/^\[|\]$/g, ""),
  )?.ref;
  return (
    visit.cards.find((card) => card.ref === ref) ??
    findCards(visit.cards, visit.finder, { joint: visit.joint ?? undefined, about: latestWords(visit) })[0]
  );
}
