// "How many people like me can kneel again?" Whoever asks for a figure that we have gets it from the page, at once and
// without an AI. Words such as "people like me" only say whose figure it is. What it is about is the thing they name.

import { joined, sentencesOf } from "../agents/caption.js";
import { asksOpenly } from "../agents/questions.js";
import { fold } from "../agents/quotes.js";
import { desksOn, topicsIn } from "../agents/topics.js";
import { overallOf, sentencesIn } from "./sentences.js";
import { pointsBack } from "./besides.js";
import { askingIn, isAboutAHospital } from "./hospital-desk.js";
import { asksIt, IS_NORMAL } from "./told-and-asked.js";
import { isInTheFirstWeeks, whatElse } from "./what-else.js";

// A question that has another one in it: whoever gets down on their knees gets up again, too. And nearly every one of
// them has the pain in it: "stand up without it hurting".
const COVERS = {
  kneel: ["stand", "shop"],
  limp: ["walk", "stairs"],
  stairs: ["walk", "stand"],
  giveway: ["stand", "walk"],
  result: ["work"],
};
const PAIN = "pain",
  BETTER = "better"; // "sleep better"
const MOST = 2; // questions in one answer
const ADDING = ["arrive", "heard"];
const SHORT = 30; // characters. "How likely is that?" and "¿Es normal?" are about what stands before them
// "Would I have to go to Leeds for it?" "Can I have the operation in May?"
const NO_OUTCOME =
  /\b(?:would|will) (?:i|we|he|she) (?:have|need) to (?:go|travel|wait|pay)\b|\b(?:can|could) (?:i|we|he|she) (?:do|have|get) (?:the |my |an? )?(?:operation|op|surgery)\b/;
// "Will I lose my job if I'm off that long?" In the languages where our figure on work would answer that.
const LOSES_A_JOB =
  /\b(?:los(?:e|ing)|loose|keep|perdre|perds|perdrai|garder|strac\w+|utrac\w+|perder\w*|pierd\w*|verlier\w*|perd\w*) (?:\w+ ){0,3}?(?:jobs?|work|travail|emploi|boulot|poste|prac\w*|posad\w*|trabajo|empleo|puesto|arbeit\w*|stelle|lavoro|posto|emprego|trabalho|munca|slujba)\b|(?:丢|保住)了?(?:工作|饭碗)/;
/** Whether they fear for their job, also without a question: "I could lose my job over this." */
export const losesAJob = (words) => LOSES_A_JOB.test(fold(words).text);
/** Where the page turns to the question they ask about. */
const TURNING = ["answer", "sheet"];
/** Whether somebody asks what will become of them: "Will I kneel again?" And not how many can. */
export const isAForecast = (asked) => ["willI", "canI"].includes(asked?.how);
// Ways to ask that also stand in a question for one of our desks: "Has anybody tested whether lessons help?" "How do
// people get their shopping home?" There the desk has more to say.
const MAY_BE_FOR_A_DESK = ["doThey", "others", "likeMe"];
const suffixOf = (id) => id.slice(id.indexOf("-") + 1);

/** "Is it normal that it still hurts after a fortnight?" is for the desk that has cards on those weeks. Nobody was asked then. */
const isOnTheFirstWeeks = (finder, words) =>
  isInTheFirstWeeks(finder, words) && desksOn(topicsIn(words)).includes("recovery");

// "Will it take away the pain?" No word there asks how many, and yet our figure on pain is the answer.
const asksOnThePain = (finder, words) => finder.asks("painGone", words) && !finder.asks("notPainGone", words);

// "Will I still need painkillers?" Nobody was asked that, so they hear what people were asked: how bad the pain is.
const asksOnPainkillers = (finder, words) =>
  finder.asks("painkillersLater", words) && !finder.asks("notPainkillersLater", words);

// This page adds no answers up to a score. Said in English only, and "I want to score a goal again" is a wish.
const A_SCORE = [
  /\boxford (?:\w+ )?(?:score|scores|scoring|questionnaire)\b/,
  /\b(?:knee|hip|replacement) scor(?:e|es|ing)\b/,
  /\bhow many points\b.*\b(?:gain|gains|go up|improve)\b/,
  /\bwhat (?:does|do) (?:the|my|a|this|that) scores? mean\b/,
  /\baverage score\b.*\b(?:knee|hip|operation|surgery|replacement)\b/,
  /\bshows? (?:\w+ ){0,2}scores?\b/,
  /\bscores? (?:go|goes) up\b.*\b(?:after|operation|surgery)\b/,
  /\bwhat score (?:will|would|should|can) (?:i|we|he|she|people)\b/,
  /\bmy score (?:is|was) \d+/,
];
const HIGH_OR_LOW = /\b(?:good|bad|mean|means|normal|ok|okay|high|low)\b|\bmy\b.*\b\d+\b/;

/**
 * Whether somebody asks about a score such as the Oxford Knee Score: { ofTheirs } or null. ofTheirs tells that they want
 * to know what a score says, which only whoever knows them can tell.
 */
export function asksOfAScore(finder, words) {
  if ((finder.language ?? "en") !== "en") return null;
  const { text } = fold(words);
  // "Which hospital has the best knee scores?" is about the hospitals, and "my pain score" about the pain.
  if (!A_SCORE.some((one) => one.test(text)) || /\b(?:hospital|surgeon)s?\b/.test(text)) return null;
  return asksOnThePain(finder, words) ? null : { ofTheirs: HIGH_OR_LOW.test(text) };
}

/**
 * What the page says of a score, in English only. The facts are from Oxford University Innovation's scoring guide and
 * NHS England's guide to PROMs.
 */
export function sayOfAScore(joint, ofTheirs) {
  const one = { knee: "The Oxford Knee Score adds", hip: "The Oxford Hip Score adds" }[joint],
    name = one ?? "The Oxford Knee and Hip Scores each add";
  const adds = `This page doesn't add up a score. ${name} up twelve answers about pain and everyday life, from 0 to 48`;
  if (ofTheirs) return `${adds}. Whoever gave you a score, or your surgeon, can say what it means.`;
  return `${adds}, and higher is better. Here you see single answers instead, such as ${joint === "knee" ? "kneeling" : "walking"}.`;
}

/**
 * What somebody wants the figure for, or null when they ask for something else:
 *   ids          questions of the catalogue. While nobody has said which joint it is, the same one for both
 *   never        what nobody was asked about, as { name, closest }. For regret { name, instead }: who was no better off
 *   isForecast   they ask what will become of them: "Will I kneel again?"
 *   isOfAll      they ask how it went for everyone
 */
export function figureAsked(visit, words) {
  const { finder, joint, scene } = visit;
  // Whoever tells their story says much that sounds like one: "Every week I walk further." So there only a question counts.
  const asking = ADDING.includes(scene)
    ? sentencesOf(words).filter((one) => asksIt(one) && !NO_OUTCOME.test(fold(one).text))
    : [words];
  if (!asking.length || asksOfAScore(finder, words)) return null;
  const onPainkillers = asksOnPainkillers(finder, words),
    inWords = finder.asksForAFigure(asking.join(" ")),
    // "Do most people lose the pain?" sounds like one for a desk, and "Will it take away the pain?" like none.
    isOnPain =
      (!inWords || !inWords.things.length || inWords.uncounted || MAY_BE_FOR_A_DESK.includes(inWords.how)) &&
      asksOnThePain(finder, words),
    asked = onPainkillers
      ? { how: "howMany", about: "", things: [PAIN], uncounted: "", isOfAll: false } // as "How many are out of pain?"
      : isOnPain
        ? { how: "willI", about: asking.join(" "), things: [PAIN], uncounted: "", isOfAll: false }
        : (inWords ?? needsAFigure(finder, words)),
    isNext = asked?.how === "andX"; // "And stairs?" While they still tell their goals, that is one more
  if (!asked || (isNext && ADDING.includes(scene)) || losesAJob(words)) return null;
  // "Will I get in the bath again?" Our figure is on washing, and a card has more on that.
  if (isAForecast(asked) && !ADDING.includes(scene) && topicsIn(words).includes("a bath")) return null;
  const isNoCount =
    MAY_BE_FOR_A_DESK.includes(asked.how) || IS_NORMAL.test(fold(words).text) || /[头頭前][几幾]/.test(words);
  if (isNoCount && isOnTheFirstWeeks(finder, words)) return null;
  if (
    MAY_BE_FOR_A_DESK.includes(asked.how) &&
    ["evidence", "recovery"].some((desk) => finder.asksFor(words).includes(desk))
  )
    return null;
  if (
    ["asksAboutDying", "asksADoctor"].some((kind) => finder[kind](words)) ||
    (!asksOnThePain(finder, words) && finder.asksWhetherToOperate(words)) || // "Is it worth it for the pain?" has a figure
    ["hospital", "desks", "whoRuns", "ranking"].some((kind) => finder.asks(kind, words)) ||
    askingIn(finder, words).some((one) => isAboutAHospital(visit, one)) // "I live in York. How many can kneel?" is about everyone
  )
    return null;
  const theirs = finder.jointIn(words) ?? joint ?? undefined,
    isForecast = isAForecast(asked),
    regret = finder.wordsFor("regret", words);
  const isAGoal = (id) => finder.byId.get(id).kind !== "worry";
  if (regret) return { ids: [], isForecast, never: { name: regret, instead: overallOf(theirs) } }; // "My sister regrets it. How common is that?"
  // "How many play golf again?" Whoever hears how many can walk hears the figure of something else.
  if (asked.uncounted)
    return {
      ids: [],
      isForecast,
      never: { name: asked.uncounted, closest: finder.readRequest(words, theirs).asked.find(isAGoal) },
    };
  const joints = theirs ? [theirs] : ["knee", "hip"];
  const questionsIn = (text, things) => {
    const ids = [
      ...finder.readRequest(text, theirs).asked,
      ...things.flatMap((thing) => joints.map((one) => `${one}-${thing}`)),
    ];
    return [...new Set(ids)].filter((id) => finder.byId.has(id));
  };
  const named = questionsIn(asked.about, asked.things);
  // "It still wakes me. Is that usual?" But "I'll be in the car by then. Do people still not drive?" is about driving.
  const isOnTheRest =
    !topicsIn(asked.about).length && ["isItTrue", "compare"].some((kind) => finder.asks(kind, asked.about));
  const around =
    named.length || isNext
      ? named
      : questionsIn(
          asking.some((one) => one.length < (pointsBack(finder, one) ? 2 * SHORT : SHORT)) ? words : asking.join(" "),
          isOnTheRest ? finder.named(words).things : [],
        );
  // "Will I be able to do the flower beds?" has words that we only know from what people want to do again.
  const all =
    around.length || !isForecast
      ? around
      : joints
          .flatMap((one) => finder.match(words, one).goals)
          .flatMap(({ question, strong }) => (strong && isAGoal(question) ? [question] : []));
  const covered = new Set(all.flatMap((id) => COVERS[suffixOf(id)] ?? []));
  if (all.some((id) => ![PAIN, BETTER].includes(suffixOf(id)) && !covered.has(suffixOf(id))))
    [PAIN, BETTER].forEach((one) => covered.add(one));
  const ids = all.filter((id) => !covered.has(suffixOf(id)));
  if (ids.length)
    return new Set(ids.map(suffixOf)).size > (theirs ? MOST : 1)
      ? null
      : { ids, never: null, isForecast, isOfAll: asked.isOfAll };
  const [never] = isNext ? [] : finder.readRequest(words, theirs).unasked;
  return never ? { ids, isForecast, never: { name: never.topic, closest: never.closest[0] } } : null;
}

// "My physio says nearly everyone can kneel again, is that true?" "Does the limp go eventually?" No word there asks for a
// figure, but ours is what they need. "When can I kneel?" has a desk that knows.
function needsAFigure(finder, words) {
  const { told, theirs, then } = whatElse(finder, words),
    isForADesk = finder.asksFor(words).some((what) => !["compare", "meaning"].includes(what));
  if ((isForADesk && !theirs) || (!told && finder.asks("early", words))) return null; // "Will I be able to climb stairs after a week?"
  if (!told && isOnTheFirstWeeks(finder, words)) return null;
  const about = told ? finder.sentencesWith("saidSo", words) : then ? finder.asking(words).filter(asksOpenly) : []; // "Sore knee four months on" asks for help
  // "The physio" and "a study" say who told them. "My surgeon told me never to kneel" is no figure.
  if (
    !about.length ||
    topicsIn(words).includes("told not to") ||
    about.some((one) => finder.wordsFor("notAFigure", finder.without("saidSo", one)))
  )
    return null;
  const [first, all] = [about.join(" "), words].map((text) => finder.named(text)),
    { things, uncounted } = first.things.length || first.uncounted ? first : all;
  return things.length || uncounted
    ? {
        how: told ? "saidSo" : "anotherTime",
        about: finder.without("quiet", about.join(" ")),
        things,
        uncounted,
        isOfAll: false,
      }
    : null;
}

/** Whether a question can be answered for people like the visitor: they have told how it is for them. */
const isAboutThem = (visit, id) =>
  visit.joint === visit.questions.get(id).joint && visit.questions.get(id).traits.length > 0 && !visit.toAsk(id).length;

/** The figure on stage once more, with what became of the others: "Can you sum it up?" */
export function sayAgain(visit, question) {
  const say = sentencesIn(visit.finder.language),
    { asked } = visit.shown(question.id);
  return asked !== "everyone" && isAboutThem(visit, question.id)
    ? say.counted([question])
    : say.figureOf(question, "everyone");
}

/**
 * Counts what somebody asks for, before the page says it. The goal they name is on the page then, and once they have
 * had an answer the page turns to this one, as when an agent shows it.
 *
 * :param besides: what else they wrote, with goals of its own: "I want to sleep through. And how many can walk a mile?"
 * :param isHeardLater: whether an agent hears the goal first, and puts it on the page
 * :param stopping: a signal: the visitor wants no answer any more
 */
export async function countWhatIsAsked(visit, words, { besides = "", isHeardLater = false, stopping = null } = {}) {
  const asked = figureAsked(visit, words);
  if (!asked) return;
  if (ADDING.includes(visit.scene) && !isHeardLater) visit.matchWords(`${besides}\n${words}`.trim());
  const ids = asked.never?.instead ?? asked.ids,
    [id] = ids,
    question = visit.questions.get(id);
  try {
    if (
      TURNING.includes(visit.scene) &&
      asked.ids.length === 1 &&
      visit.question !== id &&
      question.kind !== "worry" &&
      visit.joint === question.joint
    ) {
      visit.add(id, { by: "agent" });
      await visit.answer(id, { group: isAboutThem(visit, id) ? "like_me" : "everyone" });
      if (stopping?.aborted) return;
      visit.go("answer", id);
    }
    const isThere = (one) => visit.shown(one)?.asked === "like_me";
    await Promise.all(
      ids.map((one) => (!isAboutThem(visit, one) ? visit.countEveryone([one]) : isThere(one) || visit.answer(one))),
    );
  } catch {
    // The tables can't be read right now, and the page says that it has no figures.
  }
}

// Said before the figure on pain, in English only, as the question is only heard in English.
const saidOnPainkillers = (joint) =>
  `Nobody was asked about painkillers. People were asked how bad the pain in ${joint ? `their ${joint}` : "the knee or hip"} usually is.`;

/** What the page says to that, or null when it can't tell. The same for every visitor, whatever they tapped. */
export function sayWhatIsAsked(visit, words) {
  const said = sayOfTheFigure(visit, words),
    { finder, joint } = visit;
  // With no figure to read there is nothing to put the sentence before.
  if (!said || !asksOnPainkillers(finder, words) || said === sentencesIn(finder.language).noneReadable) return said;
  return joined([saidOnPainkillers(finder.jointIn(words) ?? joint), said]);
}

function sayOfTheFigure(visit, words) {
  const { questions, finder, joint } = visit,
    asked = figureAsked(visit, words),
    say = sentencesIn(finder.language);
  if (!asked) return null;
  const { ids, never, isForecast } = asked;
  const numbers = visit.numbers(),
    areThere = (all) => all.every((id) => `everyone:${id}` in numbers);
  if (never) {
    const { name, closest, instead } = never;
    const nearest = closest
      ? say.closestTo(questions.get(closest))
      : instead && areThere(instead)
        ? say.worseAfter(
            instead.map((id) => questions.get(id)),
            visit.leftOutOf(instead),
          )
        : "";
    return joined([say.whatWasHeard([], [name]), nearest]);
  }
  const about = ids.map((id) => questions.get(id)),
    ofEveryone = ids.length === 1 && (asked.isOfAll || finder.asks("compare", words));
  const isTheirs = ({ id }) => isAboutThem(visit, id) && `count:${id}` in numbers;
  if (about.every(isTheirs))
    return ofEveryone ? joined([say.comparisonOf(about[0]), say.notAForecast]) : say.counted(about, isForecast);
  if (!areThere(ids)) return say.noneReadable;
  if (about.some(isTheirs))
    return joined(about.map((question) => say.figureOf(question, isTheirs(question) ? "like_me" : "everyone")));
  if (ofEveryone) return joined([say.figureOf(about[0], "everyone"), say.notAForecast]); // "How did everybody get on?"
  return say.ofAll(about, { joint: finder.jointIn(words) ?? joint, leftOut: visit.leftOutOf(ids) });
}
