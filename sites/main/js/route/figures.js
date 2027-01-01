// Which figure the last message is about, and what the page says of it.

import { breathe } from "../../agents/language-files.js";
import { learnGroups } from "../../agents/named-groups.js";
import { isAboutAPage } from "../../agents/on-a-screen.js";
import { sentencesOf } from "../../agents/caption.js";
import { fold } from "../../agents/quotes.js";
import { readReference } from "../../guard/references.js";
import { countWhatIsAsked, figureAsked, sayWhatIsAsked } from "../figure-asked.js";
import { asksAtAPlace } from "../hospital-desk.js";
import { asksOfOurRange } from "../our-range.js";
import { overallOf, sentencesIn, worriesOf } from "../sentences.js";
import { isInTroubleToday } from "../told-and-asked.js";
import { learnWhatElse, OTHER_JOINT, sayWhoAnswered, whatElse, withWhatElse } from "../what-else.js";
import { plainlyWanted } from "./desks.js";
import { isAWish, isOnAnotherJoint, startsWithGoals } from "./goals-first.js";
import { latestWords, questionBesides, questionIn, toolsWanted, wishIn } from "./last-message.js";
import { asksOnAnotherOperation } from "./other-operation.js";

// The question a remark such as "Only 12?" is about: one they name, or the guide just named, or
// the one on stage. Null when its figure is not on the page.
export function figureMeant(visit, words, named) {
  const { asked } = visit.finder.readRequest(words, visit.joint ?? undefined);
  const ids = [
    ...asked,
    ...(asked.length ? [] : named.map((ref) => readReference(ref)?.question)),
    ...(asked.length || visit.scene !== "answer" ? [] : [visit.question]),
  ];
  return visit.questions.get(ids.find((id) => id && visit.shown(id))) ?? null;
}

/**
 * Whom the last message wants a figure counted again for (compare/asks.js), with the `question` that is meant. Null when it
 * asks for something else, brings goals first, or no figure is on the page.
 */
export function comparisonAsked(visit, named) {
  const words = questionIn(visit),
    asked = visit.comparison?.asked(words);
  if (
    !asked ||
    startsWithGoals(visit) ||
    asksOfOurRange(visit, words) || // "Why does it say 9 to 16?" is no age
    asksOnAnotherOperation(visit, words) ||
    isAboutAPage(words) || // "Has anyone tested this on older people?"
    visit.finder.asks("sheet", words) || // "¿Cómo lo comparto con mi mujer?" is about no women
    asksAtAPlace(visit, words) || // "And for men at Wigan?" No figure of the page is about Wigan's men, and England's would look like it
    ["asksADoctor", "asksAboutDying", "asksWhetherToOperate"].some((kind) => visit.finder[kind](words))
  )
    return null;
  const { ids = [] } = figureAsked(visit, asked.about) ?? {};
  const question =
    figureMeant(visit, asked.about, named) ?? (ids.length === 1 && !asked.hope ? visit.questions.get(ids[0]) : null);
  return question ? { ...asked, question } : null;
}

/** The same, but only what the tool for it counts. Lost hope is none of that. */
export const toCompare = (visit, named) => {
  const asked = comparisonAsked(visit, named);
  return asked?.by ? asked : null;
};

/**
 * Counts what the last message asks the figures for, so that knownAnswer() can say them. `named` is as in knownAnswer().
 * Once the signal `stopping` aborts, nothing more of it comes onto the page.
 */
export async function prepareFigure(visit, named = [], stopping = null) {
  const { finder, joint } = visit,
    latest = latestWords(visit);
  await learnWhatElse(finder, latest); // it tells a question from what stands next to it
  // What reads a message makes its patterns for it, and a phone needs a while for them. So this takes one step after the other.
  for (const read of [
    () => whatElse(finder, latest),
    () => finder.match(latest, joint || "knee"),
    () => toolsWanted(visit, latest),
    () => wishIn(visit),
  ]) {
    read();
    await breathe();
  }
  const words = questionIn(visit),
    asks = (kind) => finder.asks(kind, words);
  if (asksOnAnotherOperation(visit, words)) return;
  if (asks("wrong")) await visit.countEveryone(worriesOf(joint));
  if (["works", "chances", "worseOff", "fails"].some(asks)) await visit.countEveryone(overallOf(joint));
  if (visit.figures.length) await learnGroups(words, finder.language); // "And for women at Wigan?"
  if (visit.counted().length || visit.figures.length || figureAsked(visit, words))
    await visit.compared().catch(() => {}); // "How many men can?" Without it, nobody hears about men alone
  const about = comparisonAsked(visit, named)?.about ?? words; // "Do men get on better?" asks nobody who felt better
  stopping?.throwIfAborted();
  await countWhatIsAsked(visit, about, {
    besides: questionBesides(visit) && wishIn(visit),
    isHeardLater: isAWish(visit),
    stopping,
  });
}

// What nobody counted, one of our desks may still know something about: "How many still have a numb knee?" And of the
// numb skin beside a scar no figure tells, though there is one on wounds.
const NOT_COUNTED = [
  "swelling",
  "bruising",
  "constipation",
  "feeling sick",
  "numb skin",
  "clicking",
  "a warm joint",
  "groin",
  "the anaesthetic",
];

const LASTING = "how long it lasts";
const HOLDS_ON = /\bhold(?:s|ing)? on\b(?! (?:for|another|till|until|a bit|a while|longer|off)\b)/; // to a rail

export function sayFigure(visit, words) {
  if (asksAtAPlace(visit, words)) return null;
  if (asksOnAnotherOperation(visit, words)) return sayWhoseFigures(visit, words);
  const { finder } = visit,
    asked = figureAsked(visit, words),
    { ids = [], never } = asked ?? {},
    { notTold, theirs, doubt, years } = whatElse(finder, words);
  const say = sentencesIn(finder.language),
    [topic] = finder.topicsIn(words),
    wanted = plainlyWanted(visit, words),
    isForThem = asked || !wanted.length;
  // "When can I drive with a partial knee?" is for a desk all the same, and so is which one lasts longer. "How many need it
  // redone?" is a figure we have, and "Should I wait another year?" is for them to decide.
  const isForAnother =
    topic === LASTING ||
    {
      redone: () => finder.asksForAFigure(words)?.how === "howMany",
      waiting: () => finder.asksWhetherToOperate(words) || HOLDS_ON.test(fold(words).text),
      // there is a card on kneeling lessons for a partial knee
      partial: () => ["kneeling", "physiotherapy"].every((one) => finder.topicsIn(words).includes(one)),
    }[notTold]?.();
  if (notTold === OTHER_JOINT) return isOnAnotherJoint(visit, words) ? say[notTold] : null;
  const isForTheRecords =
    isForThem || (["partial", "abroad"].includes(notTold) && wanted.every((tool) => tool === "evidence")); // "Is a partial knee better?"
  if (notTold === "paid" && finder.asks("sells", words)) return say.whoseIsIt; // "Are you selling operations for some private hospital?"
  if (notTold && isForTheRecords && !isForAnother) return say[notTold];
  if (asksOfOurRange(visit, words)) return say.itsRange;
  const isCounted = ids.length > 0 && !NOT_COUNTED.includes(topic) && !(topic === LASTING && years); // "Will they have to do it again in a few years?"
  const said =
    isCounted || never?.instead || (!doubt && !toolsWanted(visit, words).length) ? sayWhatIsAsked(visit, words) : null;
  if (said) return said;
  const onStage = figureMeant(visit, "", []);
  if (doubt && !isInTroubleToday(finder, words)) return sayWhoAnswered(finder, onStage); // "My wound looks red. Is this accurate?"
  if (finder.wordsFor("whySix", words) && isForThem) return say.onlyThen;
  return theirs && onStage && !never ? say.figureOf(onStage, visit.shown(onStage.id).asked) : null;
}

// No figure of ours is about another operation, and this says what they are about. What is plainly for a desk goes there.
function sayWhoseFigures(visit, words) {
  const { finder } = visit,
    isOnChances = ["chances", "works", "worseOff", "fails", "compare", "behind", "meaning"].some((kind) =>
      finder.asks(kind, words),
    );
  return figureAsked(visit, words) ||
    visit.comparison?.asked(words) ||
    (isOnChances && !plainlyWanted(visit, words).length)
    ? sentencesOf(sentencesIn(finder.language).whatThisIs)[0]
    : null;
}

/** The figure that the last message asks for, as a sentence. Null when it asks for none, or names goals that come first. */
export const figureSaid = (visit) =>
  questionBesides(visit) && startsWithGoals(visit)
    ? null
    : withWhatElse(sayFigure(visit, questionIn(visit)), visit, questionIn(visit));
